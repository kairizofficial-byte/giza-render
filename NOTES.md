# NOTES.md — Catatan Produksi Piramida Agung Giza

## Ringkasan Proyek
- **Judul:** Piramida Agung Giza — Mahakarya yang Menantang Zaman
- **Format:** 9:16 Vertikal (`1440 × 2560`, 60 FPS, `FORMAT = "9:16"` di `src/videos/giza/format.ts`)
- **Durasi:** `7.170` frame (`119,50` detik, mengikuti `voice/voice.wav` 119,45 s + 0,05 s ekor)
- **Total Shot:** 19 shot sinematik (`story.ts`), mencakup seluruh 12 alur cerita dokumenter.

## Status Pipeline
- [x] `voice/voice.wav` disalin dari audio unggahan (`24 kHz`, mono, `119,45 s`).
- [x] `voice/words.json` dibuat dari 40 segmen bicara aktual hasil deteksi RMS envelope (`176` kata).
- [x] `src/Root.tsx` & `src/videos/giza/format.ts` dikonfigurasi ke `giza` (`9:16`).
- [x] `src/videos/giza/giza.ts` dibangun (gurun, tambang batu, kereta luncur kayu + pasir basah, tanjakan hipotetis, piramida berundak, lapisan batu kapur putih + puncak emas, ruang makam interior).
- [x] `src/videos/giza/cast.ts`, `world.ts`, `story.ts` diadaptasi penuh untuk kisah Piramida Giza.
- [x] `audio/film_audio.py` disintesis dan di-mix (`audio/out/mix.wav`, stem, dan `audio/out/cues.md`).
- [ ] `npm install`, uji still (`scripts/stills.mjs`), preview + QA (`scripts/qa.py`), dan render final 2K (`scripts/render.mjs 4/3`) — **menunggu dijalankan di mesin lokal dengan Node ≥ 22 dan GPU WebGL/ANGLE**.

## Cara Menjalankan Render di Mesin Lokal
1. Ekstrak arsip `piramida-giza-3d-stickman.zip` ke folder proyek.
2. Pastikan **Node.js ≥ 22** dan **ffmpeg** terpasang.
3. Instal dependensi:
   ```bash
   npm install
   ```
4. Verifikasi TypeScript:
   ```bash
   npx tsc --noEmit
   ```
5. Uji still tiap shot (0.5×):
   ```bash
   node scripts/stills.mjs out/r1/v_ 80,320,620,900,1160,1360,1640,2300,2840,3360,3840,4200,4720,5120,5560,5960,6280,6640,6960 0.5
   ```
6. Render preview + QA:
   ```bash
   node scripts/render.mjs out/preview.mp4 0.5
   python -I scripts/qa.py out/preview.mp4 out/qa_preview
   ```
7. Render final 2K (`1440 × 2560`, 60 FPS):
   ```bash
   node scripts/render.mjs out/Piramida_Agung_Giza_2K.mp4 4/3
   ```
