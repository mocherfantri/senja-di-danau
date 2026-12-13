// rng.js — acak yang bisa diulang dari seed, supaya screenshot & playtest stabil.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state ^= state << 13; state >>>= 0;
      state ^= state >> 17;
      state ^= state << 5; state >>>= 0;
      return state / 4294967296;
    },
    range(min, max) { return min + this.next() * (max - min); },
    int(min, max) { return Math.floor(this.range(min, max + 1)); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
    chance(p) { return this.next() < p; },
  };
}

export function seedFromQuery() {
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed'));
  return Number.isFinite(seed) && seed > 0 ? seed : (Date.now() % 100000) + 7;
}

export function shotFromQuery() {
  return new URLSearchParams(location.search).get('shot') || '';
}
