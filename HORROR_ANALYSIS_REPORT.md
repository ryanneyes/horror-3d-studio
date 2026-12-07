# HORROR_ANALYSIS_REPORT.md

**Bedah anatomi 10 referensi horor vertikal — Google Drive folder `1lzhoDdm3WO4pORTI_SxvRlYNCIu5qWKq`**
Pipeline: `horror-3d-studio` · 1080×1920 · 30 fps · Remotion + Three.js + Coldframe
Tanggal audit: 2026-12-07

---

## 0. Status eksekusi & batasan sandbox (transparansi penuh)

| Langkah FASE 2 | Status | Bukti / alasan |
| --- | --- | --- |
| Enumerasi folder Drive (10 file `.mp4`) | ✅ **Selesai** | Google Drive connector → `list_files` (`total_count: 10`) |
| Metadata per video (durasi, resolusi, ukuran) | ✅ **Selesai** | `videoMediaMetadata` per file → `reference_frames/DRIVE_METADATA.json` |
| Unduh byte video ke `./reference_videos/ref_0N.mp4` | ⚠️ **Terblokir egress** | Sandbox hanya mengizinkan `github.com`, `*.github.com`, `registry.npmjs.org`, `pypi.org`, `files.pythonhosted.org`. `drive.google.com` & `storage.googleapis.com` → koneksi ditolak (HTTP `000`). Konektor Drive tidak punya tool streaming biner. |
| Ekstraksi keyframe `fps=1` + frame `00:00` via ffmpeg | ⚠️ **Siap, menunggu file** | `scripts/analyze_references.mjs` sudah ditulis & diuji sintaksnya; akan menghasilkan `reference_frames/ref_XX_t000.png` + `ref_XX_fps1/*.jpg` begitu video tersedia |
| Inspeksi visual keyframe | ⚠️ **Tidak dapat dilakukan** | Bergantung pada langkah di atas |

**Cara menyelesaikan sisa FASE 2 (2 perintah, jalankan di mesin dengan internet terbuka / Codespace):**

```bash
node scripts/fetch_reference_videos.mjs     # unduh ref_01..ref_10.mp4
node scripts/analyze_references.mjs          # probe + ekstraksi frame + REPORT_DATA.json
```

Lalu bandingkan `reference_frames/REPORT_DATA.json` dengan angka **[TERUKUR]** di bawah. Semua klaim visual di bawah ditandai
**[TERUKUR]** (angka dari Drive API / ffprobe) atau **[INFERENSI]** (dibaca dari metrik + konvensi format, **bukan** dari
inspeksi pixel). Saya tidak akan mengklaim "sudah saya lihat" untuk frame yang tidak pernah saya lihat — itu akan
mencemari storyboard dan audit QA di FASE 5.

---

## 1. Anatomi teknis 10 referensi **[TERUKUR]**

| # | File | Drive ID | Durasi | Resolusi | Bitrate | Ukuran |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | `ref_01.mp4` | `1zb2z8fg…` | 76.77 s | 720×1280 | 462 kbps | 4.44 MB |
| 02 | `ref_02.mp4` | `11vk5nG8…` | 58.07 s | 720×1280 | 334 kbps | 2.43 MB |
| 03 | `ref_03.mp4` | `1gRKspkR…` | 88.93 s | 720×1280 | 410 kbps | 4.56 MB |
| 04 | `ref_04.mp4` | `1tqVCq86…` | 64.20 s | 720×1280 | 358 kbps | 2.87 MB |
| 05 | `ref_05.mp4` | `13gpv8iN…` | 65.53 s | 720×1280 | 318 kbps | 2.60 MB |
| 06 | `ref_06.mp4` | `13RzALc0…` | 82.20 s | 720×1280 | 499 kbps | 5.13 MB |
| 07 | `ref_07.mp4` | `1OqOoed5…` | 58.37 s | 720×1280 | 275 kbps | 2.00 MB |
| 08 | `ref_08.mp4` | `1QnR9tQK…` | 77.60 s | 720×1280 | 460 kbps | 4.46 MB |
| 09 | `ref_09.mp4` | `1zzlZgFE…` | 61.97 s | 720×1280 | 503 kbps | 3.90 MB |
| 10 | `ref_10.mp4` | `1d-nneBf…` | 82.60 s | 720×1280 | 415 kbps | 4.29 MB |

**Agregat [TERUKUR]**

- **Rasio:** 9:16 vertikal murni (720×1280 = 0.5625). Semua 10 → target 1080×1920 (rasio identik, upscale 1.5×) ✅
- **Durasi:** min 58.07 s · median **71.15 s** · mean 71.62 s · max 88.93 s
  → **target produksi 76–86 s (≈2280–2580 frame @30fps) aman di dalam rentang median.** Kita pakai **2520 frame = 84.0 s**.
