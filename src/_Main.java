// import java.io.*;
// import java.nio.charset.StandardCharsets;
// import java.util.*;

// public class Main {

//     // Memecah satu baris CSV dengan aman meskipun ada tanda kutip
//     static List<String> parseCsvLine(String line) {
//         List<String> cols = new ArrayList<>();
//         StringBuilder sb = new StringBuilder();
//         boolean inQuotes = false;

//         for (int i = 0; i < line.length(); i++) {
//             char c = line.charAt(i);
//             if (c == '"') {
//                 inQuotes = !inQuotes;
//             } else if (c == ',' && !inQuotes) {
//                 cols.add(sb.toString().trim());
//                 sb.setLength(0);
//             } else {
//                 sb.append(c);
//             }
//         }
//         cols.add(sb.toString().trim());
//         return cols;
//     }

//     // Membaca file worldcities.csv ke dalam List<City>
//     static List<City> loadWorldCities(String filepath) throws IOException {
//         List<City> list = new ArrayList<>();
//         try (BufferedReader br = new BufferedReader(
//                 new InputStreamReader(new FileInputStream(filepath), StandardCharsets.UTF_8))) {
//             String headerLine = br.readLine();
//             if (headerLine == null) return list;

//             headerLine = headerLine.replace("\uFEFF", "");
//             List<String> headers = parseCsvLine(headerLine);

//             int idxCity = Math.max(0, headers.indexOf("city"));
//             int idxLat = headers.indexOf("lat");
//             int idxLng = headers.indexOf("lng");
//             int idxCountry = headers.indexOf("country");

//             String line;
//             while ((line = br.readLine()) != null) {
//                 if (line.trim().isEmpty()) continue;
//                 List<String> cols = parseCsvLine(line);
//                 if (cols.size() <= idxCity || cols.get(idxCity).isEmpty()) continue;

//                 String lat = (idxLat >= 0 && idxLat < cols.size()) ? cols.get(idxLat) : "-";
//                 String lng = (idxLng >= 0 && idxLng < cols.size()) ? cols.get(idxLng) : "-";
//                 String country = (idxCountry >= 0 && idxCountry < cols.size()) ? cols.get(idxCountry) : "-";

//                 list.add(new City(cols.get(idxCity), lat, lng, country));
//             }
//         }
//         return list;
//     }

//     static SearchStrategy.SearchResult runWithTimer(SearchStrategy strategy, List<City> data, String target) {
//         long t0 = System.nanoTime();
//         SearchStrategy.SearchResult res = strategy.search(data, target);
//         long t1 = System.nanoTime();
//         res.elapsedMs = (t1 - t0) / 1_000_000.0;
//         return res;
//     }

//     static void demoPencarian(List<City> rawData, List<City> sortedData, Scanner scanner) {
//         System.out.print("\nMasukkan nama kota (contoh: Tokyo, Jakarta, Purwokerto): ");
//         String target = scanner.nextLine().trim();
//         if (target.isEmpty()) return;

//         System.out.println("Pilih algoritma: [1] Linear Search  [2] Binary Search  [3] Bandingkan Keduanya");
//         System.out.print("Pilihan: ");
//         String mode = scanner.nextLine().trim();

//         SearchStrategy linear = new LinearSearch();
//         SearchStrategy binary = new BinarySearch();

//         if (mode.equals("1") || mode.equals("3")) {
//             SearchStrategy.SearchResult res = runWithTimer(linear, rawData, target);
//             printResult(linear.getName(), res);
//         }
//         if (mode.equals("2") || mode.equals("3")) {
//             SearchStrategy.SearchResult res = runWithTimer(binary, sortedData, target);
//             printResult(binary.getName(), res);
//         }
//     }

