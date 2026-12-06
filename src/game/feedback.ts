export type FeedbackKind = 'perfect' | 'good' | 'miss' | 'beat';

/** Vibration pattern (ms) for each feedback kind; null on unsupported devices. */
export function vibrationFor(kind: FeedbackKind): number | number[] | null {
  switch (kind) {
    case 'perfect':
      return [22, 18, 22];
    case 'good':
      return 18;
    case 'miss':
      return [50, 30, 50];
    case 'beat':
      return 10;
  }
}

/** Fires a short haptic buzz when the device supports the Vibration API. */
export function vibrate(kind: FeedbackKind): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  const pattern = vibrationFor(kind);
  if (pattern === null) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* vibration can throw on some platforms; feedback is best-effort */
  }
}

/** Frequency (Hz) of the beat-synced click for each feedback kind. */
export function toneFor(kind: FeedbackKind): number {
  switch (kind) {
    case 'perfect':
      return 880;
    case 'good':
      return 660;
    case 'miss':
      return 200;
    case 'beat':
      return 520;
  }
}

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioContext) {
    try {
      audioContext = new Ctor();
    } catch {
      return null;
    }
  }
  return audioContext;
}

/**
 * Plays a short sine blip in step with the beat. Uses Web Audio so no asset
 * is required and it starts instantly on the first user gesture.
 */
export function beep(kind: FeedbackKind): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const volume = kind === 'miss' ? 0.18 : kind === 'beat' ? 0.1 : 0.22;
    const duration = kind === 'miss' ? 0.18 : 0.09;
    osc.type = kind === 'miss' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(toneFor(kind), now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch {
    /* audio is a nice-to-have; ignore failures */
  }
}

/** Combined haptic + audio response to a gameplay event. */
export function feedback(kind: FeedbackKind): void {
  vibrate(kind);
  beep(kind);
}
