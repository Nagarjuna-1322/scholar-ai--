import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { applyVerifiedDeadlineCorrection } from './verifiedDeadlineCorrections';

if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();
const SCHOLARSHIPS_COLLECTION = 'scholarships';
const SYNC_META_DOC = 'system/syncMetadata';
const SYNC_COOLDOWN_MS = 6 * 60 * 60 * 1000;

export interface FirestoreScholarship {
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

interface SyncMetadataDoc {
  lastSyncedAt: string | null;
  lastSyncTimestampMs: number;
  addedCount: number;
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function loadBaselineCatalog(): FirestoreScholarship[] {
  const candidatePaths = [
    path.resolve(__dirname, '..', 'data', 'scholarAiData.json'),
    path.resolve(__dirname, '..', '..', 'src', 'data', 'scholarAiData.json'),
  ];
  const dataPath = candidatePaths.find((p) => fs.existsSync(p));
  if (!dataPath) return [];
  return JSON.parse(fs.readFileSync(dataPath, 'utf8')) as FirestoreScholarship[];
}

async function ensureSeededAndLoadAll(): Promise<FirestoreScholarship[]> {
  const snap = await db.collection(SCHOLARSHIPS_COLLECTION).get();
  if (!snap.empty) {
    const items: FirestoreScholarship[] = [];
    snap.forEach((doc) => items.push(doc.data() as FirestoreScholarship));
    return items.map(applyVerifiedDeadlineCorrection);
  }

  const baseline = loadBaselineCatalog();
  if (baseline.length === 0) return [];

  const batch = db.batch();
  for (const item of baseline) {
    batch.set(db.collection(SCHOLARSHIPS_COLLECTION).doc(String(item.id)), item);
  }
  await batch.commit();
  return baseline;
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
      const parsed = JSON.parse(stripped.slice(startIdx, endIdx + 1));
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
): FirestoreScholarship | null {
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

async function getActiveSnapshot(): Promise<{
  activeScholarships: FirestoreScholarship[];
  lastSyncedAt: string | null;
}> {
  const todayIso = getTodayIso();
  const [allScholarships, metaSnap] = await Promise.all([
    ensureSeededAndLoadAll(),
    db.doc(SYNC_META_DOC).get(),
  ]);

  const activeScholarships = allScholarships
    .filter((s) => s.deadline >= todayIso && s.application_status !== 'Closed' && !s.isExpired)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

  const meta = metaSnap.exists ? (metaSnap.data() as SyncMetadataDoc) : null;
  return {
    activeScholarships,
    lastSyncedAt: meta?.lastSyncedAt ?? null,
  };
}

async function syncScholarshipsWithFirestore(forceRefresh: boolean): Promise<{
  activeScholarships: FirestoreScholarship[];
  lastSyncedAt: string | null;
  addedCount: number;
}> {
  const todayIso = getTodayIso();
  const [allScholarships, metaSnap] = await Promise.all([
    ensureSeededAndLoadAll(),
    db.doc(SYNC_META_DOC).get(),
  ]);

  const meta = metaSnap.exists ? (metaSnap.data() as SyncMetadataDoc) : null;
  const isFresh =
    !forceRefresh && meta && Date.now() - meta.lastSyncTimestampMs < SYNC_COOLDOWN_MS;

  if (isFresh) {
    const activeScholarships = allScholarships
      .filter((s) => s.deadline >= todayIso && s.application_status !== 'Closed' && !s.isExpired)
      .sort((a, b) => a.deadline.localeCompare(b.deadline));
    return {
      activeScholarships,
      lastSyncedAt: meta.lastSyncedAt,
      addedCount: 0,
    };
  }

  // Mark expired scholarships in Firestore
  const expiredDocs = allScholarships.filter(
    (s) => (!s.deadline || s.deadline < todayIso) && s.application_status !== 'Closed'
  );
  if (expiredDocs.length > 0) {
    const pruneBatch = db.batch();
    for (const item of expiredDocs) {
      pruneBatch.update(db.collection(SCHOLARSHIPS_COLLECTION).doc(String(item.id)), {
        application_status: 'Closed',
        isExpired: true,
      });
    }
    await pruneBatch.commit();
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const activeScholarships = allScholarships
      .filter((s) => s.deadline >= todayIso && s.application_status !== 'Closed' && !s.isExpired)
      .sort((a, b) => a.deadline.localeCompare(b.deadline));
    return {
      activeScholarships,
      lastSyncedAt: meta?.lastSyncedAt ?? null,
      addedCount: 0,
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  const existingTitles = allScholarships
    .map((s) => s.title)
    .join('; ');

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

  const parsedItems = extractJsonArray(response.text ?? '[]');
  const existingKeys = new Set(allScholarships.map((s) => normalizeTitleKey(s.title)));
  let nextId = Math.max(0, ...allScholarships.map((s) => s.id)) + 1;

  const newlyAdded: FirestoreScholarship[] = [];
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
    if (existingKeys.has(key)) continue;

    existingKeys.add(key);
    newlyAdded.push(sanitized);
    nextId += 1;
  }

  const syncedAt = new Date().toISOString();
  const writeBatch = db.batch();
  for (const item of newlyAdded) {
    writeBatch.set(db.collection(SCHOLARSHIPS_COLLECTION).doc(String(item.id)), item);
  }
  writeBatch.set(
    db.doc(SYNC_META_DOC),
    {
      lastSyncedAt: syncedAt,
      lastSyncTimestampMs: Date.now(),
      addedCount: newlyAdded.length,
    } satisfies SyncMetadataDoc,
    { merge: true }
  );
  await writeBatch.commit();

  const updatedActive = [...allScholarships, ...newlyAdded]
    .filter((s) => s.deadline >= todayIso && s.application_status !== 'Closed' && !s.isExpired)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

  return {
    activeScholarships: updatedActive,
    lastSyncedAt: syncedAt,
    addedCount: newlyAdded.length,
  };
}

export const scholarshipsApi = onRequest({ cors: true }, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const pathSuffix = req.path.replace(/\/+$/, '');

  if (req.method === 'GET' && (pathSuffix === '' || pathSuffix === '/api/scholarships')) {
    const snapshot = await getActiveSnapshot();
    res.status(200).json(snapshot);
    return;
  }

  if (req.method === 'POST' && pathSuffix === '/api/scholarships/sync') {
    const body =
      typeof req.body === 'string'
        ? (JSON.parse(req.body || '{}') as { forceRefresh?: boolean })
        : ((req.body ?? {}) as { forceRefresh?: boolean });
    try {
      const result = await syncScholarshipsWithFirestore(Boolean(body.forceRefresh));
      res.status(200).json(result);
    } catch (err) {
      console.warn('[ScholarAI Firebase sync]', err);
      const snapshot = await getActiveSnapshot();
      res.status(200).json({ ...snapshot, addedCount: 0 });
    }
    return;
  }

  res.status(405).json({ error: 'Method Not Allowed' });
});

export const scheduledScholarshipSync = onSchedule('0 2 * * *', async () => {
  try {
    await syncScholarshipsWithFirestore(true);
  } catch (err) {
    console.warn('[ScholarAI scheduled sync]', err);
  }
});
