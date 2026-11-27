import { useEffect, useRef, useState } from 'react';
import { JockombiEngine } from '../games/jockombi/engine/Engine';
import { isMuted, setMuted } from '../game/audio';
import { SoundIcon } from '../components/Icons';

interface Props {
  title: string;
  /** Metros que hay que recorrer para ganar. */
  goal: number;
  onWin: () => void;
  onExit: () => void;
}

/**
 * Persecución del evento en la ciudad zombi: el motor de Jockombi con una
 * meta en metros y el gallinazo huyendo por el cielo. No guarda estadísticas.
 * Si la jauría cae, se reintenta de inmediato.
 */
export function JockoRun(props: Props) {
  const [attempt, setAttempt] = useState(0);
  return <Attempt key={attempt} {...props} onRetry={() => setAttempt((a) => a + 1)} />;
}

function Attempt({ title, goal, onWin, onExit, onRetry }: Props & { onRetry: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [meters, setMeters] = useState(0);
  const [failed, setFailed] = useState(false);
  const [won, setWon] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const [hint, setHint] = useState(true);
  const latest = useRef({ onWin });
  latest.current.onWin = onWin;

  useEffect(() => {
    const canvas = canvasRef.current!;
    let winTimer: ReturnType<typeof setTimeout> | undefined;
    const engine = new JockombiEngine(canvas, {
      bestDistance: 0,
      goalDistance: goal,
      onGoal: () => {
        setWon(true);
        setMeters(goal);
        winTimer = setTimeout(() => latest.current.onWin(), 1200);
      },
      onGameOver: () => setFailed(true),
      onPauseKey: () => {},
    });
    engine.start();
    canvas.focus();
    // El avance se lee del motor unas veces por segundo (no en cada fotograma).
    const poll = setInterval(() => setMeters(Math.min(goal, engine.world.stats.distance)), 200);
    const hintTimer = setTimeout(() => setHint(false), 5000);
    const onVisibility = () => {
      if (engine.world.state === 'running' && engine.world.stats.distance < goal) engine.setPaused(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(poll);
      clearTimeout(hintTimer);
      clearTimeout(winTimer);
      engine.destroy();
    };
    // El motor se crea una sola vez por intento (la `key` cambia al reintentar).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Enter / Espacio = reintentar (con una pequeña espera: el salto que falló no reinicia sin querer).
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
    const t = setTimeout(() => window.addEventListener('keydown', onKey), 500);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [failed, onRetry]);

  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
    canvasRef.current?.focus();
  };

  const pct = Math.min(100, Math.round((meters / goal) * 100));
  const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  return (
    <div className="game-root zr-root">
      <canvas ref={canvasRef} tabIndex={0} aria-label={`Evento: ${title}`} />
      <div className="zr-hud-actions">
        <button className="icon-btn zr-icon" onClick={toggleMute} aria-label={muted ? 'Activar sonido' : 'Silenciar'}>
          <SoundIcon muted={muted} />
        </button>
        <button className="icon-btn zr-icon" onClick={onExit} aria-label="Salir de la persecución">✕</button>
      </div>
      <div className="ev-bottom">
        <div className="ev-hud-title">{title}</div>
        <div className="ev-track" aria-label={`Avance ${pct}%`}>
          <div className="ev-track-fill" style={{ width: `${pct}%` }} />
          <span className="ev-track-goal" aria-hidden>🪶</span>
        </div>
        <div className="ev-hud-left">
          {won ? '¡La jauría lo dejó sin aliento!' : `Persigue al gallinazo: faltan ${Math.max(0, Math.round(goal - meters))} m`}
        </div>
      </div>
      {hint && !failed && (
        <div className="hint zr-hint">
          {isTouch
            ? 'Toca para saltar · mantén pulsado para saltar más lejos'
            : 'Espacio, ↑ o clic para saltar · mantén pulsado para saltar más lejos'}
        </div>
      )}
      {failed && (
        <div className="pause-overlay zr-pause">
          <div className="zr-card center" style={{ width: '100%', maxWidth: 340 }}>
            <h2>¡La jauría cayó!</h2>
            <p className="zr-muted">El gallinazo se aleja con Coco… ¡Jocko no se rinde!</p>
            <div className="menu-buttons">
              <button className="btn big block zr-play cta" data-retry="1" onClick={onRetry} autoFocus>Reintentar</button>
              <button className="btn ghost block" onClick={onExit}>Salir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
