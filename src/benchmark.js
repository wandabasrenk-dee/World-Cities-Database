const resultCache = new Map();
let showAverageMode = false;
let timeChart = null;
let stepChart = null;

const yieldToBrowser = () => new Promise(resolve => setTimeout(resolve, 0));

function buildGradient(ctx, colorStart, colorEnd) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 260);
    gradient.addColorStop(0, colorStart);
    gradient.addColorStop(1, colorEnd);
    return gradient;
}

function createLineChart(canvasId, titleText, yLabel) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext("2d");

    return new Chart(ctx, {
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
                    borderWidth: 2.5,
                    pointRadius: 4,
                    pointHoverRadius: 6
                },
                {
                    label: "Recursive (Merge Sort)",
                    data: [],
                    borderColor: "#3b82f6",
                    backgroundColor: buildGradient(ctx, "rgba(59, 130, 246, 0.22)", "rgba(59, 130, 246, 0.0)"),
                    fill: true,
                    tension: 0.3,
                    borderWidth: 2.5,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 400 },
            interaction: { mode: "index", intersect: false },
            plugins: {
                title: { display: true, text: titleText, color: "#1e293b", font: { size: 12, weight: "bold" } },
                legend: { labels: { boxWidth: 14, color: "#334155", font: { size: 11 } } }
            },
            scales: {
                x: {
                    ticks: { color: "#475569", font: { size: 11 } },
                    grid: { color: "rgba(148, 163, 184, 0.16)" },
                    title: { display: true, text: "Input Size (N)", color: "#475569", font: { size: 11 } }
                },
                y: {
                    beginAtZero: true,
                    ticks: { color: "#475569", font: { size: 10 } },
                    grid: { color: "rgba(148, 163, 184, 0.16)" },
                    title: { display: true, text: yLabel, color: "#475569", font: { size: 11 } }
                }
            }
        }
    });
}

function initBenchmarkCharts() {
    timeChart = createLineChart("timeChartCanvas", "Execution Time (ms) — Worst Case", "Waktu (ms)");
    stepChart = createLineChart("stepChartCanvas", "Comparisons (Jumlah Langkah) — Worst Case", "Langkah");
}

function updateChartTheme(isDark) {
    const titleColor = isDark ? "#f1f5f9" : "#1e293b";
    const tickColor = isDark ? "#94a3b8" : "#475569";
    const gridColor = isDark ? "rgba(148, 163, 184, 0.12)" : "rgba(148, 163, 184, 0.18)";

    [timeChart, stepChart].forEach(chart => {
        if (!chart) return;
        chart.options.plugins.title.color = titleColor;
        chart.options.plugins.legend.labels.color = tickColor;
        chart.options.scales.x.ticks.color = tickColor;
        chart.options.scales.x.title.color = tickColor;
        chart.options.scales.x.grid.color = gridColor;
        chart.options.scales.y.ticks.color = tickColor;
        chart.options.scales.y.title.color = tickColor;
        chart.options.scales.y.grid.color = gridColor;
        chart.update("none");
    });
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
        iterAvgSteps: -1, iterWorstSteps: -1,
        recAvgSteps: -1, recWorstSteps: -1
    };

    if (runIter) {
        const best = await measureAverage(mergeSortIterative, cases.bestArr, k);
        const avg = await measureAverage(mergeSortIterative, cases.avgArr, k);
        const worst = await measureAverage(mergeSortIterative, cases.worstArr, k);
        Object.assign(row, {
            iterBestMs: best.ms,
            iterAvgMs: avg.ms,
            iterWorstMs: worst.ms,
            iterAvgSteps: avg.steps,
            iterWorstSteps: worst.steps
        });
    }

    if (runRec) {
        const best = await measureAverage(mergeSortRecursive, cases.bestArr, k);
        const avg = await measureAverage(mergeSortRecursive, cases.avgArr, k);
        const worst = await measureAverage(mergeSortRecursive, cases.worstArr, k);
        Object.assign(row, {
            recBestMs: best.ms,
            recAvgMs: avg.ms,
            recWorstMs: worst.ms,
            recAvgSteps: avg.steps,
            recWorstSteps: worst.steps
        });
    }

    resultCache.set(n, row);
    return row;
}

