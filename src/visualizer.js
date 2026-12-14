let visBaseSample = [];
let visIterFrames = [];
let visRecFrames = [];
let visFrameIndex = 0;
let visPlaying = false;
let visTimerId = null;

function buildVisualizerSample(sourceCities, count) {
    const pool = sourceCities.filter(c => c.pop > 50000);
    const activePool = pool.length >= count ? pool : sourceCities;
    const step = Math.max(1, Math.floor(activePool.length / (count * 2)));

    const picked = [];
    for (let i = 0; i < activePool.length && picked.length < count; i += step) {
        picked.push(activePool[i]);
    }
    while (picked.length < count && activePool.length > 0) {
        picked.push(activePool[picked.length % activePool.length]);
    }

    for (let i = picked.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [picked[i], picked[j]] = [picked[j], picked[i]];
    }

    const sortedRef = picked.slice().sort((a, b) => a.pop - b.pop);
    const rankMap = new Map();
    sortedRef.forEach((item, idx) => rankMap.set(item, idx + 1));

    return picked.map(item => ({
        name: item.name,
        pop: item.pop,
        rank: rankMap.get(item) || 1
    }));
}

function recordIterativeFrames(items) {
    const arr = items.slice();
    const n = arr.length;
    const frames = [];
    let comparisons = 0;

    frames.push({
        array: arr.slice(),
        active: [],
        merged: [],
        comparisons: 0,
        badge: "Siap (Bottom-Up)",
        done: false
    });

    for (let width = 1; width < n; width *= 2) {
        for (let i = 0; i < n; i += 2 * width) {
            const mid = Math.min(i + width, n);
            const right = Math.min(i + 2 * width, n);
            const leftPart = arr.slice(i, mid);
            const rightPart = arr.slice(mid, right);

            let p1 = 0;
            let p2 = 0;
            let k = i;

            while (p1 < leftPart.length && p2 < rightPart.length) {
                comparisons++;
                frames.push({
                    array: arr.slice(),
                    active: [i + p1, mid + p2],
                    merged: [],
                    comparisons,
                    badge: `Width = ${width}`,
                    done: false
                });

                if (leftPart[p1].rank <= rightPart[p2].rank) {
                    arr[k] = leftPart[p1++];
                } else {
                    arr[k] = rightPart[p2++];
                }

                frames.push({
                    array: arr.slice(),
                    active: [],
                    merged: [k],
                    comparisons,
                    badge: `Width = ${width}`,
                    done: false
                });
                k++;
            }

            while (p1 < leftPart.length) {
                arr[k] = leftPart[p1++];
                frames.push({
                    array: arr.slice(),
                    active: [],
                    merged: [k],
                    comparisons,
                    badge: `Width = ${width}`,
                    done: false
                });
                k++;
            }

            while (p2 < rightPart.length) {
                arr[k] = rightPart[p2++];
                frames.push({
                    array: arr.slice(),
                    active: [],
                    merged: [k],
                    comparisons,
                    badge: `Width = ${width}`,
                    done: false
                });
                k++;
            }
        }
    }

    frames.push({
        array: arr.slice(),
        active: [],
        merged: arr.map((_, idx) => idx),
        comparisons,
        badge: "Selesai",
        done: true
    });

    return frames;
}

function recordRecursiveFrames(items) {
    const arr = items.slice();
    const frames = [];
    let comparisons = 0;

    frames.push({
        array: arr.slice(),
        active: [],
        merged: [],
        comparisons: 0,
        badge: "Siap (Top-Down)",
        done: false
    });

    function sortRange(start, end, depth) {
        if (end - start <= 1) return;
        const mid = Math.floor((start + end) / 2);
        sortRange(start, mid, depth + 1);
        sortRange(mid, end, depth + 1);
        mergeRange(start, mid, end, depth);
    }

    function mergeRange(start, mid, end, depth) {
        const leftPart = arr.slice(start, mid);
        const rightPart = arr.slice(mid, end);
        let p1 = 0;
        let p2 = 0;
        let k = start;

        while (p1 < leftPart.length && p2 < rightPart.length) {
            comparisons++;
            frames.push({
                array: arr.slice(),
                active: [start + p1, mid + p2],
                merged: [],
                comparisons,
                badge: `Depth = ${depth}`,
                done: false
            });

            if (leftPart[p1].rank <= rightPart[p2].rank) {
                arr[k] = leftPart[p1++];
            } else {
                arr[k] = rightPart[p2++];
            }

            frames.push({
                array: arr.slice(),
                active: [],
                merged: [k],
                comparisons,
                badge: `Depth = ${depth}`,
                done: false
            });
            k++;
        }

        while (p1 < leftPart.length) {
            arr[k] = leftPart[p1++];
            frames.push({
                array: arr.slice(),
                active: [],
                merged: [k],
                comparisons,
                badge: `Depth = ${depth}`,
                done: false
            });
            k++;
        }

        while (p2 < rightPart.length) {
            arr[k] = rightPart[p2++];
            frames.push({
                array: arr.slice(),
                active: [],
                merged: [k],
                comparisons,
                badge: `Depth = ${depth}`,
                done: false
            });
            k++;
        }
    }

    sortRange(0, arr.length, 1);

    frames.push({
        array: arr.slice(),
        active: [],
        merged: arr.map((_, idx) => idx),
        comparisons,
        badge: "Selesai",
        done: true
    });

    return frames;
}

