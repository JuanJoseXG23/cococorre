import { useState, type FormEvent } from 'react';
import { sfx } from '../game/audio';
import { normalizeAnswer } from './eventState';

interface PuzzleProps {
  onSolved: () => void;
}

// ---------------------------------------------------------------- 1. La nota cifrada

/** Cada letra está corrida una posición hacia adelante (A→B, B→C...). */
const CIPHER_TEXT = 'WVFMB BM BSCPM NBT BMUP';
const CIPHER_ANSWER = 'VUELA AL ARBOL MAS ALTO';
const CIPHER_HINTS = [
  'El gallinazo corrió cada letra UN puesto hacia adelante en el abecedario. Para leerla, devuelve cada letra un puesto: la B en realidad es una A, la C es una B…',
  'La primera palabra es VUELA (W→V, V→U, F→E, M→L, B→A).',
  'Ya casi: «VUELA AL _ _ _ _ _ MÁS ALTO». ¿Dónde hacen sus nidos los pájaros?',
];

export function CipherPuzzle({ onSolved }: PuzzleProps) {
  const [value, setValue] = useState('');
  const [hints, setHints] = useState(0);
  const [wrong, setWrong] = useState(0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (normalizeAnswer(value) === CIPHER_ANSWER) {
      sfx.milestone();
      onSolved();
    } else {
      sfx.warn();
      setWrong((w) => w + 1);
    }
  };

  return (
    <>
      <p>
        Entre las plumas hay un papelito arrugado. Es una nota del gallinazo para sus secuaces…
        ¡pero está escrita en clave!
      </p>
      <div className="ev-note" aria-label="Nota cifrada">
        {CIPHER_TEXT.split(' ').map((w, i) => <span key={i}>{w}</span>)}
      </div>
      <p className="muted" style={{ fontSize: '0.92rem' }}>
        Abecedario: A B C D E F G H I J K L M N O P Q R S T U V W X Y Z
      </p>
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="ev-cipher">¿Qué dice la nota?</label>
          <input
            id="ev-cipher"
            className="input"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Escribe el mensaje descifrado"
          />
        </div>
        {wrong > 0 && (
          <div key={wrong} className="error" role="alert">Mmm… eso no es lo que dice. ¡Revisa letra por letra!</div>
        )}
        <button className="btn big block" type="submit" disabled={!value.trim()}>Comprobar</button>
      </form>
      <Hints list={CIPHER_HINTS} shown={hints} onMore={() => setHints((h) => h + 1)} />
    </>
  );
}

// ---------------------------------------------------------------- 2. Los tres nidos

const NESTS = [
  { id: 'A', sign: 'La llave está en este nido.' },
  { id: 'B', sign: 'La llave NO está en este nido.' },
  { id: 'C', sign: 'La llave NO está en el nido A.' },
];
const NEST_ANSWER = 'B';
const NEST_FAIL: Record<string, string> = {
  A: '¡Puaj, huevos podridos! Si la llave estuviera en A, el letrero de A diría la verdad… y el de B también. Serían dos verdades.',
  C: '¡Puaj, huevos podridos! Si la llave estuviera en C, los letreros de B y de C dirían la verdad. Serían dos verdades.',
};
const NEST_HINTS = [
  'Prueba nido por nido: imagina que la llave está ahí y cuenta cuántos letreros dirían la verdad. Sólo puede ser UNO.',
  'Fíjate: los letreros de A y de C se contradicen (uno dice que está en A y el otro que no). Uno de los dos es el verdadero… así que el de B tiene que ser mentira.',
];

