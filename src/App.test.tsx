import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { useGameStore } from './game/store';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    useGameStore.setState({ bestScore: 0, newRecord: false });
    useGameStore.getState().reset();
  });

  it('shows the start screen with rules', () => {
    render(<App />);
    expect(screen.getByText('Волновой Такт')).toBeInTheDocument();
    expect(screen.getByText(/Тапни, когда волна коснётся линии/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Играть' })).toBeInTheDocument();
  });

  it('starts when the play button is pressed', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Играть' }));
    expect(useGameStore.getState().phase).toBe('playing');
    expect(screen.queryByRole('button', { name: 'Играть' })).toBeNull();
  });

  it('shows the current difficulty stage in the HUD', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Играть' }));
    expect(screen.getByTestId('stage')).toHaveTextContent('Прилив');
    act(() => {
      useGameStore.setState({ waveIndex: 16 });
    });
    expect(screen.getByTestId('stage')).toHaveTextContent('Зыбь');
  });

  it('shifts the tide theme as difficulty stages advance', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Играть' }));
    expect(screen.getByTestId('shore')).toHaveAttribute('data-theme', '0');
    act(() => {
      useGameStore.setState({ waveIndex: 16 });
    });
    expect(screen.getByTestId('shore')).toHaveAttribute('data-theme', '2');
  });

  it('shows the tempo growing above 100% on later waves', () => {    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Играть' }));
    expect(screen.getByTestId('stage')).toHaveTextContent('темп 100%');
    act(() => {
      useGameStore.setState({ waveIndex: 16 });
    });
    const text = screen.getByTestId('stage').textContent ?? '';
    const percent = Number(text.match(/темп (\d+)%/)?.[1]);
    expect(percent).toBeGreaterThan(100);
  });

  it('shows the restart screen when lost', () => {
    useGameStore.setState({ phase: 'lost', score: 420, bestCombo: 7 });
    render(<App />);
    expect(screen.getByText('Волна победила')).toBeInTheDocument();
    expect(screen.getAllByText('420').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Рестарт' })).toBeInTheDocument();
  });

  it('marks a new record on the results screen', () => {
    useGameStore.setState({ phase: 'lost', score: 420, bestCombo: 7, bestScore: 100, newRecord: true });
    render(<App />);
    expect(screen.getByTestId('record')).toHaveTextContent('Новый рекорд');
  });

  it('shows the previous record when it is not beaten', () => {
    useGameStore.setState({ phase: 'won', score: 80, bestCombo: 3, bestScore: 500, newRecord: false });
    render(<App />);
    expect(screen.getByTestId('best-score')).toHaveTextContent('Рекорд: 500');
    expect(screen.queryByTestId('record')).toBeNull();
  });

  it('tapping during play registers a hit', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Играть' }));
    const state = useGameStore.getState();
    const tap = screen.getByTestId('tap');
    useGameStore.setState({ startedAt: performance.now() - state.waves[0].hitTime });
    fireEvent.pointerDown(tap);
    expect(useGameStore.getState().waveIndex).toBe(1);
  });

  it('shows the score popup right after a hit', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Играть' }));
    const state = useGameStore.getState();
    const hitTime = state.waves[0].hitTime;
    useGameStore.setState({ startedAt: 0, now: hitTime });
    const now = performance.now;
    performance.now = () => hitTime;
    try {
      fireEvent.pointerDown(screen.getByTestId('tap'));
    } finally {
      performance.now = now;
    }
    expect(screen.getByTestId('hit-flash')).toHaveTextContent('+100');
    expect(screen.getByTestId('score')).toHaveTextContent('100');
    expect(screen.getByTestId('splash')).toBeInTheDocument();
  });

  it('shows the multiplier in the hit popup once it climbs', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Играть' }));
    const state = useGameStore.getState();
    const now = performance.now;
    try {
      for (let i = 0; i < 6; i += 1) {
        performance.now = () => state.startedAt + state.waves[i].hitTime;
        fireEvent.pointerDown(screen.getByTestId('tap'));
      }
    } finally {
      performance.now = now;
    }
    expect(screen.getByTestId('hit-flash')).toHaveTextContent('x2');
  });
});
