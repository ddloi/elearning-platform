'use client';

import React, { useEffect } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/stores/auth-store';
import { useFavoritesStore } from '@/stores/favorites-store';
import { firestoreService } from '@/services/firebase/firestore.service';
import { useRouter } from 'next/navigation';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, setLoading, setInitialized } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    let seq = 0;
    let disposed = false;
    let syncedUid: string | null = null;
    let sessionQueue: Promise<unknown> = Promise.resolve();
    const syncSession = (options: RequestInit) => {
      const pending = sessionQueue.catch(() => undefined).then(() => fetch('/api/auth/session', options));
      sessionQueue = pending;
      return pending;
    };

    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      const mySeq = ++seq;
      const isCurrent = () => !disposed && mySeq === seq;

      try {
        setLoading(true);
        if (firebaseUser && firebaseUser.emailVerified) {
          const { role, status, name, photoURL } = await firestoreService.getOrCreateUserProfile(
            firebaseUser.uid,
            firebaseUser.email || '',
            firebaseUser.displayName || 'Học viên',
            firebaseUser.photoURL || undefined
          );
          if (!isCurrent()) return;

          if (status === 'locked') {
            syncedUid = null;
            await auth.signOut();
            await syncSession({ method: 'DELETE' }).catch(() => undefined);
            if (!disposed) {
              setUser(null);
              router.replace('/login?error=locked');
            }
            return;
          }

          let points = 0;
          let completedCourses = 0;
          try {
            const userDoc = await firestoreService.getDocument<{ points?: number; completedCourses?: number }>('users', firebaseUser.uid);
            points = userDoc?.points || 0;
            completedCourses = userDoc?.completedCourses || 0;
          } catch {
            // Preserve zero fallback if optional profile counters fail to load
          }
          if (!isCurrent()) return;

          const token = await firebaseUser.getIdToken();
          if (!isCurrent()) return;
          const session = await syncSession({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token }),
          });
          if (!isCurrent()) return;
          if (session.ok && syncedUid !== firebaseUser.uid) {
            syncedUid = firebaseUser.uid;
            router.refresh();
          }

          useFavoritesStore.getState().mergeGuestFavorites(firebaseUser.uid);

          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: name || firebaseUser.displayName || 'Học viên',
            avatarUrl: photoURL ?? firebaseUser.photoURL ?? null,
            role,
            points,
            completedCourses,
            createdAt: firebaseUser.metadata.creationTime || new Date().toISOString(),
            emailVerified: firebaseUser.emailVerified,
          });
        } else {
          syncedUid = null;
          await syncSession({ method: 'DELETE' }).catch(() => undefined);
          if (isCurrent()) setUser(null);
        }
      } catch (error) {
        console.error('Error synchronizing auth state:', error);
        if (isCurrent()) setUser(null);
      } finally {
        if (isCurrent()) {
          setLoading(false);
          setInitialized(true);
        }
      }
    });

    return () => {
      disposed = true;
      unsubscribe();
    };
  }, [setUser, setLoading, setInitialized, router]);

  return <>{children}</>;
}