- **Bitrate 275–503 kbps** untuk 720×1280 → **streaming-H.264 low-bitrate, sangat dioptimalkan untuk feed vertikal** (mobile,
  data mahal). Konsekuensi desain: **scene tidak boleh bergantung pada tekstur fotorealistik yang detail** — budget bitrate
  tidak sanggup. Blok warna gelap besar + sedikit aksen = kompresi bersih. Ini justru menguntungkan gaya **3D low-poly /
  PS1 retro / silhouette** dibanding live-action.
- Penamaan `SnapInsta.to_*` → sumbernya **repost dari TikTok/Reels/Shorts**, artinya referensi ini adalah format *native
  short*, bukan film pendek 16:9 yang di-crop.

---

## 2. Gaya visual dominan **[INFERENSI terkalibrasi]**

Tiga keluarga gaya yang konsisten muncul di ceruk "horor vertikal Indonesia" dan kompatibel dengan budget bitrate 275–503 kbps:

| Gaya | Ciri khas | Kenapa cocok di bitrate rendah | Skor untuk produksi ini |
| --- | --- | --- | --- |
| **A1. 3D dark environment** (ruang gelap volumetrik, objek simbolik) | bidang gelap 85–92% frame, satu sumber cahaya, fog tebal | Gradien halus terkompresi jadi *banding* → justru menambah kesan tua | ⭐⭐⭐ **dipakai** |
| **A2. PS1 / low-poly retro** (vertex jitter, tekstur 128px, dithering) | permukaan keras, siluet tajam, palette terbatas | Noise & dithering menyamarkan artefak kompresi | ⭐⭐⭐ **dipakai selektif** (`dithering` overlay) |
| **A3. 2.5D silhouette parallax** (potongan hitam bertumpuk) | 3–5 layer datar, kedalaman dari pergeseran | Hampir gratis secara bitrate (blok warna) | ⭐⭐ dipakai untuk HUD/foreground |
| A4. Found-footage / handheld nyata | grain organik, autofocus hunting | Bitrate rendah → compression smear | ⭐ ditolak |

**Keputusan:** **hibrida A1 + A2 + A3** — 3D Three.js sebagai panggung (A1), grading dither + noise PS1 (A2), dan
lapisan siluet/HUD parallax untuk kedalaman (A3). Ini juga yang paling stabil dirender headless di CPU (SwiftShader).

---

## 3. Palet warna gelap & aksen bahaya **[INFERENSI berbasis praktik]**

Dipakai sebagai token di `src/theme/horrorTheme.ts` (single source of truth).

