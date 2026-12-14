import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { UiDictionary } from '../utils/i18n';
import {
  reloadCurrentUser,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase';

interface AuthModalProps {
  isOpen: boolean;
  dict: UiDictionary;
  unverifiedUser: User | null;
  onClose: () => void;
  onAuthenticated: (user: User) => void;
}

function mapAuthError(err: unknown, dict: UiDictionary): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code ?? '')
      : '';
  const msg = err instanceof Error ? err.message : String(err);

  if (code.includes('operation-not-allowed') || msg.includes('operation-not-allowed')) {
    return dict.authErrorEmailDisabled;
  }
  if (
    code.includes('invalid-credential') ||
    code.includes('wrong-password') ||
    code.includes('user-not-found') ||
    code.includes('invalid-email')
  ) {
    return dict.authErrorInvalidCreds;
  }
  if (code.includes('email-already-in-use')) {
    return dict.authErrorEmailInUse;
  }
  if (code.includes('weak-password')) {
    return dict.authErrorWeakPassword;
  }
  if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
    return dict.authErrorPopupClosed;
  }
  return msg;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  dict,
  unverifiedUser,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setNotice('');
    setLoading(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const user = await signInWithGoogle();
      onAuthenticated(user);
    } catch (err) {
      setError(mapAuthError(err, dict));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError(dict.authErrorInvalidCreds);
      return;
    }
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        const user = await signUpWithEmail(email, password, displayName);
        onAuthenticated(user);
      } else {
        const user = await signInWithEmail(email, password);
        onAuthenticated(user);
      }
    } catch (err) {
      setError(mapAuthError(err, dict));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError(dict.authErrorInvalidCreds);
      return;
    }
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await sendPasswordReset(email);
      setNotice(dict.authResetSent);
    } catch (err) {
      setError(mapAuthError(err, dict));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedUser) return;
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await resendVerificationEmail(unverifiedUser);
      setNotice(dict.authVerifyResentSuccess);
    } catch (err) {
      setError(mapAuthError(err, dict));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerification = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const refreshed = await reloadCurrentUser();
      if (refreshed?.emailVerified) {
        onAuthenticated(refreshed);
      } else {
        setError(dict.authVerifyDesc);
      }
    } catch (err) {
      setError(mapAuthError(err, dict));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div
        className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 bg-slate-50/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 id="auth-modal-title" className="text-base font-bold text-slate-900">
                {mode === 'signup' ? dict.authModalTitleSignUp : dict.authModalTitleSignIn}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label={dict.uploadCancel}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
            {dict.authModalSubtitle}
          </p>

          {error && (
            <div
              role="alert"
              className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 leading-relaxed"
            >
              {error}
            </div>
          )}

          {notice && (
            <div className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 leading-relaxed flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {unverifiedUser && !unverifiedUser.emailVerified ? (
            <div className="space-y-4 bg-amber-50/70 border border-amber-200 rounded-2xl p-4">
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-amber-900">{dict.authVerifyTitle}</h3>
                <p className="text-xs text-amber-800 leading-relaxed">{dict.authVerifyDesc}</p>
                {unverifiedUser.email && (
                  <p className="text-xs font-mono font-semibold text-amber-950 ltr-academic" dir="ltr">
                    {unverifiedUser.email}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCheckVerification()}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer disabled:opacity-60"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  <span>{dict.authVerifyRefresh}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleResendVerification()}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 cursor-pointer disabled:opacity-60"
                >
                  <span>{dict.authVerifyResend}</span>
                </button>
              </div>

              <div className="pt-2 border-t border-amber-200/80">
                <button
                  type="button"
                  onClick={() => void handleGoogleLogin()}
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold shadow-2xs transition-colors cursor-pointer"
                >
                  <span>{dict.authGoogleBtn}</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Google Sign-In */}
              <button
                type="button"
                onClick={() => void handleGoogleLogin()}
                disabled={loading}
                data-testid="auth-google-btn"
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm font-bold shadow-xs transition-all cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{dict.authGoogleBtn}</span>
              </button>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-[11px] font-semibold text-slate-400 whitespace-nowrap">
                  {dict.authDividerOr}
                </span>
                <div className="border-t border-slate-200 w-full" />
              </div>

              {/* Tabs: Sign In / Create Account */}
              <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError('');
                    setNotice('');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {dict.authTabSignIn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                    setNotice('');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {dict.authTabSignUp}
                </button>
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      {dict.authNameLabel}
                    </label>
                    <div className="relative">
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={dict.authNamePlaceholder}
                        className="w-full ps-9 pe-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                      />
                      <UserIcon className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    {dict.authEmailLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="auth-email"
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={dict.authEmailPlaceholder}
                      className="w-full ps-9 pe-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 ltr-academic"
                    />
                    <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="auth-password" className="text-xs font-bold text-slate-700">
                      {dict.authPasswordLabel}
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => void handleForgotPassword()}
                        disabled={loading}
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                      >
                        {dict.authForgotPassword}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={dict.authPasswordPlaceholder}
                      className="w-full ps-9 pe-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 ltr-academic"
                    />
                    <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-sm disabled:opacity-60 transition-all cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {mode === 'signup' ? dict.authSubmitSignUp : dict.authSubmitSignIn}
                  </span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
