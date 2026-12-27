import type { FeePlanState, StudentProfile, SavedApplication } from '../types/scholarship';

export function emptyProfile(name = 'Student Applicant'): StudentProfile {
  return { name, course: '', academic_year: '', marks_percent: 0, income: 0,
    state: 'All India', category: 'Unspecified', gender: 'Prefer not to say',
    is_specially_abled: false, is_armed_forces_ward: false, completed_documents: [] };
}
export function emptyFeePlan(): FeePlanState {
  return { tuitionFee: 0, hostelExpense: 0, booksAndLaptop: 0, transportAndLiving: 0, selectedPlanIds: [] };
}
export function emptyWorkspace(name?: string) {
  return { profile: emptyProfile(name), savedApplications: [] as SavedApplication[], compareIds: [] as number[], feePlan: emptyFeePlan() };
}
export function createSessionFence() {
  let revision = 0;
  let owner: string | null = null;
  let ready = false;
  return {
    begin(uid: string | null) { owner = uid; ready = false; return ++revision; },
    isCurrent(token: number, uid: string | null) { return token === revision && owner === uid; },
    finish(token: number, uid: string | null) {
      if (token !== revision || owner !== uid) return false;
      ready = true;
      return true;
    },
    canUse(uid: string | null) { return ready && !!uid && owner === uid; },
    invalidate() { revision++; ready = false; owner = null; },
  };
}
