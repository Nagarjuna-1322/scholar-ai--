import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import {
  FeePlanState,
  SavedApplication,
  Scholarship,
  StudentProfile,
} from '../types/scholarship';

export interface UserCloudState {
  profile: StudentProfile;
  savedApplications: SavedApplication[];
  compareIds: number[];
  feePlan: FeePlanState;
  updatedAt?: string;
}

const USERS_COLLECTION = 'users';
const SCHOLARSHIPS_COLLECTION = 'scholarships';

export async function fetchUserCloudState(uid: string): Promise<UserCloudState | null> {
  if (!db) return null;
  const userRef = doc(db, USERS_COLLECTION, uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) return null;

  const data = snap.data() as Partial<UserCloudState>;
  if (!data.profile) return null;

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
}

export async function saveUserCloudState(uid: string, state: UserCloudState): Promise<void> {
  if (!db) return;
  const userRef = doc(db, USERS_COLLECTION, uid);
  await setDoc(
    userRef,
    {
      ...state,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function fetchActiveScholarshipsFromFirestore(): Promise<Scholarship[]> {
  if (!db) return [];
  const scholarshipsRef = collection(db, SCHOLARSHIPS_COLLECTION);
  const q = query(scholarshipsRef, where('application_status', '==', 'Open'));
  const snap = await getDocs(q);
  const items: Scholarship[] = [];
  snap.forEach((docSnap) => {
    items.push(docSnap.data() as Scholarship);
  });
  items.sort((a, b) => (a.deadline || '').localeCompare(b.deadline || ''));
  return items;
}
