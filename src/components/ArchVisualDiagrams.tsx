import React from 'react';
import { motion } from 'motion/react';
import type { ArchVisualType, PodcastTurn } from '../types';

export interface ArchVisualMeta {
  labelAr: string;
  labelFr: string;
  shortTag: string;
}

export const ARCH_VISUAL_META: Record<ArchVisualType, ArchVisualMeta> = {
  ram: { labelAr: 'الذاكرة الحية RAM', labelFr: 'Mémoire vive RAM', shortTag: 'RAM' },
  cpu: { labelAr: 'وحدة المعالجة المركزية CPU', labelFr: 'Processeur CPU', shortTag: 'CPU' },
  buses: { labelAr: 'النواقل والاتصال', labelFr: 'Bus système', shortTag: 'BUS' },
  hierarchy: { labelAr: 'هرمية الذاكرة', labelFr: 'Hiérarchie mémoire', shortTag: 'MEM' },
  ieee754: { labelAr: 'معيار IEEE 754 (32-bit)', labelFr: 'Norme IEEE 754 (32 bits)', shortTag: '754' },
  binary: { labelAr: 'الثنائي والمتمم إلى 2', labelFr: 'Binaire & Complément à 2', shortTag: 'BIN' },
  logic_gates: { labelAr: 'البوابات المنطقية', labelFr: 'Portes logiques', shortTag: 'LOG' },
  karnaugh: { labelAr: 'جدول كارنو', labelFr: 'Table de Karnaugh', shortTag: 'K-MAP' },
  rom: { labelAr: 'الذاكرة ROM والإقلاع', labelFr: 'ROM & Séquence de boot', shortTag: 'ROM' },
  overview: { labelAr: 'معمارية فون نيومان', labelFr: 'Architecture Von Neumann', shortTag: 'ARCH' },
};

const VALID_TYPES = new Set<ArchVisualType>(Object.keys(ARCH_VISUAL_META) as ArchVisualType[]);

export function inferArchVisualType(turn: PodcastTurn): ArchVisualType {
  if (turn.visualType && VALID_TYPES.has(turn.visualType)) {
    return turn.visualType;
  }
  const haystack = [
    turn.chapterTitleFr,
    turn.chapterTitleAr,
    turn.slideBulletFr,
    turn.slideBulletAr,
    turn.codeOrFormula ?? '',
    turn.textFr,
    turn.textAr,
  ]
    .join(' ')
    .toLowerCase();

  if (/ieee\s*754|mantisse|exposant|virgule flottante|مانتيسا|أساس|عدد حقيقي/.test(haystack)) {
    return 'ieee754';
  }
  if (/karnaugh|k-map|كارنو|groupement/.test(haystack)) {
    return 'karnaugh';
  }
  if (/de morgan|porte|and|or|xor|nand|nor|algèbre de boole|بوابة|منطق|دي مورغان|جدول الحقيقة/.test(haystack)) {
    return 'logic_gates';
  }
  if (/complément à 2|complement|binaire|hexadécimal|octal|المتمم|الثنائي|الستة عشري|إشارة/.test(haystack)) {
    return 'binary';
  }
  if (/rom|bios|uefi|boot|post|إقلاع|الذاكرة الميتة|eeprom|flash/.test(haystack)) {
    return 'rom';
  }
  if (/hiérarchie|hierarchy|cache|l1|l2|l3|ssd|hdd|هرمية|كاش|مخبئية/.test(haystack)) {
    return 'hierarchy';
  }
  if (/bus|adresse|données|contrôle|ناقل|نواقل|عناوين/.test(haystack)) {
    return 'buses';
  }
  if (/\bram\b|dram|sram|volatile|الرام|الذاكرة الحية|الوصول العشوائي|متطايرة/.test(haystack)) {
    return 'ram';
  }
  if (/\bcpu\b|ual|alu|uc|registre|horloge|المعالج|سجل|وحدة الحساب|وحدة التحكم|الساعة/.test(haystack)) {
    return 'cpu';
  }
  return 'overview';
}

interface ArchVisualDiagramsProps {
  visualType: ArchVisualType;
  isPlaying: boolean;
  showArabic: boolean;
}

