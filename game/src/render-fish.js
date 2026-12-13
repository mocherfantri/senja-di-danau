// render-fish.js — menggambar ikan per spesies: nila berbadan dalam, lele dan
// patin berkumis, gabus memanjang, belut meliuk, koi emas bersirip panjang.
// Semua vektor canvas, tanpa gambar luar.

import { SPECIES } from './config.js';

// Gambar ikan menghadap kiri, berpusat di (x, y), panjang `len` piksel.
// wiggle -1..1 menggerakkan ekor; flip membalik arah hadap.
export function drawFish(ctx, speciesId, x, y, len, { wiggle = 0, flip = false, alpha = 1, silhouette = false } = {}) {
  const sp = SPECIES[speciesId];
  const body = silhouette ? 'rgba(20,16,44,0.55)' : sp.body;
  const fin = silhouette ? 'rgba(20,16,44,0.55)' : sp.fin;
  const belly = silhouette ? 'rgba(20,16,44,0.4)' : sp.belly;
  const stripe = silhouette ? 'rgba(20,16,44,0.6)' : sp.stripe;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -1 : 1, 1);
  ctx.globalAlpha = alpha;
  const L = len / 2;
  const depth = { deep: 0.52, catfish: 0.34, snakehead: 0.3, eel: 0.16, koi: 0.4 }[sp.shape] * len;
  const tailSwing = wiggle * len * 0.14;

  if (sp.shape === 'eel') drawEelBody(ctx, L, depth, wiggle, body, belly);
  else drawBody(ctx, L, depth, tailSwing, body, belly, sp.shape);

  drawTailFin(ctx, L, depth, tailSwing, fin, sp.shape);
  drawDorsalFin(ctx, L, depth, fin, sp.shape);
  if (!silhouette) {
    drawScales(ctx, L, depth, stripe, sp.shape);
    drawEye(ctx, -L * 0.72, -depth * 0.12, len);
    if (sp.shape === 'catfish') drawWhiskers(ctx, -L, depth, stripe);
    if (sp.shape === 'koi') drawKoiPatches(ctx, L, depth, stripe);
  }
  ctx.restore();
}

function drawBody(ctx, L, depth, tailSwing, body, belly, shape) {
  const grad = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L, 0);
  ctx.bezierCurveTo(-L * 0.7, -depth * 0.62, L * 0.25, -depth * 0.58, L * 0.82, -depth * 0.16 + tailSwing * 0.4);
  ctx.quadraticCurveTo(L * 0.95, tailSwing * 0.6, L * 0.82, depth * 0.16 + tailSwing * 0.4);
  ctx.bezierCurveTo(L * 0.25, depth * 0.58, -L * 0.7, depth * 0.62, -L, 0);
  ctx.fill();
  if (shape === 'snakehead') { // rahang gabus yang menonjol
    ctx.beginPath();
    ctx.ellipse(-L * 0.92, depth * 0.14, L * 0.2, depth * 0.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEelBody(ctx, L, depth, wiggle, body, belly) {
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? body : belly;
    ctx.lineWidth = depth * (pass === 0 ? 1 : 0.45);
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const px = -L + t * L * 2;
      const py = Math.sin(t * Math.PI * 2.2 + wiggle * 2.4) * depth * 0.9 * t + (pass ? depth * 0.22 : 0);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

function drawTailFin(ctx, L, depth, tailSwing, fin, shape) {
  ctx.fillStyle = fin;
  ctx.beginPath();
  const tx = L * 0.82, ty = tailSwing * 0.6;
  const spread = shape === 'koi' ? depth * 0.95 : depth * 0.72;
  ctx.moveTo(tx, ty);
  ctx.quadraticCurveTo(L * 1.28, ty - spread, L * 1.34, ty - spread * 0.72 + tailSwing);
  ctx.quadraticCurveTo(L * 1.12, ty + tailSwing * 0.5, L * 1.34, ty + spread * 0.72 + tailSwing);
  ctx.quadraticCurveTo(L * 1.28, ty + spread, tx, ty);
  ctx.fill();
}

function drawDorsalFin(ctx, L, depth, fin, shape) {
  if (shape === 'eel') return;
  ctx.fillStyle = fin;
  ctx.beginPath();
  if (shape === 'snakehead') { // sirip punggung gabus memanjang rendah
    ctx.moveTo(-L * 0.25, -depth * 0.5);
    ctx.quadraticCurveTo(L * 0.4, -depth * 0.78, L * 0.8, -depth * 0.2);
    ctx.quadraticCurveTo(L * 0.3, -depth * 0.42, -L * 0.25, -depth * 0.5);
  } else {
    ctx.moveTo(-L * 0.3, -depth * 0.52);
    ctx.quadraticCurveTo(0, -depth * 1.02, L * 0.42, -depth * 0.5);
    ctx.quadraticCurveTo(0, -depth * 0.62, -L * 0.3, -depth * 0.52);
  }
  ctx.fill();
  // sirip dada
  ctx.beginPath();
  ctx.ellipse(-L * 0.38, depth * 0.3, L * 0.2, depth * 0.16, 0.7, 0, Math.PI * 2);
  ctx.fill();
}

function drawScales(ctx, L, depth, stripe, shape) {
  ctx.strokeStyle = stripe;
  ctx.globalAlpha *= 0.5;
  ctx.lineWidth = 1.6;
  if (shape === 'deep') { // garis-garis vertikal nila/mujair
    for (let i = 0; i < 5; i++) {
      const px = -L * 0.35 + i * L * 0.26;
      ctx.beginPath();
      ctx.moveTo(px, -depth * 0.44);
      ctx.quadraticCurveTo(px + L * 0.08, 0, px, depth * 0.44);
      ctx.stroke();
    }
  } else if (shape === 'snakehead') { // corak belang gabus
    ctx.fillStyle = stripe;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(-L * 0.4 + i * L * 0.24, (i % 2 ? -1 : 1) * depth * 0.14, L * 0.11, depth * 0.24, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else { // garis sisi tubuh
    ctx.beginPath();
    ctx.moveTo(-L * 0.8, 0);
    ctx.quadraticCurveTo(0, depth * 0.1, L * 0.78, 0);
    ctx.stroke();
  }
  ctx.globalAlpha /= 0.5;
}

function drawEye(ctx, x, y, len) {
  const r = Math.max(2.2, len * 0.045);
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241a2e';
  ctx.beginPath(); ctx.arc(x - r * 0.25, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
}

function drawWhiskers(ctx, noseX, depth, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(noseX + 4, dir * depth * 0.1);
    ctx.quadraticCurveTo(noseX - depth * 0.45, dir * depth * 0.4, noseX - depth * 0.8, dir * depth * 0.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(noseX + 8, dir * depth * 0.22);
    ctx.quadraticCurveTo(noseX - depth * 0.3, dir * depth * 0.58, noseX - depth * 0.52, dir * depth * 0.92);
    ctx.stroke();
  }
}

function drawKoiPatches(ctx, L, depth, color) {
  ctx.fillStyle = color;
  ctx.globalAlpha *= 0.75;
  const patches = [[-0.45, -0.1, 0.3], [0.05, 0.12, 0.38], [0.5, -0.14, 0.26]];
  for (const [px, py, pr] of patches) {
    ctx.beginPath();
    ctx.ellipse(px * L, py * depth, pr * L, pr * depth * 0.8, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha /= 0.75;
}
