import { afterEach, describe, expect, it, vi } from 'vitest';
import { beep, feedback, toneFor, vibrate, vibrationFor } from './feedback';

describe('vibrationFor', () => {
  it('gives every feedback kind a pattern', () => {
    for (const kind of ['perfect', 'good', 'miss', 'beat'] as const) {
      expect(vibrationFor(kind)).not.toBeNull();
    }
  });

  it('hits harder on a miss than on a perfect', () => {
    const miss = vibrationFor('miss') as number[];
    const perfect = vibrationFor('perfect') as number[];
    const total = (p: number[]) => p.reduce((a, b) => a + b, 0);
    expect(total(miss)).toBeGreaterThan(total(perfect));
  });
});

describe('toneFor', () => {
  it('plays higher pitch for better judgements', () => {
    expect(toneFor('perfect')).toBeGreaterThan(toneFor('good'));
    expect(toneFor('good')).toBeGreaterThan(toneFor('miss'));
  });
});

describe('vibrate / beep / feedback', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not throw without the vibration or audio APIs', () => {
    expect(() => vibrate('perfect')).not.toThrow();
    expect(() => beep('beat')).not.toThrow();
    expect(() => feedback('miss')).not.toThrow();
  });

  it('calls the Vibration API when present', () => {
    const spy = vi.fn();
    vi.stubGlobal('navigator', { vibrate: spy });
    vibrate('good');
    expect(spy).toHaveBeenCalled();
  });
});
