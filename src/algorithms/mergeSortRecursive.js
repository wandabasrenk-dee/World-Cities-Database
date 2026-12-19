function mergeSortRecursive(inputArr, compareFn) {
    const arr = inputArr.slice();
    const n = arr.length;

    if (n <= 1) {
        return { sorted: arr, comparisons: 0, shifts: 0, maxDepth: 0 };
    }

    const aux = new Array(n);
    let comparisons = 0;
    let shifts = 0;
    let maxDepth = 0;

    function merge(left, mid, right) {
        for (let idx = left; idx <= right; idx++) {
            aux[idx] = arr[idx];
        }

        let i = left;
        let j = mid + 1;
        let k = left;

        while (i <= mid && j <= right) {
            comparisons++;
            if (compareFn(aux[i], aux[j]) <= 0) {
                arr[k++] = aux[i++];
            } else {
                arr[k++] = aux[j++];
            }
            shifts++;
        }

        while (i <= mid) {
            arr[k++] = aux[i++];
            shifts++;
        }

        while (j <= right) {
            arr[k++] = aux[j++];
            shifts++;
        }
    }

    function sortRange(left, right, depth) {
        if (depth > maxDepth) maxDepth = depth;
        if (left >= right) return;
        const mid = Math.floor((left + right) / 2);
        sortRange(left, mid, depth + 1);
        sortRange(mid + 1, right, depth + 1);
        merge(left, mid, right);
    }

    sortRange(0, n - 1, 1);

    return {
        sorted: arr,
        comparisons,
        shifts,
        maxDepth
    };
}