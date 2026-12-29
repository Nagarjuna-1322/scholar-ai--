import { origin, publicPages } from './publicPages';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { AuthModal, AuthUser } from './components/AuthModal';
import { auth, isFirebaseConfigured } from './lib/firebase';
import {
  fetchUserCloudState,
  saveUserCloudState,
  sanitizeUserCloudState,
} from './lib/userDataService';
import { DiscoverScreen } from './components/DiscoverScreen';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';

const BrowseScreen = lazy(() => import('./components/BrowseScreen').then((module) => ({ default: module.BrowseScreen })));
const CompareScreen = lazy(() => import('./components/CompareScreen').then((module) => ({ default: module.CompareScreen })));
const DetailScreen = lazy(() => import('./components/DetailScreen').then((module) => ({ default: module.DetailScreen })));
const EligibilityScreen = lazy(() => import('./components/EligibilityScreen').then((module) => ({ default: module.EligibilityScreen })));
const PortalsScreen = lazy(() => import('./components/PortalsScreen').then((module) => ({ default: module.PortalsScreen })));
const TrackerScreen = lazy(() => import('./components/TrackerScreen').then((module) => ({ default: module.TrackerScreen })));
import {
  DiscoverTile,
  SCHOLARSHIPS,
  ALL_SCHOLARSHIPS,
} from './data/scholarships';
import {
  ApplicationStatus,
  FeePlanState,
  FilterState,
  SavedApplication,
  Scholarship,
  ScreenRoute,
  StudentProfile,
} from './types/scholarship';
import { formatDeadlineDisplay, formatINR } from './utils/matching';
import { applyVerifiedDeadlineCorrection } from './data/verifiedDeadlineCorrections';
import { indiaToday, isActiveScholarship } from './data/catalogLifecycle';
import { mergeWorkspaceCatalog } from './utils/catalogSearch';
import { emptyProfile, emptyFeePlan, emptyWorkspace, createSessionFence } from './lib/workspaceDefaults';

const STORAGE_KEYS = {
  saved: 'scholar_ai_saved_v2',
  profile: 'scholar_ai_profile_v2',
  compare: 'scholar_ai_compare_v2',
  feePlan: 'scholar_ai_fee_plan_v2',
  auth: 'scholar_ai_auth_v2',
};

const initialPage = publicPages.find(page => page.path === window.location.pathname) ?? publicPages[0];
const PROTECTED_ROUTES = new Set<ScreenRoute>(['compare', 'tracker', 'eligibility']);

const DEFAULT_FILTERS: FilterState = {
  query: '',
  category: 'All',
  providerTypes: [],
  courses: [],
  state: 'All India',
  socialCategory: 'All',
  womenOnly: false,
  closingSoonOnly: false,
  includeClosed: false,
  sortBy: 'deadline',
};

const DEFAULT_PROFILE = emptyProfile();
const INITIAL_SAVED: SavedApplication[] = [];
const INITIAL_COMPARE_IDS: number[] = [];
const INITIAL_FEE_PLAN = emptyFeePlan();

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function workspaceStorageKey(key: string, uid?: string | null): string {
  return `${key}:${uid || 'guest'}`;
}

function loadWorkspaceValue<T>(key: string, fallback: T, uid?: string | null): T {
  const scopedValue = loadFromStorage<T | undefined>(
    workspaceStorageKey(key, uid),
    undefined
  );
  if (scopedValue !== undefined) return scopedValue;

  // Preserve pre-workspace browser data as guest data only; never use it for an account.
  return uid ? fallback : loadFromStorage(key, fallback);
}

