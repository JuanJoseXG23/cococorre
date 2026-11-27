import { useEffect, useRef, useState } from 'react';
import { Game } from '../game/Game';
import { getSavedSkin, newlyUnlocked } from '../game/characters';
import { isMuted, setMuted, sfx } from '../game/audio';
import { MAX_LEVEL } from '../game/difficulty';
import type { GameResult } from '../game/types';
import { useAuth } from '../auth/AuthContext';
import { HeartIcon, PauseIcon, SoundIcon } from '../components/Icons';

interface Toast {
  id: number;
  text: string;
  kind?: 'record' | 'level';
}

export function GameScreen({ onGameOver, onExit }: { onGameOver: (r: GameResult) => void; onExit: () => void }) {
  const { profile, config } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [paused, setPaused] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const [showHint, setShowHint] = useState(true);
  const [toast, setToast] = useState<Toast | null>(null);
  /** Corazones recogidos en esta partida (sólo para mostrarlos en pantalla). */
  const [hearts, setHearts] = useState(0);

  const highScore = profile?.highScore ?? 0;
  const heartsTotal = profile?.heartsTotal ?? 0;
  // Referencias para usar valores actuales dentro de los callbacks del motor.
  const latest = useRef({ highScore, heartsTotal, config, recordShown: false, milestone: 0, onGameOver, togglePause: () => {} });
  latest.current.highScore = highScore;
  latest.current.config = config;
  latest.current.onGameOver = onGameOver;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const game = new Game(canvas, {
      speedMultiplier: config.speedMultiplier || 1,
      skin: getSavedSkin(heartsTotal),
      callbacks: {
        onScore: (s) => {
          setScore(s);
          setShowHint(false);
          const l = latest.current;
          // Un corazón suma 3 puntos de golpe: el hito cuenta al CRUZAR el
          // múltiplo, no sólo al caer exactamente en él.
          const every = l.config.milestoneEvery;
          const reached = every > 0 ? Math.floor(s / every) : 0;
          const newMilestone = reached > l.milestone;
          l.milestone = Math.max(l.milestone, reached);
          if (!l.recordShown && l.highScore > 0 && s > l.highScore) {
            l.recordShown = true;
            sfx.milestone();
            setToast({ id: Date.now(), text: `Nuevo récord\n${l.config.recordMessage}`, kind: 'record' });
          } else if (newMilestone) {
            const msgs = l.config.milestoneMessages;
            if (msgs.length) {
              sfx.milestone();
              setToast({ id: Date.now(), text: msgs[(reached - 1) % msgs.length] });
            }
          }
        },
        onLevel: (lvl) => {
          setLevel(lvl);
          setToast((t) =>
            t?.kind === 'record' ? t : {
              id: Date.now(),
              text: lvl === MAX_LEVEL ? `Nivel ${lvl} · máximo` : `Nivel ${lvl}`,
              kind: 'level',
            },
          );
        },
        onHeart: (n) => {
          setHearts(n);
          // ¿Este corazón desbloquea un personaje?
          const before = latest.current.heartsTotal;
          const unlocked = newlyUnlocked(before + n - 1, before + n);
          if (unlocked.length) {
            sfx.milestone();
            setToast({ id: Date.now(), text: `¡Desbloqueaste a ${unlocked[0].name}!
${unlocked[0].breedLabel}`, kind: 'record' });
          }
        },
        onGameOver: (r) => latest.current.onGameOver(r),
      },
    });
    gameRef.current = game;
    game.start();
    canvas.focus();

    const onVisibility = () => {
      if (document.hidden && game.alive) {
        game.setPaused(true);
        setPaused(true);
      }
    };
    // P o Esc: pausa (igual que en Jockombi).
    const onKey = (e: KeyboardEvent) => {
      if ((e.code !== 'KeyP' && e.code !== 'Escape') || e.repeat) return;
      e.preventDefault();
      latest.current.togglePause();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keydown', onKey);
      game.destroy();
      gameRef.current = null;
    };
    // El juego se crea una sola vez por montaje.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3100);
    return () => clearTimeout(t);
  }, [toast]);

  const togglePause = () => {
    const game = gameRef.current;
    // Durante la animación de fin de partida no se puede pausar.
    if (!game || !game.alive) return;
    const p = !paused;
    setPaused(p);
    game.setPaused(p);
    // Devuelve el foco al juego: así Espacio vuelve a mover a Coco.
    if (!p) canvasRef.current?.focus();
  };
  latest.current.togglePause = togglePause;

  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
    canvasRef.current?.focus();
  };

  const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  return (
    <div className="game-root">
      <canvas ref={canvasRef} tabIndex={0} aria-label="Juego CoCoCorre" />
      <div className="hud">
        <div className="hud-score">
          <div className="points">
            <small>Puntos</small>
            <span key={score} className="score-pop">{score}</span>
          </div>
          <div className={`record ${highScore > 0 && score > highScore ? 'beaten' : ''}`}>
            {highScore > 0 && score > highScore ? '¡Nuevo récord!' : `Récord ${Math.max(highScore, score)}`}
          </div>
          <div className="hud-tags">
            <span className="level-tag">Nivel {level}</span>
            {hearts > 0 && (
              <span key={hearts} className="hud-hearts" aria-label={`${hearts} corazones`}>
                <HeartIcon size={12} /> {hearts}
              </span>
            )}
          </div>
        </div>
        <div className="hud-actions">
          <button className="icon-btn" onClick={toggleMute} aria-label={muted ? 'Activar sonido' : 'Silenciar'}>
            <SoundIcon muted={muted} />
          </button>
          <button className="icon-btn" onClick={togglePause} aria-label="Pausa"><PauseIcon /></button>
        </div>
      </div>
      {showHint && (
        <div className="hint">
          {isTouch
            ? 'Toca para avanzar · desliza para ir a los lados o atrás'
            : 'Flechas o WASD para mover a Coco · P para pausar'}
        </div>
      )}
      {toast && (
        <div key={toast.id} className={`toast ${toast.kind ?? ''}`} style={{ whiteSpace: 'pre-line' }}>
          {toast.text}
        </div>
      )}
      {paused && (
        <div className="pause-overlay">
          <div className="card center" style={{ width: '100%', maxWidth: 340 }}>
            <h2>En pausa</h2>
            <p className="muted">
              Coco te espera. Llevas <strong>{score}</strong> {score === 1 ? 'punto' : 'puntos'}.
            </p>
            <div className="menu-buttons">
              <button className="btn big block cta" onClick={togglePause} autoFocus>Continuar</button>
              <button className="btn ghost block" onClick={onExit}>Salir al menú</button>
            </div>
            <p className="muted" style={{ fontSize: '0.85rem', marginBottom: 0 }}>
              Si sales ahora, esta partida no suma puntos.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
