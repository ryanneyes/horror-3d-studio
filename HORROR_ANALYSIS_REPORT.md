# HORROR_ANALYSIS_REPORT.md
## Bedah Visual & Audio 10 Video Referensi — Google Drive `1lzhoDdm3WO4pORTI_SxvRlYNCIu5qWKq`

**Proyek:** `horror-3d-studio` → HyperFrames Engine (HTML + CSS + GSAP + Three.js)
**Tanggal analisis:** 2026-12-07
**Metode:** unduh 10 `.mp4` via Google Drive connector → `ffprobe` (metadata stream) → `ffmpeg` ekstraksi keyframe `fps=1` + frame `00:00` → contact sheet visual → analisis kuantitatif warna (k-means 8 klaster pada 100% frame, downscale 48×85) & luminance → analisis audio (`silencedetect`, `ebur128`, band energy, `lowpass/highpass`) → deteksi cut (`select=gt(scene,0.12)`).

**Artefak mentah (tidak di-commit, lihat `.gitignore`):**

| Folder | Isi |
| --- | --- |
| `reference_videos/ref_01.mp4 … ref_10.mp4` | 10 video sumber (36 MB total) |
| `reference_frames/ref_XX/f_001.jpg …` | keyframe 1 fps, 360 px (717 frame total) |
| `reference_frames/ref_XX/thumb_00.jpg` | frame `00:00` resolusi penuh 720×1280 |
| `reference_frames/_sheets/sheet_ref_XX.jpg` | contact sheet 2×2 (t = 3%, 34%, 62%, 95%) |
| `reference_frames/_sheets/thumbnails_00.jpg` | strip 10 thumbnail `00:00` berdampingan |

---

## 1. Metadata Teknis Sumber

| File | Resolusi | FPS | Durasi | Codec / Bitrate | Audio | Frames |
| --- | --- | --- | --- | --- | --- | --- |
| ref_01 | 720×1280 | 30.00 | 76.79 s | h264 High / 462 kb/s | AAC 44.1 kHz stereo | 2303 |
| ref_02 | 720×1280 | 30.00 | 58.19 s | h264 / 333 kb/s | AAC 44.1 kHz | 1742 |
| ref_03 | 720×1280 | 30.00 | 89.02 s | h264 / 409 kb/s | AAC 44.1 kHz | 2668 |
| ref_04 | 720×1280 | 30.00 | 64.32 s | h264 / 357 kb/s | AAC 44.1 kHz | 1926 |
| ref_05 | 720×1280 | 30.00 | 65.64 s | h264 / 317 kb/s | AAC 44.1 kHz | 1966 |
| ref_06 | 720×1280 | 30.00 | 82.31 s | h264 / 498 kb/s | AAC 44.1 kHz | 2466 |
| ref_07 | 720×1280 | 30.00 | 58.49 s | h264 / 274 kb/s | AAC 44.1 kHz | 1751 |
| ref_08 | 720×1280 | 30.00 | 77.71 s | h264 / 459 kb/s | AAC 44.1 kHz | 2328 |
| ref_09 | 720×1280 | 30.00 | 82.71 s | h264 / 414 kb/s | AAC 44.1 kHz | 2478 |
| ref_10 | 720×1280 | 30.00 | 62.09 s | h264 / 502 kb/s | AAC 44.1 kHz | 1859 |

**Kesimpulan format:** semua referensi 9:16 vertikal, **30 fps konstan**, 720×1280 (master sosial), **58–89 detik** (median ≈ 74 s), bitrate rendah (274–502 kb/s) karena hampir seluruh frame adalah area gelap yang sangat compressible. Audio **selalu ada** (AAC 44.1 kHz stereo) — tidak ada satu pun video bisu.
→ Target produksi kita: **1080×1920, 30 fps, ~86 s**, audio master stereo 44.1 kHz. Naik 1.5× dari referensi (standar upload modern) tanpa mengubah ritme.

---

## 2. Gaya Visual Dominan

Mayoritas (10/10) memakai satu bahasa visual yang sangat konsisten — ini bukan stock footage, tapi **diorama 2.5D silhouette yang digambar/di-render**, gaya "Dongeng Gelap / Hantu Nusantara":

