import { ArrowUpRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Scholarship } from '../types/scholarship';
import { formatDeadlineDisplay, formatINR } from '../utils/matching';

interface HeroShowcaseProps {
  featuredAwards: Scholarship[];
  openCount: number;
  totalAnnualPool: number;
  onViewDetails: (scholarshipId: number) => void;
  onOpenEligibility: () => void;
}

export function HeroShowcase({
  featuredAwards,
  openCount,
  totalAnnualPool,
  onViewDetails,
  onOpenEligibility,
}: HeroShowcaseProps) {
  const previewItems = featuredAwards.slice(0, 3);

  return (
    <div className="relative lg:pl-4 pt-3 pb-6">
      {/* Offset Lavender-Blue Geometric Backdrop Shape */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-6 bottom-0 translate-x-3 sm:translate-x-4 rounded-3xl bg-[#e0e7ff]"
      />

      {/* Primary Hero Media Frame */}
      <div className="relative bg-white border border-[#e2e8f0] rounded-3xl shadow-ambient overflow-hidden">
        {/* Editorial Architectural Banner */}
        <div className="relative h-44 bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#1e3a8a] overflow-hidden px-6 pt-5 pb-4 flex flex-col justify-between">
          <svg
            aria-hidden="true"
            viewBox="0 0 540 200"
            className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
            fill="none"
          >
            <circle cx="450" cy="40" r="110" stroke="#b4c5ff" strokeWidth="1" />
            <circle cx="450" cy="40" r="76" stroke="#b4c5ff" strokeWidth="0.75" strokeDasharray="4 4" />
            <path
              d="M30 200V95C30 62 56 36 89 36C122 36 148 62 148 95V200"
              stroke="#dbe1ff"
              strokeWidth="1.2"
            />
            <path
              d="M172 200V108C172 80 194 58 222 58C250 58 272 80 272 108V200"
              stroke="#dbe1ff"
              strokeWidth="1"
            />
            <path
              d="M296 200V120C296 96 315 77 339 77C363 77 382 96 382 120V200"
              stroke="#dbe1ff"
              strokeWidth="0.8"
            />
            <line x1="0" y1="168" x2="540" y2="168" stroke="#93c5fd" strokeWidth="0.75" opacity="0.5" />
          </svg>

          <div className="relative flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d1fae5] text-[#065f46] text-[11px] font-medium">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              NSP, AICTE &amp; CSR Verified
            </span>
            <span className="text-xs text-slate-300 tabular-nums">
              {openCount} Open Schemes
            </span>
          </div>

          <div className="relative">
            <p className="text-xs font-medium uppercase tracking-[0.06em] text-[#b4c5ff] mb-1">
              2026–27 Verified Indian Catalog
            </p>
            <p className="font-editorial text-xl sm:text-2xl font-semibold text-white leading-snug">
              Direct official portals, exact income ceilings, and zero fee traps.
            </p>
          </div>
        </div>

        {/* Live Interactive Preview List */}
        <div className="p-5 sm:p-6 divide-y divide-[#e2e8f0]">
          {previewItems.map((award) => (
            <button
              key={award.id}
              type="button"
              onClick={() => onViewDetails(award.id)}
              className="w-full py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] rounded-lg"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0f172a] group-hover:text-[#2563eb] transition-colors truncate">
                  {award.title}
                </p>
                <p className="text-xs text-[#64748b] mt-0.5 truncate tabular-nums">
                  {award.provider_type} · {formatDeadlineDisplay(award.deadline, award.deadline_mode)} · {award.min_marks_percent > 0 ? `${award.min_marks_percent}% min` : 'Marks: check source'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-base font-semibold text-[#2563eb] tabular-nums">
                  {award.amount > 0 ? formatINR(award.amount) : 'Varies'}
                </span>
                <ArrowUpRight
                  className="w-4 h-4 text-[#94a3b8] group-hover:text-[#2563eb] transition-colors"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>

        {/* Footer Action */}
        <div className="px-5 sm:px-6 py-4 bg-[#f8fafc] border-t border-[#e2e8f0] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#434655]">
            <CheckCircle2 className="w-4 h-4 text-[#065f46] shrink-0" aria-hidden="true" />
            <span>Check income, marks, state &amp; category fit instantly</span>
          </div>
          <button
            type="button"
            onClick={onOpenEligibility}
            className="text-xs font-semibold text-[#2563eb] hover:text-[#1d4ed8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Check fit →
          </button>
        </div>
      </div>

      {/* Floating Verification Callout Pill */}
      <div className="hidden sm:flex items-center gap-2.5 absolute -bottom-1 left-2 bg-white border border-[#e2e8f0] rounded-full px-4 py-2 shadow-ambient">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#d1fae5] text-[#065f46]">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
        <span className="text-xs font-medium text-[#0f172a] tabular-nums">
          {formatINR(totalAnnualPool)} in known annual award estimates
        </span>
      </div>
    </div>
  );
}
