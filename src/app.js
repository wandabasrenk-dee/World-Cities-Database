let baseCities = [];
let displayCities = [];
let isBenchmarkRunning = false;

const appSorter = new SorterContext(SORT_STRATEGIES.merge);

const SORT_MODES = {
    "pop-desc": { cmp: compareByPopDesc, label: "Populasi DESC (Terbesar)", field: "pop", dir: "▼" },
    "pop-asc": { cmp: compareByPopAsc, label: "Populasi ASC (Terkecil)", field: "pop", dir: "▲" },
    "name-asc": { cmp: compareByNameAsc, label: "Kota ASC (A–Z)", field: "name", dir: "▲" },
    "name-desc": { cmp: compareByNameDesc, label: "Kota DESC (Z–A)", field: "name", dir: "▼" },
    "country-asc": { cmp: compareByCountryAsc, label: "Negara ASC (A–Z)", field: "country", dir: "▲" },
    "country-desc": { cmp: compareByCountryDesc, label: "Negara DESC (Z–A)", field: "country", dir: "▼" }
};

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function showToast(message) {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "toast-item";
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(function () {
        toast.classList.add("show");
    });
    setTimeout(function () {
        toast.classList.remove("show");
        setTimeout(function () {
            toast.remove();
        }, 260);
    }, 3000);
}

function getLargestTestedN() {
    if (!resultCache.size) return null;
    return Math.max.apply(null, Array.from(resultCache.keys()));
}

function updateKpiDashboard(maxN) {
    const targetN = typeof maxN === "number" ? maxN : getLargestTestedN();
    if (!targetN) return;
    const row = resultCache.get(targetN);
    if (!row) return;

    const metrics = getCaseMetrics(row);
    const iterMs = metrics.iterMs;
    const recMs = metrics.recMs;
    const iterSteps = metrics.iterSteps;
    const recSteps = metrics.recSteps;
    const modeLabel = activeCaseMode === "best" ? "Best" : (activeCaseMode === "worst" ? "Worst" : "Avg");

    if (iterMs >= 0 && recMs >= 0) {
        const iterFaster = iterMs <= recMs;
        const winnerName = iterFaster ? "Insertion (Iter)" : "Merge (Rec)";
        const fastest = Math.min(iterMs, recMs);
        const slowest = Math.max(0.0001, Math.max(iterMs, recMs));
        const pctDiff = ((slowest - fastest) / slowest) * 100;

        document.getElementById("kpiFastestMethod").textContent = winnerName;
        document.getElementById("kpiFastestSub").textContent =
            fastest.toFixed(3) + " ms (" + modeLabel + ", unggul " + pctDiff.toFixed(1) + "%)";
    } else if (iterMs >= 0) {
        document.getElementById("kpiFastestMethod").textContent = "Insertion (Iter)";
        document.getElementById("kpiFastestSub").textContent =
            iterMs.toFixed(3) + " ms (" + modeLabel + " Case)";
    } else if (recMs >= 0) {
        document.getElementById("kpiFastestMethod").textContent = "Merge (Rec)";
        document.getElementById("kpiFastestSub").textContent =
            recMs.toFixed(3) + " ms (" + modeLabel + " Case)";
    }

    const iterTxt = iterSteps >= 0 ? Math.round(iterSteps).toLocaleString("en-US") : "-";
    const recTxt = recSteps >= 0 ? Math.round(recSteps).toLocaleString("en-US") : "-";
    document.getElementById("kpiComparisons").textContent = iterTxt + " / " + recTxt;
    document.getElementById("kpiComparisonsSub").textContent =
        modeLabel + " Case pada N = " + targetN.toLocaleString("en-US") + " (Iter / Rec)";

    const depth = Math.ceil(Math.log2(Math.max(2, targetN)));
    document.getElementById("kpiStackDepth").textContent = "O(1) vs " + depth + " lvl";
    document.getElementById("kpiStackSub").textContent =
        "Iteratif tanpa stack | Rekursif " + depth + " tumpukan";
}

function updateSortIndicators(modeKey) {
    document.getElementById("sortIndName").textContent = "";
    document.getElementById("sortIndCountry").textContent = "";
    document.getElementById("sortIndPop").textContent = "";

    const cfg = SORT_MODES[modeKey || ""];
    if (!cfg) return;
    if (cfg.field === "name") document.getElementById("sortIndName").textContent = cfg.dir;
    if (cfg.field === "country") document.getElementById("sortIndCountry").textContent = cfg.dir;
    if (cfg.field === "pop") document.getElementById("sortIndPop").textContent = cfg.dir;
}

