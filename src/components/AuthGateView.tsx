import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AccessRequestRecord, UiLang } from '../types';
import type { UiDictionary } from '../utils/i18n';
import {
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase';
import { ADMIN_EMAIL } from '../utils/studyLogic';

export type GateState =
  | 'loading'
  | 'signed_out'
  | 'unverified_admin'
  | 'request_loading'
  | 'pending'
  | 'rejected'
  | 'error';

interface AuthGateViewProps {
  gateState: GateState;
  user: User | null;
  accessRequest: AccessRequestRecord | null;
  gateError?: string | null;
  uiLang: UiLang;
  dict: UiDictionary;
  onToggleLang: () => void;
  onAuthenticated: (user: User) => void;
  onRetryCheck: () => void;
  onSignOut: () => void;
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

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  gateState,
  user,
  accessRequest,
  gateError,
  uiLang,
  dict,
  onToggleLang,
  onAuthenticated,
  onRetryCheck,
  onSignOut,
}) => {
  const isAr = uiLang === 'ar';
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleGoogleLogin = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const signedIn = await signInWithGoogle();
      onAuthenticated(signedIn);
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
      const signedIn =
        mode === 'signup'
          ? await signUpWithEmail(email, password, displayName)
          : await signInWithEmail(email, password);
      onAuthenticated(signedIn);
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

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 relative"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="ai-ambient-bg" aria-hidden="true" />
      <div className="ai-dot-grid" aria-hidden="true" />

      {/* Top minimal language toggle */}
      <button
        type="button"
        onClick={onToggleLang}
        className="fixed top-4 end-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/90 text-xs font-bold text-slate-700 hover:bg-white shadow-sm transition-colors cursor-pointer"
      >
        <Globe className="w-3.5 h-3.5 text-blue-600" />
        <span>{isAr ? 'FR' : 'AR'}</span>
      </button>

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md hero-glass rounded-3xl border border-slate-200/80 shadow-2xl overflow-hidden"
      >
        {/* Top Brand Gradient Line */}
        <div
          className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500"
          aria-hidden="true"
        />

        <div className="p-6 sm:p-8 space-y-6">
          {/* Brand Identity */}
          <div className="text-center space-y-2.5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-mono text-lg font-extrabold flex items-center justify-center shadow-lg shadow-blue-600/20 overflow-hidden">
              <img
                src="/pwa-192x192.png"
                alt="DA2I Archive"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {isAr ? 'أرشيف دفعة تخصص DA2I' : 'DA2I Archive'}
              </h1>
              <p className="text-xs font-semibold text-blue-600 mt-0.5 ltr-academic" dir="ltr">
                DA2I Archive · Private Platform
              </p>
            </div>
          </div>

          {/* STATE 1: LOADING / CHECKING REQUEST */}
          {(gateState === 'loading' || gateState === 'request_loading') && (
            <div className="py-6 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-600">
                {isAr
                  ? 'جارٍ التحقق من حالة حسابك وصلاحية الدخول...'
                  : "Vérification de votre compte et de l'autorisation d'accès..."}
              </p>
            </div>
          )}

          {/* STATE 2: SIGNED OUT -> FULL LOGIN / SIGNUP SCREEN */}
          {gateState === 'signed_out' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-blue-50/80 border border-blue-200/80 p-3.5 text-xs text-blue-900 leading-relaxed flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <p>
                  {isAr
                    ? 'هذا الموقع مغلق ومخصص للطلبة المعتمدين فقط. عند تسجيل الدخول بحساب جديد سيتم إرسال طلب انضمام للمشرف للموافقة عليه.'
                    : "Cette plateforme est privée. Tout nouveau compte envoie automatiquement une demande d'accès à l'administrateur."}
                </p>
              </div>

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

              {/* Google Sign-In */}
              <button
                type="button"
                onClick={() => void handleGoogleLogin()}
                disabled={loading}
                data-testid="gate-google-btn"
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm font-bold shadow-xs transition-all cursor-pointer disabled:opacity-60"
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
                <span className="bg-transparent px-3 text-[11px] font-semibold text-slate-400 whitespace-nowrap">
                  {dict.authDividerOr}
                </span>
                <div className="border-t border-slate-200 w-full" />
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-2 bg-slate-100/90 p-1 rounded-xl border border-slate-200/70">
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

              <form onSubmit={handleEmailSubmit} className="space-y-3">
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="gate-name"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      {dict.authNameLabel}
                    </label>
                    <div className="relative">
                      <input
                        id="gate-name"
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={dict.authNamePlaceholder}
                        className="input-premium w-full ps-9 pe-3.5 py-2.5 text-sm rounded-xl"
                      />
                      <UserIcon className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="gate-email"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    {dict.authEmailLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="gate-email"
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={dict.authEmailPlaceholder}
                      className="input-premium w-full ps-9 pe-3.5 py-2.5 text-sm rounded-xl ltr-academic"
                    />
                    <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="gate-password" className="text-xs font-bold text-slate-700">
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
                      id="gate-password"
                      type="password"
                      required
                      minLength={6}
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={dict.authPasswordPlaceholder}
                      className="input-premium w-full ps-9 pe-3.5 py-2.5 text-sm rounded-xl ltr-academic"
                    />
                    <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  data-testid="gate-email-submit-btn"
                  className="btn-premium w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {mode === 'signup' ? dict.authSubmitSignUp : dict.authSubmitSignIn}
                  </span>
                </button>
              </form>
            </div>
          )}

          {/* STATE 3: PENDING ADMIN APPROVAL */}
          {gateState === 'pending' && user && (
            <div className="space-y-5 text-center" data-testid="gate-pending-panel">
              <div className="w-16 h-16 mx-auto rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
                <Clock className="w-8 h-8 text-amber-600 animate-pulse" />
              </div>

              <div className="space-y-2">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {isAr ? 'طلب الانضمام قيد المراجعة' : "Demande d'accès en attente"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isAr
                    ? 'تم إرسال طلبك إلى المشرف بنجاح. بمجرد موافقته سيفتح الموقع لك تلقائياً دون الحاجة لتحديث الصفحة.'
                    : "Votre demande a bien été envoyée à l'administrateur. L'accès s'ouvrira automatiquement dès validation."}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 text-start flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-700 font-bold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    (accessRequest?.displayName || user.email || 'U').slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {accessRequest?.displayName || user.displayName || user.email?.split('@')[0]}
                  </p>
                  <p className="text-xs text-slate-500 truncate ltr-academic" dir="ltr">
                    {user.email}
                  </p>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                  {isAr ? 'بانتظار الموافقة' : 'En attente'}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onRetryCheck}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تحديث الحالة' : 'Actualiser'}</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{dict.authSignOutBtn}</span>
                </button>
              </div>
            </div>
          )}

          {/* STATE 4: REJECTED */}
          {gateState === 'rejected' && user && (
            <div className="space-y-5 text-center" data-testid="gate-rejected-panel">
              <div className="w-16 h-16 mx-auto rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center">
                <XCircle className="w-8 h-8 text-rose-600" />
              </div>
              <div className="space-y-2">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {isAr ? 'تم رفض طلب الانضمام' : "Demande d'accès refusée"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isAr
                    ? 'عذراً، لم يوافق المشرف على دخول هذا الحساب. يمكنك التواصل مع المشرف أو تسجيل الخروج واستخدام حساب آخر.'
                    : "Désolé, l'administrateur n'a pas autorisé l'accès à ce compte."}
                </p>
              </div>
              <p className="text-xs font-mono text-slate-500 ltr-academic" dir="ltr">
                {user.email}
              </p>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{dict.authSignOutBtn}</span>
              </button>
            </div>
          )}

          {/* STATE 5: ADMIN EMAIL NOT VERIFIED */}
          {gateState === 'unverified_admin' && (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 mx-auto rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
                <ShieldAlert className="w-8 h-8 text-amber-600" />
              </div>
              <div className="space-y-2">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {isAr ? 'يتطلب التحقق من حساب المشرف' : 'Vérification requise'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isAr
                    ? `لحماية الموقع، يرجى تسجيل الدخول بحساب (${ADMIN_EMAIL}) عبر زر Google الموثق للدخول مباشرة.`
                    : `Pour des raisons de sécurité, connectez-vous avec (${ADMIN_EMAIL}) via Google pour un accès direct.`}
                </p>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{isAr ? 'العودة لتسجيل الدخول عبر Google' : 'Retour à la connexion'}</span>
              </button>
            </div>
          )}

          {/* STATE 6: NETWORK/PERMISSION ERROR */}
          {gateState === 'error' && (
            <div className="space-y-4 text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center">
                <ShieldAlert className="w-7 h-7 text-rose-600" />
              </div>
              <p className="text-xs sm:text-sm text-rose-700 leading-relaxed">
                {gateError ||
                  (isAr
                    ? 'تعذر التحقق من صلاحية الدخول حالياً. يرجى المحاولة مجدداً.'
                    : "Impossible de vérifier l'autorisation d'accès pour le moment.")}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRetryCheck}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إعادة المحاولة' : 'Réessayer'}</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{dict.authSignOutBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
