import { useEffect, useRef } from 'react';
import { drawPet } from '../game/render';
import { CHARACTERS, MARIA_ISABEL } from '../game/characters';

/** Tamaño virtual de la escena; se escala al ancho disponible. */
const VW = 320;
const VH = 200;
const GROUND = 152;
const COCO = CHARACTERS[0];

type Ctx = CanvasRenderingContext2D;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progreso 0..1 de `t` entre `a` y `b`, suavizado. */
const span = (t: number, a: number, b: number) => ease(clamp01((t - a) / (b - a)));

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, rot = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * El gallinazo gigante: cuerpo negro, gola blanca, cabeza pelada y pico ganchudo.
 * `flap` va de -1 (alas abajo) a 1 (alas arriba); `dir` 1 mira a la derecha.
 */
function drawGallinazo(ctx: Ctx, x: number, y: number, size: number, flap: number, dir: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * size, size);
  // Alas
  ctx.fillStyle = '#26222b';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 6, -7);
    ctx.quadraticCurveTo(s * 28, -16 - flap * 24, s * 52, -4 - flap * 30);
    ctx.lineTo(s * 43, 3 - flap * 22);
    ctx.lineTo(s * 45, 9 - flap * 19);
    ctx.lineTo(s * 33, 5 - flap * 13);
    ctx.lineTo(s * 33, 11 - flap * 10);
    ctx.lineTo(s * 21, 7 - flap * 6);
    ctx.lineTo(s * 6, 8);
    ctx.closePath();
    ctx.fill();
  }
  // Cola
  ctx.beginPath();
  ctx.moveTo(-9, 10);
  ctx.lineTo(-24, 22);
  ctx.lineTo(-13, 21);
  ctx.lineTo(-10, 25);
  ctx.lineTo(-3, 16);
  ctx.closePath();
  ctx.fill();
  // Garras
  ctx.strokeStyle = '#e0b84a';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const gx of [-4, 5]) {
    ctx.moveTo(gx, 16);
    ctx.lineTo(gx, 24);
    ctx.moveTo(gx, 24);
    ctx.lineTo(gx - 3, 28);
    ctx.moveTo(gx, 24);
    ctx.lineTo(gx + 3, 28);
  }
  ctx.stroke();
  // Cuerpo, gola y cabeza
  oval(ctx, 0, 2, 13, 17, '#322c38');
  oval(ctx, 1, -12, 9.5, 5.5, '#efe9e2');
  oval(ctx, 5, -20, 6.8, 6.4, '#b99aa0');
  // Pico ganchudo
  ctx.fillStyle = '#e0b84a';
  ctx.beginPath();
  ctx.moveTo(10, -22);
  ctx.quadraticCurveTo(20, -21, 19, -14);
  ctx.lineTo(16, -16);
  ctx.lineTo(10, -16);
  ctx.closePath();
  ctx.fill();
  // Ojo con ceja de malo
  oval(ctx, 7, -21, 1.7, 1.9, '#1d1620');
  ctx.strokeStyle = '#1d1620';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(3.5, -25);
  ctx.lineTo(10, -22.5);
  ctx.stroke();
  ctx.restore();
}

function drawFeather(ctx: Ctx, x: number, y: number, rot: number, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  oval(ctx, 0, 0, 2.6, 7.5, '#2b2630');
  ctx.strokeStyle = '#8d8494';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(0, 10);
  ctx.stroke();
  ctx.restore();
}

function drawHeart(ctx: Ctx, x: number, y: number, s: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ff5c8a';
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y - s * 0.2, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.2, x, y + s * 0.9);
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx: Ctx, time: number, top: string, bottom: string) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);
  oval(ctx, 268, 34, 17, 17, 'rgba(255, 236, 170, 0.95)');
  for (const [cx, cy, sp] of [[70, 36, 5], [200, 58, 3]] as const) {
    const x = ((cx + time * sp) % (VW + 80)) - 40;
    oval(ctx, x, cy, 22, 8, 'rgba(255,255,255,0.85)');
    oval(ctx, x + 14, cy - 5, 14, 8, 'rgba(255,255,255,0.85)');
    oval(ctx, x - 13, cy - 3, 12, 7, 'rgba(255,255,255,0.85)');
  }
}

