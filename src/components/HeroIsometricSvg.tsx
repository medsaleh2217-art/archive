import React from 'react';

export const HeroIsometricSvg: React.FC = () => {
  return (
    <svg
      viewBox="0 0 640 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="w-full h-auto drop-shadow-[0_16px_28px_rgba(37,99,235,0.10)]"
    >
      <defs>
        <linearGradient id="serverBody" x1="250" y1="110" x2="410" y2="310" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="55%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id="serverGlass" x1="260" y1="120" x2="390" y2="290" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id="cardSurface" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F1F5F9" />
        </linearGradient>
        <linearGradient id="cloudGrad" x1="430" y1="45" x2="575" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient id="folderBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <filter id="isoShadow" x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#1E3A8A" floodOpacity="0.11" />
        </filter>
      </defs>

      {/* Connecting geometric traces */}
      <g stroke="#93C5FD" strokeWidth="1.3" strokeOpacity="0.7">
        <path d="M120 265 L245 335 L335 285" />
        <path d="M175 340 L275 285" />
        <path d="M385 285 L495 345 L555 310" />
        <path d="M365 298 L455 348" />
        <path d="M485 155 L485 215 L410 255" strokeDasharray="4 4" />
        <path d="M235 120 L235 170 L275 192" strokeDasharray="4 4" />
      </g>
      <g fill="#3B82F6">
        <circle cx="120" cy="265" r="3.5" />
        <circle cx="245" cy="335" r="3.5" />
        <circle cx="495" cy="345" r="3.5" />
        <circle cx="555" cy="310" r="3.5" />
      </g>

      {/* Background archive shelves */}
      <g opacity="0.55" stroke="#94A3B8" strokeWidth="1.2" fill="#F8FAFC">
        <polygon points="75,185 135,150 135,235 75,270" />
        <line x1="75" y1="212" x2="135" y2="177" />
        <line x1="75" y1="240" x2="135" y2="205" />
        <polygon points="535,165 595,200 595,280 535,245" />
        <line x1="535" y1="192" x2="595" y2="227" />
        <line x1="535" y1="220" x2="595" y2="255" />
      </g>

      {/* Floating files window (PDF / DOC / CODE) */}
      <g filter="url(#isoShadow)" transform="translate(115, 35)">
        <polygon points="0,48 135,-28 135,58 0,134" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
        <polygon points="0,48 135,-28 135,-12 0,64" fill="#EFF6FF" />
        <circle cx="12" cy="50" r="2.5" fill="#EF4444" />
        <circle cx="20" cy="45" r="2.5" fill="#F59E0B" />
        <circle cx="28" cy="40" r="2.5" fill="#10B981" />

        <g transform="translate(18, 65) skewY(-29)">
          <rect x="0" y="0" width="26" height="34" rx="4" fill="#FEF2F2" stroke="#FCA5A5" strokeWidth="1.2" />
          <rect x="3" y="21" width="20" height="9" rx="2" fill="#EF4444" />
          <text x="13" y="28" textAnchor="middle" fill="#FFFFFF" fontFamily="Inter, sans-serif" fontSize="6.5" fontWeight="700">
            PDF
          </text>
        </g>
        <g transform="translate(55, 44) skewY(-29)">
          <rect x="0" y="0" width="26" height="34" rx="4" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1.2" />
          <rect x="3" y="21" width="20" height="9" rx="2" fill="#2563EB" />
          <text x="13" y="28" textAnchor="middle" fill="#FFFFFF" fontFamily="Inter, sans-serif" fontSize="6.5" fontWeight="700">
            DOC
          </text>
        </g>
        <g transform="translate(92, 23) skewY(-29)">
          <rect x="0" y="0" width="26" height="34" rx="4" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="1.2" />
          <text x="13" y="15" textAnchor="middle" fill="#059669" fontFamily="Inter, sans-serif" fontSize="8" fontWeight="800">
            &lt;/&gt;
          </text>
          <rect x="2" y="21" width="22" height="9" rx="2" fill="#10B981" />
          <text x="13" y="28" textAnchor="middle" fill="#FFFFFF" fontFamily="Inter, sans-serif" fontSize="5.8" fontWeight="700">
            CODE
          </text>
        </g>
      </g>

      {/* Digital cloud + terminal & graduation cap */}
      <g filter="url(#isoShadow)">
        <path
          d="M445 125 C425 125 412 110 415 92 C418 75 434 65 450 68 C460 46 488 38 510 50 C530 42 556 54 562 76 C578 82 586 100 580 117 C574 133 558 142 542 140 L452 132 Z"
          fill="url(#cloudGrad)"
          stroke="#93C5FD"
          strokeWidth="1.5"
        />
        <g transform="translate(445, 76) skewY(24)">
          <rect x="0" y="0" width="38" height="28" rx="4" fill="#1E293B" />
          <text x="7" y="15" fill="#38BDF8" fontFamily="monospace" fontSize="10" fontWeight="bold">
            &gt;_
          </text>
        </g>
        <g transform="translate(496, 98) skewY(24)">
          <rect x="0" y="0" width="36" height="26" rx="4" fill="url(#folderBlue)" />
          <path d="M0 4 Q0 0 4 0 L14 0 L18 4 L32 4 Q36 4 36 8 L36 10 L0 10 Z" fill="#93C5FD" />
        </g>
        <g transform="translate(568, 42)">
          <polygon points="18,0 36,9 18,18 0,9" fill="#2563EB" />
          <path d="M7 13 L7 20 C7 23 29 23 29 20 L29 13" fill="#1D4ED8" />
          <line x1="34" y1="10" x2="34" y2="22" stroke="#60A5FA" strokeWidth="1.5" />
        </g>
      </g>

      {/* Central DA2I Core Tower */}
      <g filter="url(#isoShadow)">
        <polygon points="330,325 235,272 330,220 425,272" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1.5" />
        <polygon points="330,335 235,282 235,272 330,325" fill="#CBD5E1" />
        <polygon points="330,335 425,282 425,272 330,325" fill="#94A3B8" />

        <polygon points="252,135 330,178 330,305 252,262" fill="url(#serverGlass)" stroke="#60A5FA" strokeWidth="1.5" />
        <polygon points="408,135 330,178 330,305 408,262" fill="url(#serverBody)" stroke="#3B82F6" strokeWidth="1.5" />

        <g fill="#93C5FD" fillOpacity="0.72" fontFamily="monospace" fontSize="8.5" fontWeight="bold">
          <text x="340" y="192" transform="skewY(-28) translate(0, 175)">110110100101</text>
          <text x="340" y="206" transform="skewY(-28) translate(0, 175)">011011101100</text>
          <text x="340" y="220" transform="skewY(-28) translate(0, 175)">101001110011</text>
          <text x="340" y="234" transform="skewY(-28) translate(0, 175)">011101011010</text>
          <text x="340" y="248" transform="skewY(-28) translate(0, 175)">110010110101</text>
        </g>

        <polygon points="330,92 414,138 330,184 246,138" fill="#F8FAFC" stroke="#93C5FD" strokeWidth="1.8" />

        <g transform="translate(292, 65)">
          <polygon points="12,35 42,18 68,33 38,50" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.2" />
          <polygon points="15,28 45,11 71,26 41,43" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.2" />
          <polygon points="18,21 48,4 74,19 44,36" fill="#FFFFFF" stroke="#3B82F6" strokeWidth="1.3" />
          <line x1="28" y1="20" x2="48" y2="9" stroke="#93C5FD" strokeWidth="1.5" />
          <line x1="33" y1="24" x2="55" y2="12" stroke="#BFDBFE" strokeWidth="1.5" />
          <polygon points="6,45 38,63 38,84 6,66" fill="#3B82F6" />
          <polygon points="70,45 38,63 38,84 70,66" fill="#1D4ED8" />
        </g>
      </g>

      {/* Floating DA2I Archive card */}
      <g filter="url(#isoShadow)" transform="translate(205, 168) skewY(28)">
        <rect x="0" y="0" width="112" height="92" rx="8" fill="url(#cardSurface)" stroke="#93C5FD" strokeWidth="1.5" />
        <text x="10" y="18" fill="#0F172A" fontFamily="Inter, sans-serif" fontSize="10.5" fontWeight="800">
          DA2I Archive
        </text>
        <rect x="82" y="9" width="22" height="11" rx="3" fill="#DBEAFE" />
        <text x="93" y="17" textAnchor="middle" fill="#1D4ED8" fontFamily="Inter, sans-serif" fontSize="6.5" fontWeight="700">
          DA2I
        </text>
        <rect x="10" y="26" width="32" height="9" rx="2.5" fill="#2563EB" />
        <text x="26" y="32.5" textAnchor="middle" fill="#FFFFFF" fontFamily="Inter, sans-serif" fontSize="5.5" fontWeight="700">
          C14L231
        </text>
        <text x="10" y="44" fill="#1E293B" fontFamily="Inter, sans-serif" fontSize="7.5" fontWeight="700">
          Architecture &amp; Systèmes
        </text>
        <rect x="10" y="52" width="32" height="9" rx="2.5" fill="#2563EB" />
        <text x="26" y="58.5" textAnchor="middle" fill="#FFFFFF" fontFamily="Inter, sans-serif" fontSize="5.5" fontWeight="700">
          C14L232
        </text>
        <text x="10" y="70" fill="#1E293B" fontFamily="Inter, sans-serif" fontSize="7.5" fontWeight="700">
          Système d'exploitation
        </text>
        <text x="10" y="83" fill="#64748B" fontFamily="Inter, sans-serif" fontSize="6">
          Cours / TD / Devoirs / Examens
        </text>
      </g>

      {/* Python & Unix floating pills */}
      <g filter="url(#isoShadow)" transform="translate(362, 212) skewY(-28)">
        <rect x="0" y="0" width="112" height="36" rx="7" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.4" />
        <circle cx="16" cy="18" r="9" fill="#EFF6FF" />
        <text x="16" y="21" textAnchor="middle" fill="#2563EB" fontFamily="Inter, sans-serif" fontSize="8.5" fontWeight="800">
          Py
        </text>
        <text x="31" y="16" fill="#0F172A" fontFamily="Inter, sans-serif" fontSize="7.5" fontWeight="700">
          Programmation Python
        </text>
        <text x="31" y="26" fill="#2563EB" fontFamily="Inter, sans-serif" fontSize="6.5" fontWeight="600">
          C14L232 · Python 3
        </text>
      </g>

      <g filter="url(#isoShadow)" transform="translate(362, 256) skewY(-28)">
        <rect x="0" y="0" width="112" height="36" rx="7" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.4" />
        <circle cx="16" cy="18" r="9" fill="#EFF6FF" />
        <text x="16" y="21" textAnchor="middle" fill="#1D4ED8" fontFamily="Inter, sans-serif" fontSize="8" fontWeight="800">
          $_
        </text>
        <text x="31" y="16" fill="#0F172A" fontFamily="Inter, sans-serif" fontSize="7.5" fontWeight="700">
          Unix &amp; JavaSE
        </text>
        <text x="31" y="26" fill="#64748B" fontFamily="Inter, sans-serif" fontSize="6.5" fontWeight="600">
          POSIX · Shell · OOP
        </text>
      </g>

      {/* Isometric folders */}
      <g filter="url(#isoShadow)" transform="translate(155, 268)">
        <polygon points="0,35 45,10 85,32 40,57" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1.2" />
        <g transform="translate(12, 5) skewY(-28)">
          <rect x="0" y="0" width="38" height="28" rx="4" fill="#60A5FA" />
          <rect x="4" y="-6" width="28" height="24" rx="2" fill="#FFFFFF" stroke="#93C5FD" />
          <rect x="0" y="6" width="38" height="24" rx="4" fill="#2563EB" />
        </g>
      </g>

      {/* Students */}
      <g transform="translate(120, 175)">
        <polygon points="0,42 48,15 76,31 28,58" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.4" />
        <line x1="6" y1="45" x2="6" y2="70" stroke="#94A3B8" strokeWidth="2.5" />
        <line x1="28" y1="58" x2="28" y2="82" stroke="#94A3B8" strokeWidth="2.5" />
        <line x1="70" y1="34" x2="70" y2="58" stroke="#94A3B8" strokeWidth="2.5" />
        <circle cx="24" cy="12" r="7" fill="#1E293B" />
        <path d="M13 36 C13 24 33 24 33 36 Z" fill="#2563EB" />
        <polygon points="32,34 46,26 54,31 40,39" fill="#94A3B8" />
        <polygon points="32,34 32,22 46,14 46,26" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
      </g>

      <g transform="translate(485, 295)">
        <polygon points="0,35 45,10 75,27 30,52" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.4" />
        <line x1="6" y1="38" x2="6" y2="62" stroke="#94A3B8" strokeWidth="2.5" />
        <line x1="30" y1="52" x2="30" y2="75" stroke="#94A3B8" strokeWidth="2.5" />
        <line x1="70" y1="30" x2="70" y2="54" stroke="#94A3B8" strokeWidth="2.5" />
        <polygon points="22,26 38,17 38,5 22,14" fill="#1E293B" stroke="#3B82F6" strokeWidth="1.2" />
        <polygon points="22,26 38,17 48,23 32,32" fill="#CBD5E1" />
        <circle cx="52" cy="14" r="7" fill="#1E293B" />
        <path d="M40 42 C40 26 62 26 62 42 Z" fill="#3B82F6" />
      </g>
    </svg>
  );
};
