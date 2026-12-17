const resultCache = new Map();
let activeCaseMode = "avg";
let timeChart = null;

const CASE_TITLES = {
    avg: "Average Execution Time (ms) — Average Case",
    best: "Best Execution Time (ms) — Best Case",
    worst: "Worst Execution Time (ms) — Worst Case"
};

const yieldToBrowser = () => new Promise(resolve => setTimeout(resolve, 0));

function buildGradient(ctx, colorStart, colorEnd) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 320);
    gradient.addColorStop(0, colorStart);
    gradient.addColorStop(1, colorEnd);
    return gradient;
}

function initBenchmarkCharts() {
    const canvas = document.getElementById("timeChartCanvas");
    const ctx = canvas.getContext("2d");

    timeChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: [],
            datasets: [
                {
                    label: "Iterative (Merge Sort)",
                    data: [],
                    borderColor: "#f97316",
                    backgroundColor: buildGradient(ctx, "rgba(249, 115, 22, 0.24)", "rgba(249, 115, 22, 0.0)"),
                    fill: true,
                    tension: 0.3,
                    borderWidth: 2.8,
                    pointRadius: 4.5,
                    pointHoverRadius: 6.5
                },
                {
                    label: "Recursive (Merge Sort)",
                    data: [],
                    borderColor: "#2563eb",
                    backgroundColor: buildGradient(ctx, "rgba(37, 99, 235, 0.22)", "rgba(37, 99, 235, 0.0)"),
                    fill: true,
                    tension: 0.3,
                    borderWidth: 2.8,
                    pointRadius: 4.5,
                    pointHoverRadius: 6.5
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 380 },
            interaction: { mode: "index", intersect: false },
            plugins: {
                title: {
                    display: true,
                    text: CASE_TITLES[activeCaseMode],
                    color: "#1e293b",
                    font: { size: 13, weight: "bold" }
                },
                legend: {
                    labels: { boxWidth: 16, color: "#334155", font: { size: 12, weight: "600" } }
                }
            },
            scales: {
                x: {
                    ticks: { color: "#475569", font: { size: 11.5 } },
                    grid: { color: "rgba(148, 163, 184, 0.16)" },
                    title: { display: true, text: "Input Size (N)", color: "#475569", font: { size: 12, weight: "600" } }
                },
                y: {
                    beginAtZero: true,
                    ticks: { color: "#475569", font: { size: 11 } },
                    grid: { color: "rgba(148, 163, 184, 0.16)" },
                    title: { display: true, text: "Execution Time (ms)", color: "#475569", font: { size: 12, weight: "600" } }
                }
            }
        }
    });
}

function updateChartTheme(isDark) {
    if (!timeChart) return;
    const titleColor = isDark ? "#f1f5f9" : "#1e293b";
    const tickColor = isDark ? "#94a3b8" : "#475569";
    const gridColor = isDark ? "rgba(148, 163, 184, 0.12)" : "rgba(148, 163, 184, 0.18)";

    timeChart.options.plugins.title.color = titleColor;
    timeChart.options.plugins.legend.labels.color = tickColor;
    timeChart.options.scales.x.ticks.color = tickColor;
    timeChart.options.scales.x.title.color = tickColor;
    timeChart.options.scales.x.grid.color = gridColor;
    timeChart.options.scales.y.ticks.color = tickColor;
    timeChart.options.scales.y.title.color = tickColor;
    timeChart.options.scales.y.grid.color = gridColor;
    timeChart.update("none");
}

async function measureAverage(sortFn, baseInput, k) {
    let totalMs = 0;
    let totalSteps = 0;
    let lastYield = performance.now();

    for (let run = 0; run < k; run++) {
        const copy = baseInput.slice();
        const t0 = performance.now();
        const res = sortFn(copy, compareByName);
        totalMs += performance.now() - t0;
        totalSteps += res.comparisons;

        if (performance.now() - lastYield > 20) {
            await yieldToBrowser();
            lastYield = performance.now();
        }
    }

    return { ms: totalMs / k, steps: totalSteps / k };
}

async function runBenchmark(sourceCities, n, k, runIter, runRec) {
    const cases = buildInputCases(sourceCities, n);
    const row = resultCache.get(n) || {
        iterBestMs: -1, iterAvgMs: -1, iterWorstMs: -1,
        recBestMs: -1, recAvgMs: -1, recWorstMs: -1,
        iterBestSteps: -1, iterAvgSteps: -1, iterWorstSteps: -1,
        recBestSteps: -1, recAvgSteps: -1, recWorstSteps: -1
    };

    if (runIter) {
        const best = await measureAverage(mergeSortIterative, cases.bestArr, k);
        const avg = await measureAverage(mergeSortIterative, cases.avgArr, k);
        const worst = await measureAverage(mergeSortIterative, cases.worstArr, k);
        Object.assign(row, {
            iterBestMs: best.ms, iterAvgMs: avg.ms, iterWorstMs: worst.ms,
            iterBestSteps: best.steps, iterAvgSteps: avg.steps, iterWorstSteps: worst.steps
        });
    }

    if (runRec) {
        const best = await measureAverage(mergeSortRecursive, cases.bestArr, k);
        const avg = await measureAverage(mergeSortRecursive, cases.avgArr, k);
        const worst = await measureAverage(mergeSortRecursive, cases.worstArr, k);
        Object.assign(row, {
            recBestMs: best.ms, recAvgMs: avg.ms, recWorstMs: worst.ms,
            recBestSteps: best.steps, recAvgSteps: avg.steps, recWorstSteps: worst.steps
        });
    }

    resultCache.set(n, row);
    return row;
}

