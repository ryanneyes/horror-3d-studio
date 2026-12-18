# REPO_REFERENCES.md — Referensi Repo Nyata untuk Blocky Story Studio

Tanggal riset: **2026-12-18**
Metode: web search (4 query sesuai spesifikasi) → verifikasi keberadaan + pembacaan metadata/README/tree via **GitHub REST API (`gh api`)**. **Tidak ada repo yang di-clone** (hemat RAM/disk); semua pembacaan lewat API. Internet sandbox terbatas ke host GitHub/npm/PyPI — semua link di bawah **diverifikasi nyata** lewat `gh api repos/<owner>/<repo>`.

---

## A. Repo Referensi Utama (4, dipelajari polanya)

### 1. `remotion-dev/template-three` — boilerplate resmi Remotion + React Three Fiber
- URL: https://github.com/remotion-dev/template-three (MIT, ✅ diverifikasi via API)
- **Versi stack yang dipakai template** (dibaca dari `package.json`): `react 19.3.1` · `three 0.185.0` · `@react-three/fiber 9.2.0` · `remotion ^4.0.0` · `typescript 5.9.3` · engines `node ^20.19 || ^22.13 || >=24`.
- **Pola struktur folder yang ditiru:**
  ```
  src/index.ts        → registerRoot
  src/Root.tsx        → registry <Composition>
  src/Scene.tsx       → isi scene (animasi dari useCurrentFrame)
  src/RoundedBox.tsx  → helper RoundedBoxGeometry (estetika beveled box)
  remotion.config.ts  → Config.setRspack(true); Config.setChromiumOpenGlRenderer("angle"); Config.setVideoImageFormat("jpeg")
  ```
