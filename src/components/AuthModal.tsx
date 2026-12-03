import { FormEvent, useState } from 'react';
import { Check, LogOut, ShieldCheck, User, X } from 'lucide-react';

export interface AuthUser {
  name: string;
  email: string;
  signedInAt: string;
}

interface AuthModalProps {
  isOpen: boolean;
  user: AuthUser | null;
  onClose: () => void;
  onSignIn: (user: AuthUser, syncLocalData: boolean) => void;
  onSignOut: () => void;
}

export function AuthModal({
  isOpen,
  user,
  onClose,
  onSignIn,
  onSignOut,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [syncLocal, setSyncLocal] = useState(true);
  const [resetSent, setResetSent] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'reset') {
      setResetSent(true);
      return;
    }

    const derivedName =
      mode === 'register' && name.trim()
        ? name.trim()
        : email.split('@')[0]?.replace(/[._-]/g, ' ') || 'Student Applicant';

    onSignIn(
      {
        name: derivedName.replace(/\b\w/g, (c) => c.toUpperCase()),
        email: email.trim(),
        signedInAt: new Date().toISOString(),
      },
      syncLocal
    );
    setPassword('');
    onClose();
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
        onClick={onClose}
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
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-1.5 text-[#64748b] hover:text-[#0f172a] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {user ? (
          <div className="space-y-5">
            <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-full bg-[#e0e7ff] text-[#2563eb] flex items-center justify-center shrink-0">
                <User className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0f172a] truncate">{user.name}</p>
                <p className="text-xs text-[#64748b] truncate">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#065f46] bg-[#ecfdf5] border border-[#a7f3d0] rounded-lg px-3.5 py-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Your saved schemes, eligibility profile, and fee plan are synced.</span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#0f172a] bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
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

                {mode !== 'reset' && (
                  <label className="flex items-start gap-2.5 text-xs text-[#434655] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={syncLocal}
                      onChange={(e) => setSyncLocal(e.target.checked)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 ${
                        syncLocal
                          ? 'border-[#2563eb] bg-[#2563eb] text-white'
                          : 'border-[#cbd5e1] bg-white'
                      }`}
                    >
                      {syncLocal && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span>
                      Keep my existing local student profile and saved scholarships synced
                    </span>
                  </label>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 text-sm font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg transition-colors cursor-pointer"
                >
                  {mode === 'login'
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
