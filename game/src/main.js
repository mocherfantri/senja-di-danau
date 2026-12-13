// main.js — mesin keadaan Senja di Danau: judul -> siap -> isi tenaga ->
// lempar -> tunggu gigitan -> sentak -> tarik-menarik -> kartu tangkapan,
// dengan toko, logbook, jeda, dan akhir hari di sela-selanya.

import { VIEW, PHASES, SPOTS, BAITS, RODS } from './config.js';
import { makeRng, seedFromQuery, shotFromQuery } from './rng.js';
import { World } from './world.js';
import { rollSpecies, makeFish, BiteWatcher, FishFight } from './fish.js';
import { Input } from './input.js';
import { unlockAudio, sfx, tickAmbientPad } from './audio.js';
import {
  drawSky, drawWater, drawAmbientFish, drawBoatAndAngler, drawSpotDecor,
  drawLine, drawBobber, drawFireflies, boatGeometry, Particles,
} from './render-scene.js';
import { drawFish } from './render-fish.js';
import {
  drawTopHud, drawSpotTabs, drawPowerMeter, drawTensionMeter, drawBiteMark,
  drawCatchCard, drawLogbook, drawShop, drawToast, drawTitleScreen,
  drawDayEnd, drawPause,
} from './render-hud.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const rng = makeRng(seedFromQuery());
const world = new World();
const input = new Input(canvas);
const particles = new Particles();
const shot = shotFromQuery();

const game = {
  state: 'title',           // title|idle|charging|casting|waiting|fighting|catch|shop|log|dayend
  paused: false,
  time: 0,
  power: 0,
  powerDir: 1,
  bobber: { x: 0, y: VIEW.waterline + 26 },
  castFrom: { x: 0, y: 0 },
  castTo: { x: 0, y: 0 },
  castT: 0,
  castQuality: 0,
  watcher: null,
  fight: null,
  hookedFish: null,
  lastCatch: null,
  catchTimer: 0,
  toast: '',
  toastTimer: 0,
  shopCursor: 0,
  pendingDayEnd: false,
  reelClickTimer: 0,
  splashTimer: 0,
};

function toast(message, seconds = 2.6) {
  game.toast = message;
  game.toastTimer = seconds;
}

function sweetZone() {
  // Zona emas tenaga: mendarat di tengah rentang enak spot ini.
  return [0.42, 0.72];
}

function castTargetX(power) {
  const spot = world.spot;
  const reach = world.rod.reach;
  const min = 430;
  const max = Math.min(1210, spot.castMax * reach + 120);
  return min + power * (max - min);
}

function castQualityAt(x) {
  const spot = world.spot;
  const mid = (spot.castMin + spot.castMax) / 2 + 160;
  const half = (spot.castMax - spot.castMin) / 2 + 60;
  return Math.max(0, 1 - Math.abs(x - mid) / half);
}

function startCast() {
  const tip = currentTip();
  game.castFrom = { x: tip.tipX, y: tip.tipY };
  game.castTo = { x: castTargetX(game.power), y: VIEW.waterline + 30 + game.power * 60 };
  game.castQuality = castQualityAt(game.castTo.x);
  game.castT = 0;
  game.state = 'casting';
  world.castsToday += 1;
  sfx.castWhoosh();
}

function landBobber() {
  game.bobber = { ...game.castTo };
  particles.splash(game.bobber.x, game.bobber.y, 16, 0.7);
  particles.ring(game.bobber.x, game.bobber.y + 4);
  sfx.plip();
  const speciesId = rollSpecies(rng, world.spot, world.bait, world.phase.id);
  const fish = makeFish(rng, speciesId, game.castQuality);
  game.watcher = new BiteWatcher(rng, fish, world.bait);
  game.state = 'waiting';
  if (game.castQuality > 0.75) toast('Lemparan pas di zona ikan!', 1.8);
}

function strike() {
  const result = game.watcher.strike();
  if (result === 'hooked') {
    game.hookedFish = game.watcher.fish;
    game.fight = new FishFight(rng, game.hookedFish, world.rod);
    game.state = 'fighting';
    particles.splash(game.bobber.x, game.bobber.y, 30, 1.1);
    sfx.hookSet();
    toast(`Kena! ${game.hookedFish.name} melawan!`, 2);
  } else if (result === 'spooked') {
    world.escapedToday += 1;
    particles.splash(game.bobber.x, game.bobber.y, 12, 0.6);
    toast('Terlalu cepat — itu cuma ketukan tipuan, ikan kabur!', 2.8);
    sfx.deny();
    backToIdle();
  } else {
    toast('Belum ada yang menyambar — pelampung ditarik lagi.', 2.2);
    backToIdle();
  }
}

