# SKILL.md — Pedoman Permanen Pengerjaan Animasi Storytelling Berbasis Kode

> Dokumen ini **bukan formalitas**. Ia adalah kontrak kerja. Setiap commit yang
> menyentuh animasi wajib lolos checklist di §13 sebelum dianggap selesai.
>
> Proyek: `horror-3d-studio` · Remotion 4.0.548 · React 19 · Three.js 0.182 ·
> 1080×1920 · 30 fps · vertical.

---

## 0. Aturan nol

1. **Setiap frame harus bisa dijelaskan.** Kalau sebuah gerakan tidak bisa
   dijelaskan dengan kalimat "objek X bergerak dari A ke B karena Y", gerakan itu
   harus dihapus.
2. **SHOW, DON'T TELL.** Kalau narasi mengatakan "aku menghitung enam", penonton
   harus **melihat** penghitungan itu. Kata kunci narasi wajib punya padanan visual
   literal.
3. **Tidak ada API karangan.** Semua API di dokumen ini sudah diverifikasi ada di
   versi proyek (lihat §2). Kalau butuh API baru, verifikasi dulu dengan
   `node -e "..."` sebelum dipakai.
4. **Determinisme adalah hukum.** Tanpa `Math.random()`, tanpa `Date.now()`,
   tanpa `useFrame()`. Semua animasi = fungsi murni dari `useCurrentFrame()`.
   Ini bukan gaya — ini syarat agar 8 runner Coldframe menghasilkan piksel identik.
5. **Preview sebelum render.** Render final dilarang sebelum §12 lolos.

---

## 1. Prinsip animasi yang WAJIB dipatuhi

Diambil dari 12 prinsip Disney (Thomas & Johnston) dan diterjemahkan ke kode.

### 1.1 Timing & spacing
Jarak antar keyframe menentukan *rasa*. Objek yang sama bisa terasa ringan atau
berat hanya dari spacing.
- Gerak lambat-mulai → cepat → lambat-berhenti = benda berat.
- Gerak cepat-mulai → melambat = benda ringan.
- **Aturan proyek:** tidak ada gerakan dengan durasi < 4 frame (kecuali saccade
  mata) dan tidak ada gerakan linier tanpa easing.

### 1.2 Anticipation
Sebelum aksi besar, objek bergerak **berlawanan arah** dulu.
```ts
// pintu akan membuka ke kanan: mula-mula tertarik sedikit ke kiri
const antic = interpolate(f, [0, 8, 20], [0, -0.035, 0], {easing: easings.out});
const open  = interpolate(f, [20, 130], [0, 1], {easing: easings.creep});
const angle = antic + open;
```
Tanpa anticipation, gerakan terasa "diteleportasi".

### 1.3 Follow-through & overlapping action
Bagian objek berhenti di waktu **berbeda**. Contoh: pintu berhenti, tapi
pegangannya masih bergetar 6 frame kemudian.
```ts
const settle = f > stopFrame ? Math.exp(-(f - stopFrame) / 9) * Math.sin((f - stopFrame) * 0.9) : 0;
```

### 1.4 Squash & stretch
Objek yang menerima impact memampat di sumbu gerak dan melebar di sumbu lain.
**Volume harus kekal** (sx*sy ≈ 1).
```ts
const s = 1 - impact * 0.22;       // memampat
// scale = [s, 1/s, s]  ← volume kekal
```

### 1.5 Ease in / ease out
Semua gerakan punya akselerasi dan deselerasi. Gunakan `Easing.bezier`,
`Easing.spring`, atau `spring()`.

### 1.6 Staging
Hanya **satu** ide per frame. Kalau dua hal bergerak bersamaan, salah satunya
harus jelas dominan. Subjek utama mendapat kontras & posisi, sisanya diredupkan.

### 1.7 Secondary animation
Setiap objek "hidup" punya napas/denyut mikro. Bulb berkedip, kabel berayun,
debu melayang, bahu bernapas.
```ts
const breath = Math.sin(frame * 0.06) * 0.5 + 0.5;  // 0..1, periode ~10.5 s
```

