import { useEffect } from 'react';
import { useGameStore } from './store';

export function useGameLoop(active: boolean): void {
  const tick = useGameStore((s) => s.tick);

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const loop = () => {
      tick(performance.now());
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [active, tick]);
}
