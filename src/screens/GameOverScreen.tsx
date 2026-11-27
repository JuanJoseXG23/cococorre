import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { saveHearts, submitGame, type GameSubmitResult } from '../firebase/users';
import { friendlyError } from '../firebase/errors';
import { Confetti, Loading } from '../components/Decorations';
import { levelForScore } from '../game/difficulty';
import { newlyUnlocked } from '../game/characters';
import { CharacterPreview } from '../components/CharacterPreview';
import { sfx } from '../game/audio';
import type { GameResult } from '../game/types';
import type { Nav } from '../App';

const CAUSES: Record<GameResult['cause'], string> = {
  car: 'Un carro atropelló a Coco.',
  train: 'El tren pasó muy rápido.',
  water: 'Coco cayó al agua.',
  swept: 'El río se llevó a Coco.',
  eagle: 'La ola de corazones alcanzó a Coco.',
};

/** Evita registrar la misma partida dos veces (p. ej. con React StrictMode). */
const submitted = new Map<GameResult, Promise<GameSubmitResult>>();

/** Cuenta animada de 0 al puntaje (sólo presentación; respeta "reducir movimiento"). */
function useCountUp(target: number, ms = 800) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (target <= 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setV(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

export function GameOverScreen({ result, nav, onPlayAgain }: { result: GameResult; nav: Nav; onPlayAgain: () => void }) {
  const { user, config } = useAuth();
  const [saved, setSaved] = useState<GameSubmitResult | null>(null);
  const [error, setError] = useState('');
  const playAgainRef = useRef<HTMLButtonElement>(null);

  const save = useCallback(() => {
    if (!user) return;
    setError('');
    let p = submitted.get(result);
    if (!p) {
      p = submitGame(user.uid, result.score, result.hearts);
      submitted.set(result, p);
    }
    p.then(setSaved).catch((e) => {
      submitted.delete(result);
      setError(friendlyError(e));
    });
  }, [user, result]);

  useEffect(save, [save]);

  useEffect(() => {
    if (saved) playAgainRef.current?.focus();
  }, [saved]);

  // Enter / espacio = volver a jugar
  useEffect(() => {
    if (!saved) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.code === 'Space') {
        // Si el foco está en otro botón (Recompensas, Ranking...), se respeta ese botón.
        const el = document.activeElement;
        if (el instanceof HTMLButtonElement && el !== playAgainRef.current) return;
        e.preventDefault();
        onPlayAgain();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saved, onPlayAgain]);

  const [heartsRetry, setHeartsRetry] = useState<'idle' | 'busy' | 'failed'>('idle');
  const retryHearts = async () => {
    if (!user || !saved) return;
    setHeartsRetry('busy');
    try {
      await saveHearts(user.uid, result.hearts, saved.profile.gamesPlayed);
      setSaved({ ...saved, heartsSaved: true, heartsError: undefined });
      setHeartsRetry('idle');
    } catch (e) {
      console.error('No se pudieron guardar los corazones', e);
      setSaved({ ...saved, heartsError: e });
      setHeartsRetry('failed');
    }
  };

  const newRecord = Boolean(saved?.newRecord && result.score > 0);
  const unlocked = saved?.heartsSaved ? newlyUnlocked(saved.heartsBefore, saved.heartsBefore + result.hearts) : [];
  const busy = !saved && !error;

  // Presentación: conteo animado del puntaje y fanfarria al celebrar.
  const shownScore = useCountUp(result.score);
  const celebrate = newRecord || unlocked.length > 0;
  useEffect(() => {
    if (celebrate) sfx.fanfare();
  }, [celebrate]);
  /** Puntos que faltaron para el récord (sólo si no se superó). */
  const recordGap = saved && !newRecord && saved.previousHighScore > 0 ? saved.previousHighScore - result.score : -1;

  return (
    <div className="screen">
      {celebrate && <Confetti count={newRecord ? 44 : 30} />}
      <div className="content">
        <h1 className="gameover-title">{newRecord ? '¡Nuevo récord!' : 'Fin del juego'}</h1>
        <div className="card">
          <p className="center muted" style={{ marginTop: 0 }}>{CAUSES[result.cause]}</p>
          <div className="center muted">Puntuación</div>
          <div className={`big-score ${newRecord ? 'record' : ''}`} aria-label={`${result.score} puntos`}>{shownScore}</div>
          <p className="center muted" style={{ marginBottom: 0 }}>
            Llegaste al nivel {levelForScore(result.score)}
            {result.hearts > 0 && ` · ${result.hearts} ${result.hearts > 1 ? 'corazones' : 'corazón'}`}
          </p>
          {recordGap === 0 && <p className="record-gap">¡Igualaste tu récord de {saved?.previousHighScore}!</p>}
          {recordGap > 0 && (
            <p className="record-gap">
              Te {recordGap === 1 ? 'faltó' : 'faltaron'} <strong>{recordGap}</strong> {recordGap === 1 ? 'punto' : 'puntos'} para
              superar tu récord de {saved?.previousHighScore}.
            </p>
          )}

          {unlocked.map((c) => (
            <div key={c.id} className="unlock-banner">
              <CharacterPreview skin={c} size={56} />
              <div>
                <strong>¡Desbloqueaste a {c.name}!</strong>
                <div className="muted" style={{ fontSize: '0.9rem' }}>{c.breedLabel} · elígelo en el menú</div>
              </div>
            </div>
          ))}

          {newRecord && (
            <div className="record-banner" style={{ marginTop: 14 }}>
              ¡Nuevo récord!<br />
              <span style={{ fontWeight: 400 }}>{config.recordMessage}</span>
            </div>
          )}

          <div style={{ marginTop: 16 }}>
            {busy && <Loading text="Guardando tus puntos..." />}
            {error && (
              <div className="form">
                <div className="error">No se pudieron guardar los puntos: {error}</div>
                <button className="btn sage block" onClick={save}>Reintentar</button>
              </div>
            )}
            {saved && !saved.heartsSaved && (
              <div className="form" style={{ marginBottom: 12 }}>
                <div className="error">
                  Los puntos quedaron guardados, pero los corazones no: {friendlyError(saved.heartsError)}
                </div>
                <button className="btn sage block" onClick={retryHearts} disabled={heartsRetry === 'busy'}>
                  {heartsRetry === 'busy' ? 'Guardando...' : 'Reintentar corazones'}
                </button>
              </div>
            )}
            {saved && (
              <div className="balance">
                <span>Saldo anterior</span><span>{saved.previousPoints}</span>
                <span>Partida</span><span className="positive">+{result.score}</span>
                <span className="total">Puntos acumulados</span><span className="total">{saved.newPoints}</span>
              </div>
            )}
          </div>
        </div>

        <div className="menu-buttons">
          <button ref={playAgainRef} className="btn big block cta" onClick={onPlayAgain} disabled={busy}>
            Volver a jugar
          </button>
          <div className="menu-grid">
            <button className="btn sand" onClick={() => nav('rewards')} disabled={busy}>Recompensas</button>
            <button className="btn sage" onClick={() => nav('ranking')} disabled={busy}>Ranking</button>
          </div>
          <button className="btn ghost block" onClick={() => nav('menu')} disabled={busy}>Menú principal</button>
          <p className="kbd-hint"><kbd>Enter</kbd> o <kbd>Espacio</kbd> para volver a jugar</p>
        </div>
      </div>
    </div>
  );
}
