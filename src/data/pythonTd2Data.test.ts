import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PYTHON_TD2_EXERCISES,
  TD2_PHASE_ORDER,
  normalizeAiTdExercises,
} from './pythonTd2Data.ts';

test('all real TD2_Python.pdf exercises include professor solution first and an alternative method second', () => {
  assert.equal(PYTHON_TD2_EXERCISES.length, 5, 'must cover all 5 exercises from TD2_Python.pdf (incl. page 2)');
  const validPhases = new Set(TD2_PHASE_ORDER);
  const seenIds = new Set<string>();

  for (const ex of PYTHON_TD2_EXERCISES) {
    assert.ok(!seenIds.has(ex.id), `duplicate ex id ${ex.id}`);
    seenIds.add(ex.id);
    assert.equal(ex.methods.length, 2, `${ex.id} must have 2 solution methods (professor/PDF + alternative)`);

    // Exercises 1-4 must place the professor's exact td2 correction.py solution first
    if (ex.number <= 4) {
      assert.equal(ex.methods[0].isProfessorSolution, true, `${ex.id} method 1 must be professor solution`);
      assert.equal(ex.methods[1].isProfessorSolution, false, `${ex.id} method 2 must be alternative`);
    }

    for (const m of ex.methods) {
      assert.ok(!seenIds.has(m.id), `duplicate method id ${m.id}`);
      seenIds.add(m.id);
      assert.ok(m.codeLines.length > 0, `${m.id} must have codeLines`);
      assert.ok(m.steps.length >= 5, `${m.id} must have >= 5 animated steps`);
      assert.ok(
        Array.isArray(m.suggestedQuestionsAr) && m.suggestedQuestionsAr.length >= 3,
        `${m.id} must have >= 3 suggestedQuestionsAr for the AI professor chat`,
      );

      // Every method video must start with problem -> analysis -> strategy and end with summary
      assert.equal(m.steps[0].phase, 'problem', `${m.id} must start with problem`);
      assert.equal(m.steps[1].phase, 'analysis', `${m.id} must follow with analysis`);
      assert.equal(m.steps[2].phase, 'strategy', `${m.id} must explain strategy`);
      assert.equal(m.steps[m.steps.length - 1].phase, 'summary', `${m.id} must end with summary`);

      for (const s of m.steps) {
        assert.ok(validPhases.has(s.phase), `invalid phase ${s.phase}`);
        assert.ok(s.durationMs >= 1500, `${m.id} step duration too short`);
        assert.ok(s.visibleLines <= m.codeLines.length, `${m.id} visibleLines out of bounds`);
        assert.ok(
          typeof s.speechTextAr === 'string' && s.speechTextAr.trim().length >= 15,
          `${m.id} step (${s.phase}) must include Arabic Fusha speechTextAr`,
        );
        assert.ok(
          !/[A-Za-z\[\]{}<>*=_]/.test(s.speechTextAr),
          `${m.id} speechTextAr must stay pure Arabic without raw code/English tokens: ${s.speechTextAr}`,
        );
        if (s.phase === 'code' || s.phase === 'trace') {
          assert.ok(
            typeof s.whyAr === 'string' && s.whyAr.trim().length >= 10,
            `${m.id} ${s.phase} step must explain WHY (${s.badgeAr})`,
          );
          assert.ok(
            Array.isArray(s.whatIfsAr) && s.whatIfsAr.length >= 1,
            `${m.id} ${s.phase} step must include at least one What-if possibility (${s.badgeAr})`,
          );
        }
      }
    }
  }

  // Spot check verbatim professor code fragments from td2 correction.py
  assert.ok(PYTHON_TD2_EXERCISES[0].methods[0].codeLines.join('\n').includes('def my_function(s):'));
  assert.ok(PYTHON_TD2_EXERCISES[1].methods[0].codeLines.join('\n').includes('def InsertEtoile(ch):'));
  assert.ok(PYTHON_TD2_EXERCISES[2].methods[0].codeLines.join('\n').includes('def isValid(login, email):'));
  assert.ok(PYTHON_TD2_EXERCISES[2].methods[0].codeLines.join('\n').includes('connexion avec succees'));
  assert.ok(PYTHON_TD2_EXERCISES[3].methods[0].codeLines.join('\n').includes('def saisieNotes():'));
  assert.ok(PYTHON_TD2_EXERCISES[4].methods[0].codeLines.join('\n').includes('filter(lambda'));
});

test('normalizeAiTdExercises sanitizes AI-generated TD 2 video payloads safely', () => {
  const normalized = normalizeAiTdExercises(
    [
      {
        number: 1,
        titleAr: 'اختبار',
        statementAr: 'مطلب',
        methods: [
          {
            methodNum: 1,
            titleAr: 'حلقة',
            codeLines: ['x = 1', 'print(x)'],
            steps: [
              { phase: 'problem', headlineAr: 'المطلب', visibleLines: 0, sfx: 'whoosh' },
              { phase: 'unknown', headlineAr: 'تتبع', visibleLines: 99, sfx: 'bad_sfx', output: '1', durationMs: 200 },
            ],
          },
        ],
      },
    ],
    'TD2_Python.pdf',
  );
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].sourceTitle, 'TD2_Python.pdf');
  assert.equal(normalized[0].methods[0].steps[1].phase, 'trace');
  assert.equal(normalized[0].methods[0].steps[1].sfx, 'step');
  assert.equal(normalized[0].methods[0].steps[1].visibleLines, 2);
  assert.equal(normalized[0].methods[0].steps[1].durationMs, 1500);
});
