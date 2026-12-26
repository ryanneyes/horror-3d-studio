# AUDIT_REPORT.md — Audit Total Hasil Sebelumnya

Dibuat sebelum satu baris kode pun diubah, sesuai TAHAP 1.
Setiap temuan disertai **bukti terukur**, bukan penilaian umum.

Video yang diaudit: `PINTU YANG TIDAK PERNAH ADA`, 2520 frame, 84.01 s, 1080×1920 @ 30 fps.

---

## Ringkasan eksekutif

| Aspek | Nilai | Alasan singkat |
| --- | --- | --- |
| Storytelling visual | **3/10** | 10 scene, 6 di antaranya visual yang sama (ruang/koridor gelap). Narasi menyebut 5 pintu dan menghitung 6 — tidak pernah divisualkan. |
| Animasi | **2/10** | Hampir semua objek statis; tidak ada squash/stretch, anticipation, follow-through, secondary action. |
| Kamera | **4/10** | 11 keyframe ada, tapi sebagian besar satu sumbu (Z). Tidak ada reveal, tidak ada komposisi ulang. |
| Voice-over | **2/10** | Formant synth. Terukur: 26 ms jeda antar kata di **semua** baris, 1.5–1.7 kata/detik di **semua** baris. Tidak ada emosi. |
| Komposisi | **4/10** | Kamar 3/4 sudah benar, tapi tidak ada foreground, tidak ada parallax, hierarki lemah. |
| Detail visual | **3/10** | Tidak ada partikel, tidak ada motion blur, tidak ada DOF, tidak ada shadow. |
| Transisi | **2/10** | Tidak ada transisi — cut keras di 10 titik. |
| Subtitle | **4/10** | 8 dari 11 frasa berisiko 3 baris; `backdropFilter` blur (lambat, dan dilarang oleh kontrak anti-flicker). |
| Sound design | **5/10** | Struktur (drone/riser/knock/sting/ducking) benar, eksekusi datar. |

**Kesimpulan:** ini bukan animasi storytelling. Ini **slideshow 3D gelap dengan teks berjalan**. Masalahnya struktural, bukan kosmetik.

---

## A. Temuan per area

### A1. Storytelling: narasi tidak diterjemahkan menjadi aksi

**[BUKTI]** `STORYBOARD.json` punya 10 scene. Visual per scene:

| # | Scene | Yang dilihat penonton | Masalah |
| --- | --- | --- | --- |
| 0 | hook | koridor gelap + pintu | sama dengan #4, #5, #9 |
| 1 | dead air | koridor lebih gelap | sama |
| 2 | knock | **ruang** dinding kapur | satu-satunya ruang berbeda |
| 3 | dead air | hitam | — |
| 4 | chalk | **ruang** yang sama, siang | ruang yang sama dengan #2 |
| 5 | door | koridor gelap | sama dengan #0 |
| 6 | dead air | titik merah | — |
| 7 | climax | pintu + mata | sama dengan #5 |
| 8 | aftermath | koridor | sama dengan #0 |
| 9 | end | hitam | — |

→ **6 dari 10 scene memakai visual yang sama.** Penonton tidak punya cara membedakan "sekarang" dari "tadi".

**[BUKTI]** Narasi `vo4`: *"Rumah ini cuma punya lima pintu. Malam itu, aku menghitung enam."*
Tidak ada satu pun frame yang menunjukkan **penghitungan**: tidak ada angka 1–5 yang muncul, tidak ada penanda pintu, tidak ada gerakan kamera yang "menghitung satu per satu". Kata "menghitung" hanya diucapkan.

**[BUKTI]** Narasi `vo6`: *"kalau kamu menutup mata, pintu itu ada di belakangmu."*
Tidak ada visual "menutup mata" dan tidak ada visual "di belakangmu" (kamera tidak pernah berputar 180°).

**Solusi teknis:** setiap baris narasi wajib punya *shot* yang meng-*encode* kata kuncinya secara literal (lihat `STORYBOARD_V2.json`). Contoh: "menghitung enam" → kamera *dolly* menyusuri 5 pintu dengan angka yang menyala berurutan 1→2→3→4→5, lalu **berhenti dan mundur** saat pintu ke-6 muncul tanpa angka.

