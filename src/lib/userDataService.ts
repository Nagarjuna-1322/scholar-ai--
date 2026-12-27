import { collection, doc, getDocFromServer, getDocs, query, setDoc, where } from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  ApplicationStatus,
  FeePlanState,
  SavedApplication,
  Scholarship,
  StudentProfile,
} from '../types/scholarship';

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
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface UserCloudState {
  profile: StudentProfile;
  savedApplications: SavedApplication[];
  compareIds: number[];
  feePlan: FeePlanState;
  updatedAt?: string;
}

const USERS_COLLECTION = 'users';
const SCHOLARSHIPS_COLLECTION = 'scholarships';

const VALID_STATUSES: ReadonlySet<ApplicationStatus> = new Set([
  'Not Started',
  'In Progress',
  'Submitted',
  'Awarded',
]);

function clampString(value: unknown, maxLength: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, maxLength);
}

function clampNonNegativeNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

export function sanitizeUserCloudState(state: UserCloudState): UserCloudState {
  const sourceProfile = state.profile ?? {} as StudentProfile;
  const marksRaw = Number(sourceProfile.marks_percent);
  const marks = Number.isFinite(marksRaw) ? Math.min(100, Math.max(0, marksRaw)) : 0;

  const profile: StudentProfile = {
    name: clampString(sourceProfile.name, 120, 'Student Applicant'),
    course: clampString(sourceProfile.course, 100),
    academic_year: clampString(sourceProfile.academic_year, 60),
    marks_percent: marks,
    income: clampNonNegativeNumber(sourceProfile.income, 0),
    state: clampString(sourceProfile.state, 100, 'All India'),
    category: clampString(sourceProfile.category, 40, 'Unspecified') as StudentProfile['category'],
    gender: clampString(sourceProfile.gender, 40, 'Prefer not to say') as StudentProfile['gender'],
    is_specially_abled: Boolean(sourceProfile.is_specially_abled),
    is_armed_forces_ward: Boolean(sourceProfile.is_armed_forces_ward),
    completed_documents: Array.isArray(sourceProfile.completed_documents)
      ? sourceProfile.completed_documents
          .filter((d): d is string => typeof d === 'string')
          .map((d) => d.slice(0, 150))
          .slice(0, 50)
      : [],
  };

  const savedApplications: SavedApplication[] = Array.isArray(state.savedApplications)
    ? state.savedApplications
        .filter((item) => item && typeof item.scholarshipId === 'number')
        .slice(0, 200)
        .map((item) => ({
          scholarshipId: item.scholarshipId,
          savedAt: clampString(item.savedAt, 40),
          status: VALID_STATUSES.has(item.status) ? item.status : 'Not Started',
          completedDocs: Array.isArray(item.completedDocs)
            ? item.completedDocs
                .filter((d): d is string => typeof d === 'string')
                .map((d) => d.slice(0, 200))
                .slice(0, 50)
            : [],
          notes: clampString(item.notes, 2000),
        }))
    : [];

  const compareIds: number[] = Array.isArray(state.compareIds)
    ? [...new Set(state.compareIds.filter((id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0))].slice(0, 3)
    : [];

  const feePlan: FeePlanState = {
    tuitionFee: clampNonNegativeNumber(state.feePlan?.tuitionFee, 0),
    hostelExpense: clampNonNegativeNumber(state.feePlan?.hostelExpense, 0),
    booksAndLaptop: clampNonNegativeNumber(state.feePlan?.booksAndLaptop, 0),
    transportAndLiving: clampNonNegativeNumber(state.feePlan?.transportAndLiving, 0),
    selectedPlanIds: Array.isArray(state.feePlan?.selectedPlanIds)
      ? state.feePlan.selectedPlanIds
          .filter((id): id is number => typeof id === 'number' && Number.isFinite(id))
          .slice(0, 50)
      : [],
  };

  return {
    profile,
    savedApplications,
    compareIds,
    feePlan,
    updatedAt: new Date().toISOString(),
  };
}

export async function fetchUserCloudState(uid: string): Promise<UserCloudState | null> {
  if (!db || auth?.currentUser?.uid !== uid) throw new Error('Workspace identity unavailable');
  const path = `${USERS_COLLECTION}/${uid}`;
  try {
    const userRef = doc(db, USERS_COLLECTION, uid);
    const snap = await getDocFromServer(userRef);
    if (!snap.exists()) return null;

    const data = snap.data() as Partial<UserCloudState>;
    if (!data.profile) throw new Error('Existing cloud workspace requires review');

    return {
      profile: data.profile,
      savedApplications: Array.isArray(data.savedApplications) ? data.savedApplications : [],
      compareIds: Array.isArray(data.compareIds) ? data.compareIds : [],
      feePlan: data.feePlan ?? {
        tuitionFee: 110000,
        hostelExpense: 60000,
        booksAndLaptop: 15000,
        transportAndLiving: 10000,
        selectedPlanIds: [],
      },
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserCloudState(uid: string, state: UserCloudState): Promise<void> {
  if (!db || auth?.currentUser?.uid !== uid || !auth.currentUser.emailVerified) throw new Error('Verified workspace identity required');
  const path = `${USERS_COLLECTION}/${uid}`;
  try {
    const userRef = doc(db, USERS_COLLECTION, uid);
    const payload = sanitizeUserCloudState(state);
    await setDoc(userRef, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchActiveScholarshipsFromFirestore(): Promise<Scholarship[]> {
  if (!db) return [];
  try {
    const scholarshipsRef = collection(db, SCHOLARSHIPS_COLLECTION);
    const q = query(scholarshipsRef, where('application_status', '==', 'Open'));
    const snap = await getDocs(q);
    const items: Scholarship[] = [];
    snap.forEach((docSnap) => {
      items.push(docSnap.data() as Scholarship);
    });
    items.sort((a, b) => (a.deadline || '').localeCompare(b.deadline || ''));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, SCHOLARSHIPS_COLLECTION);
  }
}
