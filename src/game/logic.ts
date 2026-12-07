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
  /** Number of waves in one difficulty stage. */
  stageEvery: number;
  /** Interval multiplier applied when entering each new stage. */
  stageBoost: number;
}

export const RHYTHM: RhythmConfig = {
  baseInterval: 1400,
  minInterval: 520,
  speedUp: 0.92,
  firstDelay: 1800,
  stageEvery: 8,
  stageBoost: 0.88,
};

/** A named difficulty step; later stages tighten the interval and the windows. */
export interface RhythmStage {
  index: number;
  name: string;
  /** Extra speed factor applied to the interval at this stage. */
  tempo: number;
  /** Multiplier for the perfect and good timing windows at this stage. */
  windowScale: number;
}

const STAGE_NAMES = ['Прилив', 'Отлив', 'Зыбь', 'Шторм'];

export function stageFor(index: number, config: RhythmConfig = RHYTHM): RhythmStage {
  const stageIndex = Math.max(0, Math.floor(index / config.stageEvery));
  return {
    index: stageIndex,
    name: STAGE_NAMES[Math.min(stageIndex, STAGE_NAMES.length - 1)],
    tempo: Math.pow(config.stageBoost, stageIndex),
    windowScale: Math.max(0.6, Math.pow(0.94, stageIndex)),
  };
}

/** Timing windows (ms) around the hit time that count as a successful tap. */
export function windowsFor(index: number, config: RhythmConfig = RHYTHM): {
  perfect: number;
  good: number;
} {
  const scale = stageFor(index, config).windowScale;
  return {
    perfect: Math.round(PERFECT_WINDOW * scale),
    good: Math.round(GOOD_WINDOW * scale),
  };
}

/** Windows (ms) around the hit time that count as a successful tap. */
export const PERFECT_WINDOW = 90;
export const GOOD_WINDOW = 220;

export function judgementFor(offsetMs: number): Judgement {
  return judgementForWave(offsetMs, 0);
}

/** Judgement using the tightened windows of the given wave's stage. */
export function judgementForWave(offsetMs: number, index: number): Judgement {
  const abs = Math.abs(offsetMs);
  const windows = windowsFor(index);
  if (abs <= windows.perfect) return 'perfect';
  if (abs <= windows.good) return 'good';
  return 'miss';
}

export function intervalFor(index: number, config: RhythmConfig = RHYTHM): number {
  const interval =
    config.baseInterval *
    Math.pow(config.speedUp, index) *
    stageFor(index, config).tempo;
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

/**
 * Progress 0..1 of a wave travelling from the sun at the top down to the shore
 * line at `nowMs`. 0 = just spawned at the top edge, 1 = reached the line.
 */
export function waveProgress(hitTime: number, nowMs: number, interval: number): number {
  if (interval <= 0) return 0;
  const progress = (nowMs - (hitTime - interval)) / interval;
  return Math.min(1, Math.max(0, progress));
}

/** Spawn lead time (ms) before the hit time a wave needs to reach the line. */
export function spawnLead(index: number, config: RhythmConfig = RHYTHM): number {
  return intervalFor(index, config);
}

/** Does the wave at `nowMs` count as already lost (passed the good window)? */
export function isWaveMissed(hitTime: number, nowMs: number, index = 0): boolean {
  return nowMs > hitTime + windowsFor(index).good;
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

/** 0..1 speed ramp factor: 0 at natural interval, 1 at minimum interval. */
export function tempoFor(index: number, config: RhythmConfig = RHYTHM): number {
  const span = config.baseInterval - config.minInterval;
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, (config.baseInterval - intervalFor(index, config)) / span));
}

/** Real speed relative to the start: 1 (100%) at the natural interval, above 1 as it accelerates. */
export function speedFor(index: number, config: RhythmConfig = RHYTHM): number {
  return config.baseInterval / intervalFor(index, config);
}

/**
 * Number of splash droplets a successful tap throws. Grows with the real
 * speed of the run so bursts get denser as the surf accelerates.
 */
export const MIN_SPLASH_DROPS = 10;
export const MAX_SPLASH_DROPS = 22;

export function splashDropsFor(index: number, config: RhythmConfig = RHYTHM): number {
  const speed = speedFor(index, config);
  const extra = Math.round((speed - 1) * 18);
  return Math.min(MAX_SPLASH_DROPS, MIN_SPLASH_DROPS + Math.max(0, extra));
}

/** Key under which the personal best score is kept in localStorage. */
export const BEST_SCORE_KEY = 'tide-tap:best-score';

/** Parses a stored best score into a non-negative integer, ignoring junk. */
export function parseBestScore(raw: string | null): number {
  if (!raw) return 0;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** 0..1 intensity of the speed ramp, used for visuals. */
export function intensityFor(index: number, count: number = WAVES_PER_RUN): number {
  if (count <= 1) return 0;
  return Math.min(1, Math.max(0, index / (count - 1)));
}
