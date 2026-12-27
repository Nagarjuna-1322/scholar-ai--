import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { applyVerifiedDeadlineCorrection } from '../functions/src/verifiedDeadlineCorrections.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

interface PersistedLiveAdditions {
  lastSyncedAt: string | null;
  addedScholarships: ServerScholarship[];
}

const LIVE_CACHE_PATH = path.join(os.tmpdir(), 'scholar-ai-live-additions.json');
const SYNC_COOLDOWN_MS = 6 * 60 * 60 * 1000; // Refresh every 6 hours automatically in backend

let syncCache: SyncCache | null = null;
let lastSyncTimestampMs = 0;
let inFlightSync: Promise<{ data: SyncCache; error?: string }> | null = null;
let schedulerStarted = false;

export function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function loadBaselineCatalog(): ServerScholarship[] {
  const candidatePaths = [
    path.resolve(__dirname, '..', 'src', 'data', 'scholarAiData.json'),
    path.resolve(process.cwd(), 'src', 'data', 'scholarAiData.json'),
  ];
  const dataPath = candidatePaths.find((candidate) => fs.existsSync(candidate)) ?? candidatePaths[0];
  const raw = fs.readFileSync(dataPath, 'utf8');
  return JSON.parse(raw) as ServerScholarship[];
}

function loadPersistedAdditions(): PersistedLiveAdditions {
  try {
    if (!fs.existsSync(LIVE_CACHE_PATH)) {
      return { lastSyncedAt: null, addedScholarships: [] };
    }
    const parsed = JSON.parse(fs.readFileSync(LIVE_CACHE_PATH, 'utf8')) as PersistedLiveAdditions;
    return {
      lastSyncedAt: typeof parsed?.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      addedScholarships: Array.isArray(parsed?.addedScholarships) ? parsed.addedScholarships : [],
    };
  } catch {
    return { lastSyncedAt: null, addedScholarships: [] };
  }
}

function savePersistedAdditions(data: PersistedLiveAdditions): void {
  try {
    fs.writeFileSync(LIVE_CACHE_PATH, JSON.stringify(data), 'utf8');
  } catch {
    // Ignore read-only filesystem errors in serverless environments
  }
}

export function partitionExpired(
  items: ServerScholarship[],
  todayIso: string
): { active: ServerScholarship[]; expired: ExpiredArchiveItem[] } {
  const active: ServerScholarship[] = [];
  const expired: ExpiredArchiveItem[] = [];

  for (const rawItem of items) {
    const item = applyVerifiedDeadlineCorrection(rawItem);
    const isPast = !item.deadline || item.deadline < todayIso || item.application_status === 'Closed';
    if (isPast) {
      expired.push({
        id: item.id,
        title: item.title,
        provider: item.provider,
        deadline: item.deadline,
        category: item.category,
        reason: `Expired on ${item.deadline}.`,
      });
    } else {
      active.push({
        ...item,
        isExpired: false,
        application_status: 'Open',
      });
    }
  }

  return { active, expired };
}

function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function mergeActiveScholarships(
  baseline: ServerScholarship[],
  added: ServerScholarship[],
  todayIso: string
): { active: ServerScholarship[]; expired: ExpiredArchiveItem[] } {
  const { active: baselineActive, expired: baselineExpired } = partitionExpired(baseline, todayIso);
  const { active: addedActive, expired: addedExpired } = partitionExpired(added, todayIso);

  const seenKeys = new Set<string>();
  const combined: ServerScholarship[] = [];

  for (const item of [...addedActive, ...baselineActive]) {
    const key = normalizeTitleKey(item.title);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    combined.push(item);
  }

  combined.sort((a, b) => a.deadline.localeCompare(b.deadline));

  const expired = [
    ...baselineExpired,
    ...addedExpired.filter((e) => !baselineExpired.some((b) => b.id === e.id)),
  ];

  return { active: combined, expired };
}

function extractJsonArray(text: string): unknown[] {
  const stripped = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(stripped);
    if (Array.isArray(parsed)) return parsed;
    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray((parsed as { scholarships?: unknown[] }).scholarships)
    ) {
      return (parsed as { scholarships: unknown[] }).scholarships;
    }
  } catch {
    const startIdx = stripped.indexOf('[');
    const endIdx = stripped.lastIndexOf(']');
    if (startIdx !== -1 && endIdx > startIdx) {
      const slice = stripped.slice(startIdx, endIdx + 1);
      const parsed = JSON.parse(slice);
      if (Array.isArray(parsed)) return parsed;
    }
  }
  return [];
}