1. **2.5D dark parallax layer** — latar belakang (langit gradien) → lapisan jauh (bukit, pohon) → lapisan tengah (rumah panggung, pintu, jendela) → lapisan depan (dedaunan palem, tangan, siluet tubuh) sebagai *foreground frame*. Pergerakan antar-lapisan sangat kecil (lihat §4).
2. **Silhouette-first, bukan detail-first.** Bentuk dibaca dari kontur gelap melawan satu sumber cahaya. Tidak ada tekstur kulit, tidak ada wajah detail — hanya profil dan tepi yang di-*rim light*.
3. **Flat vector shading + soft radial glow.** Tidak ada specular 3D, tidak ada tekstur foto. Glow jendela / bulan / lampu adalah radial gradient dengan *bloom* halus.
4. **Satu sumber cahaya per adegan** (jendela kuning hangat, bulan pucat, lampu gantung, layar ponsel). Sisanya jatuh ke hitam.
5. **Foreground vignette bawah sangat agresif** — area caption (bawah ±40%) nyaris hitam murni; rata-rata luminance baris 1100–1280 px hanya **4.6–6.1 / 255**. Ini yang membuat serif putih terbaca tanpa kotak subtitle.
6. **Tidak ada PS1 retro / dithering / CRT scanline** di 10 referensi. Tidak ada grain film kasar. Noise sangat halus, hampir tidak terlihat. (Engine kita tetap menambahkan grain tipis + vignette radial sesuai spesifikasi, tapi dengan opasitas rendah agar tetap setia.)

**Tipografi referensi (hasil pengukuran frame):**
- Header kanal di **top-center**, ± 5% dari atas: `HANTU NUSANTARA #N` — uppercase, serif, **letter-spacing lebar (±0.28em)**, ukuran ± 18 px pada 720 lebar (≈ 2.5% lebar frame), warna putih pudar.
- Handle `@dongenggelap` tepat di bawahnya, ± 11 px, abu-abu `#B9B6C0`, letter-spacing ±0.18em.
- Caption narasi: **serif klasik** (Playfair/EB Garamond-like), center, 2–3 baris, ± 30 px (≈ 4.2% lebar), warna krem `#FFF6E8`; kata yang sedang diucapkan menyala **putih murni** sementara kata lain sedikit diredupkan — *word-highlight*, bukan word-by-word fade seperti spesifikasi kita.
- Band caption mengunci pada **y ≈ 420–490 px / 1280 (33–38% tinggi)** pada referensi. Spesifikasi kita menempatkannya lebih bawah (`bottom: 260px`) — pilihan sadar: lebih aman dari UI Reels/TikTok dan tetap dalam *title-safe* 80%.

---

## 3. Palet Warna Terukur (k-means 8 klaster, seluruh durasi)