### 1.8 Motion continuity
Tidak ada lompatan posisi antar-frame. Kalau scene berganti dan objek harus pindah,
gunakan transisi (§6) atau sembunyikan objek saat tidak terlihat.

### 1.9 Exaggeration (secukupnya)
Untuk horor, exaggerasi ada di **cahaya dan getaran**, bukan di bentuk objek.
Sting boleh 3× lebih terang selama 2 frame. Getaran boleh 3× lebih besar saat
impact.

### 1.10 Appeal
Bentuk, warna, dan gerak harus enak dilihat. Untuk horor: **kesederhanaan bentuk
+ kekayaan cahaya**, bukan detail berlebihan.

---

## 2. API yang TERVERIFIKASI ada di proyek ini

| API | Status | Catatan |
| --- | --- | --- |
| `interpolate(v, in[], out[], opts)` | ✅ | `opts`: `easing`, `extrapolateLeft/Right`, `output:'perceptual-scale'` |
| `spring({frame, fps, config, durationInFrames, delay, from, to, reverse})` | ✅ | `config`: `damping` 200 = tanpa bounce |
| `Easing.bezier`, `.back`, `.elastic`, `.spring`, `.bounce`, `.step1` | ✅ | `Easing.spring(opts)` butuh Remotion ≥ 4.0.476 — proyek di 4.0.548 |
| `random(seed)` dari `remotion` | ✅ | deterministik, aman untuk noise |
| `measureSpring({fps, config})` | ✅ | untuk tahu kapan spring selesai |
| `useCurrentFrame()`, `useVideoConfig()` | ✅ | |
| `@remotion/three` → `ThreeCanvas` | ✅ | satu-satunya ekspor 3D |
| drei: `Text`, `Line`, `QuadraticBezierLine`, `Instances`, `Sparkles`, `Trail`, `GradientTexture`, `Mask` | ✅ | cek `node_modules/@react-three/drei/core/<Nama>.d.ts` |
| `@remotion/media` → `Audio` | ✅ 4.0.548 | bisa `trimBefore` / `durationInFrames` |
| `@remotion/transitions` | ✅ 4.0.548 | **tidak dipakai**: scene kita satu Canvas persisten |
| `@remotion/motion-blur` | ✅ 4.0.548 | `HtmlInCanvasMotionBlur` — hanya untuk layer 2D |

---

## 3. Struktur komponen

```
src/
  motion/              ← pustaka gerak reusable (SATU sumber kebenaran)
    index.ts           ← ekspor semua primitif
    primitives.ts      ← entrance3, breathe, anticipate, followThrough, squash...
    camera.ts          ← shot solver: interpolasi posisi+lookAt+fov+roll
  scenes/              ← satu file per scene, murni, tanpa hook global
    Scene00_Thumbnail.tsx
    Scene01_Room.tsx
    ...
  components/
    3d/                ← mesh & material bersama
    hud/               ← badge, watermark, subtitle, cover
    fx/                ← colour grade, grain, dust, leak, dip
  theme/horrorTheme.ts ← token
  data/                ← wordTimestamps.json, storyboard.json
```

**Aturan:**
- Satu scene = satu file, satu `<group>`, satu fungsi murni dari `frame`.
- Scene **tidak boleh** memanggil `useCurrentFrame()` — frame dioper sebagai prop.
  Ini menjaga scene bisa dipreview berdiri sendiri dan tidak membuat hook order
  berubah.
