#!/usr/bin/env python3
"""
VOICE DIRECTION — Nalar Visual Ep.1 (professional voice-acting beat sheet)

Master script: src/data/episode1_script.json (BAGIAN 2 of the V5.0 spec).
Each phrase is split into emotional clauses with:
  text            : the spoken fragment (verbatim from the master script)
  speed           : tempo (in-graph, clean)   0.85 = slow/dramatic, 1.10 = excited
  pitch_st        : semitones                 negative = low/serious, positive = high/energetic
  gain_db         : loudness                  negative = aside, positive = punchline
  pause_after_ms  : deliberate silence        120 = micro, 250 = breath, 400+ = dramatic

Rules applied (voice brief: natural, emotional, with jeda / rasa / penekanan /
tinggi-rendah nada):
  * Every phrase has at least one micro-pause or breath between clauses.
  * Questions and exclamations rise in pitch; explanations drop low.
  * Punchlines get louder (+1.5..+3 dB) and faster (1.06..1.12).
  * Dramatic reveals slow down (0.85..0.92) with a 400-450 ms silence.
"""

VOICE_DIRECTION = {
    # ---------------------------------------------------------------- SCENE 01
    "scene_01": [
        [  # "TES SEKARANG!"
            {"text": "TES SEKARANG!", "speed": 1.12, "pitch_st": 3.0, "gain_db": 2.5, "pause_after_ms": 0},
        ],
        [  # "Coba deh ngelitikin diri sendiri pake jari telunjukmu..."
            {"text": "Coba deh ngelitikin diri sendiri", "speed": 1.02, "pitch_st": 1.0, "gain_db": 1.0, "pause_after_ms": 240},
            {"text": "pake jari telunjukmu...", "speed": 0.88, "pitch_st": -0.8, "gain_db": 0.0, "pause_after_ms": 0},
        ],
        [  # "Tapi kenapa nggak bisa geli ya...?"
            {"text": "Tapi kenapa", "speed": 1.06, "pitch_st": 2.0, "gain_db": 1.0, "pause_after_ms": 160},
            {"text": "nggak bisa geli ya...?", "speed": 0.94, "pitch_st": 1.5, "gain_db": 0.5, "pause_after_ms": 0},
        ],
    ],
    # ---------------------------------------------------------------- SCENE 02
    "scene_02": [
        [  # "Nah, otak kamu itu nggak cuma nerima info doang..."
            {"text": "Nah,", "speed": 1.0, "pitch_st": 1.2, "gain_db": 0.8, "pause_after_ms": 220},
            {"text": "otak kamu itu", "speed": 1.0, "pitch_st": 0.0, "gain_db": 0.0, "pause_after_ms": 130},
            {"text": "nggak cuma nerima info doang...", "speed": 0.9, "pitch_st": -1.2, "gain_db": -0.3, "pause_after_ms": 0},
        ],
        [  # "Dia juga bikin ramalan soal gerak tubuhmu sendiri..."
            {"text": "Dia juga bikin ramalan", "speed": 1.05, "pitch_st": 1.5, "gain_db": 1.2, "pause_after_ms": 200},
            {"text": "soal gerak tubuhmu sendiri...", "speed": 0.88, "pitch_st": -1.0, "gain_db": 0.0, "pause_after_ms": 0},
        ],
    ],
    # ---------------------------------------------------------------- SCENE 03
    "scene_03": [
        [  # "Jadi otak kecil alias otak belakangmu..."
            {"text": "Jadi otak kecil", "speed": 1.05, "pitch_st": 1.5, "gain_db": 1.0, "pause_after_ms": 200},
            {"text": "alias otak belakangmu...", "speed": 0.9, "pitch_st": -0.8, "gain_db": 0.0, "pause_after_ms": 0},
        ],
        [  # "dia ngirim surat tembusan ke otak besar..."
            {"text": "dia ngirim surat tembusan", "speed": 1.02, "pitch_st": 1.2, "gain_db": 1.0, "pause_after_ms": 320},
            {"text": "ke otak besar...", "speed": 0.85, "pitch_st": -1.8, "gain_db": -0.5, "pause_after_ms": 0},
        ],
        [  # "Kayak bilang, 'Bro, tanganmu lagi gerak nih...'"
            {"text": "Kayak bilang,", "speed": 1.05, "pitch_st": 1.5, "gain_db": 1.0, "pause_after_ms": 150},
            {"text": "'Bro, tanganmu lagi gerak nih...'", "speed": 1.08, "pitch_st": 2.8, "gain_db": 2.0, "pause_after_ms": 0},
        ],
    ],
    # ---------------------------------------------------------------- SCENE 04
    "scene_04": [
        [  # "Kalau semua gerakan udah bisa ditebak duluan sama sistem prediksi tubuh..."
            {"text": "Kalau semua gerakan", "speed": 1.0, "pitch_st": 0.5, "gain_db": 0.5, "pause_after_ms": 180},
            {"text": "udah bisa ditebak duluan", "speed": 0.95, "pitch_st": -0.5, "gain_db": 0.0, "pause_after_ms": 150},
            {"text": "sama sistem prediksi tubuh...", "speed": 0.85, "pitch_st": -1.8, "gain_db": -0.5, "pause_after_ms": 0},
        ],
        [  # "sinyal kejutnya bakal diredam otak lewat gerbang peredam itu..."
            {"text": "sinyal kejutnya bakal diredam", "speed": 0.92, "pitch_st": -1.2, "gain_db": 0.5, "pause_after_ms": 300},
            {"text": "otak lewat gerbang peredam itu...", "speed": 0.85, "pitch_st": -2.0, "gain_db": -0.5, "pause_after_ms": 0},
        ],
    ],
    # ---------------------------------------------------------------- SCENE 05
    "scene_05": [
        [  # "Kalau kamu dicolek orang lain, sistem alarm bahaya luar aktif."
            {"text": "Kalau kamu dicolek orang lain,", "speed": 1.02, "pitch_st": 1.0, "gain_db": 0.8, "pause_after_ms": 240},
            {"text": "sistem alarm bahaya luar aktif.", "speed": 1.06, "pitch_st": 2.0, "gain_db": 1.5, "pause_after_ms": 0},
        ],
        [  # "Refleks tubuhmu langsung 'Bahaya, ada serangan luar, ancaman nih!'"
            {"text": "Refleks tubuhmu", "speed": 1.05, "pitch_st": 1.2, "gain_db": 1.0, "pause_after_ms": 140},
            {"text": "langsung", "speed": 1.1, "pitch_st": 2.0, "gain_db": 1.5, "pause_after_ms": 220},
            {"text": "'Bahaya, ada serangan luar, ancaman nih!'", "speed": 1.12, "pitch_st": 3.0, "gain_db": 2.5, "pause_after_ms": 0},
        ],
    ],
    # ---------------------------------------------------------------- SCENE 06
    "scene_06": [
        [  # "Tapi kalau kamu ngelitikin diri sendiri, gerakan tanganmu bakal terdeteksi duluan sama sistem prediksi tubuh."
            {"text": "Tapi kalau kamu ngelitikin diri sendiri,", "speed": 1.0, "pitch_st": 0.8, "gain_db": 0.5, "pause_after_ms": 200},
            {"text": "gerakan tanganmu bakal terdeteksi duluan", "speed": 1.05, "pitch_st": 1.8, "gain_db": 1.5, "pause_after_ms": 160},
            {"text": "sama sistem prediksi tubuh.", "speed": 0.9, "pitch_st": -1.5, "gain_db": -0.3, "pause_after_ms": 0},
        ],
        [  # "Seolah-olah otak kamu nge-hack dirimu sendiri..."
            {"text": "Seolah-olah", "speed": 1.08, "pitch_st": 2.2, "gain_db": 1.5, "pause_after_ms": 180},
            {"text": "otak kamu nge-hack dirimu sendiri...", "speed": 1.1, "pitch_st": 2.5, "gain_db": 2.0, "pause_after_ms": 0},
        ],
    ],
    # ---------------------------------------------------------------- SCENE 07
    "scene_07": [
        [  # "Jadi sekarang kamu tahu kan kenapa kamu nggak bisa geli kalau ngelitikin dirimu sendiri?"
            {"text": "Jadi sekarang kamu tahu kan", "speed": 1.02, "pitch_st": 1.5, "gain_db": 1.0, "pause_after_ms": 180},
            {"text": "kenapa kamu nggak bisa geli", "speed": 1.05, "pitch_st": 2.0, "gain_db": 1.2, "pause_after_ms": 140},
            {"text": "kalau ngelitikin dirimu sendiri?", "speed": 0.95, "pitch_st": 1.2, "gain_db": 0.5, "pause_after_ms": 0},
        ],
        [  # "Nah, kalau mau coba yang lebih ekstrem, gimana?"
            {"text": "Nah, kalau mau coba", "speed": 1.05, "pitch_st": 1.5, "gain_db": 1.2, "pause_after_ms": 160},
            {"text": "yang lebih ekstrem, gimana?", "speed": 1.08, "pitch_st": 2.8, "gain_db": 2.0, "pause_after_ms": 0},
        ],
    ],
}
