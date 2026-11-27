import { useMemo, type CSSProperties } from 'react';

const COLORS = ['#d4849a', '#ecd3a8', '#8fb8a4', '#96b8d2', '#ab9fcb', '#ffd84d', '#ff8fb1'];

/** Confeti para celebrar: puntos, papelitos y tiras que caen girando y meciéndose. */
export function Confetti({ count = 30 }: { count?: number }) {
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const shape = i % 3; // 0 = punto, 1 = papelito, 2 = tira
        const size = 7 + Math.random() * 7;
        return {
          color: COLORS[i % COLORS.length],
          left: Math.random() * 100,
          duration: 2.6 + Math.random() * 2.4,
          delay: Math.random() * 0.9,
          width: shape === 2 ? size * 0.45 : size,
          height: shape === 2 ? size * 1.5 : size,
          radius: shape === 0 ? '50%' : '2px',
          sway: (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 30),
          spin: (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 480),
        };
      }),
    [count],
  );
  return (
    <div className="confetti" aria-hidden>
      {items.map((c, i) => (
        <span
          key={i}
          style={{
            left: `${c.left}%`,
            background: c.color,
            width: c.width,
            height: c.height,
            borderRadius: c.radius,
            animationDuration: `${c.duration}s`,
            animationDelay: `${c.delay}s`,
            '--sway': `${c.sway}px`,
            '--spin': `${c.spin}deg`,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

export function Loading({ text = 'Cargando...' }: { text?: string }) {
  return (
    <div className="center" style={{ padding: 24 }} role="status" aria-live="polite">
      <div className="loading-dots" aria-hidden><span /><span /><span /></div>
      <p className="muted" style={{ marginBottom: 0 }}>{text}</p>
    </div>
  );
}
