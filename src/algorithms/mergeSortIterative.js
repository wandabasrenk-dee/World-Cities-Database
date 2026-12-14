function mergeSortIterative(inputArr, compareFn) {
    const n = inputArr.length;
    let src = inputArr.slice();
    let dst = new Array(n);
    let comparisons = 0;

    for (let width = 1; width < n; width *= 2) {
        for (let i = 0; i < n; i += 2 * width) {
            const mid = Math.min(i + width, n);
            const right = Math.min(i + 2 * width, n);
            let p1 = i;
            let p2 = mid;
            let k = i;

            while (p1 < mid && p2 < right) {
                comparisons++;
                if (compareFn(src[p1], src[p2]) <= 0) {
                    dst[k++] = src[p1++];
                } else {
                    dst[k++] = src[p2++];
                }
            }
            while (p1 < mid) {
                dst[k++] = src[p1++];
            }
            while (p2 < right) {
                dst[k++] = src[p2++];
            }
        }
        const temp = src;
        src = dst;
        dst = temp;
    }

    return { sorted: src, comparisons };
}