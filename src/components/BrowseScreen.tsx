import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Filter,
  RotateCcw,
  Scale,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { INDIAN_STATES } from '../data/scholarships';
import {
  FilterState,
  Scholarship,
  SocialCategory,
  StudentProfile,
} from '../types/scholarship';
import { evaluateScholarshipEligibility, getDaysUntilDeadline } from '../utils/matching';
import { ScholarshipCard } from './ScholarshipCard';

interface BrowseScreenProps {
  scholarships: Scholarship[];
  filters: FilterState;
  profile: StudentProfile;
  savedIds: Set<number>;
  compareIds: number[];
  onUpdateFilters: (next: FilterState) => void;
  onResetFilters: () => void;
  onViewDetails: (scholarshipId: number) => void;
  onToggleSave: (scholarshipId: number) => void;
  onToggleCompare: (scholarshipId: number) => void;
  onOpenCompare: () => void;
}

const PROVIDER_TYPES = [
  'Central Government',
  'State Government',
  'AICTE / Statutory',
  'UGC / Research',
  'PSU / Corporate CSR',
  'Private Foundation',
];

const COURSE_FILTERS = [
  'Engineering',
  'Bachelors',
  'Masters',
  'Medical',
  'Science',
  'Diploma',
  'Commerce',
  'Arts',
];

const SOCIAL_CATEGORIES: Array<'All' | SocialCategory> = [
  'All',
  'General',
  'OBC',
  'SC',
  'ST',
  'EWS',
  'Minority',
];