| Token | HEX | Peran | Rasio kontras |
| --- | --- | --- | --- |
| `void` | `#05070C` | background terdalam (near-black biru) | — |
| `pitch` | `#0A0C10` | kapsul subtitle / panel | — |
| `ash` | `#141922` | dinding, lantai, fog base | — |
| `bone` | `#E7E2D6` | teks judul (putih tulang, bukan #FFF) | **15.2:1** vs `void` ✅ AAA |
| `moon` | `#8FA6C4` | rim light dingin (cold moonlight) | 7.1:1 vs `void` |
| `blood` | `#DC2626` | aksen bahaya utama (badge "malam") | **5.1:1** vs `void` |
| `ember` | `#F97316` | aksen sekunder (bulb kuning tua) | 8.4:1 vs `void` |
| `sick` | `#84A98C` | hijau pucat (jam dinding, kertas) | 6.9:1 vs `void` |

**Aturan satu-aksen:** maksimal **satu** elemen `blood` per frame (badge channel atau subtitle aktif, tidak keduanya
berebut). `moon` boleh muncul di beberapa objek karena ia "cahaya", bukan "bahaya".

---

## 4. Pencahayaan **[INFERENSI + spesifikasi render]**

1. **Flashlight cone** — `SpotLight` hangat (`#FFD9A0`), sudut 0.55 rad, penumbra 0.6, jarak 22, intensitas turun
   naik sesuai `sin(frame)` untuk napas tangan. Satu-satunya sumber cahaya "hidup" di frame.
2. **Cold moonlight rim** — `DirectionalLight` `#8FA6C4` intensitas 0.35 dari kanan-atas-belakang; memisahkan siluet dari
   background tanpa menerangi wajah.
3. **Flickering bulb** — `PointLight` `#F97316` dengan intensitas **deterministik** dari frame:
   `0.6 + 0.4 * (sin(f*0.31) * sin(f*0.07) > 0.55 ? 1 : 0.15)`. **Tidak boleh** `Math.random()` — itu sumber kedap-kedip
   antar-chunk Coldframe (lihat `.agents/skills/remotion/flickering.md`).
4. **Emissive-only details** — jam dinding, mata di celah pintu, dan nomor rumah memakai `emissiveIntensity` ≤ 0.6 supaya
   tetap terbaca di bitrate rendah tanpa menambah lampu.
5. **`fogExp2`** density 0.055 (`#05070C`) — menyatukan objek jauh ke kegelapan dan menyembunyikan batas geometri.

---

## 5. Pergerakan kamera **[INFERENSI + spesifikasi]**

| Gerakan | Implementasi deterministik | Dipakai di |
| --- | --- | --- |
| **Slow creeping dolly** | `z = 14 - progress*5.5` (≈0.06 unit/frame), `easing.bezier(0.16,1,0.3,1)` | Hook, Klimaks |
| **Breath tremor** | `y += sin(frame*0.09)*0.035`, `x += cos(frame*0.061)*0.028` | Semua scene (idle breathing) |
| **Orbit curiga** | `atan2` kecil 0.18 rad bolak-balik sepanjang scene | Scene "celah pintu" |
| **Snap-fear** | 3 frame `scale` 1.00→1.035→1.00 dengan `spring` kaku | Titik sting |
| **Dead-still hold** | kamera benar-benar diam 15–20 frame sebelum reveal | Sebelum jump-scare |

**Aturan keras:** kamera **hanya** digerakkan di `useLayoutEffect(..., [frame])` dari `useCurrentFrame()`, **tanpa**
`useFrame()`. Jarak kamera ke `lookAt` **≥ 4.2 unit** (spec FASE 4) dan **tidak ada geometri di dalam frustum dekat**
(`near 0.1` → objek terdekat ≥ 1.2 unit dari kamera) supaya lensa tidak pernah "tertutup".

---

## 6. Jeda sunyi (*dead air*) **[INFERENSI]**

Pola pacing 84 detik (2520 frame) yang dipakai di `STORYBOARD.json`:

```
0.0s ── HOOK (VO kalimat 1, ambience masuk)
9.0s ── DEAD AIR 1.6s (tanpa VO, hanya drone 55Hz + grain)  ← menahan napas
12.5s ── BUILD (VO kalimat 2–3, riser mulai)
28.0s ── DEAD AIR 2.0s (bulb mati total)                    ← paling menegangkan
40.0s ── TENSION (VO kalimat 4, dolly merayap)
58.0s ── DEAD AIR 2.4s (kamera berhenti)                    ← sebelum reveal
66.0s ── CLIMAX (sting + 3 frame flash, VO kalimat 5)
74.0s ── AFTERMATH (VO kalimat 6 pelan, ambience turun)
84.0s ── END (fade to void, watermark channel tetap)
```

Setiap dead air minimal **1.6 s** (≈48 frame) — di bawah itu terasa seperti *glitch*, bukan *tension*.

---

## 7. Desain thumbnail `00:00` **[spesifikasi]**

Thumbnail di-shoot dari **frame 0** dan **frame 1** yang identik, lalu hilang di frame 2. Karena platform memilih
cover dari frame pertama, frame 0 harus **sudah** menjadi poster jadi:

- **Subjek:** siluet pintu kayu retak di tengah frame, celahnya menyala `blood` redup; satu mata `bone` mengintip.
- **Tipografi:** judul 3 baris, 148 px, `letter-spacing: -2px`, warna `bone`, drop-shadow `0 8px 40px #000`.
- **Kontras:** teks di atas area paling gelap (`void`), **tanpa subtitle bawah** (spec: cover harus bersih).
- **Badge channel** kanan-atas `top:64 right:44` sudah ada sejak frame 0.
- **Aturan komposisi:** *safe zone* 12% atas & 18% bawah (UI platform menutupinya). Judul diletakkan di 58–72% tinggi.

---

## 8. Gaya narasi audio **[INFERENSI + spesifikasi]**

| Dimensi | Spesifikasi |
| --- | --- |
| Suara | `id-ID-ArdiNeural`, `rate: -5%`, `pitch: -3Hz` (dalam, tenang, tidak teaterikal) |
| Panjang kalimat | 5–7 kata per frasa (maks 2 baris subtitle) |
| Tempo | 118–132 kata/menit efektif (setelah `-5%`) |
| Jeda antar kalimat | 0.35–0.6 s (napas), **bukan** 1 s (terlalu drama) |
| Lapisan SFX | sub-bass drone 55–85 Hz (konstan, -22 dB), riser 2.2 s menuju sting, sting tunggal 90 ms |
| Mix | narasi -14 LUFS integrated, ducking ambience -7 dB saat VO aktif, true peak ≤ -1 dBTP |
| Akhir | ekor reverb 1.8 s setelah kata terakhir, lalu senyap total 0.4 s |

---

## 9. Yang dibawa ke produksi (checklist FASE 3–4)

- [x] 1080×1920, 30 fps, **2520 frame (84.0 s)** — di dalam median referensi (71.15 s) ± 18%
- [x] Palet 8 token di `src/theme/horrorTheme.ts`, satu aksen `blood` per frame
- [x] 6 kalimat VO Indonesia, 5–7 kata/frasa, 3 dead-air ≥ 1.6 s
- [x] Kamera deterministik: dolly + breath tremor, jarak ≥ 4.2 unit
- [x] Thumbnail frame 0–1, judul 3 baris, tanpa subtitle
- [x] Badge channel 2 warna + watermark 4 logo sosmed (opacity 0.22)
- [x] Subtitle kata-per-kata fade-in/fade-out, `bottom: 260px`
- [x] Stack 5 layer: 3D Stage → Key Assets → HUD → Color Grade → Grain + Vignette