export function NestsPuzzle({ onSolved }: PuzzleProps) {
  const [fail, setFail] = useState<string | null>(null);
  const [hints, setHints] = useState(0);

  const pick = (id: string) => {
    if (id === NEST_ANSWER) {
      sfx.milestone();
      onSolved();
    } else {
      sfx.warn();
      setFail(id);
    }
  };

  return (
    <>
      <p>
        En el árbol más alto hay <strong>tres nidos</strong>. En uno de ellos el gallinazo escondió la llave
        del sendero que sube a su guarida. Cada nido tiene un letrero, pero el gallinazo es un tramposo:
      </p>
      <p className="ev-rule">Sólo UNO de los tres letreros dice la verdad.</p>
      <div className="ev-nests">
        {NESTS.map((n) => (
          <button key={n.id} className={`ev-nest ${fail === n.id ? 'bad' : ''}`} onClick={() => pick(n.id)}>
            <span className="ev-nest-name">Nido {n.id}</span>
            <span className="ev-nest-art" aria-hidden>🪹</span>
            <span className="ev-nest-sign">«{n.sign}»</span>
          </button>
        ))}
      </div>
      {fail && <div key={fail} className="error" role="alert">{NEST_FAIL[fail]}</div>}
      <p className="muted center" style={{ fontSize: '0.92rem' }}>Toca el nido donde crees que está la llave.</p>
      <Hints list={NEST_HINTS} shown={hints} onMore={() => setHints((h) => h + 1)} />
    </>
  );
}

// ---------------------------------------------------------------- 3. El candado

const LOCK_CODE = [6, 4, 2];
const LOCK_RIDDLES = [
  'Las patas de Coco más las patas del gallinazo.',
  'Las letras del nombre de quien fue robado.',
  'Los nidos que revisaste, menos los letreros que decían la verdad.',
];
const LOCK_HINTS = [
  'Coco es un perrito (4 patas) y el gallinazo es un pájaro (2 patas).',
  'El robado se llama C-O-C-O. Y en el árbol había 3 nidos, con un solo letrero verdadero.',
];

export function LockPuzzle({ onSolved }: PuzzleProps) {
  const [digits, setDigits] = useState([0, 0, 0]);
  const [tries, setTries] = useState(0);
  const [hints, setHints] = useState(0);
  /** Tras fallar, se marca qué ruedas ya están bien. */
  const [checked, setChecked] = useState<boolean[] | null>(null);

  const turn = (i: number, d: number) => {
    setDigits((prev) => prev.map((v, k) => (k === i ? (v + d + 10) % 10 : v)));
    setChecked(null);
  };

  const open = () => {
    const ok = digits.map((d, i) => d === LOCK_CODE[i]);
    if (ok.every(Boolean)) {
      sfx.milestone();
      onSolved();
    } else {
      sfx.warn();
      setTries((t) => t + 1);
      setChecked(ok);
    }
  };

  return (
    <>
      <p>
        ¡La llave abre la reja! Pero el sendero tiene además un <strong>candado de tres números</strong>.
        Colgado al lado hay un cartel con tres acertijos, uno por cada rueda:
      </p>
      <ol className="ev-riddles">
        {LOCK_RIDDLES.map((r, i) => <li key={i}>{r}</li>)}
      </ol>
      <div className="ev-lock">
        {digits.map((d, i) => (
          <div key={i} className={`ev-wheel ${checked ? (checked[i] ? 'ok' : 'bad') : ''}`}>
            <button className="ev-wheel-btn" onClick={() => turn(i, 1)} aria-label={`Subir el número ${i + 1}`}>▲</button>
            <div className="ev-wheel-digit" aria-live="polite">{d}</div>
            <button className="ev-wheel-btn" onClick={() => turn(i, -1)} aria-label={`Bajar el número ${i + 1}`}>▼</button>
          </div>
        ))}
      </div>
      {checked && (
        <div key={tries} className="error" role="alert">
          El candado no cede. Las ruedas en verde ya están bien; revisa las rojas.
        </div>
      )}
      <button className="btn big block" onClick={open}>Abrir el candado</button>
      <Hints list={LOCK_HINTS} shown={hints} onMore={() => setHints((h) => h + 1)} />
    </>
  );
}

// ---------------------------------------------------------------- Pistas

function Hints({ list, shown, onMore }: { list: string[]; shown: number; onMore: () => void }) {
  return (
    <div className="ev-hints">
      {list.slice(0, shown).map((h, i) => (
        <p key={i} className="ev-hint"><strong>Ayuda {i + 1}:</strong> {h}</p>
      ))}
      {shown < list.length && (
        <button className="link-btn" type="button" onClick={onMore}>
          {shown === 0 ? '¿Te ayudo un poquito?' : 'Otra ayuda'}
        </button>
      )}
    </div>
  );
}
