# Chibi Reel (Modular Python) — Kicak Kauman Yogyakarta

Pipeline modular berbasis Python untuk membuat video animasi vertikal TikTok (`1080x1920`, `30 fps`, H.264 + AAC, ≤ 60 detik) dengan format karakter **Chibi** dari `SKILL (4).md`.

## Struktur Proyek

```text
├── main.py                     # CLI utama (setup, vo, timeline, stills, scan, render, mix, encode, all)
├── pyproject.toml              # Konfigurasi proyek & dependensi Python
├── requirements.txt            # Daftar paket Python
├── src/
│   ├── config.py               # Path, konstanta 1080x1920/30fps, wrapper ffmpeg/ffprobe
│   ├── markup.py               # Parser markup naskah (/, *kata*, {tampil|ucap})
│   ├── sfx.py                  # Synthesizer 32 efek suara WAV 48kHz
│   ├── bed.py                  # Synthesizer music bed lo-fi 96 BPM
│   ├── setup_assets.py         # Cek ffmpeg/Chrome, unduh font, generate SFX & music bed
│   ├── tts.py                  # Voiceover (edge-tts gratis + opsi ElevenLabs) + word timestamps
│   ├── timeline.py             # Menyusun timeline.json, timeline.js, dan vo.wav
│   ├── renderer.py             # Headless Chrome/Edge CDP renderer (stills, safe-zone scan, full frames)
│   ├── mixer.py                # Audio mixing: voice + ducked music bed + SFX (-14 LUFS)
│   └── encoder.py              # Encode MP4 TikTok + cover.jpg + validasi
├── web/
│   ├── edit.html               # Stage HTML
│   ├── edit.css                # Token visual, font, glass cards, caption pill
│   └── engine.js               # Mesin animasi Chibi, kamera, partikel, dan safe-zone
└── videos/
    └── kicak_kauman/
        ├── REFERENSI_FAKTA.md  # Catatan fakta terverifikasi tentang Kicak Kauman
        ├── script.json         # Naskah ~1 menit (Bahasa Indonesia, tanpa klaim spekulatif)
        └── scenes.js           # Koreografi Chibi, chapter, dan kartu UI
```

## Prasyarat

1. **Python 3.10+** (atau `uv`, karena `uv.exe` sudah terdeteksi di sistem).
2. **ffmpeg & ffprobe** tersedia di `PATH`.
3. **Google Chrome** atau **Microsoft Edge** terpasang.

## Cara Menjalankan (Menggunakan `uv` — Direkomendasikan)

1. Masuk ke folder proyek dan jalankan seluruh pipeline sekaligus:
   ```powershell
   uv run --with edge-tts --with websockets --with python-dotenv python main.py all --dir videos/kicak_kauman
   ```
   *(Atau buat virtual environment sekali saja:)*
   ```powershell
   uv venv
   .venv\Scripts\activate
   uv pip install -r requirements.txt
   python main.py all --dir videos/kicak_kauman
   ```

## Menjalankan Bertahap (Opsional untuk Preview & Cek)

1. **Setup aset (font, 32 SFX, music bed):**
   ```powershell
   python main.py setup
   ```
2. **Preview cepat tanpa suara (fake timing) + cek safe-zone:**
   ```powershell
   python main.py timeline --dir videos/kicak_kauman --fake
   python main.py stills --dir videos/kicak_kauman --at sections --safe
   ```
   Hasilnya ada di `videos/kicak_kauman/stills/sheet-safe.jpg`.
3. **Generate suara Bahasa Indonesia gratis (`edge-tts`) & bangun timeline asli:**
   ```powershell
   python main.py vo --dir videos/kicak_kauman --engine edge
   python main.py timeline --dir videos/kicak_kauman
   ```
4. **Cek safe-zone di seluruh frame:**
   ```powershell
   python main.py scan --dir videos/kicak_kauman --step 0.2
   ```
5. **Render semua frame, mix audio, dan encode MP4:**
   ```powershell
   python main.py render --dir videos/kicak_kauman
   python main.py mix --dir videos/kicak_kauman
   python main.py encode --dir videos/kicak_kauman
   ```

Output akhir siap upload TikTok:
- `videos/kicak_kauman/video.mp4`
- `videos/kicak_kauman/cover.jpg`
