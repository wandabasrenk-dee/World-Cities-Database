class SortStrategy {
    execute() {
        throw new Error("Metode execute() wajib diimplementasikan oleh subclass strategi.");
    }
}

class InsertionSortStrategy extends SortStrategy {
    constructor() {
        super();
        this.id = "insertion";
        this.shortLabel = "Insertion Sort";
        this.label = "Insertion Sort (Iteratif)";
        this.complexity = "Best O(n) | Avg/Worst O(n^2)";
        this.stackLabel = "O(1)";
    }

    execute(data, compareFn) {
        return insertionSort(data, compareFn);
    }
}

class MergeSortStrategy extends SortStrategy {
    constructor() {
        super();
        this.id = "merge";
        this.shortLabel = "Merge Sort";
        this.label = "Merge Sort (Rekursif)";
        this.complexity = "Theta(n log n) semua kasus";
        this.stackLabel = "O(log n)";
    }

    execute(data, compareFn) {
        return mergeSortRecursive(data, compareFn);
    }
}

class SorterContext {
    constructor(strategy) {
        this.strategy = strategy;
    }

    setStrategy(strategy) {
        this.strategy = strategy;
    }

    getStrategy() {
        return this.strategy;
    }

    sort(data, compareFn) {
        if (!this.strategy) {
            throw new Error("Strategi sorting belum dipilih.");
        }
        return this.strategy.execute(data, compareFn);
    }
}

const SORT_STRATEGIES = {
    insertion: new InsertionSortStrategy(),
    merge: new MergeSortStrategy()
};