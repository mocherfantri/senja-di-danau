// render-hud.js — antarmuka di atas danau: bilah hari & target, tab spot,
// meter tenaga lempar, meter ketegangan senar, kartu tangkapan, logbook
// hasil hari ini, toko umpan/joran, layar judul dan akhir hari.

import { VIEW, SPOTS, BAITS, RODS, SPECIES } from './config.js';
import { drawFish } from './render-fish.js';

const W = VIEW.width, H = VIEW.height;
export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(34,20,48,${alpha})`;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, { size = 18, color = '#fff3da', align = 'left', bold = false } = {}) {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawTopHud(ctx, world, stateLabel) {
  panel(ctx, 18, 14, 620, 64);
  text(ctx, `Hari ${world.day} · ${world.phase.name}`, 38, 36, { size: 21, bold: true });
  // matahari kecil berjalan di garis sore = sisa waktu
  const frac = world.dayFraction;
  ctx.strokeStyle = 'rgba(255,214,140,0.45)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(42, 63); ctx.lineTo(142, 63); ctx.stroke();
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath(); ctx.arc(42 + frac * 100, 63 - Math.sin(frac * Math.PI) * 7, 6.5, 0, Math.PI * 2); ctx.fill();
  const mins = Math.max(0, Math.ceil(world.timeLeft));
  text(ctx, `Sisa sore ${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`, 158, 62, { size: 16, color: '#f2cf9e' });

  // target koin hari ini
  text(ctx, `Target hari ini`, 330, 32, { size: 15, color: '#f2cf9e' });
  ctx.fillStyle = 'rgba(255,243,218,0.18)';
  roundRect(ctx, 330, 44, 210, 16, 8); ctx.fill();
  const fill = Math.min(1, world.earnedToday / world.target);
  const grad = ctx.createLinearGradient(330, 0, 540, 0);
  grad.addColorStop(0, '#ffb26b'); grad.addColorStop(1, '#ffd23d');
  ctx.fillStyle = grad;
  if (fill > 0.02) { roundRect(ctx, 330, 44, 210 * fill, 16, 8); ctx.fill(); }
  text(ctx, `${world.earnedToday} / ${world.target} koin`, 552, 52, { size: 17, bold: true, color: world.targetMet ? '#9fe8a8' : '#fff3da' });

  // koin & jumlah tangkapan
  panel(ctx, W - 330, 14, 312, 64);
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath(); ctx.arc(W - 292, 46, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a86e12';
  ctx.font = `700 16px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('k', W - 292, 47);
  text(ctx, `${world.coins} koin`, W - 268, 46, { size: 21, bold: true });
  drawFish(ctx, 'nila', W - 104, 46, 40, { wiggle: 0.3 });
  text(ctx, `× ${world.logbook.length}`, W - 72, 46, { size: 20, bold: true });

  if (stateLabel) text(ctx, stateLabel, W / 2, 104, { size: 17, color: 'rgba(255,243,218,0.92)', align: 'center' });
}

export function drawSpotTabs(ctx, world) {
  const tabW = 196, gap = 12, x0 = W - (tabW * 3 + gap * 2) - 18, y = H - 64;
  SPOTS.forEach((spot, i) => {
    const x = x0 + i * (tabW + gap);
    const active = i === world.spotIndex;
    ctx.fillStyle = active ? 'rgba(255,178,107,0.92)' : 'rgba(34,20,48,0.72)';
    roundRect(ctx, x, y, tabW, 48, 12); ctx.fill();
    ctx.strokeStyle = active ? '#ffe9b0' : 'rgba(255,214,140,0.35)';
    ctx.lineWidth = active ? 2.4 : 1.4; ctx.stroke();
    text(ctx, `${i + 1} · ${spot.name}`, x + tabW / 2, y + 24,
      { size: 17, bold: active, align: 'center', color: active ? '#3a1c2e' : '#fff3da' });
  });
  // umpan & joran aktif + petunjuk toko/log
  panel(ctx, 18, H - 64, 430, 48, 0.72);
  text(ctx, `Umpan: ${world.bait.name}   ·   ${world.rod.name}`, 36, H - 40, { size: 16 });
  text(ctx, 'B toko · L logbook', 432, H - 40, { size: 15, color: '#f2cf9e', align: 'right' });
}

