// render-scene.js — lukisan danau senja: langit bergradasi, matahari turun,
// bukit berlapis, air berkilau, perahu dan pemancing, dermaga/rumpun bambu
// sesuai spot, pelampung, senar, riak, dan percikan.

import { VIEW } from './config.js';
import { drawFish } from './render-fish.js';

const W = VIEW.width, H = VIEW.height, WL = VIEW.waterline;

// Campur dua warna hex untuk transisi fase sore yang mulus.
export function mixColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

export function drawSky(ctx, phase, blend, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, WL);
  grad.addColorStop(0, mixColor(phase.sky[2], blend.sky[2], blend.t));
  grad.addColorStop(0.55, mixColor(phase.sky[1], blend.sky[1], blend.t));
  grad.addColorStop(1, mixColor(phase.sky[0], blend.sky[0], blend.t));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WL + 2);

  // bintang awal malam
  if (blend.starAlpha > 0.02) {
    ctx.fillStyle = `rgba(255,244,214,${blend.starAlpha})`;
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173.3) % W, sy = (i * 97.7) % 240;
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + i * 1.7);
      ctx.globalAlpha = blend.starAlpha * (0.35 + tw * 0.65);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // matahari + halo
  const sunX = 880, sunY = phase.sunY + (blend.sunY - phase.sunY) * blend.t;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  halo.addColorStop(0, 'rgba(255,230,170,0.85)');
  halo.addColorStop(0.25, 'rgba(255,190,110,0.35)');
  halo.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(sunX, sunY, 38, 0, Math.PI * 2); ctx.fill();

  drawClouds(ctx, time);
  drawBirds(ctx, time);
  drawHills(ctx);
}

