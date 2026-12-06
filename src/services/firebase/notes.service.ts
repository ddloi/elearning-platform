import { arrayRemove, arrayUnion, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface LessonNote {
  id: string;
  content: string;
  createdAt: string;
  timestampSeconds?: number;
}

/** Atomic operations preserve notes added in another tab or device. */
export const notesService = {
  subscribe(uid: string, lessonId: string, onData: (notes: LessonNote[]) => void, onError: () => void) {
    return onSnapshot(doc(db, 'users', uid, 'notes', lessonId), snapshot => {
      const entries: unknown = snapshot.data()?.entries;
      const notes = Array.isArray(entries) ? entries.filter((entry): entry is LessonNote =>
        typeof entry?.id === 'string' && typeof entry?.content === 'string' && typeof entry?.createdAt === 'string'
      ) : [];
      onData(notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    }, onError);
  },
  async add(uid: string, lessonId: string, content: string, timestampSeconds?: number) {
    const text = content.trim();
    if (!text || text.length > 4000) throw new Error('Ghi chú cần từ 1 đến 4.000 ký tự.');
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const note: LessonNote = {
      id,
      content: text,
      createdAt: new Date().toISOString(),
      ...(typeof timestampSeconds === 'number' && Number.isFinite(timestampSeconds) && timestampSeconds >= 0
        ? { timestampSeconds: Math.floor(timestampSeconds) }
        : {}),
    };
    await setDoc(doc(db, 'users', uid, 'notes', lessonId), { entries: arrayUnion(note) }, { merge: true });
  },
  async remove(uid: string, lessonId: string, note: LessonNote) {
    await updateDoc(doc(db, 'users', uid, 'notes', lessonId), { entries: arrayRemove(note) });
  },
};
