import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Play,
  RotateCcw,
  Terminal,
  X,
} from 'lucide-react';
import type { UiDictionary } from '../utils/i18n';
import {
  executeSandboxCode,
  SANDBOX_TEMPLATES,
  type CodeExecutionResult,
  type SandboxLanguage,
} from '../utils/codeRunner';

interface CodeSandboxModalProps {
  isOpen: boolean;
  initialLanguage: SandboxLanguage;
  initialCode: string;
  sourceLabel?: string;
  dict: UiDictionary;
  onClose: () => void;
}

export const CodeSandboxModal: React.FC<CodeSandboxModalProps> = ({
  isOpen,
  initialLanguage,
  initialCode,
  sourceLabel,
  dict,
  onClose,
}) => {
  const [language, setLanguage] = useState<SandboxLanguage>(initialLanguage);
  const [code, setCode] = useState<string>(initialCode);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<CodeExecutionResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLanguage(initialLanguage);
    setCode(initialCode.trim() ? initialCode : SANDBOX_TEMPLATES[initialLanguage]);
    setResult(null);
  }, [isOpen, initialLanguage, initialCode]);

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

  if (!isOpen) return null;

  const handleLanguageSwitch = (nextLang: SandboxLanguage) => {
    setLanguage(nextLang);
    setResult(null);
    if (!code.trim() || Object.values(SANDBOX_TEMPLATES).includes(code.trim())) {
      setCode(SANDBOX_TEMPLATES[nextLang]);
    }
  };

  const handleRun = async () => {
    if (isRunning || !code.trim()) return;
    setIsRunning(true);
    try {
      const execResult = await executeSandboxCode(language, code);
      setResult(execResult);
    } finally {
      setIsRunning(false);
    }
  };

  const handleReset = () => {
    setCode(initialCode.trim() && language === initialLanguage ? initialCode : SANDBOX_TEMPLATES[language]);
    setResult(null);
  };

  return (
    <div
      data-testid="code-sandbox-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sandbox-modal-title"
    >
      <div className="bg-[#0F1622] border border-[#243244] text-slate-100 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#223044] bg-[#141E2E]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />
              <h2 id="sandbox-modal-title" className="text-base sm:text-lg font-bold text-white truncate">
                {dict.sandboxTitle}
              </h2>
            </div>
            {sourceLabel && (
              <p className="text-xs text-slate-400 truncate ltr-academic mt-0.5" dir="ltr">
                {sourceLabel}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0D141F] border border-[#253449]" dir="ltr">
              {(['python', 'sql', 'javascript'] as SandboxLanguage[]).map((langOption) => (
                <button
                  key={langOption}
                  type="button"
                  data-testid={`sandbox-lang-${langOption}`}
                  onClick={() => handleLanguageSwitch(langOption)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                    language === langOption
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {langOption === 'python' ? 'Python' : langOption === 'sql' ? 'SQL' : 'JS'}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="sandbox-close-btn"
              onClick={onClose}
              aria-label={dict.closeReader}
              className="w-9 h-9 rounded-xl bg-[#1C283B] hover:bg-[#26364F] text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {language === 'sql' && (
            <p className="text-xs text-sky-300 bg-sky-950/40 border border-sky-800/50 rounded-xl px-3.5 py-2">
              {dict.sandboxSqlSeedNote}
            </p>
          )}

          <div className="space-y-2">
            <textarea
              data-testid="sandbox-code-editor"
              dir="ltr"
              spellCheck={false}
              rows={9}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full bg-[#090E16] border border-[#243244] focus:border-blue-500 rounded-2xl p-4 font-mono text-xs sm:text-sm text-emerald-300 leading-6 outline-none resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 bg-[#182334] hover:bg-[#213046] border border-[#2A3B54] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{dict.sandboxResetBtn}</span>
              </button>

              <button
                type="button"
                data-testid="sandbox-run-btn"
                onClick={() => void handleRun()}
                disabled={isRunning || !code.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isRunning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>{isRunning ? dict.sandboxRunning : dict.sandboxRunCodeBtn}</span>
              </button>
            </div>
          </div>

          {/* Output Console / SQL Result Grid */}
          {result && (
            <div
              data-testid="sandbox-output-panel"
              className={`rounded-2xl border p-4 space-y-3 ${
                result.ok
                  ? 'bg-[#0B121D] border-[#25364C]'
                  : 'bg-red-950/35 border-red-700/50'
              }`}
              dir="ltr"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                  {result.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-400" />
                  )}
                  <span>{dict.sandboxOutputLabel}</span>
                </span>
                <span className="text-slate-400 tabular-nums">{result.durationMs} ms</span>
              </div>

              {result.error && (
                <pre className="text-xs font-mono text-red-300 whitespace-pre-wrap break-words bg-red-950/50 border border-red-800/40 rounded-xl p-3">
                  {result.error}
                </pre>
              )}

              {result.stdout && (
                <pre
                  data-testid="sandbox-stdout"
                  className="text-xs sm:text-sm font-mono text-slate-100 whitespace-pre-wrap break-words leading-6"
                >
                  {result.stdout}
                </pre>
              )}

              {!result.error && !result.stdout && result.tables.length === 0 && (
                <p className="text-xs text-slate-400">{dict.sandboxNoOutput}</p>
              )}

              {result.tables.map((table, tIdx) => (
                <div
                  key={tIdx}
                  data-testid="sandbox-sql-table"
                  className="overflow-x-auto rounded-xl border border-[#26374E]"
                >
                  <table className="w-full text-left border-collapse text-xs font-mono">
                    <thead>
                      <tr className="bg-[#152031] border-b border-[#26374E] text-blue-200">
                        {table.columns.map((col, cIdx) => (
                          <th key={cIdx} className="px-3 py-2 font-semibold whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.values.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="border-b border-[#1D2B3E] last:border-b-0 hover:bg-[#131C2B]"
                        >
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 text-slate-200 whitespace-nowrap tabular-nums">
                              {cell === null ? 'NULL' : String(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
