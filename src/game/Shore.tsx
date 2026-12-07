import { intervalFor, MAX_TIDE, speedFor, stageFor, waveProgress } from './logic';
import { Splash } from './Splash';
import { isHitFresh, useGameStore } from './store';

export function Shore() {
  const phase = useGameStore((s) => s.phase);
  const waves = useGameStore((s) => s.waves);
  const waveIndex = useGameStore((s) => s.waveIndex);
  const startedAt = useGameStore((s) => s.startedAt);
  const now = useGameStore((s) => s.now);
  const tide = useGameStore((s) => s.tide);
  const lastHit = useGameStore((s) => s.lastHit);
  const hitFresh = useGameStore(isHitFresh);

  const activeWave = phase === 'playing' ? waves[waveIndex] : undefined;
  const interval = intervalFor(waveIndex);
  const elapsed = now - startedAt;
  const progress =
    activeWave && phase === 'playing'
      ? waveProgress(activeWave.hitTime, elapsed, interval)
      : 0;

  const flash = lastHit && hitFresh ? lastHit : null;
  const tideRatio = tide / MAX_TIDE;
  const tempo = speedFor(waveIndex) - 1;
  const theme = stageFor(waveIndex).index;

  return (
    <div
      className="shore"
      data-testid="shore"
      data-theme={theme}
      data-tempo={tempo.toFixed(3)}
      style={{ '--tempo': tempo } as React.CSSProperties}
    >
      <div className="sky" />
      <div className="sun" />

      <div
        className="wave"
        data-testid="wave"
        data-progress={progress.toFixed(3)}
        style={{
          top: `${progress * 100}%`,
          opacity: phase === 'playing' ? 1 : 0,
        }}
      >
        <div className="wave-crest" />
      </div>

      <div className="shoreline-effect">
        <Splash />
      </div>

      {flash && (
        <div
          key={`${waveIndex}-${lastHit?.at}`}
          className={`hit hit--${flash.judgement}`}
          data-testid="hit-flash"
        >
          <span className="hit__label">
            {flash.label}
            {flash.multiplier > 1 && <em className="hit__x"> x{flash.multiplier}</em>}
          </span>
          {flash.gained > 0 && <span className="hit__score">+{flash.gained}</span>}
        </div>
      )}

      <div className="shoreline">
        <div
          className="tide-bar"
          style={{ width: `${Math.max(0, tideRatio) * 100}%` }}
        />
        <div className="shore-line" />
        <span className="shore-label">Линия прибоя</span>
      </div>
    </div>
  );
}