function sanitizeAiScholarship(
  raw: Record<string, unknown>,
  nextId: number,
  todayIso: string,
  groundingSources: Array<{ title: string; uri: string }>
): ServerScholarship | null {
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const provider = typeof raw.provider === 'string' ? raw.provider.trim() : '';
  const deadline = typeof raw.deadline === 'string' ? raw.deadline.trim() : '';
  const applyLink = typeof raw.apply_link === 'string' ? raw.apply_link.trim() : '';

  if (!title || !provider || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return null;
  if (deadline < todayIso) return null;
  if (!applyLink.startsWith('https://') && !applyLink.startsWith('http://')) return null;

  const amountNum =
    typeof raw.amount === 'number' && Number.isFinite(raw.amount) && raw.amount > 0
      ? Math.round(raw.amount)
      : 50000;

  const category = raw.category === 'Government' ? 'Government' : 'Private';
  const providerType =
    typeof raw.provider_type === 'string' && raw.provider_type.trim()
      ? raw.provider_type.trim()
      : category === 'Government'
        ? 'Central Government'
        : 'PSU / Corporate CSR';

  const courses =
    Array.isArray(raw.eligible_courses) && raw.eligible_courses.length > 0
      ? raw.eligible_courses.filter((c): c is string => typeof c === 'string')
      : ['Bachelors', 'Engineering'];

  const states =
    Array.isArray(raw.eligible_states) && raw.eligible_states.length > 0
      ? raw.eligible_states.filter((s): s is string => typeof s === 'string')
      : ['All India'];

  const categories =
    Array.isArray(raw.eligible_categories) && raw.eligible_categories.length > 0
      ? raw.eligible_categories.filter((c): c is string => typeof c === 'string')
      : ['General', 'OBC', 'SC', 'ST', 'EWS'];

  const minMarks =
    typeof raw.min_marks_percent === 'number' &&
    raw.min_marks_percent >= 35 &&
    raw.min_marks_percent <= 95
      ? raw.min_marks_percent
      : 60;

  const incomeLimit =
    typeof raw.income_limit === 'number' && raw.income_limit >= 100000
      ? Math.round(raw.income_limit)
      : 600000;

  const docs =
    Array.isArray(raw.required_documents) && raw.required_documents.length > 0
      ? raw.required_documents.filter((d): d is string => typeof d === 'string')
      : [
          'Previous Academic Mark Sheet',
          'Annual Family Income Certificate',
          'Aadhaar Card & Bank Passbook',
          'Institute Bonafide Certificate',
        ];

  const steps =
    Array.isArray(raw.application_steps) && raw.application_steps.length > 0
      ? raw.application_steps.filter((s): s is string => typeof s === 'string')
      : [
          `Visit the verified official portal (${applyLink}).`,
          'Complete student registration and upload attested academic & income documents.',
          'Submit the application before the official closing date and note your reference ID.',
        ];

  const description =
    typeof raw.description === 'string' && raw.description.trim()
      ? raw.description.trim()
      : `${title} offered by ${provider} for eligible Indian students.`;

  const amountLabel =
    typeof raw.amount_label === 'string' && raw.amount_label.trim()
      ? raw.amount_label.trim()
      : `₹${amountNum.toLocaleString('en-IN')} / year`;

  return {
    id: nextId,
    title,
    provider,
    category,
    provider_type: providerType,
    eligible_courses: courses,
    education_level:
      typeof raw.education_level === 'string' && raw.education_level.trim()
        ? raw.education_level.trim()
        : courses.join(', '),
    level: courses.join(', '),
    field_of_study: courses.join(', '),
    academic_years: ['1st Year', '2nd Year', '3rd Year', '4th Year'],
    eligible_states: states,
    region: states.join(', '),
    eligible_categories: categories,
    gender_requirement: raw.gender_requirement === 'Female' ? 'Female' : 'All',
    min_marks_percent: minMarks,
    income_limit: incomeLimit,
    deadline,
    description,
    apply_link: applyLink,
    link: applyLink,
    official_source_url: applyLink,
    source_portal:
      typeof raw.source_portal === 'string' && raw.source_portal.trim()
        ? raw.source_portal.trim()
        : new URL(applyLink).hostname,
    tags: [category.toLowerCase(), 'verified'],
    amount: amountNum,
    amount_label: amountLabel,
    annual_amount_numeric: amountNum,
    required_documents: docs,
    application_steps: steps,
    combinable_rules:
      typeof raw.combinable_rules === 'string' && raw.combinable_rules.trim()
        ? raw.combinable_rules.trim()
        : category === 'Government'
          ? 'Cannot hold two Central/State government scholarships simultaneously.'
          : 'Corporate CSR grant; verify combinability with state/central portal scholarships.',
    verification_status: 'Verified Source',
    last_verified_at: todayIso,
    application_status: 'Open',
    isExpired: false,
    isNew: true,
    groundingSources,
    eligibility: {
      description,
      minMarks,
      maxIncome: incomeLimit,
    },
  };
}

export function getCurrentScholarshipsSnapshot(): SyncCache {
  const todayIso = getTodayIso();
  if (syncCache) {
    const pruned = partitionExpired(syncCache.activeScholarships, todayIso);
    return {
      ...syncCache,
      activeScholarships: pruned.active,
    };
  }

  const baseline = loadBaselineCatalog();
  const persisted = loadPersistedAdditions();
  const { active, expired } = mergeActiveScholarships(
    baseline,
    persisted.addedScholarships,
    todayIso
  );

  return {
    activeScholarships: active,
    removedExpired: expired,
    lastSyncedAt: persisted.lastSyncedAt,
    addedCount: persisted.addedScholarships.filter(
      (s) => s.deadline >= todayIso && s.application_status !== 'Closed'
    ).length,
    groundingSources: [],
    summary: '',
  };
}

export function formatSyncErrorMessage(err: unknown): string {
  let message = err instanceof Error ? err.message : 'Background scholarship refresh skipped.';
  try {
    const parsed = JSON.parse(message) as {
      error?: { code?: number; message?: string; status?: string };
    };
    if (parsed?.error?.code === 429 || parsed?.error?.status === 'RESOURCE_EXHAUSTED') {
      message = 'Gemini API rate limit reached (429).';
    } else if (parsed?.error?.message) {
      message = parsed.error.message;
    }
  } catch {
    // Keep plain message
  }
  return message;
}

export async function performLiveScholarshipSync(forceRefresh: boolean): Promise<{
  data: SyncCache;
  error?: string;
}> {
  if (inFlightSync && !forceRefresh) {
    return inFlightSync;
  }

  const run = async (): Promise<{ data: SyncCache; error?: string }> => {
    const todayIso = getTodayIso();
    const baseline = loadBaselineCatalog();
    const persisted = loadPersistedAdditions();
    const currentMerged = mergeActiveScholarships(
      baseline,
      persisted.addedScholarships,
      todayIso
    );

    if (
      !forceRefresh &&
      syncCache &&
      Date.now() - lastSyncTimestampMs < SYNC_COOLDOWN_MS
    ) {
      return { data: getCurrentScholarshipsSnapshot() };
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      const state: SyncCache = {
        activeScholarships: currentMerged.active,
        removedExpired: currentMerged.expired,
        lastSyncedAt: persisted.lastSyncedAt,
        addedCount: 0,
        groundingSources: [],
        summary: '',
      };
      syncCache = state;
      return {
        data: state,
        error: 'GEMINI_API_KEY is not configured.',
      };
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const existingTitles = [...baseline, ...persisted.addedScholarships].map((s) => s.title).join('; ');
    const prompt = `Today's date is ${todayIso}. Search the web for currently OPEN, real-world Indian scholarships (National Scholarship Portal NSP, AICTE, State portals, or Corporate CSR foundations like Tata, HDFC, SBI, Kotak, L'Oreal, Reliance, Infosys, Aditya Birla, Mahindra, Google, Microsoft, Colgate Keep India Smiling, Vidyasaarathi, Buddy4Study) whose official application deadline is STRICTLY ON OR AFTER ${todayIso} (late 2026 or 2027 cycle).

Do NOT duplicate any of these existing scholarships: ${existingTitles}.

Return ONLY a valid JSON array (no markdown fences, no commentary) of 5 real-world, currently open scholarships with this exact schema per object:
{
  "title": "Exact official scholarship name",
  "provider": "Sponsoring ministry, state govt, or foundation",
  "category": "Government" or "Private",
  "provider_type": "Central Government" | "State Government" | "AICTE / Statutory" | "UGC / Research" | "PSU / Corporate CSR" | "Private Foundation",
  "eligible_courses": ["Engineering", "Bachelors", "Masters", "Medical", "Science", "Diploma", "Commerce", "Arts"],
  "education_level": "Brief degree level summary",
  "eligible_states": ["All India"] or specific Indian states,
  "eligible_categories": ["General", "OBC", "SC", "ST", "EWS"],
  "gender_requirement": "All" or "Female",
  "min_marks_percent": 60,
  "income_limit": 600000,
  "deadline": "YYYY-MM-DD (must be >= ${todayIso})",
  "description": "2-sentence accurate summary of benefits and eligibility",
  "apply_link": "https://official-portal-url",
  "source_portal": "Official portal name",
  "amount": 50000,
  "amount_label": "e.g., Up to ₹50,000 / year",
  "required_documents": ["Document 1", "Document 2", "Document 3"],
  "application_steps": ["Step 1", "Step 2", "Step 3"],
  "combinable_rules": "Brief combinability rule"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        systemInstruction:
          'You are an academic scholarship verification researcher for Indian students. Use Google Search to verify only real, active 2026-27 scholarships with zero application fees and future deadlines. Output strictly valid JSON array only.',
      },
    });

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const groundingSources = chunks
      .map((chunk) => chunk.web)
      .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
      .slice(0, 8)
      .map((w) => ({
        title: w.title || new URL(w.uri).hostname,
        uri: w.uri,
      }));

    const rawText = response.text ?? '[]';
    const parsedItems = extractJsonArray(rawText);

    const existingTitleKeys = new Set(
      [...baseline, ...persisted.addedScholarships].map((s) => normalizeTitleKey(s.title))
    );
    let nextId =
      Math.max(0, ...baseline.map((s) => s.id), ...persisted.addedScholarships.map((s) => s.id)) +
      1;

    const newlyAdded: ServerScholarship[] = [];
    for (const item of parsedItems) {
      if (!item || typeof item !== 'object') continue;
      const sanitized = sanitizeAiScholarship(
        item as Record<string, unknown>,
        nextId,
        todayIso,
        groundingSources
      );
      if (!sanitized || applyVerifiedDeadlineCorrection(sanitized).isExpired) continue;

      const key = normalizeTitleKey(sanitized.title);
      if (existingTitleKeys.has(key)) continue;

      existingTitleKeys.add(key);
      newlyAdded.push(sanitized);
      nextId += 1;
    }

    const activePersistedAdditions = [
      ...newlyAdded,
      ...persisted.addedScholarships.filter(
        (s) => s.deadline >= todayIso && s.application_status !== 'Closed'
      ),
    ];

    const syncedAt = new Date().toISOString();
    savePersistedAdditions({
      lastSyncedAt: syncedAt,
      addedScholarships: activePersistedAdditions,
    });

    const finalMerged = mergeActiveScholarships(baseline, activePersistedAdditions, todayIso);

    syncCache = {
      activeScholarships: finalMerged.active,
      removedExpired: finalMerged.expired,
      lastSyncedAt: syncedAt,
      addedCount: newlyAdded.length,
      groundingSources,
      summary: '',
    };
    lastSyncTimestampMs = Date.now();

    return { data: syncCache };
  };

  inFlightSync = run().finally(() => {
    inFlightSync = null;
  });

  return inFlightSync;
}

export function triggerBackgroundSyncIfStale(): void {
  const isStale = !syncCache || Date.now() - lastSyncTimestampMs >= SYNC_COOLDOWN_MS;
  if (!isStale || inFlightSync) return;

  // Stamp attempt timestamp immediately to avoid tight retry loops on transient quota errors
  lastSyncTimestampMs = Date.now();
  void performLiveScholarshipSync(false).catch((err) => {
    console.warn('[ScholarAI backend sync]', formatSyncErrorMessage(err));
  });
}

export function startAutomaticBackendScheduler(): void {
  if (schedulerStarted) return;
  schedulerStarted = true;

  // Run an initial silent backend refresh on startup
  triggerBackgroundSyncIfStale();

  // Keep expired scholarships pruned and new real-world schemes updated automatically
  const interval = setInterval(() => {
    void performLiveScholarshipSync(true).catch((err) => {
      console.warn('[ScholarAI scheduled sync]', formatSyncErrorMessage(err));
    });
  }, SYNC_COOLDOWN_MS);

  if (typeof interval.unref === 'function') {
    interval.unref();
  }
}
