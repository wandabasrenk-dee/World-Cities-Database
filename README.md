# Fitur Urutkan Kota berdasarkan Jumlah Penduduk: Insertion Sort (Iteratif) vs Merge Sort (Rekursif)

> Soal No. 62 — World Cities Database (`worldcities.csv`) · Kolom dipakai: `population` (jumlah penduduk), `city`, `country`, `lat`, `lng`  

> **Poster Proyek (Canva):** [https://canva.link/nqag5gpv0q28wbf](https://canva.link/nqag5gpv0q28wbf)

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

Sebagai pengembang aplikasi logistik dan pengiriman barang, sistem perlu mengurutkan daftar kota berdasarkan jumlah penduduk (`population`) agar tim dapat memprioritaskan kota-kota besar untuk ekspansi layanan dan perencanaan distribusi.

Data uji bersumber dari **World Cities Database** (`worldcities.csv`) dengan atribut utama `population` sebagai kunci pengurutan jumlah penduduk, dilengkapi informasi pendukung seperti `city`, `country`, `lat`, dan `lng`. Pengguna dapat memilih mode algoritma yang ingin dijalankan, melihat waktu eksekusi (serta jumlah perbandingan bila relevan), dan membandingkan performa pengurutan pada berbagai ukuran data.

---

## 2. Deskripsi Algoritma & Relevansinya terhadap Studi Kasus

Kedua algoritma pengurutan diimplementasikan secara mandiri tanpa memanggil fungsi pengurutan bawaan bahasa pemrograman pada pengujian benchmark.

### A. Insertion Sort (Iteratif)

- **Mekanisme:** Menyusun elemen data kota secara bertahap satu per satu ke posisi yang tepat pada bagian array yang sudah terurut menggunakan perulangan iteratif dan pergeseran elemen.
- **Relevansi terhadap studi kasus:**
  1. **Efisien pada Data Hampir Terurut / Pembaruan Inkremental:** Sangat cepat ketika data baru ditambahkan ke daftar yang sudah terurut (*best case* mendekati linear $\Theta(n)$).
  2. **Memori Tambahan Minimal:** Bekerja *in-place* dengan kompleksitas ruang tambahan konstan $O(1)$.

### B. Merge Sort (Rekursif)

- **Mekanisme:** Memecah array data kota secara rekursif menjadi dua bagian hingga mencapai kasus dasar (*base case*), lalu menggabungkan kembali bagian-bagian tersebut secara terurut berdasarkan `population`.
- **Relevansi terhadap studi kasus:**
  1. **Performa Konsisten pada Skala Besar:** Menjamin kompleksitas waktu $\Theta(n \log n)$ pada *best case*, *average case*, maupun *worst case* (data terurut terbalik), sehingga tetap stabil saat mengurutkan ulang data besar dari nol.
  2. **Struktur *Divide & Conquer*:** Mudah dianalisis secara matematis dan diandalkan untuk dataset berukuran besar.

---

## 3. Skenario Pengujian & Fitur Utama Aplikasi

- **Pilihan Mode Algoritma:** Pengguna dapat memilih **Insertion Sort (Iteratif)** atau **Merge Sort (Rekursif)** untuk mengurutkan daftar kota berdasarkan `population`.
- **Metrik Eksekusi:** Menampilkan waktu eksekusi (dan jumlah perbandingan jika relevan) setiap kali pengurutan dijalankan.
- **Skenario Uji Benchmark:** Menguji minimal 6 ukuran data ($n = 100$ s.d. $100.000$ atau sesuai konfigurasi uji proyek pada `worldcities.csv`) dengan skenario:
  - **Best Case:** Data yang hampir terurut (misalnya data baru ditambahkan ke data yang sudah terurut).
  - **Average Case:** Data kota dalam urutan acak.
  - **Worst Case:** Data yang terurut terbalik.
- **Visualisasi & Poster:** Menyajikan grafik waktu eksekusi vs ukuran data serta dokumentasi poster di [https://canva.link/nqag5gpv0q28wbf](https://canva.link/nqag5gpv0q28wbf).

---

## 4. Mini ADR (Architecture Decision Record)

- **Status:** Diadopsi untuk Fitur Pengurutan Kota Berdasarkan Populasi
- **Konteks:** Aplikasi logistik membutuhkan pengurutan data kota berdasarkan `population` dengan waktu respons yang jelas pada berbagai kondisi data (hampir terurut/pembaruan inkremental, acak, dan terurut terbalik).
- **Keputusan:**
  - **Insertion Sort (Iteratif)** lebih menguntungkan ketika data sudah hampir terurut atau terjadi pembaruan inkremental (penambahan data baru pada daftar terurut) serta saat kebutuhan memori tambahan harus sangat hemat.
  - **Merge Sort (Rekursif)** lebih menguntungkan untuk pengurutan ulang data besar dari nol dan skenario terburuk (*worst case*) karena menjamin kompleksitas waktu $\Theta(n \log n)$.

---

## 5. Struktur Repositori

```text
World-Cities-Database/
├── results/
│   └── hasil_benchmark.csv             # Hasil ekspor benchmark waktu & langkah
├── screenshots/
│   └── grafik_perbandingan.png         # Grafik waktu eksekusi vs ukuran data
├── src/
│   ├── algorithms/
│   │   ├── insertionSortIterative.js   # Implementasi mandiri Insertion Sort
│   │   └── mergeSortRecursive.js       # Implementasi mandiri Merge Sort
│   ├── data/
│   │   └── datasetLoader.js            # Loader CSV & pembangkit skenario uji
│   ├── benchmark.js                    # Pengukur waktu eksekusi & grafik
│   ├── app.js                          # Logika antarmuka & pengurutan kota
│   └── style.css                       # Styling antarmuka aplikasi
├── index.html                          # Halaman utama aplikasi
├── worldcities.csv                     # Dataset World Cities Database
└── README.md                           # Dokumentasi utama proyek
