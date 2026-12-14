function mergeSortRecursive(inputArr, compareFn) {
    let comparisons = 0;

    function sortRec(arr) {
        if (arr.length <= 1) {
            return arr;
        }
        const mid = Math.floor(arr.length / 2);
        const left = sortRec(arr.slice(0, mid));
        const right = sortRec(arr.slice(mid));
        return mergeRec(left, right);
    }

    function mergeRec(left, right) {
        const merged = new Array(left.length + right.length);
        let i = 0;
        let j = 0;
        let k = 0;

        while (i < left.length && j < right.length) {
            comparisons++;
            if (compareFn(left[i], right[j]) <= 0) {
                merged[k++] = left[i++];
            } else {
                merged[k++] = right[j++];
            }
        }
        while (i < left.length) {
            merged[k++] = left[i++];
        }
        while (j < right.length) {
            merged[k++] = right[j++];
        }
        return merged;
    }

    return { sorted: sortRec(inputArr), comparisons };
}