| File | Rata-rata | Luminance rata² | p10 / p90 | Piksel < L40 | Palet dominan (share %) |
| --- | --- | --- | --- | --- | --- |
| ref_01 | `#2C2420` | 37.7 | 3.3 / 110.0 | 69.4% | `#050303` 30.2 · `#080A0F` 15.9 · `#202731` 14.3 · `#1E0D05` 12.3 · `#8E6235` 7.3 · `#C6AE8B` 6.0 |
| ref_02 | `#271A13` | 28.4 | 2.6 / 70.1 | 77.9% | `#040303` 27.3 · `#21140E` 18.5 · `#110904` 16.7 · `#3C2615` 14.2 · `#815739` 6.6 · `#DFA664` 3.6 |
| ref_03 | `#2E1F1E` | 33.8 | 3.6 / 91.3 | 68.9% | `#070508` 31.7 · `#352735` 11.7 · `#5D3632` 10.6 · `#7C5853` 8.1 · `#C38D6D` 5.3 |
| ref_04 | `#2F1F13` | 33.7 | 2.5 / 87.7 | 69.4% | `#090504` 20.3 · `#190F08` 17.0 · `#2B1D13` 16.1 · `#4E331D` 10.5 · `#BE7F40` 5.4 |
| ref_05 | `#1B1E25` | 29.6 | 2.0 / 70.1 | 71.9% | `#030204` 31.1 · `#262B37` 13.6 · `#3A4053` 11.8 · `#5F6879` 5.0 · `#B2BCC6` 2.1 |
| ref_06 | `#31252D` | 39.8 | 3.6 / 108.2 | 62.9% | `#070407` 42.2 · `#201620` 16.4 · `#34293B` 14.2 · `#7C6A7F` 6.1 · `#B66945` 2.8 |
| ref_07 | `#1E1818` | 24.9 | 2.5 / 62.0 | 80.9% | `#060507` 24.5 · `#101118` 19.4 · `#282A35` 12.3 · `#5A4B4E` 6.1 · `#BA8050` 4.5 |
| ref_08 | `#3D291F` | 44.5 | 2.0 / 119.4 | 59.4% | `#58341C` 14.3 · `#965C33` 11.5 · `#CF9A64` 8.0 · `#2A2537` 7.7 · `#554E5F` 4.1 |
| ref_09 | `#262128` | 34.7 | 2.6 / 87.6 | 65.5% | `#3D3643` 16.7 · `#1E212C` 16.3 · `#645762` 11.7 · `#BD8E85` 3.9 |
| ref_10 | `#262228` | 35.0 | 2.0 / 92.4 | 67.9% | `#22212C` 14.1 · `#64585E` 14.0 · `#383749` 11.7 · `#B3979E` 4.4 |

**Angka kunci:** luminance rata-rata **24.9–44.5 / 255**, dan **59–81% piksel berada di bawah L=40**. Referensi ini benar-benar gelap; bukan "dark tapi aman".

**Token palet yang kita kunci (diturunkan dari data, dibulatkan ke keluarga warna yang konsisten):**

| Peran | HEX | Asal data |
| --- | --- | --- |
| Void (hitam dasar / bayangan) | `#030405` | `#030204`–`#070508`, 20–42% area |
| Night interior (dinding, lantai) | `#111318` | `#101118` / `#181319` |
| Cold slate (kabut, bulan, rim dingin) | `#202731` / `#3A4053` | ref_01, ref_05 |
| Moonlight highlight (dingin) | `#B2BCC6` | ref_05 |
| Lampu hangat / tungsten | `#DFA664` / `#C6AE8B` | ref_02, ref_01 |
| Amber deep (bayangan lampu) | `#7E4E28` / `#58341C` | ref_04, ref_08 |
| Dusty rose (kulit siluet, dust) | `#7C5853` / `#BD8E85` | ref_03, ref_09 |
| Aksen teror (merah darah) | `#DC2626` | brand channel |
| Aksen bahaya/kuning (highlight kata) | `#FACC15` / `#EF4444` | spesifikasi subtitle |

---

## 4. Arah Cahaya (Lighting Direction)

Terukur dari kontur yang di-*rim* pada tiap sheet:

1. **Backlit silhouette + warm point glow** — pola paling dominan (ref_01 rumah + jendela kuning, ref_03 rumah maghrib, ref_04/ref_07 profil kepala + glow belakang). Sumber cahaya **di belakang objek**, objek jadi hitam, tepi objek mendapat rim tipis 1–2 px. Ini adalah "kunci" look-nya.
2. **Cold moonlight rim** — ref_05 & ref_09: bulan pucat (≈ `#B2BCC6`, glow radius besar, tidak pernah clipping putih murni), rim dingin di sisi kiri subjek, kabut kebiruan `#262B37` menutup lapisan jauh.
3. **Practical lamp glow (tungsten)** — ref_02 pintu + lampu gantung, ref_08 jendela: sumber hangat `#DFA664` dengan **inverse-square falloff** lembut dan *bloom*; lantai di bawah sumber menerima puddle cahaya elips. Tidak ada hard shadow.
4. **No flashlight cone** di 10 referensi — tetapi spesifikasi kita mewajibkan *flashlight cone*. Kita pakai versi yang menyatu dengan bahasa visual ini: `THREE.SpotLight` hangat (`#FFB86B`) dengan sudut sempit, volumetric cone tipis (opacity 0.06–0.12), **bukan** lampu taktis putih keras.
5. **Foreground selalu underexposed 2–4 stop** dari subjek. Semua bentuk depan (dedaunan, tangan, bahu) hampir hitam total.
6. **Highlight tidak pernah murni putih** kecuali bulan; praktis semua highlight hangat/dingin ber-tint.

