let baseCities = [];
let displayCities = [];
let isBenchmarkRunning = false;

function showToast(message) {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "toast-item";
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("show"));
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 260);
    }, 2800);
}

function animateCounter(el, targetVal, formatter, duration = 450) {
    if (!el) return;
    const startTime = performance.now();
    function tick(now) {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = formatter(targetVal * eased);
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = formatter(targetVal);
    }
    requestAnimationFrame(tick);
}

function getLargestTestedN() {
    if (!resultCache.size) return null;
    return Math.max(...resultCache.keys());
}

function updateKpiDashboard(maxN = getLargestTestedN()) {
    if (!maxN) return;
    const row = resultCache.get(maxN);
    if (!row) return;

    const { iterMs, recMs, iterSteps, recSteps } = getCaseMetrics(row);
    const modeLabel = activeCaseMode === "best" ? "Best" : activeCaseMode === "worst" ? "Worst" : "Avg";

    if (iterMs >= 0 && recMs >= 0) {
        const iterFaster = iterMs <= recMs;
        const winnerName = iterFaster ? "Iterative" : "Recursive";
        const diffPct = Math.abs(((recMs - iterMs) / Math.max(0.0001, Math.max(iterMs, recMs))) * 100);

        document.getElementById("kpiFastestMethod").textContent = winnerName;
        document.getElementById("kpiFastestSub").textContent =
            `${Math.min(iterMs, recMs).toFixed(3)} ms (${modeLabel}, unggul ${diffPct.toFixed(1)}%)`;
    } else if (iterMs >= 0) {
        document.getElementById("kpiFastestMethod").textContent = "Iterative";
        document.getElementById("kpiFastestSub").textContent = `${iterMs.toFixed(3)} ms (${modeLabel} Case)`;
    } else if (recMs >= 0) {
        document.getElementById("kpiFastestMethod").textContent = "Recursive";
        document.getElementById("kpiFastestSub").textContent = `${recMs.toFixed(3)} ms (${modeLabel} Case)`;
    }

    const activeSteps = Math.max(iterSteps, recSteps);
    if (activeSteps > 0) {
        animateCounter(
            document.getElementById("kpiComparisons"),
            activeSteps,
            val => Math.round(val).toLocaleString("en-US")
        );
        document.getElementById("kpiComparisonsSub").textContent =
            `${modeLabel} Case pada N = ${maxN.toLocaleString("en-US")}`;
    }

    const depth = Math.ceil(Math.log2(Math.max(2, maxN)));
    document.getElementById("kpiStackDepth").textContent = `O(1) vs ${depth} lvl`;
    document.getElementById("kpiStackSub").textContent = `Iteratif tanpa stack | Rekursif ${depth} tumpukan`;
}

function updateDatasetHeader(query = "") {
    const isFiltered = query.trim().length > 0;
    const badge = document.getElementById("filterBadge");
    if (badge) badge.classList.toggle("hidden", !isFiltered);

    if (isFiltered) {
        document.getElementById("datasetTitle").textContent =
            `Dataset Kota (${displayCities.length.toLocaleString("en-US")} / ${baseCities.length.toLocaleString("en-US")})`;
    } else {
        document.getElementById("datasetTitle").textContent =
            `Dataset Kota (${displayCities.length.toLocaleString("en-US")})`;
    }
}

