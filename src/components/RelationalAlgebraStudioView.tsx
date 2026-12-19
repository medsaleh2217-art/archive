import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Eraser,
  Eye,
  EyeOff,
  Lightbulb,
  XCircle,
} from 'lucide-react';
import type { UiLang } from '../types';
import type { UiDictionary } from '../utils/i18n';
import {
  RA_BUILDER_TOKENS,
  RA_OPERATORS_GUIDE,
  RA_PRACTICE_EXERCISES,
  RA_SCHEMA_TABLES,
  RA_WORKED_EXAMPLES,
  USER_FEATURED_RA_LATEX,
  isAlgebraAnswerCorrect,
} from '../utils/relationalAlgebra';
import { MathFormula } from './MathFormula';

interface RelationalAlgebraStudioViewProps {
  uiLang: UiLang;
  dict: UiDictionary;
  onBackToSubject: () => void;
  onOpenTestMe?: () => void;
}

type StudioTab = 'learn' | 'examples' | 'practice';

export const RelationalAlgebraStudioView: React.FC<RelationalAlgebraStudioViewProps> = ({
  uiLang,
  dict,
  onBackToSubject,
  onOpenTestMe,
}) => {
  const isAr = uiLang === 'ar';
  const [activeTab, setActiveTab] = useState<StudioTab>('learn');
  const [selectedExampleId, setSelectedExampleId] = useState<string>(RA_WORKED_EXAMPLES[0].id);
  const [showSqlInExample, setShowSqlInExample] = useState(false);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(RA_PRACTICE_EXERCISES[0].id);
  const [expressionInput, setExpressionInput] = useState<string>(
    RA_PRACTICE_EXERCISES[0].starterExpression ?? ''
  );
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [checkResult, setCheckResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [solvedExerciseIds, setSolvedExerciseIds] = useState<string[]>([]);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const selectedExample = useMemo(
    () => RA_WORKED_EXAMPLES.find((ex) => ex.id === selectedExampleId) ?? RA_WORKED_EXAMPLES[0],
    [selectedExampleId]
  );

  const selectedExercise = useMemo(
    () =>
      RA_PRACTICE_EXERCISES.find((ex) => ex.id === selectedExerciseId) ?? RA_PRACTICE_EXERCISES[0],
    [selectedExerciseId]
  );

  const featuredExample = RA_WORKED_EXAMPLES[0];

  const insertToken = (tokenText: string) => {
    const el = inputRef.current;
    if (!el) {
      setExpressionInput((prev) => `${prev}${tokenText}`);
      setCheckResult('idle');
      return;
    }
    const start = el.selectionStart ?? expressionInput.length;
    const end = el.selectionEnd ?? expressionInput.length;
    const next = expressionInput.slice(0, start) + tokenText + expressionInput.slice(end);
    setExpressionInput(next);
    setCheckResult('idle');
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + tokenText.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleSelectExercise = (exerciseId: string) => {
    const target = RA_PRACTICE_EXERCISES.find((item) => item.id === exerciseId);
    if (!target) return;
    setSelectedExerciseId(exerciseId);
    setExpressionInput(target.starterExpression ?? '');
    setShowHint(false);
    setShowSolution(false);
    setCheckResult('idle');
  };

  const handleCheckPractice = () => {
    const ok = isAlgebraAnswerCorrect(expressionInput, selectedExercise.acceptedAnswers);
    setCheckResult(ok ? 'correct' : 'wrong');
    if (ok && !solvedExerciseIds.includes(selectedExercise.id)) {
      setSolvedExerciseIds((prev) => [...prev, selectedExercise.id]);
    }
  };

  const handleLoadIntoSandbox = (raw: string) => {
    setActiveTab('practice');
    setExpressionInput(raw);
    setCheckResult('idle');
    setShowHint(false);
    setShowSolution(false);
  };

  const difficultyLabel = (d: 'easy' | 'medium' | 'hard') => {
    if (d === 'easy') return isAr ? 'أساسي' : 'Base';
    if (d === 'medium') return isAr ? 'متوسط' : 'Moyen';
    return isAr ? 'متقدم' : 'Avancé';
  };

  return (
    <article
      data-testid="relational-algebra-studio"
      className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden text-slate-900"
    >
      {/* Editorial Academic Header */}
      <header className="px-6 sm:px-10 pt-6 sm:pt-8 border-b border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={onBackToSubject}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{dict.backToSubjectFiles}</span>
          </button>

          <div className="flex items-center gap-4 text-xs sm:text-sm text-slate-500">
            <span className="hidden sm:inline" dir="ltr">
              Base de données · C14L233
            </span>
            {onOpenTestMe && (
              <button
                type="button"
                onClick={onOpenTestMe}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{dict.navTestMe}</span>
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            )}
          </div>
        </div>

        <div className="max-w-3xl space-y-2 pb-6">
          <p className="text-xs font-medium text-slate-500">
            {isAr
              ? 'ملحق تعليمي خاص بمادة قواعد البيانات'
              : 'Guide pratique réservé au module Bases de données'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            {dict.raStudioTitle}
          </h1>
          <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-[68ch]">
            {dict.raStudioSubtitle}
          </p>
        </div>

        {/* Clean Underline Tabs (No pill islands) */}
        <nav
          aria-label={dict.raStudioTitle}
          className="flex items-center gap-6 sm:gap-8 overflow-x-auto -mb-px"
        >
          <button
            type="button"
            data-testid="ra-tab-learn"
            onClick={() => setActiveTab('learn')}
            className={`py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'learn'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {dict.raTabLearn}
          </button>
          <button
            type="button"
            data-testid="ra-tab-examples"
            onClick={() => setActiveTab('examples')}
            className={`py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'examples'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {dict.raTabExamples}
          </button>
          <button
            type="button"
            data-testid="ra-tab-practice"
            onClick={() => setActiveTab('practice')}
            className={`py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTab === 'practice'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {dict.raTabPractice} ({solvedExerciseIds.length}/{RA_PRACTICE_EXERCISES.length})
          </button>
        </nav>
      </header>

      {/* Main Content Area */}
      <div className="px-6 sm:px-10 py-8 sm:py-10 space-y-10">
        {/* Clean Textbook Reference Schema Strip (unboxed hairline layout) */}
        <section className="pb-6 border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xs font-semibold text-slate-700">
              {isAr
                ? 'مخطط الجداول المستخدم في الشرح والأمثلة'
                : 'Schéma relationnel de référence'}
            </h2>
            <span className="text-xs text-slate-500">
              {isAr ? 'الخط السفلي يميّز المفتاح الأساسي' : 'Clés primaires soulignées'}
            </span>
          </div>
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-3 text-sm"
            dir="ltr"
          >
            {RA_SCHEMA_TABLES.map((table) => (
              <div key={table.name} className="leading-relaxed">
                <span className="font-mono font-bold text-slate-900">{table.name}</span>
                <span className="text-slate-400">(</span>
                {table.columns.map((col, idx) => (
                  <React.Fragment key={col.name}>
                    {idx > 0 && <span className="text-slate-400">, </span>}
                    <span
                      className={`font-mono text-[13px] ${
                        col.isKey
                          ? 'font-semibold text-slate-900 underline decoration-slate-400 underline-offset-4'
                          : 'text-slate-600'
                      }`}
                    >
                      {col.name}
                    </span>
                  </React.Fragment>
                ))}
                <span className="text-slate-400">)</span>
              </div>
            ))}
          </div>
        </section>

        {/* TAB 1: LEARN STEP-BY-STEP */}
        {activeTab === 'learn' && (
          <div className="space-y-12">
            {/* Hero Formula Sheet (Pure academic paper look) */}
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <p className="text-xs font-medium text-blue-700">
                    {isAr
                      ? 'القاعدة الأساسية: اكتب العبارة من الداخل إلى الخارج'
                      : 'Méthode : construire l’expression de l’intérieur vers l’extérieur'}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 text-balance">
                    {isAr ? featuredExample.titleAr : featuredExample.titleFr}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleLoadIntoSandbox(
                      "π_{NomF}(σ_{(VilleU='Londres' ∨ VilleU='Paris') ∧ Couleur='Rouge'}((F ⋈_{F.NF=PUF.NF} PUF) ⋈_{PUF.NU=U.NU} U ⋈_{PUF.NP=P.NP} P))"
                    )
                  }
                  className="text-sm font-semibold text-blue-700 hover:text-blue-800 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isAr ? 'تدرّب عليها في المحرر' : 'Ouvrir dans l’éditeur'}
                </button>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl px-5 py-7 sm:py-9 text-center text-slate-900 overflow-x-auto">
                <MathFormula
                  latex={USER_FEATURED_RA_LATEX}
                  displayMode
                  className="text-base sm:text-xl"
                />
              </div>

              <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-[70ch]">
                {isAr ? featuredExample.questionAr : featuredExample.questionFr}
              </p>
            </section>

            {/* 3-Step Progression (Clean hairline rows — zero rainbow boxes) */}
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 pb-3 border-b border-slate-200">
                {isAr
                  ? 'كيف تكتب هذه العبارة في 3 خطوات فقط؟'
                  : 'Comment écrire cette expression en 3 étapes ?'}
              </h2>
              <div className="divide-y divide-slate-200">
                {featuredExample.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
                  >
                    <div className="lg:col-span-5 flex items-start gap-3.5">
                      <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="space-y-1.5">
                        <h3 className="text-sm sm:text-[15px] font-bold text-slate-900">
                          {isAr ? step.titleAr : step.titleFr}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {isAr ? step.explanationAr : step.explanationFr}
                        </p>
                      </div>
                    </div>
                    <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 text-slate-900 overflow-x-auto">
                      <MathFormula latex={step.latex} displayMode className="text-sm sm:text-base" />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Parentheses Precedence Rule (Clean dual-coded contrast) */}
            <section className="space-y-4">
              <div className="space-y-1 max-w-2xl">
                <h2 className="text-lg font-bold text-slate-900">
                  {isAr
                    ? 'قاعدة الأقواس عند جمع (∨ أو) مع (∧ و)'
                    : 'Priorité des opérateurs : parenthéser ∨ avec ∧'}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {isAr
                    ? 'أولوية الرابط ∧ (و) أقوى من ∨ (أو)، تماماً مثل أولوية الضرب على الجمع. لذلك يجب وضع الأقواس حول شرطي المدينة.'
                    : 'L’opérateur ∧ (ET) est prioritaire sur ∨ (OU). Sans parenthèses, le résultat de la requête change complètement.'}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isAr ? 'كتابة صحيحة' : 'Forme correcte'}</span>
                  </div>
                  <div className="text-slate-900 overflow-x-auto">
                    <MathFormula
                      latex="(VilleU='Londres'\lor VilleU='Paris')\land Couleur='Rouge'"
                      displayMode={false}
                      className="text-xs sm:text-sm"
                    />
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700">
                    <XCircle className="w-4 h-4" />
                    <span>
                      {isAr
                        ? 'كتابة خاطئة (تُعيد كل مصانع لندن)'
                        : 'Forme incorrecte (accepte tout à Londres)'}
                    </span>
                  </div>
                  <div className="text-slate-900 overflow-x-auto">
                    <MathFormula
                      latex="VilleU='Londres'\lor VilleU='Paris'\land Couleur='Rouge'"
                      displayMode={false}
                      className="text-xs sm:text-sm"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Clean Textbook Reference Table (replaces cluttered card grid) */}
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">
                {isAr ? 'مرجع الرموز الأساسية' : 'Tableau des opérateurs essentiels'}
              </h2>
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-sm border-collapse min-w-[680px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="py-3 px-4 text-center w-20">{isAr ? 'الرمز' : 'Symbole'}</th>
                      <th className="py-3 px-4 text-start w-44">{isAr ? 'العملية' : 'Opérateur'}</th>
                      <th className="py-3 px-4 text-start">{isAr ? 'دورها' : 'Rôle'}</th>
                      <th className="py-3 px-4 text-start w-64">{isAr ? 'مثال' : 'Exemple'}</th>
                      <th className="py-3 px-4 text-start w-56">{isAr ? 'المقابل في SQL' : 'Équivalent SQL'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {RA_OPERATORS_GUIDE.map((op) => (
                      <tr key={op.symbol} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 text-center text-slate-900">
                          <MathFormula latex={op.latex} displayMode={false} className="text-base" />
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {isAr ? op.nameAr : op.nameFr}
                        </td>
                        <td className="py-3.5 px-4 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                          {isAr ? op.roleAr : op.roleFr}
                        </td>
                        <td className="py-3.5 px-4 text-slate-900 overflow-x-auto" dir="ltr">
                          <MathFormula
                            latex={op.exampleLatex}
                            displayMode={false}
                            className="text-xs sm:text-[13px]"
                          />
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600" dir="ltr">
                          {op.sqlHint}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: WORKED EXAMPLES (Calm 2-column textbook split) */}
        {activeTab === 'examples' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Clean Index List */}
            <aside className="lg:col-span-4 divide-y divide-slate-200 border-y border-slate-200">
              {RA_WORKED_EXAMPLES.map((ex, idx) => {
                const isSelected = ex.id === selectedExample.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setSelectedExampleId(ex.id);
                      setShowSqlInExample(false);
                    }}
                    className={`w-full text-start py-4 px-3 transition-colors cursor-pointer space-y-1 ${
                      isSelected
                        ? 'bg-blue-50/70 text-blue-900'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span className="font-semibold">0{idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{difficultyLabel(ex.difficulty)}</span>
                      {ex.featured && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-blue-700 font-medium">
                            {isAr ? 'النموذج المرجعي' : 'Référence'}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-semibold leading-snug">
                      {isAr ? ex.titleAr : ex.titleFr}
                    </p>
                  </button>
                );
              })}
            </aside>

            {/* Study Sheet */}
            <div className="lg:col-span-8 space-y-7">
              <div className="space-y-2 pb-5 border-b border-slate-200">
                <h2 className="text-xl font-bold text-slate-900">
                  {isAr ? selectedExample.titleAr : selectedExample.titleFr}
                </h2>
                <p dir="ltr" className="text-sm sm:text-[15px] text-slate-800 leading-relaxed">
                  {selectedExample.questionFr}
                </p>
                {isAr && (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {selectedExample.questionAr}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500">
                  {isAr ? 'الجواب النهائي:' : 'Expression finale :'}
                </p>
                <div className="bg-slate-50 border border-slate-200 rounded-2xl px-5 py-6 text-slate-900 overflow-x-auto">
                  <MathFormula
                    latex={selectedExample.finalLatex}
                    displayMode
                    className="text-base sm:text-lg"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-200">
                {selectedExample.steps.map((step, i) => (
                  <div key={i} className="py-4 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">
                        {isAr ? step.titleAr : step.titleFr}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {isAr ? step.explanationAr : step.explanationFr}
                    </p>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 overflow-x-auto">
                      <MathFormula latex={step.latex} displayMode className="text-sm" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowSqlInExample((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-700 hover:text-blue-700 border border-slate-300 hover:border-blue-300 bg-white px-4 py-2 rounded-xl transition-colors cursor-pointer"
                >
                  {showSqlInExample ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                  <span>
                    {showSqlInExample
                      ? isAr
                        ? 'إخفاء المكافئ بـ SQL'
                        : 'Masquer l’équivalent SQL'
                      : isAr
                      ? 'عرض المكافئ بلغة SQL'
                      : 'Voir l’équivalent SQL'}
                  </span>
                </button>

                {showSqlInExample && (
                  <pre
                    dir="ltr"
                    className="bg-slate-900 text-slate-100 rounded-xl p-4 text-xs sm:text-[13px] font-mono overflow-x-auto leading-relaxed"
                  >
                    {selectedExample.sqlEquivalent}
                  </pre>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: INTERACTIVE PRACTICE & LIVE FORMULA BUILDER */}
        {activeTab === 'practice' && (
          <div className="space-y-8">
            {/* Clean Exercise Segmented Row */}
            <div className="flex flex-wrap items-center gap-2 pb-5 border-b border-slate-200">
              {RA_PRACTICE_EXERCISES.map((ex, idx) => {
                const isSelected = ex.id === selectedExercise.id;
                const isSolved = solvedExerciseIds.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    data-testid={`ra-exercise-btn-${idx + 1}`}
                    onClick={() => handleSelectExercise(ex.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                      isSelected
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : isSolved
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isSolved && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                    <span>
                      {isAr ? `تمرين ${idx + 1}` : `Ex. ${idx + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Exercise Prompt */}
            <div className="space-y-2 max-w-3xl">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{difficultyLabel(selectedExercise.difficulty)}</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {isAr ? selectedExercise.titleAr : selectedExercise.titleFr}
              </h2>
              <p dir="ltr" className="text-sm sm:text-[15px] text-slate-800 leading-relaxed">
                {selectedExercise.promptFr}
              </p>
              {isAr && (
                <p className="text-sm text-slate-600 leading-relaxed">
                  {selectedExercise.promptAr}
                </p>
              )}
            </div>

            {/* Editor + Live Preview */}
            <div className="space-y-5">
              {/* Calm Scientific Symbol Keypad */}
              <div className="space-y-2.5">
                <p className="text-xs text-slate-500">
                  {isAr
                    ? 'اضغط على رمز لإدراجه، أو اكتب اختصارات مثل: pi · sigma · join · and · or'
                    : 'Cliquez pour insérer un opérateur, ou tapez : pi · sigma · join · and · or'}
                </p>
                <div className="flex flex-wrap gap-1.5" dir="ltr">
                  {RA_BUILDER_TOKENS.map((tok) => (
                    <button
                      key={tok.label}
                      type="button"
                      title={tok.titleAr}
                      onClick={() => insertToken(tok.insert)}
                      className="min-w-[38px] h-9 px-2.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 font-mono text-sm font-semibold transition-colors cursor-pointer"
                    >
                      {tok.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setExpressionInput('');
                      setCheckResult('idle');
                    }}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white hover:bg-rose-50 border border-slate-300 hover:border-rose-300 text-slate-600 hover:text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>{isAr ? 'مسح' : 'Effacer'}</span>
                  </button>
                </div>

                {/* Quick Table & Column Names */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-0.5" dir="ltr">
                  <span className="text-[11px] text-slate-400">
                    {isAr ? 'الجداول والحقول:' : 'Tables / attributs :'}
                  </span>
                  {['F', 'P', 'U', 'PUF', 'NF', 'NomF', 'NP', 'Couleur', 'NU', 'NomU', 'VilleU'].map(
                    (ident) => (
                      <button
                        key={ident}
                        type="button"
                        onClick={() => insertToken(ident)}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 font-mono text-xs transition-colors cursor-pointer"
                      >
                        {ident}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label
                    htmlFor="ra-builder-textarea"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {isAr ? 'عبارة الجبر العلائقي:' : 'Votre expression :'}
                  </label>
                  <textarea
                    id="ra-builder-textarea"
                    ref={inputRef}
                    data-testid="ra-builder-input"
                    dir="ltr"
                    rows={4}
                    value={expressionInput}
                    onChange={(e) => {
                      setExpressionInput(e.target.value);
                      setCheckResult('idle');
                    }}
                    placeholder="π_{NomF}(σ_{...}(F ⋈_{F.NF=PUF.NF} PUF))"
                    className="w-full rounded-xl bg-white border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none px-4 py-3 font-mono text-sm text-slate-900 placeholder:text-slate-400"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-700">
                    {isAr ? 'المعاينة الرياضية المباشرة:' : 'Aperçu mathématique :'}
                  </span>
                  <div className="min-h-[118px] rounded-xl bg-slate-50 border border-slate-200 px-4 py-5 flex items-center justify-center text-slate-900 overflow-x-auto">
                    {expressionInput.trim() ? (
                      <MathFormula
                        latex={expressionInput}
                        displayMode
                        boxed
                        className="text-base sm:text-lg"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">
                        {isAr
                          ? 'تظهر صيغتك هنا بشكل رياضي مؤطّر أثناء الكتابة.'
                          : 'Votre formule encadrée s’affiche ici en direct.'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  data-testid="ra-check-btn"
                  onClick={handleCheckPractice}
                  disabled={!expressionInput.trim()}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isAr ? 'تحقق من الإجابة' : 'Vérifier'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowHint((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Lightbulb className="w-4 h-4 text-slate-500" />
                  <span>{isAr ? 'تلميح' : 'Indice'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSolution((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  {showSolution ? (
                    <EyeOff className="w-4 h-4 text-slate-500" />
                  ) : (
                    <Eye className="w-4 h-4 text-slate-500" />
                  )}
                  <span>{isAr ? 'الحل النموذجي' : 'Solution'}</span>
                </button>
              </div>

              {/* Feedback */}
              {checkResult === 'correct' && (
                <div
                  data-testid="ra-feedback-correct"
                  className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>
                      {isAr
                        ? 'إجابة صحيحة تماماً ومطابقة للنموذج.'
                        : 'Exact ! Votre expression est correcte.'}
                    </span>
                  </div>
                  <div className="bg-white border border-emerald-200/80 rounded-xl p-4 text-slate-900 overflow-x-auto">
                    <MathFormula latex={selectedExercise.solutionLatex} displayMode />
                  </div>
                </div>
              )}

              {checkResult === 'wrong' && (
                <div
                  data-testid="ra-feedback-wrong"
                  className="rounded-2xl bg-rose-50 border border-rose-200 p-5 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
                    <XCircle className="w-5 h-5 shrink-0" />
                    <span>
                      {isAr
                        ? 'تحتاج إلى مراجعة بسيطة. تحقق من الربط والأقواس.'
                        : 'Pas encore exact — vérifiez les jointures et les parenthèses.'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-rose-900/85">
                    {isAr ? selectedExercise.hintAr : selectedExercise.hintFr}
                  </p>
                </div>
              )}

              {showHint && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-950 leading-relaxed">
                  <strong className="font-semibold">{isAr ? 'تلميح:' : 'Indice :'}</strong>{' '}
                  {isAr ? selectedExercise.hintAr : selectedExercise.hintFr}
                </div>
              )}

              {showSolution && (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-4">
                  <p className="text-xs font-semibold text-slate-600">
                    {isAr ? 'الحل النموذجي بخطواته:' : 'Solution détaillée :'}
                  </p>
                  <div className="bg-white border border-slate-200 rounded-xl p-4 text-slate-900 overflow-x-auto">
                    <MathFormula latex={selectedExercise.solutionLatex} displayMode />
                  </div>
                  <div className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                    {selectedExercise.steps.map((s, idx) => (
                      <p key={idx}>
                        <strong className="text-slate-900">
                          {isAr ? s.titleAr : s.titleFr}:{' '}
                        </strong>
                        {isAr ? s.explanationAr : s.explanationFr}
                      </p>
                    ))}
                  </div>
                  <pre
                    dir="ltr"
                    className="bg-slate-900 text-slate-100 rounded-xl p-4 text-xs font-mono overflow-x-auto"
                  >
                    {selectedExercise.sqlEquivalent}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