function renderArenaBars(containerId, frame, maxRank) {
    const container = document.getElementById(containerId);
    if (!container || !frame) return;

    const activeSet = new Set(frame.active);
    const mergedSet = new Set(frame.merged);

    container.innerHTML = frame.array.map((item, idx) => {
        const heightPct = Math.max(12, Math.round((item.rank / maxRank) * 100));
        let stateClass = "";
        if (frame.done) stateClass = " bar-done";
        else if (activeSet.has(idx)) stateClass = " bar-active";
        else if (mergedSet.has(idx)) stateClass = " bar-merged";

        return `<div class="vis-bar-col" title="${item.name} (Pop: ${item.pop.toLocaleString("en-US")})">
            <div class="vis-bar${stateClass}" style="height: ${heightPct}%;"></div>
            <span class="vis-bar-label">${item.name.slice(0, 4)}</span>
        </div>`;
    }).join("");
}

function renderVisualizerFrame() {
    if (!visIterFrames.length || !visRecFrames.length) return;

    const iterFrame = visIterFrames[Math.min(visFrameIndex, visIterFrames.length - 1)];
    const recFrame = visRecFrames[Math.min(visFrameIndex, visRecFrames.length - 1)];
    const maxRank = visBaseSample.length || 1;

    renderArenaBars("visIterBars", iterFrame, maxRank);
    renderArenaBars("visRecBars", recFrame, maxRank);

    document.getElementById("visIterStep").textContent = `${iterFrame.comparisons} langkah`;
    document.getElementById("visIterPass").textContent = iterFrame.badge;

    document.getElementById("visRecStep").textContent = `${recFrame.comparisons} langkah`;
    document.getElementById("visRecDepth").textContent = recFrame.badge;

    const maxFrames = Math.max(visIterFrames.length, visRecFrames.length);
    if (visFrameIndex >= maxFrames - 1) {
        stopVisualizerPlayback();
    }
}

function stopVisualizerPlayback() {
    visPlaying = false;
    if (visTimerId) {
        clearTimeout(visTimerId);
        visTimerId = null;
    }
    const btnPlay = document.getElementById("btnVisPlay");
    if (btnPlay) btnPlay.textContent = "Play Duel";
}

function scheduleNextVisualizerTick() {
    if (!visPlaying) return;
    const speedVal = parseInt(document.getElementById("visSpeedRange").value, 10) || 5;
    const delayMs = Math.max(18, 260 - speedVal * 24);

    visTimerId = setTimeout(() => {
        const maxFrames = Math.max(visIterFrames.length, visRecFrames.length);
        if (visFrameIndex < maxFrames - 1) {
            visFrameIndex++;
            renderVisualizerFrame();
            scheduleNextVisualizerTick();
        } else {
            stopVisualizerPlayback();
        }
    }, delayMs);
}

function toggleVisualizerPlay() {
    const maxFrames = Math.max(visIterFrames.length, visRecFrames.length);
    if (visPlaying) {
        stopVisualizerPlayback();
        return;
    }
    if (visFrameIndex >= maxFrames - 1) {
        visFrameIndex = 0;
    }
    visPlaying = true;
    document.getElementById("btnVisPlay").textContent = "Pause";
    scheduleNextVisualizerTick();
}

function stepVisualizerOnce() {
    stopVisualizerPlayback();
    const maxFrames = Math.max(visIterFrames.length, visRecFrames.length);
    if (visFrameIndex < maxFrames - 1) {
        visFrameIndex++;
        renderVisualizerFrame();
    }
}

function resetVisualizer(sourceCities) {
    stopVisualizerPlayback();
    const sizeEl = document.getElementById("visSizeSelect");
    const count = sizeEl ? parseInt(sizeEl.value, 10) || 24 : 24;
    visBaseSample = buildVisualizerSample(sourceCities, count);
    visIterFrames = recordIterativeFrames(visBaseSample);
    visRecFrames = recordRecursiveFrames(visBaseSample);
    visFrameIndex = 0;
    renderVisualizerFrame();
}