export default function App() {
  const [scholarships, setScholarships] = useState<Scholarship[]>(SCHOLARSHIPS);

  const [currentScreen, setCurrentScreen] = useState<ScreenRoute>(initialPage.screen);
  const [previousScreen, setPreviousScreen] = useState<ScreenRoute>('browse');
  const [selectedScholarshipId, setSelectedScholarshipId] = useState<number>(
    initialPage.screen === 'detail' ? initialPage.id : SCHOLARSHIPS[0]?.id ?? 1
  );
  useEffect(() => {
    const page = publicPages.find(p => p.screen === currentScreen &&
      (p.screen !== 'detail' || p.id === selectedScholarshipId)) ?? publicPages[0];
    if (location.pathname !== page.path) {
      history.replaceState(history.state, '', page.path + location.search);
    }
    document.title = page.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', page.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', origin + page.path);
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', origin + page.path);
  }, [currentScreen, selectedScholarshipId]);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const [savedApplications, setSavedApplications] = useState<SavedApplication[]>(() =>
    INITIAL_SAVED
  );
  const [profile, setProfile] = useState<StudentProfile>(() =>
    DEFAULT_PROFILE
  );
  const [compareIds, setCompareIds] = useState<number[]>(() =>
    INITIAL_COMPARE_IDS
  );
  const [feePlan, setFeePlan] = useState<FeePlanState>(() =>
    INITIAL_FEE_PLAN
  );
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [workspaceReady, setWorkspaceReady] = useState(!isFirebaseConfigured);
  const [cloudWritable, setCloudWritable] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'local-only' | 'pending' | 'synced'>('local-only');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const sessionFence = useRef(createSessionFence());
  const pendingRouteRef = useRef<{ screen: ScreenRoute; sectionId?: string } | null>(null);

  // Firebase is the only authority for identity. A stale asynchronous read can
  // neither hydrate another account nor start a write before the initial read.
  useEffect(() => {
    try { window.localStorage.removeItem(STORAGE_KEYS.auth); } catch {}
    if (!isFirebaseConfigured || !auth) {
      setWorkspaceReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      const uid = fbUser?.uid ?? null;
      const token = sessionFence.current.begin(uid);
      setWorkspaceReady(false);
      setCloudWritable(false);
      setSyncStatus('local-only');
      setAuthUser(null);
      setProfile(emptyProfile());
      setSavedApplications([]);
      setCompareIds([]);
      setFeePlan(emptyFeePlan());
      setCurrentScreen(screen => PROTECTED_ROUTES.has(screen) ? 'discover' : screen);

      if (!fbUser) {
        setProfile(emptyProfile());
        setSavedApplications([]);
        setCompareIds([]);
        setFeePlan(emptyFeePlan());
        sessionFence.current.finish(token, null);
        setWorkspaceReady(true);
        return;
      }

      const nextUser: AuthUser = {
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email?.split('@')[0]?.replace(/[._-]/g, ' ') || 'Student Applicant',
        email: fbUser.email ?? '',
        emailVerified: fbUser.emailVerified,
        photoURL: fbUser.photoURL,
        signedInAt: fbUser.metadata.lastSignInTime ?? new Date().toISOString(),
      };
      const fresh = emptyWorkspace(nextUser.name);
      // Only the same authenticated account's local data is a fallback.
      let next = sanitizeUserCloudState({
        profile: loadWorkspaceValue(STORAGE_KEYS.profile, fresh.profile, uid!),
        savedApplications: loadWorkspaceValue(STORAGE_KEYS.saved, fresh.savedApplications, uid!),
        compareIds: loadWorkspaceValue(STORAGE_KEYS.compare, fresh.compareIds, uid!),
        feePlan: loadWorkspaceValue(STORAGE_KEYS.feePlan, fresh.feePlan, uid!),
      });
      let confirmedRead = false;
      try {
        const cloud = await fetchUserCloudState(uid!);
        if (cloud) next = sanitizeUserCloudState(cloud);
        confirmedRead = true;
      } catch {
        // Keep local-only state; never overwrite a remote workspace that could
        // not be read successfully.
      }
      if (!sessionFence.current.finish(token, uid)) return;
      setProfile(next.profile);
      setSavedApplications(next.savedApplications);
      setCompareIds(next.compareIds);
      setFeePlan(next.feePlan);
      setAuthUser(nextUser);
      setCloudWritable(confirmedRead && fbUser.emailVerified);
      setWorkspaceReady(true);
      const pending = pendingRouteRef.current;
      pendingRouteRef.current = null;
      if (pending) {
        setCurrentScreen(pending.screen);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    return () => { sessionFence.current.invalidate(); unsub(); };
  }, []);

  useEffect(() => {
    const uid = authUser?.uid;
    if (!workspaceReady || !uid || !sessionFence.current.canUse(uid)) return;
    // Local writes are also account-scoped and cannot inherit guest/demo data.
    try {
      for (const [key, value] of [[STORAGE_KEYS.profile, profile], [STORAGE_KEYS.saved, savedApplications],
        [STORAGE_KEYS.compare, compareIds], [STORAGE_KEYS.feePlan, feePlan]] as const) {
        window.localStorage.setItem(workspaceStorageKey(key, uid), JSON.stringify(value));
      }
    } catch { /* Storage unavailable; keep in-memory workspace. */ }
    if (!cloudWritable || auth?.currentUser?.uid !== uid) return;
    setSyncStatus('pending');
    let active = true;
    const timer = window.setTimeout(async () => {
      if (!active || !sessionFence.current.canUse(uid) || auth?.currentUser?.uid !== uid) return;
      try {
        await saveUserCloudState(uid, { profile, savedApplications, compareIds, feePlan });
        if (active && sessionFence.current.canUse(uid)) setSyncStatus('synced');
      } catch {
        if (active && sessionFence.current.canUse(uid)) {
          setCloudWritable(false);
          setSyncStatus('local-only');
        }
      }
    }, 600);
    return () => { active = false; window.clearTimeout(timer); };
  }, [workspaceReady, cloudWritable, authUser?.uid, profile, savedApplications, compareIds, feePlan]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
  }, []);

  const requireWorkspaceAccess = useCallback(() => {
    if (workspaceReady && authUser?.uid && sessionFence.current.canUse(authUser.uid) && auth?.currentUser?.uid === authUser.uid) return true;
    if (auth?.currentUser && !workspaceReady) {
      showToast('Loading your personal workspace…');
      return false;
    }
    setAuthModalOpen(true);
    showToast('Sign in to use your personal ScholarAI workspace');
    return false;
  }, [workspaceReady, authUser?.uid, showToast]);

  useEffect(() => {
    let active = true;

    const loadActiveCatalog = async () => {
      try {
        const res = await fetch('/api/scholarships', {
          headers: { Accept: 'application/json' }, cache: 'no-store',
        });
        if (!res.ok || !(res.headers.get('content-type') ?? '').includes('application/json')) {
          throw new Error('Catalog temporarily unavailable');
        }
        const payload = await res.json() as { activeScholarships?: Scholarship[] };
        if (!Array.isArray(payload.activeScholarships)) throw new Error('Invalid catalog response');
        if (!active) return;
        const today = indiaToday();
        const openOnly = payload.activeScholarships.map(applyVerifiedDeadlineCorrection)
          .filter((item) => isActiveScholarship(item, today));
        setScholarships(openOnly);
        // Keep archived selection and saved history available for the tracker.
      } catch {
        // Keep last known records, but still expire them at the Indian date boundary.
        if (active) setScholarships((prev) => prev.filter((item) => isActiveScholarship(item)));
      }
    };

    void loadActiveCatalog();
    const pollTimer = window.setInterval(() => {
      void loadActiveCatalog();
    }, 10 * 60 * 1000);

    return () => {
      active = false;
      window.clearInterval(pollTimer);
    };
  }, []);

  const savedIds = useMemo(
    () => new Set(savedApplications.map((a) => a.scholarshipId)),
    [savedApplications]
  );

  const workspaceCatalog = useMemo(() => {
    return mergeWorkspaceCatalog(scholarships, ALL_SCHOLARSHIPS);
  }, [scholarships]);
  const activeCompareIds = useMemo(() => compareIds.filter(id => scholarships.some(s => s.id === id)), [scholarships, compareIds]);

  const selectedScholarship = useMemo(
    () => workspaceCatalog.find((s) => s.id === selectedScholarshipId),
    [workspaceCatalog, selectedScholarshipId]
  );

  const relatedScholarships = useMemo(() => {
    if (!selectedScholarship) return [];
    return scholarships
      .filter(
        (s) =>
          s.id !== selectedScholarship.id &&
          !s.isExpired &&
          (s.provider_type === selectedScholarship.provider_type ||
            s.category === selectedScholarship.category)
      )
      .slice(0, 3);
  }, [scholarships, selectedScholarship]);

  const handleNavigate = (screen: ScreenRoute, sectionId?: string) => {
    if (PROTECTED_ROUTES.has(screen) && !requireWorkspaceAccess()) {
      pendingRouteRef.current = { screen, sectionId };
      return;
    }
    pendingRouteRef.current = null;
    setCurrentScreen(screen);
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSearchSubmit = (query: string) => {
    setFilters({ ...DEFAULT_FILTERS, query });
    setCurrentScreen('browse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTile = (tile: DiscoverTile) => {
    setFilters({
      ...DEFAULT_FILTERS,
      category: tile.filterPatch.category ?? 'All',
      providerTypes: tile.filterPatch.providerTypes ?? [],
      courses: tile.filterPatch.courses ?? [],
      womenOnly: Boolean(tile.filterPatch.womenOnly),
    });
    setCurrentScreen('browse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewDetails = (scholarshipId: number) => {
    if (currentScreen !== 'detail') {
      setPreviousScreen(currentScreen);
    }
    setSelectedScholarshipId(scholarshipId);
    setCurrentScreen('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSave = (scholarshipId: number) => {
    if (!requireWorkspaceAccess()) return;
    const scheme = scholarships.find((s) => s.id === scholarshipId);
    setSavedApplications((prev) => {
      const exists = prev.some((item) => item.scholarshipId === scholarshipId);
      if (exists) {
        showToast(scheme ? `Removed “${scheme.title}” from Tracker` : 'Removed from Tracker');
        return prev.filter((item) => item.scholarshipId !== scholarshipId);
      }
      showToast(scheme ? `Saved “${scheme.title}” to Tracker` : 'Saved to Tracker');
      return [
        ...prev,
        {
          scholarshipId,
          savedAt: new Date().toISOString().slice(0, 10),
          status: 'Not Started',
          completedDocs: [],
          notes: '',
        },
      ];
    });
  };

  const handleToggleCompare = (scholarshipId: number) => {
    if (!requireWorkspaceAccess() || !scholarships.some(s => s.id === scholarshipId)) return;
    const scheme = scholarships.find((s) => s.id === scholarshipId);
    setCompareIds((prev) => {
      if (prev.includes(scholarshipId)) {
        showToast(
          scheme ? `Removed “${scheme.title}” from Compare` : 'Removed from Compare'
        );
        return prev.filter((id) => id !== scholarshipId);
      }
      if (prev.filter(id => scholarships.some(s => s.id === id)).length >= 3) {
        showToast('You can compare up to 3 scholarships side-by-side');
        return prev;
      }
      showToast(
        scheme ? `Added “${scheme.title}” to Compare (${prev.length + 1}/3)` : 'Added to Compare'
      );
      return [...prev.filter(id => scholarships.some(s => s.id === id)), scholarshipId];
    });
  };

  const handleToggleDocument = (scholarshipId: number, docLabel: string) => {
    if (!requireWorkspaceAccess()) return;
    setSavedApplications((prev) => {
      const existing = prev.find((item) => item.scholarshipId === scholarshipId);
      if (!existing) {
        showToast('Saved scheme and updated document checklist');
        return [
          ...prev,
          {
            scholarshipId,
            savedAt: new Date().toISOString().slice(0, 10),
            status: 'In Progress',
            completedDocs: [docLabel],
            notes: '',
          },
        ];
      }

      const checked = existing.completedDocs.includes(docLabel);
      const nextDocs = checked
        ? existing.completedDocs.filter((d) => d !== docLabel)
        : [...existing.completedDocs, docLabel];

      const nextStatus: ApplicationStatus =
        existing.status === 'Not Started' && nextDocs.length > 0
          ? 'In Progress'
          : existing.status;

      return prev.map((item) =>
        item.scholarshipId === scholarshipId
          ? { ...item, status: nextStatus, completedDocs: nextDocs }
          : item
      );
    });
  };

  const handleUpdateStatus = (scholarshipId: number, status: ApplicationStatus) => {
    if (!requireWorkspaceAccess()) return;
    setSavedApplications((prev) =>
      prev.map((item) =>
        item.scholarshipId === scholarshipId ? { ...item, status } : item
      )
    );
  };

  const handleUpdateNotes = (scholarshipId: number, notes: string) => {
    if (!requireWorkspaceAccess()) return;
    setSavedApplications((prev) =>
      prev.map((item) =>
        item.scholarshipId === scholarshipId ? { ...item, notes } : item
      )
    );
  };

  const handleCopyChecklist = async (scholarship: Scholarship) => {
    const lines = [
      `${scholarship.title} (${formatINR(scholarship.amount)}/yr)`,
      `Provider: ${scholarship.provider}`,
      `Deadline: ${formatDeadlineDisplay(scholarship.deadline, scholarship.deadline_mode)} | Official Portal: ${scholarship.apply_link}`,
      '',
      'Required Documents:',
      ...scholarship.required_documents.map((doc) => `- [ ] ${doc}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      showToast('Copied official checklist to clipboard');
    } catch {
      showToast('Checklist ready — save to Tracker to check items off directly');
    }
  };

  const handleApplyProfileToDirectory = () => {
    setFilters({
      ...DEFAULT_FILTERS,
      state: profile.state,
      socialCategory: profile.category === 'Unspecified' ? 'All' : profile.category,
      sortBy: 'match',
    });
    setCurrentScreen('browse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const savedEntryForDetail = savedApplications.find(
    (a) => a.scholarshipId === selectedScholarship?.id
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f9fb] text-[#0f172a]">
      <Navbar
        currentScreen={currentScreen}
        savedCount={savedApplications.length}
        compareCount={activeCompareIds.length}
        user={authUser}
        onNavigate={handleNavigate}
        onOpenAuth={() => { pendingRouteRef.current = null; setAuthModalOpen(true); }}
      />

      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto flex min-h-[420px] max-w-7xl items-center justify-center px-6 text-sm text-slate-500">
              Loading ScholarAI workspace…
            </div>
          }
        >
          {currentScreen === 'discover' && (
            <DiscoverScreen
              scholarships={scholarships}
              savedIds={savedIds}
              compareIds={activeCompareIds}
              onSearchSubmit={handleSearchSubmit}
              onSelectTile={handleSelectTile}
              onViewDetails={handleViewDetails}
              onToggleSave={handleToggleSave}
              onToggleCompare={handleToggleCompare}
              onNavigate={handleNavigate}
            />
          )}

        {currentScreen === 'browse' && (
          <BrowseScreen
            scholarships={scholarships}
            filters={filters}
            profile={profile}
            savedIds={savedIds}
            compareIds={activeCompareIds}
            onUpdateFilters={setFilters}
            onResetFilters={() => setFilters(DEFAULT_FILTERS)}
            onViewDetails={handleViewDetails}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onOpenCompare={() => handleNavigate('compare')}
          />
        )}

        {currentScreen === 'detail' && !selectedScholarship && (
          <div className="mx-auto max-w-4xl p-8 text-center">
            <p>No verified applications are currently open.</p>
            <button onClick={() => handleNavigate('browse')} className="mt-3 text-blue-700 underline">Browse scholarships</button>
          </div>
        )}
        {currentScreen === 'detail' && selectedScholarship && (
          <DetailScreen
            scholarship={selectedScholarship}
            relatedScholarships={relatedScholarships}
            savedEntry={savedEntryForDetail}
            isCompared={compareIds.includes(selectedScholarship.id)}
            profile={profile}
            onBack={() =>
              handleNavigate(previousScreen === 'detail' ? 'browse' : previousScreen)
            }
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onToggleDocument={handleToggleDocument}
            onUpdateStatus={handleUpdateStatus}
            onUpdateNotes={handleUpdateNotes}
            onCopyChecklist={handleCopyChecklist}
            onViewDetails={handleViewDetails}
            onOpenEligibility={() => handleNavigate('eligibility')}
          />
        )}

        {currentScreen === 'compare' && workspaceReady && authUser && (
          <CompareScreen
            scholarships={scholarships}
            compareIds={activeCompareIds}
            profile={profile}
            onToggleCompare={handleToggleCompare}
            onClearCompare={() => {
              if (!requireWorkspaceAccess()) return;
              setCompareIds([]);
              showToast('Cleared comparison list');
            }}
            onViewDetails={handleViewDetails}
          />
        )}

        {currentScreen === 'tracker' && workspaceReady && authUser && (
          <TrackerScreen
            scholarships={workspaceCatalog}
            savedApplications={savedApplications}
            profile={profile}
            feePlan={feePlan}
            onUpdateFeePlan={(nextFeePlan) => {
              if (requireWorkspaceAccess()) setFeePlan(nextFeePlan);
            }}
            onViewDetails={handleViewDetails}
            onRemoveSaved={handleToggleSave}
            onUpdateStatus={handleUpdateStatus}
            onUpdateNotes={handleUpdateNotes}
            onNavigate={handleNavigate}
          />
        )}

        {currentScreen === 'portals' && <PortalsScreen />}

          {currentScreen === 'eligibility' && workspaceReady && authUser && (
          <EligibilityScreen
            scholarships={scholarships}
            profile={profile}
            savedIds={savedIds}
            compareIds={activeCompareIds}
            onUpdateProfile={(nextProfile) => {
              if (requireWorkspaceAccess()) setProfile(nextProfile);
            }}
            onResetProfile={() => {
              if (!requireWorkspaceAccess()) return;
              setProfile(emptyProfile(authUser?.name));
              showToast('Reset student profile to defaults');
            }}
            onViewDetails={handleViewDetails}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onApplyProfileToDirectory={handleApplyProfileToDirectory}
          />
          )}
        </Suspense>
      </main>

      <Footer activeCount={scholarships.length} onNavigate={handleNavigate} onSelectTile={handleSelectTile} />

      <AuthModal
        isOpen={authModalOpen}
        user={authUser}
        onClose={(signedIn) => { setAuthModalOpen(false); if (!signedIn) pendingRouteRef.current = null; }}
        syncStatus={syncStatus}
        onSignIn={(user) => showToast(`Signed in as ${user.name}`)}
        onSignOut={() => showToast('Signed out of ScholarAI')}
      />

      {/* Accessible Non-Blocking Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#0f172a] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 border border-slate-700"
        >
          <CheckCircle2 className="w-4 h-4 text-[#6ee7b7] shrink-0" aria-hidden="true" />
          <p className="text-xs sm:text-sm leading-snug">{toastMessage}</p>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