function renderDatasetSlice(centerIndex = 0, highlightIndex = -1) {
    const start = Math.max(0, centerIndex - 60);
    const end = Math.min(displayCities.length, start + 250);
    const tbody = document.getElementById("datasetTbody");

    if (!displayCities.length) {
        tbody.innerHTML = `<tr><td colspan="4" style="padding: 18px; color: var(--text-muted);">Tidak ada kota atau negara yang cocok.</td></tr>`;
        return;
    }

    tbody.innerHTML = displayCities.slice(start, end).map((c, offset) => {
        const realIdx = start + offset;
        const cls = realIdx === highlightIndex ? ' class="highlight-row"' : "";
        return `<tr id="city-row-${realIdx}"${cls}>
            <td>${realIdx + 1}</td>
            <td title="${c.name}">${c.name}</td>
            <td title="${c.country}">${c.country}</td>
            <td>${c.pop > 0 ? c.pop.toLocaleString("en-US") : "-"}</td>
        </tr>`;
    }).join("");

    if (highlightIndex !== -1) {
        const targetEl = document.getElementById(`city-row-${highlightIndex}`);
        if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
}

function setDataset(cities, label) {
    baseCities = cities;
    displayCities = cities.slice();

    const inputN = document.getElementById("txtInputN");
    if (inputN) {
        inputN.max = baseCities.length;
    }

    document.getElementById("txtSearchDataset").value = "";
    document.getElementById("btnClearSearch").classList.add("hidden");
    updateDatasetHeader("");

    document.getElementById("headerSubtitle").textContent =
        `Studi Kasus No. 61 | Merge Sort Iteratif vs Rekursif | ${label}: ${baseCities.length.toLocaleString("en-US")} kota`;

    animateCounter(
        document.getElementById("kpiTotalCities"),
        baseCities.length,
        val => Math.round(val).toLocaleString("en-US")
    );

    renderDatasetSlice(0, -1);
    if (typeof resetVisualizer === "function") {
        resetVisualizer(baseCities);
    }
}

function executeSearchAndSort(notify = true) {
    if (!baseCities.length) return;

    const query = document.getElementById("txtSearchDataset").value;
    const mode = document.getElementById("selectSortBy").value;
    const [field, dir] = mode.split("-");
    const mul = dir === "desc" ? -1 : 1;
    const cmp = (a, b) => {
        if (field === "pop") {
            return (a.pop - b.pop) * mul;
        }
        if (field === "country") {
            return a.country.localeCompare(b.country) * mul;
        }
        return a.name.localeCompare(b.name) * mul;
    };

    const filtered = filterCitiesByQuery(baseCities, query);
    updateDatasetHeader(query);

    if (!filtered.length) {
        displayCities = [];
        renderDatasetSlice(0, -1);
        document.getElementById("demoResultBox").textContent =
            `Tidak ditemukan kota atau negara yang cocok dengan "${query.trim()}".`;
        return;
    }

    const t0 = performance.now();
    const resIter = mergeSortIterative(filtered, cmp);
    const msIter = (performance.now() - t0).toFixed(4);

    const t1 = performance.now();
    const resRec = mergeSortRecursive(filtered, cmp);
    const msRec = (performance.now() - t1).toFixed(4);

    displayCities = resIter.sorted;
    renderDatasetSlice(0, -1);
    document.getElementById("tableViewport").scrollTop = 0;

    const filterInfo = query.trim()
        ? `Filter "${query.trim()}" (${displayCities.length.toLocaleString("en-US")} hasil):`
        : `Urutkan seluruh ${displayCities.length.toLocaleString("en-US")} kota:`;

    const topLines = displayCities.slice(0, 3).map((c, idx) =>
        `${idx + 1}. ${c.name} — ${c.country} (${c.pop.toLocaleString("en-US")})`
    ).join("\n");

    document.getElementById("demoResultBox").textContent =
        `${filterInfo}\n`
        + `Iterative : ${msIter} ms (${resIter.comparisons.toLocaleString("en-US")} langkah)\n`
        + `Recursive : ${msRec} ms (${resRec.comparisons.toLocaleString("en-US")} langkah)\n`
        + `-------------------------------------\n`
        + `${topLines}`;

    if (notify) {
        showToast(`Menampilkan ${displayCities.length.toLocaleString("en-US")} data kota terurut.`);
    }
}

function getValidatedInputs() {
    const n = parseInt(document.getElementById("txtInputN").value, 10);
    const k = parseInt(document.getElementById("txtLoopK").value, 10);
    const maxN = baseCities.length || 50250;

    if (isNaN(n) || n < 5) {
        showToast("Input Size (N) minimal 5.");
        return null;
    }
    if (n > maxN) {
        showToast(`Error: Input Size (${n.toLocaleString("id-ID")}) melebihi total dataset (${maxN.toLocaleString("id-ID")} data).`);
        return null;
    }
    if (isNaN(k) || k < 1 || k > 10000) {
        showToast("K (Loop) harus antara 1 hingga 10.000.");
        return null;
    }
    return { n, k };
}

function setButtonsDisabled(disabled, labelText = "Start Comparison") {
    isBenchmarkRunning = disabled;
    const btnStart = document.getElementById("btnStartComparison");
    btnStart.disabled = disabled;
    btnStart.textContent = labelText;
    document.getElementById("btnRunIter").disabled = disabled;
    document.getElementById("btnRunRec").disabled = disabled;
}

function switchMainTab(tabName) {
    const isBench = tabName === "benchmark";
    document.getElementById("tabBtnBenchmark").classList.toggle("active", isBench);
    document.getElementById("tabBtnVisualizer").classList.toggle("active", !isBench);
    document.getElementById("viewBenchmark").classList.toggle("hidden", !isBench);
    document.getElementById("viewVisualizer").classList.toggle("hidden", isBench);
    document.getElementById("caseSwitchGroup").classList.toggle("hidden", !isBench);

    if (!isBench && typeof renderVisualizerFrame === "function") {
        stopVisualizerPlayback();
        renderVisualizerFrame();
    }
}

async function handleFullComparison() {
    if (isBenchmarkRunning) return;
    const inp = getValidatedInputs();
    if (!inp) return;

    switchMainTab("benchmark");
    setButtonsDisabled(true, "Menghitung (0/5)...");
    clearBenchmarkData();
    document.getElementById("recordsTitle").textContent = `Records of Execution Time (K = ${inp.k})`;

    try {
        for (let step = 1; step <= 5; step++) {
            const n = Math.max(step, Math.floor((inp.n * step) / 5));
            document.getElementById("btnStartComparison").textContent = `Menghitung (${step}/5)...`;
            document.getElementById("summaryFooter").textContent =
                `Sedang menguji N = ${n.toLocaleString("en-US")} (${inp.k}x loop)...`;
            await yieldToBrowser();

            await runBenchmark(baseCities, n, inp.k, true, true);
            refreshChartsAndTable();
        }

        updateKpiDashboard(inp.n);
        const last = resultCache.get(inp.n);
        document.getElementById("summaryFooter").textContent =
            `N = ${inp.n.toLocaleString("en-US")}, K = ${inp.k} | Avg Iter: ${last.iterAvgMs.toFixed(4)} ms | Avg Rec: ${last.recAvgMs.toFixed(4)} ms | Langkah Avg: ${Math.round(last.iterAvgSteps).toLocaleString("en-US")}`;
        showToast(`Pengujian selesai untuk N = ${inp.n.toLocaleString("en-US")} (${inp.k}x loop).`);
    } finally {
        setButtonsDisabled(false, "Start Comparison");
    }
}

function bindEvents() {
    document.getElementById("btnStartComparison").addEventListener("click", handleFullComparison);

    document.getElementById("txtInputN").addEventListener("keydown", e => {
        if (e.key === "Enter") handleFullComparison();
    });

    document.getElementById("txtLoopK").addEventListener("keydown", e => {
        if (e.key === "Enter") handleFullComparison();
    });

    document.querySelectorAll(".preset-chip").forEach(btn => {
        btn.addEventListener("click", () => {
            const targetInput = document.getElementById(btn.dataset.target);
            if (targetInput) targetInput.value = btn.dataset.val;
        });
    });

    document.getElementById("btnRunIter").addEventListener("click", async () => {
        if (isBenchmarkRunning) return;
        const inp = getValidatedInputs();
        if (!inp) return;
        switchMainTab("benchmark");
        setButtonsDisabled(true, "Menjalankan Iterative...");
        try {
            document.getElementById("recordsTitle").textContent = `Records of Execution Time (K = ${inp.k})`;
            const row = await runBenchmark(baseCities, inp.n, inp.k, true, false);
            refreshChartsAndTable();
            updateKpiDashboard(inp.n);
            document.getElementById("summaryFooter").textContent =
                `Iterative | N = ${inp.n.toLocaleString("en-US")}, K = ${inp.k} | Best: ${row.iterBestMs.toFixed(4)} ms | Avg: ${row.iterAvgMs.toFixed(4)} ms | Worst: ${row.iterWorstMs.toFixed(4)} ms`;
        } finally {
            setButtonsDisabled(false, "Start Comparison");
        }
    });

    document.getElementById("btnRunRec").addEventListener("click", async () => {
        if (isBenchmarkRunning) return;
        const inp = getValidatedInputs();
        if (!inp) return;
        switchMainTab("benchmark");
        setButtonsDisabled(true, "Menjalankan Recursive...");
        try {
            document.getElementById("recordsTitle").textContent = `Records of Execution Time (K = ${inp.k})`;
            const row = await runBenchmark(baseCities, inp.n, inp.k, false, true);
            refreshChartsAndTable();
            updateKpiDashboard(inp.n);
            document.getElementById("summaryFooter").textContent =
                `Recursive | N = ${inp.n.toLocaleString("en-US")}, K = ${inp.k} | Best: ${row.recBestMs.toFixed(4)} ms | Avg: ${row.recAvgMs.toFixed(4)} ms | Worst: ${row.recWorstMs.toFixed(4)} ms`;
        } finally {
            setButtonsDisabled(false, "Start Comparison");
        }
    });

    document.getElementById("btnResetChart").addEventListener("click", () => {
        if (isBenchmarkRunning) return;
        clearBenchmarkData();
        document.getElementById("kpiFastestMethod").textContent = "-";
        document.getElementById("kpiFastestSub").textContent = "Menunggu pengujian";
        document.getElementById("kpiComparisons").textContent = "-";
        document.getElementById("kpiComparisonsSub").textContent = "Kompleksitas Θ(n log n)";
        document.getElementById("kpiStackDepth").textContent = "O(1) vs O(log n)";
        document.getElementById("kpiStackSub").textContent = "Memori tumpukan fungsi";
        document.getElementById("summaryFooter").textContent = "Grafik direset.";
        showToast("Grafik dan tabel benchmark berhasil direset.");
    });

    document.querySelectorAll("#caseSwitchGroup .switch-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll("#caseSwitchGroup .switch-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            setChartCaseMode(btn.dataset.mode);
            updateKpiDashboard();
        });
    });

    document.getElementById("tabBtnBenchmark").addEventListener("click", () => switchMainTab("benchmark"));
    document.getElementById("tabBtnVisualizer").addEventListener("click", () => switchMainTab("visualizer"));

    if (typeof toggleVisualizerPlay === "function") {
        document.getElementById("btnVisPlay").addEventListener("click", toggleVisualizerPlay);
        document.getElementById("btnVisStep").addEventListener("click", stepVisualizerOnce);
        document.getElementById("btnVisReset").addEventListener("click", () => resetVisualizer(baseCities));
        document.getElementById("visSizeSelect").addEventListener("change", () => resetVisualizer(baseCities));
        document.getElementById("visSpeedRange").addEventListener("input", e => {
            document.getElementById("visSpeedLabel").textContent = `${e.target.value}x`;
        });
    }

    const txtSearch = document.getElementById("txtSearchDataset");
    const btnClear = document.getElementById("btnClearSearch");

    txtSearch.addEventListener("input", () => {
        btnClear.classList.toggle("hidden", !txtSearch.value.trim());
        executeSearchAndSort(false);
    });

    txtSearch.addEventListener("keydown", e => {
        if (e.key === "Enter") executeSearchAndSort(true);
    });

    btnClear.addEventListener("click", () => {
        txtSearch.value = "";
        btnClear.classList.add("hidden");
        executeSearchAndSort(false);
    });

    document.getElementById("btnSortDemo").addEventListener("click", () => executeSearchAndSort(true));

    document.getElementById("btnResetOrder").addEventListener("click", () => {
        txtSearch.value = "";
        btnClear.classList.add("hidden");
        displayCities = baseCities.slice();
        updateDatasetHeader("");
        renderDatasetSlice(0, -1);
        document.getElementById("tableViewport").scrollTop = 0;
        document.getElementById("demoResultBox").textContent =
            "Pencarian dihapus dan urutan dataset dikembalikan ke kondisi awal CSV.";
        showToast("Dataset dikembalikan ke urutan awal.");
    });

    document.getElementById("btnThemeToggle").addEventListener("click", e => {
        const isDark = document.body.classList.toggle("dark-theme");
        e.target.textContent = isDark ? "Mode Terang" : "Mode Gelap";
        updateChartTheme(isDark);
    });

    document.getElementById("btnExportCsv").addEventListener("click", exportBenchmarkCsv);
    document.getElementById("btnExportPng").addEventListener("click", exportChartsPng);

    document.getElementById("csvFileInput").addEventListener("change", e => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            const parsed = parseWorldCitiesCsv(ev.target.result);
            if (parsed.length) {
                setDataset(parsed, `File (${file.name})`);
                showToast(`Memuat ${parsed.length.toLocaleString("en-US")} kota dari ${file.name}.`);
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