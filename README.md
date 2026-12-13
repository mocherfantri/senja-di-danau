# Senja di Danau — Mancing Sore

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/mocherfantri/senja-di-danau/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/mocherfantri/senja-di-danau/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Permainan mancing sore di danau Nusantara, dibangun untuk bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)
di [make.fun](https://make.fun). Satu sore, satu perahu, satu target koin:
kejar target sebelum gelap, atau ulangi hari itu.

## Cara main

- **Tahan** klik / Spasi untuk mengisi tenaga lempar, **lepas** di zona emas
  supaya umpan mendarat di zona ikan spot itu.
- Tunggu pelampung. Lele dan gabus **mengetuk-ngetuk dulu** — menyentak saat
  ketukan membuat ikan kabur. Sentak hanya saat pelampung tenggelam dan
  tanda **!** muncul.
- Saat ikan melawan, **tahan** untuk menggulung senar dan **lepas** saat ikan
  menyentak: jaga jarum ketegangan di zona hijau. Terlalu kencang, senar
  putus; terlalu kendur, ikan menjauh.
- **1/2/3** ganti spot (Dermaga Kayu, Rumpun Bambu, Tengah Danau) — tiap spot
  dan tiap jam sore punya ikan yang berbeda: nila rajin di sore hari, lele
  dan belut bangun saat gelap, koi emas lewat di air dalam saat senja.
- **B** membuka Warung Tepi Danau: beli umpan (pelet wangi, udang rawa, lumut
  emas) dan joran yang lebih baik dari hasil tangkapan.
- **L** membuka logbook: catatan tangkapan dan nilai sore ini.
- **P** jeda. Target koin naik tiap hari.

Tujuh spesies digambar vektor per bentuknya — nila merah, mujair, lele dumbo
berkumis, gabus belang, patin sungai, belut sawah yang meliuk, dan koi emas
langka — dengan suara prosedural WebAudio (air danau, plip pelampung,
cipratan, klik reel, petik pentatonik). Tanpa berkas gambar, tanpa berkas
suara, tanpa jaringan.

## Menjalankan

Permainan adalah berkas statis di `game/`:

```sh
node serve.ts        # lalu buka http://localhost:8080
```

Penyerahan entri (Node 22):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` menyalin `game/` dan `screenshots/` ke output dan menulis
`dossier.json` dengan `buildDossier` dari `vendor/makefun-game.ts`
(salinan kit make.fun, tidak diubah).

## Struktur sumber

| Berkas | Tugas |
|---|---|
| `game/src/config.js` | data danau: spesies, spot, umpan, joran, target hari |
| `game/src/world.js` | keadaan sore: hari, koin, logbook, toko |
| `game/src/fish.js` | pilihan spesies, mesin gigitan, perlawanan ikan |
| `game/src/input.js` | keyboard/mouse/sentuh jadi niat permainan |
| `game/src/audio.js` | suara prosedural WebAudio |
| `game/src/render-scene.js` | langit senja, air, perahu, pemancing, pelampung |
| `game/src/render-fish.js` | menggambar ikan per spesies |
| `game/src/render-hud.js` | HUD, meter, kartu tangkapan, logbook, toko |
| `game/src/main.js` | mesin keadaan permainan |

Lisensi MIT — lihat `LICENSE`.
