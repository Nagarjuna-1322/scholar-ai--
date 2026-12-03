import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { ScreenRoute } from '../types/scholarship';

import { AuthUser } from './AuthModal';

interface NavbarProps {
  currentScreen: ScreenRoute;
  savedCount: number;
  compareCount: number;
  user: AuthUser | null;
  onNavigate: (screen: ScreenRoute, sectionId?: string) => void;
  onOpenAuth: () => void;
}

export function Navbar({
  currentScreen,
  savedCount,
  compareCount,
  user,
  onNavigate,
  onOpenAuth,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (screen: ScreenRoute, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(screen, sectionId);
  };

  const navItems: Array<{
    screen: ScreenRoute;
    label: string;
    active: boolean;
  }> = [
    {
      screen: 'discover',
      label: 'Discover',
      active: currentScreen === 'discover',
    },
    {
      screen: 'browse',
      label: 'Browse',
      active: currentScreen === 'browse' || currentScreen === 'detail',
    },
    {
      screen: 'compare',
      label: compareCount > 0 ? `Compare (${compareCount})` : 'Compare',
      active: currentScreen === 'compare',
    },
    {
      screen: 'tracker',
      label: savedCount > 0 ? `Tracker (${savedCount})` : 'Tracker',
      active: currentScreen === 'tracker',
    },
    {
      screen: 'portals',
      label: 'Portals',
      active: currentScreen === 'portals',
    },
  ];

  const actionButtonBase =
    'items-center justify-center px-5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#e2e8f0]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('discover')}
          className="font-editorial text-[22px] font-bold tracking-[-0.02em] text-[#0f172a] hover:text-[#2563eb] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2 rounded"
        >
          ScholarAI
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-[#434655]"
        >
          {navItems.map((item) => (
            <button
              key={item.screen}
              type="button"
              onClick={() => handleNavClick(item.screen)}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tabular-nums ${
                item.active
                  ? 'text-[#2563eb] border-[#2563eb]'
                  : 'border-transparent hover:text-[#0f172a] hover:border-[#cbd5e1]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Check Eligibility + Sign In (identical font & color) + Mobile Menu Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('eligibility')}
            data-testid="check-eligibility-button"
            className={`hidden sm:inline-flex ${actionButtonBase} ${
              currentScreen === 'eligibility'
                ? 'bg-[#1d4ed8] text-white'
                : 'bg-[#2563eb] text-white hover:bg-[#1d4ed8]'
            }`}
          >
            Check Eligibility
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            data-testid="auth-account-button"
            className={`hidden sm:inline-flex ${actionButtonBase} bg-[#2563eb] text-white hover:bg-[#1d4ed8] max-w-[160px] truncate`}
          >
            {user ? user.name.split(' ')[0] : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#e2e8f0] text-[#0f172a] hover:bg-[#f8fafc] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#e2e8f0] bg-white px-4 py-4 space-y-1 shadow-ambient">
          {navItems.map((item) => (
            <button
              key={item.screen}
              type="button"
              onClick={() => handleNavClick(item.screen)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer tabular-nums ${
                item.active
                  ? 'bg-[#eef2ff] text-[#2563eb]'
                  : 'text-[#0f172a] hover:bg-[#f8fafc]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-[#e2e8f0] grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleNavClick('eligibility')}
              className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Check Eligibility
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth();
              }}
              className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors cursor-pointer whitespace-nowrap truncate"
            >
              {user ? user.name.split(' ')[0] : 'Sign In'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
