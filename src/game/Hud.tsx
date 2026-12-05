import { speedFor, stageFor, WAVES_PER_RUN } from './logic';
import { useGameStore } from './store';

export function Hud() {
  const score = useGameStore((s) => s.score);
  const combo = useGameStore((s) => s.combo);
  const multiplier = useGameStore((s) => s.multiplier);
  const waveIndex = useGameStore((s) => s.waveIndex);
  const stage = stageFor(waveIndex);
  const speed = speedFor(waveIndex);

  return (
    <div className="hud">
      <div className="hud__stat">
        <span className="hud__label">Очки</span>
        <span className="hud__value" data-testid="score">
          {score}
        </span>
      </div>
      <div className="hud__stat hud__stat--center">
        <span className="hud__label">Волна</span>
        <span className="hud__value">
          {Math.min(waveIndex, WAVES_PER_RUN)}/{WAVES_PER_RUN}
        </span>
        <span className="hud__stage" data-testid="stage">
          {stage.name} · темп {Math.round(speed * 100)}%
        </span>
      </div>
      <div className="hud__stat">
        <span className="hud__label">Комбо</span>
        <span className="hud__value" data-testid="combo">
          {combo}
          {multiplier > 1 && <em> x{multiplier}</em>}
        </span>
      </div>
    </div>
  );
}
