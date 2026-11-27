import { useEffect, useState, type ReactNode } from 'react';
import '../styles/event.css';
import { useAuth } from '../auth/AuthContext';
import { logout } from '../firebase/auth';
import { sfx } from '../game/audio';
import { Confetti } from '../components/Decorations';
import { BackIcon, WhatsAppIcon } from '../components/Icons';
import { PLAYER_NAME } from '../config';
import type { Nav } from '../platform/navigation';
import { Cutscene } from './Cutscene';
import { RescueRun } from './RescueRun';
import { JockoRun } from './JockoRun';
import { CipherPuzzle, LockPuzzle, NestsPuzzle } from './puzzles';
import { CITY_GOAL_M, CLUES, EVENT_TITLE, FEATHER_GOAL, FINAL_STAGE, RUN_GOALS, STAGE_COUNT, loadStage, resetEvent, saveStage } from './eventState';

type View = 'intro' | 'play' | 'clue' | 'final';

const STAGE_NAMES = ['Tras las plumas', 'La nota del gallinazo', 'Los tres nidos', 'El candado del sendero', 'La ciudad zombi', '¡Atrapa al gallinazo!'];

/** Lo que se cuenta al encontrar cada trozo de la tarjeta (tras las etapas 0 a 3). */
const CLUE_STORY = [
  'Con la quinta pluma aparece algo más: un trozo de tarjeta rota. El gallinazo debió romperla al escapar… Y junto a él, un papelito arrugado.',
  '¡La nota decía la verdad! Allá a lo lejos se ve el árbol más alto. Pegado a la nota venía otro trozo de la tarjeta.',
  '¡Ahí estaba la llave! Y debajo de ella, escondido entre las ramitas, otro trozo de la tarjeta.',
  '¡Clac! El candado se abre y de adentro cae el último trozo. El gallinazo te vio y salió volando con Coco… ¡directo a la ciudad de los perritos zombis! Pero ahí vive un amigo: Jocko. Su jauría va a correr por ti.',
];

/** Lo que pasa al salir de la ciudad zombi (etapa 4), antes de la carrera final. */
const CITY_STORY = '¡La jauría de Jocko no lo dejó descansar ni un segundo! El gallinazo, agotado, vuela bajito hacia el campo con Coco en las garras. Ya casi no puede más… ahora te toca a ti: ¡salta hasta alcanzarlo!';

/**
 * Evento especial «Se han robado a Coco»: anuncio con la animación del robo,
 * cinco etapas (dos carreras y tres acertijos) y la invitación final.
 */
