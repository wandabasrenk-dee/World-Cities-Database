const resultCache = new Map();
let timeChart = null;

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
            animation: { duration: 400 },
            interaction: { mode: "index", intersect: false },
            plugins: {
                title: {
                    display: true,
                    text: "Average Execution Time (ms) — Iterative vs Recursive",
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
                    title: { display: true, text: "Average Execution Time (ms)", color: "#475569", font: { size: 12, weight: "600" } }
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
    const sampleInput = buildInputSample(sourceCities, n);
    const row = resultCache.get(n) || {
        iterMs: -1,
        recMs: -1,
        iterSteps: -1,
        recSteps: -1
    };

    if (runIter) {
        const res = await measureAverage(mergeSortIterative, sampleInput, k);
        row.iterMs = res.ms;
        row.iterSteps = res.steps;
    }

    if (runRec) {
        const res = await measureAverage(mergeSortRecursive, sampleInput, k);
        row.recMs = res.ms;
        row.recSteps = res.steps;
    }

    resultCache.set(n, row);
    return row;
}

function clearBenchmarkData() {
    resultCache.clear();
    refreshChartsAndTable();
}

function refreshChartsAndTable() {
    const sortedKeys = Array.from(resultCache.keys()).sort((a, b) => a - b);
    const labels = sortedKeys.map(n => (n >= 1000 && n % 1000 === 0 ? `${n / 1000}k` : String(n)));

    timeChart.data.labels = labels;
    timeChart.data.datasets[0].data = sortedKeys.map(n => {
        const val = resultCache.get(n).iterMs;
        return val >= 0 ? Number(val.toFixed(4)) : null;
    });
    timeChart.data.datasets[1].data = sortedKeys.map(n => {
        const val = resultCache.get(n).recMs;
        return val >= 0 ? Number(val.toFixed(4)) : null;
    });
    timeChart.update();

    const fmt = v => (v >= 0 ? v.toFixed(4) : "-");
    document.getElementById("recordsTbody").innerHTML = sortedKeys.map(n => {
        const v = resultCache.get(n);
        const steps = (v.iterSteps >= 0 && v.recSteps >= 0)
            ? `${Math.round(v.iterSteps).toLocaleString("en-US")} vs ${Math.round(v.recSteps).toLocaleString("en-US")}`
            : v.iterSteps >= 0
                ? Math.round(v.iterSteps).toLocaleString("en-US")
                : v.recSteps >= 0
                    ? Math.round(v.recSteps).toLocaleString("en-US")
                    : "-";
        return `<tr>
            <td>${n.toLocaleString("en-US")}</td>
            <td>${fmt(v.iterMs)}</td>
            <td>${fmt(v.recMs)}</td>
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
        "Input_N,Iterative_Avg_ms,Recursive_Avg_ms,Iterative_Steps,Recursive_Steps"
    ];
    for (const [n, v] of resultCache.entries()) {
        rows.push([
            n,
            Math.max(0, v.iterMs).toFixed(6),
            Math.max(0, v.recMs).toFixed(6),
            Math.max(0, Math.round(v.iterSteps)),
            Math.max(0, Math.round(v.recSteps))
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
    a.download = "grafik_perbandingan.png";
    a.click();
    showToast("Gambar grafik_perbandingan.png berhasil disimpan.");
}