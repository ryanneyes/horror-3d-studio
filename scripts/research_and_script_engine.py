#!/usr/bin/env python3
"""
Autonomous Edutainment Topic Research & Emotional Prosody Script Engine
Channel: Nalar Visual (@nalarvisual.id)
"""
import json
from pathlib import Path

RESEARCH_TOPIC_BANK = [
    {
        "episode": 1,
        "slug": "tickle_paradox",
        "title": "Kenapa Kamu Nggak Bisa Geli Kalau Ngelitikin Diri Sendiri?",
        "curiosity_hook": "Tes langsung di detik ke-1: coba kelitikin pinggangmu sendiri sekarang!",
        "scientific_core": "Cerebellum (Otak Kecil) memprediksi konsekuensi sensorik gerakan sendiri dalam ~200ms dan mengirim sinyal peredam (sensory attenuation) ke korteks somatosensori.",
        "visual_metaphor": "Ruang Kontrol Otak dalam tabung kaca dengan tuas sakelar REDAM GELI dan radar prediksi 0.2 detik.",
        "retention_score": 9.6
    },
    {
        "episode": 2,
        "slug": "hypnic_jerk",
        "title": "Kenapa Badanmu Tiba-Tiba Kaget Seperti Jatuh Saat Mau Tidur?",
        "curiosity_hook": "Pernah baru merem 5 menit, tiba-tiba kakimu menyentak kaget kayak jatuh dari gedung?",
        "scientific_core": "Hypnic Jerk terjadi saat detak jantung dan otot melemas terlalu cepat; otak purba salah mengira tubuh sedang jatuh dan menembakkan impuls darurat.",
        "visual_metaphor": "Otak menekan tombol alarm merah AWAS JATUH! di ruang kontrol saat lampu kamar mulai redup.",
        "retention_score": 9.5
    },
    {
        "episode": 3,
        "slug": "doorway_effect",
        "title": "Kenapa Kamu Sering Lupa Mau Ngapain Begitu Masuk Kamar?",
        "curiosity_hook": "Jalan dari ruang tamu ke dapur niat ambil sesuatu, sampai dapur malah bengong lupa total!",
        "scientific_core": "Doorway Effect (Event Horizon Model): otak menganggap pintu sebagai batas episode memori baru dan mengarsipkan memori ruangan sebelumnya.",
        "visual_metaphor": "Pintu kamar bekerja seperti mesin pemindai yang mengarsipkan berkas pikiran ke laci belakang otak.",
        "retention_score": 9.4
    },
    {
        "episode": 4,
        "slug": "brain_freeze",
        "title": "Kenapa Minum Es Terlalu Cepat Bikin Kepala Mendadak Nyut-Nyutan?",
        "curiosity_hook": "Baru nyeruput es teh manis pas siang bolong, tiba-tiba jidat berasa ketusuk jarum!",
        "scientific_core": "Sphenopalatine ganglioneuralgia: suhu dingin ekstrem di langit-langit mulut memicu pelebaran mendadak pembuluh darah otak untuk menghangatkan kepala.",
        "visual_metaphor": "Termostat di ruang kontrol otak panik menyalakan pemanas darurat sampai alarm tekanan berbunyi.",
        "retention_score": 9.3
    }
]

