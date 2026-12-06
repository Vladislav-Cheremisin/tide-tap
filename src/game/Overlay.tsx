import { useGameStore } from './store';

export function Overlay() {
  const phase = useGameStore((s) => s.phase);
  const score = useGameStore((s) => s.score);
  const bestCombo = useGameStore((s) => s.bestCombo);
  const bestScore = useGameStore((s) => s.bestScore);
  const newRecord = useGameStore((s) => s.newRecord);
  const start = useGameStore((s) => s.start);

  if (phase === 'playing') return null;

  const begin = () => start(performance.now());
  const record =
    newRecord && score > 0 ? (
      <p className="panel__record" data-testid="record">
        Новый рекорд!
      </p>
    ) : (
      <p className="panel__best" data-testid="best-score">
        Рекорд: {bestScore}
      </p>
    );

  return (
    <div className="overlay" data-testid="overlay" data-phase={phase}>
      {phase === 'ready' && (
        <div className="panel">
          <h1 className="panel__title">Волновой Такт</h1>
          <p className="panel__text">
            Тапни, когда волна коснётся линии внизу. Волна бежит от солнца
            вниз к берегу — очки начисляются сразу за попадание.
          </p>
          <p className="panel__text panel__text--hint">
            Точные попадания подряд копят комбо: каждые 5 волн множитель
            очков растёт, а всплеск становится ярче. Промах сбрасывает комбо и
            смывает полосу берега. Ритм ускоряется волна за волной. На телефоне
            бей по большой кнопке — попадания отзовутся вибрацией и звуком в такт.
          </p>
          <button type="button" className="btn" onClick={begin}>
            Играть
          </button>
        </div>
      )}

      {phase === 'won' && (
        <div className="panel">
          <h2 className="panel__title">Берег устоял!</h2>
          <p className="panel__score">
            Очки: <strong>{score}</strong>
          </p>
          <p className="panel__text">Лучшее комбо: {bestCombo}</p>
          {record}
          <button type="button" className="btn" onClick={begin}>
            Ещё раз
          </button>
        </div>
      )}

      {phase === 'lost' && (
        <div className="panel">
          <h2 className="panel__title">Волна победила</h2>
          <p className="panel__score">
            Очки: <strong>{score}</strong>
          </p>
          <p className="panel__text">Лучшее комбо: {bestCombo}</p>
          {record}
          <button type="button" className="btn" onClick={begin}>
            Рестарт
          </button>
        </div>
      )}
    </div>
  );
}
