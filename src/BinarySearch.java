import java.util.List;

public class BinarySearch implements SearchStrategy {
    @Override
    public String getName() {
        return "Binary Search (Rekursif)";
    }

    @Override
    public SearchResult search(List<City> data, String targetCity) {
        String target = targetCity.trim().toLowerCase();
        return binaryRecursive(data, target, 0, data.size() - 1, 0);
    }

    private SearchResult binaryRecursive(List<City> data, String target, int low, int high, long comparisons) {
        if (low > high) {
            return new SearchResult(-1, comparisons, null);
        }

        int mid = low + (high - low) / 2;
        comparisons++;
        City midCity = data.get(mid);
        int cmp = midCity.nameLower.compareTo(target);

        if (cmp == 0) {
            return new SearchResult(mid, comparisons, midCity);
        } else if (cmp < 0) {
            return binaryRecursive(data, target, mid + 1, high, comparisons);
        } else {
            return binaryRecursive(data, target, low, mid - 1, comparisons);
        }
    }
}