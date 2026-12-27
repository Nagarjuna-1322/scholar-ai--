import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Cpu,
  GraduationCap,
  Landmark,
  MapPin,
  Microscope,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DISCOVER_TILES, DiscoverTile, FAQ_ITEMS } from '../data/scholarships';
import { Scholarship, ScreenRoute } from '../types/scholarship';
import { formatINR, getDaysUntilDeadline } from '../utils/matching';
import { indiaToday } from '../data/catalogLifecycle';
import { HeroShowcase } from './HeroShowcase';
import { ScholarshipCard } from './ScholarshipCard';

interface DiscoverScreenProps {
  scholarships: Scholarship[];
  savedIds: Set<number>;
  compareIds: number[];
  onSearchSubmit: (query: string) => void;
  onSelectTile: (tile: DiscoverTile) => void;
  onViewDetails: (scholarshipId: number) => void;
  onToggleSave: (scholarshipId: number) => void;
  onToggleCompare: (scholarshipId: number) => void;
  onNavigate: (screen: ScreenRoute) => void;
}

function TileIcon({ name }: { name: DiscoverTile['iconName'] }) {
  const cls = 'w-5 h-5 text-[#2563eb]';
  switch (name) {
    case 'landmark':
      return <Landmark className={cls} aria-hidden="true" />;
    case 'map-pin':
      return <MapPin className={cls} aria-hidden="true" />;
    case 'cpu':
      return <Cpu className={cls} aria-hidden="true" />;
    case 'building':
      return <Building2 className={cls} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={cls} aria-hidden="true" />;
    case 'microscope':
      return <Microscope className={cls} aria-hidden="true" />;
    case 'graduation-cap':
      return <GraduationCap className={cls} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className={cls} aria-hidden="true" />;
  }
}

const QUICK_SEARCHES = [
  'AICTE Pragati',
  'Telangana ePASS',
  'NSP',
  'Corporate CSR',
  'Women',
];

function tileMatchesScholarship(tile: DiscoverTile, s: Scholarship): boolean {
  const { category, providerTypes, courses, womenOnly } = tile.filterPatch;
  if (category && category !== 'All' && s.category !== category) return false;
  if (providerTypes && providerTypes.length > 0 && !providerTypes.includes(s.provider_type)) {
    return false;
  }
  if (
    courses &&
    courses.length > 0 &&
    !courses.some((c) => s.eligible_courses.includes(c))
  ) {
    return false;
  }
  if (womenOnly && s.gender_requirement !== 'Female') return false;
  return true;
}

