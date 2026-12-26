# Prediksi Bola 7 Liga

Halaman web mandiri yang diperbarui robot (GitHub Actions) dua kali sehari, sekitar 10.17 dan 17.17 WIB.

| Kompetisi | Jadwal dan skor | Odds |
|---|---|---|
| Inggris, Italia, Jerman, Prancis | otomatis, football-data.co.uk | otomatis, football-data.co.uk |
| Liga Champions | otomatis bila rahasia `FOOTBALL_DATA_KEY` diisi (football-data.org) | manual |
| Liga Europa, Liga 1 Indonesia | manual | manual |

Cedera, nilai skuad, dan pelatih diperbarui manual di `data/<liga>.json`. Laporan cedera yang lebih tua dari 30 hari tidak dipakai lagi.

- `robot.js`: mengambil data, mencatat simulasi, dan membuat `dist/index.html`.
- `template.html`: tampilan dan model prediksi.
- `uji.js`: uji robot, jalankan dengan `node uji.js`.

Saat musim baru mulai (Agustus), daftar tim di `data/` dan nama tim di `robot.js` perlu disesuaikan. Sampai itu dilakukan, liga yang timnya berubah tetap memakai data lama.