export function BrowseScreen({
  scholarships,
  filters,
  profile,
  savedIds,
  compareIds,
  onUpdateFilters,
  onResetFilters,
  onViewDetails,
  onToggleSave,
  onToggleCompare,
  onOpenCompare,
}: BrowseScreenProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const toggleProviderType = (pt: string) => {
    const exists = filters.providerTypes.includes(pt);
    onUpdateFilters({
      ...filters,
      providerTypes: exists
        ? filters.providerTypes.filter((item) => item !== pt)
        : [...filters.providerTypes, pt],
    });
  };

  const toggleCourse = (course: string) => {
    const exists = filters.courses.includes(course);
    onUpdateFilters({
      ...filters,
      courses: exists
        ? filters.courses.filter((c) => c !== course)
        : [...filters.courses, course],
    });
  };

  const activeFilterCount =
    (filters.query ? 1 : 0) +
    (filters.category !== 'All' ? 1 : 0) +
    filters.providerTypes.length +
    filters.courses.length +
    (filters.state !== 'All India' ? 1 : 0) +
    (filters.socialCategory !== 'All' ? 1 : 0) +
    (filters.womenOnly ? 1 : 0) +
    (filters.closingSoonOnly ? 1 : 0);

  const filteredWithEvals = useMemo(() => {
    const q = filters.query.trim().toLowerCase();

    return scholarships
      .map((scholarship) => ({
        scholarship,
        evaluation: evaluateScholarshipEligibility(profile, scholarship),
      }))
      .filter(({ scholarship }) => {
        const isClosed =
          scholarship.isExpired ||
          scholarship.application_status === 'Closed' ||
          getDaysUntilDeadline(scholarship.deadline) < 0;

        if (!filters.includeClosed && isClosed) return false;

        if (q) {
          const haystack = `${scholarship.title} ${scholarship.provider} ${scholarship.provider_type} ${scholarship.category} ${scholarship.description} ${scholarship.eligible_courses.join(' ')} ${scholarship.eligible_states.join(' ')} ${scholarship.tags.join(' ')}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }

        if (filters.category !== 'All' && scholarship.category !== filters.category) {
          return false;
        }

        if (
          filters.providerTypes.length > 0 &&
          !filters.providerTypes.includes(scholarship.provider_type)
        ) {
          return false;
        }

        if (
          filters.courses.length > 0 &&
          !filters.courses.some((c) => scholarship.eligible_courses.includes(c))
        ) {
          return false;
        }

        if (
          filters.state !== 'All India' &&
          !scholarship.eligible_states.includes('All India') &&
          !scholarship.eligible_states.includes(filters.state)
        ) {
          return false;
        }

        if (
          filters.socialCategory !== 'All' &&
          !scholarship.eligible_categories.includes('All') &&
          !scholarship.eligible_categories.includes(filters.socialCategory)
        ) {
          return false;
        }

        if (filters.womenOnly && scholarship.gender_requirement !== 'Female') {
          return false;
        }

        if (filters.closingSoonOnly) {
          const days = getDaysUntilDeadline(scholarship.deadline);
          if (days < 0 || days > 30) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === 'amount') {
          return b.scholarship.amount - a.scholarship.amount;
        }
        if (filters.sortBy === 'match') {
          return b.evaluation.compatibilityScore - a.evaluation.compatibilityScore;
        }
        if (filters.sortBy === 'title') {
          return a.scholarship.title.localeCompare(b.scholarship.title);
        }
        return (a.scholarship.deadline || '9999-12-31').localeCompare(b.scholarship.deadline || '9999-12-31');
      });
  }, [scholarships, filters, profile]);

  const filterPanelContent = (
    <div className="space-y-6">
      {/* Funding Source (Radio) */}
      <fieldset className="space-y-2.5">
        <legend className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b] mb-2">
          Funding Sector
        </legend>
        {(['All', 'Government', 'Private'] as const).map((cat) => {
          const selected = filters.category === cat;
          return (
            <label
              key={cat}
              className="flex items-center gap-2.5 text-sm cursor-pointer select-none group"
            >
              <input
                type="radio"
                name="sector-category"
                checked={selected}
                onChange={() => onUpdateFilters({ ...filters, category: cat })}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                  selected
                    ? 'border-[#2563eb] bg-[#2563eb]'
                    : 'border-[#cbd5e1] bg-white group-hover:border-[#94a3b8]'
                }`}
              >
                {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </span>
              <span className={selected ? 'font-medium text-[#0f172a]' : 'text-[#434655]'}>
                {cat === 'All'
                  ? 'All Sectors'
                  : cat === 'Private'
                    ? 'Private / Corporate CSR'
                    : 'Government (NSP / State)'}
              </span>
            </label>
          );
        })}
      </fieldset>

      <hr className="border-[#e2e8f0]" />

      {/* Provider Type (Checkboxes) */}
      <fieldset className="space-y-2.5">
        <legend className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b] mb-2">
          Provider Type
        </legend>
        {PROVIDER_TYPES.map((pt) => {
          const checked = filters.providerTypes.includes(pt);
          return (
            <label
              key={pt}
              className="flex items-center gap-2.5 text-sm cursor-pointer select-none group"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleProviderType(pt)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors shrink-0 ${
                  checked
                    ? 'border-[#2563eb] bg-[#2563eb] text-white'
                    : 'border-[#cbd5e1] bg-white group-hover:border-[#94a3b8]'
                }`}
              >
                {checked && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span className={checked ? 'font-medium text-[#0f172a]' : 'text-[#434655]'}>
                {pt}
              </span>
            </label>
          );
        })}
      </fieldset>

      <hr className="border-[#e2e8f0]" />

      {/* State / Domicile Select */}
      <div className="space-y-2">
        <label
          htmlFor="browse-state-select"
          className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]"
        >
          State / Domicile
        </label>
        <select
          id="browse-state-select"
          value={filters.state}
          onChange={(e) => onUpdateFilters({ ...filters, state: e.target.value })}
          className="w-full text-sm text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2563eb] cursor-pointer"
        >
          {INDIAN_STATES.map((state) => (
            <option key={state} value={state}>
              {state === 'All India' ? 'All India (Any State)' : state}
            </option>
          ))}
        </select>
      </div>

      <hr className="border-[#e2e8f0]" />

      {/* Course / Stream (Checkboxes) */}
      <fieldset className="space-y-2.5">
        <legend className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b] mb-2">
          Course / Stream
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {COURSE_FILTERS.map((course) => {
            const checked = filters.courses.includes(course);
            return (
              <label
                key={course}
                className="flex items-center gap-2 text-xs cursor-pointer select-none group"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleCourse(course)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors shrink-0 ${
                    checked
                      ? 'border-[#2563eb] bg-[#2563eb] text-white'
                      : 'border-[#cbd5e1] bg-white group-hover:border-[#94a3b8]'
                  }`}
                >
                  {checked && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span className={checked ? 'font-medium text-[#0f172a]' : 'text-[#434655]'}>
                  {course}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <hr className="border-[#e2e8f0]" />

      {/* Reservation / Category (Radio) */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b] mb-2">
          Category
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {SOCIAL_CATEGORIES.map((sc) => {
            const selected = filters.socialCategory === sc;
            return (
              <label
                key={sc}
                className="flex items-center gap-2 text-xs cursor-pointer select-none group"
              >
                <input
                  type="radio"
                  name="social-category"
                  checked={selected}
                  onChange={() => onUpdateFilters({ ...filters, socialCategory: sc })}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                    selected
                      ? 'border-[#2563eb] bg-[#2563eb]'
                      : 'border-[#cbd5e1] bg-white'
                  }`}
                >
                  {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
                <span className={selected ? 'font-medium text-[#0f172a]' : 'text-[#434655]'}>
                  {sc === 'All' ? 'All Categories' : sc}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <hr className="border-[#e2e8f0]" />

      {/* Special Toggles (Checkboxes) */}
      <fieldset className="space-y-2.5">
        <legend className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b] mb-2">
          Additional Options
        </legend>
        {[
          {
            key: 'womenOnly' as const,
            label: 'Women-only schemes (Pragati, Kanya, etc.)',
          },
          {
            key: 'closingSoonOnly' as const,
            label: 'Closing within next 30 days',
          },
        ].map((opt) => {
          const checked = filters[opt.key];
          return (
            <label
              key={opt.key}
              className="flex items-start gap-2.5 text-xs cursor-pointer select-none group"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onUpdateFilters({ ...filters, [opt.key]: !checked })}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`mt-0.5 w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors shrink-0 ${
                  checked
                    ? 'border-[#2563eb] bg-[#2563eb] text-white'
                    : 'border-[#cbd5e1] bg-white group-hover:border-[#94a3b8]'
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
    </div>
  );

  return (
    <div className="bg-[#f7f9fb] min-h-screen pb-24">
      {/* Directory Header Band */}
      <section className="bg-hero-wash border-b border-[#e2e8f0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
          <p className="eyebrow-label text-[#2563eb] mb-2">Verified Indian Directory</p>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-editorial text-[32px] sm:text-[38px] font-bold leading-tight tracking-[-0.015em] text-[#0f172a]">
                Browse NSP, AICTE, State &amp; CSR Scholarships
              </h1>
              <p className="text-sm sm:text-base text-[#434655] mt-2 max-w-2xl">
                Filter across provider type, state domicile, course stream, and social category,
                or select up to 3 schemes to compare side-by-side.
              </p>
            </div>

            <div className="w-full lg:w-[400px] flex items-center bg-white border border-[#e2e8f0] rounded-xl px-3.5 py-2.5 shadow-ambient focus-within:border-[#2563eb] focus-within:ring-2 focus-within:ring-[#dbe1ff]">
              <Search className="w-4 h-4 text-[#64748b] mr-2.5 shrink-0" aria-hidden="true" />
              <label htmlFor="directory-search" className="sr-only">
                Filter directory by keyword
              </label>
              <input
                id="directory-search"
                type="text"
                value={filters.query}
                onChange={(e) => onUpdateFilters({ ...filters, query: e.target.value })}
                placeholder="Filter by scheme, provider, state, or course..."
                className="w-full bg-transparent text-sm text-[#0f172a] placeholder:text-[#64748b] focus:outline-none"
              />
              {filters.query && (
                <button
                  type="button"
                  onClick={() => onUpdateFilters({ ...filters, query: '' })}
                  aria-label="Clear search query"
                  className="text-[#64748b] hover:text-[#0f172a] p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main 12-Column Directory Layout */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Desktop Left Filter Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 bg-white border border-[#e2e8f0] rounded-2xl p-6 shadow-ambient sticky top-24">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-sm font-semibold text-[#0f172a] inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#2563eb]" aria-hidden="true" />
                Refine Criteria
              </h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="text-xs font-medium text-[#2563eb] hover:text-[#1d4ed8] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reset
                </button>
              )}
            </div>
            {filterPanelContent}
          </aside>

          {/* Right Results Column */}
          <div className="lg:col-span-9 space-y-5">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#e2e8f0] rounded-xl px-4 py-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg cursor-pointer"
                >
                  <Filter className="w-3.5 h-3.5 text-[#2563eb]" aria-hidden="true" />
                  Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </button>
                <p className="text-sm text-[#434655] tabular-nums">
                  Showing{' '}
                  <span className="font-semibold text-[#0f172a]">
                    {filteredWithEvals.length}
                  </span>{' '}
                  active {filteredWithEvals.length === 1 ? 'listing' : 'listings'} of {scholarships.length} total
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <label htmlFor="sort-scholarships" className="text-xs font-medium text-[#64748b]">
                  Sort:
                </label>
                <select
                  id="sort-scholarships"
                  value={filters.sortBy}
                  onChange={(e) =>
                    onUpdateFilters({
                      ...filters,
                      sortBy: e.target.value as FilterState['sortBy'],
                    })
                  }
                  className="text-sm font-medium text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#2563eb] cursor-pointer"
                >
                  <option value="deadline">Deadline: Soonest</option>
                  <option value="amount">Annual Funding: Highest (₹)</option>
                  <option value="match">Profile Match Fit</option>
                  <option value="title">Title: A–Z</option>
                </select>
              </div>
            </div>

            {/* Compare Tray Callout when 1+ items selected */}
            {compareIds.length > 0 && (
              <div className="bg-[#eef2ff] border border-[#c7d2fe] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm text-[#0f172a]">
                  <Scale className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">
                    <span className="font-semibold">{compareIds.length} of 3</span> schemes
                    selected for side-by-side comparison
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenCompare}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors cursor-pointer"
                >
                  Open Compare Matrix
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Results Grid or Empty State */}
            {filteredWithEvals.length === 0 ? (
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-12 text-center space-y-4">
                <h3 className="font-editorial text-2xl font-semibold text-[#0f172a]">
                  No schemes match your active filters
                </h3>
                <p className="text-sm text-[#64748b] max-w-md mx-auto">
                  Try selecting All India domicile, clearing a course filter, or resetting your
                  criteria to explore all currently open scholarships.
                </p>
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors cursor-pointer"
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredWithEvals.map(({ scholarship, evaluation }) => (
                  <ScholarshipCard
                    key={scholarship.id}
                    scholarship={scholarship}
                    isSaved={savedIds.has(scholarship.id)}
                    isCompared={compareIds.includes(scholarship.id)}
                    evaluation={filters.sortBy === 'match' ? evaluation : undefined}
                    onViewDetails={onViewDetails}
                    onToggleSave={onToggleSave}
                    onToggleCompare={onToggleCompare}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Slide-Over Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Filter scholarships"
        >
          <div
            className="fixed inset-0 bg-[#0f172a]/40 backdrop-blur-[1px]"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-sm bg-white h-full overflow-y-auto p-6 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#e2e8f0]">
                <h2 className="text-base font-semibold text-[#0f172a]">Refine Criteria</h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="p-2 text-[#64748b] hover:text-[#0f172a] rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {filterPanelContent}
            </div>

            <div className="sticky bottom-0 bg-white pt-4 mt-6 border-t border-[#e2e8f0] grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-2.5 text-sm font-medium text-[#0f172a] bg-white border border-[#e2e8f0] rounded-lg cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="px-4 py-2.5 text-sm font-medium text-white bg-[#2563eb] rounded-lg cursor-pointer"
              >
                Show {filteredWithEvals.length} schemes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
