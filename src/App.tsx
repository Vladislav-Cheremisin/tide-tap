import { Hud } from './game/Hud';
import { Overlay } from './game/Overlay';
import { Shore } from './game/Shore';
import { TapButton } from './game/TapButton';
import { useGameStore } from './game/store';
import { useGameLoop } from './game/useGameLoop';
import './App.css';

function App() {
  const phase = useGameStore((s) => s.phase);
  useGameLoop(phase === 'playing');

  return (
    <main className="game">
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