### A2. Voice-over: datar secara terukur, bukan secara opini

**[BUKTI — ini angka, bukan kesan]**

| line | kata | durasi | kata/detik | jeda rata-rata antar kata |
| --- | --- | --- | --- | --- |
| vo1 | 8 | 4.88 s | 1.64 | **26 ms** |
| vo2 | 8 | 5.02 s | 1.59 | **26 ms** |
| vo3 | 7 | 4.64 s | 1.51 | **26 ms** |
| vo4 | 11 | 6.35 s | 1.73 | **26 ms** |
| vo5 | 9 | 5.87 s | 1.53 | **26 ms** |
| vo6 | 10 | 6.56 s | 1.53 | **26 ms** |

**26 ms identik di keenam baris.** Itu bukti matematis bahwa tidak ada prosodi: tidak ada jeda dramatis sebelum kata penting, tidak ada perlambatan pada kalimat penutup, tidak ada akselerasi saat panik. Semua kalimat punya tempo yang sama.

**[BUKTI]** `scripts/id_formant_tts.py` adalah synthesizer formant buatan sendiri. Tidak ada model prosodi, tidak ada kamus leksikal stress, tidak ada kontrol emosi. Semua kata memakai `pitch` global yang sama.

**[BUKTI]** Engine terpasang hanya mendukung satu parameter global: `--pitch 104.0` (default). Tidak ada SSML, tidak ada per-kata emphasis.

**Solusi:** ganti total ke **eSpeak-NG (WASM)** yang sudah diverifikasi berjalan di sandbox ini (lihat `SKILL.md` §7). Keunggulan terukur:
- voice `id` asli (bahasa Indonesia), bukan sintesis buatan sendiri
- **SSML didukung**: `<prosody rate pitch range>`, `<emphasis level>`, `<break time>`
- **event per kata** dengan `audio_position` presisi → subtitle otomatis sinkron
- varian suara: `id`, `id+klatt*`, `id+m1..m7`, `id+f1..f5`, `id+croak`, `id+whisper`

### A3. Animasi: hampir tidak ada animasi objek

**[BUKTI]** `HorrorStage3D.tsx` (858 baris) berisi 59 mesh. Yang **bergerak** hanya:

| Objek | Cara bergerak | Masalah |
| --- | --- | --- |
| Bulb | `flickerAt()` — nilai intensitas | benar, tapi hanya 1 sumbu |
| Daun pintu | `open` lerp 0→1 | linear, tanpa anticipation |
| Tanda kapur | posisi X lerp saat reveal | 1 sumbu, tanpa squash |
| Siluet + mata | opacity lerp | fade, bukan gerak |
| Kamera | 11 keyframe | didominasi sumbu Z |

→ **54 dari 59 mesh tidak pernah bergerak.** Tidak ada:
- *anticipation* (objek menarik diri sebelum bergerak)
- *squash & stretch*
- *follow-through* (ekor gerakan setelah objek berhenti)
- *overlapping action* (bagian tubuh/objek berhenti di waktu berbeda)
- *secondary animation* (getaran, napas, mikro-gerak)
- easing non-monoton (back/elastic) untuk objek yang "hidup"

**[BUKTI]** Semua easing di `horrorTheme.ts` adalah `bezier` monoton. Tidak ada `Easing.back`, `Easing.elastic`, atau `spring`. Padahal `Easing.spring` tersedia di Remotion 4.0.548 (sudah diverifikasi: `typeof Easing.spring === 'function'`).

**Solusi:** bangun pustaka motion reusable (`src/motion/`) dengan primitif: `entrance3`, `exhale`, `anticipate`, `followThrough`, `squash`, `stagger`, `drift`, `tremble`. Semua objek wajib memakai minimal satu primitif non-linear.

### A4. Kamera: 11 shot, tapi hanya 2 jenis gerakan

**[BUKTI]** `CameraRig.tsx` — semua key memakai pola `p0→p1` dengan `l0→l1`:

