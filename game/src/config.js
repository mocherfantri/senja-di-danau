// config.js — data danau: spesies ikan, spot mancing, umpan, joran, target hari.
// Semua angka keseimbangan permainan tinggal di sini, bukan tersebar di logika.

export const VIEW = { width: 1280, height: 720, waterline: 452 };

// Fase sore: matahari turun, ikan yang aktif berganti. t = fraksi hari berjalan.
export const PHASES = [
  { id: 'sore',  name: 'Sore',        until: 0.34, sunY: 300, sky: ['#ffd98a', '#ff9e64', '#c65d7b'], water: ['#7a4a72', '#3c2a5e'], glow: '#ffe9b0' },
  { id: 'senja', name: 'Senja',       until: 0.67, sunY: 408, sky: ['#ffb26b', '#f27059', '#7e3a63'], water: ['#5e3560', '#2c1e4e'], glow: '#ffd27a' },
  { id: 'malam', name: 'Awal Malam',  until: 1.01, sunY: 492, sky: ['#8a5a8e', '#4a3068', '#221a44'], water: ['#33254f', '#171233'], glow: '#f4e3c2' },
];

// Spot mengubah ikan apa yang datang dan seberapa jauh lemparan yang enak.
export const SPOTS = [
  { id: 'dermaga', name: 'Dermaga Kayu',  hint: 'Nila & mujair rajin menyambar dekat tiang.',
    castMin: 300, castMax: 760,  table: { nila: 34, mujair: 30, lele: 16, gabus: 8, patin: 6, belut: 6 } },
  { id: 'rumpun',  name: 'Rumpun Bambu',  hint: 'Gabus dan lele bersembunyi di akar bambu.',
    castMin: 430, castMax: 920,  table: { gabus: 30, lele: 28, nila: 16, belut: 12, patin: 8, mujair: 6 } },
  { id: 'tengah',  name: 'Tengah Danau',  hint: 'Patin besar dan koi emas lewat di air dalam.',
    castMin: 620, castMax: 1120, table: { patin: 30, nila: 18, gabus: 16, lele: 14, belut: 10, koi: 12 } },
];

// Spesies: berat kg, harga per kg (koin), kekuatan tarik, pola gigitan.
// biteStyle: 'jujur' langsung menyambar, 'pancing' mengetuk-ngetuk dulu (jangan ditarik!),
// 'malu' lama mendekat. fight: seberapa liar saat ditarik.
export const SPECIES = {
  nila:   { name: 'Nila Merah',   kg: [0.3, 1.6],  pricePerKg: 42,  strength: 0.32, biteStyle: 'jujur',   fight: 0.35,
            body: '#e8836b', fin: '#c2503f', belly: '#f6c39a', stripe: '#a03d30', shape: 'deep' },
  mujair: { name: 'Mujair',       kg: [0.2, 1.1],  pricePerKg: 34,  strength: 0.26, biteStyle: 'jujur',   fight: 0.28,
            body: '#8fa3a8', fin: '#5d737c', belly: '#d8e2e2', stripe: '#4c6068', shape: 'deep' },
  lele:   { name: 'Lele Dumbo',   kg: [0.8, 4.2],  pricePerKg: 55,  strength: 0.55, biteStyle: 'pancing', fight: 0.55,
            body: '#4a4a63', fin: '#33334a', belly: '#8d8da8', stripe: '#2c2c40', shape: 'catfish' },
  gabus:  { name: 'Gabus',        kg: [0.6, 3.4],  pricePerKg: 78,  strength: 0.68, biteStyle: 'pancing', fight: 0.8,
            body: '#5d6b46', fin: '#42502f', belly: '#c9cfa4', stripe: '#37431f', shape: 'snakehead' },
  patin:  { name: 'Patin Sungai', kg: [1.2, 6.5],  pricePerKg: 64,  strength: 0.78, biteStyle: 'malu',    fight: 0.7,
            body: '#9db4c6', fin: '#6e8aa3', belly: '#eef3f6', stripe: '#5d7a94', shape: 'catfish' },
  belut:  { name: 'Belut Sawah',  kg: [0.2, 0.9],  pricePerKg: 120, strength: 0.4,  biteStyle: 'malu',    fight: 0.9,
            body: '#6b5636', fin: '#4c3c24', belly: '#b39a6b', stripe: '#3d2f1a', shape: 'eel' },
  koi:    { name: 'Koi Emas',     kg: [0.9, 3.0],  pricePerKg: 260, strength: 0.6,  biteStyle: 'malu',    fight: 0.65,
            body: '#f2b33d', fin: '#d98a1f', belly: '#ffe3a1', stripe: '#c96a12', shape: 'koi' },
};

// Umpan mengubah siapa yang tertarik dan seberapa cepat gigitan datang.
export const BAITS = [
  { id: 'cacing',  name: 'Cacing Tanah', price: 0,   biteSpeed: 1.0,  boost: {}, blurb: 'Umpan sejuta umat.' },
  { id: 'pelet',   name: 'Pelet Wangi',  price: 60,  biteSpeed: 1.25, boost: { nila: 1.8, mujair: 1.8, patin: 1.4 }, blurb: 'Nila & patin cepat datang.' },
  { id: 'udang',   name: 'Udang Rawa',   price: 130, biteSpeed: 1.15, boost: { gabus: 2.0, lele: 1.6, belut: 1.8 }, blurb: 'Pemangsa rumpun tak tahan.' },
  { id: 'lumut',   name: 'Lumut Emas',   price: 240, biteSpeed: 1.05, boost: { koi: 3.2, nila: 1.3 }, blurb: 'Konon koi emas mengintai.' },
];

// Joran mengubah jangkauan lempar dan lebar zona aman ketegangan senar.
export const RODS = [
  { id: 'bambu',   name: 'Joran Bambu',   price: 0,   reach: 1.0,  safeZone: 0.30, blurb: 'Warisan bapak, lentur.' },
  { id: 'fiber',   name: 'Joran Fiber',   price: 180, reach: 1.12, safeZone: 0.38, blurb: 'Lempar lebih jauh, senar nurut.' },
  { id: 'karbon',  name: 'Joran Karbon',  price: 420, reach: 1.25, safeZone: 0.46, blurb: 'Ringan, kuat, senja makin asyik.' },
];

// Hari = satu sesi sore. Target koin naik; waktu tetap satu sore penuh.
export const DAYS = [
  { day: 1, target: 220, seconds: 170 },
  { day: 2, target: 380, seconds: 170 },
  { day: 3, target: 580, seconds: 175 },
  { day: 4, target: 820, seconds: 180 },
  { day: 5, target: 1150, seconds: 185 },
];

export function dayConfig(day) {
  if (day <= DAYS.length) return DAYS[day - 1];
  const extra = day - DAYS.length;
  return { day, target: 1150 + extra * 320, seconds: 185 };
}

export function phaseAt(fraction) {
  return PHASES.find((p) => fraction < p.until) || PHASES[PHASES.length - 1];
}

// Fase menggeser tabel: lele & belut bangun saat gelap, nila pulang tidur.
export function phaseBoost(phaseId, speciesId) {
  if (phaseId === 'malam') return { lele: 1.9, belut: 2.0, gabus: 1.3, nila: 0.45, mujair: 0.4, koi: 0.7 }[speciesId] ?? 1;
  if (phaseId === 'senja') return { gabus: 1.4, patin: 1.3, koi: 1.5, lele: 1.2 }[speciesId] ?? 1;
  return { nila: 1.3, mujair: 1.3 }[speciesId] ?? 1;
}
