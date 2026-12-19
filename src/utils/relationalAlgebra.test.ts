import assert from 'node:assert/strict';
import test from 'node:test';
import {
  RA_PRACTICE_EXERCISES,
  RA_WORKED_EXAMPLES,
  USER_FEATURED_RA_LATEX,
  isAlgebraAnswerCorrect,
  isRelationalAlgebraText,
  looksLikeFormulaBlock,
  normalizeAlgebraForCompare,
  normalizeAlgebraToLatex,
} from './relationalAlgebra.ts';

test('detects relational algebra text from LaTeX, Unicode, and French/Arabic names', () => {
  assert.equal(isRelationalAlgebraText(USER_FEATURED_RA_LATEX), true);
  assert.equal(isRelationalAlgebraText("TD 02 : Algèbre relationnelle"), true);
  assert.equal(isRelationalAlgebraText("تمارين الجبر العلائقي"), true);
  assert.equal(isRelationalAlgebraText("π_{NomF}(σ_{VilleU='Paris'}(U))"), true);
  assert.equal(isRelationalAlgebraText("SELECT * FROM users WHERE id = 1"), false);
});

test('looksLikeFormulaBlock distinguishes bare formulas from prose', () => {
  assert.equal(looksLikeFormulaBlock(USER_FEATURED_RA_LATEX), true);
  assert.equal(looksLikeFormulaBlock("π_{NP}(P) - π_{NP}(PUF)"), true);
  assert.equal(looksLikeFormulaBlock("Donner les noms des fournisseurs"), false);
});

test('normalizeAlgebraToLatex converts Unicode and shorthand keywords safely', () => {
  const latex = normalizeAlgebraToLatex("pi_{NomF}(sigma_{VilleU='Londres' or VilleU='Paris' and Couleur='Rouge'}(F join PUF))", true);
  assert.ok(latex.startsWith('\\boxed{'));
  assert.ok(latex.includes('\\pi_{NomF}'));
  assert.ok(latex.includes('\\sigma_{'));
  assert.ok(latex.includes('\\lor'));
  assert.ok(latex.includes('\\land'));
  assert.ok(latex.includes('\\bowtie'));
});

test('normalizeAlgebraForCompare treats Unicode, LaTeX, spacing, and boxed identically', () => {
  const a = normalizeAlgebraForCompare(USER_FEATURED_RA_LATEX);
  const b = normalizeAlgebraForCompare(
    "π_{NomF}(σ_{(VilleU='Londres' ∨ VilleU='Paris') ∧ Couleur='Rouge'}((F ⋈_{F.NF=PUF.NF} PUF) ⋈_{PUF.NU=U.NU} U ⋈_{PUF.NP=P.NP} P))"
  );
  assert.equal(a, b);
});

test('practice exercises accept Unicode, LaTeX, and featured user formula variants', () => {
  const featuredPractice = RA_PRACTICE_EXERCISES.find((e) => e.id === 'prac-3-londres-paris-rouge');
  assert.ok(featuredPractice);
  assert.equal(isAlgebraAnswerCorrect(USER_FEATURED_RA_LATEX, featuredPractice.acceptedAnswers), true);
  assert.equal(
    isAlgebraAnswerCorrect(
      "pi_{NomF}(sigma_{(VilleU='Londres' or VilleU='Paris') and Couleur='Rouge'}((F join_{F.NF=PUF.NF} PUF) join_{PUF.NU=U.NU} U join_{PUF.NP=P.NP} P))",
      featuredPractice.acceptedAnswers
    ),
    true
  );
  // Missing parentheses changes meaning -> rejected
  assert.equal(
    isAlgebraAnswerCorrect(
      "π_{NomF}(σ_{VilleU='Londres' ∨ VilleU='Paris' ∧ Couleur='Rouge'}((F ⋈_{F.NF=PUF.NF} PUF) ⋈_{PUF.NU=U.NU} U ⋈_{PUF.NP=P.NP} P))",
      featuredPractice.acceptedAnswers
    ),
    false
  );
  assert.equal(RA_WORKED_EXAMPLES[0].finalLatex, USER_FEATURED_RA_LATEX);
});
