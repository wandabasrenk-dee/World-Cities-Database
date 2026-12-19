function insertionSort(inputArr, compareFn) {
    const arr = inputArr.slice();
    let comparisons = 0;
    let shifts = 0;

    for (let i = 1; i < arr.length; i++) {
        const key = arr[i];
        let j = i - 1;

        while (j >= 0) {
            comparisons++;
            if (compareFn(arr[j], key) > 0) {
                arr[j + 1] = arr[j];
                shifts++;
                j--;
            } else {
                break;
            }
        }
        arr[j + 1] = key;
    }

    return {
        sorted: arr,
        comparisons,
        shifts,
        maxDepth: 0
    };
}