function drawClouds(ctx, time) {
  ctx.fillStyle = 'rgba(255,205,170,0.5)';
  const clouds = [[180, 96, 150], [520, 64, 110], [1020, 120, 170], [760, 170, 90]];
  for (const [cx, cy, cw] of clouds) {
    const x = ((cx + time * 4) % (W + 320)) - 160;
    for (const [ox, oy, r] of [[0, 0, 0.32], [-0.34, 6, 0.24], [0.36, 8, 0.26], [0.05, -12, 0.24]]) {
      ctx.beginPath();
      ctx.ellipse(x + ox * cw, cy + oy, cw * r, cw * r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBirds(ctx, time) {
  ctx.strokeStyle = 'rgba(43,26,54,0.75)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 260 + time * 26) % (W + 160)) - 80;
    const by = 92 + i * 26 + Math.sin(time * 1.3 + i) * 8;
    const flap = Math.sin(time * 7 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

function drawHills(ctx) {
  const layers = [
    { color: 'rgba(122,74,110,0.65)', base: WL - 58, amp: 66, seed: 1.7 },
    { color: 'rgba(84,50,88,0.85)', base: WL - 26, amp: 52, seed: 4.2 },
    { color: '#3c274e', base: WL + 2, amp: 34, seed: 8.9 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, WL + 2);
    for (let x = 0; x <= W; x += 32) {
      const y = layer.base - Math.abs(Math.sin(x * 0.004 + layer.seed)) * layer.amp
        - Math.sin(x * 0.011 + layer.seed * 2) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, WL + 2);
    ctx.closePath();
    ctx.fill();
  }
  // siluet pohon di tepi jauh
  ctx.fillStyle = '#2c1c3e';
  for (let i = 0; i < 26; i++) {
    const tx = (i * 197.3) % W;
    const th = 22 + (i * 37 % 26);
    ctx.beginPath();
    ctx.moveTo(tx - 11, WL + 2); ctx.lineTo(tx, WL + 2 - th); ctx.lineTo(tx + 11, WL + 2);
    ctx.closePath(); ctx.fill();
  }
}

export function drawWater(ctx, phase, blend, time) {
  const grad = ctx.createLinearGradient(0, WL, 0, H);
  grad.addColorStop(0, mixColor(phase.water[0], blend.water[0], blend.t));
  grad.addColorStop(1, mixColor(phase.water[1], blend.water[1], blend.t));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WL, W, H - WL);

  // jalan cahaya matahari di air
  const sunX = 880;
  for (let i = 0; i < 46; i++) {
    const y = WL + 8 + i * 5.6;
    const spread = 26 + i * 4.4;
    const wobble = Math.sin(time * 2.2 + i * 1.35) * (8 + i * 0.5);
    const len = spread * (0.45 + 0.4 * Math.abs(Math.sin(i * 2.7 + time * 1.6)));
    ctx.fillStyle = `rgba(255,214,140,${0.34 - i * 0.006})`;
    ctx.beginPath();
    ctx.ellipse(sunX + wobble, y, len, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // kilau riak umum
  ctx.fillStyle = 'rgba(255,226,190,0.16)';
  for (let i = 0; i < 60; i++) {
    const x = (i * 211.7 + Math.sin(time * 0.9 + i) * 14) % W;
    const y = WL + 14 + (i * 53.3) % (H - WL - 30);
    ctx.beginPath();
    ctx.ellipse(x, y, 14 + (i % 5) * 7, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // garis permukaan
  ctx.fillStyle = 'rgba(255,236,200,0.5)';
  ctx.fillRect(0, WL - 1, W, 2);
}

// Bayangan ikan yang lalu-lalang di bawah permukaan (ambient, bukan target).
export function drawAmbientFish(ctx, time) {
  for (let i = 0; i < 4; i++) {
    const speed = 26 + i * 9;
    const x = ((i * 431 + time * speed) % (W + 300)) - 150;
    const y = WL + 74 + i * 46 + Math.sin(time * 0.8 + i * 2) * 9;
    drawFish(ctx, ['nila', 'patin', 'gabus', 'lele'][i], x, y, 74 + i * 14,
      { wiggle: Math.sin(time * 5 + i * 2), silhouette: true, alpha: 0.5 });
  }
}

// Perahu kayu + pemancing bertopi caping. rodTip dihitung dari pose joran.
export function boatGeometry(spotId) {
  return { hullX: spotId === 'tengah' ? 210 : 168, hullY: WL + 66 };
}

export function drawBoatAndAngler(ctx, spotId, time, pose) {
  const { hullX, hullY } = boatGeometry(spotId);
  const bob = Math.sin(time * 1.4) * 3;
  const y = hullY + bob;
  ctx.save();
  ctx.translate(hullX, y);

  // bayangan perahu di air
  ctx.fillStyle = 'rgba(16,10,34,0.4)';
  ctx.beginPath(); ctx.ellipse(6, 40, 138, 13, 0, 0, Math.PI * 2); ctx.fill();

  // lambung
  const hull = ctx.createLinearGradient(0, -16, 0, 44);
  hull.addColorStop(0, '#8a5a36'); hull.addColorStop(1, '#5d3a20');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-128, -14);
  ctx.quadraticCurveTo(-112, 30, -58, 40);
  ctx.lineTo(88, 40);
  ctx.quadraticCurveTo(132, 26, 142, -20);
  ctx.quadraticCurveTo(60, -4, -128, -14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(46,28,14,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-118 + i * 6, 2 + i * 12);
    ctx.quadraticCurveTo(10, 14 + i * 12, 128 - i * 10, -4 + i * 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#a06a3e';
  ctx.fillRect(-96, -20, 196, 9); // bibir perahu
  // keranjang ikan + ember umpan
  ctx.fillStyle = '#c9a25e';
  ctx.beginPath(); ctx.moveTo(58, -20); ctx.lineTo(102, -20); ctx.lineTo(96, -46); ctx.lineTo(64, -46); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(110,78,34,0.8)';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(62 + i * 11, -46); ctx.lineTo(60 + i * 11, -20); ctx.stroke(); }
  ctx.fillStyle = '#7a4a72';
  ctx.beginPath(); ctx.moveTo(-104, -20); ctx.lineTo(-74, -20); ctx.lineTo(-78, -42); ctx.lineTo(-100, -42); ctx.closePath(); ctx.fill();

  drawAngler(ctx, pose, time);
  ctx.restore();
  return rodTipPosition(hullX, y, pose);
}

// Pose joran: sudut & lentur mengikuti keadaan (siap, ayun lempar, tarik ikan).
export function rodTipPosition(hullX, hullY, pose) {
  const handX = hullX + 26, handY = hullY - 96;
  const len = 252;
  const bend = pose.bend || 0;
  const tipX = handX + Math.cos(pose.angle) * len - bend * 46;
  const tipY = handY + Math.sin(pose.angle) * len + bend * 58;
  return { handX, handY, tipX, tipY, len };
}

function drawAngler(ctx, pose, time) {
  const hipX = 6, hipY = -22;
  const lean = pose.lean || 0;
  const shoulderX = hipX + 8 + lean * 16, shoulderY = hipY - 62;
  const headX = shoulderX + 4 + lean * 8, headY = shoulderY - 26;
  ctx.lineCap = 'round';
  // kaki duduk bersila
  ctx.strokeStyle = '#37455e'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.quadraticCurveTo(hipX + 34, hipY + 4, hipX + 52, hipY - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.quadraticCurveTo(hipX - 26, hipY + 6, hipX - 44, hipY); ctx.stroke();
  // badan kaos senja
  ctx.strokeStyle = '#c65d3f'; ctx.lineWidth = 27;
  ctx.beginPath(); ctx.moveTo(hipX, hipY - 4); ctx.lineTo(shoulderX, shoulderY); ctx.stroke();
  ctx.strokeStyle = '#a84a30'; ctx.lineWidth = 27;
  ctx.beginPath(); ctx.moveTo(hipX + 1, hipY - 16); ctx.lineTo(shoulderX - 1, shoulderY + 14); ctx.stroke();
  // lengan memegang joran (dua tangan)
  const handX = 26, handY = -96;
  ctx.strokeStyle = '#d99a68'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY + 4);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY + 16, handX + 8, handY + 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX + 14, shoulderY + 30, handX - 4, handY + 26); ctx.stroke();
  // kepala + caping
  ctx.fillStyle = '#e0a878';
  ctx.beginPath(); ctx.arc(headX, headY, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c87a';
  ctx.beginPath();
  ctx.moveTo(headX - 34, headY - 8);
  ctx.quadraticCurveTo(headX, headY - 38, headX + 36, headY - 8);
  ctx.quadraticCurveTo(headX, headY + 2, headX - 34, headY - 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,110,44,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(headX - 24, headY - 10); ctx.quadraticCurveTo(headX, headY - 26, headX + 26, headY - 10); ctx.stroke();
  // joran melengkung ke ujung
  const tip = rodTipPosition(0, 0, pose);
  ctx.strokeStyle = '#4c3220'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX - 14, handY + 34);
  ctx.quadraticCurveTo(handX + Math.cos(pose.angle) * 130, handY + 34 + Math.sin(pose.angle) * 130,
    tip.tipX, tip.tipY);
  ctx.stroke();
  ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(handX + Math.cos(pose.angle) * 120, handY + 34 + Math.sin(pose.angle) * 120);
  ctx.quadraticCurveTo(handX + Math.cos(pose.angle) * 195, handY + 34 + Math.sin(pose.angle) * 195,
    tip.tipX, tip.tipY);
  ctx.stroke();
  // gulungan reel
  ctx.fillStyle = '#2e2a3a';
  ctx.beginPath(); ctx.arc(handX + 4, handY + 26, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a25e';
  ctx.beginPath(); ctx.arc(handX + 4, handY + 26, 4, 0, Math.PI * 2); ctx.fill();
  void time;
}

// Dekorasi spot: dermaga kayu / rumpun bambu / pelampung penanda tengah danau.
export function drawSpotDecor(ctx, spotId, time) {
  if (spotId === 'dermaga') {
    ctx.fillStyle = '#5d3f28';
    for (const px of [36, 120, 204]) ctx.fillRect(px, WL - 64, 13, 150);
    ctx.fillStyle = '#7d5636';
    ctx.fillRect(0, WL - 78, 252, 15);
    ctx.fillStyle = 'rgba(46,28,14,0.55)';
    for (let x = 8; x < 252; x += 34) ctx.fillRect(x, WL - 78, 3, 15);
    // lentera dermaga
    drawLantern(ctx, 226, WL - 118, time);
    ctx.fillStyle = '#4c3220'; ctx.fillRect(222, WL - 112, 7, 36);
  } else if (spotId === 'rumpun') {
    for (let i = 0; i < 9; i++) {
      const bx = 18 + i * 30 + Math.sin(i * 2.4) * 8;
      const sway = Math.sin(time * 0.9 + i) * 5;
      ctx.strokeStyle = i % 2 ? '#4d6b3a' : '#5d7f45';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(bx, WL + 40);
      ctx.quadraticCurveTo(bx + sway * 0.4, WL - 130, bx + sway, WL - 238 - (i % 3) * 34);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(30,46,22,0.7)'; ctx.lineWidth = 2;
      for (let s = 1; s < 5; s++) {
        const sy = WL + 40 - s * 58;
        ctx.beginPath(); ctx.moveTo(bx - 5 + sway * s * 0.16, sy); ctx.lineTo(bx + 5 + sway * s * 0.16, sy); ctx.stroke();
      }
      // daun bambu
      ctx.strokeStyle = '#6b9152'; ctx.lineWidth = 3;
      for (let leaf = 0; leaf < 4; leaf++) {
        const ly = WL - 190 - leaf * 26 - (i % 3) * 20;
        ctx.beginPath();
        ctx.moveTo(bx + sway, ly);
        ctx.quadraticCurveTo(bx + sway + 30, ly - 12, bx + sway + 52, ly + 6);
        ctx.stroke();
      }
    }
  } else {
    // pelampung penanda + lentera apung di tengah danau
    const fy = WL + 34 + Math.sin(time * 1.6) * 4;
    ctx.fillStyle = '#c2503f';
    ctx.beginPath(); ctx.ellipse(1130, fy, 30, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6e3c2'; ctx.fillRect(1104, fy - 4, 52, 7);
    drawLantern(ctx, 1130, fy - 34, time);
  }
}

function drawLantern(ctx, x, y, time) {
  const flicker = 0.85 + Math.sin(time * 9 + x) * 0.15;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 52);
  glow.addColorStop(0, `rgba(255,196,96,${0.55 * flicker})`);
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 54, y - 54, 108, 108);
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(x - 9, y - 14, 18, 26);
  ctx.fillStyle = `rgba(255,214,130,${flicker})`;
  ctx.fillRect(x - 6, y - 10, 12, 18);
}

// Senar dari ujung joran ke pelampung/ikan: kendur melengkung, kencang lurus
// dan berubah warna mengikuti ketegangan.
export function drawLine(ctx, tip, target, tension) {
  const sag = Math.max(0, 90 * (1 - tension * 1.15));
  const midX = (tip.tipX + target.x) / 2;
  const midY = Math.max(tip.tipY, target.y) + sag * 0.4;
  ctx.strokeStyle = tension > 0.82 ? 'rgba(255,92,72,0.95)'
    : tension > 0.4 ? 'rgba(255,240,210,0.95)' : 'rgba(255,240,210,0.55)';
  ctx.lineWidth = tension > 0.82 ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip, time) {
  const bobY = y + Math.sin(time * 2.4 + x * 0.05) * 2.5 + dip * 15;
  ctx.save();
  ctx.translate(x, bobY);
  ctx.rotate(Math.sin(time * 2 + x) * 0.12 + dip * 0.5);
  ctx.fillStyle = '#e23b2e';
  ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff6e6';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#2e2a3a';
  ctx.fillRect(-1.6, -24, 3.2, 15);
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath(); ctx.arc(0, -26, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // riak mengelilingi pelampung
  ctx.strokeStyle = 'rgba(255,236,200,0.45)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 2; i++) {
    const r = 16 + ((time * 22 + i * 17 + x) % 34);
    ctx.globalAlpha = Math.max(0, 0.5 - r / 90);
    ctx.beginPath(); ctx.ellipse(x, y + 5, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return bobY;
}

// Percikan & gelembung saat ikan melawan / terangkat.
export class Particles {
  constructor() { this.items = []; }
  splash(x, y, count, power = 1) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const speed = (90 + Math.random() * 230) * power;
      this.items.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 0.55 + Math.random() * 0.5, age: 0, r: 1.8 + Math.random() * 3.2,
      });
    }
  }
  ring(x, y) { this.items.push({ ring: true, x, y, age: 0, life: 0.9 }); }
  update(dt) {
    for (const p of this.items) {
      p.age += dt;
      if (!p.ring) { p.vy += 640 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    }
    this.items = this.items.filter((p) => p.age < p.life);
  }
  draw(ctx) {
    for (const p of this.items) {
      const t = p.age / p.life;
      if (p.ring) {
        ctx.strokeStyle = `rgba(255,240,210,${0.65 * (1 - t)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 14 + t * 74, (14 + t * 74) * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(255,244,220,${0.9 * (1 - t)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

// Kunang-kunang muncul saat awal malam.
export function drawFireflies(ctx, time, alpha) {
  if (alpha <= 0.02) return;
  for (let i = 0; i < 26; i++) {
    const x = (i * 149.3 + Math.sin(time * 0.6 + i * 2.2) * 46) % W;
    const y = WL - 40 + (i * 67.7) % 190 + Math.cos(time * 0.8 + i) * 16;
    const glow = 0.5 + 0.5 * Math.sin(time * 2.6 + i * 3.1);
    ctx.fillStyle = `rgba(255,240,150,${alpha * glow * 0.9})`;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}
