import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { AppRoute } from '../types/tiknp';
import { useTikNp } from '../context/TikNpContext';
import { BackendHealthBadge, TikNpPlayLogo, TikNpWordmark } from '../components/CommonComponents';

type AuthFormMode = 'signIn' | 'signUp' | 'forgot' | 'reset' | 'verify';

export const SplashGateScreen: React.FC<{ onDone: (route: AppRoute) => void }> = ({ onDone }) => {
  const { preferences } = useTikNp();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (preferences.isLoggedIn && !preferences.isGuest) {
        onDone({ name: 'Home' });
      } else {
        onDone({ name: 'Auth' });
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [onDone, preferences.isGuest, preferences.isLoggedIn]);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#090612] px-6 text-center relative overflow-hidden">
      <img
        src="/assets/images/img_live_portal.jpg"
        alt="Himalayan Backdrop"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-30"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#1a0d30]/75 via-[#090612]/80 to-[#090612]" />
      <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-[#F23868]/25 blur-3xl" />

      <div className="relative z-10 flex flex-col items-center">
        <div className="mb-5 drop-shadow-[0_0_28px_rgba(242,56,104,0.65)] animate-pulse">
          <TikNpPlayLogo size={88} />
        </div>
        <TikNpWordmark size="lg" />
        <p className="mt-2 text-xs font-semibold tracking-widest uppercase text-white/80">
          Discover • Create • Connect
        </p>
        <p className="mt-1 text-xs text-[#25F4EE] font-medium">
          Nepal&apos;s Own Short Video Platform
        </p>
        <div className="mt-8 w-44 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#F23868] via-[#9B5DE5] to-[#25F4EE] animate-pulse" />
        </div>
      </div>
    </div>
  );
};

