import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AccessRequestRecord,
  AccessRequestStatus,
  AuthUserSummary,
  CohortMaterial,
  MaterialStatus,
  ModuleLogoRecord,
  ModuleProgress,
  UiLang,
} from '../types';
import {
  ADMIN_EMAIL,
  isAdminEmail,
  joinBase64Chunks,
  splitBase64IntoChunks,
} from '../utils/studyLogic';
import { normalizePdfBytes } from '../utils/pdfStorage';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

export const FIRESTORE_QUOTA_UPGRADE_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;

export function isQuotaExceededError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  const lower = msg.toLowerCase();
  return (
    lower.includes('resource-exhausted') ||
    lower.includes('quota exceeded') ||
    lower.includes('quota limit exceeded') ||
    lower.includes('free daily write units') ||
    lower.includes('free daily read units')
  );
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

export function toAuthUserSummary(user: User | null): AuthUserSummary | null {
  if (!user) return null;
  const email = user.email ?? '';
  return {
    uid: user.uid,
    email,
    displayName: user.displayName || email.split('@')[0] || 'Étudiant',
    emailVerified: user.emailVerified,
    isAdmin: isAdminEmail(email, user.emailVerified),
    providerIds: user.providerData.map((p) => p.providerId),
  };
}

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = displayName.trim().slice(0, 100);
  if (cleanName) {
    await updateProfile(result.user, { displayName: cleanName });
  }
  return result.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function syncUserProfile(user: User, preferredLang: UiLang): Promise<void> {
  if (!user?.uid) return;
  const path = `users/${user.uid}`;
  const cleanName = (user.displayName || user.email?.split('@')[0] || 'Étudiant').slice(0, 100);
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: cleanName,
        cohort: '2025-2026',
        preferredLang,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const existing = snap.data();
    if (
      existing.displayName === cleanName &&
      existing.cohort === '2025-2026' &&
      existing.preferredLang === preferredLang
    ) {
      return;
    }

    await setDoc(
      ref,
      {
        displayName: cleanName,
        cohort: '2025-2026',
        preferredLang,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function mapDocToAccessRequest(id: string, data: Record<string, unknown>): AccessRequestRecord {
  const toMs = (val: unknown, fallback = Date.now()) =>
    typeof (val as { toMillis?: () => number } | undefined)?.toMillis === 'function'
      ? (val as { toMillis: () => number }).toMillis()
      : fallback;

  return {
    uid: String(data.uid ?? id),
    email: String(data.email ?? ''),
    displayName: String(data.displayName ?? 'Student'),
    ...(typeof data.photoURL === 'string' && data.photoURL.startsWith('https://')
      ? { photoURL: data.photoURL }
      : {}),
    status:
      data.status === 'approved' || data.status === 'rejected' ? data.status : 'pending',
    requestedAtMs: toMs(data.requestedAt),
    updatedAtMs: toMs(data.updatedAt),
    ...(typeof data.reviewedBy === 'string' ? { reviewedBy: data.reviewedBy } : {}),
    ...(data.reviewedAt ? { reviewedAtMs: toMs(data.reviewedAt) } : {}),
  };
}

/**
 * Ensures a non-admin signed-in user has an access request document strictly in 'pending' status.
 * If a document already exists (pending, approved, or rejected), returns it unchanged.
 */
export async function ensureAccessRequest(user: User): Promise<AccessRequestRecord> {
  const path = `accessRequests/${user.uid}`;
  const ref = doc(db, 'accessRequests', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return mapDocToAccessRequest(snap.id, snap.data());
    }

    const cleanEmail = (user.email || '').trim().slice(0, 160);
    const cleanName = (
      user.displayName ||
      cleanEmail.split('@')[0] ||
      'Student'
    )
      .trim()
      .slice(0, 100);

    const payload: Record<string, unknown> = {
      uid: user.uid,
      email: cleanEmail,
      displayName: cleanName,
      status: 'pending',
      requestedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (user.photoURL && user.photoURL.startsWith('https://')) {
      payload.photoURL = user.photoURL.slice(0, 500);
    }

    await setDoc(ref, payload);
    const now = Date.now();
    return {
      uid: user.uid,
      email: cleanEmail,
      displayName: cleanName,
      ...(typeof payload.photoURL === 'string' ? { photoURL: payload.photoURL } : {}),
      status: 'pending',
      requestedAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeMyAccessRequest(
  uid: string,
  onChange: (record: AccessRequestRecord | null) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `accessRequests/${uid}`;
  const ref = doc(db, 'accessRequests', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(mapDocToAccessRequest(snap.id, snap.data()));
    },
    (error) => {
      console.error('Access request subscription error:', path, error);
      if (onError) onError(error);
    }
  );
}

export function subscribeAllAccessRequests(
  onChange: (records: AccessRequestRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'accessRequests';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapDocToAccessRequest(d.id, d.data()))
        .sort((a, b) => {
          const order = { pending: 0, approved: 1, rejected: 2 };
          if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
          return b.requestedAtMs - a.requestedAtMs;
        });
      onChange(list);
    },
    (error) => {
      console.error('Admin access requests subscription error:', path, error);
      if (onError) onError(error);
    }
  );
}

export async function updateAccessRequestStatus(
  targetUid: string,
  nextStatus: AccessRequestStatus,
  adminUser: User
): Promise<void> {
  const safeUid = sanitizeSafeId(targetUid);
  const path = `accessRequests/${safeUid}`;
  try {
    await updateDoc(doc(db, 'accessRequests', safeUid), {
      status: nextStatus,
      reviewedBy: (adminUser.email || ADMIN_EMAIL).slice(0, 160),
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAccessRequest(targetUid: string): Promise<void> {
  const safeUid = sanitizeSafeId(targetUid);
  const path = `accessRequests/${safeUid}`;
  try {
    await deleteDoc(doc(db, 'accessRequests', safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function mapDocToCohortMaterial(id: string, data: Record<string, unknown>): CohortMaterial {
  return {
    id,
    moduleId: String(data.moduleId ?? 'python'),
    title: String(data.title ?? ''),
    category: (data.category as CohortMaterial['category']) ?? 'cours',
    cohortYear: String(data.cohortYear ?? '2025-2026'),
    fileType: (data.fileType as CohortMaterial['fileType']) ?? 'markdown',
    fileName: String(data.fileName ?? 'document.md'),
    content: String(data.content ?? ''),
    ...(typeof data.pdfUrl === 'string' && data.pdfUrl ? { pdfUrl: data.pdfUrl } : {}),
    ...(typeof data.fileSizeBytes === 'number' ? { fileSizeBytes: data.fileSizeBytes } : {}),
    ...(typeof data.pageCount === 'number' ? { pageCount: data.pageCount } : {}),
    ...(typeof data.pdfStoredInFirestore === 'boolean'
      ? { pdfStoredInFirestore: data.pdfStoredInFirestore }
      : {}),
    ...(typeof data.pdfChunkCount === 'number' ? { pdfChunkCount: data.pdfChunkCount } : {}),
    summaryFr: String(data.summaryFr ?? ''),
    ownerId: String(data.ownerId ?? 'da2i-cohort'),
    ownerName: String(data.ownerName ?? 'Contribution Promo DA2I'),
    ...(typeof data.ownerEmail === 'string' ? { ownerEmail: data.ownerEmail } : {}),
    visibility: (data.visibility as CohortMaterial['visibility']) ?? 'cohort',
    status: (data.status as MaterialStatus) ?? 'approved',
    ...(typeof data.reviewedBy === 'string' ? { reviewedBy: data.reviewedBy } : {}),
    ...(typeof (data.reviewedAt as { toMillis?: () => number } | undefined)?.toMillis === 'function'
      ? { reviewedAtMs: (data.reviewedAt as { toMillis: () => number }).toMillis() }
      : {}),
    createdAtMs:
      typeof (data.createdAt as { toMillis?: () => number } | undefined)?.toMillis === 'function'
        ? (data.createdAt as { toMillis: () => number }).toMillis()
        : Date.now(),
  };
}

export async function loadApprovedMaterialsPublic(): Promise<CohortMaterial[]> {
  const path = 'materials';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'cohort'),
      where('status', '==', 'approved'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToCohortMaterial(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAccessibleMaterials(
  user: AuthUserSummary | null
): Promise<CohortMaterial[]> {
  const path = 'materials';
  try {
    if (user?.isAdmin) {
      const snap = await getDocs(query(collection(db, path), limit(150)));
      return snap.docs.map((d) => mapDocToCohortMaterial(d.id, d.data()));
    }

    const publicMaterials = await loadApprovedMaterialsPublic();
    if (!user?.uid) {
      return publicMaterials;
    }

    const ownSnap = await getDocs(
      query(collection(db, path), where('ownerId', '==', user.uid), limit(50))
    );
    const merged = new Map<string, CohortMaterial>();
    for (const item of publicMaterials) {
      merged.set(item.id, item);
    }
    for (const d of ownSnap.docs) {
      merged.set(d.id, mapDocToCohortMaterial(d.id, d.data()));
    }
    return Array.from(merged.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function sanitizeSafeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
}

async function writePdfChunks(safeMaterialId: string, pdfBytes: Uint8Array): Promise<number> {
  const base64 = uint8ToBase64(pdfBytes);
  const slices = splitBase64IntoChunks(base64, 550_000);
  if (slices.length > 99) {
    throw new Error('PDF file is too large for chunked Firestore storage.');
  }

  for (let i = 0; i < slices.length; i++) {
    const chunkId = `chunk_${String(i).padStart(4, '0')}`;
    const chunkPath = `materials/${safeMaterialId}/chunks/${chunkId}`;
    try {
      await setDoc(doc(db, 'materials', safeMaterialId, 'chunks', chunkId), {
        materialId: safeMaterialId,
        index: i,
        data: slices[i],
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, chunkPath);
    }
  }
  return slices.length;
}

async function deleteAllPdfChunks(safeMaterialId: string): Promise<void> {
  const path = `materials/${safeMaterialId}/chunks`;
  try {
    const snap = await getDocs(query(collection(db, 'materials', safeMaterialId, 'chunks'), limit(100)));
    for (const d of snap.docs) {
      await deleteDoc(doc(db, 'materials', safeMaterialId, 'chunks', d.id));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadBinaryChunksFromFirestore(materialId: string): Promise<Uint8Array | null> {
  const safeId = sanitizeSafeId(materialId);
  if (!safeId) return null;
  const path = `materials/${safeId}/chunks`;
  try {
    const snap = await getDocs(query(collection(db, 'materials', safeId, 'chunks'), limit(100)));
    if (snap.empty) return null;
    const ordered = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          index: typeof data.index === 'number' ? data.index : 0,
          data: typeof data.data === 'string' ? data.data : '',
        };
      })
      .sort((a, b) => a.index - b.index)
      .map((item) => item.data);

    const joined = joinBase64Chunks(ordered);
    if (!joined) return null;
    return base64ToUint8(joined);
  } catch (error) {
    console.warn('Firestore binary chunk read skipped/failed:', path, error);
    return null;
  }
}

export async function loadPdfChunksFromFirestore(materialId: string): Promise<Uint8Array | null> {
  const bytes = await loadBinaryChunksFromFirestore(materialId);
  return bytes ? normalizePdfBytes(bytes) : null;
}

export async function saveMaterialToFirestore(
  material: CohortMaterial,
  user: User,
  pdfBytes?: Uint8Array | null
): Promise<CohortMaterial> {
  const safeId = sanitizeSafeId(material.id);
  const path = `materials/${safeId}`;
  const isAdmin = isAdminEmail(user.email, user.emailVerified);
  const targetStatus: MaterialStatus = isAdmin ? (material.status ?? 'approved') : 'pending';
  const isBinaryMaterial = material.fileType === 'pdf' || material.fileType === 'image';
  const base64ChunksCount =
    isBinaryMaterial && pdfBytes && pdfBytes.length > 0
      ? splitBase64IntoChunks(uint8ToBase64(pdfBytes), 550_000).length
      : material.pdfChunkCount ?? 0;

  const hasFirestorePdf = Boolean(
    isBinaryMaterial && ((pdfBytes && pdfBytes.length > 0) || material.pdfStoredInFirestore)
  );
  const virtualPdfUrl = isBinaryMaterial
    ? material.pdfUrl || `firestore://materials/${safeId}`
    : undefined;

  try {
    const safeTitle = (material.title.trim() || material.fileName.trim() || 'Document').slice(0, 160);
    const safeCohortYear = (material.cohortYear.trim() || '2025-2026').slice(0, 32);
    const safeFileName = (material.fileName.trim() || 'document.md').slice(0, 140);
    const safeSummary = (material.summaryFr.trim() || safeTitle || safeFileName).slice(0, 600);

    const payload: Record<string, unknown> = {
      moduleId: material.moduleId.slice(0, 64),
      title: safeTitle,
      category: material.category,
      cohortYear: safeCohortYear,
      fileType: material.fileType,
      fileName: safeFileName,
      content: isBinaryMaterial ? '' : material.content.slice(0, 80000),
      summaryFr: safeSummary,
      ownerId: user.uid,
      ownerName: (user.displayName || user.email?.split('@')[0] || material.ownerName || 'Étudiant').slice(0, 100),
      visibility: material.visibility || 'cohort',
      status: targetStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (user.email) {
      payload.ownerEmail = user.email.slice(0, 160);
    }
    if (virtualPdfUrl) {
      payload.pdfUrl = virtualPdfUrl.slice(0, 200);
    }
    if (typeof material.fileSizeBytes === 'number' || (pdfBytes && pdfBytes.length > 0)) {
      payload.fileSizeBytes = pdfBytes ? pdfBytes.length : material.fileSizeBytes;
    }
    if (typeof material.pageCount === 'number' && material.pageCount > 0) {
      payload.pageCount = material.pageCount;
    }
    if (isBinaryMaterial) {
      payload.pdfStoredInFirestore = hasFirestorePdf;
      payload.pdfChunkCount = base64ChunksCount;
    }
    if (isAdmin && targetStatus === 'approved') {
      payload.reviewedBy = ADMIN_EMAIL;
      payload.reviewedAt = serverTimestamp();
    }

    const docRef = doc(db, 'materials', safeId);
    const existingSnap = await getDoc(docRef);

    if (existingSnap.exists()) {
      const updatePatch: Record<string, unknown> = {
        moduleId: payload.moduleId,
        title: payload.title,
        category: payload.category,
        cohortYear: payload.cohortYear,
        fileType: payload.fileType,
        fileName: payload.fileName,
        content: payload.content,
        summaryFr: payload.summaryFr,
        visibility: payload.visibility,
        status: payload.status,
        updatedAt: serverTimestamp(),
      };
      if (payload.pdfUrl) updatePatch.pdfUrl = payload.pdfUrl;
      if (typeof payload.fileSizeBytes === 'number') updatePatch.fileSizeBytes = payload.fileSizeBytes;
      if (typeof payload.pageCount === 'number') updatePatch.pageCount = payload.pageCount;
      if (isBinaryMaterial) {
        updatePatch.pdfStoredInFirestore = payload.pdfStoredInFirestore;
        updatePatch.pdfChunkCount = payload.pdfChunkCount;
      }
      if (payload.reviewedBy) {
        updatePatch.reviewedBy = payload.reviewedBy;
        updatePatch.reviewedAt = serverTimestamp();
      }
      await updateDoc(docRef, updatePatch);
    } else {
      await setDoc(docRef, payload);
    }

    if (isBinaryMaterial && pdfBytes && pdfBytes.length > 0) {
      if (existingSnap.exists() && existingSnap.data()?.pdfStoredInFirestore === true) {
        await deleteAllPdfChunks(safeId);
      }
      await writePdfChunks(safeId, pdfBytes);
    }

    const existingData = existingSnap.exists() ? existingSnap.data() : null;
    return {
      ...material,
      id: safeId,
      ownerId: existingData ? String(existingData.ownerId ?? user.uid) : user.uid,
      ownerName: existingData
        ? String(existingData.ownerName ?? payload.ownerName)
        : String(payload.ownerName),
      ownerEmail:
        typeof existingData?.ownerEmail === 'string'
          ? existingData.ownerEmail
          : user.email ?? material.ownerEmail,
      status: targetStatus,
      ...(virtualPdfUrl ? { pdfUrl: virtualPdfUrl } : {}),
      ...(isBinaryMaterial
        ? { pdfStoredInFirestore: hasFirestorePdf, pdfChunkCount: base64ChunksCount }
        : {}),
      ...(isAdmin && targetStatus === 'approved' ? { reviewedBy: ADMIN_EMAIL } : {}),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateMaterialInFirestore(
  materialId: string,
  updated: CohortMaterial,
  user: User,
  pdfBytes?: Uint8Array | null
): Promise<CohortMaterial> {
  const safeId = sanitizeSafeId(materialId);
  const path = `materials/${safeId}`;
  const isAdmin = isAdminEmail(user.email, user.emailVerified);
  const targetStatus: MaterialStatus = isAdmin ? (updated.status ?? 'approved') : 'pending';
  const isBinaryMaterial = updated.fileType === 'pdf' || updated.fileType === 'image';
  const hasNewBytes = Boolean(isBinaryMaterial && pdfBytes && pdfBytes.length > 0);
  const chunksCount = hasNewBytes
    ? splitBase64IntoChunks(uint8ToBase64(pdfBytes!), 550_000).length
    : updated.pdfChunkCount ?? 0;

  try {
    const safeTitle = (updated.title.trim() || updated.fileName.trim() || 'Document').slice(0, 160);
    const safeCohortYear = (updated.cohortYear.trim() || '2025-2026').slice(0, 32);
    const safeFileName = (updated.fileName.trim() || 'document.md').slice(0, 140);
    const safeSummary = (updated.summaryFr.trim() || safeTitle || safeFileName).slice(0, 600);

    const patch: Record<string, unknown> = {
      moduleId: updated.moduleId.slice(0, 64),
      title: safeTitle,
      category: updated.category,
      cohortYear: safeCohortYear,
      fileType: updated.fileType,
      fileName: safeFileName,
      content: isBinaryMaterial ? '' : updated.content.slice(0, 80000),
      summaryFr: safeSummary,
      visibility: updated.visibility || 'cohort',
      status: targetStatus,
      updatedAt: serverTimestamp(),
    };

    if (isBinaryMaterial && updated.pdfUrl) {
      patch.pdfUrl = updated.pdfUrl.slice(0, 200);
    }
    if (typeof updated.fileSizeBytes === 'number' || hasNewBytes) {
      patch.fileSizeBytes = hasNewBytes ? pdfBytes!.length : updated.fileSizeBytes;
    }
    if (typeof updated.pageCount === 'number' && updated.pageCount > 0) {
      patch.pageCount = updated.pageCount;
    }
    if (isBinaryMaterial) {
      patch.pdfStoredInFirestore = hasNewBytes ? true : Boolean(updated.pdfStoredInFirestore);
      patch.pdfChunkCount = chunksCount;
    }

    const docRef = doc(db, 'materials', safeId);
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      return await saveMaterialToFirestore({ ...updated, id: safeId }, user, pdfBytes);
    }

    await updateDoc(docRef, patch);

    if (hasNewBytes) {
      if (existingSnap.data()?.pdfStoredInFirestore === true) {
        await deleteAllPdfChunks(safeId);
      }
      await writePdfChunks(safeId, pdfBytes!);
    }

    return {
      ...updated,
      id: safeId,
      status: targetStatus,
      ...(isBinaryMaterial
        ? {
            pdfStoredInFirestore: hasNewBytes ? true : updated.pdfStoredInFirestore,
            pdfChunkCount: chunksCount,
          }
        : {}),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function moderateMaterialInFirestore(
  materialId: string,
  nextStatus: 'approved' | 'rejected',
  adminUser: User
): Promise<void> {
  const safeId = sanitizeSafeId(materialId);
  const path = `materials/${safeId}`;
  try {
    await updateDoc(doc(db, 'materials', safeId), {
      status: nextStatus,
      reviewedBy: (adminUser.email || ADMIN_EMAIL).slice(0, 160),
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMaterialFromFirestore(materialId: string): Promise<void> {
  const safeId = sanitizeSafeId(materialId);
  const path = `materials/${safeId}`;
  try {
    await deleteAllPdfChunks(safeId);
    await deleteDoc(doc(db, 'materials', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadModuleLogosFromFirestore(): Promise<Record<string, ModuleLogoRecord>> {
  const path = 'moduleLogos';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('isPublic', '==', true), limit(30))
    );
    const result: Record<string, ModuleLogoRecord> = {};
    for (const d of snap.docs) {
      const data = d.data();
      if (typeof data.dataUrl === 'string' && data.dataUrl.startsWith('data:image/')) {
        result[d.id] = {
          moduleId: d.id,
          dataUrl: data.dataUrl,
          mimeType: String(data.mimeType ?? 'image/webp'),
          updatedAtMs:
            typeof data.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : undefined,
        };
      }
    }
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveModuleLogoToFirestore(
  moduleId: string,
  dataUrl: string,
  mimeType: string,
  adminUser: User
): Promise<ModuleLogoRecord> {
  const safeId = sanitizeSafeId(moduleId);
  const path = `moduleLogos/${safeId}`;
  if (dataUrl.length > 440_000) {
    throw new Error('Compressed logo still exceeds 440KB Firestore limit.');
  }
  try {
    await setDoc(doc(db, 'moduleLogos', safeId), {
      moduleId: safeId,
      dataUrl,
      mimeType,
      isPublic: true,
      updatedBy: (adminUser.email || ADMIN_EMAIL).slice(0, 160),
      updatedAt: serverTimestamp(),
    });
    return {
      moduleId: safeId,
      dataUrl,
      mimeType,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function compressImageToFirestoreDataUrl(
  source: string | File,
  maxDimension = 192
): Promise<{ dataUrl: string; mimeType: string }> {
  const objectUrl = typeof source === 'string' ? source : URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load logo image for optimization.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || maxDimension) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || maxDimension) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas context unavailable.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/webp', 0.88);
    let mimeType = 'image/webp';
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/png');
      mimeType = 'image/png';
    }
    if (dataUrl.length > 420_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      mimeType = 'image/jpeg';
    }
    return { dataUrl, mimeType };
  } finally {
    if (typeof source !== 'string') {
      URL.revokeObjectURL(objectUrl);
    }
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
