import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BellRing, ShieldCheck, Timer, X } from 'lucide-react';
import type { UiLang } from '../types';

export interface HeadsUpBannerPayload {
  id: string;
  kind: 'task' | 'focus' | 'access_request' | 'test';
  sourceLabel: string;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface WhatsAppToastBannerProps {
  banner: HeadsUpBannerPayload | null;
  uiLang: UiLang;
  onDismiss: () => void;
  autoDismissMs?: number;
}

export const WhatsAppToastBanner: React.FC<WhatsAppToastBannerProps> = ({
  banner,
  uiLang,
  onDismiss,
  autoDismissMs = 8500,
}) => {
  const isAr = uiLang === 'ar';
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!banner || paused) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, autoDismissMs);
    return () => window.clearTimeout(timer);
  }, [banner, paused, autoDismissMs, onDismiss]);

  const accent =
    banner?.kind === 'focus'
      ? {
          stripe: 'from-rose-500 to-amber-500',
          iconBg: 'bg-rose-50 text-rose-600 border-rose-200',
          btnCls: 'bg-rose-600 hover:bg-rose-700 text-white',
          progressCls: 'bg-rose-500',
          Icon: Timer,
        }
      : banner?.kind === 'access_request'
      ? {
          stripe: 'from-emerald-500 to-teal-500',
          iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
          btnCls: 'bg-emerald-600 hover:bg-emerald-700 text-white',
          progressCls: 'bg-emerald-500',
          Icon: ShieldCheck,
        }
      : {
          stripe: 'from-emerald-500 via-teal-500 to-blue-600',
          iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
          btnCls: 'bg-emerald-600 hover:bg-emerald-700 text-white',
          progressCls: 'bg-emerald-500',
          Icon: BellRing,
        };

  return (
    <div
      className="fixed top-3 inset-x-3 sm:inset-x-auto sm:end-4 sm:w-[410px] z-[90] pointer-events-none"
      aria-live="assertive"
      aria-atomic="true"
    >
      <AnimatePresence mode="wait">
        {banner && (
          <motion.div
            key={banner.id}
            role="status"
            data-testid="whatsapp-popup-banner"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            initial={{ opacity: 0, y: -42, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -28, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="pointer-events-auto relative overflow-hidden rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-[0_20px_50px_-10px_rgba(15,23,42,0.22)]"
          >
            {/* Subtle WhatsApp-inspired top accent line */}
            <div
              className={`h-1 w-full bg-gradient-to-r ${accent.stripe}`}
              aria-hidden="true"
            />

            <div className="p-3.5 sm:p-4 flex items-start gap-3">
              {/* App / Notification Icon */}
              <div
                className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 shadow-2xs ${accent.iconBg}`}
              >
                <accent.Icon className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[11px] font-extrabold text-emerald-700 truncate">
                      {banner.sourceLabel}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400 shrink-0">
                      · {isAr ? 'الآن' : 'maintenant'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onDismiss}
                    aria-label={isAr ? 'إغلاق الإشعار' : 'Fermer'}
                    className="p-1 -m-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm font-extrabold text-slate-900 leading-snug line-clamp-1">
                  {banner.title}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {banner.body}
                </p>

                {banner.actionLabel && banner.onAction && (
                  <div className="pt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        banner.onAction?.();
                        onDismiss();
                      }}
                      className={`btn-premium px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-xs cursor-pointer whitespace-nowrap ${accent.btnCls}`}
                    >
                      {banner.actionLabel}
                    </button>
                    <button
                      type="button"
                      onClick={onDismiss}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isAr ? 'تجاهل' : 'Ignorer'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Subtle auto-dismiss countdown line */}
            {!paused && (
              <motion.div
                key={`bar-${banner.id}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: autoDismissMs / 1000, ease: 'linear' }}
                style={{ transformOrigin: isAr ? 'right' : 'left' }}
                className={`h-0.5 w-full ${accent.progressCls} opacity-45`}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