function updateDatasetHeader(query) {
    const isFiltered = (query || "").trim().length > 0;
    const badge = document.getElementById("filterBadge");
    if (badge) badge.classList.toggle("hidden", !isFiltered);

    if (isFiltered) {
        document.getElementById("datasetTitle").textContent =
            "Dataset Kota (" + displayCities.length.toLocaleString("en-US") + " / " + baseCities.length.toLocaleString("en-US") + ")";
    } else {
        document.getElementById("datasetTitle").textContent =
            "Dataset Kota (" + displayCities.length.toLocaleString("en-US") + ")";
    }
}

function renderDatasetSlice() {
    const limit = Math.min(displayCities.length, 250);
    const tbody = document.getElementById("datasetTbody");

    if (!displayCities.length) {
        tbody.innerHTML = '<tr><td colspan="5" style="padding: 18px; color: var(--text-muted);">Tidak ada kota atau negara yang cocok.</td></tr>';
        return;
    }

    const rows = [];
    for (let idx = 0; idx < limit; idx++) {
        const c = displayCities[idx];
        const popText = c.pop > 0 ? c.pop.toLocaleString("en-US") : "-";
        rows.push(
            "<tr>" +
                "<td>" + (idx + 1) + "</td>" +
                '<td title="' + escapeHtml(c.name) + '">' + escapeHtml(c.name) + "</td>" +
                '<td title="' + escapeHtml(c.country) + '">' + escapeHtml(c.country) + "</td>" +
                "<td>" + formatCoord(c) + "</td>" +
                "<td>" + popText + "</td>" +
            "</tr>"
        );
    }
    tbody.innerHTML = rows.join("");
}

function setDataset(cities, label) {
    baseCities = cities;
    displayCities = cities.slice();

    document.getElementById("txtSearchDataset").value = "";
    document.getElementById("btnClearSearch").classList.add("hidden");
    updateDatasetHeader("");
    updateSortIndicators("");

    document.getElementById("headerSubtitle").textContent =
        "Studi Kasus No. 62 | Insertion Sort (Iteratif) vs Merge Sort (Rekursif) | " +
        label + ": " + baseCities.length.toLocaleString("en-US") + " kota";

    document.getElementById("kpiTotalCities").textContent = baseCities.length.toLocaleString("en-US");

    renderDatasetSlice();
    if (typeof resetVisualizer === "function") {
        resetVisualizer(baseCities);
    }
}

function executeSearchAndSort(notify) {
    const shouldNotify = notify !== false;
    if (!baseCities.length) return;

    const query = document.getElementById("txtSearchDataset").value;
    const modeKey = document.getElementById("selectSortBy").value;
    const algoKey = document.getElementById("selectAlgorithm").value;
    const sortCfg = SORT_MODES[modeKey] || SORT_MODES["pop-desc"];
    const strategy = SORT_STRATEGIES[algoKey] || SORT_STRATEGIES.merge;

    const filtered = filterCitiesByQuery(baseCities, query);
    updateDatasetHeader(query);
    updateSortIndicators(modeKey);

    if (!filtered.length) {
        displayCities = [];
        renderDatasetSlice();
        document.getElementById("demoResultBox").textContent =
            'Tidak ditemukan kota atau negara yang cocok dengan "' + query.trim() + '".';
        return;
    }

    if (strategy.id === "insertion" && filtered.length > 5000 && shouldNotify) {
        showToast("Insertion Sort pada >5.000 baris membutuhkan waktu lebih lama.");
    }

    appSorter.setStrategy(strategy);
    const t0 = performance.now();
    const res = appSorter.sort(filtered, sortCfg.cmp);
    const elapsedMs = (performance.now() - t0).toFixed(4);

    displayCities = res.sorted;
    renderDatasetSlice();
    document.getElementById("tableViewport").scrollTop = 0;

    const scopeInfo = query.trim()
        ? 'Filter "' + query.trim() + '" (' + displayCities.length.toLocaleString("en-US") + " kota)"
        : displayCities.length.toLocaleString("en-US") + " kota";

    const topParts = [];
    const topLimit = Math.min(3, displayCities.length);
    for (let idx = 0; idx < topLimit; idx++) {
        const c = displayCities[idx];
        topParts.push((idx + 1) + ". " + c.name + " (" + formatCoord(c) + ") — " + c.pop.toLocaleString("en-US"));
    }

    document.getElementById("demoResultBox").textContent =
        "Strategi: " + strategy.label + " | " + sortCfg.label + "\n" +
        "Data    : " + scopeInfo + " | " + elapsedMs + " ms | " + res.comparisons.toLocaleString("en-US") + " banding\n" +
        "---------------------------------------------\n" +
        topParts.join("\n");

    if (shouldNotify) {
        showToast(strategy.shortLabel + ": " + elapsedMs + " ms (" + res.comparisons.toLocaleString("en-US") + " banding).");
    }
}

