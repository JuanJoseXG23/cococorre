import { tone } from '../../../game/audio';
import type { GameSound } from './types';

/**
 * Sonidos sintetizados (sin archivos). Comparten el botón de silencio con
 * CoCoCorre (game/audio.ts). Cada sonido se limita a uno por fotograma.
 */
const SOUNDS: Record<GameSound, () => void> = {
  jump: () => tone(300, 0.12, 'square', 0.035, 520),
  land: () => tone(140, 0.06, 'triangle', 0.04, 90),
  // Gruñido zombi + "pop" alegre: un perrito más en la jauría.
  convert: () => {
    tone(180, 0.12, 'sawtooth', 0.05, 90);
    tone(520, 0.1, 'square', 0.03, 780, 0.06);
    tone(1040, 0.08, 'sine', 0.03, undefined, 0.13);
  },
  gem: () => {
    tone(1250, 0.07, 'sine', 0.05, 1650);
    tone(1875, 0.09, 'sine', 0.025, undefined, 0.05);
  },
  explode: () => {
    tone(120, 0.45, 'sawtooth', 0.09, 40);
    tone(60, 0.5, 'square', 0.05, 30);
  },
  smash: () => {
    tone(200, 0.25, 'square', 0.07, 70);
    tone(90, 0.2, 'sawtooth', 0.05, 45);
    tone(660, 0.12, 'triangle', 0.05, 990, 0.09);
  },
  hit: () => tone(220, 0.18, 'sawtooth', 0.06, 90),
  fall: () => tone(500, 0.4, 'triangle', 0.05, 80),
  power: () => {
    tone(523, 0.1, 'square', 0.05);
    tone(659, 0.1, 'square', 0.05, undefined, 0.09);
    tone(784, 0.1, 'square', 0.05, undefined, 0.18);
    tone(1047, 0.2, 'square', 0.045, undefined, 0.27);
  },
  shield: () => tone(880, 0.25, 'sine', 0.06, 440),
  over: () => {
    tone(330, 0.25, 'triangle', 0.06, 220);
    tone(220, 0.3, 'triangle', 0.06, 147, 0.22);
    tone(147, 0.5, 'triangle', 0.06, 82, 0.46);
  },
  warn: () => {
    tone(740, 0.1, 'square', 0.04);
    tone(740, 0.1, 'square', 0.04, undefined, 0.14);
  },
  record: () => {
    tone(660, 0.12, 'sine', 0.07);
    tone(880, 0.12, 'sine', 0.07, undefined, 0.11);
    tone(1100, 0.12, 'sine', 0.07, undefined, 0.22);
    tone(1320, 0.28, 'sine', 0.07, undefined, 0.33);
  },
};

export function playSounds(queue: GameSound[]) {
  if (!queue.length) return;
  const unique = new Set(queue);
  queue.length = 0;
  for (const s of unique) SOUNDS[s]();
}