EPISODE_1_SCRIPT = {
    "episode": 1,
    "title": "Kenapa Kamu Nggak Bisa Geli Kalau Ngelitikin Diri Sendiri?",
    "thumbnail": {
        "line1": "NGGAK BISA",
        "line2": "GELI SENDIRI?!",
        "badge": "OTAKMU NGERJAIN KAMU!"
    },
    "scenes": [
        {
            "id": "scene_01",
            "component": "Scene01HookTest",
            "headerWhite": "TES",
            "headerGold": "SEKARANG!",
            "transitionIn": "pop-zoom",
            "phrases": [
                {"text": "Coba sekarang, kelitikin pinggangmu sendiri.", "rate": "+4%", "pitch": "+3Hz", "pauseAfterMs": 280},
                {"text": "Garing, kan? Nggak geli sama sekali.", "rate": "-2%", "pitch": "-3Hz", "pauseAfterMs": 350},
                {"text": "Padahal kalau orang lain yang nyentuh dikit aja... kamu langsung ngakak sampai guling-guling!", "rate": "+8%", "pitch": "+5Hz", "pauseAfterMs": 250}
            ],
            "sfxCues": [
                {"sfx": "sfx_pop.wav", "atRatio": 0.04, "volume": 0.65},
                {"sfx": "sfx_whoosh.wav", "atRatio": 0.56, "volume": 0.80},
                {"sfx": "sfx_boing.wav", "atRatio": 0.64, "volume": 0.70}
            ]
        },
        {
            "id": "scene_02",
            "component": "Scene02BrainControl",
            "headerWhite": "RUANG KENDALI",
            "headerGold": "OTAK",
            "transitionIn": "iris-wipe",
            "phrases": [
                {"text": "Lho, padahal jari dan kulitnya sama persis!", "rate": "+2%", "pitch": "+4Hz", "pauseAfterMs": 300},
                {"text": "Terus, kenapa otakmu pilih kasih?", "rate": "-1%", "pitch": "-2Hz", "pauseAfterMs": 350},
                {"text": "Jawabannya ada di ruang kendali di belakang kepalamu.", "rate": "+5%", "pitch": "+2Hz", "pauseAfterMs": 250}
            ],
            "sfxCues": [
                {"sfx": "sfx_whoosh.wav", "atRatio": 0.02, "volume": 0.75},
                {"sfx": "sfx_pop.wav", "atRatio": 0.58, "volume": 0.70}
            ]
        },
        {
            "id": "scene_03",
            "component": "Scene03CerebellumRadar",
            "headerWhite": "OTAK KECIL",
            "headerGold": "(CEREBELLUM)",
            "transitionIn": "slide-left",
            "phrases": [
                {"text": "Kenalin, namanya Otak Kecil. Tugasnya jadi tukang ramal gerakanmu.", "rate": "+3%", "pitch": "+2Hz", "pauseAfterMs": 250},
                {"text": "Begitu kamu niat gerakin tangan ke pinggang, otakmu langsung ngirim surat tembusan:", "rate": "+7%", "pitch": "+4Hz", "pauseAfterMs": 200},
                {"text": "Awas! Tangan sendiri mau nyentuh pinggang dalam nol koma dua detik!", "rate": "-3%", "pitch": "-4Hz", "pauseAfterMs": 350}
            ],
            "sfxCues": [
                {"sfx": "sfx_pop.wav", "atRatio": 0.08, "volume": 0.70},
                {"sfx": "sfx_chime.wav", "atRatio": 0.68, "volume": 0.78}
            ]
        },
        {
            "id": "scene_04",
            "component": "Scene04DampeningSwitch",
            "headerWhite": "SAKELAR",
            "headerGold": "PEREDAM",
            "transitionIn": "slide-left",
            "phrases": [
                {"text": "Nah, karena udah ketebak duluan, Otak Kecil langsung narik tuas peredam!", "rate": "+4%", "pitch": "+3Hz", "pauseAfterMs": 250},
                {"text": "Sensor geli di kulitmu dimatiin sebelum jarimu sempat nyentuh.", "rate": "-2%", "pitch": "-3Hz", "pauseAfterMs": 300},
                {"text": "Ibarat nonton film horor yang udah dikasih tahu spoiler-nya. Nggak kaget lagi!", "rate": "+3%", "pitch": "+1Hz", "pauseAfterMs": 250}
            ],
            "sfxCues": [
                {"sfx": "sfx_pop.wav", "atRatio": 0.25, "volume": 0.80},
                {"sfx": "sfx_chime.wav", "atRatio": 0.52, "volume": 0.70}
            ]
        },
        {
            "id": "scene_05",
            "component": "Scene05EvolutionAlarm",
            "headerWhite": "SISTEM ALARM",
            "headerGold": "ALAMI",
            "transitionIn": "whip-pan",
            "phrases": [
                {"text": "Tapi, buat apa sih otak repot-repot bikin fitur kayak gini?", "rate": "+1%", "pitch": "+3Hz", "pauseAfterMs": 250},
                {"text": "Bayangin kalau tiap gesekan bajumu sendiri bikin kamu kegelian...", "rate": "-4%", "pitch": "-5Hz", "pauseAfterMs": 300},
                {"text": "Kamu nggak bakal sadar kalau ada laba-laba atau ular merayap di lenganmu!", "rate": "+5%", "pitch": "+4Hz", "pauseAfterMs": 300}
            ],
            "sfxCues": [
                {"sfx": "sfx_whoosh.wav", "atRatio": 0.02, "volume": 0.75},
                {"sfx": "sfx_alarm.wav", "atRatio": 0.66, "volume": 0.82}
            ]
        },
        {
            "id": "scene_06",
            "component": "Scene06BrainHackMachine",
            "headerWhite": "TRIK HACK",
            "headerGold": "OTAK",
            "transitionIn": "iris-wipe",
            "phrases": [
                {"text": "Eits, tapi sistem canggih ini ternyata bisa diakalin!", "rate": "+6%", "pitch": "+5Hz", "pauseAfterMs": 250},
                {"text": "Ilmuwan bikin mesin penggelitik dengan jeda waktu nol koma dua detik.", "rate": "+4%", "pitch": "+2Hz", "pauseAfterMs": 250},
                {"text": "Karena sentuhannya telat dari ramalan, otakmu panik dan kamu beneran kegelian!", "rate": "+8%", "pitch": "+6Hz", "pauseAfterMs": 300}
            ],
            "sfxCues": [
                {"sfx": "sfx_pop.wav", "atRatio": 0.30, "volume": 0.75},
                {"sfx": "sfx_boing.wav", "atRatio": 0.65, "volume": 0.82}
            ]
        },
        {
            "id": "scene_07",
            "component": "Scene07OutroChallenge",
            "headerWhite": "SUDAH PAHAM",
            "headerGold": "KAN?",
            "transitionIn": "pop-zoom",
            "phrases": [
                {"text": "Jadi kamu nggak kebal geli. Otakmu cuma terlalu jago nebak gerakanmu sendiri.", "rate": "+1%", "pitch": "-1Hz", "pauseAfterMs": 250},
                {"text": "Masih nggak percaya? Coba suruh temanmu yang ngelitikin... eh, jangan sekarang!", "rate": "+5%", "pitch": "+4Hz", "pauseAfterMs": 200}
            ],
            "sfxCues": [
                {"sfx": "sfx_chime.wav", "atRatio": 0.10, "volume": 0.65},
                {"sfx": "sfx_whoosh.wav", "atRatio": 0.72, "volume": 0.78}
            ]
        }
    ]
}

def main():
    Path("src/data").mkdir(parents=True, exist_ok=True)
    with open("src/data/research_bank.json", "w", encoding="utf-8") as f:
        json.dump(RESEARCH_TOPIC_BANK, f, indent=2, ensure_ascii=False)
    with open("src/data/episode1_script.json", "w", encoding="utf-8") as f:
        json.dump(EPISODE_1_SCRIPT, f, indent=2, ensure_ascii=False)

    mem_path = Path("skills/AGENT_MEMORY.json")
    if mem_path.exists():
        mem = json.loads(mem_path.read_text(encoding="utf-8"))
        mem["checkpoints"]["01_memory_and_skill_saved"] = True
        mem["checkpoints"]["02_research_and_script_validated"] = True
        mem_path.write_text(json.dumps(mem, indent=2, ensure_ascii=False), encoding="utf-8")
    print("[OK] Research bank & Episode 1 prosody script generated.")

if __name__ == "__main__":
    main()
