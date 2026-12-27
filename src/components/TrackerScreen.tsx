import { useMemo, useState } from 'react';
import { isActiveScholarship } from '../data/catalogLifecycle';
import {
  ArrowRight,
  Bookmark,
  Building2,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Info,
  Landmark,
  Trash2,
} from 'lucide-react';
import {
  ApplicationStatus,
  FeePlanState,
  SavedApplication,
  Scholarship,
  ScreenRoute,
  StudentProfile,
} from '../types/scholarship';
import {
  evaluateScholarshipEligibility,
  formatDeadlineDisplay,
  formatDeadlineRelative,
  formatINR,
} from '../utils/matching';

interface TrackerScreenProps {
  scholarships: Scholarship[];
  savedApplications: SavedApplication[];
  profile: StudentProfile;
  feePlan: FeePlanState;
  onUpdateFeePlan: (next: FeePlanState) => void;
  onViewDetails: (scholarshipId: number) => void;
  onRemoveSaved: (scholarshipId: number) => void;
  onUpdateStatus: (scholarshipId: number, status: ApplicationStatus) => void;
  onUpdateNotes: (scholarshipId: number, notes: string) => void;
  onNavigate: (screen: ScreenRoute) => void;
}

export function TrackerScreen({
  scholarships,
  savedApplications,
  profile,
  feePlan,
  onUpdateFeePlan,
  onViewDetails,
  onRemoveSaved,
  onUpdateStatus,
  onUpdateNotes,
  onNavigate,
}: TrackerScreenProps) {
  const [workspaceTab, setWorkspaceTab] = useState<'tracker' | 'planner'>('tracker');
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');

  const joinedItems = useMemo(() => {
    const byId = new Map(scholarships.map((s) => [s.id, s]));
    return savedApplications
      .map((app) => {
        const scholarship = byId.get(app.scholarshipId);
        return scholarship ? { app, scholarship } : null;
      })
      .filter(
        (item): item is { app: SavedApplication; scholarship: Scholarship } => item !== null
      )
      .sort((a, b) => (a.scholarship.deadline || '9999-12-31').localeCompare(b.scholarship.deadline || '9999-12-31'));
  }, [scholarships, savedApplications]);

  const filteredItems = useMemo(() => {
    if (statusFilter === 'All') return joinedItems;
    return joinedItems.filter((item) => item.app.status === statusFilter);
  }, [joinedItems, statusFilter]);

  const summaryStats = useMemo(() => {
    const confirmedAwarded = joinedItems
      .filter((i) => i.app.status === 'Awarded')
      .reduce((sum, i) => sum + i.scholarship.amount, 0);
    const totalPotential = joinedItems.filter(i => isActiveScholarship(i.scholarship) || i.app.status === 'Awarded').reduce((sum, i) => sum + i.scholarship.amount, 0);
    const totalDocs = joinedItems.reduce(
      (sum, i) => sum + i.scholarship.required_documents.length,
      0
    );
    const readyDocs = joinedItems.reduce(
      (sum, i) =>
        sum +
        i.scholarship.required_documents.filter((d) => i.app.completedDocs.includes(d))
          .length,
      0
    );
    const next = joinedItems.find(i => isActiveScholarship(i.scholarship) && i.scholarship.deadline);
    const nextDeadline = next
      ? formatDeadlineDisplay(next.scholarship.deadline, next.scholarship.deadline_mode)
      : '—';

    return { confirmedAwarded, totalPotential, totalDocs, readyDocs, nextDeadline };
  }, [joinedItems]);

  // Financial Aid Coverage Planner calculations (matching scholar-ai/src/app/planner/page.tsx)
  const totalAnnualCost =
    feePlan.tuitionFee +
    feePlan.hostelExpense +
    feePlan.booksAndLaptop +
    feePlan.transportAndLiving;

  const plannerCandidates = useMemo(() => {
    return scholarships
      .filter((s) => isActiveScholarship(s))
      .map((scholarship) => ({
        scholarship,
        evaluation: evaluateScholarshipEligibility(profile, scholarship),
      }))
      .sort((a, b) => b.evaluation.compatibilityScore - a.evaluation.compatibilityScore);
  }, [scholarships, profile]);

  const statusById = useMemo(
    () => new Map(savedApplications.map((a) => [a.scholarshipId, a.status])),
    [savedApplications]
  );

  const selectedPlanScholarships = useMemo(
    () =>
      scholarships.filter(
        (s) =>
          (feePlan.selectedPlanIds.includes(s.id) && isActiveScholarship(s)) || statusById.get(s.id) === 'Awarded'
      ),
    [scholarships, feePlan.selectedPlanIds, statusById]
  );

  const govtSelectedCount = selectedPlanScholarships.filter(
    (s) => s.category === 'Government'
  ).length;

  const confirmedAwardTotal = selectedPlanScholarships
    .filter((s) => statusById.get(s.id) === 'Awarded')
    .reduce((sum, s) => sum + s.amount, 0);

  const estimatedPendingTotal = selectedPlanScholarships
    .filter((s) => statusById.get(s.id) !== 'Awarded')
    .reduce((sum, s) => sum + s.amount, 0);

  const totalPlannedAid = confirmedAwardTotal + estimatedPendingTotal;
  const remainingOutOfPocket = Math.max(0, totalAnnualCost - totalPlannedAid);
  const coveragePct =
    totalAnnualCost > 0
      ? Math.min(100, Math.round((totalPlannedAid / totalAnnualCost) * 100))
      : 0;

  const togglePlanScholarship = (id: number) => {
    const exists = feePlan.selectedPlanIds.includes(id);
    onUpdateFeePlan({
      ...feePlan,
      selectedPlanIds: exists
        ? feePlan.selectedPlanIds.filter((item) => item !== id)
        : [...feePlan.selectedPlanIds, id],
    });
  };

  return (
    <div className="bg-[#f7f9fb] min-h-screen pb-20">
      {/* Header Band */}
      <section className="bg-hero-wash border-b border-[#e2e8f0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
          <p className="eyebrow-label text-[#2563eb] mb-2">Student Workspace</p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="font-editorial text-[32px] sm:text-[38px] font-bold leading-tight tracking-[-0.015em] text-[#0f172a]">
                Application Tracker &amp; Annual Fee Planner
              </h1>
              <p className="text-sm sm:text-base text-[#434655] mt-2 max-w-2xl">
                Track saved Indian scholarship deadlines, monitor required documents, and model
                how confirmed vs planned aid covers your annual tuition and hostel fees.
              </p>
            </div>

            {/* Clean Segmented Switch between Tracker & Fee Planner */}
            <div
              role="tablist"
              aria-label="Workspace view"
              className="inline-flex items-center p-1 bg-white border border-[#e2e8f0] rounded-lg shadow-ambient self-start md:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={workspaceTab === 'tracker'}
                onClick={() => setWorkspaceTab('tracker')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  workspaceTab === 'tracker'
                    ? 'bg-[#2563eb] text-white'
                    : 'text-[#434655] hover:text-[#0f172a]'
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                Saved Applications ({joinedItems.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceTab === 'planner'}
                onClick={() => setWorkspaceTab('planner')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  workspaceTab === 'planner'
                    ? 'bg-[#2563eb] text-white'
                    : 'text-[#434655] hover:text-[#0f172a]'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                Annual Fee Planner
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {workspaceTab === 'tracker' ? (
          <>
            {/* 4-Column KPI Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-ambient">
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]">
                  Potential Annual Aid
                </p>
                <p className="text-2xl font-semibold text-[#2563eb] tabular-nums mt-1.5">
                  {formatINR(summaryStats.totalPotential)}
                </p>
                <p className="text-xs text-[#64748b] mt-1 tabular-nums">
                  Across {joinedItems.length} saved schemes
                </p>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-ambient">
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]">
                  Confirmed Awarded
                </p>
                <p className="text-2xl font-semibold text-[#065f46] tabular-nums mt-1.5">
                  {formatINR(summaryStats.confirmedAwarded)}
                </p>
                <p className="text-xs text-[#64748b] mt-1">Status marked Awarded</p>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-ambient">
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]">
                  Documents Ready
                </p>
                <p className="text-2xl font-semibold text-[#0f172a] tabular-nums mt-1.5">
                  {summaryStats.readyDocs} / {summaryStats.totalDocs}
                </p>
                <p className="text-xs text-[#64748b] mt-1">Checklist items verified</p>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-ambient">
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]">
                  Next Deadline
                </p>
                <p className="text-2xl font-semibold text-[#0f172a] tabular-nums mt-1.5">
                  {summaryStats.nextDeadline}
                </p>
                <p className="text-xs text-[#64748b] mt-1">Earliest saved deadline</p>
              </div>
            </div>

            {/* Status Filter Tabs */}
            {joinedItems.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div
                  role="tablist"
                  aria-label="Filter saved applications by status"
                  className="inline-flex flex-wrap items-center p-1 bg-white border border-[#e2e8f0] rounded-lg"
                >
                  {(['All', 'Not Started', 'In Progress', 'Submitted', 'Awarded'] as const).map(
                    (tab) => (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={statusFilter === tab}
                        onClick={() => setStatusFilter(tab)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          statusFilter === tab
                            ? 'bg-[#2563eb] text-white'
                            : 'text-[#434655] hover:text-[#0f172a]'
                        }`}
                      >
                        {tab}
                      </button>
                    )
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('browse')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
                >
                  Browse more schemes
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Saved Items Stack or Empty State */}
            {joinedItems.length === 0 ? (
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-12 text-center shadow-ambient space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#e0e7ff] text-[#2563eb] flex items-center justify-center mx-auto">
                  <Bookmark className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="font-editorial text-2xl font-semibold text-[#0f172a]">
                  No scholarships saved yet
                </h2>
                <p className="text-sm text-[#64748b] max-w-md mx-auto leading-6">
                  Save verified schemes from the directory or Eligibility Matcher to track
                  documents, NSP application IDs, and deadlines in one place.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('browse')}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors cursor-pointer"
                  >
                    Browse Schemes
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('eligibility')}
                    className="px-5 py-2.5 text-sm font-medium text-[#0f172a] bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] rounded-lg transition-colors cursor-pointer"
                  >
                    Check Eligibility
                  </button>
                </div>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-10 text-center space-y-3">
                <p className="text-base font-semibold text-[#0f172a]">
                  No saved schemes with status “{statusFilter}”
                </p>
                <button
                  type="button"
                  onClick={() => setStatusFilter('All')}
                  className="text-sm font-medium text-[#2563eb] hover:underline cursor-pointer"
                >
                  Show all saved schemes
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredItems.map(({ app, scholarship }) => {
                  const total = scholarship.required_documents.length;
                  const completed = scholarship.required_documents.filter((d) =>
                    app.completedDocs.includes(d)
                  ).length;
                  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

                  return (
                    <article
                      key={scholarship.id}
                      className="bg-white border border-[#e2e8f0] rounded-2xl p-6 shadow-ambient"
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        <div className="lg:col-span-7 space-y-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                                app.status === 'Awarded' || app.status === 'Submitted'
                                  ? 'bg-[#d1fae5] text-[#065f46]'
                                  : app.status === 'In Progress'
                                    ? 'bg-[#e0e7ff] text-[#003ea8]'
                                    : 'bg-[#f1f5f9] text-[#434655]'
                              }`}
                            >
                              {(app.status === 'Awarded' || app.status === 'Submitted') && (
                                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              )}
                              {app.status}
                            </span>
                            <span className="text-xs text-[#64748b]">
                              {scholarship.provider_type}
                            </span>
                            {!isActiveScholarship(scholarship) && <span className="text-xs font-medium text-amber-800">Archived / not confirmed open</span>}
                            <span className="text-xs text-[#cbd5e1]" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#434655] tabular-nums">
                              <Calendar className="w-3.5 h-3.5 text-[#64748b]" aria-hidden="true" />
                              {isActiveScholarship(scholarship) ? 'Deadline: ' : 'Former/unchecked date: '}{formatDeadlineDisplay(scholarship.deadline, scholarship.deadline_mode)} (
                              {formatDeadlineRelative(scholarship.deadline, scholarship.deadline_mode)})
                            </span>
                          </div>

                          <div>
                            <h2 className="font-editorial text-xl font-semibold text-[#0f172a]">
                              <button
                                type="button"
                                onClick={() => onViewDetails(scholarship.id)}
                                className="text-left hover:text-[#2563eb] transition-colors cursor-pointer"
                              >
                                {scholarship.title}
                              </button>
                            </h2>
                            <p className="text-xs text-[#64748b] mt-0.5">{scholarship.provider}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 pt-1">
                            <span className="text-xl font-semibold text-[#2563eb] tabular-nums">
                              {scholarship.amount > 0 ? formatINR(scholarship.amount) : 'Varies'}
                            </span>
                            <div className="flex-1 min-w-[180px] max-w-xs space-y-1">
                              <div className="flex items-center justify-between text-xs text-[#64748b] tabular-nums">
                                <span>Documents</span>
                                <span>
                                  {completed}/{total} ({pct}%)
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-[#eceef0] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#2563eb] rounded-full transition-all duration-200"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="lg:col-span-5 space-y-3">
                          <div className="flex items-center gap-2">
                            <label htmlFor={`status-${scholarship.id}`} className="sr-only">
                              Status for {scholarship.title}
                            </label>
                            <select
                              id={`status-${scholarship.id}`}
                              value={app.status}
                              onChange={(e) =>
                                onUpdateStatus(
                                  scholarship.id,
                                  e.target.value as ApplicationStatus
                                )
                              }
                              className="flex-1 text-xs sm:text-sm font-medium text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2563eb] cursor-pointer"
                            >
                              <option value="Not Started">Not Started</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Submitted">Submitted</option>
                              <option value="Awarded">Awarded</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => onViewDetails(scholarship.id)}
                              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Dossier
                            </button>

                            <a
                              href={scholarship.apply_link || scholarship.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${isActiveScholarship(scholarship) ? 'Apply on official portal' : 'Check official programme'} for ${scholarship.title}`}
                              className="p-2 text-[#2563eb] hover:bg-[#eef2ff] border border-[#e2e8f0] rounded-lg transition-colors"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>

                            <button
                              type="button"
                              onClick={() => onRemoveSaved(scholarship.id)}
                              aria-label={`Remove ${scholarship.title}`}
                              className="p-2 text-[#64748b] hover:text-[#ba1a1a] hover:bg-[#fff1f2] border border-[#e2e8f0] rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div>
                            <label htmlFor={`notes-${scholarship.id}`} className="sr-only">
                              Notes for {scholarship.title}
                            </label>
                            <input
                              id={`notes-${scholarship.id}`}
                              type="text"
                              value={app.notes}
                              onChange={(e) => onUpdateNotes(scholarship.id, e.target.value)}
                              placeholder="Add NSP OTR ID, nodal verification status, or notes..."
                              className="w-full text-xs text-[#0f172a] placeholder:text-[#94a3b8] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2563eb]"
                            />
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* ANNUAL FEE COVERAGE PLANNER (from scholar-ai/src/app/planner/page.tsx) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 4 Columns: Annual Education Expenses in INR */}
            <section className="lg:col-span-4 bg-white border border-[#e2e8f0] rounded-2xl p-6 shadow-ambient space-y-5">
              <div>
                <p className="eyebrow-label text-[#2563eb]">Step 1 · Annual Costs</p>
                <h2 className="font-editorial text-xl font-semibold text-[#0f172a] mt-1">
                  Education Expense Structure (₹)
                </h2>
              </div>

              {(
                [
                  { key: 'tuitionFee', label: 'Annual College Tuition Fee (₹)' },
                  { key: 'hostelExpense', label: 'Hostel / Mess / Accommodation (₹)' },
                  { key: 'booksAndLaptop', label: 'Books, Lab Materials & Laptop (₹)' },
                  { key: 'transportAndLiving', label: 'Transport & Exam Fees (₹)' },
                ] as const
              ).map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <label
                    htmlFor={`fee-${field.key}`}
                    className="block text-xs font-medium text-[#434655]"
                  >
                    {field.label}
                  </label>
                  <input
                    id={`fee-${field.key}`}
                    type="number"
                    min={0}
                    step={1000}
                    value={feePlan[field.key]}
                    onChange={(e) =>
                      onUpdateFeePlan({
                        ...feePlan,
                        [field.key]: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full text-sm font-semibold text-[#0f172a] tabular-nums bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-[#2563eb]"
                  />
                </div>
              ))}

              <div className="pt-4 border-t border-[#e2e8f0] flex items-center justify-between">
                <span className="text-sm font-semibold text-[#0f172a]">Total Annual Cost</span>
                <span className="text-xl font-semibold text-[#0f172a] tabular-nums">
                  {formatINR(totalAnnualCost)}
                </span>
              </div>
            </section>

            {/* Right 8 Columns: Coverage Breakdown & Scholarship Plan Selector */}
            <section className="lg:col-span-8 bg-white border border-[#e2e8f0] rounded-2xl p-6 sm:p-8 shadow-ambient space-y-6">
              <div>
                <p className="eyebrow-label text-[#2563eb]">Step 2 · Coverage Breakdown</p>
                <h2 className="font-editorial text-2xl font-semibold text-[#0f172a] mt-1">
                  Confirmed vs Estimated Scholarship Coverage
                </h2>
              </div>

              {/* 3 Summary Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl p-4 bg-[#ecfdf5] border border-[#a7f3d0]">
                  <p className="text-xs font-medium text-[#065f46]">Confirmed Awarded Aid</p>
                  <p className="text-2xl font-semibold text-[#065f46] tabular-nums mt-1">
                    {formatINR(confirmedAwardTotal)}
                  </p>
                  <p className="text-[11px] text-[#065f46]/80 mt-0.5">Status: Awarded</p>
                </div>

                <div className="rounded-xl p-4 bg-[#eef2ff] border border-[#c7d2fe]">
                  <p className="text-xs font-medium text-[#003ea8]">Estimated / Planned Aid</p>
                  <p className="text-2xl font-semibold text-[#2563eb] tabular-nums mt-1">
                    {formatINR(estimatedPendingTotal)}
                  </p>
                  <p className="text-[11px] text-[#434655] mt-0.5">Subject to selection</p>
                </div>

                <div className="rounded-xl p-4 bg-[#f8fafc] border border-[#e2e8f0]">
                  <p className="text-xs font-medium text-[#64748b]">Remaining Out-of-Pocket</p>
                  <p className="text-2xl font-semibold text-[#0f172a] tabular-nums mt-1">
                    {formatINR(remainingOutOfPocket)}
                  </p>
                  <p className="text-[11px] text-[#64748b] mt-0.5 tabular-nums">
                    {coveragePct}% of {formatINR(totalAnnualCost)} covered
                  </p>
                </div>
              </div>

              {/* Coverage Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0f172a]">
                    Projected Annual Fee Coverage
                  </span>
                  <span className="font-semibold text-[#2563eb] tabular-nums">
                    {coveragePct}%
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#eceef0] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#2563eb] rounded-full transition-all duration-200"
                    style={{ width: `${coveragePct}%` }}
                  />
                </div>

                {govtSelectedCount > 1 && (
                  <p className="text-xs text-[#92400e] bg-[#fffbeb] border border-[#fde68a] rounded-lg px-3.5 py-2.5">
                    Combinability alert: You selected {govtSelectedCount} Government schemes.
                    Under NSP &amp; State DBT norms, students can typically avail only 1 Central
                    or State Government scholarship at a time (combine with Corporate CSR instead).
                  </p>
                )}

                <p className="text-xs text-[#64748b] flex items-start gap-1.5 pt-1">
                  <Info className="w-3.5 h-3.5 text-[#2563eb] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Planned amounts are based on official scheme ceilings and are not guaranteed
                    until sanctioned on the official portal.
                  </span>
                </p>
              </div>

              {/* Interactive Scheme Selector */}
              <div className="pt-4 border-t border-[#e2e8f0] space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]">
                  Select Open Scholarships to Include in Your Plan
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                  {plannerCandidates.map(({ scholarship: s, evaluation }) => {
                    const isAwarded = statusById.get(s.id) === 'Awarded';
                    const isSelected = feePlan.selectedPlanIds.includes(s.id) || isAwarded;
                    const isGovt = s.category === 'Government';

                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => !isAwarded && togglePlanScholarship(s.id)}
                        className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-[#eef2ff] border-[#2563eb]'
                            : 'bg-white border-[#e2e8f0] hover:bg-[#f8fafc]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 w-full">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              {isGovt ? (
                                <Landmark className="w-3.5 h-3.5 text-[#065f46] shrink-0" />
                              ) : (
                                <Building2 className="w-3.5 h-3.5 text-[#2563eb] shrink-0" />
                              )}
                              <span className="text-xs font-semibold text-[#0f172a] truncate">
                                {s.title}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#64748b] truncate">
                              {evaluation.status} ({evaluation.compatibilityScore}%) ·{' '}
                              {s.provider}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-[#2563eb] tabular-nums shrink-0">
                            {formatINR(s.amount)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[#e2e8f0]/70 w-full">
                          <span className="text-[#64748b]">
                            {isGovt ? 'Govt (Max 1 active)' : 'Corporate CSR (Combinable)'}
                          </span>
                          <span className="font-semibold text-[#2563eb] inline-flex items-center gap-1">
                            {isAwarded ? (
                              'Confirmed Award'
                            ) : isSelected ? (
                              <>
                                <Check className="w-3 h-3" aria-hidden="true" />
                                In Plan
                              </>
                            ) : (
                              '+ Add'
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