| Shot | Gerakan sebenarnya |
| --- | --- |
| hook | Z: 8.6 → 3.4 (dolly maju) |
| knock | X+Z geser |
| chalk | X+Z geser |
| door | Z: 2.5 → −12.0 (dolly 14.5 unit) |
| climax | Z: 4.6 → −2.2 (push-in) |
| aftermath | Z: 4.0 → 9.4 (mundur) |

→ **4 dari 6 shot adalah dolly sepanjang sumbu Z.** Tidak ada: crane, orbit, whip-pan, rack focus, dutch angle, reveal dari balik objek, perubahan tinggi kamera yang dramatis.

**[BUKTI]** `camera.fov = 52` di-hardcode di `useLayoutEffect` — **fov tidak pernah berubah sepanjang 84 detik**. Padahal perubahan fov (dolly-zoom) adalah alat storytelling paling kuat untuk horor.

**[BUKTI]** Tremor ditambahkan sebagai `Math.sin(frame*0.061)` seragam untuk semua shot. Semua shot gemetar dengan frekuensi yang sama.

**Solusi:** tiap shot punya *movement signature* sendiri + fov animasi + `shake` berbasis event (bukan sinus global).

### A5. Komposisi: tidak ada kedalaman

**[BUKTI]** Tidak ada satu pun objek di antara kamera dan subjek utama. Semua mesh berada di z ≤ 0 sedangkan kamera di z ≥ 2.
→ **Tidak ada foreground layer.** Tidak ada parallax. Semua shot terasa seperti melihat diorama dari jauh.

**[BUKTI]** Tidak ada shadow: `castShadow = false` (baris 451), `Canvas` tidak mengaktifkan `shadows`.
→ Cahaya tidak punya *bentuk*. Bulb menyala tapi tidak membentuk kerucut/lingkaran di dinding.

**Solusi:** foreground occluder (kabel, tirai, kusen pintu, bahu karakter) di beberapa shot; aktifkan shadow map 1024 dengan 1 light shadow-caster.

### A6. Detail visual: tidak ada atmosfer

**[BUKTI]**
- partikel: **tidak ada** (`grep -rn "Sparkles|Points|particle"` → hanya komentar `{/* dust */}` yang kosong)
- motion blur: **tidak ada**
- depth of field: **tidak ada**
- post-processing: **tidak ada**

**Solusi:** debu volume (instanced points, deterministik), motion blur pada 3 momen (sting, whip-pan, pintu menutup), DOF palsu via layer blur untuk foreground.

### A7. Transisi: tidak ada

**[BUKTI]** `sceneOf(frame)` mengembalikan nomor scene, `visible={activeScene===i}` → **cut keras**.
Tidak ada: dip-to-black, match cut, whip transition, light leak, speed ramp.

**Solusi:** `@remotion/transitions` tersedia di 4.0.548 (terverifikasi), tetapi karena scene 3D berada dalam satu Canvas persisten, transisi harus dibuat **di dalam 3D** (bloom + exposure) dan **di layer FX** (light leak / dip). Rencana ada di `SKILL.md` §6.

### A8. Subtitle: 8 dari 11 frasa berisiko meluber

**[BUKTI — dihitung dari data timestamp asli]**

Kapasitas terukur: `maxWidth 900 − padding 68 = 832 px`; font 52 px Inter 800 ≈ **21 px/karakter**; `rowGap 8`. Jadi satu baris ≈ **39 karakter**, dua baris ≈ **78 karakter**.

| Frasa | Panjang | Baris |
| --- | --- | --- |
| "Pagi harinya, tanda kapurku sudah pindah sisi." | **46** | 2 (melewati batas desain 39) |
| "Sekarang, kalau kamu menutup mata," | 34 | 1–2 |
| "Yang mengetuk bukan dari dinding." | 33 | 1–2 |
| "Rumah ini cuma punya lima pintu." | 32 | 1–2 |
| "Malam itu, aku menghitung enam." | 31 | 1–2 |
| "Kontrakan itu murah. Terlalu" | 28 | 1 |

→ frasa 46 karakter **pasti** jadi 2 baris penuh, dan pada tinggi 52 px × 2 baris + padding 48 = ~152 px, masih aman, tetapi **tidak pernah** ada *line-break* yang dikontrol: pemenggalan terjadi di mana saja.