const pulseTransition = (delay = 0) => ({
  duration: 1.8,
  repeat: Infinity,
  ease: 'linear' as const,
  delay,
});

export const ArchVisualDiagrams: React.FC<ArchVisualDiagramsProps> = ({
  visualType,
  isPlaying,
  showArabic,
}) => {
  const meta = ARCH_VISUAL_META[visualType];

  const renderDiagram = () => {
    switch (visualType) {
      case 'ram':
        return (
          <svg viewBox="0 0 560 320" className="w-full h-full" role="img" aria-label="RAM internal architecture">
            <defs>
              <pattern id="ramGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="560" height="320" fill="url(#ramGrid)" rx="12" />

            {/* PCB Module Frame */}
            <rect x="115" y="42" width="335" height="218" rx="14" fill="#101A2C" stroke="#38BDF8" strokeWidth="1.8" />
            <text x="282" y="66" textAnchor="middle" fill="#E0F2FE" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              RAM MODULE (2^n × m bits) · VOLATILE
            </text>

            {/* Address Decoder */}
            <rect x="135" y="84" width="76" height="150" rx="8" fill="#16243B" stroke="#60A5FA" strokeWidth="1.4" />
            <text x="173" y="148" textAnchor="middle" fill="#93C5FD" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              Address
            </text>
            <text x="173" y="164" textAnchor="middle" fill="#93C5FD" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              Decoder
            </text>
            <text x="173" y="182" textAnchor="middle" fill="#64748B" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              n → 2^n
            </text>

            {/* Memory Cell Matrix */}
            <rect x="232" y="84" width="198" height="150" rx="8" fill="#0B1322" stroke="#334155" strokeWidth="1.2" />
            {Array.from({ length: 4 }).map((_, r) =>
              Array.from({ length: 4 }).map((__, c) => {
                const isActive = r === 1 && c === 2;
                const x = 248 + c * 44;
                const y = 100 + r * 32;
                return (
                  <g key={`${r}-${c}`}>
                    <motion.rect
                      x={x}
                      y={y}
                      width="36"
                      height="24"
                      rx="4"
                      fill={isActive ? 'rgba(14,165,233,0.28)' : '#162235'}
                      stroke={isActive ? '#38BDF8' : '#334155'}
                      strokeWidth={isActive ? 1.8 : 1}
                      animate={
                        isActive && isPlaying
                          ? { opacity: [0.65, 1, 0.65] }
                          : { opacity: 1 }
                      }
                      transition={{ duration: 1.4, repeat: isPlaying ? Infinity : 0 }}
                    />
                    <text
                      x={x + 18}
                      y={y + 15}
                      textAnchor="middle"
                      fill={isActive ? '#F0F9FF' : '#94A3B8'}
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {isActive ? '0x2A' : `${r}${c}`}
                    </text>
                  </g>
                );
              })
            )}

            {/* Selected Row Highlight */}
            <line x1="211" y1="144" x2="248" y2="144" stroke="#38BDF8" strokeWidth="1.6" strokeDasharray="4 3" />

            {/* Address Bus Input (Unidirectional) */}
            <line x1="22" y1="138" x2="115" y2="138" stroke="#60A5FA" strokeWidth="2.5" />
            <polygon points="115,138 106,133 106,143" fill="#60A5FA" />
            <text x="68" y="128" textAnchor="middle" fill="#93C5FD" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">
              Address Bus
            </text>
            <text x="68" y="154" textAnchor="middle" fill="#64748B" fontSize="9" fontFamily="JetBrains Mono, monospace">
              n bits →
            </text>
            {isPlaying && (
              <motion.circle
                cy="138"
                r="4"
                fill="#7DD3FC"
                animate={{ cx: [26, 110], opacity: [0, 1, 0] }}
                transition={pulseTransition(0)}
              />
            )}

            {/* Data Bus Bidirectional */}
            <line x1="450" y1="158" x2="538" y2="158" stroke="#34D399" strokeWidth="2.5" />
            <polygon points="538,158 529,153 529,163" fill="#34D399" />
            <polygon points="450,158 459,153 459,163" fill="#34D399" />
            <text x="494" y="146" textAnchor="middle" fill="#6EE7B7" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">
              Data Bus
            </text>
            <text x="494" y="175" textAnchor="middle" fill="#64748B" fontSize="9" fontFamily="JetBrains Mono, monospace">
              ↔ m bits
            </text>
            {isPlaying && (
              <motion.circle
                cy="158"
                r="4"
                fill="#6EE7B7"
                animate={{ cx: [456, 532, 456], opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}

            {/* Control Signals */}
            <line x1="230" y1="290" x2="230" y2="260" stroke="#FBBF24" strokeWidth="2" />
            <line x1="335" y1="290" x2="335" y2="260" stroke="#FBBF24" strokeWidth="2" />
            <text x="230" y="306" textAnchor="middle" fill="#FDE68A" fontSize="10" fontFamily="JetBrains Mono, monospace">
              R/W (Lecture / Écriture)
            </text>
            <text x="360" y="306" textAnchor="middle" fill="#FDE68A" fontSize="10" fontFamily="JetBrains Mono, monospace">
              CS (Chip Select)
            </text>
          </svg>
        );

      case 'cpu':
        return (
          <svg viewBox="0 0 560 320" className="w-full h-full" role="img" aria-label="CPU internal architecture">
            <rect x="38" y="34" width="484" height="252" rx="16" fill="#101A2C" stroke="#6366F1" strokeWidth="1.8" />
            <text x="280" y="60" textAnchor="middle" fill="#E0E7FF" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              CPU · Fetch → Decode → Execute
            </text>

            {/* Control Unit */}
            <rect x="64" y="84" width="142" height="122" rx="10" fill="#182640" stroke="#818CF8" strokeWidth="1.5" />
            <text x="135" y="114" textAnchor="middle" fill="#C7D2FE" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              UC (Control Unit)
            </text>
            <text x="135" y="138" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Décodeur
            </text>
            <text x="135" y="158" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Séquenceur
            </text>
            <rect x="86" y="172" width="98" height="22" rx="5" fill="#0D1526" stroke="#475569" />
            <text x="135" y="187" textAnchor="middle" fill="#FDE68A" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              Clock (Hz)
            </text>

            {/* ALU */}
            <rect x="234" y="84" width="136" height="122" rx="10" fill="#182640" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="302" y="114" textAnchor="middle" fill="#BAE6FD" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              UAL / ALU
            </text>
            <text x="302" y="140" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              +, −, ×, ÷
            </text>
            <text x="302" y="160" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              AND, OR, XOR, NOT
            </text>
            <text x="302" y="182" textAnchor="middle" fill="#6EE7B7" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              Flags: Z, N, C, V
            </text>

            {/* Registers */}
            <rect x="398" y="84" width="102" height="122" rx="10" fill="#182640" stroke="#34D399" strokeWidth="1.5" />
            <text x="449" y="108" textAnchor="middle" fill="#A7F3D0" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              Registres
            </text>
            {['PC / CO', 'RI / IR', 'ACC', 'R0 .. Rn'].map((reg, idx) => (
              <g key={reg}>
                <rect x="412" y={120 + idx * 20} width="74" height="16" rx="4" fill="#0D1526" stroke="#334155" />
                <text x="449" y={131 + idx * 20} textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  {reg}
                </text>
              </g>
            ))}

            {/* Internal Bus */}
            <line x1="64" y1="242" x2="500" y2="242" stroke="#38BDF8" strokeWidth="3" />
            <line x1="135" y1="206" x2="135" y2="242" stroke="#818CF8" strokeWidth="2" />
            <line x1="302" y1="206" x2="302" y2="242" stroke="#38BDF8" strokeWidth="2" />
            <line x1="449" y1="206" x2="449" y2="242" stroke="#34D399" strokeWidth="2" />
            <text x="280" y="264" textAnchor="middle" fill="#7DD3FC" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
              Internal CPU Data Bus
            </text>
            {isPlaying && (
              <motion.circle
                cy="242"
                r="4.5"
                fill="#E0F2FE"
                animate={{ cx: [72, 492, 72] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </svg>
        );

      case 'buses':
        return (
          <svg viewBox="0 0 560 320" className="w-full h-full" role="img" aria-label="System Buses Diagram">
            {[
              { label: 'CPU', sub: 'Maître', x: 38, color: '#818CF8' },
              { label: 'RAM', sub: 'Vive', x: 170, color: '#38BDF8' },
              { label: 'ROM', sub: 'Boot', x: 302, color: '#FBBF24' },
              { label: 'I/O', sub: 'Périph.', x: 434, color: '#34D399' },
            ].map((block) => (
              <g key={block.label}>
                <rect x={block.x} y="38" width="94" height="80" rx="10" fill="#142033" stroke={block.color} strokeWidth="1.6" />
                <text x={block.x + 47} y="74" textAnchor="middle" fill="#F8FAFC" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {block.label}
                </text>
                <text x={block.x + 47} y="95" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  {block.sub}
                </text>
                {/* Vertical drop lines to buses */}
                <line x1={block.x + 24} y1="118" x2={block.x + 24} y2="168" stroke="#60A5FA" strokeWidth="1.5" />
                <line x1={block.x + 47} y1="118" x2={block.x + 47} y2="218" stroke="#34D399" strokeWidth="1.5" />
                <line x1={block.x + 70} y1="118" x2={block.x + 70} y2="268" stroke="#FBBF24" strokeWidth="1.5" />
              </g>
            ))}

            {/* 3 Bus Lanes */}
            {[
              { y: 168, label: "Bus d'adresse (unidirectionnel →)", color: '#60A5FA', dir: 'right' },
              { y: 218, label: 'Bus de données (bidirectionnel ↔)', color: '#34D399', dir: 'both' },
              { y: 268, label: 'Bus de contrôle (R/W, Clock, IRQ)', color: '#FBBF24', dir: 'both' },
            ].map((bus, idx) => (
              <g key={bus.label}>
                <line x1="36" y1={bus.y} x2="528" y2={bus.y} stroke={bus.color} strokeWidth="3.2" strokeLinecap="round" />
                <text x="280" y={bus.y + 18} textAnchor="middle" fill={bus.color} fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  {bus.label}
                </text>
                {isPlaying && (
                  <motion.circle
                    cy={bus.y}
                    r="4"
                    fill="#FFFFFF"
                    animate={
                      bus.dir === 'right'
                        ? { cx: [42, 520], opacity: [0.2, 1, 0.2] }
                        : { cx: [42, 520, 42], opacity: [0.3, 1, 0.3] }
                    }
                    transition={{ duration: 2.4 + idx * 0.4, repeat: Infinity, ease: 'easeInOut' }}
                  />
                )}
              </g>
            ))}
          </svg>
        );

      case 'hierarchy':
        return (
          <svg viewBox="0 0 560 320" className="w-full h-full" role="img" aria-label="Memory hierarchy pyramid">
            {/* Speed arrow (left) */}
            <line x1="48" y1="268" x2="48" y2="54" stroke="#38BDF8" strokeWidth="2.2" />
            <polygon points="48,46 42,58 54,58" fill="#38BDF8" />
            <text x="36" y="164" textAnchor="middle" fill="#7DD3FC" fontSize="10" fontWeight="700" transform="rotate(-90 36 164)" fontFamily="JetBrains Mono, monospace">
              VITESSE ↑
            </text>

            {/* Capacity arrow (right) */}
            <line x1="512" y1="52" x2="512" y2="266" stroke="#FBBF24" strokeWidth="2.2" />
            <polygon points="512,274 506,262 518,262" fill="#FBBF24" />
            <text x="524" y="164" textAnchor="middle" fill="#FDE68A" fontSize="10" fontWeight="700" transform="rotate(90 524 164)" fontFamily="JetBrains Mono, monospace">
              CAPACITÉ ↑
            </text>

            {/* Pyramid Tiers */}
            {[
              { pts: '280,38 220,90 340,90', fill: '#312E81', stroke: '#818CF8', label: 'Registres', spec: '< 1 ns' },
              { pts: '214,96 346,96 382,148 178,148', fill: '#1E3A5F', stroke: '#38BDF8', label: 'Cache L1 / L2 / L3', spec: '1–15 ns' },
              { pts: '172,154 388,154 432,208 128,208', fill: '#14424A', stroke: '#2DD4BF', label: 'RAM (DRAM / SRAM)', spec: '50–100 ns' },
              { pts: '122,214 438,214 482,272 78,272', fill: '#2B2B3F', stroke: '#FBBF24', label: 'SSD / HDD (Secondaire)', spec: 'ms / µs · Go–To' },
            ].map((tier, idx) => (
              <g key={tier.label}>
                <motion.polygon
                  points={tier.pts}
                  fill={tier.fill}
                  stroke={tier.stroke}
                  strokeWidth="1.6"
                  animate={isPlaying ? { opacity: [0.85, 1, 0.85] } : { opacity: 1 }}
                  transition={{ duration: 2.2, delay: idx * 0.35, repeat: isPlaying ? Infinity : 0 }}
                />
                <text x="280" y={73 + idx * 58} textAnchor="middle" fill="#F8FAFC" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {tier.label}
                </text>
                {idx > 0 && (
                  <text x="280" y={87 + idx * 58} textAnchor="middle" fill="#CBD5E1" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                    {tier.spec}
                  </text>
                )}
              </g>
            ))}
          </svg>
        );

      case 'ieee754':
        return (
          <svg viewBox="0 0 560 320" className="w-full h-full" role="img" aria-label="IEEE 754 32-bit layout">
            <text x="280" y="54" textAnchor="middle" fill="#E2E8F0" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              IEEE 754 — Simple précision (32 bits)
            </text>

            {/* Sign bit */}
            <rect x="34" y="96" width="54" height="72" rx="8" fill="rgba(244,63,94,0.22)" stroke="#FB7185" strokeWidth="1.8" />
            <text x="61" y="128" textAnchor="middle" fill="#FECDD3" fontSize="16" fontWeight="800" fontFamily="JetBrains Mono, monospace">S</text>
            <text x="61" y="150" textAnchor="middle" fill="#FDA4AF" fontSize="10" fontFamily="JetBrains Mono, monospace">1 bit</text>
            <text x="61" y="86" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="JetBrains Mono, monospace">bit 31</text>

            {/* Exponent */}
            <rect x="96" y="96" width="154" height="72" rx="8" fill="rgba(59,130,246,0.22)" stroke="#60A5FA" strokeWidth="1.8" />
            <text x="173" y="128" textAnchor="middle" fill="#DBEAFE" fontSize="15" fontWeight="800" fontFamily="JetBrains Mono, monospace">Exposant (E)</text>
            <text x="173" y="150" textAnchor="middle" fill="#93C5FD" fontSize="10" fontFamily="JetBrains Mono, monospace">8 bits (biais = +127)</text>
            <text x="173" y="86" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="JetBrains Mono, monospace">bits 30 .. 23</text>

            {/* Mantissa */}
            <rect x="258" y="96" width="268" height="72" rx="8" fill="rgba(16,185,129,0.2)" stroke="#34D399" strokeWidth="1.8" />
            <text x="392" y="128" textAnchor="middle" fill="#D1FAE5" fontSize="15" fontWeight="800" fontFamily="JetBrains Mono, monospace">Mantisse (M)</text>
            <text x="392" y="150" textAnchor="middle" fill="#6EE7B7" fontSize="10" fontFamily="JetBrains Mono, monospace">23 bits (bit 1 implicite)</text>
            <text x="392" y="86" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="JetBrains Mono, monospace">bits 22 .. 0</text>

            {/* Formula box */}
            <rect x="64" y="206" width="432" height="68" rx="12" fill="#0F1B2E" stroke="#334155" strokeWidth="1.4" />
            <text x="280" y="236" textAnchor="middle" fill="#FDE68A" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              V = (−1)^S × (1.M)₂ × 2^(E − 127)
            </text>
            <text x="280" y="258" textAnchor="middle" fill="#94A3B8" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
              S = 0 (+) / S = 1 (−) · E = e + 127
            </text>
          </svg>
        );

      case 'binary':
        return (
          <svg viewBox="0 0 560 320" className="w-full h-full" role="img" aria-label="8-bit Binary and Two's Complement">
            <text x="280" y="48" textAnchor="middle" fill="#E2E8F0" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              8-bit Weighted Register & Complément à 2
            </text>

            {[
              { w: '−128', b: '1', sign: true },
              { w: '64', b: '0', sign: false },
              { w: '32', b: '1', sign: false },
              { w: '16', b: '0', sign: false },
              { w: '8', b: '1', sign: false },
              { w: '4', b: '0', sign: false },
              { w: '2', b: '1', sign: false },
              { w: '1', b: '0', sign: false },
            ].map((cell, i) => {
              const x = 44 + i * 60;
              return (
                <g key={i}>
                  <text x={x + 25} y="92" textAnchor="middle" fill={cell.sign ? '#FDA4AF' : '#93C5FD'} fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {cell.w}
                  </text>
                  <rect
                    x={x}
                    y="104"
                    width="50"
                    height="56"
                    rx="8"
                    fill={cell.sign ? 'rgba(244,63,94,0.22)' : cell.b === '1' ? 'rgba(56,189,248,0.22)' : '#132035'}
                    stroke={cell.sign ? '#FB7185' : cell.b === '1' ? '#38BDF8' : '#334155'}
                    strokeWidth="1.6"
                  />
                  <text x={x + 25} y="139" textAnchor="middle" fill="#F8FAFC" fontSize="20" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    {cell.b}
                  </text>
                  <text x={x + 25} y="178" textAnchor="middle" fill="#64748B" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                    b{7 - i}
                  </text>
                </g>
              );
            })}

            {/* Two's complement steps */}
            <rect x="44" y="206" width="472" height="74" rx="12" fill="#0F1B2E" stroke="#334155" strokeWidth="1.4" />
            <text x="280" y="232" textAnchor="middle" fill="#6EE7B7" fontSize="12.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              C2(N) = Inverser les bits (C1) + 1
            </text>
            <text x="280" y="256" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontFamily="JetBrains Mono, monospace">
              Plage signée sur n bits : [ −2^(n−1) , +2^(n−1) − 1 ]
            </text>
          </svg>
        );

      case 'logic_gates':
        return (
          <svg viewBox="0 0 560 320" className="w-full h-full" role="img" aria-label="Logic gates and De Morgan">
            {/* AND Gate */}
            <g transform="translate(36, 40)">
              <rect x="0" y="0" width="150" height="110" rx="10" fill="#132035" stroke="#38BDF8" strokeWidth="1.4" />
              <text x="75" y="22" textAnchor="middle" fill="#BAE6FD" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">AND (A · B)</text>
              <line x1="22" y1="50" x2="46" y2="50" stroke="#94A3B8" strokeWidth="2" />
              <line x1="22" y1="74" x2="46" y2="74" stroke="#94A3B8" strokeWidth="2" />
              <path d="M46,38 H74 A24,24 0 0,1 74,86 H46 Z" fill="#1D3557" stroke="#38BDF8" strokeWidth="2" />
              <line x1="98" y1="62" x2="128" y2="62" stroke="#34D399" strokeWidth="2" />
            </g>

            {/* OR Gate */}
            <g transform="translate(205, 40)">
              <rect x="0" y="0" width="150" height="110" rx="10" fill="#132035" stroke="#818CF8" strokeWidth="1.4" />
              <text x="75" y="22" textAnchor="middle" fill="#C7D2FE" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">OR (A + B)</text>
              <line x1="22" y1="50" x2="50" y2="50" stroke="#94A3B8" strokeWidth="2" />
              <line x1="22" y1="74" x2="50" y2="74" stroke="#94A3B8" strokeWidth="2" />
              <path d="M44,38 Q58,62 44,86 Q82,86 102,62 Q82,38 44,38 Z" fill="#23295A" stroke="#818CF8" strokeWidth="2" />
              <line x1="102" y1="62" x2="128" y2="62" stroke="#34D399" strokeWidth="2" />
            </g>

            {/* NOT Gate */}
            <g transform="translate(374, 40)">
              <rect x="0" y="0" width="150" height="110" rx="10" fill="#132035" stroke="#FB7185" strokeWidth="1.4" />
              <text x="75" y="22" textAnchor="middle" fill="#FECDD3" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">NOT (Ā)</text>
              <line x1="24" y1="62" x2="48" y2="62" stroke="#94A3B8" strokeWidth="2" />
              <polygon points="48,40 48,84 88,62" fill="#3B1D33" stroke="#FB7185" strokeWidth="2" />
              <circle cx="94" cy="62" r="5" fill="#132035" stroke="#FB7185" strokeWidth="2" />
              <line x1="99" y1="62" x2="126" y2="62" stroke="#34D399" strokeWidth="2" />
            </g>

            {/* De Morgan Box */}
            <rect x="36" y="180" width="488" height="100" rx="12" fill="#0F1B2E" stroke="#334155" strokeWidth="1.4" />
            <text x="280" y="210" textAnchor="middle" fill="#FDE68A" fontSize="12.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              Lois de De Morgan
            </text>
            <text x="166" y="246" textAnchor="middle" fill="#E2E8F0" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              ¬(A · B) = ¬A + ¬B
            </text>
            <text x="394" y="246" textAnchor="middle" fill="#E2E8F0" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              ¬(A + B) = ¬A · ¬B
            </text>
            <line x1="280" y1="226" x2="280" y2="262" stroke="#334155" strokeWidth="1" />
          </svg>
        );

      case 'karnaugh':
        return (
          <svg viewBox="0 0 560 320" className="w-full h-full" role="img" aria-label="Karnaugh Map 4x4">
            <text x="280" y="38" textAnchor="middle" fill="#E2E8F0" fontSize="13.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              Table de Karnaugh (Code Gray : 00 · 01 · 11 · 10)
            </text>

            {/* Labels */}
            <text x="132" y="72" textAnchor="middle" fill="#93C5FD" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">AB \ CD</text>
            {['00', '01', '11', '10'].map((lbl, c) => (
              <text key={`c-${lbl}`} x={208 + c * 62} y="72" textAnchor="middle" fill="#7DD3FC" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {lbl}
              </text>
            ))}
            {['00', '01', '11', '10'].map((lbl, r) => (
              <text key={`r-${lbl}`} x="148" y={114 + r * 48} textAnchor="middle" fill="#7DD3FC" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {lbl}
              </text>
            ))}

            {/* Grid values */}
            {[
              [0, 1, 1, 0],
              [0, 1, 1, 0],
              [0, 0, 1, 1],
              [0, 0, 0, 0],
            ].map((row, r) =>
              row.map((val, c) => (
                <g key={`${r}-${c}`}>
                  <rect
                    x={177 + c * 62}
                    y={86 + r * 48}
                    width="62"
                    height="48"
                    fill={val === 1 ? 'rgba(56,189,248,0.12)' : '#101A2C'}
                    stroke="#334155"
                    strokeWidth="1.2"
                  />
                  <text
                    x={208 + c * 62}
                    y={116 + r * 48}
                    textAnchor="middle"
                    fill={val === 1 ? '#F0F9FF' : '#475569'}
                    fontSize="16"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {val}
                  </text>
                </g>
              ))
            )}

            {/* Power-of-2 Grouping Loops */}
            <rect x="244" y="92" width="114" height="84" rx="14" fill="none" stroke="#34D399" strokeWidth="2.4" />
            <rect x="306" y="188" width="114" height="36" rx="14" fill="none" stroke="#FBBF24" strokeWidth="2.4" />

            <text x="280" y="298" textAnchor="middle" fill="#A7F3D0" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              Groupes autorisés : 2^0=1 · 2^1=2 · 2^2=4 · 2^3=8 · 2^4=16
            </text>
          </svg>
        );

      case 'rom':
        return (
          <svg viewBox="0 0 560 320" className="w-full h-full" role="img" aria-label="ROM Boot Sequence">
            <text x="280" y="48" textAnchor="middle" fill="#FDE68A" fontSize="13.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              ROM (Non-volatile) → Séquence d&apos;amorçage (Boot)
            </text>

            {[
              { x: 32, title: '1. Power ON', sub: 'Tension OK', color: '#FBBF24' },
              { x: 162, title: '2. BIOS / UEFI', sub: 'ROM Flash', color: '#38BDF8' },
              { x: 292, title: '3. POST', sub: 'Test matériel', color: '#818CF8' },
              { x: 422, title: '4. OS → RAM', sub: 'Bootloader', color: '#34D399' },
            ].map((step, idx) => (
              <g key={step.title}>
                <rect x={step.x} y="108" width="108" height="96" rx="12" fill="#132035" stroke={step.color} strokeWidth="1.8" />
                <text x={step.x + 54} y="148" textAnchor="middle" fill="#F8FAFC" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {step.title}
                </text>
                <text x={step.x + 54} y="172" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  {step.sub}
                </text>
                {idx < 3 && (
                  <>
                    <line x1={step.x + 108} y1="156" x2={step.x + 130} y2="156" stroke="#64748B" strokeWidth="2.2" />
                    <polygon points={`${step.x + 130},156 ${step.x + 122},151 ${step.x + 122},161`} fill="#64748B" />
                  </>
                )}
              </g>
            ))}

            <rect x="76" y="238" width="408" height="44" rx="10" fill="#0F1B2E" stroke="#334155" />
            <text x="280" y="264" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontFamily="JetBrains Mono, monospace">
              ROM · PROM · EPROM · EEPROM · Flash (données conservées hors tension)
            </text>
          </svg>
        );

      default:
        return (
          <svg viewBox="0 0 560 320" className="w-full h-full" role="img" aria-label="Von Neumann Architecture">
            <rect x="34" y="34" width="492" height="252" rx="16" fill="#0F1B2E" stroke="#334155" strokeWidth="1.5" />
            <text x="280" y="58" textAnchor="middle" fill="#E2E8F0" fontSize="13.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              Architecture de Von Neumann
            </text>

            {/* CPU */}
            <rect x="64" y="88" width="166" height="162" rx="12" fill="#17253C" stroke="#818CF8" strokeWidth="1.8" />
            <text x="147" y="114" textAnchor="middle" fill="#C7D2FE" fontSize="12.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              CPU
            </text>
            <rect x="82" y="128" width="130" height="44" rx="7" fill="#0E1729" stroke="#6366F1" />
            <text x="147" y="154" textAnchor="middle" fill="#E0E7FF" fontSize="11" fontFamily="JetBrains Mono, monospace">UC + Registres</text>
            <rect x="82" y="184" width="130" height="44" rx="7" fill="#0E1729" stroke="#38BDF8" />
            <text x="147" y="210" textAnchor="middle" fill="#BAE6FD" fontSize="11" fontFamily="JetBrains Mono, monospace">UAL / ALU</text>

            {/* Memory */}
            <rect x="330" y="88" width="166" height="76" rx="12" fill="#17253C" stroke="#38BDF8" strokeWidth="1.8" />
            <text x="413" y="120" textAnchor="middle" fill="#BAE6FD" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              Mémoire Centrale
            </text>
            <text x="413" y="142" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              RAM / ROM (Prog + Data)
            </text>

            {/* I/O */}
            <rect x="330" y="178" width="166" height="72" rx="12" fill="#17253C" stroke="#34D399" strokeWidth="1.8" />
            <text x="413" y="210" textAnchor="middle" fill="#A7F3D0" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              Entrées / Sorties
            </text>
            <text x="413" y="232" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Clavier · Écran · Disque
            </text>

            {/* Connecting Bus */}
            <line x1="230" y1="126" x2="330" y2="126" stroke="#38BDF8" strokeWidth="2.4" />
            <line x1="230" y1="214" x2="330" y2="214" stroke="#34D399" strokeWidth="2.4" />
            <text x="280" y="117" textAnchor="middle" fill="#7DD3FC" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Bus</text>
            <text x="280" y="205" textAnchor="middle" fill="#6EE7B7" fontSize="9.5" fontFamily="JetBrains Mono, monospace">I/O</text>
          </svg>
        );
    }
  };

  return (
    <div
      className="relative rounded-2xl bg-[#090F1B] border border-slate-700/70 p-3 sm:p-4 flex flex-col justify-between h-full min-h-[250px]"
      dir="ltr"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80 text-[11px] font-mono text-slate-400">
        <span className="font-semibold text-sky-300">{meta.shortTag}</span>
        <span dir={showArabic ? 'rtl' : 'ltr'} className="text-slate-300 truncate">
          {showArabic ? meta.labelAr : meta.labelFr}
        </span>
      </div>
      <div className="flex-1 flex items-center justify-center pt-2">
        {renderDiagram()}
      </div>
    </div>
  );
};
