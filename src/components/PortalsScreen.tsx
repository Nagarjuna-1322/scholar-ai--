import { Building2, ExternalLink, Landmark, ShieldCheck } from 'lucide-react';
import { OFFICIAL_PORTALS } from '../data/scholarships';

export function PortalsScreen() {
  const govtPortals = OFFICIAL_PORTALS.filter((p) => p.type === 'Government');
  const csrPortals = OFFICIAL_PORTALS.filter((p) => p.type === 'Corporate CSR');

  return (
    <div className="bg-[#f7f9fb] min-h-screen pb-20">
      {/* Header Band */}
      <section className="bg-hero-wash border-b border-[#e2e8f0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d1fae5] text-[#065f46] text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Official and authorized provider portals
            </span>
            <span className="text-xs font-medium text-[#64748b]">
              Check current application windows and official fees
            </span>
          </div>

          <h1 className="font-editorial text-[32px] sm:text-[40px] font-bold leading-tight tracking-[-0.015em] text-[#0f172a]">
            Official Indian Scholarship Portals
          </h1>
          <p className="text-sm sm:text-base text-[#434655] mt-2 max-w-2xl leading-6">
            Access verified Central Government (NSP, AICTE, DST), State Scholarship Portals
            (ePASS, MahaDBT, SSP), and Corporate CSR foundation websites directly.
          </p>
        </div>
      </section>

      {/* Government Portals Band (Crisp White) */}
      <section className="bg-white py-14 border-b border-[#e2e8f0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#e0e7ff] text-[#2563eb] flex items-center justify-center shrink-0 mt-0.5">
              <Landmark className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="eyebrow-label text-[#2563eb]">Government of India &amp; State DBT</p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0f172a] mt-0.5">
                Central &amp; State Scholarship Portals
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {govtPortals.map((portal) => (
              <article
                key={portal.name}
                className="flex flex-col justify-between bg-white border border-[#e2e8f0] rounded-2xl p-6 shadow-ambient hover:shadow-ambient-hover hover:border-[#cbd5e1] transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#d1fae5] text-[#065f46] text-[11px] font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      {portal.tag}
                    </span>
                    <span className="text-[11px] font-medium text-[#64748b] truncate max-w-[140px]">
                      {new URL(portal.url).hostname}
                    </span>
                  </div>

                  <h3 className="font-editorial text-xl font-semibold text-[#0f172a] mb-1">
                    {portal.name}
                  </h3>
                  <p className="text-xs font-medium text-[#64748b] mb-3">{portal.org}</p>
                  <p className="text-sm leading-6 text-[#434655] mb-6">{portal.description}</p>
                </div>

                <a
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Visit Official Portal</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Corporate CSR Portals Band (Soft Lavender Gradient) */}
      <section className="bg-lavender-band py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#e0e7ff] text-[#2563eb] flex items-center justify-center shrink-0 mt-0.5">
              <Building2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="eyebrow-label text-[#2563eb]">Corporate &amp; Foundation Aid</p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0f172a] mt-0.5">
                Corporate CSR &amp; Private Foundation Portals
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {csrPortals.map((portal) => (
              <article
                key={portal.name}
                className="flex flex-col justify-between bg-white border border-[#e2e8f0] rounded-2xl p-6 shadow-ambient hover:shadow-ambient-hover hover:border-[#cbd5e1] transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e0e7ff] text-[#003ea8] text-[11px] font-medium">
                      {portal.tag}
                    </span>
                    <span className="text-[11px] font-medium text-[#64748b] truncate max-w-[140px]">
                      {new URL(portal.url).hostname}
                    </span>
                  </div>

                  <h3 className="font-editorial text-xl font-semibold text-[#0f172a] mb-1">
                    {portal.name}
                  </h3>
                  <p className="text-xs font-medium text-[#64748b] mb-3">{portal.org}</p>
                  <p className="text-sm leading-6 text-[#434655] mb-6">{portal.description}</p>
                </div>

                <a
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-medium text-[#0f172a] bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] hover:border-[#cbd5e1] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Open Foundation Portal</span>
                  <ExternalLink className="w-4 h-4 text-[#2563eb]" aria-hidden="true" />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