---

## 5. Pergerakan Kamera

- **Slow creeping dolly / parallax drift:** seluruh video nyaris statis; yang bergerak adalah **parallax antar-lapisan** dengan amplitudo sangat kecil (± 6–14 px pada 720 lebar sepanjang 60–90 s, arah horizontal + sedikit vertikal), plus *breathing* skala 1.00 → 1.03.
- **Handheld breath tremor:** ada di ref_04/ref_07 (profil kepala): getaran ± 1 px, frekuensi ± 0.15–0.3 Hz — lebih terasa seperti "napas kamera" daripada goyangan handheld nyata.
- **Tidak ada whip-pan, tidak ada zoom punch, tidak ada orbit.** Semua transisi besar dilakukan dengan **hard cut ke komposisi baru**.
- **Cut rate terukur (threshold scene 0.12):** 6 cut (ref_05, 65.6 s ≈ 1 shot / 10.9 s), 7 (ref_01), 12 (ref_03), 18 (ref_09, paling cepat ≈ 1 shot / 4.6 s). Rata-rata **satu shot 5–9 detik**. Artinya: sabar, bukan cepat.
- **Frame `00:00` selalu langsung "masuk"** — tidak ada fade-in dari hitam; video dibuka dengan gambar final yang sudah terang relatif, caption hook sudah terbaca.

**Aturan turunan untuk engine kita:** kamera 3D bergerak maksimum **0.55 unit/detik** (dolly), `lookAt` bergeser ≤ 0.15 unit, tremor `sin(t*1.8)` amplitudo 0.012, dan setiap potongan antar-adegan adalah **cut keras** (ganti `sceneGroup.visible`), bukan transisi.

---

## 6. Pola Jeda Sunyi (Dead Air) & Desain Audio

| Metrik | ref_01 | ref_04 | ref_07 | ref_10 |
| --- | --- | --- | --- | --- |
| Integr. loudness (EBU R128) | −14.0 LUFS | −14.1 LUFS | −14.1 LUFS | −14.1 LUFS |
| `silencedetect -38 dB / 0.35 s` | **0 event** | **0 event** | **0 event** | **0 event** |
| Energi 30–90 Hz (lowpass ×2) | −31.0 dB | — | — | — |
| Energi 2–6 kHz (highpass ×2) | −34.7 dB | — | — | — |

**Temuan paling penting:** **tidak ada satu pun jeda hening sejati**. Bahkan saat narator berhenti, ada *room tone / drone* sub-bass yang mengisi. Jadi "dead air" di genre ini bukan keheningan, tapi **penurunan narasi sementara drone tetap berjalan** — dan justru di situlah ketegangan dibangun.

- **Sub-bass 30–90 Hz rata-rata 3.7–5.6 dB lebih kuat** dari pita 2–6 kHz → fondasi drone rendah yang terus-menerus (bukan musik bernada).
- Master **−14 LUFS**, true peak mendekati −2 dBFS: keras, siap sosial media, tapi tanpa clipping.
- Narasi: tenang, tempo lambat, kalimat pendek deklaratif (4–8 kata), sering diakhiri elipsis `…` sebelum reveal. Hook berupa **perintah langsung** ke penonton: "Coba sentuh bawah hidungmu…", "Ketuk mejamu tiga kali…", "Coba buka dompetmu sekarang." — pola *second-person imperative* yang konsisten di 10/10 video.
- Tidak ada musik melodik, tidak ada beat. Hanya: drone rendah + sting pendek saat reveal + hening narasi di detik puncak.

