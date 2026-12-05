import { useGameStore } from './store';

export function Splash() {
  const splashId = useGameStore((s) => s.splashId);
  const lastHit = useGameStore((s) => s.lastHit);

  if (!lastHit || splashId === 0 || lastHit.judgement === 'miss') return null;

  const scale = 1 + Math.min(lastHit.multiplier - 1, 6) * 0.18;

  return (
    <div
      key={splashId}
      className={`splash splash--${lastHit.judgement}`}
      data-testid="splash"
      data-multiplier={lastHit.multiplier}
      style={{ '--splash-scale': scale } as React.CSSProperties}
      aria-hidden="true"
    >
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className="splash__drop"
          style={{ '--angle': `${i * 36}deg` } as React.CSSProperties}
        />
      ))}
      <span className="splash__ring" />
    </div>
  );
}