export const AuthScreen: React.FC<{
  onAuthenticated: () => void;
  onOpenBackendCenter: () => void;
}> = ({ onAuthenticated, onOpenBackendCenter }) => {
  const {
    authUiState,
    clearAuthNotice,
    authenticateUser,
    requestPasswordReset,
    confirmPasswordReset,
    verifyEmailCode,
    signInSocialDemo,
  } = useTikNp();

  const [mode, setMode] = useState<AuthFormMode>('signIn');
  const [email, setEmail] = useState('aarav@tiknp.np');
  const [password, setPassword] = useState('tiknp123');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showLegalModal, setShowLegalModal] = useState(false);

  const switchMode = (next: AuthFormMode) => {
    clearAuthNotice();
    setMode(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'signIn' || mode === 'signUp') {
      const ok = await authenticateUser({
        isSignUp: mode === 'signUp',
        email,
        password,
        displayName,
        username,
      });
      if (ok) onAuthenticated();
    } else if (mode === 'forgot') {
      const ok = await requestPasswordReset(email);
      if (ok) setMode('reset');
    } else if (mode === 'reset') {
      const ok = await confirmPasswordReset(email, resetCode, password);
      if (ok) setMode('signIn');
    } else if (mode === 'verify') {
      const ok = await verifyEmailCode(email, verifyCode);
      if (ok) onAuthenticated();
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#090612] flex flex-col justify-center py-8 px-4 sm:px-6 relative overflow-hidden">
      {/* Himalayan scenic backdrop & atmospheric violet-pink glow */}
      <img
        src="/assets/images/img_live_portal.jpg"
        alt="Himalayan peaks"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 w-full object-cover opacity-35"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1b0c34]/60 via-[#090612]/90 to-[#090612]" />
      <div className="pointer-events-none absolute -top-28 -left-28 w-80 h-80 rounded-full bg-[#F23868]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-28 w-80 h-80 rounded-full bg-[#9B5DE5]/20 blur-3xl" />

      <div className="w-full max-w-md mx-auto relative z-10 space-y-5">
        <div className="flex items-center justify-end">
          <BackendHealthBadge onClick={onOpenBackendCenter} />
        </div>

        <div className="flex flex-col items-center text-center space-y-2 pb-1">
          <TikNpPlayLogo size={64} />
          <h1 className="font-display text-2xl font-extrabold text-white tracking-tight">
            Welcome to TikNP
          </h1>
          <p className="text-xs text-[#A89EC4] tracking-wide">
            Discover • Create • Connect — Nepal&apos;s Own Short Video Platform
          </p>
        </div>

        <div className="rounded-3xl bg-[#140F24]/95 backdrop-blur-xl border border-[#2D2248] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)] space-y-5">
          {mode === 'signIn' || mode === 'signUp' ? (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
              <button
                type="button"
                onClick={() => switchMode('signIn')}
                className={`py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  mode === 'signIn'
                    ? 'bg-[var(--accent)] text-white shadow'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signUp')}
                className={`py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  mode === 'signUp'
                    ? 'bg-[var(--accent)] text-white shadow'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Create Account
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => switchMode('signIn')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft size={14} /> Back to Sign In
            </button>
          )}

          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {mode === 'signIn' && 'Sign in to continue'}
              {mode === 'signUp' && 'Create your Nepal creator account'}
              {mode === 'forgot' && 'Reset your password'}
              {mode === 'reset' && 'Enter reset code'}
              {mode === 'verify' && 'Verify your email'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {mode === 'signIn' && 'Sign in to sync your videos, Khalti/eSewa coins & LIVE room.'}
              {mode === 'signUp' && 'Create your handle to publish clips, go LIVE & receive gifts.'}
              {mode === 'forgot' && 'Enter your email address to receive a recovery code.'}
              {mode === 'reset' && 'Enter the verification code and choose a new password.'}
              {mode === 'verify' && 'Enter the 6-digit verification code sent to your inbox.'}
            </p>
          </div>

          {authUiState.errorMessage && (
            <div className="p-3 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-xs text-[#EF4444] font-medium">
              {authUiState.errorMessage}
            </div>
          )}

          {authUiState.infoMessage && (
            <div className="p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-xs text-[#22C55E] font-medium">
              {authUiState.infoMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signUp' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Sita Gurung"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Username (optional)
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="sita_pokhara"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@tiknp.np"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            {mode === 'reset' && (
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                  Reset Code
                </label>
                <input
                  type="text"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm font-mono-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            )}

            {mode === 'verify' && (
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                  Verification Code
                </label>
                <input
                  type="text"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm font-mono-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            )}

            {(mode === 'signIn' || mode === 'signUp' || mode === 'reset') && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    {mode === 'reset' ? 'New Password' : 'Password'}
                  </label>
                  {mode === 'signIn' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={authUiState.isSubmitting}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] text-white font-display font-bold text-sm shadow-lg hover:opacity-95 disabled:opacity-50 transition-opacity cursor-pointer"
            >
              {authUiState.isSubmitting
                ? 'Please wait...'
                : mode === 'signIn'
                  ? 'Sign In'
                  : mode === 'signUp'
                    ? 'Create Account'
                    : mode === 'forgot'
                      ? 'Send Reset Code'
                      : mode === 'reset'
                        ? 'Update Password'
                        : 'Verify Email'}
            </button>
          </form>

          {(mode === 'signIn' || mode === 'signUp') && (
            <>
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-[var(--border-color)]" />
                <span className="text-[11px] font-medium text-[var(--text-secondary)] uppercase">
                  Or continue with
                </span>
                <div className="h-px flex-1 bg-[var(--border-color)]" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await signInSocialDemo('Google');
                    if (ok) onAuthenticated();
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  <Sparkles size={14} className="text-[#FFD166]" />
                  <span>Google</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await signInSocialDemo('Facebook');
                    if (ok) onAuthenticated();
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[#38BDF8] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  <UserCheck size={14} className="text-[#38BDF8]" />
                  <span>Facebook</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => switchMode('verify')}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
                >
                  Have a verification code?
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await authenticateUser({
                      isSignUp: false,
                      email: '',
                      password: '',
                      asGuest: true,
                    });
                    onAuthenticated();
                  }}
                  className="text-xs font-bold text-[#25F4EE] hover:underline cursor-pointer"
                >
                  Continue as Guest →
                </button>
              </div>
            </>
          )}
        </div>

        <div className="text-center text-[11px] text-[var(--text-secondary)]">
          By continuing, you agree to TikNP&apos;s{' '}
          <button
            type="button"
            onClick={() => setShowLegalModal(true)}
            className="text-[var(--text-primary)] underline font-semibold cursor-pointer"
          >
            Terms & Privacy Policy
          </button>
          .
        </div>
      </div>

      {showLegalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowLegalModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={20} className="text-[#22C55E]" />
              <h3 className="font-display font-bold text-base text-[var(--text-primary)]">
                Terms & Privacy Overview
              </h3>
            </div>
            <div className="space-y-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
              <p className="flex items-start gap-2">
                <CheckCircle2 size={14} className="text-[#25F4EE] shrink-0 mt-0.5" />
                <span>
                  Your profile, saved drafts, wallet history, and inbox messages persist locally in your browser when no remote TikNP API host is connected.
                </span>
              </p>
              <p className="flex items-start gap-2">
                <CheckCircle2 size={14} className="text-[#25F4EE] shrink-0 mt-0.5" />
                <span>
                  Coin recharges via Khalti & eSewa display a transparent 10% service fee notice, and creator payouts follow Nepal platform policy review.
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLegalModal(false)}
              className="w-full py-2.5 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