function backToIdle() {
  game.watcher = null;
  game.fight = null;
  game.hookedFish = null;
  game.power = 0;
  game.state = game.pendingDayEnd ? 'dayend' : 'idle';
  if (game.state === 'dayend') endDay();
}

function landFish() {
  const fish = game.hookedFish;
  const boat = boatGeometry(world.spot.id);
  particles.splash(boat.hullX + 170, VIEW.waterline + 60, 46, 1.4);
  particles.ring(boat.hullX + 170, VIEW.waterline + 66);
  sfx.splashBig();
  sfx.catchJingle(fish.rare);
  world.recordCatch(fish);
  game.lastCatch = fish;
  game.catchTimer = 3.2;
  game.state = 'catch';
  game.fight = null;
  game.hookedFish = null;
  game.watcher = null;
}

function loseFish(reason) {
  world.escapedToday += 1;
  if (reason === 'snapped') { sfx.lineSnap(); toast('Senar PUTUS! Ikan terlalu kuat untuk ketegangan itu.', 3); }
  else { sfx.deny(); toast('Ikan lepas dan menjauh ke tengah danau…', 3); }
  backToIdle();
}

function endDay() {
  game.state = 'dayend';
  game.pendingDayEnd = false;
  if (world.targetMet) sfx.dayWin(); else sfx.dayLose();
}

function nextDayOrRetry() {
  world.startDay(world.targetMet ? world.day + 1 : world.day);
  game.state = 'idle';
  toast(`Hari ${world.day} — target ${world.target} koin. Selamat mancing!`, 3);
}

// --- pose joran mengikuti keadaan ---
function currentPose() {
  switch (game.state) {
    case 'charging': return { angle: -1.15 + game.power * 0.35, bend: game.power * 0.5, lean: -game.power * 0.4 };
    case 'casting': return { angle: -0.55 + game.castT * 0.5, bend: 0.25 * (1 - game.castT), lean: 0.3 };
    case 'fighting': {
      const t = game.fight ? game.fight.tension : 0.3;
      return { angle: -0.95 + t * 0.3, bend: 0.25 + t * 0.85, lean: -t * 0.5 };
    }
    case 'waiting': return { angle: -0.72, bend: 0.12 + (game.watcher ? game.watcher.bobberDip * 0.3 : 0), lean: 0.1 };
    case 'catch': return { angle: -1.25, bend: 0.35, lean: -0.2 };
    default: return { angle: -0.78 + Math.sin(game.time * 1.1) * 0.03, bend: 0.08, lean: 0 };
  }
}

let lastTip = { tipX: 430, tipY: 300, handX: 200, handY: 420 };
function currentTip() { return lastTip; }

// Transisi fase sore yang mulus untuk langit & air.
function phaseBlend() {
  const frac = world.dayFraction;
  let index = PHASES.findIndex((p) => frac < p.until);
  if (index < 0) index = PHASES.length - 1;
  const current = PHASES[index];
  const next = PHASES[Math.min(index + 1, PHASES.length - 1)];
  const start = index === 0 ? 0 : PHASES[index - 1].until;
  const span = Math.max(0.01, current.until - start);
  const t = index === PHASES.length - 1 ? 1 : Math.min(1, Math.max(0, (frac - start) / span));
  return {
    phase: current,
    blend: { ...next, t: t * t, sunY: next.sunY, starAlpha: index === 2 ? t : (index === 1 ? t * 0.35 : 0) },
  };
}

function stateHint() {
  switch (game.state) {
    case 'idle': return `${world.spot.name}: ${world.spot.hint}  TAHAN untuk isi tenaga lempar.`;
    case 'waiting': return game.watcher && game.watcher.state === 'bite'
      ? 'Sambaran! Sentak sekarang!'
      : 'Tunggu… ketukan kecil bisa jadi tipuan. Sentak hanya saat tanda !';
    case 'fighting': return '';
    default: return '';
  }
}

