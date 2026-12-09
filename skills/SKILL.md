---
name: hd-2-5d-vector-edutainment-remotion
description: Standar rekayasa produksi video edukasi vertikal 9:16 (1080x1920, 30fps) bergaya HD 2.5D Vector Motion Graphics & Chibi Edutainment menggunakan Remotion (React + TypeScript + SVG Gradients/Filters), Autonomous Topic Research Engine, Indonesian Prosody Audio Mastering, dan Self-Healing Visual/Audio QA.
---

# KITAB REKAYASA PRODUKSI: HD 2.5D VECTOR MOTION GRAPHICS

## PASAL 1: ARSITEKTUR VISUAL HD 2.5D VECTOR (ANTI LOW-POLY & ANTI STATIS)
1. **Konstruksi Kurva Bezier & Cel-Shading Berlapis:**
   - Setiap elemen visual wajib digambar menggunakan kurva Bezier SVG (`M`, `C`, `Q`, `S`, `A`, `Z`) beresolusi tinggi dengan garis tepi gelap membulat (`stroke="#231F20"`, `strokeWidth={3}`, `strokeLinecap="round"`, `strokeLinejoin="round"`).
   - Setiap objek utama wajib memiliki:
     a) **Unique Scoped Gradients:** `<linearGradient>` atau `<radialGradient>` yang menggunakan ID unik dari `React.useId().replace(/:/g, '')` agar tidak pernah terjadi konflik ID `<defs>` antar komponen.
     b) **Cel-Shadow Layer:** Bentuk bayangan kedua di sisi kontralateral cahaya dengan warna bayangan dari `AGENT_MEMORY.json`.
     c) **Specular Highlight Layer:** Kilauan cahaya lembut putih/terang pada dahi, pipi, helai rambut, kubah kaca tabung, kerah polo, dan komponen mekanis.
2. **Hukum Gerak Deterministik Frame-by-Frame (`useCurrentFrame()`):**
   - Setiap frame `0` hingga `totalFrames - 1` wajib menghitung posisi, rotasi sendi, skala *spring*, aliran sinyal saraf, dan ekspresi wajah secara matematis per frame.
   - Setiap adegan wajib menjalankan **4 lapisan gerak aktif simultan**:
     - *Layer 1 (Aksi Utama):* Gerakan lengan menjangkau pinggang, tangan tamu menyelinap dari samping, tuas sakelar ditarik turun, gelombang sinus berinterferensi di radar, laba-laba merayap naik ke lengan, atau roda gigi memutar bulu mekanis.
     - *Layer 2 (Biologi Karakter):* *Idle breathing* sinusoidal (`translateY` ±3.2px) pada torso/kepala, kedipan mata otomatis selama 5 frames setiap 105 frames, serta perubahan alis dan bentuk mulut sesuai emosi kalimat.
     - *Layer 3 (Indikator & Data Visual):* Garis putus-putus *callout* yang menggambar dirinya sendiri (`strokeDashoffset`), partikel sinyal kuning meluncur sepanjang jalur saraf, dan grafik radar berdenyut.
     - *Layer 4 (Kamera & Transisi):* Pergerakan *micro-parallax* latar belakang, *camera shake* elastis saat tertawa kaget, serta variasi transisi antar scene (*pop-zoom*, *iris-wipe*, *whip-pan*, *slide-left*).

## PASAL 2: TATA LETAK 3 ZONA AMAN VERTIKAL (`1080 x 1920`) & TIPOGRAFI ANTI-BUG
1. **Zona 1 — Top Header & Callout (`Y = 105px` s/d `Y = 295px`):**
   - Judul segmen huruf kapital tebal (`Plus Jakarta Sans` / `Montserrat` ExtraBold `58px–64px`), rata tengah, kata utama warna putih `#FFFFFF`, kata kunci sorotan warna kuning emas `#FFD43B`.
   - WAJIB memakai `style={{ paintOrder: 'stroke fill' }}` dengan `stroke="#231F20"` dan `strokeWidth={9}` agar garis tepi hitam berada di belakang isi huruf dan lulus TypeScript strict mode.
   - *Callout Pill Badge:* Kapsul persegi panjang membulat (`rx={20}`, latar putih `#FFFFFF` atau kuning `#FFD43B`, stroke `#231F20` `3px`) dengan teks gelap `#231F20` ExtraBold `26px`, dihubungkan garis putus-putus (`strokeDasharray="8 8"`, `strokeWidth={3.5}`) ke lingkaran target (`r={6}`) di Zona 2.
2. **Zona 2 — Main Animation Stage (`Y = 300px` s/d `Y = 1320px`):**
   - Batas aman horizontal `X = [70px, 1010px]`. Seluruh karakter dan diagram wajib berada di dalam batas ini.
3. **Zona 3 — Dynamic Word-Highlight Subtitles (`Y = 1365px` s/d `Y = 1485px`, `center_y = 1415px`):**
   - Menampilkan maksimal **2 hingga 3 kata per kelompok** sesuai waktu pengucapan.
   - Kata aktif pada `currentFrame` menyala warna **Kuning Emas (`#FFD43B`)** dengan skala pop ringan (`1.07`), kata lainnya **Putih (`#FFFFFF`)**, font ExtraBold `56px`, `style={{ paintOrder: 'stroke fill' }}`, outline hitam pekat `#18181B` tebal `9px`.
4. **Watermark Channel (`top: 500px`, `right: 38px`):**
   - Kapsul gelap membulat (`rgba(24, 26, 32, 0.86)`) berisi ikon maskot mini + teks `@nalarvisual.id` putih bersih `22px` Bold. Disembunyikan pada Frame `0, 1, 2` (Thumbnail Cover).

## PASAL 3: REKAYASA SUARA NATURAL INDONESIA & PROSODI EMOSIONAL
- Setiap scene dibagi menjadi 2–3 frasa emosional pendek. Setiap frasa di-generate terpisah menggunakan `edge-tts` (`id-ID-ArdiNeural`) dengan `rate` (`-4%` s/d `+8%`) dan `pitch` (`-5Hz` s/d `+6Hz`) sesuai emosi frasa tersebut, lalu disambung dengan jeda napas presisi (`200ms–350ms`).
- (Adaptasi lingkungan offline: engine `edge-tts` dipetakan ke espeak-ng voice `id` dengan pemetaan `rate% -> WPM` dan `pitch Hz -> parameter pitch`, seluruh pipeline frasa, jeda napas, mastering, dan timeline tetap identik.)
- Gabungan audio tiap scene diproses melalui rantai mastering FFmpeg (`highpass=f=85,equalizer=f=180:width_type=h:width=140:g=3.5,equalizer=f=3400:width_type=h:width=1200:g=2.5,acompressor=threshold=-18dB:ratio=2.5:attack=15:release=120,loudnorm=I=-14:TP=-1.5:LRA=7`).
- Durasi frame tiap scene dihitung dari durasi eksak WAV hasil mastering via `ffprobe` (`Math.ceil(durationSec * 30)`).
- Timestamp kata diekstrak dari `WordBoundary` dengan **fallback proporsional panjang karakter otomatis** apabila `WordBoundary` kosong.

## PASAL 4: HEADLESS RENDERING & QA PROTOCOL
- Gunakan flag `--gl=angle --angle=swiftshader` pada perintah CLI Remotion (`still` dan `render`) agar rendering berjalan stabil di server Linux tanpa GPU fisik.
