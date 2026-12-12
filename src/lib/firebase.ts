import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  or,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { CohortMaterial, ModuleProgress, UiLang } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function syncUserProfile(user: User, preferredLang: UiLang): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: (user.displayName || 'Étudiant').slice(0, 100),
        cohort: '2025-2026',
        preferredLang,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          displayName: (user.displayName || 'Étudiant').slice(0, 100),
          cohort: '2025-2026',
          preferredLang,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadMaterialsFromFirestore(uid: string): Promise<CohortMaterial[]> {
  const path = 'materials';
  try {
    const q = query(
      collection(db, path),
      or(where('visibility', '==', 'cohort'), where('ownerId', '==', uid)),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        moduleId: String(data.moduleId ?? 'python'),
        title: String(data.title ?? ''),
        category: (data.category as CohortMaterial['category']) ?? 'cours',
        cohortYear: String(data.cohortYear ?? '2025-2026'),
        fileType: (data.fileType as CohortMaterial['fileType']) ?? 'markdown',
        fileName: String(data.fileName ?? 'document.md'),
        content: String(data.content ?? ''),
        summaryFr: String(data.summaryFr ?? ''),
        ownerId: String(data.ownerId ?? uid),
        ownerName: String(data.ownerName ?? 'Étudiant'),
        visibility: (data.visibility as CohortMaterial['visibility']) ?? 'cohort',
        createdAtMs:
          typeof data.createdAt?.toMillis === 'function' ? data.createdAt.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMaterialToFirestore(
  material: CohortMaterial,
  user: User
): Promise<void> {
  const safeId = material.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `materials/${safeId}`;
  try {
    await setDoc(doc(db, 'materials', safeId), {
      moduleId: material.moduleId.slice(0, 64),
      title: material.title.slice(0, 160),
      category: material.category,
      cohortYear: material.cohortYear.slice(0, 32),
      fileType: material.fileType,
      fileName: material.fileName.slice(0, 140),
      content: material.content.slice(0, 80000),
      summaryFr: material.summaryFr.slice(0, 600),
      ownerId: user.uid,
      ownerName: (user.displayName || material.ownerName || 'Étudiant').slice(0, 100),
      visibility: material.visibility,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadProgressFromFirestore(
  uid: string
): Promise<Record<string, ModuleProgress>> {
  const path = `users/${uid}/progress`;
  try {
    const q = query(collection(db, 'users', uid, 'progress'), limit(20));
    const snap = await getDocs(q);
    const result: Record<string, ModuleProgress> = {};
    for (const d of snap.docs) {
      const data = d.data();
      result[d.id] = {
        masteredCardIds: Array.isArray(data.masteredCardIds)
          ? data.masteredCardIds.map(String).slice(0, 100)
          : [],
        solvedChallengeIds: Array.isArray(data.solvedChallengeIds)
          ? data.solvedChallengeIds.map(String).slice(0, 100)
          : [],
      };
    }
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProgressToFirestore(
  uid: string,
  moduleId: string,
  progress: ModuleProgress
): Promise<void> {
  const safeModuleId = moduleId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 64);
  const path = `users/${uid}/progress/${safeModuleId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'progress', safeModuleId), {
      moduleId: safeModuleId,
      ownerId: uid,
      masteredCardIds: progress.masteredCardIds.slice(0, 100),
      solvedChallengeIds: progress.solvedChallengeIds.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
