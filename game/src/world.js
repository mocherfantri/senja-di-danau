// world.js — keadaan satu sore di danau: hari, target, koin, logbook hasil
// tangkapan, perlengkapan yang dimiliki, dan spot yang sedang dipilih.

import { SPOTS, BAITS, RODS, dayConfig, phaseAt } from './config.js';

export class World {
  constructor() {
    this.day = 1;
    this.coins = 40;              // modal awal buat pelet
    this.totalEarned = 0;
    this.spotIndex = 0;
    this.baitIndex = 0;
    this.rodIndex = 0;
    this.ownedBaits = new Set(['cacing']);
    this.ownedRods = new Set(['bambu']);
    this.logbook = [];            // tangkapan hari ini: {name, kg, value, speciesId, rare}
    this.allTimeBest = null;
    this.startDay(1);
  }

  startDay(day) {
    this.day = day;
    const cfg = dayConfig(day);
    this.target = cfg.target;
    this.daySeconds = cfg.seconds;
    this.timeLeft = cfg.seconds;
    this.earnedToday = 0;
    this.logbook = [];
    this.castsToday = 0;
    this.escapedToday = 0;
  }

  get spot() { return SPOTS[this.spotIndex]; }
  get bait() { return BAITS[this.baitIndex]; }
  get rod() { return RODS[this.rodIndex]; }

  get dayFraction() { return 1 - this.timeLeft / this.daySeconds; }
  get phase() { return phaseAt(this.dayFraction); }
  get targetMet() { return this.earnedToday >= this.target; }

  recordCatch(fish) {
    this.logbook.unshift({ ...fish });
    this.earnedToday += fish.value;
    this.coins += fish.value;
    this.totalEarned += fish.value;
    if (!this.allTimeBest || fish.value > this.allTimeBest.value) this.allTimeBest = { ...fish };
    return this.targetMet;
  }

  // Toko: beli umpan/joran dengan koin hasil tangkapan, lalu langsung dipakai.
  buyBait(index) {
    const bait = BAITS[index];
    if (this.ownedBaits.has(bait.id)) { this.baitIndex = index; return 'equipped'; }
    if (this.coins < bait.price) return 'cant-afford';
    this.coins -= bait.price;
    this.ownedBaits.add(bait.id);
    this.baitIndex = index;
    return 'bought';
  }

  buyRod(index) {
    const rod = RODS[index];
    if (this.ownedRods.has(rod.id)) { this.rodIndex = index; return 'equipped'; }
    if (this.coins < rod.price) return 'cant-afford';
    this.coins -= rod.price;
    this.ownedRods.add(rod.id);
    this.rodIndex = index;
    return 'bought';
  }

  daySummary() {
    const kg = this.logbook.reduce((sum, f) => sum + f.kg, 0);
    const best = this.logbook.reduce((a, f) => (!a || f.value > a.value ? f : a), null);
    return { count: this.logbook.length, kg: Math.round(kg * 10) / 10, best, earned: this.earnedToday };
  }
}
