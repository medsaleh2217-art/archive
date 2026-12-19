import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import type { UiDictionary } from '../utils/i18n';

interface PWAInstallButtonProps {
  dict: UiDictionary;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ dict }) => {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void promptInstall();
          } else {
            setShowIOSGuide(true);
          }
        }}
        data-testid="pwa-install-btn"
        aria-label={dict.pwaInstallBtn}
        className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-auto px-2.5 sm:px-3.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/90 transition-all cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden md:inline">{dict.pwaInstallBtn}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={dict.pwaIosTitle}
        >
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 space-y-4 relative">
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              aria-label={dict.uploadCancel}
              className="absolute top-4 end-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <img
                src="/icon.svg"
                alt="DA2I Archive"
                className="w-12 h-12 rounded-2xl shadow-sm shrink-0"
              />
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{dict.pwaIosTitle}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{dict.pwaIosSubtitle}</p>
              </div>
            </div>

            <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700 bg-slate-50 rounded-2xl p-4 border border-slate-200/80">
              <li className="flex items-start gap-2.5">
                <Share className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>{dict.pwaIosStep1}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Smartphone className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <span>{dict.pwaIosStep2}</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              {dict.pwaIosGotIt}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ dict: UiDictionary }> = ({ dict }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      data-testid="pwa-offline-banner"
      className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
      <span>{dict.pwaOfflineBanner}</span>
    </div>
  );
};
