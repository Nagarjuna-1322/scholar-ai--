import { useMemo, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, RotateCcw } from 'lucide-react';
import { ACADEMIC_YEARS, COURSE_OPTIONS, INDIAN_STATES } from '../data/scholarships';
import {
  EligibilityStatus,
  GenderOption,
  Scholarship,
  SocialCategory,
  StudentProfile,
} from '../types/scholarship';
import {
  evaluateScholarshipEligibility,
  formatINR,
  formatIncomeLakhs,
} from '../utils/matching';
import { ScholarshipCard } from './ScholarshipCard';

interface EligibilityScreenProps {
  scholarships: Scholarship[];
  profile: StudentProfile;
  savedIds: Set<number>;
  compareIds: number[];
  onUpdateProfile: (next: StudentProfile) => void;
  onResetProfile: () => void;
  onViewDetails: (scholarshipId: number) => void;
  onToggleSave: (scholarshipId: number) => void;
  onToggleCompare: (scholarshipId: number) => void;
  onApplyProfileToDirectory: () => void;
}

const SOCIAL_CATEGORIES: SocialCategory[] = [
  'Unspecified',
  'General',
  'OBC',
  'SC',
  'ST',
  'EWS',
  'Minority',
];

const GENDERS: GenderOption[] = ['Female', 'Male', 'Prefer not to say'];

