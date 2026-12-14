# KAMAR 07 — horror 3D vertikal (HyperFrames)

Video horor psikologis/urban-legend Indonesia, 1080 × 1920, 30 FPS, ± 92 detik, dibangun
dengan **HTML5 + CSS3 + GSAP (paused timeline) + Three.js** di dalam
[HyperFrames](https://github.com/heygen-com/hyperframes). Satu `<canvas id="stage-3d">`,
satu `PerspectiveCamera`, satu timeline yang di-*seek* secara deterministik — tidak ada
`requestAnimationFrame()` bebas dan tidak ada `Math.random()` di jalur render.

> Arsitek: `arsip malam` — kos tua dekat stasiun. Satu aturan, satu dentang.

---

## 1. Struktur

```
index.html                     komposisi root (data-duration, data-fps, 5 lapisan visual)
src/
  config/horrorConfig.js       satu sumber kebenaran: brand, palet, kamera, subtitle, motion
  data/storyboard.source.json  20 beat naratif (dipakai build_timeline)
  data/timeline.json           timeline hasil build (scene, frase, kata, beat, audio)
  data/timeline.js             timeline yang sama sebagai ES module (aman untuk file://)
  data/{script,wordTimestamps,audioTimeline}.json
  styles.css                   1080x1920, cover, pill merek, watermark, subtitle capsule
  main.js                      Three.js diorama + HUD + master timeline GSAP
scripts/
  build_horror_audio.mjs       edge-tts / fallback WAV -> word timestamps -> mix ffmpeg
  build_timeline.mjs           audio + storyboard -> timeline.json / timeline.js + index.html
  capture_audit.mjs            5 frame audit deterministik -> out/audit_*.png
  setup-env.sh                 siapkan Node, npm, ffmpeg, Chrome
public/audio/horror_master_mix.mp3   mix akhir (drone 55–85 Hz, riser, sting, ducking)
lib/{three,gsap.min.js}        vendor lokal (tanpa CDN saat render)
assets/fonts/                  font lokal (Garamond/Sans) untuk determinisme
out/                           audit_*.png (repo) + kamar-07.mp4 (artefak render)
STORYBOARD.json                storyboard final (naskah, adegan, beat)
HORROR_ANALYSIS_REPORT.md      analisis 10 video referensi (FASE 1)
```

## 2. Menjalankan

```bash
npm ci
./scripts/setup-env.sh --build        # cek ffmpeg/Chrome, pasang deps, bangun timeline
python3 -m http.server 8123 --bind 127.0.0.1
# buka http://127.0.0.1:8123/index.html
```

Render:

```bash
npx hyperframes check                                   # gerbang kualitas (0 error)
node scripts/capture_audit.mjs                          # 5 frame audit
npx hyperframes render --quality delivery -o out/kamar-07.mp4
```

Di mesin tanpa GPU (headless Linux), pakai WebGL perangkat lunak:

```bash
export HYPERFRAMES_BROWSER_PATH=/opt/hf-browser/chrome-headless-shell
export HYPERFRAMES_FFMPEG_PATH=/opt/hf-bin/ffmpeg
export HYPERFRAMES_FFPROBE_PATH=/opt/hf-bin/ffprobe
export VK_ICD_FILENAMES=/opt/hf-browser/vk_swiftshader_icd.json
export LD_LIBRARY_PATH=/opt/hf-browser/al2023/lib:/opt/hf-browser
```

## 3. Kontrak determinisme

| Aturan | Implementasi |
| --- | --- |
| Satu kanvas | `#stage-3d`, `setPixelRatio(1)`, `preserveDrawingBuffer: true` |
| Satu kamera | `PerspectiveCamera(62, 9/16, 0.1, 120)`; posisi = f(`currentTime`) |
| Tanpa loop bebas | `masterTl.render` di-*wrap* → `renderAt(t)`; `hf-seek` → `seek(t)` lalu `renderAt(t)` |
| Tanpa acak | semua noise memakai `mulberry32(seed)` dengan seed tetap per builder |
| Registry | `window.__timelines['arsip-malam']` didaftarkan paling akhir, lalu `seek(0)` |
| Thumbnail | `#thumbnail-cover-00` hanya `0 ≤ t < 0.07`, subtitle disembunyikan di jendela itu |

`renderAt(t)` meng-*clamp* `t` ke `[0, totalDuration]`, memanggil `applyTime` (kamera, fog,
visibilitas adegan, flicker, reveal), `drawParticles`, lalu `drawGrain`. Penjaga `drawing`
mencegah re-entransi saat GSAP memanggil render di tengah seek.

## 4. Timeline

| Adegan | Waktu | Isi |
| --- | --- | --- |
| A KORIDOR | 0 – 14.32 s | koridor kos, lampu gantung, pintu 07 setengah terbuka |
| B KAMAR 07 | 14.32 – 30.70 s | jam 02:17, kasur, jendela, HP |
| C TIGA KEDIPAN | 30.70 – 44.00 s | pintu 07 + lampu berkedip tiga kali |
| D CERMIN | 44.00 – 59.40 s | cermin retak, siluet di belakang bahu, mata menyala |
| E PUNCAK | 59.40 – 72.20 s | pintu terbuka penuh, kabut merah, sepasang mata |
| F PENUTUP | 72.20 – 92.61 s | koridor memanjang, jam, end card (`arsip malam`) |

21 frase subtitle (5–7 kata, maks 2 baris), 20 beat narasi, 3 beat kedipan. End card mulai
setelah kata terakhir VO selesai (± 89.7 s) supaya tidak menabrak subtitle.

## 5. HUD & merek

- Pill `arsip` (putih) + `malam` (#DC2626) di `top: 64px; right: 44px`, `z-index: 86`.
- Watermark `@arsipmalam` + ikon TikTok/YouTube/Instagram/Facebook (SVG inline) di
  `top: 44%; right: 32px`, opasitas 0.22, `z-index: 81`.
- Subtitle capsule `rgba(10,12,16,0.85)` + `backdrop-filter: blur(10px)` di `bottom: 260px`;
  kata muncul per kata 0.13 s, kata aktif `#FACC15`, kata "bahaya" `#EF4444`.
- Layer: 3D (z0) → partikel (z10) → HUD (tanpa z-index) → color grade (z55) → grain +
  vignette (z70). Subtitle, pill, watermark, cover, dan end card sengaja dinaikkan di atas
  grade/grain agar tetap terbaca (temuan FASE 5: teks tenggelam di bawah vignette).

## 6. Audio

`scripts/build_horror_audio.mjs` memakai edge-tts `id-ID-ArdiNeural` (rate `-5%`,
pitch `-3Hz`) dan WordBoundary untuk `src/data/wordTimestamps.json`. Bila jaringan TTS
tidak tersedia, skrip memakai voice TTS yang tersedia di lingkungan agen (fallback) atau
generator WAV + kalkulator durasi suku kata, lalu mencampur: drone 55–85 Hz, riser, sting,
dan auto-ducking di bawah narasi → `public/audio/horror_master_mix.mp3` (−14 LUFS).

## 7. CI

`.github/workflows/render-hyperframes.yml` menjalankan `npm ci` → ffmpeg → chrome →
`build_timeline` → `check` → `render` → `ffprobe` verifikasi → unggah MP4 + PNG audit
sebagai artefak.

### Render di mesin tanpa GPU

`npx hyperframes render` bisa kehilangan compositor setelah ribuan frame di mesin
software-GL (gejala: ekor video jadi hitam), dan pipe encoder-nya memperlambat capture.
`scripts/capture_sequence.mjs` menangkap per frame ke deret JPEG (≈4× lebih cepat dari
PNG), restart Chrome tiap N frame, mendeteksi frame hitam lalu menangkap ulang, dan
meng-encode sekali dengan ffmpeg:

```bash
node scripts/capture_sequence.mjs --out renders/kamar-07.mp4 --chunk 700
node scripts/capture_sequence.mjs --from 87.8 --to 92.7 --out /tmp/tail.mp4   # potongan
```

Render final ada di **`renders/kamar-07.mp4`** (92,6 s, 1080x1920, 30 fps, AAC 192k,
2.778 frame, −14.3 LUFS). Folder `out/` tidak ikut tersimpan di snapshot workspace, jadi
hasil render disimpan di `renders/`.

## 8. Catatan jujur

- `vo_11` ("Kalau nanti malam kamu mendengar dentangnya, jangan jawab.") masih memakai
  TTS placeholder; durasi 4.98 s dan dipotong menjadi dua frase.
- Video referensi (10 berkas) hanya disimpan lokal untuk analisis dan tidak masuk repo.