function getCaseMetrics(row, mode = activeCaseMode) {
    if (!row) return { iterMs: -1, recMs: -1, iterSteps: -1, recSteps: -1 };
    if (mode === "best") {
        return {
            iterMs: row.iterBestMs, recMs: row.recBestMs,
            iterSteps: row.iterBestSteps, recSteps: row.recBestSteps
        };
    }
    if (mode === "worst") {
        return {
            iterMs: row.iterWorstMs, recMs: row.recWorstMs,
            iterSteps: row.iterWorstSteps, recSteps: row.recWorstSteps
        };
    }
    return {
        iterMs: row.iterAvgMs, recMs: row.recAvgMs,
        iterSteps: row.iterAvgSteps, recSteps: row.recAvgSteps
    };
}

function setChartCaseMode(mode) {
    activeCaseMode = mode;
    refreshChartsAndTable();
}

function clearBenchmarkData() {
    resultCache.clear();
    refreshChartsAndTable();
}

function refreshChartsAndTable() {
    const sortedKeys = Array.from(resultCache.keys()).sort((a, b) => a - b);
    const labels = sortedKeys.map(n => (n >= 1000 && n % 1000 === 0 ? `${n / 1000}k` : String(n)));

    timeChart.options.plugins.title.text = CASE_TITLES[activeCaseMode];
    timeChart.data.labels = labels;
    timeChart.data.datasets[0].data = sortedKeys.map(n => {
        const val = getCaseMetrics(resultCache.get(n)).iterMs;
        return val >= 0 ? Number(val.toFixed(4)) : null;
    });
    timeChart.data.datasets[1].data = sortedKeys.map(n => {
        const val = getCaseMetrics(resultCache.get(n)).recMs;
        return val >= 0 ? Number(val.toFixed(4)) : null;
    });
    timeChart.update();

    const fmt = v => (v >= 0 ? v.toFixed(4) : "-");
    document.getElementById("recordsTbody").innerHTML = sortedKeys.map(n => {
        const v = resultCache.get(n);
        const m = getCaseMetrics(v);
        const stepVal = m.iterSteps >= 0 ? m.iterSteps : m.recSteps;
        const stepsText = stepVal >= 0 ? Math.round(stepVal).toLocaleString("en-US") : "-";
        return `<tr>
            <td>${n.toLocaleString("en-US")}</td>
            <td>${fmt(v.iterBestMs)}</td>
            <td>${fmt(v.iterAvgMs)}</td>
            <td>${fmt(v.iterWorstMs)}</td>
            <td>${fmt(v.recBestMs)}</td>
            <td>${fmt(v.recAvgMs)}</td>
            <td>${fmt(v.recWorstMs)}</td>
            <td>${stepsText}</td>
        </tr>`;
    }).join("");
}

function exportBenchmarkCsv() {
    if (!resultCache.size) {
        showToast("Jalankan pengujian terlebih dahulu sebelum Export CSV.");
        return;
    }
    const rows = [
        "Input_N,Iter_Best_ms,Iter_Avg_ms,Iter_Worst_ms,Rec_Best_ms,Rec_Avg_ms,Rec_Worst_ms,Iter_Avg_Steps,Rec_Avg_Steps"
    ];
    for (const [n, v] of resultCache.entries()) {
        rows.push([
            n,
            Math.max(0, v.iterBestMs).toFixed(6),
            Math.max(0, v.iterAvgMs).toFixed(6),
            Math.max(0, v.iterWorstMs).toFixed(6),
            Math.max(0, v.recBestMs).toFixed(6),
            Math.max(0, v.recAvgMs).toFixed(6),
            Math.max(0, v.recWorstMs).toFixed(6),
            Math.max(0, Math.round(v.iterAvgSteps)),
            Math.max(0, Math.round(v.recAvgSteps))
        ].join(","));
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" }));
    a.download = "hasil_benchmark.csv";
    a.click();
    showToast("File hasil_benchmark.csv berhasil diunduh.");
}

function exportChartsPng() {
    if (!resultCache.size) {
        showToast("Jalankan pengujian terlebih dahulu sebelum menyimpan gambar.");
        return;
    }
    const isDark = document.body.classList.contains("dark-theme");
    const c1 = document.getElementById("timeChartCanvas");
    const out = document.createElement("canvas");
    out.width = c1.width + 48;
    out.height = c1.height + 48;

    const ctx = out.getContext("2d");
    ctx.fillStyle = isDark ? "#0f172a" : "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(c1, 24, 24);

    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = `grafik_${activeCaseMode}_case.png`;
    a.click();
    showToast(`Gambar grafik_${activeCaseMode}_case.png berhasil disimpan.`);
}