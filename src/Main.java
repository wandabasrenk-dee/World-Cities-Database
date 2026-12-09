import java.io.File;
import java.io.FileNotFoundException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Scanner;

public class Main {

    // 1. Membaca isi file worldcities.csv menggunakan Scanner biasa
    static List<City> bacaDataset(String namaFile) throws FileNotFoundException {
        List<City> daftarKota = new ArrayList<>();
        Scanner fileScanner = new Scanner(new File(namaFile), "UTF-8");

        // Lewati baris pertama (judul kolom: city, city_ascii, lat, lng, country)
        if (fileScanner.hasNextLine()) {
            fileScanner.nextLine();
        }

        while (fileScanner.hasNextLine()) {
            String baris = fileScanner.nextLine();
            if (baris.trim().isEmpty()) {
                continue;
            }

            // Pisahkan kolom berdasarkan tanda koma dan hapus tanda kutip (")
            String[] kolom = baris.split(",");
            if (kolom.length >= 5) {
                String nama = kolom[0].replace("\"", "").trim();
                String lat = kolom[2].replace("\"", "").trim();
                String lng = kolom[3].replace("\"", "").trim();
                String negara = kolom[4].replace("\"", "").trim();

                daftarKota.add(new City(nama, lat, lng, negara));
            }
        }
        fileScanner.close();
        return daftarKota;
    }

    // 2. Mengurutkan daftar kota A-Z (syarat wajib sebelum Binary Search)
    static List<City> urutkanKota(List<City> dataAsli) {
        List<City> dataUrut = new ArrayList<>(dataAsli);
        Collections.sort(dataUrut, new Comparator<City>() {
            @Override
            public int compare(City a, City b) {
                return a.nameLower.compareTo(b.nameLower);
            }
        });
        return dataUrut;
    }

    // 3. Menjalankan algoritma sekaligus menghitung waktu eksekusi
    static void jalankanPencarian(SearchStrategy algoritma, List<City> data, String target) {
        long waktuMulai = System.nanoTime();
        SearchStrategy.SearchResult hasil = algoritma.search(data, target);
        long waktuSelesai = System.nanoTime();

        double durasiMs = (waktuSelesai - waktuMulai) / 1000000.0;

        System.out.println("--------------------------------------------------");
        System.out.println("Algoritma          : " + algoritma.getName());
        if (hasil.index != -1) {
            System.out.println("Status             : DITEMUKAN (Indeks ke-" + hasil.index + ")");
            System.out.println("Lokasi             : " + hasil.city.name + ", " + hasil.city.country
                    + " (Lat: " + hasil.city.lat + ", Lng: " + hasil.city.lng + ")");
        } else {
            System.out.println("Status             : TIDAK DITEMUKAN");
        }
        System.out.println("Jumlah Perbandingan: " + hasil.comparisons + " langkah");
        System.out.println("Waktu Eksekusi     : " + durasiMs + " ms");
    }

    // 4. Uji coba awal skala kecil (Target Progres 45%)
    static void ujiCobaAwal(List<City> dataAsli) {
        int[] ukuranUji = {100, 1000, 5000};
        if (dataAsli.size() < 100) {
            ukuranUji = new int[]{2, 4, dataAsli.size()};
        }

        SearchStrategy linear = new LinearSearch();
        SearchStrategy binary = new BinarySearch();

        System.out.println("\n=== UJI COBA AWAL PERBANDINGAN LANGKAH (PROGRES 45%) ===");
        for (int n : ukuranUji) {
            if (n > dataAsli.size()) break;

            List<City> potonganData = new ArrayList<>(dataAsli.subList(0, n));
            List<City> potonganUrut = urutkanKota(potonganData);

            // Ambil kota paling terakhir sebagai contoh target pencarian
            String targetUji = potonganData.get(n - 1).name;

            long langkahLinear = linear.search(potonganData, targetUji).comparisons;
            long langkahBinary = binary.search(potonganUrut, targetUji).comparisons;

            System.out.println("Jumlah Data (N) = " + n
                    + " | Linear Search: " + langkahLinear + " langkah"
                    + " | Binary Search: " + langkahBinary + " langkah");
        }
        System.out.println("[Catatan] Uji skala 100.000 data & grafik akan dikerjakan di tahap berikutnya.");
    }

    public static void main(String[] args) {
        String lokasiCsv = new File("worldcities.csv").exists() ? "worldcities.csv" : "src/worldcities.csv";

        try {
            List<City> dataKota = bacaDataset(lokasiCsv);
            List<City> dataUrut = urutkanKota(dataKota);
            Scanner input = new Scanner(System.in);

            while (true) {
                System.out.println("\n=== APLIKASI PENCARIAN KOTA LOGISTIK ===");
                System.out.println("Total data dimuat: " + dataKota.size() + " kota");
                System.out.println("1. Cari Kota (Demo Linear vs Binary Search)");
                System.out.println("2. Uji Coba Awal Perbandingan Langkah");
                System.out.println("0. Keluar");
                System.out.print("Pilih menu: ");
                String menu = input.nextLine();

                if (menu.equals("1")) {
                    System.out.print("Masukkan nama kota: ");
                    String namaKota = input.nextLine();

                    System.out.println("Pilih metode: [1] Linear Search  [2] Binary Search  [3] Keduanya");
                    System.out.print("Pilihan: ");
                    String metode = input.nextLine();

                    if (metode.equals("1") || metode.equals("3")) {
                        jalankanPencarian(new LinearSearch(), dataKota, namaKota);
                    }
                    if (metode.equals("2") || metode.equals("3")) {
                        jalankanPencarian(new BinarySearch(), dataUrut, namaKota);
                    }

                } else if (menu.equals("2")) {
                    ujiCobaAwal(dataKota);

                } else if (menu.equals("0")) {
                    System.out.println("Program selesai.");
                    break;
                }
            }
            input.close();

        } catch (FileNotFoundException e) {
            System.out.println("File worldcities.csv tidak ditemukan di folder src/");
        }
    }
}