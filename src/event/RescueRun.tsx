import { useEffect, useRef, useState } from 'react';
import { Game } from '../game/Game';
import { MARIA_ISABEL } from '../game/characters';
import { isMuted, setMuted } from '../game/audio';
import type { DeathCause } from '../game/types';
import { useAuth } from '../auth/AuthContext';
import { SoundIcon } from '../components/Icons';

const CAUSES: Record<DeathCause, string> = {
  car: '¡Cuidado con los carros!',
  train: '¡El tren pasó volando!',
  water: '¡Al agua! Salta sólo sobre troncos y hojas.',
  swept: 'El río te llevó hasta la orilla.',
  eagle: 'Te quedaste atrás… ¡no pares de avanzar!',
};

interface Props {
  title: string;
  /** Filas que hay que avanzar para ganar (no se usa si hay `feathers`). */
  goal: number;
  /** Si se indica, se gana al reunir estas plumas (una cada `featherEvery` filas). */
  feathers?: number;
  featherEvery?: number;
  /** Puntos extra de dificultad (0 = nivel 1). */
  difficulty: number;
  /** true = el gallinazo huye por delante y hay que alcanzarlo. */
  chase?: boolean;
  onWin: () => void;
  onExit: () => void;
}

/**
 * Carrera del evento: el motor de CoCoCorre con María Isabel y una meta.
 * No suma puntos ni corazones al perfil. Al chocar se reintenta de inmediato,
 * las veces que haga falta.
 */
export function RescueRun({ title, goal, feathers, featherEvery, difficulty, chase, onWin, onExit }: Props) {
  const { config } = useAuth();
  const [attempt, setAttempt] = useState(0);
  // Las plumas ya recogidas se conservan al reintentar (no hay que empezar de cero).
  const kept = useRef(0);
  return (
    <RunAttempt
      key={attempt}
      title={title}
      goal={goal}
      feathers={feathers}
      featherEvery={featherEvery}
      startFeathers={kept.current}
      onFeather={(n) => {
        kept.current = n;
      }}
      difficulty={difficulty}
      chase={chase}
      speed={Math.min(1, config.speedMultiplier || 1)}
      onWin={onWin}
      onExit={onExit}
      onRetry={() => setAttempt((a) => a + 1)}
    />
  );
}

interface AttemptProps extends Props {
  speed: number;
  startFeathers: number;
  onFeather: (n: number) => void;
  onRetry: () => void;
}

function RunAttempt({ title, goal, feathers, featherEvery, startFeathers, onFeather, difficulty, chase, speed, onWin, onExit, onRetry }: AttemptProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [row, setRow] = useState(0);
  const [plumas, setPlumas] = useState(startFeathers);
  const [failed, setFailed] = useState<DeathCause | null>(null);
  const [won, setWon] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const [showHint, setShowHint] = useState(true);
  const latest = useRef({ onWin, onFeather });
  latest.current.onWin = onWin;
  latest.current.onFeather = onFeather;

  useEffect(() => {
    const canvas = canvasRef.current!;
    let winTimer: ReturnType<typeof setTimeout> | undefined;
    const game = new Game(canvas, {
      speedMultiplier: speed,
      skin: MARIA_ISABEL,
      goalRow: feathers ? undefined : goal,
      feathers: feathers ? { total: feathers, every: featherEvery ?? 19, start: startFeathers } : undefined,
      difficultyOffset: difficulty,
      chaseTarget: chase,
      callbacks: {
        onScore: () => setShowHint(false),
        onRow: setRow,
        onFeather: (n) => {
          setPlumas(n);
          latest.current.onFeather(n);
        },
        onGoal: () => {
          setWon(true);
          // Un momento para ver los corazones antes de pasar a la pista.
          winTimer = setTimeout(() => latest.current.onWin(), 1300);
        },
        onGameOver: (r) => setFailed(r.cause),
      },
    });
    game.start();
    canvas.focus();
    const onVisibility = () => {
      game.setPaused(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      clearTimeout(winTimer);
      game.destroy();
    };
    // El motor se crea una sola vez por intento (la `key` cambia al reintentar).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Enter / Espacio = reintentar
  useEffect(() => {
    if (!failed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.code === 'Space') {
        const el = document.activeElement;
        if (el instanceof HTMLButtonElement && !el.dataset.retry) return;
        e.preventDefault();
        onRetry();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [failed, onRetry]);

  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
    canvasRef.current?.focus();
  };

  const left = Math.max(0, goal - row);
  const pct = feathers
    ? Math.min(100, Math.round((plumas / feathers) * 100))
    : Math.min(100, Math.round((row / goal) * 100));
  const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  return (
    <div className="game-root">
      <canvas ref={canvasRef} tabIndex={0} aria-label={`Evento: ${title}`} />
      <div className="ev-hud">
        <div className="ev-hud-box">
          <div className="ev-hud-title">{title}</div>
          <div className="ev-track" aria-label={`Avance ${pct}%`}>
            <div className="ev-track-fill" style={{ width: `${pct}%` }} />
            <span className="ev-track-goal" aria-hidden>🪶</span>
          </div>
          <div className="ev-hud-left">
            {feathers
              ? (won ? '¡Tienes todas las plumas!' : `Plumas: ${plumas} de ${feathers} · ${row} pasos`)
              : won ? (chase ? '¡Lo atrapaste!' : '¡Llegaste!') : left === 1 ? 'Falta 1 paso' : `Faltan ${left} pasos`}
          </div>
        </div>
        <div className="hud-actions">
          <button className="icon-btn" onClick={toggleMute} aria-label={muted ? 'Activar sonido' : 'Silenciar'}>
            <SoundIcon muted={muted} />
          </button>
          <button className="icon-btn ev-exit" onClick={onExit} aria-label="Salir de la carrera">✕</button>
        </div>
      </div>
      {showHint && !failed && (
        <div className="hint">
          {feathers
            ? 'Sigue el rastro y recoge las plumas negras que brillan'
            : isTouch ? 'Toca para avanzar · desliza para ir a los lados o atrás' : 'Flechas o WASD para mover a María Isabel'}
        </div>
      )}
      {failed && (
        <div className="pause-overlay">
          <div className="card center" style={{ width: '100%', maxWidth: 340 }}>
            <h2>¡Ay!</h2>
            <p className="muted">{CAUSES[failed]}</p>
            <p style={{ marginTop: 0 }}>
              {feathers
                ? `Conservas tus ${plumas} ${plumas === 1 ? 'pluma' : 'plumas'}. ¡Sigue el rastro!`
                : chase ? '¡El gallinazo se escapa! Otra vez.' : 'Coco te necesita. ¡Otra vez!'}
            </p>
            <div className="menu-buttons">
              <button className="btn big block cta" data-retry="1" onClick={onRetry} autoFocus>Reintentar</button>
              <button className="btn ghost block" onClick={onExit}>Salir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
