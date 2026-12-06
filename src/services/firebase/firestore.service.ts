import { authenticatedApi } from '@/lib/authenticated-api';
import { db } from '@/lib/firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  QueryConstraint,
  DocumentData,
  serverTimestamp,
} from 'firebase/firestore';

export interface LeaderboardUser {
  id: string;
  uid: string;
  name: string;
  displayName: string;
  photoURL: string | null;
  points: number;
  completedCourses: number;
}



class FirestoreService {
  private profileRequests = new Map<string, Promise<{
    role: 'admin' | 'instructor' | 'student';
    status: 'active' | 'locked';
    name?: string;
    photoURL?: string | null;
  }>>();
  /**
   * Fetch a single document by ID
   */
  async getDocument<T = DocumentData>(collectionName: string, id: string): Promise<T | null> {
    try {
      const docRef = doc(db, collectionName, id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as T;
      }
      return null;
    } catch (error) {
      console.error(`Error fetching document from ${collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Fetch multiple documents from a collection with optional query constraints
   */
  async getDocuments<T = DocumentData>(collectionName: string, constraints: QueryConstraint[] = []): Promise<T[]> {
    try {
      const q = query(collection(db, collectionName), ...constraints);
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as T);
    } catch (error) {
      console.error(`Error fetching documents from ${collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Fetch multiple documents from a collection group with optional query constraints
   */
  async getCollectionGroupDocuments<T = DocumentData>(collectionId: string, constraints: QueryConstraint[] = []): Promise<T[]> {
    try {
      // Import here to avoid needing it in the top level if not used often, or use top level
      const { collectionGroup } = await import('firebase/firestore');
      const q = query(collectionGroup(db, collectionId), ...constraints);
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as T);
    } catch (error) {
      console.error(`Error fetching documents from collection group ${collectionId}:`, error);
      throw error;
    }
  }

  /**
   * Create or overwrite a document
   */
  async setDocument(collectionName: string, id: string, data: Record<string, unknown>): Promise<void> {
    try {
      const docRef = doc(db, collectionName, id);
      await setDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      console.error(`Error setting document in ${collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Update an existing document
   */
  async updateDocument(collectionName: string, id: string, data: Record<string, unknown>): Promise<void> {
    try {
      const docRef = doc(db, collectionName, id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error(`Error updating document in ${collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Delete a document
   */
  async deleteDocument(collectionName: string, id: string): Promise<void> {
    try {
      const docRef = doc(db, collectionName, id);
      await deleteDoc(docRef);
    } catch (error) {
      console.error(`Error deleting document from ${collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Get or create a user profile in Firestore.
   * Roles are provisioned by trusted administrators, never inferred from email.
   * - Otherwise, if no profile exists yet, create one with role='student'.
   * - Returns the resolved role.
   */
  async getOrCreateUserProfile(uid: string, email: string, displayName: string, photoURL?: string): Promise<{
    role: 'admin' | 'instructor' | 'student';
    status: 'active' | 'locked';
    name?: string;
    photoURL?: string | null;
  }> {
    const inflight = this.profileRequests.get(uid);
    if (inflight) return inflight;

    const request = (async () => {
      try {
        const docRef = doc(db, 'users', uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          const role = (data.role as 'admin' | 'instructor' | 'student') || 'student';
          const status = (data.status as 'active' | 'locked') || 'active';

          // Only update active profiles to avoid Firestore rule errors for locked accounts
          if (status === 'active' && photoURL && data.photoURL !== photoURL) {
            await updateDoc(docRef, { photoURL, updatedAt: serverTimestamp() }).catch(() => undefined);
          }

          return {
            role,
            status,
            name: (data.name || data.displayName || displayName || 'Học viên') as string,
            photoURL: (photoURL || data.photoURL || null) as string | null,
          };
        }

        const resolvedName = displayName || 'Học viên';
        try {
          await setDoc(docRef, {
            uid,
            email,
            name: resolvedName,
            role: 'student',
            status: 'active',
            points: 0,
            photoURL: photoURL || null,
            completedCourses: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return { role: 'student' as const, status: 'active' as const, name: resolvedName, photoURL: photoURL || null };
        } catch (writeErr) {
          // Concurrent create race: re-read if the document now exists
          const retrySnap = await getDoc(docRef);
          if (retrySnap.exists()) {
            const data = retrySnap.data();
            return {
              role: (data.role as 'admin' | 'instructor' | 'student') || 'student',
              status: (data.status as 'active' | 'locked') || 'active',
              name: (data.name || data.displayName || resolvedName) as string,
              photoURL: (data.photoURL || photoURL || null) as string | null,
            };
          }
          throw writeErr;
        }
      } catch (error) {
        console.error('Error in getOrCreateUserProfile:', error);
        throw new Error('Không thể tải hồ sơ tài khoản. Vui lòng thử lại.');
      } finally {
        this.profileRequests.delete(uid);
      }
    })();

    this.profileRequests.set(uid, request);
    return request;
  }

  /**
   * Add credits (tín chỉ) to a user's profile
   */
  async addCredits(uid: string, credits: number): Promise<void> {
    // Completion credit is awarded exactly once by the server learning transaction.
    void uid; void credits;
  }

  /**
   * Get top users for leaderboard
   */
  async getLeaderboard(limitCount = 100): Promise<LeaderboardUser[]> {
    const result = await authenticatedApi<{ users: LeaderboardUser[] }>('/api/leaderboard', {});
    return result.users.slice(0, limitCount);
  }
}

export const firestoreService = new FirestoreService();