// Meter tenaga saat menahan untuk melempar: zona hijau = zona manis spot.
export function drawPowerMeter(ctx, power, sweet) {
  const x = W / 2 - 230, y = H - 128, w = 460, h = 26;
  panel(ctx, x - 16, y - 34, w + 32, 78, 0.8);
  text(ctx, 'TENAGA LEMPAR — lepas di zona emas!', W / 2, y - 16, { size: 16, bold: true, align: 'center' });
  ctx.fillStyle = 'rgba(255,243,218,0.16)';
  roundRect(ctx, x, y, w, h, 13); ctx.fill();
  ctx.fillStyle = 'rgba(255,210,61,0.75)';
  roundRect(ctx, x + w * sweet[0], y, w * (sweet[1] - sweet[0]), h, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.7, '#ffd23d'); grad.addColorStop(1, '#ff7a59');
  ctx.fillStyle = grad;
  if (power > 0.01) { roundRect(ctx, x, y, w * power, h, 13); ctx.fill(); }
  ctx.fillStyle = '#fff3da';
  ctx.fillRect(x + w * power - 2, y - 5, 4, h + 10);
}

// Meter ketegangan saat menarik ikan: jaga jarum di zona hijau.
export function drawTensionMeter(ctx, fight, fishName) {
  const x = W / 2 - 260, y = 128, w = 520, h = 30;
  panel(ctx, x - 18, y - 40, w + 36, 96, 0.82);
  const band = fight.tensionBand();
  const label = band === 'danger' ? 'SENAR MAU PUTUS — LEPAS!'
    : band === 'slack' ? 'Terlalu kendur — ikan menjauh!'
    : band === 'green' ? 'Pas! Terus gulung!'
    : 'Tahan untuk menggulung, lepas saat ikan menyentak';
  text(ctx, `${fishName} melawan!  ${label}`, W / 2, y - 20,
    { size: 17, bold: true, align: 'center', color: band === 'danger' ? '#ff9a86' : '#fff3da' });
  ctx.fillStyle = 'rgba(255,243,218,0.16)';
  roundRect(ctx, x, y, w, h, 15); ctx.fill();
  const greenX = x + w * (0.55 - fight.safeZone / 2);
  ctx.fillStyle = 'rgba(127,208,138,0.8)';
  roundRect(ctx, greenX, y, w * fight.safeZone, h, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,92,72,0.85)';
  roundRect(ctx, x + w * 0.85, y, w * 0.15, h, 10); ctx.fill();
  const needleX = x + w * Math.min(1, fight.tension);
  ctx.fillStyle = '#fff3da';
  ctx.beginPath();
  ctx.moveTo(needleX, y - 8); ctx.lineTo(needleX - 8, y - 20); ctx.lineTo(needleX + 8, y - 20);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(needleX - 2, y - 4, 4, h + 8);
  // jarak ikan ke perahu
  text(ctx, 'Jarak ke perahu', x, y + h + 18, { size: 14, color: '#f2cf9e' });
  ctx.fillStyle = 'rgba(255,243,218,0.16)';
  roundRect(ctx, x + 130, y + h + 10, w - 130, 13, 7); ctx.fill();
  ctx.fillStyle = '#7fd0e8';
  roundRect(ctx, x + 130, y + h + 10, (w - 130) * (1 - fight.distance), 13, 7); ctx.fill();
}

export function drawBiteMark(ctx, x, y, time) {
  const bounce = Math.abs(Math.sin(time * 9)) * 10;
  ctx.save();
  ctx.translate(x, y - 64 - bounce);
  ctx.fillStyle = '#ffd23d';
  ctx.strokeStyle = '#7a3a12';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  text(ctx, '!', 0, 2, { size: 36, bold: true, align: 'center', color: '#7a3a12' });
  ctx.restore();
  // cincin kejut di permukaan
  ctx.strokeStyle = 'rgba(255,210,61,0.8)';
  ctx.lineWidth = 3;
  const r = 26 + (time * 90) % 46;
  ctx.globalAlpha = Math.max(0, 0.85 - (r - 26) / 60);
  ctx.beginPath(); ctx.ellipse(x, y + 6, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
}

// Kartu tangkapan: spesies, berat, nilai — bukti tangkapan terhitung.
export function drawCatchCard(ctx, fish, world, time) {
  const w = 470, h = 252, x = W / 2 - w / 2, y = 150;
  panel(ctx, x, y, w, h, 0.88);
  if (fish.rare) {
    ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 3;
    roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 12); ctx.stroke();
  }
  text(ctx, fish.rare ? 'TANGKAPAN LANGKA!' : 'DAPAT IKAN!', W / 2, y + 34,
    { size: 26, bold: true, align: 'center', color: fish.rare ? '#ffd23d' : '#9fe8a8' });
  drawFish(ctx, fish.speciesId, W / 2, y + 104, 196, { wiggle: Math.sin(time * 6) * 0.7 });
  text(ctx, fish.name, W / 2, y + 168, { size: 30, bold: true, align: 'center' });
  text(ctx, `${fish.kg.toFixed(1)} kg   ·   +${fish.value} koin`, W / 2, y + 202,
    { size: 22, align: 'center', color: '#ffd98a' });
  text(ctx, `Tangkapan ke-${world.logbook.length} hari ini · total ${world.earnedToday} / ${world.target} koin`,
    W / 2, y + 230, { size: 15, align: 'center', color: '#f2cf9e' });
}