**Aturan turunan:** master mix kita target **−14 LUFS** (sama), drone `55–85 Hz` kontinu sepanjang 86 s, riser menuju 2 puncak (≈ 0.62 dan 0.86 durasi), sting tepat di reveal, dan **tidak ada gap audio tanpa bed** — VO di-*duck* di bawah drone, bukan dibiarkan di ruang kosong.

---

## 7. Desain Thumbnail `00:00`

- Di 10/10 referensi, **frame `00:00` = konten yang sama dengan detik-detik awal** — tidak ada cover card terpisah, tidak ada judul besar. Header kanal + caption hook sudah terpasang sejak frame pertama (`thumbnails_00.jpg`).
- Konsekuensinya: thumbnail "dirancang" lewat **komposisi adegan pembuka**, bukan overlay. Subjek tunggal, kontras tinggi, satu sumber cahaya, ruang negatif besar untuk teks.
- Posisi teks terukur: header y ≈ 60–70 px (5%), handle y ≈ 90 px, caption y ≈ 420–490 px. Tidak ada teks lain.
- Warna teks: putih pudar (header) dan krem `#FFF6E8` (caption). **Tidak ada** drop shadow tebal; keterbacaan datang dari latar yang benar-benar hitam di area teks.

**Keputusan kita (sengaja lebih kuat dari referensi, sesuai spesifikasi):** tetap mempertahankan estetika serif + letterspacing + glow hangat referensi, tetapi frame `0` dan `1` (t < 0.07 s) memakai **cover card khusus** — judul kontras tinggi + badge kategori — lalu `display:none` di frame 2. Ini memberi kreator thumbnail yang bisa dipakai sebagai cover upload tanpa mengorbankan detik pertama video. Subtitle di-*hide* selama t < 0.07 s agar cover 100% bersih.

---

## 8. Gaya Narasi Audio

| Aspek | Temuan |
| --- | --- |
| Sudut pandang | Orang kedua ("kamu"), intim, seperti cerita dari kawan lama |
| Struktur | Hook perintah → aturan/legenda → bukti kecil di rumah penonton → eskalasi → reveal → *button* yang menggantung |
| Tempo | ± 2.6–3.2 kata/detik saat bicara, lalu diam 1.5–2.5 s sebelum reveal |
| Warna suara | Laki-laki, berat, dekat mikrofon, tidak pernah berteriak; volume nyaris datar (dinamika ± 3 dB), ketegangan dari *pilihan kata*, bukan dari akting |
| Kalimat | 4–8 kata, banyak elipsis, satu ide per kalimat |
| Proses | Tidak ada reverb besar (kedengaran kering & dekat), hanya sedikit *room* — mendukung ilusi "ini terjadi di kamarmu" |

**Target implementasi:** VO `id-ID` laki-laki, `rate -5%`, `pitch -3Hz`, kalimat pendek, jeda 1.5–2.5 s sebelum dua reveal, lalu di-*compress* ringan + de-ess + high-pass 90 Hz supaya tidak bertabrakan dengan drone.

---

## 9. Ringkasan Preskripsi Produksi (dipakai di FASE 2–5)

1. **Ritme:** 86 s, 6 adegan, rata-rata satu adegan 13–15 s (lebih cepat dari referensi karena kita punya kamera 3D yang bergerak; tetap jauh lebih lambat dari tren umum).
2. **Look:** 1 sumber cahaya per adegan, silhouette-first, fog tebal, highlight tak pernah putih murni, foreground underexposed, vignette bawah agresif (≥ 85% hitam di area subtitle).
3. **Palet:** `#030405` / `#111318` / `#202731` / `#3A4053` / `#B2BCC6` / `#58341C` / `#DFA664` / `#7C5853` + aksen `#DC2626` & `#FACC15`.
4. **Kamera:** dolly ≤ 0.55 u/s, tremor `sin(t*1.8)` 0.012, cut keras antar-adegan, tanpa transisi.
5. **Audio:** −14 LUFS, drone 55–85 Hz tanpa jeda hening, dua riser, dua sting, VO kalimat pendek.
6. **Teks:** serif ber-letter-spacing, krem `#FFF6E8`, aksen kata aktif `#FACC15` (dan `#EF4444` untuk kata "teror"), semua di dalam 80% title-safe.
