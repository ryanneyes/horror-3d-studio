# ANIMATION DIRECTOR — Studi & Papan Cerita Gerak (dibaca SEBELUM render)

Sumber: 12 Principles of Animation (Disney/Johnston & Thomas), *The Animator's Survival Kit*
(Richard Williams), dan prinsip *staging/readability* untuk motion-graphics edukasi.

## MAPPING PRINSIP → IMPLEMENTASI DI ENGINE

| # | Prinsip | Implementasi konkret di kode |
|---|---------|------------------------------|
| 1 | **Squash & Stretch** | `squashStretch(frame, impactFrame)` → transform `scale(sx,sy)` pada ChibiCharacter; landing/jump/tawa memampat 0.92 lalu memuai 1.06 sebelum settle |
| 2 | **Anticipation** | `anticipate(frame, windup, action)` — gerakan besar SELALU didahului mundur kecil: tangan tamu menarik napas (pull-back 6 frame) sebelum menyambar; tuas bergetar 8 frame sebelum ditarik; karakter mencondongkan badan sebelum melompat/menghindar |
| 3 | **Staging** | Satu fokus per beat: kamera `camZoom()` per adegan mengarahkan mata; callout + kontras warna mengunci fokus; latardibuat lebih tenang daripada aksi |
| 4 | **Straight Ahead / Pose to Pose** | Semua aksi kunci dihitung dari pose (pose-to-pose) dengan easing, bukan lerp linear; partikel pakai straight-ahead (sin/noise) untuk kehidupan |
| 5 | **Follow Through & Overlap** | Rambut karakter di-*lag* 3 frame (`followLag`) mengikuti kepala; ujung bulu/ayunan tangan berayun setelah lengan berhenti; tuas melewati titik lalu settle (`easeOutBack`) |
| 6 | **Slow In / Slow Out** | Semua transisi besar pakai `easeInOutCubic` / `easeOutQuint`; hanya pukulan komedi yang `easeOutBack` (snap) |
| 7 | **Arcs** | Gerak tangan tamu, laba-laba, dan partikel sinyal melengkung via `arcMove()` (kuadratik Bezier), bukan garis lurus |
| 8 | **Secondary Action** | Debu melayang, rumput bergoyang, sinar matahari berputar, awan parallax 2 kecepatan, radar sweep — semua aksi sekunder hidup simultan (4 lapis gerak) |
| 9 | **Timing** | Beat dihitung dari frame audio (WordChunk): ekspresi berubah TEPAT di awal frasa emosional; impact terjadi di frame kontak, bukan sesudahnya |
| 10 | **Exaggeration** | Guncangan kamera saat ngakak (±5.5px), ledakan bintang komedi, pop teks "HAHA!" — sensasi diperkuat di atas realisme |
| 11 | **Solid Drawing** | Rig engsel bersarang (bahu→siku→tangan) menjaga volume; kaki menapak bayangan alas |
| 12 | **Appeal** | Siluet sederhana, ekspresi jelas (6 pose wajah), warna 60/30/10, kontras tebal pada subtitle/callout |

## ATURAN GERAK WAJIB (Anti "Animasi Diam")
1. Setiap frame punya ≥4 lapis gerak aktif (aksi utama, biologi karakter, indikator data, kamera/latar).
2. Tidak ada gerak linear (`t`) untuk aksi besar — selalu easing/spring.
3. Setiap gerak besar: ANTICIPATION → AKSI (cepat, 8–14 frame) → REAKSI/SETTLE (overshoot kecil).
4. Impact = squash + ledakan partikel + (opsional) shake, dalam frame yang sama.
5. Transisi antar beat diselaraskan dengan jeda napas audio (frame di `timelineData.ts`).

## BEAT BOARD PER ADEGAN
- **S01 TES SEKARANG** — Slow-push kamera (1.00→1.05). Self-tickle: lengan kanan berayun di arc kecil, badan bergoyang, callout pop. Beat 56%: ekspresi kaget (anticipation 6f) → tangan tamu melengkung masuk + 3 jejak bayangan + speed-lines → KONTAK: squash 0.92, burst 8 bintang stagger, "HAHA!" pop, camera-shake, tawa dengan squash-pulse.
- **S02 RUANG KENDALI** — Entrance easeOutBack (0.35→1.38 overshoot→settle). Grid menggambar diri (stagger 2f/garis), spotlight bernapas, otak mengikuti kursor "pikiran" (eyeLookX ease), 3 gelembung "?" pop bertahap.
- **S03 CEREBELLUM** — Jalur sinyal menggambar diri saat frasa "ngirim surat tembusan"; 2 partikel menyusur jalur (arc, ease-in-out, trailing dots 6f); radar sweep + pulse ring; counter "0.0→0.2s" menaik lalu berkedip; target-lock brackets pada kartu TANGANMU; kamera zoom perlahan ke radar.
- **S04 SAKELAR** — Tuas: shake anticipation 8f → tarik easeOutBack (overshoot 12°) → shock-ring. Gelombang kuning diredam (easeOutElastic) saat gelombang biru anti-sinyal tumbuh; garis JUMLAH (flat) muncul + label "SINYAL + ANTI-SINYAL = 0". Meter sensor turun 100%→0% dengan counter. Kartu SPOILER pop squash.
- **S05 SISTEM ALARM** — Matahari berputar, awan parallax, rumput bergoyang. Laba-laba turun di arc berayun (pendulum ±8°), kaki bergerak. Deteksi: mata karakter mengikuti (anticipation 10f) → lompat: squash 0.9 → stretch 1.08 (parabola easeOutQuad/easeInQuad = gravitasi) → mendarat: squash + impact-ring + shake. Cincin merah berdenyut di laba-laba + "!" pop.
- **S06 TRIK HACK** — Roda gigi bergerigi berputar + konveyor bergerak + digit DELAY menaik 0.0→0.2s. Bulu: wind-up −48° (anticipation) → sapuan easeOutBack + speed-lines + bulu bergetar. Kontak: tawa dengan squash-pulse, bubble "OTAK PANIK" pop overshoot + "!!".
- **S07 PENUTUP** — Tangan karakter berayun dengan follow-through (pergelangan lag 3f). Menghindar: condong kanan (anticipation 8f) → geser kiri stretch 1.06 + speed-lines + debu kaki; tangan tamu masuk di arc + jejak. Tutup dengan burst bintang ringan.
