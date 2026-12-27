export type ScreenRoute =
  | 'discover'
  | 'browse'
  | 'detail'
  | 'compare'
  | 'tracker'
  | 'portals'
  | 'eligibility';

export type ScholarshipCategory = 'Government' | 'Private';

export type ProviderType =
  | 'Central Government'
  | 'State Government'
  | 'AICTE / Statutory'
  | 'UGC / Research'
  | 'PSU / Corporate CSR'
  | 'Private Foundation';

export type SocialCategory = 'Unspecified' | 'General' | 'OBC' | 'SC' | 'ST' | 'EWS' | 'Minority';

export type GenderOption = 'All' | 'Female' | 'Male' | 'Prefer not to say';

export type ApplicationStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Submitted'
  | 'Awarded';

export type EligibilityStatus =
  | 'Eligible'
  | 'Possibly Eligible'
  | 'Not Eligible';

export interface Scholarship {
  id: number;
  title: string;
  provider: string;
  category: ScholarshipCategory | string;
  provider_type: ProviderType | string;
  eligible_courses: string[];
  education_level: string;
  level: string;
  field_of_study: string;
  academic_years?: string[];
  eligible_states: string[];
  region: string;
  eligible_categories: string[];
  gender_requirement?: 'All' | 'Female' | string;
  manual_eligibility_notes?: string;
  min_marks_percent: number;
  income_limit: number;
  disability_required?: boolean;
  armed_forces_ward_only?: boolean;
  deadline: string; // YYYY-MM-DD, or empty for non-fixed date
  deadline_mode?: 'rolling' | 'varies';
  description: string;
  apply_link: string;
  link: string;
  official_source_url?: string;
  source_portal: string;
  tags: string[];
  amount: number;
  amount_label: string;
  annual_amount_numeric: number;
  required_documents: string[];
  application_steps: string[];
  selection_process?: string;
  combinable_rules?: string;
  verification_status: string;
  last_verified_at: string;
  application_status: 'Open' | 'Closed' | 'Upcoming' | string;
  isExpired?: boolean;
  isNew?: boolean;
  groundingSources?: Array<{ title: string; uri: string }>;
  eligibility: {
    description: string;
    minMarks?: number;
    maxIncome?: number;
  };
}

export interface ExpiredScholarshipRecord {
  id: number;
  title: string;
  provider: string;
  deadline: string;
  category: string;
  reason: string;
}

export interface SyncMetadata {
  lastSyncedAt: string | null;
  addedCount: number;
  removedCount: number;
  groundingSources: Array<{ title: string; uri: string }>;
  summary: string;
}

export interface StudentProfile {
  name: string;
  course: string;
  academic_year: string;
  marks_percent: number;
  income: number;
  state: string;
  category: SocialCategory;
  gender: GenderOption;
  is_specially_abled: boolean;
  is_armed_forces_ward: boolean;
  completed_documents: string[];
}

export interface EligibilityEvaluation {
  scholarshipId: number;
  status: EligibilityStatus;
  statusLabel: string;
  compatibilityScore: number;
  summaryReason: string;
  matchedCriteria: string[];
  unmetCriteria: string[];
  missingInformation: string[];
  missingDocuments: string[];
  daysLeft: number;
  isWindowOpen: boolean;
}

export interface SavedApplication {
  scholarshipId: number;
  savedAt: string;
  status: ApplicationStatus;
  completedDocs: string[];
  notes: string;
}

export interface FeePlanState {
  tuitionFee: number;
  hostelExpense: number;
  booksAndLaptop: number;
  transportAndLiving: number;
  selectedPlanIds: number[];
}

export interface FilterState {
  query: string;
  category: 'All' | 'Government' | 'Private';
  providerTypes: string[];
  courses: string[];
  state: string;
  socialCategory: 'All' | SocialCategory;
  womenOnly: boolean;
  closingSoonOnly: boolean;
  includeClosed: boolean;
  sortBy: 'deadline' | 'amount' | 'match' | 'title';
}

export interface OfficialPortal {
  name: string;
  org: string;
  url: string;
  description: string;
  tag: string;
  type: 'Government' | 'Corporate CSR';
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}