**[BUKTI]** Frasa digabung berdasarkan jumlah kata (5–7), **bukan** berdasarkan jeda napas narator. Akibatnya satu frasa bisa melintasi tanda titik.

**[BUKTI]** `backdropFilter: 'blur(10px)'` di baris 121 — ini **melanggar kontrak anti-flicker** yang saya tulis sendiri, dan di SwiftShader memproses ulang seluruh area capsule tiap frame (sudah saya buktikan mahal di `ColorGrade`).

**Solusi:** kapitalisasi 2 baris eksplisit (manual line breaks), batas 32 karakter/baris, pecah frasa pada tanda baca **dan** pada jeda > 120 ms, hapus `backdropFilter` → ganti gradient solid.

### A9. Audio: struktur benar, eksekusi datar

**[BUKTI]** `build_horror_audio.mjs` sudah benar secara arsitektur: drone sub-bass, riser, knock, sting, reverse tail, `sidechaincompress` untuk ducking, loudnorm 2-pass.
Tapi: seluruh SFX dihasilkan dari osilator sinus/derau. Tidak ada satu pun sampel akustik. Knock terdengar seperti klik, bukan ketukan di papan.

**[BUKTI]** Ambience tidak berubah per scene — satu drone 84 detik.

**Solusi:** lihat `SKILL.md` §8 — SFX berbasis noise-burst ber-envelope akustik (bukan sinus), ambience 3 lapis yang berubah per babak.

---

## B. Daftar masalah → solusi teknis (ringkas)

| # | Masalah | Solusi teknis | File |
| --- | --- | --- | --- |
| 1 | 6/10 scene visual sama | scene baru: **peta denah** (top-down), **lorong penghitungan** dengan angka, **kamar mandi \+ cermin**, **pov menutup mata** | `scenes/*` |
| 2 | narasi tidak divisualkan | 1 baris narasi = 1 aksi visual literal, dipetakan di STORYBOARD_V2 | `STORYBOARD_V2.json` |
| 3 | VO datar (26 ms identik) | eSpeak-NG + SSML per-kata + direksi akting per baris | `scripts/tts_espeak.mjs` |
| 4 | 54/59 mesh statis | pustaka `src/motion/` + primitif anticipation/follow-through/squash | `src/motion/` |
| 5 | kamera 4/6 shot sumbu Z | 10 shot dengan signature berbeda + fov animasi + shake per-event | `CameraRig.tsx` |
| 6 | tidak ada foreground | occluder 3D (kabel, kusen, tirai) + parallax | `scenes/*` |
| 7 | tidak ada shadow | shadowMap 1024, 1 shadow-caster per scene | `HorrorMain.tsx` |
| 8 | tidak ada atmosfer | debu instanced deterministik + motion blur terpilih | `fx/Dust.tsx` |
| 9 | transisi cut keras | dip-to-black, match-cut, light leak, speed ramp | `sceneOf`/`fx` |
| 10 | subtitle meluber + backdropFilter | line-break eksplisit, ≤32 char, pecah per jeda | `WordByWordSubtitle.tsx` |
| 11 | SFX sinus | noise-burst ber-envelope + ambience 3 lapis | `build_audio_v2.mjs` |
| 12 | "menghitung enam" tak terlihat | urutan angka 1–5 menyala, pintu ke-6 tanpa angka | `SceneCountingDoors.tsx` |

---

## C. Yang **dipertahankan** (bukan dibuang)

Sesuai TAHAP 8 aturan 2: fitur yang bekerja tidak dihapus tanpa alasan.

- Struktur `HorrorMain.tsx` — satu `ThreeCanvas` persisten, `visible` switching ✅
- `horrorTheme.ts` sebagai satu sumber token ✅
- Pipeline audio-first + `wordTimestamps.json` sebagai kontrak sinkronisasi ✅
- `ThumbnailCover00` (frame 0–1) ✅
- Badge 2 warna & watermark 4 ikon ✅
- `ColorGrade` versi tanpa `backdropFilter` ✅
- `FilmGrain` berbasis canvas (bukan 17k rect) ✅
- `contact_sheet.mjs` sebagai alat QA ✅
- Workflow Coldframe ✅
- Semua aturan anti-flicker (tanpa `useFrame`, tanpa `Math.random`) ✅

