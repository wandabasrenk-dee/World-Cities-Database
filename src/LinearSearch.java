import java.util.List;

public class LinearSearch implements SearchStrategy {
    @Override
    public String getName() {
        return "Linear Search (Iteratif)";
    }

    @Override
    public SearchResult search(List<City> data, String targetCity) {
        String target = targetCity.trim().toLowerCase();
        long comparisons = 0;

        for (int i = 0; i < data.size(); i++) {
            comparisons++;
            if (data.get(i).nameLower.equals(target)) {
                return new SearchResult(i, comparisons, data.get(i));
            }
        }
        return new SearchResult(-1, comparisons, null);
    }
}