function drawMeadow(ctx: Ctx) {
  oval(ctx, 60, GROUND + 6, 130, 42, '#bfe3c6');
  oval(ctx, 270, GROUND + 10, 120, 36, '#b3dcbc');
  ctx.fillStyle = '#a7d8b0';
  ctx.fillRect(0, GROUND - 6, VW, VH - GROUND + 6);
  ctx.fillStyle = '#95cba1';
  ctx.fillRect(0, GROUND + 22, VW, VH);
  for (const [fx, fy, c] of [[30, 170, '#f7a8c0'], [92, 184, '#fff3b0'], [236, 176, '#f7a8c0'], [292, 188, '#ffffff'], [140, 190, '#fff3b0']] as const) {
    oval(ctx, fx, fy, 3, 3, c);
    oval(ctx, fx, fy, 1.2, 1.2, '#f2c14e');
  }
}

/** Escena 1: el gallinazo baja en picada y se lleva a Coco. Se repite. */
function drawSteal(ctx: Ctx, time: number) {
  const t = time % 9.5;
  drawSky(ctx, time, '#bfe6f5', '#eaf7f0');
  drawMeadow(ctx);

  const dive = span(t, 1.4, 3);
  const away = span(t, 3.6, 7);
  const grabbed = t >= 3.3;
  // Posición del gallinazo: fuera (arriba a la derecha) → sobre Coco → fuera (arriba a la izquierda).
  let gx = lerp(350, 162, dive);
  let gy = lerp(-40, 112, dive);
  if (t >= 3.6) {
    gx = lerp(162, -70, away);
    gy = lerp(112, -30, away) - Math.sin(away * Math.PI) * 12;
  }
  const cocoX = grabbed ? gx - 2 : 160;
  const cocoY = grabbed ? gy + 62 : GROUND + 8;

  // Sombra que crece mientras baja
  if (t > 0.8 && t < 4.6) {
    const k = t < 3.6 ? span(t, 0.8, 3) : 1 - span(t, 3.6, 4.6);
    oval(ctx, lerp(200, 160, k), GROUND + 12, 12 + 34 * k, 3 + 7 * k, `rgba(40, 30, 50, ${0.28 * k})`);
  }

  // Plumas que caen por el camino de huida
  for (let i = 0; i < 6; i++) {
    const born = 3.9 + i * 0.42;
    if (t < born) continue;
    const age = t - born;
    const fx = lerp(162, -70, span(born, 3.6, 7)) + Math.sin(age * 3 + i) * 9;
    const startY = lerp(112, -30, span(born, 3.6, 7)) + 20;
    const fy = Math.min(GROUND + 10 + (i % 3) * 5, startY + age * 46);
    const landed = fy >= GROUND + 10 + (i % 3) * 5;
    drawFeather(ctx, fx, fy, landed ? 1.3 : Math.sin(age * 4 + i) * 0.9, t > 8.6 ? 1 - (t - 8.6) / 0.9 : 1);
  }

  // Coco: tranquilo, luego asustado y en las garras
  ctx.save();
  if (grabbed) {
    ctx.translate(cocoX, cocoY);
    ctx.rotate(Math.sin(time * 9) * 0.16);
    ctx.translate(-cocoX, -cocoY);
  }
  drawPet(ctx, COCO, cocoX, cocoY, 56, { facing: 'down', time: grabbed ? time * 2.2 : time, hop: -1 });
  ctx.restore();

  if (t > 2.2 && t < 4.2) {
    // ¡Susto!
    ctx.fillStyle = '#e23b5a';
    ctx.font = '700 22px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', cocoX + 22, cocoY - 40);
  }

  if (t > 1.2 && t < 7.2) {
    const flap = Math.sin(time * (t < 3 ? 9 : 13));
    drawGallinazo(ctx, gx, gy, 1.45, flap, -1);
  }
}