function getValidatedInputs() {
    const rawText = document.getElementById("txtInputSize").value.trim();
    const k = parseInt(document.getElementById("txtLoopK").value, 10);

    if (isNaN(k) || k < 1 || k > 1000) {
        showToast("K (Loop) harus antara 1 hingga 1.000.");
        return null;
    }

    if (!rawText) {
        showToast("Masukkan Input Size (N), contoh: 1000.");
        return null;
    }

    const normalized = /^\d{1,3}(\.\d{3})+$/.test(rawText)
        ? rawText.replace(/\./g, "")
        : rawText;

    const tokens = normalized.split(/[\s,;]+/).filter(Boolean);
    const parsed = [];
    for (let i = 0; i < tokens.length; i++) {
        const cleaned = tokens[i].replace(/^\d{1,3}(\.\d{3})+$/, function (m) {
            return m.replace(/\./g, "");
        });
        const num = parseInt(cleaned, 10);
        if (!isNaN(num)) parsed.push(num);
    }

    if (!parsed.length) {
        showToast("Input Size (N) tidak valid. Masukkan angka 10 s.d. 10.000.");
        return null;
    }

    let sizes = parsed;
    if (parsed.length === 1) {
        const target = parsed[0];
        if (target < 10 || target > 10000) {
            showToast("Input Size (N) harus antara 10 hingga 10.000.");
            return null;
        }
        const ratios = [0.1, 0.2, 0.4, 0.6, 0.8, 1.0];
        sizes = [];
        for (let r = 0; r < ratios.length; r++) {
            sizes.push(Math.max(1, Math.round(target * ratios[r])));
        }
    } else {
        for (let i = 0; i < parsed.length; i++) {
            if (parsed[i] < 5 || parsed[i] > 10000) {
                showToast("Setiap ukuran data (N) harus antara 5 hingga 10.000.");
                return null;
            }
        }
    }

    const sorted = mergeSortRecursive(sizes, function (a, b) {
        return a - b;
    }).sorted;

    const uniqueSizes = [];
    for (let i = 0; i < sorted.length; i++) {
        if (i === 0 || sorted[i] !== sorted[i - 1]) {
            uniqueSizes.push(sorted[i]);
        }
    }

    for (let i = 0; i < uniqueSizes.length; i++) {
        if (uniqueSizes[i] > 3000) {
            showToast("Catatan: N > 3.000 pada Insertion Sort O(n^2) membutuhkan waktu lebih lama.");
            break;
        }
    }

    return { sizes: uniqueSizes, k: k };
}

function setButtonsDisabled(disabled, labelText) {
    isBenchmarkRunning = disabled;
    const btnStart = document.getElementById("btnStartComparison");
    btnStart.disabled = disabled;
    btnStart.textContent = labelText || "Start Comparison";
    document.getElementById("btnRunIter").disabled = disabled;
    document.getElementById("btnRunRec").disabled = disabled;
}

function switchMainTab(tabName) {
    const isBench = tabName === "benchmark";
    const isVis = tabName === "visualizer";
    const isAdr = tabName === "adr";

    document.getElementById("tabBtnBenchmark").classList.toggle("active", isBench);
    document.getElementById("tabBtnVisualizer").classList.toggle("active", isVis);
    document.getElementById("tabBtnAdr").classList.toggle("active", isAdr);

    document.getElementById("viewBenchmark").classList.toggle("hidden", !isBench);
    document.getElementById("viewVisualizer").classList.toggle("hidden", !isVis);
    document.getElementById("viewAdr").classList.toggle("hidden", !isAdr);
    document.getElementById("caseSwitchGroup").classList.toggle("hidden", !isBench);

    if (isVis && typeof renderVisualizerFrame === "function") {
        stopVisualizerPlayback();
        renderVisualizerFrame();
    } else if (!isVis && typeof stopVisualizerPlayback === "function") {
        stopVisualizerPlayback();
    }
}

