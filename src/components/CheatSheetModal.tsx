import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  Download,
  FileText,
  Printer,
  Square,
  X,
} from 'lucide-react';
import type { AcademicModule, ModuleCheatSheetData, UiLang } from '../types';
import type { UiDictionary } from '../utils/i18n';
import { sanitizeFileName } from '../utils/studyLogic';

interface CheatSheetModalProps {
  isOpen: boolean;
  subject: AcademicModule | null;
  data: ModuleCheatSheetData | null;
  readinessPct: number;
  uiLang: UiLang;
  dict: UiDictionary;
  onClose: () => void;
}

function fillTemplateWithSolution(template: string, tokens: string[]): string {
  return template.replace(/___(\d+)___/g, (_, idxStr) => {
    const idx = Number.parseInt(idxStr, 10) - 1;
    return tokens[idx] ?? '___';
  });
}

function buildCheatSheetMarkdown(
  subject: AcademicModule,
  data: ModuleCheatSheetData,
  dict: UiDictionary,
  sections: { notes: boolean; cards: boolean; challenges: boolean; mindmap: boolean }
): string {
  const lines: string[] = [
    `# ${subject.titleFr} (${subject.code}) — Cheat Sheet`,
    '',
  ];

  if (sections.notes && data.notes.length > 0) {
    lines.push(`## ${dict.cheatSheetNotesHeading}`);
    for (const note of data.notes) {
      lines.push(`### ${note.title}`);
      lines.push(note.structuredSummaryFr || note.structuredSummaryAr);
      for (const kp of note.keyPoints) {
        lines.push(`- ${kp}`);
      }
      if (note.codeOrFormula) {
        lines.push('```', note.codeOrFormula, '```');
      }
      lines.push('');
    }
  }

  if (sections.cards && data.priorityCards.length > 0) {
    lines.push(`## ${dict.cheatSheetCardsHeading}`);
    for (const item of data.priorityCards) {
      lines.push(`- **${item.card.frontFr}** -> ${item.card.backFr} (${item.card.backAr})`);
      if (item.card.codeSnippet) {
        lines.push(`  \`${item.card.codeSnippet}\``);
      }
    }
    lines.push('');
  }

  if (sections.challenges && data.keyChallenges.length > 0) {
    lines.push(`## ${dict.cheatSheetChallengesHeading}`);
    for (const item of data.keyChallenges) {
      lines.push(`- **${item.challenge.sourceTdTitle}** — ${item.challenge.promptFr}`);
      lines.push('```', fillTemplateWithSolution(item.challenge.codeTemplate, item.challenge.correctTokens), '```');
    }
    lines.push('');
  }

  if (sections.mindmap && data.mindMap) {
    lines.push(`## ${dict.cheatSheetMindMapHeading}`);
    for (const branch of data.mindMap.branches) {
      lines.push(`- **${branch.label}**: ${branch.note}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export const CheatSheetModal: React.FC<CheatSheetModalProps> = ({
  isOpen,
  subject,
  data,
  readinessPct,
  uiLang,
  dict,
  onClose,
}) => {
  const [includeNotes, setIncludeNotes] = useState(true);
  const [includeCards, setIncludeCards] = useState(true);
  const [includeChallenges, setIncludeChallenges] = useState(true);
  const [includeMindMap, setIncludeMindMap] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !subject || !data) return null;

  const hasAnyContent =
    data.notes.length > 0 ||
    data.priorityCards.length > 0 ||
    data.keyChallenges.length > 0 ||
    Boolean(data.mindMap);

  const handleDownloadMarkdown = () => {
    const md = buildCheatSheetMarkdown(subject, data, dict, {
      notes: includeNotes,
      cards: includeCards,
      challenges: includeChallenges,
      mindmap: includeMindMap,
    });
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = sanitizeFileName(`${subject.id}-cheat-sheet.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div
      data-testid="cheat-sheet-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-sm p-3 sm:p-5 print:static print:inset-auto print:bg-transparent print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cheat-sheet-title"
    >
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden print:max-h-none print:border-0 print:shadow-none print:rounded-none">
        {/* Toolbar (hidden when printing) */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="min-w-0">
            <h2 id="cheat-sheet-title" className="text-base sm:text-lg font-bold text-slate-900">
              {dict.cheatSheetModalTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{dict.cheatSheetSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="cheat-sheet-download-md-btn"
              onClick={handleDownloadMarkdown}
              disabled={!hasAnyContent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{dict.cheatSheetDownloadMdBtn}</span>
            </button>

            <button
              type="button"
              data-testid="cheat-sheet-print-btn"
              onClick={handlePrintPdf}
              disabled={!hasAnyContent}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{dict.cheatSheetPrintPdfBtn}</span>
            </button>

            <button
              type="button"
              data-testid="cheat-sheet-close-btn"
              onClick={onClose}
              aria-label={dict.closeReader}
              className="w-9 h-9 rounded-xl bg-slate-200/70 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Section Filter Toggles (hidden when printing) */}
        <div className="px-6 py-2.5 bg-white border-b border-slate-100 flex flex-wrap items-center gap-3 text-xs print:hidden">
          {[
            {
              key: 'notes',
              label: `${dict.cheatSheetNotesHeading} (${data.notes.length})`,
              checked: includeNotes,
              toggle: () => setIncludeNotes((v) => !v),
            },
            {
              key: 'cards',
              label: `${dict.cheatSheetCardsHeading} (${data.priorityCards.length})`,
              checked: includeCards,
              toggle: () => setIncludeCards((v) => !v),
            },
            {
              key: 'challenges',
              label: `${dict.cheatSheetChallengesHeading} (${data.keyChallenges.length})`,
              checked: includeChallenges,
              toggle: () => setIncludeChallenges((v) => !v),
            },
            {
              key: 'mindmap',
              label: dict.cheatSheetMindMapHeading,
              checked: includeMindMap,
              toggle: () => setIncludeMindMap((v) => !v),
            },
          ].map((sec) => (
            <button
              key={sec.key}
              type="button"
              onClick={sec.toggle}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium transition-colors cursor-pointer ${
                sec.checked
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              {sec.checked ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
              <span>{sec.label}</span>
            </button>
          ))}
        </div>

        {/* Printable Cheat Sheet Surface */}
        <div
          id="cheat-sheet-print-area"
          className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-5 bg-white text-slate-900 print:overflow-visible print:p-0"
          dir={uiLang === 'ar' ? 'rtl' : 'ltr'}
        >
          <header className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b-2 border-slate-900">
            <div>
              <div className="text-xs font-mono font-bold text-blue-700 ltr-academic" dir="ltr">
                DA2I · {subject.code} · {subject.credits} crédits
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 ltr-academic" dir="ltr">
                {subject.titleFr}
              </h1>
            </div>
            <div className="text-xs font-mono text-slate-600 tabular-nums">
              {dict.readinessScoreLabel}: {readinessPct}% · {new Date().toLocaleDateString('fr-FR')}
            </div>
          </header>

          {!hasAnyContent ? (
            <div className="py-12 text-center space-y-2 text-slate-500">
              <FileText className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm font-medium">{dict.cheatSheetEmptyHint}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:grid-cols-2 print:gap-3">
              {includeNotes && data.notes.length > 0 && (
                <section className="space-y-2.5 md:col-span-2 print:col-span-2 break-inside-avoid">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1">
                    {dict.cheatSheetNotesHeading}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 print:grid-cols-2">
                    {data.notes.slice(0, 6).map((note) => (
                      <article
                        key={note.id}
                        className="rounded-xl border border-slate-200 p-3 space-y-1.5 break-inside-avoid"
                      >
                        <div className="text-xs font-bold text-slate-900 ltr-academic" dir="ltr">
                          {note.title}
                        </div>
                        <p className="text-[11px] leading-relaxed text-slate-700">
                          {uiLang === 'ar'
                            ? note.structuredSummaryAr || note.structuredSummaryFr
                            : note.structuredSummaryFr || note.structuredSummaryAr}
                        </p>
                        {note.keyPoints.length > 0 && (
                          <ul className="list-disc ms-4 text-[11px] text-slate-600 space-y-0.5">
                            {note.keyPoints.slice(0, 4).map((kp, i) => (
                              <li key={i}>{kp}</li>
                            ))}
                          </ul>
                        )}
                        {note.codeOrFormula && (
                          <pre className="text-[10px] font-mono bg-slate-100 text-slate-900 rounded-lg p-2 overflow-x-auto" dir="ltr">
                            <code>{note.codeOrFormula}</code>
                          </pre>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {includeCards && data.priorityCards.length > 0 && (
                <section className="space-y-2 break-inside-avoid">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1">
                    {dict.cheatSheetCardsHeading}
                  </h3>
                  <div className="space-y-2">
                    {data.priorityCards.slice(0, 10).map(({ card, difficulty }) => (
                      <article
                        key={card.id}
                        className="rounded-xl border border-slate-200 p-2.5 space-y-1 break-inside-avoid"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 ltr-academic" dir="ltr">
                            {card.frontFr}
                          </span>
                          {difficulty === 'hard' && (
                            <span className="text-[10px] font-bold text-amber-700 shrink-0">
                              {dict.flashcardsRateHard}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-700">
                          {uiLang === 'ar' ? card.backAr || card.backFr : card.backFr || card.backAr}
                        </p>
                        {card.codeSnippet && (
                          <pre className="text-[10px] font-mono bg-slate-100 text-slate-900 rounded px-2 py-1 overflow-x-auto" dir="ltr">
                            <code>{card.codeSnippet}</code>
                          </pre>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {includeChallenges && data.keyChallenges.length > 0 && (
                <section className="space-y-2 break-inside-avoid">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1">
                    {dict.cheatSheetChallengesHeading}
                  </h3>
                  <div className="space-y-2">
                    {data.keyChallenges.slice(0, 8).map(({ challenge, isMistake }) => (
                      <article
                        key={challenge.id}
                        className="rounded-xl border border-slate-200 p-2.5 space-y-1.5 break-inside-avoid"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-slate-900 ltr-academic" dir="ltr">
                            {challenge.sourceTdTitle}
                            {challenge.topicTag ? ` · ${challenge.topicTag}` : ''}
                          </span>
                          {isMistake && (
                            <span className="text-[10px] font-bold text-red-700 shrink-0">
                              !
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600">{challenge.promptFr}</p>
                        <pre className="text-[10px] font-mono bg-slate-100 text-slate-900 rounded-lg p-2 overflow-x-auto" dir="ltr">
                          <code>
                            {fillTemplateWithSolution(challenge.codeTemplate, challenge.correctTokens)}
                          </code>
                        </pre>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {includeMindMap && data.mindMap && (
                <section className="space-y-2 md:col-span-2 print:col-span-2 break-inside-avoid">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1">
                    {dict.cheatSheetMindMapHeading}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 print:grid-cols-3">
                    {data.mindMap.branches.map((branch) => (
                      <div
                        key={branch.id}
                        className="rounded-xl border border-slate-200 p-2.5 space-y-1 break-inside-avoid"
                      >
                        <div className="text-xs font-bold text-slate-900 ltr-academic" dir="ltr">
                          {branch.label}
                        </div>
                        <p className="text-[11px] text-slate-600">{branch.note}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