function update(dt) {
  game.time += dt;
  particles.update(dt);
  tickAmbientPad(dt, rng);
  if (game.toastTimer > 0) { game.toastTimer -= dt; if (game.toastTimer <= 0) game.toast = ''; }

  const intents = input.consume();
  if (intents.has('pause') && !['title', 'dayend'].includes(game.state)) game.paused = !game.paused;
  if (game.paused) return;

  const playing = ['idle', 'charging', 'casting', 'waiting', 'fighting', 'catch'].includes(game.state);
  if (playing && !shot) {
    world.timeLeft -= dt;
    if (world.timeLeft <= 0) {
      world.timeLeft = 0;
      if (['idle', 'charging'].includes(game.state)) { endDay(); return; }
      game.pendingDayEnd = true;
    }
  }

  // ganti spot hanya saat santai
  if (game.state === 'idle') {
    for (let i = 0; i < 3; i++) {
      if (intents.has(`spot${i}`) && world.spotIndex !== i) {
        world.spotIndex = i;
        toast(`Pindah ke ${SPOTS[i].name}. ${SPOTS[i].hint}`, 3);
        sfx.plip();
      }
    }
    if (intents.has('shop')) { game.state = 'shop'; return; }
    if (intents.has('log')) { game.state = 'log'; return; }
  }
  if (game.state === 'shop') { updateShop(intents); return; }
  if (game.state === 'log') {
    if (intents.has('log') || intents.has('hold-start') || intents.has('confirm')) game.state = 'idle';
    return;
  }
  if (game.state === 'title') {
    if (intents.has('hold-start') || intents.has('confirm')) {
      unlockAudio();
      game.state = 'idle';
      toast('Tahan klik / Spasi untuk isi tenaga, lepas untuk melempar!', 3.4);
    }
    return;
  }
  if (game.state === 'dayend') {
    if (intents.has('hold-start') || intents.has('confirm')) nextDayOrRetry();
    return;
  }

  if (intents.has('hold-start')) unlockAudio();

  switch (game.state) {
    case 'idle':
      if (intents.has('hold-start')) { game.state = 'charging'; game.power = 0; game.powerDir = 1; }
      break;
    case 'charging':
      game.power += dt * 0.85 * game.powerDir;
      if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
      if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
      if (intents.has('hold-end')) startCast();
      break;
    case 'casting': {
      game.castT += dt / 0.72;
      const t = Math.min(1, game.castT);
      game.bobber.x = game.castFrom.x + (game.castTo.x - game.castFrom.x) * t;
      game.bobber.y = game.castFrom.y + (game.castTo.y - game.castFrom.y) * t
        - Math.sin(t * Math.PI) * 150;
      if (game.castT >= 1) landBobber();
      break;
    }
    case 'waiting': {
      const before = game.watcher.state;
      const now = game.watcher.update(dt, rng);
      if (now === 'nibble' && before !== 'nibble') sfx.nibble();
      if (now === 'bite' && before !== 'bite') { sfx.bite(); particles.ring(game.bobber.x, game.bobber.y + 4); }
      if (now === 'gone') {
        world.escapedToday += 1;
        toast('Terlambat menyentak — ikan membawa umpannya pergi.', 2.8);
        backToIdle();
        break;
      }
      if (intents.has('hold-start')) strike();
      break;
    }
    case 'fighting': {
      const result = game.fight.update(dt, input.holding, rng);
      if (input.holding) {
        game.reelClickTimer -= dt;
        if (game.reelClickTimer <= 0) { sfx.reelClick(); game.reelClickTimer = 0.09; }
      }
      game.splashTimer -= dt;
      if (game.fight.surging > 0 && game.splashTimer <= 0) {
        const pos = fightingFishPos();
        particles.splash(pos.x, VIEW.waterline + 44, 14, 0.9);
        game.splashTimer = 0.4;
      }
      if (result === 'landed') landFish();
      else if (result === 'snapped' || result === 'escaped') loseFish(result);
      break;
    }
    case 'catch':
      game.catchTimer -= dt;
      if (game.catchTimer <= 0 || intents.has('hold-start')) backToIdle();
      break;
    default: break;
  }
}

