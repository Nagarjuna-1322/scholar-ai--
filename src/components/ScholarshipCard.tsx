import {
  Bookmark,
  BookmarkCheck,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  ExternalLink,
  IndianRupee,
  Scale,
} from 'lucide-react';
import { EligibilityEvaluation, Scholarship } from '../types/scholarship';
import {
  formatDeadlineDisplay,
  formatDeadlineRelative,
  formatINR,
  formatIncomeLakhs,
  getDaysUntilDeadline,
} from '../utils/matching';

interface ScholarshipCardProps {
  scholarship: Scholarship;
  isSaved: boolean;
  isCompared?: boolean;
  evaluation?: EligibilityEvaluation;
  onViewDetails: (scholarshipId: number) => void;
  onToggleSave: (scholarshipId: number) => void;
  onToggleCompare?: (scholarshipId: number) => void;
}

export function ScholarshipCard({
  scholarship,
  isSaved,
  isCompared = false,
  evaluation,
  onViewDetails,
  onToggleSave,
  onToggleCompare,
}: ScholarshipCardProps) {
  const daysLeft = getDaysUntilDeadline(scholarship.deadline);
  const isClosed = scholarship.isExpired || scholarship.application_status === 'Closed' || daysLeft < 0;
  const isClosingSoon = !isClosed && daysLeft <= 21;

  const badgeConfig = isClosed
    ? {
        bg: 'bg-[#f1f5f9] text-[#475569]',
        label: 'Cycle Closed',
        icon: Clock,
      }
    : isClosingSoon
      ? {
          bg: 'bg-[#fef3c7] text-[#92400e]',
          label: `Closing in ${daysLeft}d`,
          icon: Clock,
        }
      : {
          bg: 'bg-[#d1fae5] text-[#065f46]',
          label: 'Verified Source',
          icon: CheckCircle2,
        };

  const BadgeIcon = badgeConfig.icon;

  return (
    <article
      className={`group flex flex-col justify-between bg-white border rounded-2xl p-6 shadow-ambient hover:shadow-ambient-hover transition-all duration-200 ${
        isCompared
          ? 'border-[#2563eb] ring-1 ring-[#2563eb]/20'
          : 'border-[#e2e8f0] hover:border-[#cbd5e1]'
      }`}
    >
      <div>
        {/* Top Row: Verification Status + Category / Match Fit */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium leading-4 ${badgeConfig.bg}`}
            >
              <BadgeIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {badgeConfig.label}
            </span>
            {scholarship.isNew && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#e0e7ff] text-[#003ea8] text-[11px] font-medium leading-4">
                New
              </span>
            )}
          </div>

          {evaluation ? (
            <span
              className={`text-xs font-semibold tabular-nums ${
                evaluation.status === 'Eligible'
                  ? 'text-[#065f46]'
                  : evaluation.status === 'Possibly Eligible'
                    ? 'text-[#b45309]'
                    : 'text-[#64748b]'
              }`}
            >
              {evaluation.status} · {evaluation.compatibilityScore}%
            </span>
          ) : (
            <span className="text-xs font-medium text-[#64748b] truncate">
              {scholarship.provider_type}
            </span>
          )}
        </div>

        {/* Scholarship Title */}
        <h3 className="font-editorial text-[19px] font-semibold leading-[26px] text-[#0f172a] group-hover:text-[#2563eb] transition-colors mb-1.5">
          <button
            type="button"
            onClick={() => onViewDetails(scholarship.id)}
            className="text-left cursor-pointer focus-visible:outline-none focus-visible:underline"
          >
            {scholarship.title}
          </button>
        </h3>

        {/* Provider */}
        <p className="text-[13px] text-[#64748b] mb-3.5 truncate">{scholarship.provider}</p>

        {/* Prominent Royal Blue INR Award Figure */}
        <div className="mb-3">
          <p className="text-[24px] font-semibold leading-7 tracking-[-0.015em] text-[#2563eb] tabular-nums">
            {scholarship.amount > 0 ? formatINR(scholarship.amount) : 'Award varies'}
            {scholarship.amount > 0 && <span className="text-xs font-normal text-[#64748b] ml-1.5">/ year est.</span>}
          </p>
          <p className="text-xs text-[#434655] mt-1 truncate">{scholarship.amount_label}</p>
        </div>

        {/* Description */}
        <p className="text-sm leading-5 text-[#434655] line-clamp-2 mb-5">
          {scholarship.description}
        </p>

        {/* Structured Indian Eligibility Metadata */}
        <div className="pt-4 border-t border-[#f1f5f9] space-y-2 text-[13px] text-[#64748b] mb-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[#434655]">
              <Calendar className="w-3.5 h-3.5 text-[#64748b] shrink-0" aria-hidden="true" />
              {scholarship.deadline_mode ? '' : 'Due '}{formatDeadlineDisplay(scholarship.deadline, scholarship.deadline_mode)}
            </span>
            <span className="text-xs font-medium text-[#64748b] tabular-nums shrink-0">
              {formatDeadlineRelative(scholarship.deadline, scholarship.deadline_mode)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 truncate">
              <IndianRupee className="w-3.5 h-3.5 text-[#64748b] shrink-0" aria-hidden="true" />
              <span className="truncate tabular-nums">
                {scholarship.income_limit > 0 ? `Income ≤ ${formatIncomeLakhs(scholarship.income_limit)}` : 'Income: check source'}
              </span>
            </span>
            <span className="text-xs font-medium text-[#434655] tabular-nums shrink-0">
              {scholarship.min_marks_percent > 0 ? `${scholarship.min_marks_percent}%+ marks` : 'Marks: check source'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 truncate">
              <GraduationCap className="w-3.5 h-3.5 text-[#64748b] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {scholarship.eligible_courses.slice(0, 3).join(', ')}
                {scholarship.eligible_courses.length > 3 ? ' +' : ''}
              </span>
            </span>
            <span className="text-xs text-[#64748b] truncate max-w-[110px]">
              {scholarship.eligible_states.includes('All India')
                ? 'All India'
                : scholarship.eligible_states[0]}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Actions: Dual Primary/Secondary Buttons + Optional Compare Toggle */}
      <div className="space-y-2.5 pt-1">
        {!isClosed && scholarship.application_status === 'Open' && scholarship.apply_link.startsWith('https://') && (
          <a href={scholarship.apply_link} target="_blank" rel="noopener noreferrer"
            aria-label={`Apply on official portal: ${scholarship.title}`}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium">
            Apply on official portal <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        )}
        {scholarship.official_source_url?.startsWith('https://') && (
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-[#64748b]">
            <span>Source checked {scholarship.last_verified_at}</span>
            <a href={scholarship.official_source_url} target="_blank" rel="noopener noreferrer"
              aria-label={`Verify source: ${scholarship.title}`} className="inline-flex items-center gap-1 text-blue-700 underline">
              Verify source <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onViewDetails(scholarship.id)}
            className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
          >
            View details
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(scholarship.id)}
            aria-pressed={isSaved}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2 ${
              isSaved
                ? 'bg-[#eef2ff] border-[#c7d2fe] text-[#1d4ed8] hover:bg-[#e0e7ff]'
                : 'bg-white border-[#e2e8f0] text-[#0f172a] hover:bg-[#f8fafc] hover:border-[#cbd5e1]'
            }`}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                Saved
              </>
            ) : (
              <>
                <Bookmark className="w-4 h-4 shrink-0" aria-hidden="true" />
                Save
              </>
            )}
          </button>
        </div>

        {onToggleCompare && (
          <button
            type="button"
            onClick={() => onToggleCompare(scholarship.id)}
            aria-pressed={isCompared}
            className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              isCompared
                ? 'bg-[#eef2ff] text-[#1d4ed8]'
                : 'text-[#64748b] hover:text-[#0f172a] hover:bg-[#f8fafc]'
            }`}
          >
            {isCompared ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                Added to Compare
              </>
            ) : (
              <>
                <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                Compare side-by-side
              </>
            )}
          </button>
        )}
      </div>
    </article>
  );
}
