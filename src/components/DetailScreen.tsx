import { useMemo } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  GraduationCap,
  IndianRupee,
  MapPin,
  Scale,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  ApplicationStatus,
  SavedApplication,
  Scholarship,
  StudentProfile,
} from '../types/scholarship';
import {
  evaluateScholarshipEligibility,
  formatDeadlineDisplay,
  formatDeadlineRelative,
  formatINR,
  formatIncomeLakhs,
} from '../utils/matching';

interface DetailScreenProps {
  scholarship: Scholarship;
  relatedScholarships: Scholarship[];
  savedEntry?: SavedApplication;
  isCompared: boolean;
  profile: StudentProfile;
  onBack: () => void;
  onToggleSave: (scholarshipId: number) => void;
  onToggleCompare: (scholarshipId: number) => void;
  onToggleDocument: (scholarshipId: number, docLabel: string) => void;
  onUpdateStatus: (scholarshipId: number, status: ApplicationStatus) => void;
  onUpdateNotes: (scholarshipId: number, notes: string) => void;
  onCopyChecklist: (scholarship: Scholarship) => void;
  onViewDetails: (scholarshipId: number) => void;
  onOpenEligibility: () => void;
}

export function DetailScreen({
  scholarship,
  relatedScholarships,
  savedEntry,
  isCompared,
  profile,
  onBack,
  onToggleSave,
  onToggleCompare,
  onToggleDocument,
  onUpdateStatus,
  onUpdateNotes,
  onCopyChecklist,
  onViewDetails,
  onOpenEligibility,
}: DetailScreenProps) {
  const evaluation = useMemo(
    () => evaluateScholarshipEligibility(profile, scholarship),
    [profile, scholarship]
  );

  const applicationUrl = [scholarship.apply_link, scholarship.link]
    .find((url) => url?.startsWith('https://'));
  const completedDocs = savedEntry?.completedDocs ?? [];
  const totalDocs = scholarship.required_documents.length;
  const completedCount = scholarship.required_documents.filter((d) =>
    completedDocs.includes(d)
  ).length;
  const progressPct = totalDocs > 0 ? Math.round((completedCount / totalDocs) * 100) : 0;

  return (
    <div className="bg-[#f7f9fb] min-h-screen pb-20">
      {/* Header Band */}
      <section className="bg-hero-wash border-b border-[#e2e8f0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563eb] hover:text-[#1d4ed8] mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Scholarship Directory
          </button>

          {!evaluation.isWindowOpen && <p role="status" className="text-sm text-amber-800 bg-amber-50 rounded-lg p-3 mb-3">This listing is archived or its current application window is not confirmed.</p>}
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d1fae5] text-[#065f46] text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {scholarship.verification_status} · Audited {scholarship.last_verified_at}
            </span>
            <span className="text-xs font-medium text-[#64748b]">
              {scholarship.category} · {scholarship.provider_type}
            </span>
          </div>

          <h1 className="font-editorial text-[30px] sm:text-[40px] font-bold leading-tight tracking-[-0.02em] text-[#0f172a] max-w-4xl">
            {scholarship.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#434655]">
            <span className="font-medium text-[#0f172a]">{scholarship.provider}</span>
            <span className="inline-flex items-center gap-1.5 text-[#64748b]">
              <MapPin className="w-4 h-4" aria-hidden="true" />
              {scholarship.region}
            </span>
            <span className="text-xs text-[#64748b]">
              Source: {scholarship.source_portal}
            </span>
          </div>
        </div>
      </section>

      {/* Main 12-Column Dossier Layout */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns */}
          <div className="lg:col-span-8 space-y-8">
            {/* Overview & Combinability */}
            <section className="bg-white border border-[#e2e8f0] rounded-2xl p-6 sm:p-8 shadow-ambient space-y-5">
              <p className="eyebrow-label text-[#2563eb]">Scheme Overview</p>
              <p className="text-base leading-7 text-[#0f172a]">{scholarship.description}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]">
                    Education Level &amp; Courses
                  </p>
                  <p className="text-sm font-medium text-[#0f172a] mt-1">
                    {scholarship.education_level}
                  </p>
                  <p className="text-xs text-[#434655] mt-1">
                    {scholarship.eligible_courses.join(', ')}
                  </p>
                </div>

                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]">
                    Eligible Categories &amp; Gender
                  </p>
                  <p className="text-sm font-medium text-[#0f172a] mt-1">
                    {scholarship.eligible_categories.join(', ')}
                  </p>
                  <p className="text-xs text-[#434655] mt-1">
                    Gender: {scholarship.gender_requirement === 'Female' ? 'Female Students Only' : 'All Genders'}
                  </p>
                </div>
              </div>

              {scholarship.combinable_rules && (
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-5 space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#2563eb]">
                    Scholarship Combination Rules
                  </p>
                  <p className="text-sm leading-6 text-[#434655]">
                    {scholarship.combinable_rules}
                  </p>
                </div>
              )}
            </section>

            {/* Deterministic Eligibility Check against Student Profile */}
            <section className="bg-white border border-[#e2e8f0] rounded-2xl p-6 sm:p-8 shadow-ambient space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="eyebrow-label text-[#2563eb]">Deterministic Eligibility Check</p>
                  <h2 className="font-editorial text-2xl font-semibold text-[#0f172a] mt-1">
                    Profile comparison for {profile.course} ({profile.marks_percent}%, {formatIncomeLakhs(profile.income)})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onOpenEligibility}
                  className="text-xs font-medium text-[#2563eb] hover:underline self-start sm:self-auto cursor-pointer"
                >
                  Edit student profile
                </button>
              </div>

              <div
                className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  evaluation.status === 'Eligible'
                    ? 'bg-[#ecfdf5] border-[#a7f3d0] text-[#065f46]'
                    : evaluation.status === 'Possibly Eligible'
                      ? 'bg-[#fffbeb] border-[#fde68a] text-[#92400e]'
                      : 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {evaluation.status === 'Eligible' ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : evaluation.status === 'Possibly Eligible' ? (
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="text-sm">
                    <p className="font-semibold">
                      {evaluation.status} — {evaluation.statusLabel}
                    </p>
                    <p className="text-xs opacity-90 mt-0.5">{evaluation.summaryReason}</p>
                  </div>
                </div>
                <span className="text-sm font-semibold tabular-nums whitespace-nowrap shrink-0">
                  {evaluation.compatibilityScore}% fit
                </span>
              </div>

              <div className="space-y-3">
                {evaluation.matchedCriteria.map((item) => (
                  <div key={item} className="flex items-start gap-3 text-sm text-[#434655]">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-[#d1fae5] text-[#065f46] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                    </span>
                    <span className="leading-6">{item}</span>
                  </div>
                ))}
                {evaluation.missingInformation.map((item) => (
                  <div key={item} className="flex items-start gap-3 text-sm text-[#92400e]">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="leading-6">{item}</span>
                  </div>
                ))}
                {evaluation.unmetCriteria.map((item) => (
                  <div key={item} className="flex items-start gap-3 text-sm text-[#991b1b]">
                    <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="leading-6">{item}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Interactive Required Documents Checklist */}
            <section className="bg-white border border-[#e2e8f0] rounded-2xl p-6 sm:p-8 shadow-ambient space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="eyebrow-label text-[#2563eb]">Document Readiness</p>
                  <h2 className="font-editorial text-2xl font-semibold text-[#0f172a] mt-1">
                    Required documents checklist
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#434655] tabular-nums">
                  {completedCount} of {totalDocs} ready ({progressPct}%)
                </span>
              </div>

              <div className="w-full h-2 bg-[#eceef0] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2563eb] rounded-full transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div className="divide-y divide-[#e2e8f0]">
                {scholarship.required_documents.map((doc) => {
                  const checked = completedDocs.includes(doc);
                  return (
                    <label
                      key={doc}
                      className="py-3.5 flex items-center gap-3 cursor-pointer select-none group"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleDocument(scholarship.id, doc)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-[4px] border flex items-center justify-center transition-colors shrink-0 ${
                          checked
                            ? 'border-[#2563eb] bg-[#2563eb] text-white'
                            : 'border-[#cbd5e1] bg-white group-hover:border-[#94a3b8]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                      <span
                        className={`text-sm leading-6 transition-colors ${
                          checked
                            ? 'line-through text-[#64748b]'
                            : 'text-[#0f172a] font-medium'
                        }`}
                      >
                        {doc}
                      </span>
                    </label>
                  );
                })}
              </div>

              {!savedEntry && (
                <p className="text-xs text-[#64748b]">
                  Checking any document automatically saves this scheme to your Tracker.
                </p>
              )}
            </section>

            {/* Step-by-Step Official Application Process */}
            {scholarship.application_steps.length > 0 && (
              <section className="bg-white border border-[#e2e8f0] rounded-2xl p-6 sm:p-8 shadow-ambient space-y-5">
                <div>
                  <p className="eyebrow-label text-[#2563eb]">Official Submission Steps</p>
                  <h2 className="font-editorial text-2xl font-semibold text-[#0f172a] mt-1">
                    How to apply directly on the official portal
                  </h2>
                </div>

                <ol className="space-y-4">
                  {scholarship.application_steps.map((step, index) => (
                    <li key={step} className="flex items-start gap-3.5">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#e0e7ff] text-[#004ac6] text-xs font-semibold tabular-nums shrink-0 mt-0.5">
                        {index + 1}
                      </span>
                      <p className="text-sm leading-6 text-[#434655]">{step}</p>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Verified Web Sources from Google Search Grounding */}
            {scholarship.groundingSources && scholarship.groundingSources.length > 0 && (
              <section className="bg-white border border-[#e2e8f0] rounded-2xl p-6 sm:p-8 shadow-ambient space-y-4">
                <div>
                  <p className="eyebrow-label text-[#2563eb]">Official Web References</p>
                  <h2 className="font-editorial text-xl font-semibold text-[#0f172a] mt-1">
                    Verified source links
                  </h2>
                </div>
                <ul className="divide-y divide-[#f1f5f9] text-sm">
                  {scholarship.groundingSources.map((src) => (
                    <li key={src.uri} className="py-2.5 flex items-center justify-between gap-4">
                      <span className="text-[#434655] truncate">{src.title}</span>
                      <a
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2563eb] hover:underline shrink-0"
                      >
                        Visit source
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Right 4 Columns: Sticky Summary & Save Actions */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div className="bg-white border border-[#e2e8f0] rounded-2xl p-6 shadow-ambient space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]">
                  Estimated Annual Value
                </p>
                <p className="text-3xl font-semibold text-[#2563eb] tabular-nums mt-1">
                  {scholarship.amount > 0 ? formatINR(scholarship.amount) : 'Award varies'}
                </p>
                <p className="text-xs text-[#434655] mt-1.5 leading-5">
                  {scholarship.amount_label}
                </p>
              </div>

              <dl className="divide-y divide-[#f1f5f9] text-sm border-y border-[#e2e8f0]">
                <div className="py-3 flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-2 text-[#64748b]">
                    <Calendar className="w-4 h-4" aria-hidden="true" />
                    Deadline
                  </dt>
                  <dd className="font-medium text-[#0f172a] text-right tabular-nums">
                    {formatDeadlineDisplay(scholarship.deadline, scholarship.deadline_mode)}
                    <span className="block text-xs font-normal text-[#64748b]">
                      {formatDeadlineRelative(scholarship.deadline, scholarship.deadline_mode)}
                    </span>
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-2 text-[#64748b]">
                    <IndianRupee className="w-4 h-4" aria-hidden="true" />
                    Income Limit
                  </dt>
                  <dd className="font-semibold text-[#0f172a] tabular-nums">
                    {scholarship.income_limit > 0 ? formatIncomeLakhs(scholarship.income_limit) : 'Check source'}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-2 text-[#64748b]">
                    <GraduationCap className="w-4 h-4" aria-hidden="true" />
                    Min Marks
                  </dt>
                  <dd className="font-semibold text-[#0f172a] tabular-nums">
                    {scholarship.min_marks_percent > 0 ? `${scholarship.min_marks_percent}%` : 'Check source'}
                  </dd>
                </div>
              </dl>

              {/* Save + Compare */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleSave(scholarship.id)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      savedEntry
                        ? 'bg-[#eef2ff] border-[#c7d2fe] text-[#1d4ed8]'
                        : 'bg-white border-[#e2e8f0] text-[#0f172a] hover:bg-[#f8fafc]'
                    }`}
                  >
                    {savedEntry ? (
                      <>
                        <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-4 h-4" aria-hidden="true" />
                        Save
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!evaluation.isWindowOpen}
                    onClick={() => onToggleCompare(scholarship.id)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      isCompared
                        ? 'bg-[#eef2ff] border-[#c7d2fe] text-[#1d4ed8]'
                        : 'bg-white border-[#e2e8f0] text-[#0f172a] hover:bg-[#f8fafc]'
                    }`}
                  >
                    <Scale className="w-4 h-4" aria-hidden="true" />
                    {isCompared ? 'Comparing' : 'Compare'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onCopyChecklist(scholarship)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#434655] bg-[#f8fafc] border border-[#e2e8f0] hover:bg-[#f1f5f9] rounded-lg transition-colors cursor-pointer"
                >
                  <ClipboardCopy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Document Checklist
                </button>
              </div>

              {/* Zero-Fee Notice */}
              <p className="text-[11px] leading-4 text-[#065f46] bg-[#ecfdf5] border border-[#a7f3d0] rounded-lg p-3">
                ScholarAI is free. Use the issuing portal and check any permitted service charges. Never share banking OTPs or pay unofficial agents.
              </p>

              {/* Status & Notes when saved */}
              {savedEntry && (
                <div className="pt-4 border-t border-[#e2e8f0] space-y-4">
                  <div>
                    <label
                      htmlFor="detail-status"
                      className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b] mb-1.5"
                    >
                      Application Status
                    </label>
                    <select
                      id="detail-status"
                      value={savedEntry.status}
                      onChange={(e) =>
                        onUpdateStatus(scholarship.id, e.target.value as ApplicationStatus)
                      }
                      className="w-full text-sm font-medium text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2563eb] cursor-pointer"
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Awarded">Awarded (Confirmed)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="detail-notes"
                      className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b] mb-1.5"
                    >
                      Application ID / Notes
                    </label>
                    <textarea
                      id="detail-notes"
                      rows={3}
                      value={savedEntry.notes}
                      onChange={(e) => onUpdateNotes(scholarship.id, e.target.value)}
                      placeholder="Save your NSP OTR ID, nodal officer verification date, or pending documents..."
                      className="w-full text-sm text-[#0f172a] placeholder:text-[#94a3b8] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2563eb] resize-y"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Related Schemes */}
            {relatedScholarships.length > 0 && (
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-6 shadow-ambient space-y-4">
                <h3 className="text-sm font-semibold text-[#0f172a]">
                  Related verified schemes
                </h3>
                <div className="divide-y divide-[#f1f5f9]">
                  {relatedScholarships.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onViewDetails(rel.id)}
                      className="w-full py-3 first:pt-0 last:pb-0 text-left group cursor-pointer"
                    >
                      <p className="text-sm font-medium text-[#0f172a] group-hover:text-[#2563eb] transition-colors">
                        {rel.title}
                      </p>
                      <p className="text-xs text-[#64748b] mt-0.5 tabular-nums">
                        <span className="font-semibold text-[#2563eb]">
                          {rel.amount > 0 ? formatINR(rel.amount) : 'Award varies'}
                        </span>{' '}
                        · {formatDeadlineDisplay(rel.deadline, rel.deadline_mode)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* The application action belongs after the complete scholarship dossier. */}
        <section aria-labelledby="official-application-heading" className="mt-8 bg-white border border-[#e2e8f0] rounded-2xl p-6 sm:p-8 shadow-ambient space-y-4">
          <p className="eyebrow-label text-[#2563eb]">Official application</p>
          <h2 id="official-application-heading" className="font-editorial text-2xl font-semibold text-[#0f172a]">
            {evaluation.isWindowOpen ? 'Ready to apply?' : 'Check the current application window'}
          </h2>
          <p className="text-sm leading-6 text-[#434655]">
            {evaluation.isWindowOpen
              ? 'Review the eligibility requirements, documents and submission steps above before continuing to the official application portal.'
              : 'This listing is archived or not confirmed open. Check the official programme for the latest information before applying.'}
          </p>
          {scholarship.official_source_url?.startsWith('https://') && (
            <a href={scholarship.official_source_url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563eb] underline">
              Verify official source (checked {scholarship.last_verified_at})
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
          {applicationUrl ? (
            <a href={applicationUrl} target="_blank" rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2">
              {evaluation.isWindowOpen ? 'Apply on Official Portal' : 'Check Official Programme'}
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          ) : (
            <p role="status" className="text-sm text-amber-800">An official application link has not been verified for this listing.</p>
          )}
        </section>
      </div>
    </div>
  );
}
