import { describe, expect, it } from 'vitest';
import {
  buildWaves,
  GOOD_WINDOW,
  intensityFor,
  intervalFor,
  isWaveMissed,
  judgementFor,
  MAX_TIDE,
  PERFECT_WINDOW,
  RHYTHM,
  scoreFor,
  tideAfter,
  waveProgress,
} from './logic';

describe('judgementFor', () => {
  it('classifies perfect taps', () => {
    expect(judgementFor(0)).toBe('perfect');
    expect(judgementFor(PERFECT_WINDOW)).toBe('perfect');
    expect(judgementFor(-PERFECT_WINDOW)).toBe('perfect');
  });

  it('classifies good taps', () => {
    expect(judgementFor(PERFECT_WINDOW + 1)).toBe('good');
    expect(judgementFor(-GOOD_WINDOW)).toBe('good');
  });

  it('classifies misses', () => {
    expect(judgementFor(GOOD_WINDOW + 1)).toBe('miss');
    expect(judgementFor(-(GOOD_WINDOW + 1))).toBe('miss');
  });
});

describe('intervalFor', () => {
  it('speeds up but never below the minimum', () => {
    expect(intervalFor(0)).toBe(RHYTHM.baseInterval);
    expect(intervalFor(5)).toBeLessThan(intervalFor(0));
    expect(intervalFor(999)).toBe(RHYTHM.minInterval);
  });
});

describe('buildWaves', () => {
  it('creates waves with increasing speed', () => {
    const waves = buildWaves(3);
    expect(waves).toHaveLength(3);
    const firstGap = waves[1].hitTime - waves[0].hitTime;
    const secondGap = waves[2].hitTime - waves[1].hitTime;
    expect(secondGap).toBeLessThan(firstGap);
  });
});

describe('waveProgress', () => {
  it('is clamped between 0 and 1', () => {
    expect(waveProgress(1000, 0, 500)).toBe(0);
    expect(waveProgress(1000, 500, 500)).toBe(0);
    expect(waveProgress(1000, 1000, 500)).toBe(1);
    expect(waveProgress(1000, 5000, 500)).toBe(1);
  });
});

describe('isWaveMissed', () => {
  it('misses only after the good window', () => {
    expect(isWaveMissed(1000, 1000 + GOOD_WINDOW)).toBe(false);
    expect(isWaveMissed(1000, 1000 + GOOD_WINDOW + 1)).toBe(true);
  });
});

describe('scoreFor', () => {
  it('builds combo and multiplier', () => {
    expect(scoreFor('perfect', 0)).toEqual({
      combo: 1,
      multiplier: 1,
      gained: 100,
      label: 'Идеально!',
    });
    expect(scoreFor('good', 0).gained).toBe(50);
    const atFive = scoreFor('perfect', 5);
    expect(atFive.multiplier).toBe(2);
    expect(atFive.gained).toBe(200);
  });

  it('resets combo on miss', () => {
    expect(scoreFor('miss', 9)).toEqual({
      combo: 0,
      multiplier: 1,
      gained: 0,
      label: 'Промах',
    });
  });
});

describe('tideAfter', () => {
  it('perfect holds tide, miss drains harder than good', () => {
    expect(tideAfter(MAX_TIDE, 'perfect')).toBe(MAX_TIDE);
    const afterGood = tideAfter(MAX_TIDE, 'good');
    const afterMiss = tideAfter(MAX_TIDE, 'miss');
    expect(afterGood).toBeGreaterThan(afterMiss);
  });

  it('never goes below zero', () => {
    expect(tideAfter(5, 'miss')).toBe(0);
  });
});

describe('intensityFor', () => {
  it('ramps from 0 to 1', () => {
    expect(intensityFor(0, 10)).toBe(0);
    expect(intensityFor(9, 10)).toBe(1);
    expect(intensityFor(20, 10)).toBe(1);
  });
});