export function EventScreen({ nav, onDone }: { nav: Nav; onDone: () => void }) {
  const { user, isAdmin, config } = useAuth();
  const uid = user?.uid ?? 'anon';
  const [stage, setStage] = useState(() => loadStage(uid));
  const [view, setView] = useState<View>(() => (loadStage(uid) >= FINAL_STAGE ? 'final' : 'intro'));

  const start = () => {
    if (stage < 0) {
      saveStage(uid, 0);
      setStage(0);
    }
    setView('play');
  };

  /** Etapa superada: se guarda el avance y se muestra el trozo encontrado (o el final). */
  const solved = () => {
    const next = stage + 1;
    saveStage(uid, next);
    if (next >= FINAL_STAGE) {
      setStage(next);
      setView('final');
    } else {
      setView('clue');
    }
  };

  const nextStage = () => {
    setStage((s) => s + 1);
    setView('play');
  };

  if (view === 'final') {
    return (
      <Finale
        invite={config.eventInvite}
        onBack={() => {
          // El arcade se desbloquea al salir de la invitación (no antes, para poder leerla).
          onDone();
          nav('menu');
        }}
        onReset={isAdmin ? () => {
          resetEvent(uid);
          setStage(-1);
          setView('intro');
        } : undefined}
      />
    );
  }

  if (view === 'play' && stage === 4) {
    return <JockoRun title={STAGE_NAMES[4]} goal={CITY_GOAL_M} onWin={solved} onExit={() => setView('intro')} />;
  }

  if (view === 'play' && (stage === 0 || stage === 5)) {
    return (
      <RescueRun
        key={stage}
        title={STAGE_NAMES[stage]}
        goal={stage === 0 ? RUN_GOALS.chase : RUN_GOALS.nest}
        feathers={stage === 0 ? FEATHER_GOAL.total : undefined}
        featherEvery={FEATHER_GOAL.every}
        difficulty={stage === 0 ? 0 : 90}
        chase={stage === 5}
        onWin={solved}
        onExit={() => setView('intro')}
      />
    );
  }

  if (view === 'play') {
    return (
      <Shell stage={stage} onBack={() => setView('intro')}>
        {stage === 1 && <CipherPuzzle onSolved={solved} />}
        {stage === 2 && <NestsPuzzle onSolved={solved} />}
        {stage === 3 && <LockPuzzle onSolved={solved} />}
      </Shell>
    );
  }

  if (view === 'clue') {
    // Las etapas 0 a 3 dan un trozo de tarjeta; la ciudad zombi (4) sólo cuenta la historia.
    const clue = stage < CLUES.length ? CLUES[stage] : null;
    return (
      <Shell stage={stage} found={Math.min(CLUES.length, stage + 1)}>
        <div className="center">
          {clue ? (
            <>
              <h2 className="ev-found-title">¡Encontraste un trozo de tarjeta!</h2>
              <div className="ev-piece big"><span aria-hidden>{clue.icon}</span>{clue.text}</div>
              <p>{CLUE_STORY[stage]}</p>
              <p className="muted" style={{ fontSize: '0.92rem' }}>
                {stage + 1 < CLUES.length
                  ? `Llevas ${stage + 1} de ${CLUES.length} trozos. ¿Qué dirá la tarjeta completa?`
                  : 'Ya tienes los 4 trozos… pero primero, ¡Coco!'}
              </p>
            </>
          ) : (
            <>
              <h2 className="ev-found-title">¡El gallinazo está agotado!</h2>
              <p>{CITY_STORY}</p>
            </>
          )}
        </div>
        <button className="btn big block cta" onClick={nextStage} autoFocus>
          {stage === 3 ? '¡A la ciudad zombi!' : stage === 4 ? '¡Atrapar al gallinazo!' : 'Seguir la pista'}
        </button>
      </Shell>
    );
  }

  // ---------- Anuncio del evento ----------
  const resuming = stage >= 0;
  return (
    <div className="screen ev-screen">
      <div className="content">
        <div className="ev-alert">Evento especial</div>
        <h1 className="ev-title">¡{EVENT_TITLE.toUpperCase()}!</h1>
        <Cutscene scene="steal" className="ev-scene" />
        <div className="card ev-card">
          <p className="ev-shout">¡COCO HA SIDO ROBADO POR UN GALLINAZO GIGANTE!</p>
          <p>
            Estaba tomando el sol en el parque cuando una sombra enorme cayó del cielo: un gallinazo
            malvado lo agarró con sus garras y se lo llevó volando hacia la montaña.
          </p>
          <p>
            Sólo dejó un rastro de plumas negras… y sólo hay una persona capaz de seguirlo:
            <strong> {PLAYER_NAME}</strong>. Corre, piensa y resuelve los acertijos del gallinazo
            para traer a Coco de vuelta.
          </p>
          <p className="muted" style={{ fontSize: '0.92rem', marginBottom: 0 }}>
            {STAGE_COUNT} etapas · unos 9 minutos · mientras Coco no aparezca, el arcade queda cerrado.
          </p>
        </div>
        <button className="btn big block cta" onClick={start} autoFocus>
          {resuming ? `Continuar el rescate · etapa ${stage + 1} de ${STAGE_COUNT}` : '¡Rescatar a Coco!'}
        </button>
        {isAdmin && (
          <div className="ev-admin">
            <button className="btn ghost small" onClick={() => nav('admin')}>Administración</button>
            <button
              className="btn ghost small"
              onClick={() => {
                resetEvent(uid);
                setStage(-1);
              }}
            >
              Reiniciar mi avance
            </button>
          </div>
        )}
        <button className="link-btn" onClick={() => void logout()}>Cerrar sesión</button>
      </div>
    </div>
  );
}