- Semua warna/easing/durasi dari `theme/`, tidak ada hardcode.
- Tidak ada komponen dengan `if (frame > N) return null` **di atas** hook.
  (Bug React #310 yang sudah pernah menggigit proyek ini.)

---

## 4. Pergerakan objek & "karakter"

Proyek ini **tidak** memakai karakter manusia primitif (aturan lama tetap).
"Karakter" di sini adalah **objek yang diberi nyawa**: pintu, kabel, bulb,
tangan manusia setengah-terlihat (silhouette + CanvasTexture), dan kamera sebagai
"mata" narator.

### 4.1 Hierarki gerak
| Tingkat | Contoh | Aturan |
| --- | --- | --- |
| Primer | pintu membuka, kamera dolly | easing jelas, ada anticipation |
| Sekunder | pegangan bergetar, kabel berayun | tertinggal 4–8 frame dari primer |
| Tersier | debu, kedip bulb, grain | independen, amplitudo kecil, deterministik |

### 4.2 Tangan (bila dipakai)
Tangan digambar sebagai `CanvasTexture` (silhouette gelap + rim light), bukan mesh.
Ia bergerak dengan pola: **masuk → sentuh → tahan 2 frame → tarik**. Tidak pernah
bergerak konstan.

### 4.3 Ekspresi
Tidak ada wajah. Ekspresi disampaikan lewat:
- **mata** (CanvasTexture) — ukuran pupil, kilau, kedipan
- **napas kamera** — frekuensi tremor naik = panik
- **cahaya** — warna & intensitas

---

## 5. Kamera

### 5.1 Shot list wajib bervariasi
Setiap babak harus punya minimal 3 **skala shot** berbeda:
`wide` → `medium` → `close` → `insert/macro`.

### 5.2 Signature gerak
| Nama | Implementasi | Dipakai untuk |
| --- | --- | --- |
| `creep` | posisi lerp + fov 52→46 | membangun ketegangan |
| `push-in` | fov konstan, z turun cepat | penekanan |
| `dolly-zoom` | z naik **dan** fov menyempit (atau sebaliknya) | disorientasi |
| `crane` | y naik/turun + lookAt tetap | reveal ruang |
| `orbit` | sudut azimut berubah, jarak tetap | kecurigaan |
| `whip` | geser cepat 4–6 frame + motion blur | transisi |
| `static-breath` | posisi diam, hanya tremor | dead air |
| `dutch` | roll ±3–7° | ketidakstabilan |

### 5.3 Aturan
- Jarak kamera→lookAt **≥ 4.2** unit (aturan lama, tetap berlaku).
- fov **boleh** beranimasi (ini tambahan baru; dulu di-hardcode).
- Roll maksimum 7°, harus kembali ke 0 sebelum cut.
- Tremor **per-shot**, bukan sinus global: `tremorAmp * shot.tremor`.
- Tidak ada gerakan kamera yang tidak punya alasan naratif.

---

## 6. Transisi

Scene 3D tidak bisa memakai `@remotion/transitions` karena semua scene hidup di
satu Canvas. Transisi dibuat di dalam 3D + layer FX:

| Jenis | Implementasi | Kapan |
| --- | --- | --- |
| `dip` | exposure → 0 selama 6 frame, pindah scene, exposure → 1 | antar babak |
| `whip` | kamera geser 4 frame + blur horizontal di FX layer | saat panik |
| `match-cut` | objek sama (tanda kapur) di posisi frame sama | chalk → chalk |
| `push-through` | kamera menembus dinding → void | masuk ke kepala |
| `eye-blink` | dua bar hitam menutup & membuka | akhir cerita |

**Aturan:** transisi maximal 12 frame. Lebih dari itu terasa lambat.

---

## 7. Voice-over — DIREKSI AKTING

### 7.1 Engine
**eSpeak-NG (WASM)** via `@echogarden/espeak-ng-emscripten`.
Terverifikasi berjalan offline di sandbox ini:
```js
const w = new (await factory()).eSpeakNGWorker();
w.set_voice('id');           // voice Indonesia asli
w.set_rate(148); w.set_pitch(38); w.set_range(62);
w.synthesize(ssml, (pcmInt16, events) => { /* events[].audio_position */ });
```
- Mendukung **SSML**: `<prosody rate pitch range>`, `<emphasis level>`, `<break time>`
- Memberi **event per kata** dengan `audio_position` (ms) → subtitle otomatis sinkron
- Varian suara: `id`, `id+klatt6`, `id+m1..m7`, `id+f1..f5`, `id+croak`

**Jalur upgrade:** kalau jaringan terbuka, `scripts/tts_espeak.mjs` membaca
`TTS_PROVIDER=edge|elevenlabs` dan memakai engine neural dengan teks & timing
yang **sama**. Tidak ada perubahan kode scene.

### 7.2 Direksi per baris (WAJIB, bukan opsional)

| Baris | Emosi | rate | pitch | range | Teknik |
| --- | --- | --- | --- | --- | --- |
| vo1 "Kontrakan ini murah…" | penasaran, waspada | 148 | 38 | 62 | tekan **murah** kedua; berhenti 400 ms sebelum "Terlalu" |
| vo2 "Malam pertama, ada yang mengetuk…" | suspense | 138 | 34 | 70 | pitch turun 6 di "dinding"; jeda 600 ms sebelum "Dari dalam" |
| vo3 "Pagi harinya, tanda kapurku pindah." | dingin, datar | 145 | 36 | 52 | range rendah = monoton menakutkan; "Sendiri." 8 Hz lebih rendah |
| vo4 "Denahnya cuma lima pintu… aku hitung enam." | menghitung | 152→140 | 36 | 58 | **percepatan saat menghitung**, lalu melambat drastis di "enam" |
| vo5 "Yang mengetuk bukan dari dinding…" | reveal dramatis | 132 | 32 | 75 | bisikan; jeda 900 ms sebelum "Dia dari dalam kepalaku" |
| vo6 "Sekarang, tiap aku pejamkan mata…" | dingin, menghilang | 128 | 30 | 60 | paling lambat; volume turun 3 dB di 5 kata terakhir |

### 7.3 Pacing wajib
- Jeda antar kata **tidak boleh seragam**. Target variasi ≥ 3× (mis. 40 ms vs 600 ms).
- Jeda dramatis **sebelum** informasi penting, bukan sesudahnya.
- Kalimat penutup selalu lebih lambat dari kalimat pembuka.

### 7.4 Rantai pasca-produksi vokal
```
highpass 95 Hz → lowpass 7.8 kHz → EQ -2.5 dB @220 (de-boom)
→ EQ +2.2 dB @3.1k (presence) → de-esser
→ kompresor 3:1 → aecho 0.82:0.46:57|113|191 (ruang gelap)
→ loudnorm I=-16 TP=-2
```
Ditambah lapisan **breath** (noise band-pass 1.2–4 kHz, −26 dB) di awal setiap
kalimat agar terdengar seperti manusia mengambil napas.

---

## 8. Sound design

### 8.1 Lapisan
| Lapisan | Isi | Level |
| --- | --- | --- |
| L1 Drone | sub 48 Hz + detuned 49.5 Hz (beating 1.5 Hz) | −18 dB |
| L2 Ambience | derau low-pass, berubah tiap babak | −24 dB |
| L3 Foley | ketukan, kapur, pintu, napas | −12 dB |
| L4 Risers/Stings | swell sebelum impact | −8 dB |
| L5 VO | narator | −6 dB (selalu paling atas) |

### 8.2 SFX harus akustik, bukan sinus
Ketukan pintu = **noise burst** 3–8 kHz dengan envelope serang 1 ms + decay 90 ms,
di-follow 4 pantulan ruang. Bukan sinus 200 Hz.

### 8.3 Aturan
- Ducking bed 4–6 dB di bawah VO (`sidechaincompress`).
- Tidak ada dua SFX besar dalam jarak < 300 ms.
- Ambience **berubah** per babak (3 lapis: ruang, lorong, kepala).
- Loudness akhir: −14 LUFS integrated, TP ≤ −1 dBTP.

---

## 9. Subtitle

- **Maksimum 32 karakter per baris**, maksimum 2 baris. Line-break **eksplisit**,
  bukan hasil wrap otomatis.
- Frasa dipecah pada: tanda baca (`.` `,` `?`) **atau** jeda > 120 ms.
  **Bukan** berdasarkan jumlah kata.
- Setiap kata muncul tepat saat diucapkan (`startFrame` dari event eSpeak).
- Kata aktif: warna aksen + glow. Kata sudah lewat: bone, 82% opacity.
- Seluruh frasa memudar dalam 5 frame terakhir.
- **Dilarang** `backdropFilter` (mahal di SwiftShader + memicu flicker).
  Gunakan gradient gelap solid.
- Posisi `bottom: 260px`, tidak boleh menabrak watermark.
- Font 52 px Inter 800, letter-spacing −0.5 px, line-height 1.18.

---

## 10. Struktur kode

```ts
// ✅ scene murni: tidak ada hook, hanya props
export const Scene05_Knock: React.FC<{f: number}> = ({f}) => { ... }

// ✅ gerak lewat primitif, bukan inline interpolate yang tersebar
const open = anticipation({f, start: 600, dur: 20, amount: 0.04});

// ❌ dilarang: hook di dalam scene
const f = useCurrentFrame();

// ❌ dilarang: early return di atas hook
if (f < 2) return null;

// ❌ dilarang: angka ajaib
const x = 1.37;
```

**Penamaan:** `Scene<NN>_<Nama>.tsx`, `use<X>` untuk hook,
`<X>Primitive` untuk fungsi gerak.

---

## 11. Preview, debugging, render

```bash
# 1. typecheck — wajib 0 error
npx tsc --noEmit

# 2. preview cepat 1 scene (bukan seluruh video)
node scripts/contact_sheet.mjs --frames 0,120,300,600 --scale 0.2 --cols 4

# 3. cek 1 scene penuh sebagai strip kontinu (24 frame berurutan)
node scripts/scene_strip.mjs --scene 5 --every 8

# 4. render slice 2 detik sebelum commit
npx remotion render src/index.ts HorrorMain out/probe.mp4 \
  --gl=swangle --concurrency=1 --crf=23 --frames=<a>-<b>

# 5. render final
npx remotion render src/index.ts HorrorMain out/final.mp4 \
  --gl=swangle --concurrency=1 --crf=23
```

**Sandbox:** selalu `export LD_LIBRARY_PATH=/tmp/nssstub/out
REMOTION_BROWSER_EXECUTABLE=/tmp/chromium` (lihat `SUBAGENT_EXECUTION.log`).

---

## 12. Checklist kualitas — WAJIB sebelum render final

### Animasi
- [ ] Tidak ada gerakan linier tanpa easing
- [ ] Setiap aksi besar punya anticipation
- [ ] Ada follow-through pada minimal 3 objek
- [ ] Ada secondary animation (napas/tremor) di setiap scene
- [ ] Tidak ada objek yang "teleportasi"

### Kamera
- [ ] Ada ≥ 3 skala shot berbeda per babak
- [ ] Setiap shot punya nama signature dari §5.2
- [ ] fov berubah minimal 2× sepanjang video
- [ ] Tidak ada gerakan kamera tanpa alasan naratif

### Storytelling
- [ ] Setiap baris narasi punya padanan visual literal
- [ ] Tidak ada objek muncul tanpa konteks
- [ ] Penonton bisa menceritakan ulang plot setelah menonton sekali

### Voice & audio
- [ ] Jeda antar kata bervariasi ≥ 3× (cek `wordTimestamps.json`)
- [ ] Tidak ada kalimat dengan tempo identik
- [ ] VO tidak tertutup musik (ducking aktif)
- [ ] −14 LUFS, TP ≤ −1

### Subtitle
- [ ] Semua baris ≤ 32 karakter
- [ ] Tidak ada `backdropFilter`
- [ ] Sinkron dengan `startFrame` per kata
- [ ] Tidak menabrak watermark

### Teknis
- [ ] `tsc --noEmit` bersih
- [ ] Tidak ada `useFrame`, `Math.random`, `Date.now`
- [ ] Semua scene deterministik: render frame N dua kali = piksel identik
- [ ] Durasi total sesuai `STORYBOARD_V2.json`