---

## D. HASIL PERBAIKAN VOICE-OVER (TAHAP 6) — terukur

### D1. Pacing: sebelum vs sesudah

| Metrik | LAMA (formant buatan sendiri) | BARU (eSpeak-NG + SSML akting) |
| --- | --- | --- |
| Jeda antar kata | **26 ms, identik di semua kata** | 0–587 ms, rata-rata 38–147 ms per baris |
| Variasi jeda | **1,0×** (tidak ada variasi sama sekali) | **587×** |
| Kata/detik per baris | 1,51 – 1,73 (**variasi 1,15×**) | 1,19 – 1,55 (**variasi 1,29×**) |
| Durasi baris | 4,64 – 6,56 s (semua mirip) | 5,02 – **8,46 s** (baris suspense 68% lebih panjang) |
| Jeda dramatis sebelum kata kunci | **tidak ada** | 420 ms sebelum "Terlalu", 620 ms sebelum "Bukan dari pintu", **820 ms sebelum "enam"**, 980 ms sebelum "Dia dari dalam kepalaku" |
| Jeda antar-baris | 6,1–10,3 s (tidak dikontrol, hasil kebetulan) | **1,4–2,6 s (dikontrol per baris)** |
| Suara | sintesis formant buatan sendiri | **voice `id` asli eSpeak-NG + klatt6** |
| Kontrol emosi | 1 parameter pitch global | rate, pitch, range, volume **per baris** + SSML `<prosody>` `<emphasis>` `<break>` |
| Timestamp kata | dihitung dari jumlah suku kata | **event `audio_position` asli dari engine** |

Contoh nyata dari data: kata **"enam"** diucapkan pada rate 64% (vs 152% untuk baris yang sama) dengan pitch −16 Hz, didahului jeda 820 ms. Baris itu sekarang **5,95 s** untuk 9 kata, bukan 6,35 s untuk 11 kata yang seragam.

### D2. Bug yang ditemukan saat membangun ini (jujur, bukan disembunyikan)

1. **Filtergraph breath salah sintaks** — beberapa `anoisesrc` digabung dalam satu `-i`. Diperbaiki: satu input lavfi per napas, `amix`.
2. **`text_position` salah offset** — awalnya dikurangi 1 (hasil: "ontrakan", "ni", "urah."). Diuji empiris dengan `scripts/_dbg/probe.mjs`: posisi sudah 1-based, jadi `ssml.substr(pos-1, len)` benar.
3. **Tanda baca dianggap kata** — eSpeak melaporkan `.` sebagai word event dengan `word_length = 1`. Tanpa filter, subtitle menampilkan "." dan 2 kata hilang. Diperbaiki dengan uji `\p{L}\p{N}`.
4. **Pengukuran jeda menyesatkan** — `endMs` = awal kata berikutnya membuat jeda SSML "hilang" ke dalam durasi kata, sehingga laporan awal menunjukkan "gap 0 ms". Diperbaiki dengan mencatat posisi **fonem terakhir** tiap kata.

### D3. Yang masih belum bisa dicapai di sandbox ini

| Target | Status | Sebab |
| --- | --- | --- |
| TTS neural (ElevenLabs / Azure / Google) | ❌ | TLS ke semua host non-GitHub/npm/PyPI ditutup (diuji: 6 endpoint, semuanya `TLS EOF`) |
| Model Piper neural lokal | ❌ | bobot diunduh dari huggingface.co / jsdelivr → diblokir |
| SSML `<prosody>` penuh | ⚠️ | eSpeak-NG mengabaikan `rate`/`pitch` di dalam `<prosody>` saat dipakai di dalam `<emphasis>`; dipakai sebagai kontrol per-baris (`set_rate`/`set_pitch`) yang **terbukti bekerja** |

**Jalur upgrade sudah disiapkan:** `scripts/tts_espeak.mjs` memisahkan *direksi akting* (tabel `SCRIPT`) dari *engine*. Ganti `synthLine()` dengan klien ElevenLabs/Azure, dan seluruh timing, subtitle, dan pacing otomatis mengikuti — tidak ada scene yang perlu diubah.
