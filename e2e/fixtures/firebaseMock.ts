// Local browser integration fixture. Referenced ONLY by vite.qa.config.ts.
type User = { uid: string; email: string; displayName: string; emailVerified: boolean; photoURL: null; metadata: { lastSignInTime: string } };
const userKey = 'scholar-qa-auth';
const read = (key: string) => { const value = localStorage.getItem(key); return value ? JSON.parse(value) : null; };
const session = { currentUser: read(userKey) as User | null };
const listeners = new Set<(user: User | null) => unknown>();
const announce = (user: User | null) => {
  session.currentUser = user;
  if (user) localStorage.setItem(userKey, JSON.stringify(user)); else localStorage.removeItem(userKey);
  for (const listener of listeners) void listener(user);
};
const create = (email: string): User => ({
  uid: email.startsWith('alice') ? 'alice' : 'bob', email, displayName: email.split('@')[0],
  emailVerified: true, photoURL: null, metadata: { lastSignInTime: new Date().toISOString() },
});
export function initializeApp() { return {}; }
export function getApps() { return []; }
export function getAuth() { return session; }
export function getFirestore() { return {}; }
export class GoogleAuthProvider { setCustomParameters() {} }
export function onAuthStateChanged(_auth: unknown, listener: (user: User | null) => unknown) {
  listeners.add(listener); queueMicrotask(() => { if (listeners.has(listener)) void listener(session.currentUser); });
  return () => listeners.delete(listener);
}
export async function signInWithEmailAndPassword(_auth: unknown, email: string) {
  if (!['alice@example.test','bob@example.test'].includes(email)) throw Error('QA fixture users only');
  const user = create(email); announce(user); return { user };
}
export const createUserWithEmailAndPassword = signInWithEmailAndPassword;
export async function signInWithPopup() { return signInWithEmailAndPassword(null, 'alice@example.test'); }
export async function updateProfile(user: User, patch: Partial<User>) { Object.assign(user, patch); }
export async function signOut() { announce(null); }
export async function sendPasswordResetEmail() {}
export async function sendEmailVerification() {}
export function doc(_db: unknown, collection: string, uid: string) { return { collection, uid }; }
export async function getDocFromServer(ref: { collection: string; uid: string }) {
  await new Promise(resolve => setTimeout(resolve, 900));
  const data = read('scholar-qa-cloud:' + ref.uid);
  return { exists: () => !!data, data: () => data };
}
export async function setDoc(ref: { collection: string; uid: string }, payload: unknown) {
  if (session.currentUser?.uid !== ref.uid) throw Error('Mock account mismatch');
  localStorage.setItem('scholar-qa-cloud:' + ref.uid, JSON.stringify(payload));
  localStorage.setItem('scholar-qa-write:' + ref.uid, String(Number(localStorage.getItem('scholar-qa-write:' + ref.uid) || 0) + 1));
}
export function collection() { return {}; }
export function query() { return {}; }
export function where() { return {}; }
export async function getDocs() { return { forEach() {} }; }
