import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PYTHON_TRACKS,
  PYTHON_ANIMATED_LESSONS,
  MIN_LESSON_DURATION_MS,
  getPythonLessonsByTrack,
  getLessonTotalDurationMs,
  getLessonFrameOffsetsMs,
  formatVideoClock,
} from './pythonCourseData.ts';

describe('pythonCourseData', () => {
  it('contains all 6 core Python tracks and 37 unique animated lessons', () => {
    assert.equal(PYTHON_TRACKS.length, 6);
    assert.equal(PYTHON_ANIMATED_LESSONS.length, 37);

    const ids = new Set(PYTHON_ANIMATED_LESSONS.map((l) => l.id));
    assert.equal(ids.size, 37);
  });

  it('matches expected lesson counts per track', () => {
    assert.equal(getPythonLessonsByTrack('lists').length, 11);
    assert.equal(getPythonLessonsByTrack('strings').length, 8);
    assert.equal(getPythonLessonsByTrack('dicts').length, 6);
    assert.equal(getPythonLessonsByTrack('sets_tuples').length, 5);
    assert.equal(getPythonLessonsByTrack('control_flow').length, 4);
    assert.equal(getPythonLessonsByTrack('functions').length, 3);
  });

  it('guarantees every lesson runs at least 90 seconds with full Modern Standard Arabic phases', () => {
    for (const lesson of PYTHON_ANIMATED_LESSONS) {
      const totalMs = getLessonTotalDurationMs(lesson);
      assert.ok(
        totalMs >= MIN_LESSON_DURATION_MS,
        `${lesson.id} duration (${totalMs}ms) must be >= ${MIN_LESSON_DURATION_MS}ms`,
      );
      const phases = new Set(lesson.frames.map((f) => f.phase));
      for (const required of ['intro', 'setup', 'step', 'output', 'tip', 'check'] as const) {
        assert.ok(phases.has(required), `${lesson.id} missing phase ${required}`);
      }
      const offsets = getLessonFrameOffsetsMs(lesson);
      assert.equal(offsets.length, lesson.frames.length);
      assert.equal(offsets[0], 0);
      assert.ok(lesson.frames[0].captionAr.length >= 60, `${lesson.id} intro must be rich Arabic`);
    }
  });

  it('ensures every lesson has valid code lines, animation frames, and final output', () => {
    for (const lesson of PYTHON_ANIMATED_LESSONS) {
      assert.ok(lesson.codeLines.length >= 2, `${lesson.id} needs >=2 code lines`);
      assert.ok(lesson.frames.length >= 6, `${lesson.id} needs >=6 video scenes`);
      const lastFrame = lesson.frames[lesson.frames.length - 1];
      assert.ok(
        typeof lastFrame.output === 'string' && lastFrame.output.length > 0,
        `${lesson.id} final frame must expose output`,
      );
      for (const frame of lesson.frames) {
        assert.ok(frame.visibleLines >= 1 && frame.visibleLines <= lesson.codeLines.length);
        assert.ok(frame.activeLine >= 1 && frame.activeLine <= lesson.codeLines.length);
        assert.ok(frame.captionAr.length > 0 && frame.captionFr.length > 0);
      }
    }
    assert.equal(formatVideoClock(0), '00:00');
    assert.equal(formatVideoClock(96_000), '01:36');
    assert.equal(formatVideoClock(116_500), '01:56');
  });
});
