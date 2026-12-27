import { DiscoverTile, DISCOVER_TILES } from '../data/scholarships';
import { ScreenRoute } from '../types/scholarship';

interface FooterProps {
  activeCount: number;
  onNavigate: (screen: ScreenRoute, sectionId?: string) => void;
  onSelectTile: (tile: DiscoverTile) => void;
}

export function Footer({ activeCount, onNavigate, onSelectTile }: FooterProps) {
  return (
    <footer className="bg-[#0f172a] text-[#eff1f3] border-t border-slate-800">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-800">
          {/* Institutional Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="font-editorial text-2xl font-bold tracking-[-0.015em] text-white hover:text-[#b4c5ff] transition-colors cursor-pointer"
            >
              ScholarAI
            </button>
            <p className="text-sm leading-6 text-slate-300 max-w-sm">
              Helping Indian students discover, compare, and track verified Central Government
              (NSP), AICTE, State Portal, and Corporate CSR scholarships with transparent
              eligibility matching and free access to ScholarAI.
            </p>
            <p className="text-xs text-[#6ee7b7] font-medium">
              ScholarAI is free to use · Check official charges, avoid unofficial payments
            </p>
          </div>

          {/* Platform Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-400">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Discover Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('browse')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Browse All {activeCount} Active {activeCount === 1 ? 'Scheme' : 'Schemes'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('eligibility')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Eligibility Matcher
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('compare')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Side-by-Side Compare
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('tracker')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Tracker &amp; Fee Planner
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('portals')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Official Indian Portals
                </button>
              </li>
            </ul>
          </div>

          {/* Curated Streams */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-400">
              Scholarship Pathways
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-slate-300">
              {DISCOVER_TILES.map((tile) => (
                <li key={tile.id}>
                  <button
                    type="button"
                    onClick={() => onSelectTile(tile)}
                    className="hover:text-white transition-colors text-left cursor-pointer"
                  >
                    {tile.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>© 2026 ScholarAI — Student Scholarship Finder for India (2026–27 Academic Cycle).</p>
          <p>Direct official links only · No account required to browse or plan fees</p>
        </div>
      </div>
    </footer>
  );
}