//     static void printResult(String algoName, SearchStrategy.SearchResult res) {
//         System.out.println("------------------------------------------------------------");
//         System.out.println("Algoritma          : " + algoName);
//         if (res.index != -1) {
//             System.out.println("Status             : DITEMUKAN (Indeks ke-" + res.index + ")");
//             System.out.printf("Lokasi             : %s, %s (Lat: %s, Lng: %s)%n",
//                     res.city.name, res.city.country, res.city.lat, res.city.lng);
//         } else {
//             System.out.println("Status             : TIDAK DITEMUKAN");
//         }
//         System.out.printf("Jumlah Perbandingan: %,d langkah%n", res.comparisons);
//         System.out.printf("Waktu Eksekusi     : %.6f ms%n", res.elapsedMs);
//     }

//     // Uji coba awal skala kecil untuk verifikasi progres 45%
//     static void preliminaryTest(List<City> baseData) {
//         int[] sampleSizes = (baseData.size() >= 100) ? new int[]{100, 1000, 5000} : new int[]{2, 4, baseData.size()};
//         SearchStrategy linear = new LinearSearch();
//         SearchStrategy binary = new BinarySearch();

//         System.out.println("\n=== UJI COBA AWAL (PRELIMINARY TEST - PROGRES 45%) ===");
//         if (baseData.size() < 100) {
//             System.out.println("[CATATAN] Masih memakai dataset dummy (" + baseData.size() + " kota).");
//         }
//         System.out.printf("%-8s | %-18s | %-18s%n", "N Data", "Linear (Langkah)", "Binary (Langkah)");
//         System.out.println("----------------------------------------------------");

//         for (int n : sampleSizes) {
//             if (n > baseData.size()) break;
//             List<City> subUnsorted = new ArrayList<>(baseData.subList(0, n));
//             List<City> subSorted = new ArrayList<>(subUnsorted);
//             subSorted.sort(Comparator.comparing(c -> c.nameLower));

//             // Menguji pencarian elemen terakhir pada subUnsorted sebagai contoh uji
//             String sampleTarget = subUnsorted.get(n - 1).name;
//             long cmpLin = linear.search(subUnsorted, sampleTarget).comparisons;
//             long cmpBin = binary.search(subSorted, sampleTarget).comparisons;

//             System.out.printf("%-8d | %-18d | %-18d%n", n, cmpLin, cmpBin);
//         }
//         System.out.println("\n[INFO] Benchmark penuh N=100 s.d. 100.000 & export grafik masih dalam tahap pengembangan.");
//     }

//     public static void main(String[] args) {
//         String csvPath = new File("worldcities.csv").exists() ? "worldcities.csv" : "src/worldcities.csv";
//         File file = new File(csvPath);

//         if (!file.exists()) {
//             System.out.println("File 'worldcities.csv' belum diletakkan di folder 'src/'.");
//             return;
//         }

//         try (Scanner scanner = new Scanner(System.in)) {
//             List<City> rawData = loadWorldCities(csvPath);
//             List<City> sortedData = new ArrayList<>(rawData);
//             sortedData.sort(Comparator.comparing(c -> c.nameLower));

//             while (true) {
//                 System.out.println("\n=== APLIKASI PENCARIAN KOTA LOGISTIK (WIP - SOAL 61) ===");
//                 System.out.printf("Dataset dimuat: %,d kota%n", rawData.size());
//                 System.out.println("1. Demo Pencarian Kota (Linear vs Binary Search)");
//                 System.out.println("2. Uji Coba Awal Perbandingan Langkah (Skala Kecil)");
//                 System.out.println("0. Keluar");
//                 System.out.print("Pilih menu: ");
//                 String choice = scanner.nextLine().trim();

//                 if (choice.equals("1")) {
//                     demoPencarian(rawData, sortedData, scanner);
//                 } else if (choice.equals("2")) {
//                     preliminaryTest(rawData);
//                 } else if (choice.equals("0")) {
//                     break;
//                 }
//             }
//         } catch (IOException e) {
//             System.out.println("Error membaca CSV: " + e.getMessage());
//         }
//     }
// }