function updateSummaryFooter(maxN, k, modeTitle) {
    const row = resultCache.get(maxN);
    if (!row) return;

    function fmt(v) {
        return v >= 0 ? v.toFixed(4) + " ms" : "-";
    }

    if (modeTitle === "Iterative") {
        document.getElementById("summaryFooter").textContent =
            "Iterative | N = " + maxN.toLocaleString("en-US") + ", K = " + k +
            " | Best: " + fmt(row.iterBestMs) + " | Avg: " + fmt(row.iterAvgMs) + " | Worst: " + fmt(row.iterWorstMs);
    } else if (modeTitle === "Recursive") {
        document.getElementById("summaryFooter").textContent =
            "Recursive | N = " + maxN.toLocaleString("en-US") + ", K = " + k +
            " | Best: " + fmt(row.recBestMs) + " | Avg: " + fmt(row.recAvgMs) + " | Worst: " + fmt(row.recWorstMs);
    } else {
        const m = getCaseMetrics(row);
        const modeText = activeCaseMode === "best" ? "Best" : (activeCaseMode === "worst" ? "Worst" : "Avg");
        document.getElementById("summaryFooter").textContent =
            modeText + " Case | N = " + maxN.toLocaleString("en-US") + ", K = " + k +
            " | Iter (Ins): " + fmt(m.iterMs) + " | Rec (Merge): " + fmt(m.recMs);
    }
}

async function runSeries(runIter, runRec, clearFirst, modeTitle) {
    if (isBenchmarkRunning) return;
    const inp = getValidatedInputs();
    if (!inp) return;

    switchMainTab("benchmark");
    if (clearFirst) clearBenchmarkData();

    setButtonsDisabled(true, "Menghitung (0/" + inp.sizes.length + ")...");
    document.getElementById("recordsTitle").textContent = "Records of Execution Time (K = " + inp.k + ")";

    try {
        for (let i = 0; i < inp.sizes.length; i++) {
            const n = inp.sizes[i];
            document.getElementById("btnStartComparison").textContent =
                "Menghitung (" + (i + 1) + "/" + inp.sizes.length + ")...";
            document.getElementById("summaryFooter").textContent =
                "Menguji " + modeTitle + " pada N = " + n.toLocaleString("en-US") + " (" + inp.k + "x loop)...";
            await yieldToBrowser();

            await runBenchmark(baseCities, n, inp.k, runIter, runRec);
            refreshChartsAndTable();
        }

        const maxN = inp.sizes[inp.sizes.length - 1];
        updateKpiDashboard(maxN);
        updateSummaryFooter(maxN, inp.k, modeTitle);
        showToast("Pengujian selesai (" + inp.sizes.length + " titik ukuran, K = " + inp.k + ").");
    } finally {
        setButtonsDisabled(false, "Start Comparison");
    }
}

