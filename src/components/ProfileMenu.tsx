import React, { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Globe,
  GraduationCap,
  LogIn,
  LogOut,
  User as UserIcon,
} from 'lucide-react';
import type { AuthUserSummary, UiLang } from '../types';
import type { UiDictionary } from '../utils/i18n';

export const UNIV_NKC_RESULTS_URL = 'https://resultats.univ-nkc.mr/FST/';

interface ProfileMenuProps {
  authUser: AuthUserSummary | null;
  uiLang: UiLang;
  dict: UiDictionary;
  onChangeLang: (lang: UiLang) => void;
  onOpenSignIn: () => void;
  onSignOut: () => void;
}

export const ProfileMenu: React.FC<ProfileMenuProps> = ({
  authUser,
  uiLang,
  dict,
  onChangeLang,
  onOpenSignIn,
  onSignOut,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const initial = authUser?.displayName?.trim().charAt(0).toUpperCase() || '';

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={dict.profileMenuAria}
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid="header-profile-btn"
        className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border transition-all cursor-pointer shrink-0 ${
          authUser
            ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700 shadow-xs'
            : open
            ? 'bg-blue-50 text-blue-700 border-blue-300'
            : 'bg-slate-100/90 hover:bg-slate-200/80 text-slate-700 border-slate-200/90'
        }`}
      >
        {authUser && initial ? (
          <span className="text-xs sm:text-sm font-bold leading-none select-none">{initial}</span>
        ) : (
          <UserIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
        )}
      </button>

      {open && (
        <div
          role="menu"
          data-testid="profile-dropdown-menu"
          className="absolute end-0 top-full mt-2 w-72 bg-white/98 backdrop-blur-xl rounded-2xl border border-slate-200/90 shadow-xl py-2 z-50"
        >
          {/* User Name Section (when signed in) */}
          {authUser && (
            <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                {initial || <UserIcon className="w-4 h-4" />}
              </div>
              <div className="min-w-0 flex-1">
                <p
                  data-testid="profile-user-name"
                  className="text-sm font-bold text-slate-900 truncate"
                >
                  {authUser.displayName}
                </p>
                {authUser.email && (
                  <p className="text-[11px] font-mono text-slate-500 truncate ltr-academic" dir="ltr">
                    {authUser.email}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 1. College Results & Exam Rooms Link */}
          <div className="px-2 py-1.5">
            <a
              href={UNIV_NKC_RESULTS_URL}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              data-testid="profile-results-link"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-blue-50/90 text-slate-800 hover:text-blue-700 transition-colors"
            >
              <div className="w-8 h-8 rounded-xl bg-blue-100/80 text-blue-600 flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1 text-start">
                <div className="text-xs sm:text-[13px] font-bold leading-snug">
                  {dict.profileResultsTitle}
                </div>
                <div className="text-[11px] text-slate-500 leading-snug">
                  {dict.profileResultsSubtitle}
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </a>
          </div>

          {/* 2. Language Switcher */}
          <div className="px-4 py-2.5 border-t border-slate-100 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span>{dict.profileLanguageLabel}</span>
            </div>
            <div
              className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-200/70 gap-1"
              role="group"
              aria-label={dict.profileLanguageLabel}
            >
              <button
                type="button"
                onClick={() => onChangeLang('ar')}
                data-testid="profile-lang-ar"
                className={`py-1.5 rounded-lg text-xs transition-all cursor-pointer whitespace-nowrap ${
                  uiLang === 'ar'
                    ? 'bg-white text-slate-900 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 font-semibold'
                }`}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('fr')}
                data-testid="profile-lang-fr"
                className={`ltr-academic py-1.5 rounded-lg text-xs transition-all cursor-pointer whitespace-nowrap ${
                  uiLang === 'fr'
                    ? 'bg-white text-slate-900 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 font-semibold'
                }`}
              >
                Français
              </button>
            </div>
          </div>

          {/* 3. Sign Out / Sign In */}
          <div className="px-2 pt-1.5 border-t border-slate-100">
            {authUser ? (
              <button
                type="button"
                role="menuitem"
                data-testid="profile-signout-btn"
                onClick={() => {
                  setOpen(false);
                  onSignOut();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-start"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{dict.authSignOutBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                data-testid="profile-signin-btn"
                onClick={() => {
                  setOpen(false);
                  onOpenSignIn();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer text-start"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>{dict.authSignInBtn}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
