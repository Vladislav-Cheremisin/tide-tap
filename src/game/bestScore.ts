import { BEST_SCORE_KEY, parseBestScore } from './logic';

export function loadBestScore(): number {
  try {
    return parseBestScore(localStorage.getItem(BEST_SCORE_KEY));
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    /* storage unavailable: keep the record for this session only */
  }
}