/** Escena 2: María Isabel llega al nido, el gallinazo huye y Coco salta a sus brazos. */
function drawRescue(ctx: Ctx, time: number) {
  const t = time;
  drawSky(ctx, time, '#ffd9b8', '#fdf0e2');
  // Cima de la montaña
  ctx.fillStyle = '#b9a9c9';
  ctx.beginPath();
  ctx.moveTo(-10, VH);
  ctx.lineTo(60, GROUND - 4);
  ctx.quadraticCurveTo(170, GROUND - 22, 290, GROUND - 2);
  ctx.lineTo(VW + 10, VH);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a7d8b0';
  ctx.beginPath();
  ctx.moveTo(52, GROUND);
  ctx.quadraticCurveTo(170, GROUND - 26, 296, GROUND + 2);
  ctx.quadraticCurveTo(170, GROUND - 6, 52, GROUND);
  ctx.fill();

  const nestX = 222;
  const nestY = GROUND - 6;
  // Nido (parte de atrás)
  oval(ctx, nestX, nestY, 34, 11, '#7a5a3c');

  // Coco: en el nido hasta que el gallinazo se va; luego salta hacia María Isabel.
  const jump = span(t, 4.4, 5.3);
  const cocoX = lerp(nestX, 176, jump);
  const cocoY = lerp(nestY + 2, GROUND - 2, jump) - Math.sin(jump * Math.PI) * 26;
  const happy = t > 5.3;
  const cocoBob = happy ? Math.abs(Math.sin(time * 7)) * 5 : 0;
  drawPet(ctx, COCO, cocoX, cocoY - cocoBob, 52, {
    facing: t < 1.2 ? 'down' : 'left', time: happy ? time * 2 : time, hop: jump > 0 && jump < 1 ? jump : -1,
  });

  // Nido (borde delantero con ramitas)
  if (jump < 0.5) {
    ctx.strokeStyle = '#8f6c48';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(nestX, nestY + 3, 34, 9, 0, 0.05 * Math.PI, 0.95 * Math.PI);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#5f452c';
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = nestX - 28 + i * 9;
      ctx.moveTo(a, nestY + 6 + (i % 2) * 3);
      ctx.lineTo(a + 10, nestY + 11 - (i % 3));
    }
    ctx.stroke();
    ctx.lineCap = 'butt';
  }

  // El gallinazo: vigila, se asusta y huye.
  const flee = span(t, 2.4, 4.4);
  if (flee < 1) {
    const gx = lerp(270, 380, flee);
    const gy = lerp(GROUND - 46, -50, flee);
    const flap = t < 2.4 ? -0.75 + Math.sin(time * 2) * 0.08 : Math.sin(time * 15);
    drawGallinazo(ctx, gx, gy, 1.3, flap, t < 2.4 ? -1 : 1);
    if (t > 1.9 && t < 3.1) {
      ctx.fillStyle = '#e23b5a';
      ctx.font = '700 20px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', gx - 26, gy - 34);
    }
  }
  if (t > 2.6 && t < 6) {
    for (let i = 0; i < 4; i++) {
      const age = t - 2.6 - i * 0.3;
      if (age < 0) continue;
      drawFeather(ctx, 268 + i * 7 + Math.sin(age * 3 + i) * 8, Math.min(GROUND + 4, GROUND - 60 + age * 44), Math.sin(age * 4 + i), clamp01(3 - age));
    }
  }

  // María Isabel entra corriendo desde la izquierda.
  const walk = span(t, 0.4, 2.6);
  const mx = lerp(-24, 142, walk);
  const stepping = walk > 0 && walk < 1;
  const hop = stepping ? (time * 3.2) % 1 : -1;
  const mBob = stepping ? Math.sin(hop * Math.PI) * 6 : happy ? Math.abs(Math.sin(time * 7 + 1)) * 4 : 0;
  drawPet(ctx, MARIA_ISABEL, mx, GROUND - mBob, 64, { facing: 'right', time, hop });

  // Corazones al reencontrarse
  if (happy) {
    for (let i = 0; i < 6; i++) {
      const age = ((time - 5.3) * 0.55 + i / 6) % 1;
      drawHeart(ctx, 158 + Math.sin(i * 2.4 + age * 5) * 26, GROUND - 58 - age * 70, 4 + (i % 3) * 1.6, 1 - age);
    }
  }
}

/**
 * Animaciones del evento dibujadas con el mismo código de los personajes del juego:
 * `steal` (el gallinazo se lleva a Coco, en bucle) y `rescue` (el reencuentro).
 */
export function Cutscene({ scene, className }: { scene: 'steal' | 'rescue'; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let scale = 1;
    const resize = () => {
      const w = canvas.clientWidth || 320;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(((w * VH) / VW) * dpr);
      scale = canvas.width / VW;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (time: number) => {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, VW, VH);
      ctx.textAlign = 'left';
      if (scene === 'steal') drawSteal(ctx, time);
      else drawRescue(ctx, time);
    };

    // Con "reducir movimiento" se muestra el momento clave, quieto.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(scene === 'steal' ? 4.6 : 7);
      ro.disconnect();
      const still = new ResizeObserver(() => {
        resize();
        draw(scene === 'steal' ? 4.6 : 7);
      });
      still.observe(canvas);
      return () => still.disconnect();
    }

    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      draw((now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [scene]);

  return <canvas ref={ref} className={className} role="img" aria-label={scene === 'steal' ? 'Un gallinazo gigante se lleva a Coco volando' : 'María Isabel rescata a Coco del nido'} />;
}