/** Marco de los acertijos: título de la etapa, avance y trozos encontrados. */
function Shell({ stage, found = stage, onBack, children }: { stage: number; found?: number; onBack?: () => void; children: ReactNode }) {
  return (
    <div className="screen ev-screen">
      <div className="content">
        <div className="topbar">
          {onBack
            ? <button className="icon-btn" onClick={onBack} aria-label="Volver al anuncio del evento"><BackIcon /></button>
            : <span style={{ width: 44 }} />}
          <h1>{STAGE_NAMES[stage]}</h1>
          <span style={{ width: 44 }} />
        </div>
        <div className="ev-steps" aria-label={`Etapa ${stage + 1} de ${STAGE_COUNT}`}>
          {STAGE_NAMES.map((n, i) => (
            <span key={n} className={`ev-step ${i < stage ? 'done' : i === stage ? 'now' : ''}`} />
          ))}
        </div>
        <div className="card ev-card">{children}</div>
        {found > 0 && (
          <div className="ev-pieces" aria-label="Trozos de tarjeta encontrados">
            {CLUES.slice(0, found).map((c) => (
              <span key={c.text} className="ev-piece"><span aria-hidden>{c.icon}</span>{c.text}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Final: el reencuentro y la tarjeta reconstruida con la invitación. */
function Finale({ invite, onBack, onReset }: { invite: string; onBack: () => void; onReset?: () => void }) {
  useEffect(() => {
    sfx.fanfare();
  }, []);

  const accept = () => {
    const text = '¡Rescaté a Coco del gallinazo gigante! 🐶🪶\n\nY sí: ¡acepto la invitación a celebrarlo en ese lugar que nos encanta! 🎉✨';
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  return (
    <div className="screen ev-screen">
      <Confetti count={44} />
      <div className="content">
        <div className="ev-alert ok">Misión cumplida</div>
        <h1 className="ev-title">¡RESCATASTE A COCO!</h1>
        <Cutscene scene="rescue" className="ev-scene" />
        <div className="card ev-card center">
          <p>
            ¡Lo alcanzaste! El gallinazo soltó a Coco, salió volando del susto y Coco saltó directo a tus brazos.
            Ya está a salvo, moviendo la colita.
          </p>
          <p style={{ marginBottom: 6 }}>Y los cuatro trozos de tarjeta por fin encajan:</p>
          <div className="ev-pieces">
            {CLUES.map((c) => <span key={c.text} className="ev-piece"><span aria-hidden>{c.icon}</span>{c.text}</span>)}
          </div>
          <div className="ev-ticket">
            <div className="ev-ticket-head">Invitación</div>
            <p className="ev-ticket-main">Celebraremos que hemos rescatado a Coco,<br />junto a él</p>
            <div className="ev-ticket-heart" aria-hidden>🐶 ❤️</div>
            <p className="ev-ticket-new">
              Prepárate y prepara a Coco:<br />iremos a un <strong>lugar que nos encanta</strong>.
            </p>
            {invite.trim() && <p className="ev-ticket-details">{invite.trim()}</p>}
          </div>
          <button className="btn whatsapp block" style={{ marginTop: 16 }} onClick={accept}>
            <WhatsAppIcon /> ¡Acepto la invitación!
          </button>
        </div>
        <button className="btn ghost block" onClick={onBack}>Volver a CoCo Arcade</button>
        {onReset && <button className="link-btn" onClick={onReset}>Reiniciar mi avance (admin)</button>}
      </div>
    </div>
  );
}
