/**
 * Evento especial «Se han robado a Coco».
 *
 * Se activa desde Administración → Configuración (config/game.eventActive).
 * Mientras está activo y la jugadora no lo ha terminado, toda la app muestra
 * el evento. El avance se guarda en este dispositivo (localStorage), así que
 * no hace falta cambiar las reglas de Firestore.
 *
 * Etapas (unos 8 minutos en total):
 *   0  Carrera «Tras las plumas»      (motor de CoCoCorre con María Isabel)
 *   1  Acertijo «La nota del gallinazo» (mensaje cifrado)
 *   2  Acertijo «Los tres nidos»        (lógica: sólo un letrero dice la verdad)
 *   3  Acertijo «El candado del sendero» (código de 3 números)
 *   4  Carrera «¡Al nido!»             (más difícil)
 *   5  Final: rescate e invitación
 */
export const EVENT_TITLE = 'Se han robado a Coco';
export const STAGE_COUNT = 5;
export const FINAL_STAGE = 5;

/** Filas que hay que avanzar en cada carrera. */
export const RUN_GOALS = { chase: 32, nest: 36 } as const;

export interface Clue {
  icon: string;
  /** Trozo de la tarjeta rota que se encuentra al superar la etapa. */
  text: string;
}

/** Un trozo de la invitación por cada una de las 4 primeras etapas. */
export const CLUES: Clue[] = [
  { icon: '🎉', text: 'Celebraremos que hemos rescatado a Coco…' },
  { icon: '🐶', text: '…junto a él.' },
  { icon: '🎀', text: 'Prepárate y prepara a Coco…' },
  { icon: '💌', text: '…iremos a un lugar que nos encanta.' },
];

const key = (uid: string) => `cococorre.evento.rescate.${uid}`;

/** Etapa guardada (0..FINAL_STAGE) o -1 si aún no empieza. */
export function loadStage(uid: string): number {
  try {
    const n = Number(localStorage.getItem(key(uid)));
    const raw = localStorage.getItem(key(uid));
    if (raw === null || !Number.isInteger(n)) return -1;
    return Math.min(FINAL_STAGE, Math.max(-1, n));
  } catch {
    return -1;
  }
}

export function saveStage(uid: string, stage: number) {
  try {
    localStorage.setItem(key(uid), String(stage));
  } catch {
    /* sin almacenamiento: el avance dura mientras la página esté abierta */
  }
}

export function resetEvent(uid: string) {
  try {
    localStorage.removeItem(key(uid));
  } catch {
    /* sin almacenamiento */
  }
}

/** true si la jugadora ya rescató a Coco en este dispositivo. */
export function isEventDone(uid: string): boolean {
  return loadStage(uid) >= FINAL_STAGE;
}

/** Quita tildes, signos y espacios de más para comparar respuestas escritas. */
export function normalizeAnswer(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