// Logbook: catatan hasil hari ini, berapa nilai sore ini.
export function drawLogbook(ctx, world) {
  const w = 520, h = 470, x = W / 2 - w / 2, y = 118;
  panel(ctx, x, y, w, h, 0.9);
  text(ctx, `Logbook Hari ${world.day} — hasil sore ini`, W / 2, y + 38, { size: 24, bold: true, align: 'center' });
  const summary = world.daySummary();
  if (world.logbook.length === 0) {
    text(ctx, 'Belum ada tangkapan. Lempar joranmu!', W / 2, y + 120, { size: 18, align: 'center', color: '#f2cf9e' });
  }
  world.logbook.slice(0, 7).forEach((fish, i) => {
    const ry = y + 84 + i * 42;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,243,218,0.07)'; roundRect(ctx, x + 24, ry - 19, w - 48, 38, 9); ctx.fill(); }
    drawFish(ctx, fish.speciesId, x + 78, ry, 74, { wiggle: 0.25 });
    text(ctx, fish.name, x + 132, ry, { size: 18, bold: fish.rare, color: fish.rare ? '#ffd23d' : '#fff3da' });
    text(ctx, `${fish.kg.toFixed(1)} kg`, x + 330, ry, { size: 17, color: '#f2cf9e' });
    text(ctx, `+${fish.value}`, x + w - 44, ry, { size: 18, bold: true, align: 'right', color: '#ffd98a' });
  });
  const footY = y + h - 52;
  ctx.strokeStyle = 'rgba(255,214,140,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 28, footY - 26); ctx.lineTo(x + w - 28, footY - 26); ctx.stroke();
  text(ctx, `${summary.count} ekor · ${summary.kg.toFixed(1)} kg · senilai ${summary.earned} koin`,
    W / 2, footY, { size: 19, bold: true, align: 'center' });
  text(ctx, summary.best ? `Terbaik: ${summary.best.name} ${summary.best.kg.toFixed(1)} kg (+${summary.best.value})` : '',
    W / 2, footY + 28, { size: 15, align: 'center', color: '#f2cf9e' });
  text(ctx, 'Tekan L / klik untuk kembali mancing', W / 2, y + h - 16, { size: 13, align: 'center', color: 'rgba(242,207,158,0.8)' });
}

// Toko warung tepi danau: umpan & joran dibeli dari hasil tangkapan.
export function drawShop(ctx, world, cursor) {
  const w = 760, h = 500, x = W / 2 - w / 2, y = 104;
  panel(ctx, x, y, w, h, 0.92);
  text(ctx, 'Warung Tepi Danau — toko umpan & joran', W / 2, y + 38, { size: 25, bold: true, align: 'center' });
  text(ctx, `Koinmu: ${world.coins}   ·   hasil hari ini ${world.earnedToday} / ${world.target}`,
    W / 2, y + 70, { size: 17, align: 'center', color: '#ffd98a' });

  const rows = [
    ...BAITS.map((bait, i) => ({ kind: 'bait', index: i, item: bait,
      owned: world.ownedBaits.has(bait.id), active: world.baitIndex === i })),
    ...RODS.map((rod, i) => ({ kind: 'rod', index: i, item: rod,
      owned: world.ownedRods.has(rod.id), active: world.rodIndex === i })),
  ];
  rows.forEach((row, i) => {
    const ry = y + 104 + i * 50;
    const selected = cursor === i;
    if (selected) { ctx.fillStyle = 'rgba(255,178,107,0.22)'; roundRect(ctx, x + 26, ry - 22, w - 52, 46, 10); ctx.fill(); }
    const tag = row.active ? 'DIPAKAI' : row.owned ? 'punya' : `${row.item.price} koin`;
    const afford = row.owned || world.coins >= row.item.price;
    text(ctx, `${row.kind === 'bait' ? 'Umpan' : 'Joran'} · ${row.item.name}`, x + 48, ry,
      { size: 19, bold: selected, color: afford ? '#fff3da' : 'rgba(255,243,218,0.45)' });
    text(ctx, row.item.blurb, x + 368, ry, { size: 15, color: '#f2cf9e' });
    text(ctx, tag, x + w - 48, ry, { size: 17, bold: true, align: 'right',
      color: row.active ? '#9fe8a8' : afford ? '#ffd98a' : '#ff9a86' });
  });
  text(ctx, '← → / A D pilih · Enter beli/pakai · B tutup toko', W / 2, y + h - 24,
    { size: 15, align: 'center', color: 'rgba(242,207,158,0.9)' });
  return rows;
}

