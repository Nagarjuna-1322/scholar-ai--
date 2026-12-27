import { FormEvent, useState } from 'react';
import { LogOut, ShieldCheck, User, X } from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';

export interface AuthUser {
  uid?: string;
  emailVerified?: boolean;
  name: string;
  email: string;
  photoURL?: string | null;
  signedInAt: string;
}

function getAuthErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not enabled yet. Please use Continue with Google, or enable Email/Password in Firebase Console (Authentication → Sign-in method).';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Console (Authentication > Settings > Authorized domains).';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

interface AuthModalProps {
  isOpen: boolean;
  user: AuthUser | null;
  onClose: (signedIn?: boolean) => void;
  syncStatus: 'local-only' | 'pending' | 'synced';
  onSignIn: (user: AuthUser) => void;
  onSignOut: () => void;
}

export function AuthModal({
  isOpen,
  user,
  onClose,
  onSignIn,
  onSignOut,
  syncStatus,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isFirebaseConfigured || !auth) {
      setErrorMessage(
        'Firebase Authentication is not configured. Check firebase-applet-config.json and try again.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, email.trim());
        setResetSent(true);
        return;
      }

      if (mode === 'register') {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const displayName =
          name.trim() ||
          email.split('@')[0]?.replace(/[._-]/g, ' ') ||
          'Student Applicant';
        const formattedName = displayName.replace(/\b\w/g, (c) => c.toUpperCase());
        await updateProfile(credential.user, { displayName: formattedName });

        onSignIn(
          {
            uid: credential.user.uid,
            name: formattedName,
            email: credential.user.email ?? email.trim(),
            photoURL: credential.user.photoURL,
            signedInAt: new Date().toISOString(),
          }
        );
      } else {
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        const fallbackName =
          credential.user.displayName ||
          email.split('@')[0]?.replace(/[._-]/g, ' ') ||
          'Student Applicant';
        onSignIn(
          {
            uid: credential.user.uid,
            name: fallbackName.replace(/\b\w/g, (c) => c.toUpperCase()),
            email: credential.user.email ?? email.trim(),
            photoURL: credential.user.photoURL,
            signedInAt: new Date().toISOString(),
          }
        );
      }

      setPassword('');
      onClose(true);
    } catch (err) {
      setErrorMessage(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    if (!isFirebaseConfigured || !auth) {
      setErrorMessage(
        'Firebase Authentication is not configured. Check firebase-applet-config.json and try again.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const fbUser = result.user;
      onSignIn(
        {
          uid: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student Applicant',
          email: fbUser.email ?? '',
          photoURL: fbUser.photoURL,
          signedInAt: new Date().toISOString(),
        }
      );
      onClose(true);
    } catch (err) {
      setErrorMessage(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOutClick = async () => {
    setErrorMessage(null);
    try {
      if (auth) await signOut(auth);
      onSignOut();
      setVerificationSent(false);
      onClose();
    } catch (err) {
      setErrorMessage(getAuthErrorMessage(err));
    }
  };
  const handleVerifyEmail = async () => {
    setErrorMessage(null);
    if (!auth?.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      setVerificationSent(true);
    } catch (err) {
      setErrorMessage(getAuthErrorMessage(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#0f172a]/45 backdrop-blur-[1px]"
        onClick={() => onClose()}
      />

      <div className="relative w-full max-w-md bg-white border border-[#e2e8f0] rounded-2xl p-6 sm:p-7 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow-label text-[#2563eb]">ScholarAI Account</p>
            <h2
              id="auth-modal-title"
              className="font-editorial text-2xl font-semibold text-[#0f172a] mt-1"
            >
              {user
                ? 'Student Account'
                : mode === 'login'
                  ? 'Sign in to ScholarAI'
                  : mode === 'register'
                    ? 'Create student account'
                    : 'Reset password'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onClose()}
            aria-label="Close sign in dialog"
            className="p-1.5 text-[#64748b] hover:text-[#0f172a] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {user ? (
          <div className="space-y-5">
            <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4 flex items-center gap-3.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-[#e2e8f0] shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-[#e0e7ff] text-[#2563eb] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0f172a] truncate">{user.name}</p>
                <p className="text-xs text-[#64748b] truncate">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#065f46] bg-[#ecfdf5] border border-[#a7f3d0] rounded-lg px-3.5 py-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{syncStatus === 'synced' ? 'Your workspace changes are synced.' :
                syncStatus === 'pending' ? 'Saving workspace changes…' : 'Your workspace is currently saved only on this device.'}</span>
            </div>

            {!user.emailVerified && (
              <div className="text-xs bg-amber-50 border border-amber-200 p-3 rounded-lg space-y-2">
                <p>Verify your email to enable cloud saving. After verification, sign out and sign back in.</p>
                <button type="button" onClick={handleVerifyEmail} disabled={verificationSent} className="underline text-blue-700">
                  {verificationSent ? 'Verification email sent' : 'Send verification email'}
                </button>
              </div>
            )}
            {errorMessage && <p role="alert" className="text-xs text-red-700">{errorMessage}</p>}
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => onClose()}
                className="px-4 py-2 text-sm font-medium text-[#0f172a] bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSignOutClick}
                data-testid="auth-signout-button"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mode Switcher */}
            <div className="inline-flex w-full p-1 bg-[#f8fafc] border border-[#e2e8f0] rounded-lg">
              {(
                [
                  { id: 'login', label: 'Sign In' },
                  { id: 'register', label: 'Create Account' },
                  { id: 'reset', label: 'Reset' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setResetSent(false);
                  }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === tab.id
                      ? 'bg-[#2563eb] text-white'
                      : 'text-[#434655] hover:text-[#0f172a]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="text-xs text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-lg px-3.5 py-2.5"
              >
                {errorMessage}
              </div>
            )}

            {mode !== 'reset' && !resetSent && (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleSignIn}
                  className="w-full py-2.5 px-4 text-sm font-medium text-[#0f172a] bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  Continue with Google
                </button>
                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-[#e2e8f0]" />
                  <span className="shrink mx-3 text-[11px] uppercase tracking-[0.06em] text-[#94a3b8]">
                    or with email
                  </span>
                  <div className="flex-grow border-t border-[#e2e8f0]" />
                </div>
              </div>
            )}

            {resetSent ? (
              <div className="space-y-4">
                <p className="text-sm text-[#065f46] bg-[#ecfdf5] border border-[#a7f3d0] rounded-xl p-4">
                  Password reset instructions have been prepared for{' '}
                  <span className="font-semibold">{email}</span>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setResetSent(false);
                    setMode('login');
                  }}
                  className="w-full py-2.5 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg cursor-pointer"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Ananya Sharma"
                      className="w-full text-sm text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-[#2563eb]"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@university.edu.in"
                    className="w-full text-sm text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-[#2563eb]"
                  />
                </div>

                {mode !== 'reset' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#64748b]"
                    >
                      Password
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full text-sm text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-[#2563eb]"
                    />
                  </div>
                )}

                {mode !== 'reset' && <p className="text-xs text-[#64748b]">Your own saved workspace will load after sign-in. Guest data is never uploaded automatically.</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  data-testid="auth-submit-button"
                  className="w-full py-2.5 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Please wait...'
                    : mode === 'login'
                      ? 'Sign In'
                      : mode === 'register'
                        ? 'Create Account'
                        : 'Send Reset Link'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
