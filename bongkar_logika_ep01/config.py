"""Konfigurasi sentral BONGKAR LOGIKA Episode 1."""
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
BUILD_DIR = ROOT_DIR / "build"
OUT_DIR = ROOT_DIR / "out"
TEST_DIR = OUT_DIR / "test"
ASSETS_DIR = BUILD_DIR / "assets"

FPS = 30
WIDTH = 1080
HEIGHT = 1920

CHANNEL_NAME = "BONGKAR LOGIKA"
CHANNEL_HANDLE = "@BongkarLogika3D"
VOICE_ID = "id-ID-ArdiNeural"

# Palet Warna Identitas Visual
COLORS = {
    "badge_bg": (15, 23, 42, 230),      # #0F172A opacity 90%
    "brand_blue": (56, 189, 248, 255),  # #38BDF8
    "brand_yellow": (255, 212, 59, 255),# #FFD43B
    "sub_active": (255, 255, 255, 255), # #FFFFFF
    "sub_next": (203, 213, 225, 255),   # #CBD5E1
    "danger_red": (239, 68, 68, 255),   # #EF4444
    "safe_green": (34, 197, 94, 255),   # #22C55E
}

# Definisi 6 Adegan Audio-First + Metadata HUD
SCENES = [
    {
        "id": "scene_01",
        "name": "01_hook",
        "pose": "kaget",
        "badge": "MASIH PANAS?!",
        "gauge": None,
        "callouts": [],
        "sfx": "plug_hum",
        "lines": [
            {"text": "HP kamu sudah seratus persen dan kabelnya sudah dicabut.", "rate": "+4%", "pitch": "+2Hz"},
            {"text": "Tapi pas kamu pegang kepala chargernya, kok masih hangat bahkan panas?", "rate": "+6%", "pitch": "+4Hz"},
            {"text": "Ayo kita bongkar logikanya!", "rate": "+5%", "pitch": "+5Hz"},
        ],
    },
    {
        "id": "scene_02",
        "name": "02_myth",
        "pose": "berpikir",
        "badge": "HP SUDAH CABUT",
        "gauge": None,
        "callouts": [{"label": "PORT USB KOSONG", "target": (540, 1020), "box": (700, 860)}],
        "sfx": "click_soft",
        "lines": [
            {"text": "Banyak orang mengira kalau kabel USB dilepas, aliran listrik otomatis berhenti total.", "rate": "+0%", "pitch": "+0Hz"},
            {"text": "Padahal, selama colokan charger masih menancap di stop kontak, sirkuit di dalamnya tetap terjaga.", "rate": "+2%", "pitch": "+1Hz"},
        ],
    },
    {
        "id": "scene_03",
        "name": "03_cutaway",
        "pose": "menunjuk",
        "badge": "BONGKAR DALAM",
        "gauge": None,
        "callouts": [
            {"label": "KUMPARAN TEMBAGA", "target": (520, 910), "box": (140, 740)},
            {"label": "KAPASITOR PRIMER", "target": (650, 980), "box": (690, 780)},
        ],
        "sfx": "mech_slice",
        "lines": [
            {"text": "Kalau kita belah casing plastiknya, di dalam charger ada dua zona terpisah.", "rate": "-2%", "pitch": "-1Hz"},
            {"text": "Ada sirkuit primer bertegangan tinggi dengan kapasitor dan kumparan transformator tembaga.", "rate": "-2%", "pitch": "-2Hz"},
            {"text": "Bagian inilah yang terhubung langsung ke listrik dua ratus dua puluh volt di rumahmu.", "rate": "+0%", "pitch": "+0Hz"},
        ],
    },
    {
        "id": "scene_04",
        "name": "04_vampire",
        "pose": "menunjuk",
        "badge": "VAMPIRE POWER",
        "gauge": {"label": "ARUS STANDBY", "value_text": "0,45 W", "ratio": 0.42, "danger": False},
        "callouts": [{"label": "ARUS SIAGA AKTIF", "target": (500, 940), "box": (140, 770)}],
        "sfx": "electric_loop",
        "lines": [
            {"text": "Saat HP tidak tersambung, rangkaian primer tetap menyedot arus kecil bernama vampire power.", "rate": "+3%", "pitch": "+2Hz"},
            {"text": "Arus listrik terus berputar melewati lilitan tembaga dan chip pengontrol agar charger selalu siap sedia.", "rate": "+2%", "pitch": "+2Hz"},
            {"text": "Gesekan elektron di kumparan itulah yang perlahan berubah menjadi energi panas.", "rate": "+1%", "pitch": "+1Hz"},
        ],
    },
    {
        "id": "scene_05",
        "name": "05_danger",
        "pose": "panik",
        "badge": "68°C OVERHEAT!",
        "gauge": {"label": "SUHU KOMPONEN", "value_text": "68°C / 55°C", "ratio": 0.92, "danger": True},
        "callouts": [{"label": "KAPASITOR MURAH", "target": (630, 960), "box": (680, 760)}],
        "sfx": "spark_heat",
        "lines": [
            {"text": "Pada charger original, panas ini sangat kecil dan aman.", "rate": "+2%", "pitch": "+1Hz"},
            {"text": "Tapi di charger murahan tanpa sistem proteksi, komponen terus membara sampai hampir tujuh puluh derajat!", "rate": "+7%", "pitch": "+6Hz"},
            {"text": "Lama-lama kapasitor bisa menggelembung, korsleting, bahkan memicu percikan api.", "rate": "+6%", "pitch": "+5Hz"},
        ],
    },
    {
        "id": "scene_06",
        "name": "06_solution",
        "pose": "santai",
        "badge": "KLEK! CABUT AMAN",
        "gauge": {"label": "DAYA TERPAKAI", "value_text": "0,00 W", "ratio": 0.0, "danger": False},
        "callouts": [{"label": "PUTUS ARUS TOTAL", "target": (540, 960), "box": (670, 780)}],
        "sfx": "switch_click",
        "lines": [
            {"text": "Solusinya simpel banget. Biasakan cabut charger setelah selesai mengisi daya.", "rate": "-1%", "pitch": "+1Hz"},
            {"text": "Atau pakai stop kontak dengan sakelar individu. Sekali klik, arus putus, charger dingin, rumah lebih aman.", "rate": "+0%", "pitch": "+2Hz"},
            {"text": "Follow Bongkar Logika untuk bedah teknologi lainnya!", "rate": "+2%", "pitch": "+3Hz"},
        ],
    },
]
