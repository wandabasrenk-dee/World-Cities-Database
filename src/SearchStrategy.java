import java.util.List;
public interface SearchStrategy {
    String getName();
    SearchResult search(List<City> data, String targetCity);

    class SearchResult{
        public int index;
        public long comparisons;
        public double elapsedMs;
        public City city;

        public SearchResult(int index, long comparisons, City city) {
            this.index = index;
            this.comparisons = comparisons;
            this.city = city;
        }
    }
}