export function EligibilityScreen({
  scholarships,
  profile,
  savedIds,
  compareIds,
  onUpdateProfile,
  onResetProfile,
  onViewDetails,
  onToggleSave,
  onToggleCompare,
  onApplyProfileToDirectory,
}: EligibilityScreenProps) {
  const [bucketTab, setBucketTab] = useState<'all-qualifying' | EligibilityStatus>(
    'all-qualifying'
  );

  const ranked = useMemo(() => {
    const statusWeight: Record<EligibilityStatus, number> = {
      Eligible: 3,
      'Possibly Eligible': 2,
      'Not Eligible': 1,
    };

    return scholarships
      .map((scholarship) => ({
        scholarship,
        evaluation: evaluateScholarshipEligibility(profile, scholarship),
      }))
      .sort((a, b) => {
        if (statusWeight[b.evaluation.status] !== statusWeight[a.evaluation.status]) {
          return statusWeight[b.evaluation.status] - statusWeight[a.evaluation.status];
        }
        if (b.evaluation.compatibilityScore !== a.evaluation.compatibilityScore) {
          return b.evaluation.compatibilityScore - a.evaluation.compatibilityScore;
        }
        return b.scholarship.amount - a.scholarship.amount;
      });
  }, [scholarships, profile]);

  const eligibleList = ranked.filter((r) => r.evaluation.status === 'Eligible');
  const possiblyList = ranked.filter((r) => r.evaluation.status === 'Possibly Eligible');
  const notEligibleList = ranked.filter((r) => r.evaluation.status === 'Not Eligible');

  const visibleList = useMemo(() => {
    if (bucketTab === 'Eligible') return eligibleList;
    if (bucketTab === 'Possibly Eligible') return possiblyList;
    if (bucketTab === 'Not Eligible') return notEligibleList;
    return [...eligibleList, ...possiblyList];
  }, [bucketTab, eligibleList, possiblyList, notEligibleList]);

  const matchedFundingTotal = eligibleList.reduce(
    (sum, item) => sum + item.scholarship.amount,
    0
  );

  return (
    <div className="bg-[#f7f9fb] min-h-screen pb-20">
      {/* Header Band */}
      <section className="bg-hero-wash border-b border-[#e2e8f0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
          <p className="eyebrow-label text-[#2563eb] mb-2">
            Indian Student Eligibility Engine
          </p>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-editorial text-[32px] sm:text-[40px] font-bold leading-tight tracking-[-0.015em] text-[#0f172a]">
                Check exact scholarship eligibility in real time
              </h1>
              <p className="text-sm sm:text-base text-[#434655] mt-2 max-w-2xl">
                Enter your course, previous marks (%), annual family income, domicile state, and
                category to see transparent rule-by-rule eligibility across all {scholarships.length} current listings.
              </p>
            </div>

            <div className="bg-white border border-[#e2e8f0] rounded-2xl px-5 py-4 shadow-ambient flex items-center gap-6 shrink-0">
              <div>
                <p className="text-xs font-medium text-[#64748b]">Eligible Now</p>
                <p className="text-2xl font-semibold text-[#065f46] tabular-nums">
                  {eligibleList.length}
                </p>
              </div>
              <div className="h-9 w-px bg-[#e2e8f0]" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-[#64748b]">Estimated eligible awards</p>
                <p className="text-2xl font-semibold text-[#2563eb] tabular-nums">
                  {formatINR(matchedFundingTotal)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 12-Column Split */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 4 Columns: Student Profile Form */}
          <aside className="lg:col-span-4 bg-white border border-[#e2e8f0] rounded-2xl p-6 shadow-ambient space-y-5 lg:sticky lg:top-24">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0f172a]">Student Profile</h2>
              <button
                type="button"
                onClick={onResetProfile}
                className="text-xs font-medium text-[#2563eb] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Reset
              </button>
            </div>

            {/* Course & Year */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-course"
                  className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]"
                >
                  Course / Stream
                </label>
                <select
                  id="profile-course"
                  value={profile.course}
                  onChange={(e) => onUpdateProfile({ ...profile, course: e.target.value })}
                  className="w-full text-sm text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2563eb] cursor-pointer"
                >
                  <option value="">Select course</option>
                  {COURSE_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-year"
                  className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]"
                >
                  Academic Year
                </label>
                <select
                  id="profile-year"
                  value={profile.academic_year}
                  onChange={(e) =>
                    onUpdateProfile({ ...profile, academic_year: e.target.value })
                  }
                  className="w-full text-sm text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2563eb] cursor-pointer"
                >
                  <option value="">Select year</option>
                  {ACADEMIC_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Previous Marks (%) */}
            <div className="space-y-2 pt-2 border-t border-[#e2e8f0]">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="marks-slider"
                  className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]"
                >
                  Previous Marks (%)
                </label>
                <span className="text-base font-semibold text-[#2563eb] tabular-nums">
                  {profile.marks_percent}%
                </span>
              </div>
              <input
                id="marks-slider"
                type="range"
                min="0"
                max="100"
                step="1"
                value={profile.marks_percent}
                onChange={(e) =>
                  onUpdateProfile({ ...profile, marks_percent: Number(e.target.value) })
                }
                className="w-full accent-[#2563eb] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-[#64748b] tabular-nums">
                <span>40%</span>
                <span>60%</span>
                <span>80%</span>
                <span>100%</span>
              </div>
            </div>

            {/* Annual Family Income (INR) */}
            <div className="space-y-2 pt-2 border-t border-[#e2e8f0]">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="income-slider"
                  className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]"
                >
                  Annual Family Income
                </label>
                <span className="text-sm font-semibold text-[#2563eb] tabular-nums">
                  {formatIncomeLakhs(profile.income)}
                </span>
              </div>
              <input
                id="income-slider"
                type="range"
                min="50000"
                max="1200000"
                step="50000"
                value={profile.income}
                onChange={(e) =>
                  onUpdateProfile({ ...profile, income: Number(e.target.value) })
                }
                className="w-full accent-[#2563eb] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-[#64748b] tabular-nums">
                <span>₹0.5L</span>
                <span>₹2.5L</span>
                <span>₹8L</span>
                <span>₹12L</span>
              </div>
            </div>

            {/* State Domicile */}
            <div className="space-y-1.5 pt-2 border-t border-[#e2e8f0]">
              <label
                htmlFor="profile-state"
                className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]"
              >
                State / Domicile
              </label>
              <select
                id="profile-state"
                value={profile.state}
                onChange={(e) => onUpdateProfile({ ...profile, state: e.target.value })}
                className="w-full text-sm text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2563eb] cursor-pointer"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Social Category (Radio) */}
            <fieldset className="space-y-2 pt-2 border-t border-[#e2e8f0]">
              <legend className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b] mb-2">
                Social Category
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {SOCIAL_CATEGORIES.map((cat) => {
                  const selected = profile.category === cat;
                  return (
                    <label
                      key={cat}
                      className={`flex items-center justify-center px-2.5 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#eef2ff] border-[#2563eb] text-[#003ea8] font-semibold'
                          : 'bg-white border-[#e2e8f0] text-[#434655] hover:bg-[#f8fafc]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="student-category"
                        checked={selected}
                        onChange={() => onUpdateProfile({ ...profile, category: cat })}
                        className="sr-only"
                      />
                      {cat}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Gender (Radio) */}
            <fieldset className="space-y-2 pt-2 border-t border-[#e2e8f0]">
              <legend className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b] mb-2">
                Gender (for Women-in-STEM Schemes)
              </legend>
              <div className="space-y-1.5">
                {GENDERS.map((g) => {
                  const selected = profile.gender === g;
                  return (
                    <label
                      key={g}
                      className="flex items-center gap-2.5 text-sm cursor-pointer select-none"
                    >
                      <input
                        type="radio"
                        name="student-gender"
                        checked={selected}
                        onChange={() => onUpdateProfile({ ...profile, gender: g })}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          selected
                            ? 'border-[#2563eb] bg-[#2563eb]'
                            : 'border-[#cbd5e1] bg-white'
                        }`}
                      >
                        {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                      <span className={selected ? 'font-medium text-[#0f172a]' : 'text-[#434655]'}>
                        {g}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Special Conditions (Checkboxes) */}
            <fieldset className="space-y-2.5 pt-2 border-t border-[#e2e8f0]">
              <legend className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b] mb-2">
                Special Eligibility Categories
              </legend>
              {[
                {
                  key: 'is_specially_abled' as const,
                  label: 'Specially-abled student (≥40% UDID · AICTE Saksham)',
                },
                {
                  key: 'is_armed_forces_ward' as const,
                  label: 'Ward of CAPF / Assam Rifles / State Police (PMSS)',
                },
              ].map((opt) => {
                const checked = profile[opt.key];
                return (
                  <label
                    key={opt.key}
                    className="flex items-start gap-2.5 text-xs cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onUpdateProfile({ ...profile, [opt.key]: !checked })
                      }
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 ${
                        checked
                          ? 'border-[#2563eb] bg-[#2563eb] text-white'
                          : 'border-[#cbd5e1] bg-white'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span className={checked ? 'font-medium text-[#0f172a]' : 'text-[#434655]'}>
                      {opt.label}
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <button
              type="button"
              onClick={onApplyProfileToDirectory}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors cursor-pointer"
            >
              Open sorted matches in Directory
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </aside>

          {/* Right 8 Columns: Bucket Tabs + Ranked Results */}
          <div className="lg:col-span-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#e2e8f0] rounded-xl px-4 py-3">
              <div
                role="tablist"
                aria-label="Filter matches by eligibility status"
                className="inline-flex flex-wrap items-center gap-1"
              >
                {(
                  [
                    {
                      id: 'all-qualifying',
                      label: `Qualifying (${eligibleList.length + possiblyList.length})`,
                    },
                    { id: 'Eligible', label: `Eligible (${eligibleList.length})` },
                    {
                      id: 'Possibly Eligible',
                      label: `Verify Details (${possiblyList.length})`,
                    },
                    {
                      id: 'Not Eligible',
                      label: `Not Eligible (${notEligibleList.length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={bucketTab === tab.id}
                    onClick={() => setBucketTab(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                      bucketTab === tab.id
                        ? 'bg-[#2563eb] text-white'
                        : 'text-[#434655] hover:bg-[#f8fafc] hover:text-[#0f172a]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {visibleList.length === 0 ? (
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-12 text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-[#2563eb] mx-auto" aria-hidden="true" />
                <h3 className="font-editorial text-2xl font-semibold text-[#0f172a]">
                  No schemes in this eligibility bucket
                </h3>
                <p className="text-sm text-[#64748b] max-w-md mx-auto">
                  Switch tabs above or adjust your course, state domicile, or income slider to see
                  additional Indian scholarship matches.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {visibleList.map(({ scholarship, evaluation }) => (
                  <div key={scholarship.id} className="flex flex-col space-y-2">
                    <ScholarshipCard
                      scholarship={scholarship}
                      isSaved={savedIds.has(scholarship.id)}
                      isCompared={compareIds.includes(scholarship.id)}
                      evaluation={evaluation}
                      onViewDetails={onViewDetails}
                      onToggleSave={onToggleSave}
                      onToggleCompare={onToggleCompare}
                    />
                    <p className="px-2 text-xs text-[#434655] leading-5">
                      <span
                        className={`font-semibold ${
                          evaluation.status === 'Eligible'
                            ? 'text-[#065f46]'
                            : evaluation.status === 'Possibly Eligible'
                              ? 'text-[#92400e]'
                              : 'text-[#991b1b]'
                        }`}
                      >
                        {evaluation.status === 'Eligible'
                          ? 'Matched:'
                          : evaluation.status === 'Possibly Eligible'
                            ? 'Check:'
                            : 'Reason:'}
                      </span>{' '}
                      {evaluation.summaryReason}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
