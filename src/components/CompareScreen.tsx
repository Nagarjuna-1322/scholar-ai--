import { useMemo } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Plus,
  Scale,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { Scholarship, StudentProfile } from '../types/scholarship';
import {
  evaluateScholarshipEligibility,
  formatDeadlineDisplay,
  formatINR,
  formatIncomeLakhs,
} from '../utils/matching';

interface CompareScreenProps {
  scholarships: Scholarship[];
  compareIds: number[];
  profile: StudentProfile;
  onToggleCompare: (scholarshipId: number) => void;
  onClearCompare: () => void;
  onViewDetails: (scholarshipId: number) => void;
}

export function CompareScreen({
  scholarships,
  compareIds,
  profile,
  onToggleCompare,
  onClearCompare,
  onViewDetails,
}: CompareScreenProps) {
  const selectedScholarships = useMemo(
    () =>
      compareIds
        .map((id) => scholarships.find((s) => s.id === id))
        .filter((s): s is Scholarship => Boolean(s)),
    [scholarships, compareIds]
  );

  const availableToAdd = useMemo(
    () =>
      scholarships.filter(
        (s) => !compareIds.includes(s.id) && !s.isExpired && s.application_status !== 'Closed'
      ),
    [scholarships, compareIds]
  );

  return (
    <div className="bg-[#f7f9fb] min-h-screen pb-20">
      {/* Header Band */}
      <section className="bg-hero-wash border-b border-[#e2e8f0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
          <p className="eyebrow-label text-[#2563eb] mb-2">Side-by-Side Comparison</p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-editorial text-[32px] sm:text-[38px] font-bold leading-tight tracking-[-0.015em] text-[#0f172a]">
                Compare scholarships across 10 verified dimensions
              </h1>
              <p className="text-sm sm:text-base text-[#434655] mt-2 max-w-2xl">
                Evaluate annual funding, income ceilings, minimum marks, documents, and NSP /
                CSR combinability rules side-by-side (up to 3 schemes).
              </p>
            </div>

            {selectedScholarships.length > 0 && (
              <button
                type="button"
                onClick={onClearCompare}
                className="px-4 py-2 text-xs font-medium text-[#0f172a] bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] rounded-lg self-start md:self-auto cursor-pointer"
              >
                Clear comparison
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 space-y-6">
        {/* Quick Add Scheme Bar */}
        {selectedScholarships.length < 3 && (
          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-ambient flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[#0f172a]">
                Add a scheme to compare ({selectedScholarships.length}/3 selected)
              </p>
              <p className="text-xs text-[#64748b]">
                Pick any open verified scholarship to add a column immediately.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="add-compare-select" className="sr-only">
                Select scholarship to add to comparison
              </label>
              <select
                id="add-compare-select"
                defaultValue=""
                onChange={(e) => {
                  const id = Number(e.target.value);
                  if (id) {
                    onToggleCompare(id);
                    e.target.value = '';
                  }
                }}
                className="text-sm text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3 py-2 max-w-xs sm:max-w-sm focus:outline-none focus:border-[#2563eb] cursor-pointer"
              >
                <option value="">+ Choose a verified scholarship...</option>
                {availableToAdd.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.amount > 0 ? formatINR(s.amount) : 'Varies'})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Comparison Table or Empty State */}
        {selectedScholarships.length === 0 ? (
          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-12 text-center shadow-ambient space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#e0e7ff] text-[#2563eb] flex items-center justify-center mx-auto">
              <Scale className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-editorial text-2xl font-semibold text-[#0f172a]">
              Select scholarships to start comparing
            </h2>
            <p className="text-sm text-[#64748b] max-w-md mx-auto leading-6">
              Choose up to three schemes above or click “Compare side-by-side” on any card in the
              directory to inspect funding, income limits, and combination rules together.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {[2, 5, 15].map((presetId) => {
                const s = scholarships.find((item) => item.id === presetId);
                if (!s) return null;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onToggleCompare(s.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#2563eb] bg-[#eef2ff] hover:bg-[#e0e7ff] rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    {s.title.slice(0, 34)}...
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-[#e2e8f0] rounded-2xl shadow-ambient overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-[#e2e8f0]">
                  <th className="p-4 text-left text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b] w-48">
                    Dimension
                  </th>
                  {selectedScholarships.map((s) => (
                    <th
                      key={s.id}
                      className="p-4 text-left align-top border-l border-[#e2e8f0] min-w-[230px]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onViewDetails(s.id)}
                          className="font-editorial text-base font-semibold text-[#0f172a] hover:text-[#2563eb] text-left leading-snug cursor-pointer"
                        >
                          {s.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleCompare(s.id)}
                          aria-label={`Remove ${s.title} from comparison`}
                          className="p-1 text-[#64748b] hover:text-[#ba1a1a] rounded cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#e2e8f0]">
                {/* 1. Provider & Sector */}
                <tr>
                  <td className="p-4 font-semibold text-xs text-[#434655] bg-[#f8fafc]/60">
                    1. Provider &amp; Sector
                  </td>
                  {selectedScholarships.map((s) => (
                    <td key={s.id} className="p-4 border-l border-[#e2e8f0] align-top">
                      <p className="font-medium text-[#0f172a]">{s.provider}</p>
                      <p className="text-xs text-[#64748b] mt-1">
                        {s.category} · {s.provider_type} · {s.region}
                      </p>
                    </td>
                  ))}
                </tr>

                {/* 2. Annual Funding */}
                <tr>
                  <td className="p-4 font-semibold text-xs text-[#434655] bg-[#f8fafc]/60">
                    2. Annual Funding
                  </td>
                  {selectedScholarships.map((s) => (
                    <td key={s.id} className="p-4 border-l border-[#e2e8f0] align-top">
                      <p className="text-lg font-semibold text-[#2563eb] tabular-nums">
                        {s.amount > 0 ? formatINR(s.amount) : 'Varies'} / yr
                      </p>
                      <p className="text-xs text-[#64748b] mt-0.5">{s.amount_label}</p>
                    </td>
                  ))}
                </tr>

                {/* 3. Profile Compatibility */}
                <tr>
                  <td className="p-4 font-semibold text-xs text-[#434655] bg-[#f8fafc]/60">
                    3. Profile Compatibility
                  </td>
                  {selectedScholarships.map((s) => {
                    const ev = evaluateScholarshipEligibility(profile, s);
                    return (
                      <td key={s.id} className="p-4 border-l border-[#e2e8f0] align-top space-y-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium tabular-nums ${
                            ev.status === 'Eligible'
                              ? 'bg-[#d1fae5] text-[#065f46]'
                              : ev.status === 'Possibly Eligible'
                                ? 'bg-[#fef3c7] text-[#92400e]'
                                : 'bg-[#fee2e2] text-[#991b1b]'
                          }`}
                        >
                          {ev.status === 'Eligible' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : ev.status === 'Possibly Eligible' ? (
                            <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {ev.status} ({ev.compatibilityScore}%)
                        </span>
                        <p className="text-xs text-[#64748b] leading-5">{ev.summaryReason}</p>
                      </td>
                    );
                  })}
                </tr>

                {/* 4. Education Level & Courses */}
                <tr>
                  <td className="p-4 font-semibold text-xs text-[#434655] bg-[#f8fafc]/60">
                    4. Courses &amp; Level
                  </td>
                  {selectedScholarships.map((s) => (
                    <td key={s.id} className="p-4 border-l border-[#e2e8f0] align-top">
                      <p className="font-medium text-[#0f172a] text-xs">{s.education_level}</p>
                      <p className="text-xs text-[#64748b] mt-1">
                        {s.eligible_courses.join(', ')}
                      </p>
                    </td>
                  ))}
                </tr>

                {/* 5. Max Family Income */}
                <tr>
                  <td className="p-4 font-semibold text-xs text-[#434655] bg-[#f8fafc]/60">
                    5. Family Income Limit
                  </td>
                  {selectedScholarships.map((s) => (
                    <td
                      key={s.id}
                      className="p-4 border-l border-[#e2e8f0] align-top font-semibold text-[#0f172a] tabular-nums"
                    >
                      {s.income_limit > 0 ? formatIncomeLakhs(s.income_limit) : 'Check source'}
                    </td>
                  ))}
                </tr>

                {/* 6. Min Marks */}
                <tr>
                  <td className="p-4 font-semibold text-xs text-[#434655] bg-[#f8fafc]/60">
                    6. Min Marks Cutoff
                  </td>
                  {selectedScholarships.map((s) => (
                    <td key={s.id} className="p-4 border-l border-[#e2e8f0] align-top">
                      <p className="font-semibold text-[#0f172a] tabular-nums">
                        {s.min_marks_percent > 0 ? `${s.min_marks_percent}% minimum` : 'Check source'}
                      </p>
                      <p className="text-xs text-[#64748b] mt-1">
                        Categories: {s.eligible_categories.join(', ')}
                      </p>
                    </td>
                  ))}
                </tr>

                {/* 7. Official Deadline */}
                <tr>
                  <td className="p-4 font-semibold text-xs text-[#434655] bg-[#f8fafc]/60">
                    7. Official Deadline
                  </td>
                  {selectedScholarships.map((s) => (
                    <td key={s.id} className="p-4 border-l border-[#e2e8f0] align-top tabular-nums">
                      <p className="font-semibold text-[#0f172a]">
                        {formatDeadlineDisplay(s.deadline, s.deadline_mode)}
                      </p>
                      <p className="text-xs text-[#64748b] mt-0.5">{s.application_status}</p>
                    </td>
                  ))}
                </tr>

                {/* 8. Required Documents */}
                <tr>
                  <td className="p-4 font-semibold text-xs text-[#434655] bg-[#f8fafc]/60">
                    8. Required Documents
                  </td>
                  {selectedScholarships.map((s) => (
                    <td key={s.id} className="p-4 border-l border-[#e2e8f0] align-top">
                      <ul className="list-disc pl-4 space-y-1 text-xs text-[#434655]">
                        {s.required_documents.map((doc) => (
                          <li key={doc}>{doc}</li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>

                {/* 9. Combinability Rules */}
                <tr>
                  <td className="p-4 font-semibold text-xs text-[#434655] bg-[#f8fafc]/60">
                    9. Combination Rules
                  </td>
                  {selectedScholarships.map((s) => (
                    <td key={s.id} className="p-4 border-l border-[#e2e8f0] align-top text-xs text-[#434655] leading-5">
                      {s.combinable_rules ||
                        'Cannot hold two central/state government scholarships simultaneously; check corporate CSR stacking rules.'}
                    </td>
                  ))}
                </tr>

                {/* 10. Verified Official Link */}
                <tr>
                  <td className="p-4 font-semibold text-xs text-[#434655] bg-[#f8fafc]/60">
                    10. Official Application
                  </td>
                  {selectedScholarships.map((s) => (
                    <td key={s.id} className="p-4 border-l border-[#e2e8f0] align-top space-y-2.5">
                      <p className="inline-flex items-center gap-1 text-xs text-[#065f46] font-medium">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {s.verification_status}
                      </p>
                      <a
                        href={s.apply_link || s.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors"
                      >
                        <span>Open Official Portal</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
