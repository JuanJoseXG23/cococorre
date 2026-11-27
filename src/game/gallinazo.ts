/**
 * El gallinazo gigante del evento «Se han robado a Coco». Lo usan las
 * animaciones del evento y las dos persecuciones (CoCoCorre y Jockombi).
 */
type Ctx = CanvasRenderingContext2D;

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Cuerpo negro, gola blanca, cabeza pelada y pico ganchudo. Mide unos 104 px
 * de ala a ala con `size` = 1 y su centro está en (x, y).
 * `flap` va de -1 (alas abajo) a 1 (alas arriba); `dir` 1 mira a la derecha.
 */
export function drawGallinazo(ctx: Ctx, x: number, y: number, size: number, flap: number, dir: number) {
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
