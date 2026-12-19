let visFramesIns = [];
let visFramesMerge = [];
let visIndex = 0;
let visTimer = null;
let visMaxPop = 1;

function escVisTitle(s) {
    return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function pickVisualizerSample(cities, size) {
    const valid = cities.filter(function (c) {
        return c.pop > 0;
    });
    const pool = valid.length >= size ? valid : cities;
    const step = Math.max(1, Math.floor(pool.length / (size * 3)));
    const picked = [];

    for (let i = 0; i < pool.length && picked.length < size; i += step) {
        picked.push(pool[i]);
    }
    while (picked.length < size && pool.length) {
        picked.push(pool[picked.length % pool.length]);
    }

    for (let i = picked.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = picked[i];
        picked[i] = picked[j];
        picked[j] = tmp;
    }
    return picked;
}

function recordInsertionFrames(sample) {
    const arr = sample.slice();
    const frames = [];
    let comparisons = 0;

    frames.push({
        arr: arr.slice(),
        active: [],
        merged: [],
        label: "Mulai",
        steps: 0,
        done: false
    });

    for (let i = 1; i < arr.length; i++) {
        const key = arr[i];
        let j = i - 1;

        while (j >= 0) {
            comparisons++;
            frames.push({
                arr: arr.slice(),
                active: [j, j + 1],
                merged: [],
                label: "i = " + i,
                steps: comparisons,
                done: false
            });

            if (compareByPopAsc(arr[j], key) > 0) {
                arr[j + 1] = arr[j];
                j--;
            } else {
                break;
            }
        }
        arr[j + 1] = key;
        frames.push({
            arr: arr.slice(),
            active: [],
            merged: [j + 1],
            label: "Sisip idx " + (j + 1),
            steps: comparisons,
            done: false
        });
    }

    frames.push({
        arr: arr.slice(),
        active: [],
        merged: [],
        label: "Selesai",
        steps: comparisons,
        done: true
    });
    return frames;
}

function recordMergeFrames(sample) {
    const arr = sample.slice();
    const aux = new Array(arr.length);
    const frames = [];
    let comparisons = 0;

    frames.push({
        arr: arr.slice(),
        active: [],
        merged: [],
        label: "Mulai",
        steps: 0,
        done: false
    });

    function merge(left, mid, right, depth) {
        for (let idx = left; idx <= right; idx++) {
            aux[idx] = arr[idx];
        }
        let i = left;
        let j = mid + 1;
        let k = left;

        while (i <= mid && j <= right) {
            comparisons++;
            if (compareByPopAsc(aux[i], aux[j]) <= 0) {
                arr[k] = aux[i++];
            } else {
                arr[k] = aux[j++];
            }
            frames.push({
                arr: arr.slice(),
                active: [k],
                merged: [],
                label: "Depth = " + depth,
                steps: comparisons,
                done: false
            });
            k++;
        }

        while (i <= mid) {
            arr[k] = aux[i++];
            frames.push({
                arr: arr.slice(),
                active: [k],
                merged: [],
                label: "Depth = " + depth,
                steps: comparisons,
                done: false
            });
            k++;
        }
        while (j <= right) {
            arr[k] = aux[j++];
            frames.push({
                arr: arr.slice(),
                active: [k],
                merged: [],
                label: "Depth = " + depth,
                steps: comparisons,
                done: false
            });
            k++;
        }

        const mergedIndices = [];
        for (let idx = left; idx <= right; idx++) {
            mergedIndices.push(idx);
        }
        frames.push({
            arr: arr.slice(),
            active: [],
            merged: mergedIndices,
            label: "Gabung [" + left + "-" + right + "]",
            steps: comparisons,
            done: false
        });
    }

    function sortRange(left, right, depth) {
        if (left >= right) return;
        const mid = Math.floor((left + right) / 2);
        sortRange(left, mid, depth + 1);
        sortRange(mid + 1, right, depth + 1);
        merge(left, mid, right, depth);
    }

    sortRange(0, arr.length - 1, 1);
    frames.push({
        arr: arr.slice(),
        active: [],
        merged: [],
        label: "Selesai",
        steps: comparisons,
        done: true
    });
    return frames;
}

function renderArenaBars(containerId, frame) {
    const wrap = document.getElementById(containerId);
    if (!wrap || !frame) return;

    const activeSet = new Set(frame.active);
    const mergedSet = new Set(frame.merged);
    const htmlParts = [];

    for (let idx = 0; idx < frame.arr.length; idx++) {
        const item = frame.arr[idx];
        const ratio = Math.sqrt(Math.max(1, item.pop) / Math.max(1, visMaxPop));
        const pct = Math.max(8, Math.min(96, Math.round(ratio * 94)));
        let cls = "vis-bar";
        if (frame.done) {
            cls += " bar-done";
        } else if (activeSet.has(idx)) {
            cls += " bar-active";
        } else if (mergedSet.has(idx)) {
            cls += " bar-merged";
        }

        const shortPop = item.pop >= 1000000
            ? (item.pop / 1000000).toFixed(0) + "M"
            : Math.round(item.pop / 1000) + "k";

        htmlParts.push(
            '<div class="vis-bar-col" title="' + escVisTitle(item.name) + ': ' + item.pop.toLocaleString("en-US") + '">' +
                '<div class="' + cls + '" style="height: ' + pct + '%;"></div>' +
                '<span class="vis-bar-label">' + shortPop + '</span>' +
            '</div>'
        );
    }

    wrap.innerHTML = htmlParts.join("");
}

function renderVisualizerFrame() {
    if (!visFramesIns.length || !visFramesMerge.length) return;
    const fIns = visFramesIns[Math.min(visIndex, visFramesIns.length - 1)];
    const fMerge = visFramesMerge[Math.min(visIndex, visFramesMerge.length - 1)];

    renderArenaBars("visInsBars", fIns);
    renderArenaBars("visMergeBars", fMerge);

    document.getElementById("visInsPass").textContent = fIns.label;
    document.getElementById("visInsStep").textContent = fIns.steps + " banding";
    document.getElementById("visMergeDepth").textContent = fMerge.label;
    document.getElementById("visMergeStep").textContent = fMerge.steps + " banding";
}

function stopVisualizerPlayback() {
    if (visTimer) {
        clearInterval(visTimer);
        visTimer = null;
    }
    const btnPlay = document.getElementById("btnVisPlay");
    if (btnPlay) btnPlay.textContent = "Play Duel";
}

function resetVisualizer(cities) {
    stopVisualizerPlayback();
    if (!cities || !cities.length) return;
    const sizeSelect = document.getElementById("visSizeSelect");
    const size = sizeSelect ? parseInt(sizeSelect.value, 10) || 16 : 16;
    const sample = pickVisualizerSample(cities, size);

    visMaxPop = 1;
    for (let i = 0; i < sample.length; i++) {
        if (sample[i].pop > visMaxPop) visMaxPop = sample[i].pop;
    }

    visFramesIns = recordInsertionFrames(sample);
    visFramesMerge = recordMergeFrames(sample);
    visIndex = 0;
    renderVisualizerFrame();
}

function stepVisualizerOnce() {
    const maxLen = Math.max(visFramesIns.length, visFramesMerge.length) - 1;
    if (visIndex < maxLen) {
        visIndex++;
        renderVisualizerFrame();
    } else {
        stopVisualizerPlayback();
    }
}

function toggleVisualizerPlay() {
    if (visTimer) {
        stopVisualizerPlayback();
        return;
    }
    const maxLen = Math.max(visFramesIns.length, visFramesMerge.length) - 1;
    if (visIndex >= maxLen) visIndex = 0;

    const speed = parseInt(document.getElementById("visSpeedRange").value, 10) || 6;
    const delay = Math.max(35, 360 - speed * 30);

    document.getElementById("btnVisPlay").textContent = "Pause";
    visTimer = setInterval(function () {
        if (visIndex < maxLen) {
            visIndex++;
            renderVisualizerFrame();
        } else {
            stopVisualizerPlayback();
        }
    }, delay);
}