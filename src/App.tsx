import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { AuthModal, AuthUser } from './components/AuthModal';
import { auth, isFirebaseConfigured } from './lib/firebase';
import {
  fetchActiveScholarshipsFromFirestore,
  fetchUserCloudState,
  saveUserCloudState,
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
import { applyVerifiedDeadlineCorrection } from '../functions/src/verifiedDeadlineCorrections';

const STORAGE_KEYS = {
  saved: 'scholar_ai_saved_v2',
  profile: 'scholar_ai_profile_v2',
  compare: 'scholar_ai_compare_v2',
  feePlan: 'scholar_ai_fee_plan_v2',
  auth: 'scholar_ai_auth_v2',
};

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

const DEFAULT_PROFILE: StudentProfile = {
  name: 'Student Applicant',
  course: 'Engineering',
  academic_year: '1st Year',
  marks_percent: 82,
  income: 350000,
  state: 'Telangana',
  category: 'OBC',
  gender: 'Female',
  is_specially_abled: false,
  is_armed_forces_ward: false,
  completed_documents: ['Aadhaar Card', 'Class 12 Mark Sheet', 'Income Certificate'],
};

const INITIAL_SAVED: SavedApplication[] = [
  {
    scholarshipId: 2, // AICTE Pragati
    savedAt: '2026-11-18',
    status: 'In Progress',
    completedDocs: [
      'Class 10th & 12th Mark Sheets',
      'Family Income Certificate (< ₹8 Lakh) issued by Tehsildar/SDM',
    ],
    notes: 'NSP OTR registration done; awaiting college nodal officer bonafide stamp.',
  },
  {
    scholarshipId: 15, // Amazon Future Engineer India
    savedAt: '2026-11-20',
    status: 'Not Started',
    completedDocs: ['Class 12 Mark Sheet'],
    notes: 'Combinable Corporate CSR award — prepare FFE mentorship form.',
  },
];

const INITIAL_COMPARE_IDS = [2, 15]; // AICTE Pragati & Amazon Future Engineer India

const INITIAL_FEE_PLAN: FeePlanState = {
  tuitionFee: 110000,
  hostelExpense: 60000,
  booksAndLaptop: 15000,
  transportAndLiving: 10000,
  selectedPlanIds: [2, 15],
};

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

  const [currentScreen, setCurrentScreen] = useState<ScreenRoute>('discover');
  const [previousScreen, setPreviousScreen] = useState<ScreenRoute>('browse');
  const [selectedScholarshipId, setSelectedScholarshipId] = useState<number>(
    SCHOLARSHIPS[0]?.id ?? 1
  );
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const [savedApplications, setSavedApplications] = useState<SavedApplication[]>(() =>
    loadWorkspaceValue(STORAGE_KEYS.saved, INITIAL_SAVED)
  );
  const [profile, setProfile] = useState<StudentProfile>(() =>
    loadWorkspaceValue(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  );
  const [compareIds, setCompareIds] = useState<number[]>(() =>
    loadWorkspaceValue(STORAGE_KEYS.compare, INITIAL_COMPARE_IDS)
  );
  const [feePlan, setFeePlan] = useState<FeePlanState>(() =>
    loadWorkspaceValue(STORAGE_KEYS.feePlan, INITIAL_FEE_PLAN)
  );
  const [authUser, setAuthUser] = useState<AuthUser | null>(() =>
    loadFromStorage<AuthUser | null>(STORAGE_KEYS.auth, null)
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const hydratedUidRef = useRef<string | null>(null);
  const skipNextCloudSaveRef = useRef(false);
  const pendingRouteRef = useRef<{ screen: ScreenRoute; sectionId?: string } | null>(null);

  // Keep auth state synchronized with Firebase Authentication
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setAuthReady(true);
      if (!fbUser) {
        hydratedUidRef.current = null;
        setAuthUser(null);
        setCurrentScreen('discover');
        setProfile(loadWorkspaceValue(STORAGE_KEYS.profile, DEFAULT_PROFILE));
        setSavedApplications(loadWorkspaceValue(STORAGE_KEYS.saved, INITIAL_SAVED));
        setCompareIds(loadWorkspaceValue(STORAGE_KEYS.compare, INITIAL_COMPARE_IDS));
        setFeePlan(loadWorkspaceValue(STORAGE_KEYS.feePlan, INITIAL_FEE_PLAN));
        return;
      }

      const nextUser: AuthUser = {
        uid: fbUser.uid,
        name:
          fbUser.displayName ||
          fbUser.email?.split('@')[0]?.replace(/[._-]/g, ' ') ||
          'Student Applicant',
        email: fbUser.email ?? '',
        photoURL: fbUser.photoURL,
        signedInAt: fbUser.metadata.lastSignInTime ?? new Date().toISOString(),
      };
      setAuthUser(nextUser);
      setProfile(loadWorkspaceValue(STORAGE_KEYS.profile, DEFAULT_PROFILE, fbUser.uid));
      setSavedApplications(loadWorkspaceValue(STORAGE_KEYS.saved, INITIAL_SAVED, fbUser.uid));
      setCompareIds(loadWorkspaceValue(STORAGE_KEYS.compare, INITIAL_COMPARE_IDS, fbUser.uid));
      setFeePlan(loadWorkspaceValue(STORAGE_KEYS.feePlan, INITIAL_FEE_PLAN, fbUser.uid));

      if (hydratedUidRef.current === fbUser.uid) return;
      hydratedUidRef.current = fbUser.uid;

      try {
        const cloudState = await fetchUserCloudState(fbUser.uid);
        if (cloudState) {
          skipNextCloudSaveRef.current = true;
          setProfile(cloudState.profile);
          setSavedApplications(cloudState.savedApplications);
          setCompareIds(cloudState.compareIds);
          setFeePlan(cloudState.feePlan);
        } else {
          await saveUserCloudState(fbUser.uid, {
            profile,
            savedApplications,
            compareIds,
            feePlan,
          });
        }
      } catch (err) {
        console.error('Failed to sync user state with Firestore:', err);
      }
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced sync of user state to Cloud Firestore when signed in
  useEffect(() => {
    if (!authReady || !isFirebaseConfigured || !authUser?.uid) return;
    if (hydratedUidRef.current !== authUser.uid) return;

    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void saveUserCloudState(authUser.uid!, {
        profile,
        savedApplications,
        compareIds,
        feePlan,
      }).catch((err) => {
        console.error('Failed to save user state to Firestore:', err);
      });
    }, 600);

    return () => window.clearTimeout(timer);
  }, [authReady, authUser?.uid, profile, savedApplications, compareIds, feePlan]);

  useEffect(() => {
    try {
      if (authUser) {
        window.localStorage.setItem(STORAGE_KEYS.auth, JSON.stringify(authUser));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.auth);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [authUser]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        workspaceStorageKey(STORAGE_KEYS.saved, authUser?.uid),
        JSON.stringify(savedApplications)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [authUser?.uid, savedApplications]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        workspaceStorageKey(STORAGE_KEYS.profile, authUser?.uid),
        JSON.stringify(profile)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [authUser?.uid, profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        workspaceStorageKey(STORAGE_KEYS.compare, authUser?.uid),
        JSON.stringify(compareIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [authUser?.uid, compareIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        workspaceStorageKey(STORAGE_KEYS.feePlan, authUser?.uid),
        JSON.stringify(feePlan)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [authUser?.uid, feePlan]);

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
    if (authUser?.uid) return true;
    setAuthModalOpen(true);
    showToast('Sign in to use your personal ScholarAI workspace');
    return false;
  }, [authUser?.uid, showToast]);

  useEffect(() => {
    let active = true;

    const loadActiveCatalog = async () => {
      try {
        let fetchedScholarships: Scholarship[] = [];

        try {
          const res = await fetch('/api/scholarships', {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
          });
          const contentType = res.headers.get('content-type') ?? '';
          if (res.ok && contentType.includes('application/json')) {
            const payload = (await res.json()) as {
              activeScholarships?: Scholarship[];
            };
            if (Array.isArray(payload.activeScholarships)) {
              fetchedScholarships = payload.activeScholarships;
            }
          }
        } catch {
          // Fall back to direct Firestore query if API endpoint is unavailable
        }

        if (fetchedScholarships.length === 0 && isFirebaseConfigured) {
          fetchedScholarships = await fetchActiveScholarshipsFromFirestore();
        }

        if (!active || fetchedScholarships.length === 0) {
          return;
        }
        const now = new Date();
        const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
          now.getDate()
        ).padStart(2, '0')}`;
        const openOnly = fetchedScholarships.map(applyVerifiedDeadlineCorrection).filter(
          (s) => s.deadline >= todayIso && s.application_status !== 'Closed' && !s.isExpired
        );
        if (openOnly.length === 0) return;

        const activeIds = new Set(openOnly.map((s) => s.id));
        setScholarships(openOnly);
        setCompareIds((prev) => prev.filter((id) => activeIds.has(id)));
        setSelectedScholarshipId((prev) => (activeIds.has(prev) ? prev : openOnly[0].id));
      } catch {
        // Backend refresh happens silently; keep current active catalog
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

  const selectedScholarship = useMemo(
    () =>
      scholarships.find((s) => s.id === selectedScholarshipId) ??
      scholarships[0] ??
      SCHOLARSHIPS[0],
    [scholarships, selectedScholarshipId]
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
    if (!requireWorkspaceAccess()) return;
    const scheme = scholarships.find((s) => s.id === scholarshipId);
    setCompareIds((prev) => {
      if (prev.includes(scholarshipId)) {
        showToast(
          scheme ? `Removed “${scheme.title}” from Compare` : 'Removed from Compare'
        );
        return prev.filter((id) => id !== scholarshipId);
      }
      if (prev.length >= 3) {
        showToast('You can compare up to 3 scholarships side-by-side');
        return prev;
      }
      showToast(
        scheme ? `Added “${scheme.title}” to Compare (${prev.length + 1}/3)` : 'Added to Compare'
      );
      return [...prev, scholarshipId];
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
      `Deadline: ${formatDeadlineDisplay(scholarship.deadline)} | Official Portal: ${scholarship.apply_link}`,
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
      socialCategory: profile.category,
      sortBy: 'match',
    });
    setCurrentScreen('browse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const savedEntryForDetail = savedApplications.find(
    (a) => a.scholarshipId === selectedScholarship.id
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f9fb] text-[#0f172a]">
      <Navbar
        currentScreen={currentScreen}
        savedCount={savedApplications.length}
        compareCount={compareIds.length}
        user={authUser}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthModalOpen(true)}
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
              compareIds={compareIds}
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
            compareIds={compareIds}
            onUpdateFilters={setFilters}
            onResetFilters={() => setFilters(DEFAULT_FILTERS)}
            onViewDetails={handleViewDetails}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onOpenCompare={() => handleNavigate('compare')}
          />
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

        {currentScreen === 'compare' && (
          <CompareScreen
            scholarships={scholarships}
            compareIds={compareIds}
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

        {currentScreen === 'tracker' && (
          <TrackerScreen
            scholarships={scholarships}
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

          {currentScreen === 'eligibility' && (
          <EligibilityScreen
            scholarships={scholarships}
            profile={profile}
            savedIds={savedIds}
            compareIds={compareIds}
            onUpdateProfile={(nextProfile) => {
              if (requireWorkspaceAccess()) setProfile(nextProfile);
            }}
            onResetProfile={() => {
              if (!requireWorkspaceAccess()) return;
              setProfile(DEFAULT_PROFILE);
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

      <Footer onNavigate={handleNavigate} onSelectTile={handleSelectTile} />

      <AuthModal
        isOpen={authModalOpen}
        user={authUser}
        onClose={() => setAuthModalOpen(false)}
        onSignIn={async (user, syncLocalData) => {
          setAuthUser(user);
          if (user.uid) {
            hydratedUidRef.current = user.uid;
            const nextProfile = syncLocalData ? { ...profile, name: user.name } : profile;
            if (syncLocalData) {
              setProfile(nextProfile);
              try {
                await saveUserCloudState(user.uid, {
                  profile: nextProfile,
                  savedApplications,
                  compareIds,
                  feePlan,
                });
              } catch {
                // Silent fallback to local state
              }
            } else {
              try {
                const cloudState = await fetchUserCloudState(user.uid);
                if (cloudState) {
                  skipNextCloudSaveRef.current = true;
                  setProfile(cloudState.profile);
                  setSavedApplications(cloudState.savedApplications);
                  setCompareIds(cloudState.compareIds);
                  setFeePlan(cloudState.feePlan);
                }
              } catch {
                // Silent fallback to local state
              }
            }
          } else if (syncLocalData) {
            setProfile((prev) => ({ ...prev, name: user.name }));
          }
          showToast(`Signed in as ${user.name}`);
          const pendingRoute = pendingRouteRef.current;
          pendingRouteRef.current = null;
          if (pendingRoute) {
            setCurrentScreen(pendingRoute.screen);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onSignOut={() => {
          hydratedUidRef.current = null;
          setCurrentScreen('discover');
          setProfile(loadWorkspaceValue(STORAGE_KEYS.profile, DEFAULT_PROFILE));
          setSavedApplications(loadWorkspaceValue(STORAGE_KEYS.saved, INITIAL_SAVED));
          setCompareIds(loadWorkspaceValue(STORAGE_KEYS.compare, INITIAL_COMPARE_IDS));
          setFeePlan(loadWorkspaceValue(STORAGE_KEYS.feePlan, INITIAL_FEE_PLAN));
          setAuthUser(null);
          showToast('Signed out of ScholarAI');
        }}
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