export function DiscoverScreen({
  scholarships,
  savedIds,
  compareIds,
  onSearchSubmit,
  onSelectTile,
  onViewDetails,
  onToggleSave,
  onToggleCompare,
  onNavigate,
}: DiscoverScreenProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [spotlightTab, setSpotlightTab] = useState<
    'featured' | 'closing' | 'government' | 'csr'
  >('featured');
  const [openFaqIds, setOpenFaqIds] = useState<Set<string>>(() => new Set(['faq-1']));

  const openScholarships = useMemo(
    () => scholarships.filter((s) => !s.isExpired && s.application_status !== 'Closed'),
    [scholarships]
  );

  const totalAnnualPool = useMemo(
    () => openScholarships.reduce((sum, s) => sum + s.amount, 0),
    [openScholarships]
  );

  const heroFeatured = useMemo(() => {
    const preferredIds = [2, 5, 4]; // AICTE Pragati, INSPIRE SHE, Telangana ePASS
    const picked = preferredIds
      .map((id) => openScholarships.find((s) => s.id === id))
      .filter((s): s is Scholarship => Boolean(s));
    return picked.length >= 3 ? picked : openScholarships.slice(0, 3);
  }, [openScholarships]);

  const spotlightScholarships = useMemo(() => {
    const base = [...openScholarships];
    if (spotlightTab === 'closing') {
      return base.filter((s) => !s.deadline_mode && getDaysUntilDeadline(s.deadline) >= 0 && getDaysUntilDeadline(s.deadline) <= 30).sort((a, b) => a.deadline.localeCompare(b.deadline));
    }
    if (spotlightTab === 'government') {
      return base.filter((s) => s.category === 'Government');
    }
    if (spotlightTab === 'csr') {
      return base.filter((s) => s.category === 'Private');
    }
    return base.sort((a, b) => b.amount - a.amount);
  }, [openScholarships, spotlightTab]);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit(heroQuery.trim());
  };

  const toggleFaq = (id: string) => {
    setOpenFaqIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div>
      {/* 1. HERO BAND (Soft Lavender-Blue Wash) */}
      <section className="bg-hero-wash border-b border-[#e2e8f0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left 6 Columns */}
            <div className="lg:col-span-6 space-y-6">
              <p className="eyebrow-label text-[#2563eb]">
                India 2026–27 Verified Scholarship Platform
              </p>

              <h1 className="font-editorial text-[32px] leading-[40px] sm:text-[42px] sm:leading-[50px] lg:text-[48px] lg:leading-[56px] font-bold tracking-[-0.02em] text-[#0f172a]">
                Discover verified Indian scholarships without guesswork
              </h1>

              <p className="text-base leading-6 text-[#434655] max-w-xl">
                Search audited NSP, AICTE, State Portal, and Corporate CSR scholarships by
                marks, annual family income, state domicile, and course—all with zero
                application fees.
              </p>

              {/* Spec Search Input */}
              <form
                onSubmit={handleFormSubmit}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white border border-[#e2e8f0] rounded-xl p-1.5 shadow-ambient focus-within:border-[#2563eb] focus-within:ring-2 focus-within:ring-[#dbe1ff] transition-all"
              >
                <div className="flex items-center flex-1 px-3 py-2 sm:py-0 gap-2.5 min-w-0">
                  <Search className="w-5 h-5 text-[#64748b] shrink-0" aria-hidden="true" />
                  <label htmlFor="hero-scholarship-search" className="sr-only">
                    Search Indian scholarships by scheme, state, course, or provider
                  </label>
                  <input
                    id="hero-scholarship-search"
                    type="text"
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Search schemes (e.g., AICTE, ePASS, Tata, Engineering, Karnataka)..."
                    className="w-full bg-transparent text-sm text-[#0f172a] placeholder:text-[#64748b] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                >
                  Search schemes
                </button>
              </form>

              {/* Quick Search Shortcuts */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#64748b]">
                <span className="font-medium text-[#434655]">Popular searches:</span>
                {QUICK_SEARCHES.map((term, idx) => (
                  <span key={term} className="inline-flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSearchSubmit(term)}
                      className="text-[#2563eb] hover:text-[#1d4ed8] hover:underline font-medium cursor-pointer"
                    >
                      {term}
                    </button>
                    {idx < QUICK_SEARCHES.length - 1 && (
                      <span aria-hidden="true" className="text-[#cbd5e1]">
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </div>

              {/* Clean Institutional Proof Strip */}
              <div className="pt-4 border-t border-[#e2e8f0]/80 grid grid-cols-3 gap-4 max-w-lg">
                <div>
                  <p className="text-xl font-semibold text-[#0f172a] tabular-nums">
                    {openScholarships.length}
                  </p>
                  <p className="text-xs text-[#64748b] mt-0.5">Active open schemes</p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-[#2563eb] tabular-nums">
                    {formatINR(totalAnnualPool)}
                  </p>
                  <p className="text-xs text-[#64748b] mt-0.5">Known annual award estimates</p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-[#065f46] tabular-nums">₹0</p>
                  <p className="text-xs text-[#64748b] mt-0.5">ScholarAI fee</p>
                </div>
              </div>
            </div>

            {/* Right 6 Columns */}
            <div className="lg:col-span-6">
              <HeroShowcase
                featuredAwards={heroFeatured}
                openCount={openScholarships.length}
                totalAnnualPool={totalAnnualPool}
                onViewDetails={onViewDetails}
                onOpenEligibility={() => onNavigate('eligibility')}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. PATHWAY & PROVIDER TILES BAND (Crisp White, 4-up desktop / 2x2 tablet / 1-col mobile) */}
      <section className="bg-white py-16 lg:py-20 border-b border-[#e2e8f0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <p className="eyebrow-label text-[#2563eb]">Browse by Pathway</p>
              <h2 className="font-editorial text-[28px] sm:text-[32px] font-semibold leading-[38px] sm:leading-[40px] tracking-[-0.01em] text-[#0f172a]">
                Explore verified Government &amp; Corporate CSR categories
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('portals')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563eb] hover:text-[#1d4ed8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              View official Indian portals
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {DISCOVER_TILES.map((tile) => {
              const matching = scholarships.filter((s) => tileMatchesScholarship(tile, s));
              const openMatching = matching.filter(
                (s) => !s.isExpired && s.application_status !== 'Closed'
              );
              const pool = openMatching.reduce((sum, s) => sum + s.amount, 0);
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => onSelectTile(tile)}
                  className="group text-left bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-ambient hover:shadow-ambient-hover hover:border-[#2563eb]/40 transition-all duration-200 flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-[#e0e7ff] flex items-center justify-center mb-4 group-hover:bg-[#dbe1ff] transition-colors">
                      <TileIcon name={tile.iconName} />
                    </div>
                    <h3 className="text-base font-semibold text-[#0f172a] group-hover:text-[#2563eb] transition-colors mb-1.5">
                      {tile.title}
                    </h3>
                    <p className="text-[13px] leading-[19px] text-[#64748b] mb-4">
                      {tile.subtitle}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#f1f5f9] flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0f172a] tabular-nums">
                      {openMatching.length} open
                    </span>
                    <span className="font-semibold text-[#2563eb] tabular-nums">
                      {formatINR(pool)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. FEATURED ACTIVE SCHOLARSHIPS BAND (Soft Lavender-Blue Gradient, 3-up desktop / 2-up tablet) */}
      <section className="bg-lavender-band py-16 lg:py-20 border-b border-[#e2e8f0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-9">
            <div className="space-y-2">
              <p className="eyebrow-label text-[#2563eb]">Active listings · {indiaToday()} IST</p>
              <h2 className="font-editorial text-[28px] sm:text-[32px] font-semibold leading-[38px] sm:leading-[40px] tracking-[-0.01em] text-[#0f172a]">
                All active scholarships and portals
              </h2>
            </div>

            <p className="text-sm text-[#434655]">
              {openScholarships.length} active listings · {openScholarships.filter(s => s.category === 'Government').length} government · {openScholarships.filter(s => s.category === 'Private').length} private
            </p>
            {/* Interactive Segmented Control */}
            <div
              role="tablist"
              aria-label="Filter featured scholarships"
              className="inline-flex flex-wrap items-center p-1 bg-white border border-[#e2e8f0] rounded-lg self-start md:self-auto"
            >
              {(
                [
                  { id: 'featured', label: 'All active' },
                  { id: 'closing', label: 'Closing Soon' },
                  { id: 'government', label: 'Government' },
                  { id: 'csr', label: 'Corporate CSR' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={spotlightTab === tab.id}
                  onClick={() => setSpotlightTab(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    spotlightTab === tab.id
                      ? 'bg-[#2563eb] text-white'
                      : 'text-[#434655] hover:text-[#0f172a]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {spotlightScholarships.map((scholarship) => (
              <ScholarshipCard
                key={scholarship.id}
                scholarship={scholarship}
                isSaved={savedIds.has(scholarship.id)}
                isCompared={compareIds.includes(scholarship.id)}
                onViewDetails={onViewDetails}
                onToggleSave={onToggleSave}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>

          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-[#0f172a] bg-white border border-[#e2e8f0] hover:border-[#cbd5e1] hover:bg-[#f8fafc] rounded-lg shadow-ambient transition-colors cursor-pointer"
            >
              Browse all {scholarships.length} verified schemes
              <ArrowRight className="w-4 h-4 text-[#2563eb]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('compare')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-[#2563eb] bg-white border border-[#e2e8f0] hover:bg-[#eef2ff] rounded-lg shadow-ambient transition-colors cursor-pointer"
            >
              Compare schemes side-by-side
            </button>
          </div>
        </div>
      </section>

      {/* 4. SCHOLARAI WORKFLOW & PLANNER CALLOUT BAND (Crisp White) */}
      <section className="bg-white py-16 lg:py-20 border-b border-[#e2e8f0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-12 space-y-2">
            <p className="eyebrow-label text-[#2563eb]">Built for Indian Students &amp; Counselors</p>
            <h2 className="font-editorial text-[28px] sm:text-[32px] font-semibold leading-[38px] sm:leading-[40px] tracking-[-0.01em] text-[#0f172a]">
              From eligibility check to tuition fee coverage in three steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {[
              {
                step: '01',
                title: 'Verify exact Indian eligibility rules',
                body: 'Match your course, previous marks (%), family income ceiling (₹), state domicile, social category, and gender against every audited scheme.',
              },
              {
                step: '02',
                title: 'Compare combinability & documents',
                body: 'Place up to three scholarships side-by-side to inspect NSP vs State portal stacking rules, required Aadhaar/Income certificates, and deadlines.',
              },
              {
                step: '03',
                title: 'Track applications & plan annual fees',
                body: 'Check off required documents as you collect them and calculate how confirmed vs planned scholarships cover your yearly tuition and hostel fees.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-[#f8fafc] border border-[#e2e8f0] rounded-2xl p-6 space-y-3"
              >
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#e0e7ff] text-[#004ac6] text-xs font-semibold tabular-nums">
                  {item.step}
                </span>
                <h3 className="text-lg font-semibold text-[#0f172a] leading-snug">
                  {item.title}
                </h3>
                <p className="text-sm leading-6 text-[#434655]">{item.body}</p>
              </div>
            ))}
          </div>

          {/* Focused CTA Banner */}
          <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <p className="eyebrow-label text-[#64748b]">Deterministic Profile Check</p>
              <h3 className="font-editorial text-2xl font-semibold text-[#0f172a]">
                See every scheme you qualify for based on income, state &amp; marks
              </h3>
              <p className="text-sm text-[#434655]">
                Enter your course, percentage, annual income, and domicile in our Eligibility
                Matcher to separate Eligible, Possibly Eligible, and Not Eligible awards instantly.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('eligibility')}
              className="px-6 py-3 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
            >
              Launch Eligibility Matcher
            </button>
          </div>
        </div>
      </section>

      {/* 5. FREQUENTLY ASKED QUESTIONS BAND (Soft Lavender-Blue Gradient) */}
      <section id="faq-section" className="bg-lavender-band py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-3">
              <p className="eyebrow-label text-[#2563eb]">Verification &amp; Guidance</p>
              <h2 className="font-editorial text-[28px] sm:text-[32px] font-semibold leading-[38px] sm:leading-[40px] tracking-[-0.01em] text-[#0f172a]">
                Frequently asked questions
              </h2>
              <p className="text-sm leading-6 text-[#434655]">
                Key rules on NSP and State portal verification, combinability of CSR awards,
                Aadhaar DBT seeding, and avoiding application scams.
              </p>
            </div>

            <div className="lg:col-span-8 bg-white border border-[#e2e8f0] rounded-2xl px-6 sm:px-8 py-2 shadow-ambient">
              <div className="divide-y divide-[#e2e8f0]">
                {FAQ_ITEMS.map((faq) => {
                  const isOpen = openFaqIds.has(faq.id);
                  return (
                    <div key={faq.id} className="py-4">
                      <button
                        type="button"
                        onClick={() => toggleFaq(faq.id)}
                        aria-expanded={isOpen}
                        className="w-full flex items-start gap-3 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] rounded"
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 inline-block text-[10px] text-[#2563eb] transition-transform duration-150 ${
                            isOpen ? 'rotate-90' : 'rotate-0'
                          }`}
                        >
                          ▶
                        </span>
                        <span className="text-base font-semibold leading-6 text-[#0f172a] group-hover:text-[#2563eb] transition-colors">
                          {faq.question}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="mt-2.5 pl-6 text-sm leading-6 text-[#434655]">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