function updateShop(intents) {
  const total = BAITS.length + RODS.length;
  if (intents.has('left')) { game.shopCursor = (game.shopCursor + total - 1) % total; sfx.nibble(); }
  if (intents.has('right')) { game.shopCursor = (game.shopCursor + 1) % total; sfx.nibble(); }
  if (intents.has('shop') || intents.has('pause')) { game.state = 'idle'; return; }
  if (intents.has('confirm') || intents.has('hold-start')) {
    const cursor = game.shopCursor;
    const result = cursor < BAITS.length
      ? world.buyBait(cursor)
      : world.buyRod(cursor - BAITS.length);
    if (result === 'bought') { sfx.buy(); toast('Terbeli dan langsung dipakai. Mancing lagi!', 2.4); }
    else if (result === 'equipped') { sfx.coin(); toast('Dipakai sekarang.', 1.8); }
    else { sfx.deny(); toast('Koin belum cukup — tangkap ikan dulu!', 2.4); }
  }
}

function fightingFishPos() {
  const boat = boatGeometry(world.spot.id);
  const nearX = boat.hullX + 190;
  const farX = game.bobber.x;
  const d = game.fight ? game.fight.distance : 1;
  const x = nearX + (farX - nearX) * d + (game.fight ? game.fight.fishX : 0);
  const jump = game.fight && game.fight.surging > 0
    ? Math.sin((0.55 - game.fight.surging) / 0.55 * Math.PI) * 46 : 0;
  const y = VIEW.waterline + 62 - jump + Math.sin(game.time * 6) * 4;
  return { x, y, jump };
}

