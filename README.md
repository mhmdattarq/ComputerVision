# ComputerVision

Aplikasi web **Gesture Camera Effects** real-time berbasis **MediaPipe Hands** yang mendeteksi gestur **dua tangan** sekaligus untuk memunculkan efek visual langsung di kamera (berjalan 100% di sisi browser, ringan dan stabil untuk laptop maupun HP).

## ✨ Fitur Utama

- **Deteksi 2 Tangan Real-Time (`MediaPipe Hands`)**:
  - 🫶 **Love (Heart)** — Kedua tangan membentuk hati untuk memunculkan efek hujan hati dan *bokeh* berkilau.
  - 🤘 **Sign of the Horns (Rock)** — Kedua tangan membentuk simbol *rock* untuk menyalakan bola disko, sorotan lampu warna-warni, *confetti*, dan *sparkles*.
  - 👎 **Jempol ke Bawah (Thumbs Down)** — Kedua jempol mengarah ke bawah untuk memunculkan awan mendung, hujan deras, percikan air, dan sambaran petir.
- **Transisi Halus (*Fade-In & Fade-Out*)**: Efek muncul dan memudar secara bertahap saat gestur dibentuk atau dilepas.
- **Pengaturan Mirror Kamera**: Tombol `Mirror: ON / OFF` (tersimpan di `localStorage`) untuk membalik video & landmark tanpa membalik efek visual.
- **Webcam & Upload Gambar**: Bisa digunakan langsung lewat kamera webcam/HP maupun dengan mengunggah file gambar.
- **Performa Monitor**: Menampilkan FPS real-time, latency (ms), dan jumlah tangan terdeteksi.
- **Responsif**: Menyesuaikan performa (`modelComplexity`) dan tata letak UI untuk layar desktop/laptop maupun mobile.

## 🛠️ Struktur Proyek

```text
ComputerVision/
├── index.html                 # Halaman utama & pemuatan MediaPipe Hands CDN
├── styles.css                 # Desain putih & aksen kuning solid (responsif)
├── main.js                    # Controller utama (webcam, upload, mirror, render loop)
├── server.js                  # Server HTTP statis Node.js untuk lokal / Node hosting
├── package.json               # Konfigurasi ES Module & skrip npm
├── vercel.json                # Konfigurasi static deployment untuk Vercel
└── src/
    ├── mediapipeStudio.js     # Integrasi MediaPipe Hands (2 tangan) & render efek
    └── utils/
        ├── cameraUtils.js     # Manajemen webcam (getUserMedia) & upload gambar
        ├── drawUtils.js       # Render landmark tangan & PerformanceMonitor
        └── gestureEffects.js  # Pengenalan gestur 2 tangan & animasi efek kamera
```

## 🚀 Menjalankan di Lokal

Pastikan **Node.js** sudah terinstal, lalu jalankan:

```bash
git clone <url-repo-anda>
cd ComputerVision
npm run dev
```

Buka browser dan akses:

```text
http://localhost:5173
```

> **Catatan:** Aplikasi membutuhkan koneksi internet saat memuat library MediaPipe Hands dari CDN dan izin akses kamera pada browser.

## ☁️ Deploy ke Vercel

Proyek ini sudah dilengkapi [vercel.json](./vercel.json) dan dapat langsung dideploy ke **Vercel** sebagai static site:

1. Push repository ini ke GitHub.
2. Buka dashboard Vercel dan pilih **Add New Project** → import repository ini.
3. Gunakan pengaturan berikut:
   - **Framework Preset**: `Other`
   - **Build Command**: *(biarkan default / kosong)*
   - **Output Directory**: `.`
4. Klik **Deploy**.

> Browser modern mewajibkan **HTTPS** untuk mengaktifkan webcam (`getUserMedia`) di domain publik, dan Vercel sudah menyediakannya secara otomatis.

---

Made By **@mhmdattarq**