function setChartCaseMode(isAvg) {
    showAverageMode = isAvg;
    refreshChartsAndTable();
}

function clearBenchmarkData() {
    resultCache.clear();
    refreshChartsAndTable();
}

function refreshChartsAndTable() {
    const sortedKeys = Array.from(resultCache.keys()).sort((a, b) => a - b);
    const labels = sortedKeys.map(n => (n >= 1000 && n % 1000 === 0 ? `${n / 1000}k` : String(n)));
    const modeLabel = showAverageMode ? "Average Case" : "Worst Case";

    timeChart.options.plugins.title.text = `Execution Time (ms) — ${modeLabel}`;
    stepChart.options.plugins.title.text = `Comparisons (Jumlah Langkah) — ${modeLabel}`;

    timeChart.data.labels = labels;
    timeChart.data.datasets[0].data = sortedKeys.map(n => {
        const r = resultCache.get(n);
        const val = showAverageMode ? r.iterAvgMs : r.iterWorstMs;
        return val >= 0 ? Number(val.toFixed(4)) : null;
    });
    timeChart.data.datasets[1].data = sortedKeys.map(n => {
        const r = resultCache.get(n);
        const val = showAverageMode ? r.recAvgMs : r.recWorstMs;
        return val >= 0 ? Number(val.toFixed(4)) : null;
    });

    stepChart.data.labels = labels;
    stepChart.data.datasets[0].data = sortedKeys.map(n => {
        const r = resultCache.get(n);
        const val = showAverageMode ? r.iterAvgSteps : r.iterWorstSteps;
        return val >= 0 ? Math.round(val) : null;
    });
    stepChart.data.datasets[1].data = sortedKeys.map(n => {
        const r = resultCache.get(n);
        const val = showAverageMode ? r.recAvgSteps : r.recWorstSteps;
        return val >= 0 ? Math.round(val) : null;
    });

    timeChart.update();
    stepChart.update();

    const fmt = v => (v >= 0 ? v.toFixed(4) : "-");
    document.getElementById("recordsTbody").innerHTML = sortedKeys.map(n => {
        const v = resultCache.get(n);
        const steps = (v.iterWorstSteps >= 0 && v.recWorstSteps >= 0)
            ? `${Math.round(v.iterWorstSteps).toLocaleString("en-US")} vs ${Math.round(v.recWorstSteps).toLocaleString("en-US")}`
            : "-";
        return `<tr>
            <td>${n.toLocaleString("en-US")}</td>
            <td>${fmt(v.iterBestMs)}</td><td>${fmt(v.iterAvgMs)}</td><td>${fmt(v.iterWorstMs)}</td>
            <td>${fmt(v.recBestMs)}</td><td>${fmt(v.recAvgMs)}</td><td>${fmt(v.recWorstMs)}</td>
            <td>${steps}</td>
        </tr>`;
    }).join("");
}

function exportBenchmarkCsv() {
    if (!resultCache.size) {
        showToast("Jalankan pengujian terlebih dahulu sebelum Export CSV.");
        return;
    }
    const rows = [
        "Input_N,Iter_Best_ms,Iter_Avg_ms,Iter_Worst_ms,Rec_Best_ms,Rec_Avg_ms,Rec_Worst_ms,Iter_Worst_Steps,Rec_Worst_Steps"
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
            Math.max(0, Math.round(v.iterWorstSteps)),
            Math.max(0, Math.round(v.recWorstSteps))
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
    const c2 = document.getElementById("stepChartCanvas");
    const out = document.createElement("canvas");
    out.width = c1.width + c2.width + 60;
    out.height = Math.max(c1.height, c2.height) + 40;

    const ctx = out.getContext("2d");
    ctx.fillStyle = isDark ? "#0f172a" : "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(c1, 20, 20);
    ctx.drawImage(c2, c1.width + 40, 20);

    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = "grafik_perbandingan.png";
    a.click();
    showToast("Gambar grafik_perbandingan.png berhasil disimpan.");
}