function draw() {
  const { phase, blend } = phaseBlend();
  drawSky(ctx, phase, blend, game.time);
  drawSpotDecor(ctx, world.spot.id, game.time);
  drawWater(ctx, phase, blend, game.time);
  drawAmbientFish(ctx, game.time);
  drawFireflies(ctx, game.time, blend.starAlpha);

  const pose = currentPose();
  lastTip = drawBoatAndAngler(ctx, world.spot.id, game.time, pose);

  // bayangan ikan yang mendekati pelampung
  if (game.state === 'waiting' && game.watcher
      && ['approach', 'nibble', 'bite'].includes(game.watcher.state)) {
    const shadowX = game.bobber.x + game.watcher.shadowX;
    drawFish(ctx, game.watcher.fish.speciesId, shadowX, game.bobber.y + 34, 92,
      { wiggle: Math.sin(game.time * 7) * 0.8, silhouette: true, alpha: 0.85 });
  }

  if (game.state === 'charging') {
    // pratinjau lintasan lemparan ke titik jatuh
    const tx = castTargetX(game.power);
    const ty = VIEW.waterline + 30 + game.power * 60;
    ctx.fillStyle = 'rgba(255,243,218,0.75)';
    for (let i = 1; i <= 9; i++) {
      const t = i / 10;
      const px = lastTip.tipX + (tx - lastTip.tipX) * t;
      const py = lastTip.tipY + (ty - lastTip.tipY) * t - Math.sin(t * Math.PI) * 150;
      ctx.beginPath(); ctx.arc(px, py, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = castQualityAt(tx) > 0.7 ? '#ffd23d' : 'rgba(255,243,218,0.6)';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(tx, ty + 4, 30, 10, 0, 0, Math.PI * 2); ctx.stroke();
  }

  if (['casting', 'waiting'].includes(game.state)) {
    drawLine(ctx, lastTip, game.bobber, game.state === 'waiting' ? 0.18 : 0.3);
    drawBobber(ctx, game.bobber.x, game.bobber.y,
      game.watcher ? game.watcher.bobberDip : 0, game.time);
    if (game.state === 'waiting' && game.watcher && game.watcher.state === 'bite') {
      drawBiteMark(ctx, game.bobber.x, game.bobber.y, game.time);
    }
  }

  if (game.state === 'fighting' && game.hookedFish) {
    const pos = fightingFishPos();
    drawLine(ctx, lastTip, { x: pos.x - 40, y: pos.y - 6 }, game.fight.tension);
    drawFish(ctx, game.hookedFish.speciesId, pos.x, pos.y,
      120 + game.hookedFish.kg * 16,
      { wiggle: Math.sin(game.time * 11) * 1 });
    if (pos.jump > 20 && !shot) particles.splash(pos.x, VIEW.waterline + 46, 2, 0.7);
    if (pos.jump > 20 && shot && particles.items.length < 40) particles.splash(pos.x, VIEW.waterline + 46, 26, 1);
  }

  if (game.state === 'catch' && game.lastCatch) {
    const boat = boatGeometry(world.spot.id);
    drawLine(ctx, lastTip, { x: boat.hullX + 190, y: VIEW.waterline - 60 }, 0.5);
    drawFish(ctx, game.lastCatch.speciesId, boat.hullX + 215, VIEW.waterline - 52,
      130 + game.lastCatch.kg * 15, { wiggle: Math.sin(game.time * 8) * 0.9 });
  }

  particles.draw(ctx);

  if (game.state !== 'title') {
    drawTopHud(ctx, world, stateHint());
    drawSpotTabs(ctx, world);
  }
  if (game.state === 'charging') drawPowerMeter(ctx, game.power, sweetZone());
  if (game.state === 'fighting' && game.fight) drawTensionMeter(ctx, game.fight, game.hookedFish.name);
  if (game.state === 'catch' && game.lastCatch) drawCatchCard(ctx, game.lastCatch, world, game.time);
  if (game.state === 'log') drawLogbook(ctx, world);
  if (game.state === 'shop') drawShop(ctx, world, game.shopCursor);
  if (game.state === 'title') drawTitleScreen(ctx, world, game.time);
  if (game.state === 'dayend') drawDayEnd(ctx, world, world.targetMet);
  drawToast(ctx, game.toast);
  if (game.paused) drawPause(ctx);
}

// --- panggung screenshot: keadaan deterministik yang menunjukkan permainan ---
function stageShot(name) {
  world.startDay(2);
  world.coins = 486;
  world.ownedBaits.add('pelet'); world.baitIndex = 1;
  world.ownedRods.add('fiber'); world.rodIndex = 1;
  const seedCatches = [
    { speciesId: 'nila', name: 'Nila Merah', kg: 1.2, value: 54, rare: false },
    { speciesId: 'gabus', name: 'Gabus', kg: 2.1, value: 171, rare: false },
    { speciesId: 'lele', name: 'Lele Dumbo', kg: 1.8, value: 104, rare: false },
  ];
  for (const fish of seedCatches) world.recordCatch(fish);
  world.timeLeft = world.daySeconds * 0.52; // senja
  world.spotIndex = 1; // rumpun bambu

  if (name === 'cover') {
    game.state = 'fighting';
    game.bobber = { x: 940, y: VIEW.waterline + 74 };
    game.hookedFish = { speciesId: 'patin', name: 'Patin Sungai', kg: 4.6, value: 302, strength: 0.8, fight: 0.7, rare: true };
    game.fight = new FishFight(rng, game.hookedFish, world.rod);
    game.fight.distance = 0.52;
    game.fight.tension = 0.58;
    game.fight.surging = 0.3;
    toast('Patin besar melawan — jaga senar di zona hijau!', 99);
  } else if (name === 'bite') {
    game.state = 'waiting';
    game.bobber = { x: 860, y: VIEW.waterline + 66 };
    const fish = { speciesId: 'gabus', name: 'Gabus', kg: 2.4, value: 190, strength: 0.7, fight: 0.8, biteStyle: 'pancing' };
    game.watcher = new BiteWatcher(rng, fish, world.bait);
    game.watcher.state = 'bite';
    game.watcher.timer = 99;
    game.watcher.bobberDip = 1;
    game.watcher.shadowX = -6;
  } else if (name === 'catch') {
    game.state = 'catch';
    game.lastCatch = { speciesId: 'koi', name: 'Koi Emas', kg: 2.3, value: 598, rare: true };
    world.recordCatch(game.lastCatch);
    game.catchTimer = 999;
    world.spotIndex = 2;
  } else if (name === 'shop') {
    game.state = 'shop';
    game.shopCursor = 5;
    world.spotIndex = 0;
  } else if (name === 'log') {
    game.state = 'log';
  }
}

if (shot) stageShot(shot);

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!shot) update(dt);
  else { game.time += dt; particles.update(dt); input.consume(); }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Kait playtest otomatis: baca keadaan, paksa gigitan, tanpa mengubah permainan.
window.__senja = {
  world, game, input,
  forceBite() {
    if (game.watcher) { game.watcher.nibblesLeft = 0; game.watcher.state = 'approach'; game.watcher.timer = 0.01; }
  },
  state() {
    return {
      state: game.state, day: world.day, coins: world.coins,
      earned: world.earnedToday, caught: world.logbook.length,
      watcher: game.watcher ? game.watcher.state : null,
      tension: game.fight ? game.fight.tension : null,
      distance: game.fight ? game.fight.distance : null,
    };
  },
};
