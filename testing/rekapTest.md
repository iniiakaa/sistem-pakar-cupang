# Rekap Pengujian Sistem Pakar Ikan Cupang

## Informasi Pengujian

- Tanggal pengujian: 8 Desember 2026
- Lingkup: mesin inferensi, validasi rentang numerik, format angka, dan aturan dosis
- Metode: **Black-box testing**
- Teknik: **Equivalence Partitioning (EP)** dan **Boundary Value Analysis (BVA)**
- Lingkungan: Node.js pada Windows

## Ringkasan Eksekusi

| Rangkaian | Jumlah kasus | Lulus | Gagal | Status |
|---|---:|---:|---:|---|
| Black-box EP/BVA baru | 47 | 47 | 0 | Lulus |
| Uji regresi engine lama | 14 | 14 | 0 | Lulus |
| **Total** | **61** | **61** | **0** | **Lulus** |

## Metode Pengujian

### Equivalence Partitioning

Equivalence Partitioning membagi input menjadi kelompok yang diperkirakan menghasilkan perilaku sama, yaitu:

- Tidak ada gejala.
- Gejala dengan tingkat ringan.
- Gejala pemicu tunggal yang menghasilkan tingkat berat.
- Ada tanda penyakit.
- Tidak ada tanda penyakit.
- Format desimal menggunakan koma.
- Format angka tidak valid.

### Boundary Value Analysis

Boundary Value Analysis menguji nilai tepat pada batas, tepat di luar batas, serta nilai sekitarnya, meliputi:

- Suhu: rentang 10–40 °C dan batas pita suhu.
- pH: rentang 3–11 dan batas pita pH ideal.
- Volume wadah: rentang 0,1–200 liter.
- Hari sejak penggantian air: rentang 0–365 hari.
- Amonia: rentang 0–100 ppm.
- Nitrit: rentang 0–100 ppm.

## Daftar Kasus Black-box

| ID | Teknik | Partisi atau batas | Hasil |
|---|---|---|---|
| EP-01 | EP | Tidak ada gejala | Lulus |
| EP-02 | EP | Sebagian gejala ringan | Lulus |
| EP-03 | EP | Gejala pemicu tunggal berat | Lulus |
| EP-04 | EP | Tanda penyakit valid | Lulus |
| EP-05 | EP | Tanpa tanda penyakit | Lulus |
| BVA-SUHU-01 | BVA | 9,9 °C di bawah batas | Lulus |
| BVA-SUHU-02 | BVA | 10 °C batas minimum | Lulus |
| BVA-SUHU-03 | BVA | 22 °C batas dingin | Lulus |
| BVA-SUHU-04 | BVA | 25,99 °C ujung dingin | Lulus |
| BVA-SUHU-05 | BVA | 26 °C batas ideal | Lulus |
| BVA-SUHU-06 | BVA | 28 °C ujung ideal | Lulus |
| BVA-SUHU-07 | BVA | 28,01 °C di luar pita ideal | Lulus |
| BVA-SUHU-08 | BVA | 40 °C batas maksimum | Lulus |
| BVA-SUHU-09 | BVA | 40,1 °C di atas batas | Lulus |
| BVA-PH-01 | BVA | pH 2,9 di bawah batas | Lulus |
| BVA-PH-02 | BVA | pH 3 batas minimum | Lulus |
| BVA-PH-03 | BVA | pH 6,5 batas ideal | Lulus |
| BVA-PH-04 | BVA | pH 7,5 ujung ideal | Lulus |
| BVA-PH-05 | BVA | pH 7,51 di atas ideal | Lulus |
| BVA-PH-06 | BVA | pH 11 batas maksimum | Lulus |
| BVA-PH-07 | BVA | pH 11,1 di atas batas | Lulus |
| BVA-RANGE-* | BVA | Minimum, maksimum, di bawah minimum, dan di atas maksimum untuk enam input numerik | 24 lulus |
| EP-06 | EP | Format desimal koma | Lulus |
| EP-07 | EP | Format angka tidak valid | Lulus |

## Pengujian Regresi

Kasus regresi lama mencakup:

- Konsultasi gejala kualitas air.
- Kasus pemindahan dan suhu dingin.
- Gejala berat tunggal.
- Ketiadaan gejala.
- Tanda pemeriksaan lanjutan.
- Nilai suhu tidak valid.
- Kondisi suhu/pH ideal.
- Mode ketat dan mode prototipe.
- Larangan dosis dan bahan yang belum tervalidasi.

## Temuan

- Tidak ditemukan kegagalan pada 47 skenario black-box baru.
- Tidak ditemukan kegagalan pada 14 uji regresi yang ada.
- Seluruh batas numerik yang diuji dikenali dengan benar.
- Masukan format desimal dikonversi dari koma ke titik dengan benar.
- Masukan nonnumerik ditolak sebagai format angka yang tidak valid.

## Perintah Pengujian

```text
node testing/blackbox.test.js
node tests/engine.test.js
```

## Kesimpulan

Pengujian black-box dengan Equivalence Partitioning dan Boundary Value Analysis dinyatakan **lulus**. Dari total 61 kasus yang dijalankan, seluruhnya berhasil sesuai ekspektasi.
