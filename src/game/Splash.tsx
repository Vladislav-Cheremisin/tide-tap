import { splashDropsFor } from './logic';
import { useGameStore } from './store';

export function Splash() {
  const splashId = useGameStore((s) => s.splashId);
  const lastHit = useGameStore((s) => s.lastHit);
  const waveIndex = useGameStore((s) => s.waveIndex);

  if (!lastHit || splashId === 0 || lastHit.judgement === 'miss') return null;

  const scale = 1 + Math.min(lastHit.multiplier - 1, 6) * 0.18;
  const drops = splashDropsFor(Math.max(0, waveIndex - 1));

  return (
    <div
      key={splashId}
      className={`splash splash--${lastHit.judgement}`}
      data-testid="splash"
      data-multiplier={lastHit.multiplier}
      data-drops={drops}
      style={{ '--splash-scale': scale } as React.CSSProperties}
      aria-hidden="true"
    >
      {Array.from({ length: drops }, (_, i) => (
        <span
          key={i}
          className="splash__drop"
          style={{ '--angle': `${(i * 360) / drops}deg` } as React.CSSProperties}
        />
      ))}
      <span className="splash__ring" />
    </div>
  );
}
