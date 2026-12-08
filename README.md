# Sistem Pakar Identifikasi Tingkat Stres Ikan Cupang

Aplikasi HTML/CSS/JavaScript murni yang dapat dibuka langsung melalui `index.html` dengan protokol `file://`. Tidak memerlukan backend, framework, build step, CDN, atau koneksi jaringan.

## Menjalankan

1. Buka folder proyek.
2. Klik ganda `index.html`.
3. Gunakan Chrome, Edge, Firefox, atau Safari versi dua mayor terbaru.

## Struktur

- `js/data/seed.js`: data awal satu-satunya sumber pengetahuan.
- `js/engine.js`: mesin forward chaining murni, dapat diuji lewat Node.
- `js/store.js`: penyimpanan terpisah dengan prefix `spc.v1.` dan cadangan JSON.
- `js/ui/`: halaman pengguna dan panel pengelolaan.
- `css/`: tema, komponen, responsif, dan cetak.
- `tests/engine.test.js`: uji Node T-01 sampai T-14.

## Uji

Jalankan:

```text
node tests/engine.test.js
```

Uji skenario juga tersedia pada menu admin **Skenario uji**.

## Keterbatasan

Basis pengetahuan berasal dari 3 responden terpilih. Ini bukan diagnosis, bukan peluang atau akurasi, dan bukan pengganti dokter hewan ikan.

Gerbang PIN administrator/pakar adalah gerbang antarmuka UI, bukan keamanan sungguhan. Semua perubahan disimpan di browser dan dapat diubah melalui DevTools. Keamanan sungguhan memerlukan backend dan berada di luar cakupan versi ini.

## Data dan privasi

Aplikasi tidak mengumpulkan identitas pengguna atau melakukan pelacakan jaringan. Nama ikan bersifat opsional. Ekspor anonim dapat membuang nama ikan. Riwayat konsultasi menyimpan versi basis pengetahuan, mode, konfigurasi, fakta, hasil, dan jejak aturan.

## Dukungan pencarian

Kode ini tidak mengandung referensi kepastian berwujud probabilitas. Rekomendasi tidak memuat bahan atau dosis tervalidasi.
