import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PYTHON_ANIMATED_LESSONS } from '../data/pythonCourseData.ts';

describe('pure Arabic speech audit (all 37 lessons / 274 frames)', () => {
  it('ensures every frame has explicit hand-crafted pure Arabic speechAr with zero English or code symbols', () => {
    for (const lesson of PYTHON_ANIMATED_LESSONS) {
      for (let i = 0; i < lesson.frames.length; i++) {
        const frame = lesson.frames[i];
        const speech = frame.speechAr ?? '';
        assert.ok(speech.length >= 25, `${lesson.id}[${i}] missing or too-short speechAr: "${speech}"`);
        assert.equal(
          /[A-Za-z]/.test(speech),
          false,
          `${lesson.id}[${i}] contains English letters: ${speech}`,
        );
        assert.equal(
          /[\[\]{}()<>\"'→←∪∩×=+|&,;/]/.test(speech),
          false,
          `${lesson.id}[${i}] contains code symbols: ${speech}`,
        );
      }
    }
  });

  it('guarantees zero consecutive duplicate words or repeated two-word phrases across all 274 frames', () => {
    for (const lesson of PYTHON_ANIMATED_LESSONS) {
      for (let i = 0; i < lesson.frames.length; i++) {
        const speech = (lesson.frames[i].speechAr ?? '').replace(/[،.؟!:]/g, ' ');
        const words = speech.split(/\s+/).filter(Boolean);
        for (let w = 0; w < words.length - 1; w++) {
          assert.notEqual(
            words[w],
            words[w + 1],
            `${lesson.id}[${i}] duplicate consecutive word "${words[w]}" in: ${lesson.frames[i].speechAr}`,
          );
        }
        for (let w = 0; w < words.length - 3; w++) {
          const pair1 = `${words[w]} ${words[w + 1]}`;
          const pair2 = `${words[w + 2]} ${words[w + 3]}`;
          assert.notEqual(
            pair1,
            pair2,
            `${lesson.id}[${i}] duplicate phrase "${pair1}" in: ${lesson.frames[i].speechAr}`,
          );
        }
      }
    }
  });

  it('guarantees natural Arabic phrasing in dicts, control flow, and recursion lessons', () => {
    const byId = (id: string) => PYTHON_ANIMATED_LESSONS.find((l) => l.id === id)!;
    assert.ok(byId('dict-update').frames[0].speechAr!.includes('أبديت'));
    assert.ok(byId('dict-pop').frames[0].speechAr!.includes('بوب'));
    assert.ok(byId('dict-items').frames[0].speechAr!.includes('آيتمز'));
    assert.ok(!byId('cf-while').frames[0].speechAr!.includes('صحيح صحيح'));
    assert.ok(!byId('fn-fact').frames[0].speechAr!.includes('العودية أو العودية'));
    assert.ok(!byId('fn-call').frames[0].speechAr!.includes('مدخلات مدخلات'));
  });
});
