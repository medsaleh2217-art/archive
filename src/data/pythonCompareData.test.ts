import test from 'node:test';
import assert from 'node:assert/strict';
import { PYTHON_COMPARE_LESSONS } from './pythonCompareData.ts';
import type { PythonSfxKind } from '../utils/pythonSfx.ts';

const VALID_SFX: Set<PythonSfxKind> = new Set([
  'step',
  'condTrue',
  'condFalse',
  'output',
  'stop',
  'whoosh',
  'summary',
  'complete',
]);

test('all Python comparison lessons have unique IDs and valid structure', () => {
  assert.ok(PYTHON_COMPARE_LESSONS.length >= 6);
  const seen = new Set<string>();

  for (const lesson of PYTHON_COMPARE_LESSONS) {
    assert.ok(lesson.id.length > 0);
    assert.ok(!seen.has(lesson.id), `duplicate lesson id: ${lesson.id}`);
    seen.add(lesson.id);

    assert.ok(lesson.cards.length >= 2, `${lesson.id} must have >= 2 cards`);
    assert.ok(lesson.steps.length >= 4, `${lesson.id} must have >= 4 steps`);

    const cardIds = new Set(lesson.cards.map((c) => c.id));

    for (const [idx, step] of lesson.steps.entries()) {
      assert.ok(step.durationMs > 0, `${lesson.id} step ${idx} must have positive duration`);
      assert.ok(VALID_SFX.has(step.sfx), `${lesson.id} step ${idx} invalid sfx: ${step.sfx}`);
      if (step.activeCardId) {
        assert.ok(cardIds.has(step.activeCardId), `${lesson.id} unknown activeCardId ${step.activeCardId}`);
      }
      for (const cardId of cardIds) {
        assert.ok(step.cards[cardId], `${lesson.id} step ${idx} missing card state ${cardId}`);
        assert.ok(Array.isArray(step.cards[cardId].outputs));
      }
    }

    const last = lesson.steps[lesson.steps.length - 1];
    const shown = new Set(last.showTakeawayIds ?? []);
    for (const cardId of cardIds) {
      assert.ok(shown.has(cardId), `${lesson.id} final step must reveal takeaway for ${cardId}`);
    }
  }
});

test('break vs continue vs pass outputs match exact Python semantics', () => {
  const cmpLoops = PYTHON_COMPARE_LESSONS.find((l) => l.id === 'cmp-loops');
  assert.ok(cmpLoops, 'cmp-loops must exist');
  const finalStep = cmpLoops.steps[cmpLoops.steps.length - 1];
  assert.deepEqual(finalStep.cards.break.outputs, ['1', '2']);
  assert.equal(finalStep.cards.break.statusTag, 'stopped');
  assert.deepEqual(finalStep.cards.continue.outputs, ['1', '2', '4', '5']);
  assert.deepEqual(finalStep.cards.pass.outputs, ['1', '2', '3', '4', '5']);
});
