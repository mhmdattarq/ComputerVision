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

Made By **@mhmdattarq**
