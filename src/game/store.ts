import { create } from 'zustand';
import { loadBestScore, saveBestScore } from './bestScore';
import {
  buildWaves,
  intervalFor,
  isWaveMissed,
  judgementForWave,
  stageFor,
  MAX_TIDE,
  scoreFor,
  tideAfter,
  WAVES_PER_RUN,
  type Judgement,
  type RhythmStage,
  type Wave,
} from './logic';

export type Phase = 'ready' | 'playing' | 'won' | 'lost';

export interface LastHit {
  judgement: Judgement;
  gained: number;
  multiplier: number;
  label: string;
  /** Elapsed time (ms since run start) when the tap landed. */
  at: number;
}

interface GameState {
  phase: Phase;
  waves: Wave[];
  waveIndex: number;
  startedAt: number;
  now: number;
  score: number;
  combo: number;
  bestCombo: number;
  bestScore: number;
  newRecord: boolean;
  multiplier: number;
  tide: number;
  lastHit: LastHit | null;
  splashId: number;
  start: (now: number) => void;
  reset: () => void;
  tick: (now: number) => void;
  tap: (now: number) => void;
}

const initialState = {
  phase: 'ready' as Phase,
  waves: [] as Wave[],
  waveIndex: 0,
  startedAt: 0,
  now: 0,
  score: 0,
  combo: 0,
  bestCombo: 0,
  bestScore: 0,
  newRecord: false,
  multiplier: 1,
  tide: MAX_TIDE,
  lastHit: null as LastHit | null,
  splashId: 0,
};

function registerMiss(state: GameState): Partial<GameState> {
  const tide = tideAfter(state.tide, 'miss');
  const result = scoreFor('miss', state.combo);
  return {
    combo: result.combo,
    multiplier: result.multiplier,
    tide,
    lastHit: {
      judgement: 'miss',
      gained: 0,
      multiplier: result.multiplier,
      label: result.label,
      at: state.waves[state.waveIndex]?.hitTime ?? 0,
    },
    waveIndex: state.waveIndex + 1,
    phase: tide <= 0 ? 'lost' : state.phase,
  };
}

/** Records the finished run's score as the personal best when it beats the old one. */
function concludeRun(state: GameState): Partial<GameState> {
  if (state.score > state.bestScore) {
    saveBestScore(state.score);
    return { bestScore: state.score, newRecord: true };
  }
  return { newRecord: false };
}

export const useGameStore = create<GameState>((set) => ({
  ...initialState,
  bestScore: loadBestScore(),

  start: (now) =>
    set((state) => ({
      ...initialState,
      bestScore: state.bestScore,
      phase: 'playing',
      waves: buildWaves(WAVES_PER_RUN),
      startedAt: now,
      now,
    })),

  reset: () => set((state) => ({ ...initialState, bestScore: state.bestScore })),

  tick: (now) =>
    set((state) => {
      if (state.phase !== 'playing') return {};
      const elapsed = now - state.startedAt;
      let index = state.waveIndex;
      let patch: Partial<GameState> = { now };
      while (
        index < state.waves.length &&
        isWaveMissed(state.waves[index].hitTime, elapsed, index)
      ) {
        const next = registerMiss({ ...state, ...patch, waveIndex: index });
        patch = { ...patch, ...next };
        index += 1;
        if (patch.phase === 'lost') break;
      }
      if (index >= state.waves.length && patch.phase !== 'lost') {
        patch.phase = 'won';
      }
      if (patch.phase === 'won' || patch.phase === 'lost') {
        patch = { ...patch, ...concludeRun({ ...state, ...patch }) };
      }
      return patch;
    }),

  tap: (now) =>
    set((state) => {
      if (state.phase !== 'playing') return {};
      const wave = state.waves[state.waveIndex];
      if (!wave) return {};
      const elapsed = now - state.startedAt;
      const offset = elapsed - wave.hitTime;
      const judgement = judgementForWave(offset, state.waveIndex);
      const result = scoreFor(judgement, state.combo);
      const tide = tideAfter(state.tide, judgement);
      const nextIndex = state.waveIndex + 1;
      const isLast = nextIndex >= state.waves.length;
      const nextPhase: Phase = tide <= 0 ? 'lost' : isLast ? 'won' : state.phase;
      const patch: Partial<GameState> = {
        score: state.score + result.gained,
        combo: result.combo,
        bestCombo: Math.max(state.bestCombo, result.combo),
        multiplier: result.multiplier,
        tide,
        lastHit: {
          judgement,
          gained: result.gained,
          multiplier: result.multiplier,
          label: result.label,
          at: elapsed,
        },
        waveIndex: nextIndex,
        splashId: state.splashId + 1,
        phase: nextPhase,
      };
      if (nextPhase === 'won' || nextPhase === 'lost') {
        return { ...patch, ...concludeRun({ ...state, ...patch }) };
      }
      return patch;
    }),
}));

export function currentInterval(state: GameState): number {
  return intervalFor(state.waveIndex);
}

/** Difficulty stage of the wave the player is currently facing. */
export function currentStage(state: GameState): RhythmStage {
  return stageFor(state.waveIndex);
}

/** How long (ms) the tap flash and score popup stay visible. */
export const HIT_FLASH_MS = 550;

/** True while the last tap should still be shown to the player. */
export function isHitFresh(state: GameState): boolean {
  return !!state.lastHit && state.now - state.startedAt - state.lastHit.at < HIT_FLASH_MS;
}
