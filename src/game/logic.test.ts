import { describe, expect, it } from 'vitest';
import {
  buildWaves,
  GOOD_WINDOW,
  intensityFor,
  intervalFor,
  parseBestScore,
  isWaveMissed,
  judgementFor,
  judgementForWave,
  MAX_SPLASH_DROPS,
  MAX_TIDE,
  MIN_SPLASH_DROPS,
  PERFECT_WINDOW,
  RHYTHM,
  scoreFor,
  speedFor,
  splashDropsFor,
  stageFor,
  windowsFor,
  tempoFor,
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

  it('keeps tightening across the whole run instead of flattening early', () => {
    const midInterval = intervalFor(16);
    const lateInterval = intervalFor(24);
    expect(lateInterval).toBeLessThan(midInterval);
    expect(lateInterval).toBeLessThan(intervalFor(0));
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

describe('stageFor', () => {
  it('groups waves into named stages that get faster', () => {
    expect(stageFor(0).name).toBe('Прилив');
    expect(stageFor(RHYTHM.stageEvery).index).toBe(1);
    expect(stageFor(RHYTHM.stageEvery).tempo).toBeLessThan(stageFor(0).tempo);
  });

  it('clamps to the last stage name', () => {
    expect(stageFor(9999).name).toBe('Шторм');
  });
});

describe('windowsFor', () => {
  it('tightens timing windows as stages progress', () => {
    const early = windowsFor(0);
    const late = windowsFor(RHYTHM.stageEvery * 2);
    expect(early.perfect).toBe(PERFECT_WINDOW);
    expect(late.perfect).toBeLessThan(early.perfect);
    expect(late.good).toBeLessThan(early.good);
  });
});

describe('judgementForWave', () => {
  it('rejects a tap that would be good in the first stage', () => {
    const offset = GOOD_WINDOW - 5;
    expect(judgementForWave(offset, 0)).toBe('good');
    expect(judgementForWave(offset, RHYTHM.stageEvery * 2)).toBe('miss');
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

describe('wave crossing the shore line', () => {
  it('reaches the line exactly at the hit time', () => {
    const hitTime = 1000;
    const interval = 500;
    expect(waveProgress(hitTime, hitTime, interval)).toBe(1);
    expect(waveProgress(hitTime, hitTime - interval, interval)).toBe(0);
    expect(waveProgress(hitTime, hitTime - interval / 2, interval)).toBeCloseTo(0.5);
  });

  it('counts a hit only inside the tolerance window, a miss outside', () => {
    const hitTime = 1000;
    const interval = 500;
    const window = windowsFor(0).good;

    const inside = waveProgress(hitTime, hitTime + window, interval);
    const justInside = waveProgress(hitTime, hitTime - window, interval);
    const outside = waveProgress(hitTime, hitTime + window + 1, interval);

    expect(inside).toBe(1);
    expect(justInside).toBeLessThan(1);
    expect(judgementForWave(window, 0)).not.toBe('miss');
    expect(judgementForWave(-window, 0)).not.toBe('miss');
    expect(judgementForWave(window + 1, 0)).toBe('miss');
    expect(judgementForWave(-(window + 1), 0)).toBe('miss');
    expect(outside).toBe(1);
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

  it('grows the multiplier every five combo steps', () => {
    expect(scoreFor('perfect', 4).multiplier).toBe(1);
    expect(scoreFor('perfect', 5).multiplier).toBe(2);
    expect(scoreFor('perfect', 9).multiplier).toBe(2);
    expect(scoreFor('perfect', 10).multiplier).toBe(3);
    expect(scoreFor('good', 10).gained).toBe(50 * 3);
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

describe('tempoFor', () => {
  it('rises from 0 up to 1 across the run', () => {
    expect(tempoFor(0)).toBe(0);
    expect(tempoFor(5)).toBeGreaterThan(tempoFor(0));
    expect(tempoFor(999)).toBe(1);
  });
});

describe('speedFor', () => {
  it('starts at 100% and grows above it on later waves', () => {
    expect(speedFor(0)).toBe(1);
    expect(speedFor(RHYTHM.stageEvery * 3)).toBeGreaterThan(speedFor(0));
    expect(speedFor(RHYTHM.stageEvery * 3)).toBeGreaterThan(
      speedFor(RHYTHM.stageEvery),
    );
  });
});

describe('splashDropsFor', () => {
  it('throws more droplets as the surf speeds up', () => {
    expect(splashDropsFor(0)).toBe(MIN_SPLASH_DROPS);
    expect(splashDropsFor(RHYTHM.stageEvery * 3)).toBeGreaterThan(
      splashDropsFor(0),
    );
    expect(splashDropsFor(9999)).toBe(MAX_SPLASH_DROPS);
  });
});

describe('parseBestScore', () => {
  it('reads a stored record and ignores junk', () => {
    expect(parseBestScore('520')).toBe(520);
    expect(parseBestScore(null)).toBe(0);
    expect(parseBestScore('')).toBe(0);
    expect(parseBestScore('abc')).toBe(0);
    expect(parseBestScore('-5')).toBe(0);
  });
});

describe('intensityFor', () => {
  it('ramps from 0 to 1', () => {
    expect(intensityFor(0, 10)).toBe(0);
    expect(intensityFor(9, 10)).toBe(1);
    expect(intensityFor(20, 10)).toBe(1);
  });
});
