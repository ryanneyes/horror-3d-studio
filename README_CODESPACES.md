# Konoha Simulator EP1: render 1080p30

Semua tokoh, instansi, dan pulau dalam video ini fiktif.

## Satu perintah di Codespace

```bash
VOICE=edge bash scripts/render_in_codespaces.sh
```

Hasil: `renders/final_birokratia_1080p.mp4`. Jika terputus, jalankan perintah yang sama. Potongan yang sudah jadi dilewati (`renders/progress.json`).

`VOICE=edge` memakai id-ID-ArdiNeural dan id-ID-GadisNeural untuk **seluruh** narasi. Tanpa `VOICE=edge`, rekaman di `audio/takes/` dipakai dan hanya baris yang belum direkam diisi edge-tts, sehingga suaranya bisa campur.

| Variabel | Fungsi |
|---|---|
| `ONLY=1,2` | render chapter tertentu saja (`renders/ch01.mp4`, dst.) |
| `WORKERS=3` | jumlah proses paralel (bawaan: 3 di 4-core, 4 di 8-core) |
| `DRAFT=1` | izinkan baris tanpa rekaman (pratinjau) |
| `UPLOAD=release` | unggah hasil ke draft GitHub Release |
| `UPLOAD=rclone:gdrive:Folder` | unggah ke Google Drive (jalankan `rclone config` dulu) |
| `CRF=17`, `X264_PRESET=medium` | kualitas lebih tinggi, render lebih lama |

## Membuat Codespace

```bash
gh codespace create -r ryanneyes/horror-3d-studio -b arena/bfc887a7-horror-3d-studio -m standardLinux32gb --idle-timeout 180m
gh codespace ssh
```

Lewat web: halaman repo > pilih branch > **Code** > **Codespaces** > **...** > **New with options** > 4-core.

Token yang tersimpan di dalam Codespace bisa saja tidak punya izin membuat release. Kalau `UPLOAD=release` gagal, unduh lewat VS Code (klik kanan file > Download) atau:

```bash
gh codespace cp -e 'remote:/workspaces/horror-3d-studio/renders/final_birokratia_1080p.mp4' .
```

## Supaya tidak kena biaya

1. Buka **Settings > Billing > Budgets and alerts**, lalu pastikan batas belanja Codespaces **$0**.
2. Setelah video diunduh, **hapus** Codespace, jangan hanya dihentikan. Codespace yang berhenti tetap memakai kuota penyimpanan (15 GB-bulan untuk Free, 20 GB-bulan untuk Pro).

```bash
gh codespace list
gh codespace delete -c NAMA_CODESPACE
```

## Cek visual

```bash
node engine/audit.mjs                       # 8 frame audit di renders/
node engine/render.mjs --still 4 62 cek.png # chapter 4, detik 62
```

Renderer memakai `@napi-rs/canvas`, jadi Chromium tidak diperlukan.
