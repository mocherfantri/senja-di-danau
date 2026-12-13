// fish.js — siapa yang menyambar, bagaimana ia mengetuk umpan, dan bagaimana
// ia melawan saat ditarik. Gigitan harus DIBACA: lele & gabus mengetuk-ngetuk
// dulu (tarik saat ketukan = ikan kabur), sambaran sungguhan menenggelamkan
// pelampung dan memunculkan tanda seru.

import { SPECIES, phaseBoost } from './config.js';

// Pilih spesies dari tabel spot, digeser umpan dan fase sore.
export function rollSpecies(rng, spot, bait, phaseId) {
  let total = 0;
  const weights = [];
  for (const [id, base] of Object.entries(spot.table)) {
    const w = base * (bait.boost[id] ?? 1) * phaseBoost(phaseId, id);
    weights.push([id, w]);
    total += w;
  }
  let roll = rng.next() * total;
  for (const [id, w] of weights) {
    roll -= w;
    if (roll <= 0) return id;
  }
  return weights[weights.length - 1][0];
}

// Seekor ikan konkret: spesies, berat, nilai koin, dan temperamennya.
export function makeFish(rng, speciesId, castQuality) {
  const sp = SPECIES[speciesId];
  // Lemparan mendarat di zona manis spot = peluang ikan lebih besar.
  const sizeRoll = Math.min(1, Math.pow(rng.next(), 1.35) + castQuality * 0.22);
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * sizeRoll;
  const value = Math.max(4, Math.round(kg * sp.pricePerKg * (0.9 + rng.next() * 0.25)));
  return {
    speciesId,
    name: sp.name,
    kg: Math.round(kg * 10) / 10,
    value,
    strength: sp.strength * (0.75 + sizeRoll * 0.6),
    fight: sp.fight,
    biteStyle: sp.biteStyle,
    rare: speciesId === 'koi' || kg > sp.kg[1] * 0.85,
    seed: rng.next() * 1000,
  };
}

// Mesin gigitan: menunggu -> mendekat (bayangan) -> mengetuk (umpan palsu)
// -> menyambar (jendela hook) -> kabur bila terlambat.
export class BiteWatcher {
  constructor(rng, fish, bait) {
    this.fish = fish;
    const base = fish.biteStyle === 'malu' ? rng.range(4.5, 8) : rng.range(2.2, 5);
    this.approachIn = base / bait.biteSpeed;      // detik sampai bayangan tiba
    this.nibblesLeft = fish.biteStyle === 'pancing' ? rng.int(2, 4) : (rng.chance(0.35) ? 1 : 0);
    this.state = 'waiting';                        // waiting|approach|nibble|bite|gone
    this.timer = this.approachIn;
    this.bobberDip = 0;                            // 0 tenang, 1 tenggelam
    this.shadowX = 0;                              // posisi bayangan relatif pelampung
  }

  update(dt, rng) {
    this.timer -= dt;
    if (this.state === 'waiting') {
      this.bobberDip = Math.max(0, this.bobberDip - dt * 3);
      if (this.timer <= 0) { this.state = 'approach'; this.timer = rng.range(0.9, 1.6); }
    } else if (this.state === 'approach') {
      this.shadowX = -90 * Math.max(0, this.timer / 1.6);
      if (this.timer <= 0) this.nextKnock(rng);
    } else if (this.state === 'nibble') {
      this.bobberDip = Math.max(0, Math.sin((0.45 - this.timer) / 0.45 * Math.PI)) * 0.45;
      if (this.timer <= 0) { this.bobberDip = 0; this.state = 'approach'; this.timer = rng.range(0.7, 1.4); }
    } else if (this.state === 'bite') {
      this.bobberDip = Math.min(1, this.bobberDip + dt * 9);
      if (this.timer <= 0) { this.state = 'gone'; this.bobberDip = 0; }
    }
    return this.state;
  }

  nextKnock(rng) {
    if (this.nibblesLeft > 0) {
      this.nibblesLeft -= 1;
      this.state = 'nibble';
      this.timer = 0.45;
      return 'nibble';
    }
    this.state = 'bite';
    this.timer = 0.85; // jendela menyentak joran
    return 'bite';
  }

  // Pemain menyentak: hanya sambaran sungguhan yang mengait.
  strike() {
    if (this.state === 'bite') return 'hooked';
    if (this.state === 'nibble' || this.state === 'approach') return 'spooked';
    return 'early';
  }
}

// Perlawanan ikan: ia berlari menjauh bergelombang, kadang menyentak.
// Pemain menahan untuk menggulung (ketegangan naik), melepas untuk mengendur.
// Ketegangan di zona hijau = jarak berkurang cepat; terlalu kencang = senar putus.
export class FishFight {
  constructor(rng, fish, rod) {
    this.fish = fish;
    this.distance = 1;                 // 1 jauh, 0 sampai perahu
    this.tension = 0.25;               // 0 kendur, 1 putus
    this.safeZone = rod.safeZone;      // lebar zona hijau di sekitar 0.55
    this.runPhase = rng.next() * Math.PI * 2;
    this.surgeIn = rng.range(1.2, 2.6); // sentakan berikutnya
    this.surging = 0;
    this.fishX = 0;                    // geseran menyamping untuk gambar
    this.elapsed = 0;
  }

  update(dt, reeling, rng) {
    this.elapsed += dt;
    this.runPhase += dt * (1.6 + this.fish.fight * 2.2);
    const run = 0.5 + 0.5 * Math.sin(this.runPhase);          // gelombang lari
    this.surgeIn -= dt;
    if (this.surgeIn <= 0) { this.surging = 0.55; this.surgeIn = rng.range(1.6, 3.2) / (0.6 + this.fish.fight); }
    this.surging = Math.max(0, this.surging - dt);
    const surge = this.surging > 0 ? 1 : 0;

    const pull = this.fish.strength * (0.35 + run * 0.75 + surge * 0.9);
    if (reeling) this.tension += dt * (0.55 + pull * 0.85);
    else this.tension -= dt * (0.75 - pull * 0.3);
    this.tension = Math.max(0, Math.min(1.15, this.tension));

    const inGreen = Math.abs(this.tension - 0.55) <= this.safeZone / 2;
    if (reeling && inGreen) this.distance -= dt * 0.16;
    else if (reeling && this.tension < 0.55) this.distance -= dt * 0.07;
    if (!reeling || this.tension < 0.18) this.distance += dt * 0.045 * (0.5 + pull);
    this.distance = Math.max(0, Math.min(1.12, this.distance));
    this.fishX = Math.sin(this.runPhase * 0.7) * 46 * this.distance;

    if (this.tension >= 1) return 'snapped';
    if (this.distance <= 0.02) return 'landed';
    if (this.distance >= 1.12) return 'escaped';
    return 'fighting';
  }

  tensionBand() {
    if (this.tension > 0.82) return 'danger';
    if (Math.abs(this.tension - 0.55) <= this.safeZone / 2) return 'green';
    if (this.tension < 0.2) return 'slack';
    return 'ok';
  }
}