- **Aturan Remotion Three dari dokumentasi resmi yang dipakai** (https://www.remotion.dev/docs/three & `/docs/three-canvas`):
  - `<ThreeCanvas>` **wajib** punya props `width` & `height`.
  - `<Sequence>` di dalam `<ThreeCanvas>` wajib `layout="none"` (default-nya me-render `<div>` yang dilarang di dalam canvas).
  - Animasi **hanya** dari `useCurrentFrame()` — `useFrame()` dilarang (determinisme render headless).
  - Chromium WebGL renderer `angle` disetel di config untuk kompatibilitas render.

### 2. `dimasma0305/blockrig` — rig karakter blocky (R6/R15) untuk three.js + Remotion
- URL: https://github.com/dimasma0305/blockrig (MIT, npm `blockrig`, ✅ diverifikasi via API)
- **Pola hierarki sendi/pivot BlockyCharacter yang ditiru:**
  - **Origin kaki di `y = 0`** ("blocky body, feet on y = 0") — semua posisi karakter dalam storyboard dipakai sebagai titik telapak.
  - **Overlap sendi** (konsep `R15_OVERLAP`): bagian lengan/paha *menembus sedikit* ke dalam torso saat lurus, sehingga siku/lutut **tidak pernah copot/clipping** saat menekuk → kami pakai pivot bahu/pinggul di dalam volume torso (`shoulder pivot` di `y≈1.58`, `hip pivot` di `y≈0.82`) dengan mesh arm digantung turun dari pivot.
  - **Face decal:** `rig.addFaceDecal(face, faceDecalFit(rig, fullFaceImage))` — wajah 2D di-*fit* ke kepala; kami tiru dengan plane depan kepala + `polygonOffset` & geser `z +0.005` agar **tidak z-fighting**.
  - **Grounding:** `groundRig()` (kaki menempel lantai) + `contactShadows(rigs).root` → kami pakai disc contact shadow `y=0.008` di bawah setiap karakter.
  - **Anti-nabrak kamera:** `guardCamera` / `guardShot({protectLens:true})` memeriksa sudut near-plane terhadap blocker, plus `checkFraming()` + `captionBand` untuk safe-area → kami tiru: clamp kamera di atas lantai + jarak minimum ke `lookAt` + near `0.1`.
  - **Resep kamera:** `pushIn, orbit, follow, overShoulder, tracking, drift, dutch, lowAngle, topDown` + seeded shake → matriks shot di storyboard kami (`dutch_angle`, `low_angle_hero`, `extreme_wide`, dst.).
  - **Determinisme:** "Frames can render in any order" — tanpa `Date.now()`, `Math.random()` tanpa seed, atau delta-time.

### 3. `phuchungbhutia/reel-project` — pipeline audio-first 9:16 (edge-tts → word captions → QA)
- URL: https://github.com/phuchungbhutia/reel-project (MIT, Remotion 4.0.549, ✅ diverifikasi via API)
- **Pola audio-first & caption yang ditiru:**
  - **Audio adalah timeline of truth**: TTS per-beat (`edge-tts`) → word timings → `shots.json`/`captions.json` dihasilkan dari audio terukur, bukan tebak-tebakan → kami: `scripts/generate_vo_and_timestamps.py` menulis `words.generated.*` dari `WordBoundary` edge-tts, lalu frame scene dikunci ke `Math.ceil(audioEndSec * 30)`.
  - **Word-level kinetic caption berfont Fredoka** di *lower safe zone* (pill badge kuning) → kami: `KineticCaption.tsx` (1 kata aktif/beat, Fredoka, fill `#FFE600`, stroke `#111`).
  - **Stills QA sebelum render penuh** (`scripts/fast-stills.mjs`, contact sheet) → kami: render 1 PNG per shot ke `out/qa/` (checklist SKILL.md bagian 6).
  - **Audit akhir** (`scripts/mux_and_qa.py`): cek frame count, durasi, loudness, probe hitam/putih/beku → kami: `scripts/qa_audit.py` + gate `ffmpeg -f null` & selisih durasi video/audio < 0.05 s.
  - **Render berjenjang / CI** per-chunk → kami: `scripts/render_chunked.ts` (chunk 150–240 frame, `--concurrency=1`, concat + re-encode `crf 19`).

### 4. `CodebyCola/REMOTION-StoryTelling` — workspace storytelling 9:16 (camera rig + safezone + sync audio)
- URL: https://github.com/CodebyCola/REMOTION-StoryTelling (✅ diverifikasi via API)
- **Pola camera rig, safezone, dan sinkronisasi yang ditiru:**
  - **Tabel SafeZone 9:16 `1080×1920`** (dari `.agents/skills/remotion-storytelling/references/safezone-motion.md`):
    | Region | X | Y | Aturan |
    |---|---|---|---|
    | Top unsafe UI | 0..1080 | 0..180 | tanpa teks/wajah |
    | Right action stack | 940..1080 | 820..1540 | tombol like/comment — teks `x ≤ 940` |
    | Bottom unsafe UI | 0..1080 | 1540..1920 | handle/deskripsi |
    | Caption band | 64..940 | 1380..1540 | pita caption bawah |
    → kami selaraskan dengan `safeArea` di `design_tokens.json` (top 180, caption band 1260..1480).
  - **`src/engine/motion/CameraRig25D.tsx` + `choreography.ts`**: kamera = fungsi murni frame (spring/interpolate clamp, `Easing.inOut(cubic)`), tanpa delta-time → pola `CameraRig.tsx` kami.
  - **Sync audio-driven:** `scripts/sync-episode.mjs` menghitung durasi audio → `durationInFrames` scene; `remapFrame()` untuk me-remap desain-window saat durasi audio berubah → pola `scripts/sync_timeline.mjs` kami.
  - **Determinisme:** seed `mulberry32(seed)` di module scope, dilarang `Math.random()` di render → shake kamera kami memakai sinus ber-fase tetap.

---

## B. Kandidat nyata lain dari search (✅ ada, TIDAK dijadikan sumber pola utama)

- https://github.com/ajanaku1/demo-video-skill — edge-tts WebVTT word-sync → `timing.ts`, komponen `SyncedCaption` (karaoke per kata).
- https://github.com/yusqohid/remotion-3d-skill — kontrak "Zero Frame-Drift": semua transform = f(`useCurrentFrame`), larangan `Date.now()`/`Clock.getDelta()`/`requestAnimationFrame()`.
- https://github.com/y2kmaat/3d-videos — lip-sync `mouthOpen` 0..1 dari timing caption, registry `Root.tsx` multi-komposisi, `lib/` camera+caption.
- https://github.com/davila7/claude-code-templates — aturan ringkas: `ThreeCanvas` wajib width/height, `Sequence layout="none"`, `useFrame` dilarang.

## C. Kandidat yang DITOLAK (jujur, jangan dipakai)

- `ReachifyHub/Video-render` — muncul di search sebagai referensi 9:16 three+remotion dengan camera animation, tetapi **`gh api` mengembalikan HTTP 404 pada 2026-12-18** (repo dihapus/privat). **Tidak dipakai, tidak dicantumkan sebagai referensi.**

---

## D. Matriks versi (diverifikasi langsung dari registry npm, 2026-12-18)

| Paket | Versi terpasang | Catatan peer-dependency |
|---|---|---|
| `remotion` / `@remotion/cli` / `@remotion/three` / `@remotion/fonts` | `4.0.550` | `@remotion/three` → peer `@react-three/fiber >=8`, `three >=0.137`, `react >=16.8` |
| `react` / `react-dom` | `19.3.1` | cocok dengan `@react-three/fiber@9.8.2` (peer `>=19 <19.4`) |
| `@react-three/fiber` | `9.8.2` | peer `three >=0.156` |
| `three` + `@types/three` | `0.187.0` + `0.187.0` | `RoundedBoxGeometry` di `three/examples/jsm/geometries/` |
| `typescript` | `5.9.3` | sesuai template resmi |
| `yaml` | `2.9.1` | parsing `timeline.yaml` → `timeline.generated.ts` |
| `edge-tts` (Python) | via `requirements.txt` | WordBoundary timestamps (dipakai saat jaringan TTS tersedia) |

## E. Pemetaan pola → file di scaffold ini

| Pola dari referensi | File di repo ini |
|---|---|
| Struktur folder & config template-three | `package.json`, `tsconfig.json`, `remotion.config.ts`, `src/index.ts`, `src/Root.tsx` |
| Pivot sendi + face decal tanpa z-fighting + grounding (blockrig) | `src/components/BlockyCharacter.tsx`, `src/components/FaceDecalCanvas.tsx` |
| Guard kamera & resep shot (blockrig) + CameraRig25D (CodebyCola) | `src/components/CameraRig.tsx` |
| SafeZone 9:16 (CodebyCola) | `design_tokens.json` `project.safeArea`, `KineticCaption.tsx` |
| Audio-first edge-tts → word timing → frame lock (reel-project) | `scripts/generate_vo_and_timestamps.py`, `scripts/sync_timeline.mjs`, `src/episodes/ep01_turtle_town/words.generated.ts` |
| Caption kata-per-beat Fredoka (reel-project) | `src/components/KineticCaption.tsx` |
| Stills QA + audit akhir (reel-project) | `scripts/qa_audit.py`, `out/qa/` |
| Render chunked + concat (reel-project/SKILL.md) | `scripts/render_chunked.ts` |
