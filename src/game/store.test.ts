import { beforeEach, describe, expect, it } from 'vitest';
import { BEST_SCORE_KEY, GOOD_WINDOW, MAX_TIDE, WAVES_PER_RUN } from './logic';
import { useGameStore } from './store';

const get = () => useGameStore.getState();

describe('game store', () => {
  beforeEach(() => {
    localStorage.clear();
    useGameStore.setState({ bestScore: 0, newRecord: false });
    get().reset();
  });

  it('starts in ready phase', () => {
    expect(get().phase).toBe('ready');
  });

  it('starts a run with full tide and waves', () => {
    get().start(1000);
    expect(get().phase).toBe('playing');
    expect(get().tide).toBe(MAX_TIDE);
    expect(get().waves).toHaveLength(WAVES_PER_RUN);
  });

  it('scores a perfect tap at the hit time', () => {
    get().start(1000);
    const hitTime = get().waves[0].hitTime;
    get().tap(1000 + hitTime);
    expect(get().score).toBe(100);
    expect(get().combo).toBe(1);
    expect(get().lastHit?.judgement).toBe('perfect');
  });

  it('awards points inside the window and none outside', () => {
    get().start(0);
    const hitTime = get().waves[0].hitTime;
    get().tap(hitTime + GOOD_WINDOW + 1);
    expect(get().score).toBe(0);
    expect(get().lastHit?.judgement).toBe('miss');
    expect(get().combo).toBe(0);
  });

  it('reports gained points immediately on tap', () => {
    get().start(0);
    get().tap(get().waves[0].hitTime);
    expect(get().lastHit).toMatchObject({ judgement: 'perfect', gained: 100 });
  });

  it('carries the multiplier into the last hit and bumps the splash', () => {
    get().start(0);
    for (let i = 0; i < 6; i += 1) {
      get().tap(get().startedAt + get().waves[i].hitTime);
    }
    expect(get().lastHit?.multiplier).toBe(2);
    expect(get().lastHit?.gained).toBe(200);
    expect(get().splashId).toBe(6);
  });

  it('gives the player a beat before the first wave', () => {
    get().start(0);
    expect(get().waves[0].hitTime).toBeGreaterThanOrEqual(1500);
  });

  it('awards good for a slightly late tap', () => {
    get().start(0);
    const hitTime = get().waves[0].hitTime;
    get().tap(hitTime + GOOD_WINDOW);
    expect(get().lastHit?.judgement).toBe('good');
  });

  it('misses auto-drain tide and advance waves', () => {
    get().start(0);
    const hitTime = get().waves[0].hitTime;
    get().tick(hitTime + GOOD_WINDOW + 1);
    expect(get().waveIndex).toBe(1);
    expect(get().tide).toBeLessThan(MAX_TIDE);
    expect(get().lastHit?.judgement).toBe('miss');
  });

  it('loses when tide reaches zero', () => {
    get().start(0);
    for (let i = 0; i < WAVES_PER_RUN; i += 1) {
      get().tick(get().waves[i].hitTime + GOOD_WINDOW + 1);
    }
    expect(get().phase).toBe('lost');
  });

  it('wins after clearing every wave', () => {
    get().start(0);
    for (let i = 0; i < WAVES_PER_RUN; i += 1) {
      get().tap(get().startedAt + get().waves[i].hitTime);
    }
    expect(get().phase).toBe('won');
    expect(get().bestCombo).toBe(WAVES_PER_RUN);
  });

  it('saves a new best score to localStorage on a winning run', () => {
    get().start(0);
    for (let i = 0; i < WAVES_PER_RUN; i += 1) {
      get().tap(get().startedAt + get().waves[i].hitTime);
    }
    expect(get().phase).toBe('won');
    expect(get().bestScore).toBe(get().score);
    expect(get().newRecord).toBe(true);
    expect(localStorage.getItem(BEST_SCORE_KEY)).toBe(String(get().score));
  });

  it('keeps the record when a later run scores less', () => {
    localStorage.setItem(BEST_SCORE_KEY, '5000');
    useGameStore.setState({ bestScore: 5000 });
    get().start(0);
    get().tap(0);
    for (let i = 0; i < WAVES_PER_RUN; i += 1) {
      get().tick(get().waves[i].hitTime + GOOD_WINDOW + 1);
    }
    expect(get().phase).toBe('lost');
    expect(get().bestScore).toBe(5000);
    expect(get().newRecord).toBe(false);
    expect(localStorage.getItem(BEST_SCORE_KEY)).toBe('5000');
  });

  it('reset returns to ready', () => {
    get().start(0);
    get().reset();
    expect(get().phase).toBe('ready');
    expect(get().score).toBe(0);
  });
});
