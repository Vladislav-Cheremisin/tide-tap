export type Judgement = 'perfect' | 'good' | 'miss';

export interface Wave {
  id: number;
  /** Time in ms (relative to run start) when the wave touches the shore line. */
  hitTime: number;
}

export interface RhythmConfig {
  baseInterval: number;
  minInterval: number;
  speedUp: number;
  firstDelay: number;
}

export const RHYTHM: RhythmConfig = {
  baseInterval: 1400,
  minInterval: 520,
  speedUp: 0.92,
  firstDelay: 1800,
};

/** Windows (ms) around the hit time that count as a successful tap. */
export const PERFECT_WINDOW = 90;
export const GOOD_WINDOW = 220;

export function judgementFor(offsetMs: number): Judgement {
  const abs = Math.abs(offsetMs);
  if (abs <= PERFECT_WINDOW) return 'perfect';
  if (abs <= GOOD_WINDOW) return 'good';
  return 'miss';
}

export function intervalFor(index: number, config: RhythmConfig = RHYTHM): number {
  const interval = config.baseInterval * Math.pow(config.speedUp, index);
  return Math.max(config.minInterval, Math.round(interval));
}

/** Builds the full timeline of waves for a run. */
export function buildWaves(count: number, config: RhythmConfig = RHYTHM): Wave[] {
  const waves: Wave[] = [];
  let time = config.firstDelay;
  for (let i = 0; i < count; i += 1) {
    waves.push({ id: i, hitTime: time });
    time += intervalFor(i, config);
  }
  return waves;
}

/** Progress 0..1 of a wave approaching the shore line at `nowMs`. */
export function waveProgress(hitTime: number, nowMs: number, interval: number): number {
  if (interval <= 0) return 0;
  const progress = 1 - (hitTime - nowMs) / interval;
  return Math.min(1, Math.max(0, progress));
}

/** Does the wave at `nowMs` count as already lost (passed the good window)? */
export function isWaveMissed(hitTime: number, nowMs: number): boolean {
  return nowMs > hitTime + GOOD_WINDOW;
}

export interface ComboResult {
  combo: number;
  multiplier: number;
  gained: number;
  label: string;
}

export function scoreFor(judgement: Judgement, comboBefore: number): ComboResult {
  if (judgement === 'miss') {
    return { combo: 0, multiplier: 1, gained: 0, label: 'Промах' };
  }
  const combo = comboBefore + 1;
  const multiplier = 1 + Math.floor(comboBefore / 5);
  const base = judgement === 'perfect' ? 100 : 50;
  const label = judgement === 'perfect' ? 'Идеально!' : 'Хорошо';
  return { combo, multiplier, gained: base * multiplier, label };
}

/** Tide strip health: perfect holds, good chips a little, miss eats more. */
export const MAX_TIDE = 100;
export const TIDE_GOOD_COST = 4;
export const TIDE_MISS_COST = 16;

export function tideAfter(current: number, judgement: Judgement): number {
  if (judgement === 'perfect') return current;
  const cost = judgement === 'good' ? TIDE_GOOD_COST : TIDE_MISS_COST;
  return Math.max(0, current - cost);
}

/** Waves needed to clear one run. */
export const WAVES_PER_RUN = 32;

/** 0..1 intensity of the speed ramp, used for visuals. */
export function intensityFor(index: number, count: number = WAVES_PER_RUN): number {
  if (count <= 1) return 0;
  return Math.min(1, Math.max(0, index / (count - 1)));
}
