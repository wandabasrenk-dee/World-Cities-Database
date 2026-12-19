const compareByPopAsc = (a, b) => a.pop - b.pop;
const compareByPopDesc = (a, b) => b.pop - a.pop;

const compareByNameAsc = (a, b) => (a.nameLower < b.nameLower ? -1 : a.nameLower > b.nameLower ? 1 : 0);
const compareByNameDesc = (a, b) => (a.nameLower > b.nameLower ? -1 : a.nameLower < b.nameLower ? 1 : 0);

const compareByCountryAsc = (a, b) => {
    if (a.countryLower !== b.countryLower) return a.countryLower < b.countryLower ? -1 : 1;
    return a.nameLower < b.nameLower ? -1 : a.nameLower > b.nameLower ? 1 : 0;
};

const compareByCountryDesc = (a, b) => {
    if (a.countryLower !== b.countryLower) return a.countryLower > b.countryLower ? -1 : 1;
    return a.nameLower > b.nameLower ? -1 : a.nameLower < b.nameLower ? 1 : 0;
};

function formatCoord(city) {
    if (city.lat === null || city.lng === null) return "-";
    return `${city.lat.toFixed(2)}, ${city.lng.toFixed(2)}`;
}

function parseCsvLine(line) {
    const cols = [];
    let cur = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
                cur += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (ch === "," && !inQuotes) {
            cols.push(cur.trim());
            cur = "";
        } else {
            cur += ch;
        }
    }
    cols.push(cur.trim());
    return cols;
}

function parseWorldCitiesCsv(text) {
    const lines = text.split(/\r?\n/);
    if (!lines.length) return [];

    const headers = parseCsvLine(lines[0].replace(/^\uFEFF/, "")).map(h => h.toLowerCase());
    const idxCity = Math.max(0, headers.indexOf("city"));
    const idxLat = headers.indexOf("lat");
    const idxLng = headers.indexOf("lng");
    const idxCountry = headers.indexOf("country");
    const idxPop = headers.indexOf("population");

    const parsed = [];
    for (let i = 1; i < lines.length; i++) {
        if (!lines[i] || !lines[i].trim()) continue;
        const cols = parseCsvLine(lines[i]);
        const name = cols[idxCity];
        if (!name) continue;

        const country = idxCountry >= 0 && cols[idxCountry] ? cols[idxCountry] : "-";
        const rawLat = idxLat >= 0 ? parseFloat(cols[idxLat]) : NaN;
        const rawLng = idxLng >= 0 ? parseFloat(cols[idxLng]) : NaN;

        parsed.push({
            name,
            nameLower: name.toLowerCase(),
            country,
            countryLower: country.toLowerCase(),
            lat: Number.isFinite(rawLat) ? rawLat : null,
            lng: Number.isFinite(rawLng) ? rawLng : null,
            pop: idxPop >= 0 ? parseInt(cols[idxPop], 10) || 0 : 0
        });
    }
    return parsed;
}

function filterCitiesByQuery(cities, query) {
    const q = query.trim().toLowerCase();
    if (!q) return cities.slice();
    return cities.filter(c => c.nameLower.includes(q) || c.countryLower.includes(q));
}

function createFallbackCities(count) {
    const samples = [
        { name: "Tokyo", country: "Japan", lat: 35.69, lng: 139.69, pop: 39105000 },
        { name: "Jakarta", country: "Indonesia", lat: -6.17, lng: 106.83, pop: 33756000 },
        { name: "Guangzhou", country: "China", lat: 23.13, lng: 113.26, pop: 26940000 },
        { name: "Mumbai", country: "India", lat: 19.08, lng: 72.88, pop: 24973000 },
        { name: "Shanghai", country: "China", lat: 31.23, lng: 121.47, pop: 24870895 },
        { name: "Mexico City", country: "Mexico", lat: 19.43, lng: -99.13, pop: 23146802 },
        { name: "São Paulo", country: "Brazil", lat: -23.55, lng: -46.63, pop: 23086000 },
        { name: "Seoul", country: "Korea, South", lat: 37.56, lng: 126.98, pop: 23016000 },
        { name: "Chongqing", country: "China", lat: 29.56, lng: 106.55, pop: 22251500 },
        { name: "Beijing", country: "China", lat: 39.90, lng: 116.41, pop: 21893095 },
        { name: "New York", country: "United States", lat: 40.71, lng: -74.01, pop: 18908608 },
        { name: "London", country: "United Kingdom", lat: 51.51, lng: -0.13, pop: 11262000 },
        { name: "Paris", country: "France", lat: 48.86, lng: 2.35, pop: 11060000 },
        { name: "Bangkok", country: "Thailand", lat: 13.76, lng: 100.50, pop: 10539000 },
        { name: "Singapore", country: "Singapore", lat: 1.35, lng: 103.82, pop: 5917600 },
        { name: "Purwokerto", country: "Indonesia", lat: -7.42, lng: 109.24, pop: 249618 }
    ];

    return Array.from({ length: count }, (_, i) => {
        const base = samples[i % samples.length];
        const suffix = i < samples.length ? "" : ` #${Math.floor(i / samples.length) + 1}`;
        const name = base.name + suffix;
        return {
            name,
            nameLower: name.toLowerCase(),
            country: base.country,
            countryLower: base.country.toLowerCase(),
            lat: base.lat,
            lng: base.lng,
            pop: Math.max(15000, base.pop - i * 47)
        };
    });
}

function buildInputCases(sourceCities, n) {
    const validPool = sourceCities.filter(c => c.pop > 0);
    const pool = validPool.length >= 10 ? validPool : sourceCities;

    const avgArr = Array.from({ length: n }, (_, i) => {
        const item = pool[(i * 7919) % pool.length];
        if (i < pool.length) return item;
        const name = `${item.name} #${Math.floor(i / pool.length) + 1}`;
        return {
            name,
            nameLower: name.toLowerCase(),
            country: item.country,
            countryLower: item.countryLower,
            lat: item.lat,
            lng: item.lng,
            pop: Math.max(100, item.pop - (i % 500))
        };
    });

    // Pengacakan deterministik Fisher-Yates (LCG) agar pengujian konsisten
    let seed = (n * 2654435761) >>> 0;
    for (let i = n - 1; i > 0; i--) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const j = seed % (i + 1);
        [avgArr[i], avgArr[j]] = [avgArr[j], avgArr[i]];
    }

    // Urutkan menaik memakai Merge Sort sendiri (tanpa .sort() bawaan)
    const sortedAsc = mergeSortRecursive(avgArr, compareByPopAsc).sorted;

    // Best Case: hampir terurut (~5% pasangan bertetangga ditukar tanpa tumpang tindih)
    const bestArr = sortedAsc.slice();
    const swapCount = Math.max(1, Math.round(n * 0.05));
    const step = Math.max(2, Math.floor(n / swapCount));
    for (let i = step; i < n; i += step) {
        [bestArr[i - 1], bestArr[i]] = [bestArr[i], bestArr[i - 1]];
    }

    // Worst Case: terurut terbalik (menurun saat uji ASC)
    const worstArr = sortedAsc.slice().reverse();

    return { bestArr, avgArr, worstArr };
}