import { Hud } from './game/Hud';
import { speedFor } from './game/logic';
import { Overlay } from './game/Overlay';
import { Shore } from './game/Shore';
import { TapButton } from './game/TapButton';
import { useGameStore } from './game/store';
import { useGameLoop } from './game/useGameLoop';
import './App.css';

function App() {
  const phase = useGameStore((s) => s.phase);
  const waveIndex = useGameStore((s) => s.waveIndex);
  useGameLoop(phase === 'playing');
  const tempo = speedFor(waveIndex) - 1;

  return (
    <main className="game" style={{ '--tempo': tempo } as React.CSSProperties}>
      <Hud />
      <Shore />
      <div className="controls">
        <TapButton />
      </div>
      <Overlay />
    </main>
  );
}

export default App;
