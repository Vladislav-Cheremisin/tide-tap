import { useEffect } from 'react';
import { useGameStore } from './store';

export function TapButton() {
  const phase = useGameStore((s) => s.phase);
  const tap = useGameStore((s) => s.tap);
  const start = useGameStore((s) => s.start);
  const lastHit = useGameStore((s) => s.lastHit);

  const handleTap = () => {
    if (phase === 'playing') tap(performance.now());
    else if (phase === 'ready' || phase === 'won' || phase === 'lost') {
      start(performance.now());
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleTap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <button
      type="button"
      className={`tap ${lastHit ? `tap--${lastHit.judgement}` : ''}`}
      onPointerDown={handleTap}
      aria-label="Тап по волне"
      data-testid="tap"
    >
      <span className="tap__ring" />
      <span className="tap__label">ТАП</span>
      <span className="tap__hint">в такт</span>
    </button>
  );
}