export function drawToast(ctx, toast) {
  if (!toast) return;
  const w = Math.min(760, 60 + toast.length * 10.5);
  panel(ctx, W / 2 - w / 2, H - 196, w, 46, 0.85);
  text(ctx, toast, W / 2, H - 173, { size: 18, bold: true, align: 'center' });
}

export function drawTitleScreen(ctx, world, time) {
  ctx.fillStyle = 'rgba(24,12,38,0.42)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'SENJA DI DANAU', W / 2, 168, { size: 76, bold: true, align: 'center', color: '#ffe9b0' });
  text(ctx, 'Mancing Sore — kejar target koin sebelum gelap', W / 2, 222, { size: 24, align: 'center', color: '#ffd9ae' });
  drawFish(ctx, 'koi', W / 2 - 330, 300, 150, { wiggle: Math.sin(time * 4) * 0.6 });
  drawFish(ctx, 'gabus', W / 2 + 330, 300, 170, { wiggle: Math.sin(time * 4 + 2) * 0.6, flip: true });
  const lines = [
    'TAHAN klik / Spasi: isi tenaga lempar — LEPAS di zona emas',
    'Pelampung tenggelam + tanda ! : SENTAK (klik / Spasi) — ketukan kecil itu tipuan lele!',
    'Saat ikan melawan: TAHAN untuk menggulung, LEPAS saat senar mau putus',
    '1/2/3 ganti spot · B toko umpan & joran · L logbook · P jeda',
    'Spot & jam mengubah ikan: lele bangun saat gelap, koi emas di tengah danau',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 356 + i * 34, { size: 19, align: 'center' }));
  const pulse = 0.72 + Math.sin(time * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'Klik atau tekan Spasi untuk mulai mancing', W / 2, 580,
    { size: 27, bold: true, align: 'center', color: '#ffd23d' });
  ctx.globalAlpha = 1;
  text(ctx, `Hari ${world.day} · target ${world.target} koin · modal ${world.coins} koin`,
    W / 2, 624, { size: 17, align: 'center', color: '#f2cf9e' });
}

export function drawDayEnd(ctx, world, won) {
  ctx.fillStyle = 'rgba(18,10,32,0.62)';
  ctx.fillRect(0, 0, W, H);
  const summary = world.daySummary();
  text(ctx, won ? 'TARGET TERCAPAI!' : 'SORE BERAKHIR', W / 2, 176,
    { size: 58, bold: true, align: 'center', color: won ? '#9fe8a8' : '#ffb26b' });
  text(ctx, won
    ? `Hari ${world.day} tuntas: ${summary.earned} koin dari target ${world.target}.`
    : `Hari ${world.day}: ${summary.earned} dari ${world.target} koin. Besok coba lagi!`,
    W / 2, 228, { size: 22, align: 'center' });
  const w = 560, x = W / 2 - w / 2, y = 262;
  panel(ctx, x, y, w, 236, 0.9);
  text(ctx, 'Catatan hari ini', W / 2, y + 36, { size: 22, bold: true, align: 'center' });
  const rows = [
    [`Ikan tertangkap`, `${summary.count} ekor (${summary.kg.toFixed(1)} kg)`],
    [`Ikan terbaik`, summary.best ? `${summary.best.name} ${summary.best.kg.toFixed(1)} kg · +${summary.best.value}` : '—'],
    [`Lemparan / ikan lepas`, `${world.castsToday} / ${world.escapedToday}`],
    [`Koin di kantong`, `${world.coins} koin`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 44, y + 84 + i * 40, { size: 18, color: '#f2cf9e' });
    text(ctx, value, x + w - 44, y + 84 + i * 40, { size: 18, bold: true, align: 'right' });
  });
  text(ctx, won ? 'Klik / Spasi: lanjut hari berikutnya' : 'Klik / Spasi: ulangi hari ini',
    W / 2, 556, { size: 24, bold: true, align: 'center', color: '#ffd23d' });
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(18,10,32,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'JEDA', W / 2, H / 2 - 30, { size: 54, bold: true, align: 'center', color: '#ffe9b0' });
  text(ctx, 'Tekan P / Esc untuk lanjut mancing', W / 2, H / 2 + 24, { size: 20, align: 'center' });
}

export { SPECIES };
