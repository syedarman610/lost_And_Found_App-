import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_ADMIN_EMAIL = 'syedarman0915@gmail.com';

export type FbUserRole = 'student' | 'faculty' | 'security';
export type FbRoleLabel = 'Student' | 'Faculty' | 'Campus Security';

export const ALLOWED_CATEGORIES = [
  'Electronics',
  'Keys & IDs',
  'Bags & Clothing',
  'Books & Notes',
  'Accessories',
  'Other',
] as const;

export const ALLOWED_BUILDINGS = [
  'CSIT Department',
  'Electrical Department',
  'Cafeteria',
  'Mechanical Department',
  'UET Mosque',
  'Parking',
  'Civil Department',
  'Computer System Department',
  'CMS',
] as const;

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
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface FbUserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: FbUserRole;
  departmentOrYear: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FbCampusItem {
  id: string;
  posterId: string;
  posterName: string;
  posterRole: FbRoleLabel;
  type: 'lost' | 'found';
  status: 'active' | 'returned' | 'archived';
  title: string;
  category: string;
  building: string;
  spot: string;
  description: string;
  photo: string;
  verificationQuestion: string;
  heldBySecurity: boolean;
  securityRef: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FbConversation {
  id: string;
  itemId: string;
  itemTitle: string;
  posterId: string;
  posterName: string;
  posterRole: FbRoleLabel;
  claimantId: string;
  claimantName: string;
  claimantRole: FbRoleLabel;
  verificationQuestion: string;
  verificationAnswer: string;
  status: 'open' | 'resolved' | 'closed';
  lastMessageText: string;
  lastMessageAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FbChatMessage {
  id: string;
  conversationId: string;
  posterId: string;
  claimantId: string;
  senderId: string;
  text: string;
  createdAt?: Timestamp | null;
}

export interface FbModerationReport {
  id: string;
  itemId: string;
  itemTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  status: 'pending' | 'dismissed' | 'archived';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

function assertValidId(id: string, label: string): string {
  if (!VALID_ID_REGEX.test(id)) {
    throw new Error(`Invalid ${label} identifier.`);
  }
  return id;
}

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/')) return true;
  if (/^data:image\/(jpeg|png|webp);base64,/.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatTimestampRelative(ts?: Timestamp | null): string {
  if (!ts) return 'Just now';
  const diffMs = Date.now() - ts.toMillis();
  if (Number.isNaN(diffMs) || diffMs < 60_000) return 'Just now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function compressImageFileToDataUrl(file: File): Promise<string> {
  const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!allowed.has(file.type)) {
    return Promise.reject(new Error('Only JPEG, PNG, or WebP images are allowed.'));
  }
  if (file.size > 5 * 1024 * 1024) {
    return Promise.reject(new Error('Image must be smaller than 5 MB.'));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        let result = canvas.toDataURL('image/jpeg', 0.72);
        if (result.length > 115_000) {
          result = canvas.toDataURL('image/jpeg', 0.5);
        }
        if (result.length > 118_000) {
          reject(new Error('Compressed photo is still too large for Firestore.'));
          return;
        }
        resolve(result);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function toRoleLabel(role: FbUserRole): FbRoleLabel {
  if (role === 'security') return 'Campus Security';
  if (role === 'faculty') return 'Faculty';
  return 'Student';
}

export async function signInWithGoogleFirebase(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuth(
  callback: (user: User | null) => void
): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function checkIsFirebaseAdmin(user: User): Promise<boolean> {
  if (
    user.emailVerified &&
    user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
  ) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureFirebaseUserProfile(
  user: User
): Promise<{ profile: FbUserProfile; isNew: boolean }> {
  const uid = assertValidId(user.uid, 'user');
  const path = `users/${uid}`;
  const isAdmin = await checkIsFirebaseAdmin(user);

  let existingSnap;
  try {
    existingSnap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists()) {
    const data = existingSnap.data() as FbUserProfile;
    if (isAdmin && data.role !== 'security') {
      try {
        await updateDoc(doc(db, 'users', uid), {
          role: 'security',
          updatedAt: serverTimestamp(),
        });
        return { profile: { ...data, role: 'security' }, isNew: false };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
    return { profile: data, isNew: false };
  }

  const email = clampString(user.email || '', 254);
  if (email.length < 3) {
    throw new Error('Verified Google email address is required.');
  }

  const displayName = clampString(
    user.displayName || email.split('@')[0] || 'Campus Member',
    80
  );
  const initialRole: FbUserRole = isAdmin ? 'security' : 'student';

  try {
    await setDoc(doc(db, 'users', uid), {
      uid,
      email,
      displayName,
      role: initialRole,
      departmentOrYear: isAdmin ? 'Campus Safety & Lost Desk' : '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    profile: {
      uid,
      email,
      displayName,
      role: initialRole,
      departmentOrYear: isAdmin ? 'Campus Safety & Lost Desk' : '',
    },
    isNew: true,
  };
}

export async function updateFirebaseUserProfile(input: {
  uid: string;
  displayName: string;
  role: FbUserRole;
  departmentOrYear: string;
  isAdmin: boolean;
}) {
  const uid = assertValidId(input.uid, 'user');
  const path = `users/${uid}`;
  const safeName = clampString(input.displayName, 80);
  if (!safeName) throw new Error('Display name is required.');

  const safeRole: FbUserRole =
    input.role === 'security' && input.isAdmin
      ? 'security'
      : input.role === 'faculty'
        ? 'faculty'
        : 'student';

  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: safeName,
      role: safeRole,
      departmentOrYear: clampString(input.departmentOrYear, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToFirebaseItems(
  onData: (items: FbCampusItem[]) => void
): Unsubscribe {
  const path = 'items';
  const q = query(
    collection(db, 'items'),
    where('status', 'in', ['active', 'returned'])
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as FbCampusItem)
        .sort(
          (a, b) =>
            (b.createdAt?.toMillis() ?? Date.now()) -
            (a.createdAt?.toMillis() ?? Date.now())
        );
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createFirebaseItem(input: {
  posterId: string;
  posterName: string;
  posterRole: FbRoleLabel;
  type: 'lost' | 'found';
  title: string;
  category: string;
  building: string;
  spot: string;
  description: string;
  photo: string;
  verificationQuestion: string;
  heldBySecurity: boolean;
  securityRef: string;
}): Promise<string> {
  const posterId = assertValidId(input.posterId, 'poster');
  const itemRef = doc(collection(db, 'items'));
  const itemId = assertValidId(itemRef.id, 'item');
  const path = `items/${itemId}`;

  const title = clampString(input.title, 120);
  if (title.length < 2) {
    throw new Error('Title must be at least 2 characters.');
  }

  const category = (ALLOWED_CATEGORIES as readonly string[]).includes(input.category)
    ? input.category
    : 'Other';
  const building = (ALLOWED_BUILDINGS as readonly string[]).includes(input.building)
    ? input.building
    : 'CSIT Department';

  const safePhoto =
    input.photo && isSafeImageUrl(input.photo) && input.photo.length <= 120_000
      ? input.photo
      : '';

  try {
    await setDoc(itemRef, {
      id: itemId,
      posterId,
      posterName: clampString(input.posterName, 80) || 'Campus Member',
      posterRole: input.posterRole,
      type: input.type,
      status: 'active',
      title,
      category,
      building,
      spot: clampString(input.spot || 'General area', 160),
      description: clampString(
        input.description || 'Posted via CampusFind mobile app.',
        1000
      ),
      photo: safePhoto,
      verificationQuestion: clampString(input.verificationQuestion, 240),
      heldBySecurity: input.heldBySecurity,
      securityRef: clampString(input.securityRef, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return itemId;
}

export async function markFirebaseItemReturned(itemId: string) {
  const id = assertValidId(itemId, 'item');
  const path = `items/${id}`;
  try {
    await updateDoc(doc(db, 'items', id), {
      status: 'returned',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markFirebaseItemHeldBySecurity(
  itemId: string,
  securityRef: string
) {
  const id = assertValidId(itemId, 'item');
  const path = `items/${id}`;
  try {
    await updateDoc(doc(db, 'items', id), {
      heldBySecurity: true,
      securityRef: clampString(securityRef, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToFirebaseConversations(
  uid: string,
  onData: (conversations: FbConversation[]) => void
): Unsubscribe {
  const safeUid = assertValidId(uid, 'user');
  let asPoster: FbConversation[] = [];
  let asClaimant: FbConversation[] = [];

  const emitMerged = () => {
    const map = new Map<string, FbConversation>();
    for (const c of [...asPoster, ...asClaimant]) {
      map.set(c.id, c);
    }
    const sorted = Array.from(map.values()).sort(
      (a, b) =>
        (b.lastMessageAt?.toMillis() ?? Date.now()) -
        (a.lastMessageAt?.toMillis() ?? Date.now())
    );
    onData(sorted);
  };

  const unsubPoster = onSnapshot(
    query(collection(db, 'conversations'), where('posterId', '==', safeUid)),
    (snap) => {
      asPoster = snap.docs.map((d) => d.data() as FbConversation);
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'conversations')
  );

  const unsubClaimant = onSnapshot(
    query(collection(db, 'conversations'), where('claimantId', '==', safeUid)),
    (snap) => {
      asClaimant = snap.docs.map((d) => d.data() as FbConversation);
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'conversations')
  );

  return () => {
    unsubPoster();
    unsubClaimant();
  };
}

export function subscribeToFirebaseMessages(
  conversation: FbConversation,
  currentUid: string,
  onData: (messages: FbChatMessage[]) => void
): Unsubscribe {
  const convId = assertValidId(conversation.id, 'conversation');
  const uid = assertValidId(currentUid, 'user');
  const roleField =
    conversation.posterId === uid ? 'posterId' : 'claimantId';
  const path = `conversations/${convId}/messages`;

  const q = query(
    collection(db, 'conversations', convId, 'messages'),
    where('conversationId', '==', convId),
    where(roleField, '==', uid)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as FbChatMessage)
        .sort(
          (a, b) =>
            (a.createdAt?.toMillis() ?? Date.now()) -
            (b.createdAt?.toMillis() ?? Date.now())
        );
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createFirebaseConversation(input: {
  itemId: string;
  itemTitle: string;
  posterId: string;
  posterName: string;
  posterRole: FbRoleLabel;
  claimantId: string;
  claimantName: string;
  claimantRole: FbRoleLabel;
  verificationQuestion: string;
  verificationAnswer: string;
}): Promise<string> {
  const itemId = assertValidId(input.itemId, 'item');
  const posterId = assertValidId(input.posterId, 'poster');
  const claimantId = assertValidId(input.claimantId, 'claimant');
  if (posterId === claimantId) {
    throw new Error('You cannot start a claim chat on your own post.');
  }

  const convId = assertValidId(`${itemId}_${claimantId}`.slice(0, 128), 'conversation');
  const convRef = doc(db, 'conversations', convId);

  let existing;
  try {
    existing = await getDoc(convRef);
  } catch {
    existing = null;
  }
  if (existing && existing.exists()) {
    return convId;
  }

  const answer = clampString(input.verificationAnswer, 500);
  if (!answer) {
    throw new Error('Verification answer is required.');
  }

  const firstText = clampString(
    `Verification note: "${answer}". Could we arrange a return?`,
    2000
  );
  const msgRef = doc(collection(db, 'conversations', convId, 'messages'));
  const msgId = assertValidId(msgRef.id, 'message');

  const batch = writeBatch(db);
  batch.set(convRef, {
    id: convId,
    itemId,
    itemTitle: clampString(input.itemTitle, 120),
    posterId,
    posterName: clampString(input.posterName, 80),
    posterRole: input.posterRole,
    claimantId,
    claimantName: clampString(input.claimantName, 80),
    claimantRole: input.claimantRole,
    verificationQuestion: clampString(input.verificationQuestion, 240),
    verificationAnswer: answer,
    status: 'open',
    lastMessageText: clampString(firstText, 300),
    lastMessageAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(msgRef, {
    id: msgId,
    conversationId: convId,
    posterId,
    claimantId,
    senderId: claimantId,
    text: firstText,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${convId}`);
  }
  return convId;
}

export async function sendFirebaseMessage(input: {
  conversation: FbConversation;
  senderId: string;
  text: string;
}) {
  const convId = assertValidId(input.conversation.id, 'conversation');
  const senderId = assertValidId(input.senderId, 'sender');
  const text = clampString(input.text, 2000);
  if (!text) return;

  const convRef = doc(db, 'conversations', convId);
  const msgRef = doc(collection(db, 'conversations', convId, 'messages'));
  const msgId = assertValidId(msgRef.id, 'message');

  const batch = writeBatch(db);
  batch.update(convRef, {
    lastMessageText: clampString(text, 300),
    lastMessageAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(msgRef, {
    id: msgId,
    conversationId: convId,
    posterId: input.conversation.posterId,
    claimantId: input.conversation.claimantId,
    senderId,
    text,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `conversations/${convId}/messages/${msgId}`
    );
  }
}

export async function submitFirebaseReport(input: {
  itemId: string;
  itemTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
}) {
  const itemId = assertValidId(input.itemId, 'item');
  const reporterId = assertValidId(input.reporterId, 'reporter');
  const reportRef = doc(collection(db, 'reports'));
  const reportId = assertValidId(reportRef.id, 'report');
  const path = `reports/${reportId}`;

  const reason = clampString(input.reason, 200);
  if (reason.length < 2) {
    throw new Error('Please select or enter a report reason.');
  }

  try {
    await setDoc(reportRef, {
      id: reportId,
      itemId,
      itemTitle: clampString(input.itemTitle, 120) || 'Campus Item',
      reporterId,
      reporterName: clampString(input.reporterName, 80) || 'Campus Member',
      reason,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToFirebaseReports(
  uid: string,
  userEmail: string,
  onData: (reports: FbModerationReport[]) => void
): Unsubscribe {
  const safeUid = assertValidId(uid, 'user');
  const isBootstrapped =
    userEmail.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

  const q = isBootstrapped
    ? query(collection(db, 'reports'))
    : query(collection(db, 'reports'), where('reporterId', '==', safeUid));

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as FbModerationReport)
        .sort(
          (a, b) =>
            (b.createdAt?.toMillis() ?? Date.now()) -
            (a.createdAt?.toMillis() ?? Date.now())
        );
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'reports')
  );
}

export async function resolveFirebaseReport(input: {
  reportId: string;
  itemId: string;
  archiveItem: boolean;
}) {
  const reportId = assertValidId(input.reportId, 'report');
  const itemId = assertValidId(input.itemId, 'item');

  const batch = writeBatch(db);
  batch.update(doc(db, 'reports', reportId), {
    status: input.archiveItem ? 'archived' : 'dismissed',
    updatedAt: serverTimestamp(),
  });
  if (input.archiveItem) {
    batch.update(doc(db, 'items', itemId), {
      status: 'archived',
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reports/${reportId}`);
  }
}

export async function fetchAllFirebaseReportsOnce(): Promise<FbModerationReport[]> {
  try {
    const snap = await getDocs(collection(db, 'reports'));
    return snap.docs.map((d) => d.data() as FbModerationReport);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}
