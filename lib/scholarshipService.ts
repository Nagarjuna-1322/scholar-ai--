import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyVerifiedDeadlineCorrection } from '../src/data/verifiedDeadlineCorrections.ts';
import { indiaToday, isActiveScholarship, deadlineOrder } from '../src/data/catalogLifecycle.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface ServerScholarship {
  id: number;
  title: string;
  provider: string;
  category: string;
  provider_type: string;
  eligible_courses: string[];
  education_level: string;
  level: string;
  field_of_study: string;
  academic_years?: string[];
  eligible_states: string[];
  region: string;
  eligible_categories: string[];
  gender_requirement?: string;
  min_marks_percent: number;
  income_limit: number;
  disability_required?: boolean;
  armed_forces_ward_only?: boolean;
  deadline: string;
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
  application_status: string;
  isExpired?: boolean;
  isNew?: boolean;
  groundingSources?: Array<{ title: string; uri: string }>;
  eligibility: {
    description: string;
    minMarks?: number;
    maxIncome?: number;
  };
}

export interface ExpiredArchiveItem {
  id: number;
  title: string;
  provider: string;
  deadline: string;
  category: string;
  reason: string;
}

export interface SyncCache {
  activeScholarships: ServerScholarship[];
  removedExpired: ExpiredArchiveItem[];
  lastSyncedAt: string | null;
  addedCount: number;
  groundingSources: Array<{ title: string; uri: string }>;
  summary: string;
}


export function loadBaselineCatalog(): ServerScholarship[] {
  const paths = [
    path.resolve(__dirname, '..', 'src', 'data', 'scholarAiData.json'),
    path.resolve(process.cwd(), 'src', 'data', 'scholarAiData.json'),
  ];
  const dataPath = paths.find((file) => fs.existsSync(file));
  if (!dataPath) throw new Error('Verified scholarship catalog not found');
  return JSON.parse(fs.readFileSync(dataPath, 'utf8')) as ServerScholarship[];
}

export function partitionExpired(items: ServerScholarship[], todayIso: string) {
  const corrected = items.map(applyVerifiedDeadlineCorrection);
  const active = corrected.filter((item) => isActiveScholarship(item, todayIso))
    .sort(deadlineOrder);
  const expired = corrected.filter((item) => item.application_status === 'Closed' ||
    item.isExpired || (!item.deadline_mode && item.deadline < todayIso)).map((item) => ({
      id: item.id, title: item.title, provider: item.provider, deadline: item.deadline,
      category: item.category, reason: 'Closed or past the verified deadline.',
    }));
  return { active, expired };
}

export function getCurrentScholarshipsSnapshot(): SyncCache {
  const catalog = loadBaselineCatalog();
  const { active, expired } = partitionExpired(catalog, indiaToday());
  return {
    activeScholarships: active,
    removedExpired: expired,
    lastSyncedAt: catalog.map((item) => item.last_verified_at).filter(Boolean).sort().at(-1) ?? null,
    addedCount: 0, groundingSources: [], summary: '',
  };
}

// Compatibility for older callers: refresh reads the durable verified catalog;
// discovery and verification run separately through the scheduled catalog updater.
export async function performLiveScholarshipSync(_forceRefresh: boolean) {
  return { data: getCurrentScholarshipsSnapshot() };
}
export function formatSyncErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
