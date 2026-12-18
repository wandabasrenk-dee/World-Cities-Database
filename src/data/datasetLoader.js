const compareByNameAsc = (a, b) => (a.nameLower < b.nameLower ? -1 : a.nameLower > b.nameLower ? 1 : 0);
const compareByNameDesc = (a, b) => (a.nameLower > b.nameLower ? -1 : a.nameLower < b.nameLower ? 1 : 0);
const compareByName = compareByNameAsc;

const compareByPopAsc = (a, b) => a.pop - b.pop;
const compareByPopDesc = (a, b) => b.pop - a.pop;

const compareByCountryAsc = (a, b) => {
    if (a.countryLower !== b.countryLower) return a.countryLower < b.countryLower ? -1 : 1;
    return a.nameLower < b.nameLower ? -1 : a.nameLower > b.nameLower ? 1 : 0;
};

const compareByCountryDesc = (a, b) => {
    if (a.countryLower !== b.countryLower) return a.countryLower > b.countryLower ? -1 : 1;
    return a.nameLower > b.nameLower ? -1 : a.nameLower < b.nameLower ? 1 : 0;
};

function parseCsvLine(line) {
    const cols = [];
    let cur = "";
    let inQuotes = false;

    for (const ch of line) {
        if (ch === '"') {
            inQuotes = !inQuotes;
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
    const idxCountry = headers.indexOf("country");
    const idxPop = headers.indexOf("population");

    const parsed = [];
    for (let i = 1; i < lines.length; i++) {
        if (!lines[i] || !lines[i].trim()) continue;
        const cols = parseCsvLine(lines[i]);
        const name = cols[idxCity];
        if (!name) continue;

        const country = idxCountry >= 0 && cols[idxCountry] ? cols[idxCountry] : "-";
        parsed.push({
            name,
            nameLower: name.toLowerCase(),
            country,
            countryLower: country.toLowerCase(),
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
        { name: "Tokyo", country: "Japan", pop: 37732000 },
        { name: "Jakarta", country: "Indonesia", pop: 33756000 },
        { name: "Delhi", country: "India", pop: 32226000 },
        { name: "Guangzhou", country: "China", pop: 26940000 },
        { name: "Mumbai", country: "India", pop: 24973000 },
        { name: "Shanghai", country: "China", pop: 24870000 },
        { name: "Seoul", country: "Korea, South", pop: 23016000 },
        { name: "Cairo", country: "Egypt", pop: 20296000 },
        { name: "New York", country: "United States", pop: 18908608 },
        { name: "London", country: "United Kingdom", pop: 11262000 },
        { name: "Paris", country: "France", pop: 11060000 },
        { name: "Bangkok", country: "Thailand", pop: 10539000 },
        { name: "Singapore", country: "Singapore", pop: 5917600 },
        { name: "Sydney", country: "Australia", pop: 5312000 },
        { name: "Berlin", country: "Germany", pop: 3645000 },
        { name: "Purwokerto", country: "Indonesia", pop: 249618 }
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
            pop: Math.max(15000, base.pop - i * 19)
        };
    });
}

function buildWorstCaseOrder(sortedArr) {
    if (sortedArr.length <= 2) return sortedArr.slice();
    const left = sortedArr.filter((_, idx) => idx % 2 === 0);
    const right = sortedArr.filter((_, idx) => idx % 2 === 1);
    return buildWorstCaseOrder(left).concat(buildWorstCaseOrder(right));
}

function buildInputCases(sourceCities, n) {
    const avgArr = Array.from({ length: n }, (_, i) => {
        const item = sourceCities[(i * 7919) % sourceCities.length];
        if (i < sourceCities.length) return item;
        const name = `${item.name} #${Math.floor(i / sourceCities.length) + 1}`;
        return {
            name,
            nameLower: name.toLowerCase(),
            country: item.country,
            countryLower: item.countryLower,
            pop: item.pop
        };
    });

    for (let i = n - 1; i > 0; i--) {
        const j = ((i * 2654435761) >>> 0) % (i + 1);
        [avgArr[i], avgArr[j]] = [avgArr[j], avgArr[i]];
    }

    const bestArr = avgArr.slice().sort(compareByNameAsc);
    const worstArr = buildWorstCaseOrder(bestArr);
    return { bestArr, avgArr, worstArr };
}