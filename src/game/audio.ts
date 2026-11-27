/** Efectos de sonido sintetizados con Web Audio (no se descarga ningún archivo). */

const KEY = 'cococorre.muted';
let ctx: AudioContext | null = null;
let muted = (() => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
})();

export function isMuted() {
  return muted;
}

export function setMuted(value: boolean) {
  muted = value;
  try {
    localStorage.setItem(KEY, value ? '1' : '0');
  } catch {
    /* sin almacenamiento */
  }
}

function ac(): AudioContext | null {
  if (muted) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/**
 * Tono corto sintetizado (lo reutilizan todos los juegos; respeta el silencio global).
 * `delay` (segundos) lo programa con el reloj de audio: las notas de una melodía
 * quedan a tiempo aunque el juego vaya lento, sin usar setTimeout.
 */
export function tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) {
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + Math.max(0, delay);
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  // Ataque de unos milisegundos: evita el "clic" al empezar la nota.
  const attack = Math.min(0.008, dur / 4);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  hop: () => {
    tone(520, 0.08, 'square', 0.035, 780);
    tone(260, 0.06, 'triangle', 0.03, 390);
  },
  heart: () => {
    tone(880, 0.1, 'sine', 0.08);
    tone(1320, 0.12, 'sine', 0.08, undefined, 0.07);
    tone(1760, 0.18, 'sine', 0.06, undefined, 0.14);
  },
  crash: () => {
    tone(180, 0.35, 'sawtooth', 0.08, 50);
    tone(90, 0.22, 'square', 0.05, 40);
  },
  splash: () => {
    tone(400, 0.4, 'triangle', 0.08, 80);
    tone(900, 0.12, 'sine', 0.03, 300);
  },
  milestone: () => {
    tone(660, 0.12, 'sine', 0.07);
    tone(880, 0.12, 'sine', 0.07, undefined, 0.11);
    tone(1100, 0.22, 'sine', 0.07, undefined, 0.22);
  },
  bell: () => tone(1200, 0.08, 'square', 0.025),
  warn: () => {
    tone(330, 0.12, 'sine', 0.06);
    tone(330, 0.12, 'sine', 0.06, undefined, 0.16);
  },
  /** Fanfarria corta: nuevo récord o personaje desbloqueado en la pantalla final. */
  fanfare: () => {
    tone(523, 0.12, 'triangle', 0.07);
    tone(659, 0.12, 'triangle', 0.07, undefined, 0.1);
    tone(784, 0.12, 'triangle', 0.07, undefined, 0.2);
    tone(1047, 0.35, 'triangle', 0.08, undefined, 0.3);
    tone(1319, 0.3, 'sine', 0.04, undefined, 0.3);
  },
};