function bindEvents() {
    document.getElementById("btnStartComparison").addEventListener("click", function () {
        runSeries(true, true, true, "Iterative & Recursive");
    });

    document.getElementById("btnRunIter").addEventListener("click", function () {
        runSeries(true, false, false, "Iterative");
    });

    document.getElementById("btnRunRec").addEventListener("click", function () {
        runSeries(false, true, false, "Recursive");
    });

    document.getElementById("txtInputSize").addEventListener("keydown", function (e) {
        if (e.key === "Enter") runSeries(true, true, true, "Iterative & Recursive");
    });

    document.getElementById("txtLoopK").addEventListener("keydown", function (e) {
        if (e.key === "Enter") runSeries(true, true, true, "Iterative & Recursive");
    });

    document.querySelectorAll(".preset-chip").forEach(function (btn) {
        btn.addEventListener("click", function () {
            const targetInput = document.getElementById(btn.dataset.target);
            if (targetInput) targetInput.value = btn.dataset.val;
        });
    });

    document.getElementById("btnResetChart").addEventListener("click", function () {
        if (isBenchmarkRunning) return;
        clearBenchmarkData();
        document.getElementById("kpiFastestMethod").textContent = "-";
        document.getElementById("kpiFastestSub").textContent = "Menunggu pengujian";
        document.getElementById("kpiComparisons").textContent = "-";
        document.getElementById("kpiComparisonsSub").textContent = "Iteratif / Rekursif";
        document.getElementById("kpiStackDepth").textContent = "O(1) vs O(log n)";
        document.getElementById("kpiStackSub").textContent = "Iteratif tanpa stack | Rekursif O(log n)";
        document.getElementById("summaryFooter").textContent = "Grafik direset.";
        showToast("Grafik dan tabel benchmark berhasil direset.");
    });

    document.querySelectorAll("#caseSwitchGroup .switch-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
            document.querySelectorAll("#caseSwitchGroup .switch-btn").forEach(function (b) {
                b.classList.remove("active");
            });
            btn.classList.add("active");
            setChartCaseMode(btn.dataset.mode);
            const maxN = getLargestTestedN();
            if (maxN) {
                updateKpiDashboard(maxN);
                const kVal = parseInt(document.getElementById("txtLoopK").value, 10) || 50;
                updateSummaryFooter(maxN, kVal, "Iterative & Recursive");
            }
        });
    });

    document.getElementById("tabBtnBenchmark").addEventListener("click", function () {
        switchMainTab("benchmark");
    });
    document.getElementById("tabBtnVisualizer").addEventListener("click", function () {
        switchMainTab("visualizer");
    });
    document.getElementById("tabBtnAdr").addEventListener("click", function () {
        switchMainTab("adr");
    });

    if (typeof toggleVisualizerPlay === "function") {
        document.getElementById("btnVisPlay").addEventListener("click", toggleVisualizerPlay);
        document.getElementById("btnVisStep").addEventListener("click", stepVisualizerOnce);
        document.getElementById("btnVisReset").addEventListener("click", function () {
            resetVisualizer(baseCities);
        });
        document.getElementById("visSizeSelect").addEventListener("change", function () {
            resetVisualizer(baseCities);
        });
        document.getElementById("visSpeedRange").addEventListener("input", function (e) {
            document.getElementById("visSpeedLabel").textContent = e.target.value + "x";
        });
    }

    const txtSearch = document.getElementById("txtSearchDataset");
    const btnClear = document.getElementById("btnClearSearch");
    const selectSort = document.getElementById("selectSortBy");
    const selectAlgo = document.getElementById("selectAlgorithm");

    txtSearch.addEventListener("input", function () {
        btnClear.classList.toggle("hidden", !txtSearch.value.trim());
        executeSearchAndSort(false);
    });

    txtSearch.addEventListener("keydown", function (e) {
        if (e.key === "Enter") executeSearchAndSort(true);
    });

    btnClear.addEventListener("click", function () {
        txtSearch.value = "";
        btnClear.classList.add("hidden");
        executeSearchAndSort(false);
    });

    selectSort.addEventListener("change", function () {
        executeSearchAndSort(true);
    });
    selectAlgo.addEventListener("change", function () {
        executeSearchAndSort(true);
    });
    document.getElementById("btnSortDemo").addEventListener("click", function () {
        executeSearchAndSort(true);
    });

    document.querySelectorAll(".sortable-th").forEach(function (th) {
        th.addEventListener("click", function () {
            const field = th.dataset.field;
            const current = selectSort.value;
            selectSort.value = current === field + "-asc" ? field + "-desc" : field + "-asc";
            executeSearchAndSort(true);
        });
    });

    document.getElementById("btnResetOrder").addEventListener("click", function () {
        txtSearch.value = "";
        btnClear.classList.add("hidden");
        selectSort.value = "pop-desc";
        displayCities = baseCities.slice();
        updateDatasetHeader("");
        updateSortIndicators("");
        renderDatasetSlice();
        document.getElementById("tableViewport").scrollTop = 0;
        document.getElementById("demoResultBox").textContent =
            "Pencarian dihapus dan urutan dataset dikembalikan ke kondisi awal CSV.";
        showToast("Dataset dikembalikan ke urutan awal.");
    });

    document.getElementById("btnThemeToggle").addEventListener("click", function (e) {
        const isDark = document.body.classList.toggle("dark-theme");
        e.target.textContent = isDark ? "Mode Terang" : "Mode Gelap";
        updateChartTheme(isDark);
    });

    document.getElementById("btnExportCsv").addEventListener("click", exportBenchmarkCsv);
    document.getElementById("btnExportPng").addEventListener("click", exportChartsPng);

    document.getElementById("csvFileInput").addEventListener("change", function (e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (ev) {
            const parsed = parseWorldCitiesCsv(ev.target.result);
            if (parsed.length) {
                setDataset(parsed, "File (" + file.name + ")");
                showToast("Memuat " + parsed.length.toLocaleString("en-US") + " kota dari " + file.name + ".");
            }
        };
        reader.readAsText(file);
    });
}

async function initApp() {
    let loaded = false;
    try {
        const resp = await fetch("worldcities.csv");
        if (resp.ok) {
            const parsed = parseWorldCitiesCsv(await resp.text());
            if (parsed.length) {
                setDataset(parsed, "Dataset CSV");
                loaded = true;
            }
        }
    } catch (e) {}

    if (!loaded) {
        setDataset(createFallbackCities(50250), "Dataset Simulasi");
    }

    initBenchmarkCharts();
    bindEvents();
}

initApp();