# Pengurutan Data Logistik Kota Dunia: Merge Sort (Iteratif) vs Merge Sort (Rekursif)

> Studi kasus no. 61 — World Cities Dataset · Kolom dipakai: `city` (kunci urut), `country`, `population`

> **Laporan Tugas Besar (Canva):** [https://canva.link/nqag5gpv0q28wbf](https://canva.link/nqag5gpv0q28wbf)

## Anggota Kelompok 11

| NIM | Nama Lengkap |
| :---: | :--- |
| `109092500005` | Livia Noorafni Fadilah |
| `109092500021` | Jasmine Salsabila Hanan |
| `109092500029` | Farah Azizah |
| `109092500034` | Tario Raffi Pangestu |

Kelas: `S1SE-09-01` · Dosen pengampu: `Maryona Septiara, S.Pd., M.Kom.`

---

## 1. Deskripsi Studi Kasus

- **Topik:** Studi Kasus No. 61 — Pengurutan Data Logistik Kota Dunia (*World Cities Logistics Sorting*).
- **Konteks Masalah:** Sistem pemetaan rute distribusi logistik membutuhkan daftar puluhan ribu kota yang terurut secara sistematis (baik menaik/ASC maupun menurun/DESC) agar pencarian titik tujuan berlangsung cepat dan pengelolaan wilayah lebih terstruktur.
- **Dataset:** Menggunakan `worldcities.csv` yang memuat **50.250 baris data kota global** dengan atribut:
  - **`city`:** Nama kota sebagai kunci pengurutan utama (*sorting key*).
  - **`country`:** Negara asal kota sebagai atribut informasi wilayah dan penyaringan data.
  - **`population`:** Jumlah populasi kota sebagai opsi pengurutan dan skala visualisasi animasi.

---

## 2. Deskripsi Algoritma & Relevansinya terhadap Studi Kasus

Seluruh algoritma diimplementasikan secara manual di dalam folder `src/algorithms/` tanpa memanggil fungsi pengurutan bawaan (`Array.prototype.sort()`) pada pengujian benchmark.

### A. Merge Sort (Iteratif — `src/algorithms/mergeSortIterative.js`)

- **Mekanisme:** Bekerja secara iteratif (*Bottom-Up*) menggunakan perulangan `for` bertingkat tanpa pemanggilan fungsi rekursif. Array dibagi menjadi sub-bagian berukuran `width = 1, 2, 4, 8, ...` yang digabungkan secara bertahap dari bawah ke atas hingga seluruh array terurut (ASC maupun DESC).
- **Relevansi terhadap studi kasus:**
  1. **Bebas *Overhead Call Stack*:** Penggunaan memori tumpukan fungsi tetap konstan $O(1)$ meskipun ukuran input mencapai puluhan ribu kota.
  2. **Kompleksitas Waktu Stabil:** Menjamin kompleksitas waktu $\Theta(n \log n)$ pada kondisi *Best Case*, *Average Case*, maupun *Worst Case*.

### B. Merge Sort (Rekursif — `src/algorithms/mergeSortRecursive.js`)

- **Mekanisme:** Bekerja secara rekursif (*Top-Down Divide & Conquer*) dengan memecah array menjadi dua bagian sama besar (`left` dan `right`) hingga tersisa 1 elemen (*base case* `arr.length <= 1`), lalu menggabungkannya kembali secara terurut melalui fungsi `mergeRec`.
- **Relevansi terhadap studi kasus:**
  1. **Struktur *Divide & Conquer* yang Modular:** Alur pembagian masalah memudahkan analisis relasi rekurens $T(n) = 2T(n/2) + \Theta(n)$.
  2. **Aman untuk Dataset Besar:** Kedalaman pohon rekursi hanya $\lceil \log_2(50.250) \rceil = 16$ tingkat, sehingga bebas dari risiko *stack overflow* pada data kota berskala besar.

---

## 3. Fitur Utama Aplikasi

- **Kurva Kompleksitas Interaktif:** Membandingkan waktu eksekusi (`ms`) dan jumlah perbandingan (*comparisons*) antara pendekatan iteratif dan rekursif pada skenario *Best*, *Average*, dan *Worst Case*.
- **Animasi Duel Algoritma (*Live Visualizer*):** Menampilkan animasi langkah demi langkah secara berdampingan untuk memperlihatkan perbedaan pola kerja *Bottom-Up* (iteratif) dan *Top-Down* (rekursif) berdasarkan atribut seperti `population` atau `city`.
- **Cari & Urutkan Dataset:** Menyaring data berdasarkan nama kota maupun negara (`city` & `country`) sekaligus mengurutkannya secara menaik (ASC) atau menurun (DESC) memakai Merge Sort Iteratif dan Rekursif.
- **Ekspor Poster (CSV & PNG):** Mengunduh hasil benchmark ke dalam `results/hasil_benchmark.csv` serta menyimpan grafik ke `screenshots/grafik_perbandingan.png`.

---

## 4. Struktur Repositori

```text
World-Cities-Database/
├── results/
│   └── hasil_benchmark.csv             # Hasil ekspor benchmark waktu & langkah
├── screenshots/
│   └── grafik_perbandingan.png         # Tangkapan layar grafik untuk poster
├── src/
│   ├── algorithms/
│   │   ├── mergeSortIterative.js       # Implementasi murni algoritma iteratif
│   │   └── mergeSortRecursive.js       # Implementasi murni algoritma rekursif
│   ├── data/
│   │   └── datasetLoader.js            # Parser CSV, filter pencarian, & pembangkit kasus uji
│   ├── visualizer.js                   # Mesin animasi duel iteratif vs rekursif
│   ├── benchmark.js                    # Pengukur waktu eksekusi (K-Loop) & grafik
│   ├── app.js                          # Pengendali UI, KPI animasi, & demo tabel
│   └── style.css                       # Tema tampilan dashboard (Light & Dark Mode)
├── index.html                          # Halaman utama aplikasi web
├── worldcities.csv                     # Dataset 50.250 kota dunia
└── README.md                           # Dokumentasi tugas besar
