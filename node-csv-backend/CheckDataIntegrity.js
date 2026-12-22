'use strict';

// ✅ STATIC PATH CONFIGURATION — matches main module
const path = require('path');
const PROJECT_ROOT = process.env.PROJECT_ROOT || './Leaflet_MapData';
const LOG_DIR      = path.join(PROJECT_ROOT, 'logs');
const TEMP_DIR_BASE = path.join(PROJECT_ROOT, 'temp');

// Helper: get team-specific temp directory
const getTeamTempDir = (teamName) => path.join(TEMP_DIR_BASE, teamName);

// Network paths — explicit and consistent
const MBO_DATA_SRC_DIR      = process.env.MBO_DATA_SRC_DIR || './MBO_data';
const LEAFLET_OUTPUT_BASE   = process.env.LEAFLET_OUTPUT_BASE || './Leaflet_MapData';

const {
    readFileSync,
    writeFileSync,
    unlinkSync,
    mkdirSync,
    existsSync,
    openSync,
    fstatSync,
    closeSync
} = require('fs');
const crypto = require('crypto');
const {
    API_MYSQL_Batch_Geocoded_Locations_Lookup,
} = require('./API_Interfaces');

/********************[ Hash Code Generator ]**********************/
function hashCode(str, seed = 17) {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0, ch; i < str.length; i++) {
        ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/*===================> Helper Functions <===================*/

function safeEncode(str) {
    if (typeof str !== 'string') return { urlSafe: str, csvSafe: str };
    const urlSafe = encodeURIComponent(str);
    const csvSafe = `"${str.replace(/"/g, '""')}"`;
    return { urlSafe, csvSafe };
}

function computeUSID(address, city = '', state = '', zip = '') {
    const clean = [address, city, state, zip]
        .filter(Boolean)
        .map(s => s.toLowerCase().replace(/[^a-z0-9]/g, ''))
        .join('');
    return crypto.createHash('md5').update(clean).digest('hex').substring(0, 16);
}

function isPOBoxOrRural(address1, address2 = '', state = '') {
    const a1 = (address1 || '').toUpperCase();
    const a2 = (address2 || '').toUpperCase();

    const usPOBox = /^P\.?\s*O\.?\s*BOX\s*\d+|^POST\s*OFFICE\s*BOX/i;
    const usRR = /^RR\s+\d+\s+BOX/i;
    const prRRWithBox = /^(RR|HC)\s+\d+\s+BOX/i;
    const prMailbox = /^(APARTADO|CASILLA|C\.?P\.?)\s*\d+/i;
    const isCarretera = /\b(CARR\.?|CARRETERA|CTR|CTRA)\b/i;

    if (state === 'PR') {
        if (prMailbox.test(a1) || prMailbox.test(a2) || prRRWithBox.test(a1) || prRRWithBox.test(a2)) {
            return true;
        }
        if (isCarretera.test(a1) || isCarretera.test(a2)) {
            return false;
        }
        return false;
    } else {
        return usPOBox.test(a1) || usRR.test(a1);
    }
}

function isClearlyIncomplete(addr, state = '') {
    if (!addr) return true;

    if (state !== 'PR') {
        return !/\d/.test(addr) || !/\b(ave|blvd|st|rd|dr|cir|ct|ln|pl|ter|trl|way)\b/i.test(addr);
    }

    const prValidPatterns = [
        /^URB\.?\s+/i,
        /^SECTOR\s+/i,
        /^EDIF\.?\s+/i,
        /^CONDOMINIO\s+/i,
        /^CASA\s+\d+/i,
        /^PARCELA\s+\d+/i,
        /^FINCA\s+\d+/i,
        /^LOTE\s+\d+/i,
        /\b(KM\s*\d+\.?\d*\s*[NSEW]?)\s+(CARR\.?|CARRETERA|CTR|CTRA)/i,
        /\b(CARR\.?|CARRETERA|CTR|CTRA)\s+\d+/i,
        /\bKM\s+\d+/i
    ];
    return !prValidPatterns.some(re => re.test(addr));
}

function normalizePRAddress(addr1, addr2 = '') {
    let a1 = (addr1 || '').trim();
    let a2 = (addr2 || '').trim();

    const replacements = [
        [/^CALLE\s+/gi, ''],
        [/^AVENIDA\s+/gi, ''],
        [/^AV\.?\s+/gi, ''],
        [/^CAL\.?\s+/gi, ''],
        [/^URB\.?\s+/gi, 'Urb. '],
        [/^SECTOR\s+/gi, 'Sector '],
        [/^EDIF\.?\s+/gi, 'Edif. '],
        [/^CONDO\.?\s+/gi, 'Condo. '],
        [/^APT\.?\s+/gi, 'Apt. '],
        [/^BLOQ\.?\s+/gi, 'Bloq. '],
        [/^NO\.?\s+/gi, '#'],
        [/^CARR\.?\s+/gi, 'Carretera '],
        [/^CTR\s+/gi, 'Carretera '],
        [/^CTRA\s+/gi, 'Carretera '],
        [/^CARRETERA\s+/gi, 'Carretera ']
    ];

    for (const [pattern, repl] of replacements) {
        a1 = a1.replace(pattern, repl);
        a2 = a2.replace(pattern, repl);
    }

    const unitLike = /^(APT|BLOQ|EDIF|CASA|PARCELA|FINCA|LOTE|#)/i;
    const prStreetLike = /^(URB\.|SECTOR|EDIF\.|CONDO\.|CALLE|AVENIDA|CARRETERA)/i;

    if (unitLike.test(a1) && prStreetLike.test(a2)) {
        [a1, a2] = [a2, a1];
    }

    return { Address1: a1.trim(), Address2: a2.trim() };
}

function repairAddress(addr1, addr2 = '', state = '') {
    let repaired = {
        Address1: addr1,
        Address2: addr2,
        building: null,
        unit: null,
        repaired: false
    };

    if (!addr1) return repaired;

    let fixed = addr1.replace(/(\d)([a-zA-Z])/g, '$1 $2');
    if (fixed !== addr1) {
        repaired.repaired = true;
        repaired.Address1 = fixed;
    }

    const digitLetterSuffix = repaired.Address1.match(/^(\d+)([A-Z])\s+(.+)$/i);
    if (digitLetterSuffix) {
        const [, num, bldg, rest] = digitLetterSuffix;
        repaired.Address1 = `${num} ${rest}`;
        repaired.building = bldg.toUpperCase();
        repaired.repaired = true;
    }

    if (state === 'PR') {
        const norm = normalizePRAddress(repaired.Address1, repaired.Address2);
        repaired.Address1 = norm.Address1;
        repaired.Address2 = norm.Address2;
    }

    const unitLike = /^(apt|unit|ste|bldg|lot|rm|#)/i;
    if ((!repaired.Address1 || unitLike.test(repaired.Address1)) &&
        repaired.Address2 && !unitLike.test(repaired.Address2)) {
        [repaired.Address1, repaired.Address2] = [repaired.Address2, repaired.Address1];
        repaired.repaired = true;
    }

    return repaired;
}

function parseCSVLine(line, expectedFields = 0) {
    const result = [];
    let inQuotes = false;
    let field = '';
    for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"' && (i === 0 || line[i - 1] !== '\\')) {
            inQuotes = !inQuotes;
        } else if (c === ',' && !inQuotes) {
            result.push(field.trim().replace(/^"|"$/g, ''));
            field = '';
        } else {
            field += c;
        }
    }
    result.push(field.trim().replace(/^"|"$/g, ''));
    while (result.length < expectedFields) result.push('');
    return result;
}

// --- Cleanup stale result_*.csv files ---
function cleanupResultFiles() {
  try {
    const DATA_DIR    = TEMP_DIR_BASE;
    const files       = fs.readdirSync(DATA_DIR);
    const resultFiles = files.filter(file =>
      file.startsWith('results_') && file.endsWith('.csv')
    );

    resultFiles.forEach(file => {
      const filePath = path.join(DATA_DIR, file);
    //   console.info(filePath);
      fs.unlinkSync(filePath);
      console.log(`✅ Deleted stale result file: ${file}`);
    });

    if (resultFiles.length === 0) {
      console.log('ℹ️ No result_*.csv files found to delete.');
    }
  } catch (err) {
    console.error('❌ Error during cleanup of result files:', err.message);
  }
}

/********************************************************************************
 * 🔹 CheckDataIntegrity() v5.3 — Fixed structure, robust RLDB fallback
 ********************************************************************************/
async function CheckDataIntegrity(fpath, fname) {
    console.log(`🔍 Integrity check: ${fname}`);

    cleanupResultFiles();

    fpath = path.resolve(fpath);
    console.log(`✅ fpath (resolved): "${fpath}"`);
    console.log(`🔍 fpath exists? ${existsSync(fpath)}`);

    if (!existsSync(fpath)) {
        console.warn(`⚠️ Creating missing directory: ${fpath}`);
        mkdirSync(fpath, { recursive: true });
    }

    // --- 🏷️ Extract team & state ---
    const teamMatch = fname.match(/Team(\d+)/i);
    const teamName  = teamMatch ? `Team${teamMatch[1]}` : 'TeamX';

    const suffixMatch = fname.match(/_([A-Z]{2})\.csv$/i);
    let stateCode = suffixMatch ? suffixMatch[1].toUpperCase() : null;

    if (!stateCode) {
        const fullStateMatch = fname.match(/MBO_data_([A-Za-z ]+)\.csv$/i);
        if (fullStateMatch) {
            const rawState = fullStateMatch[1].trim();
            stateCode = States[rawState] || States[rawState.replace(/\s+/g, '')] || null;
        }
    }
    stateCode = stateCode || 'XX';

    // --- 🗂️ Output paths ---
    const fixitLogName      = `${teamName}_fixit_log_${stateCode}.csv`;
    const fixitLogPath      = path.join(fpath, fixitLogName);
    const hashkeyvalsName   = fname.replace(/(_MBO_data|_hashresult)/, '_hashkeyvals');
    const hashkeyvalsPath   = path.join(fpath, hashkeyvalsName);
    const hashfailName      = fname.replace(/(_MBO_data|_hashresult)/, '_hashfail');
    const hashfailPath      = path.join(fpath, hashfailName);
    const hashmatchName     = fname.replace(/(_MBO_data|_hashresult)/, '_hashmatch');
    const hashmatchPath     = path.join(fpath, hashmatchName);
    const hashresultName    = fname.replace(/(_MBO_data|_hashresult)/, '_hashresult');
    const hashresultPath    = path.join(fpath, hashresultName);
    const duplicatesName    = fname.replace(/(_MBO_data|_hashresult)/, '_hashkeyduplicates');
    const duplicatesPath    = path.join(fpath, duplicatesName);

    // --- 🔍 File size pre-check ---
    const dataPath = path.join(fpath, fname);
    const fd = openSync(dataPath, 'r');
    const stats = fstatSync(fd);
    closeSync(fd);
    const fileSizeKB = stats.size / 1024;
    const MIN_FILE_SIZE_KB = 150;
    if (fileSizeKB < MIN_FILE_SIZE_KB) {
        console.warn(`\t⚠️ Skipping ${fname}: too small (${fileSizeKB.toFixed(1)} KB)`);
        return {
            validRecords: [], geocodeQueue: [], fixitList: [], repairedList: [],
            fixitMap: new Map(), unmappableMap: new Map(), hashCacheUpdates: new Map(),
            stats: { total: 0, skipped: true },
            sourceFile: fname,
            processedAt: new Date().toISOString()
        };
    }

    // --- Read & parse ---
    let rows = [];
    try {
        const csvData = readFileSync(dataPath, 'utf8');
        const lines = csvData.split(/\r?\n/).filter(l => l.trim());
        if (lines.length < 2) throw new Error(`Too few lines in ${fname}`);

        const headers = parseCSVLine(lines[0], 14);
        for (let i = 1; i < lines.length; i++) {
            const fields = parseCSVLine(lines[i], 14);
            if (fields.length < 8) continue;
            const row = {
                rawLine: lines[i],
                USID: (fields[6] || '').trim(),
                Address1: (fields[0] || '').trim(),
                Address2: (fields[1] || '').trim(),
                ZIP: (fields[2] || '').trim(),
                City: (fields[3] || '').trim(),
                State: (fields[4] || '').trim(),
                County: (fields[5] || '').trim(),
                Name: (fields[7] || '').trim(),
                Callout1: (fields[8] || '').trim(),
                Callout2: (fields[9] || '').trim(),
                WeekNumber: (fields[10] || '').trim(),
                GroupLetter: (fields[11] || '').trim(),
                realweek: (fields[12] || '').trim(),
                recCreateDate: (fields[13] || '').trim()
            };
            if (!row.USID && /^\d{6,}$/.test(row.Name)) row.USID = row.Name;
            rows.push(row);
        }
    } catch (err) {
        throw new Error(`Parse failed for ${fname}: ${err.message}`);
    }

    // --- Classify records ---
    const fixitList = [], repairedList = [], mainList = [];
    const fixitMap = new Map(), unmappableMap = new Map(), hashCacheUpdates = new Map();

    for (const row of rows) {
        let { USID, Address1, Address2, City, State, ZIP, Name } = row;
        if (!USID || !Address1 || !City || !State || !ZIP) {
            fixitList.push({ ...row, reason: 'missing_a_critical_field', repaired: false });
            continue;
        }

        State = stateCode;
        row.State = State;

        if (isPOBoxOrRural(Address1, Address2, State)) {
            unmappableMap.set(USID, { ...row, reason: 'PO_BOX_OR_RURAL_ROUTE' });
            continue;
        }

        if (isClearlyIncomplete(Address1, State) && !isClearlyIncomplete(Address2, State)) {
            fixitList.push({ ...row, reason: 'split_address', repaired: false });
            continue;
        }

        const repaired = repairAddress(Address1, Address2, State);
        let f1 = repaired.Address1, f2 = repaired.Address2;
        if (!f1 || !City || !State || !ZIP) {
            fixitList.push({ ...row, reason: 'unrepairable_missing_field', repaired: false });
            continue;
        }

        if (repaired.repaired) {
            repairedList.push({ ...row, Address1: f1, Address2: f2, building: repaired.building, unit: repaired.unit, repaired: true });
            Object.assign(row, { Address1: f1, Address2: f2, building: repaired.building, unit: repaired.unit });
        }
        mainList.push(row);
    }

    // --- Write fixit log ---
    try {
        const headers = ['USID', 'Name', 'Address1', 'Address2', 'City', 'State', 'ZIP', 'County', 'Callout1', 'Callout2', 'WeekNumber', 'GroupLetter', 'realweek', 'recCreateDate', 'reason', 'repaired'];
        const lines = [headers.join(',')];
        [...fixitList.map(r => ({ ...r, repaired: false })),
        ...repairedList.map(r => ({ ...r, reason: 'repaired_success', repaired: true }))]
            .forEach(r => {
                lines.push(headers.map(h => {
                    let v = r[h];
                    if (typeof v === 'string') {
                        return safeEncode(v).csvSafe;
                    }
                    return v != null ? v : '';
                }).join(','));
            });
        mkdirSync(fpath, { recursive: true });
        writeFileSync(fixitLogPath, lines.join('\r\n'), 'utf8');

        fixitList.forEach(r => {
            const ne = safeEncode(r.Name || '');
            const ae = safeEncode([r.Address1, r.Address2, r.City, r.State, r.ZIP].filter(Boolean).join(', '));
            fixitMap.set(r.USID, {
                record_id: r.USID,
                name_encoded: ne.urlSafe,
                address_encoded: ae.urlSafe,
                raw_address: [r.Address1, r.Address2, r.City, r.State, r.ZIP].filter(Boolean).join(', '),
                error_stage: r.reason,
                created_at: new Date().toISOString()
            });
            // ✅ Filter out P.O. Box and Rural Route *before* sending to Fixit API
            const NON_DEFECTIVE_PATTERNS = [
            // Case-insensitive regexes — robust to common variants
            /^\s*(P\.?\s*O\.?\s+BOX|PO BOX|POST OFFICE BOX)\b/i,
            /^\s*(RR|HC|RURAL ROUTE|HIGHWAY CONTRACT)\s+\d+/i,
            /BOX\s+\d+\s*$/i, // e.g., "RR 3 BOX 10", "HC 64 BOX 10"
            ];

            function isNonDefectiveAddress(addressLine) {
                return NON_DEFECTIVE_PATTERNS.some(pattern => pattern.test(addressLine));
            }

            // Usage before API call:
            const fixitRecords    = [...fixitMap.entries()];
            const recordsToSubmit = fixitRecords.filter((key, value) => {
                const addr = (value.address_line_1 || '').trim();
                return !isNonDefectiveAddress(addr); // ← only include *true defects*
            });

            PrevResult = API_MYSQL_Store_Records_to_FixitTable(recordsToSubmit, PrevResult);
        });
    } catch (e) {
        console.error(`Fixit log write failed:`, e.message);
    }

    // --- Hash workflow ---
    const hashkeyvals = new Map();
    const duplicateLines = [];
    const linesForHash = mainList.map(r => [
        r.Address1, r.Address2, r.ZIP, r.City, r.State, r.County, r.USID, r.Name,
        r.Callout1, r.Callout2, r.WeekNumber, r.GroupLetter, r.realweek, r.recCreateDate
    ].join(','));

    for (const line of linesForHash) {
        const cols = parseCSVLine(line, 14);
        if (cols.length < 13) continue;
        const addrString = `${cols[0]}  ${cols[3]}  ${cols[4]}  ${cols[2]}`;
        const hashval = hashCode(addrString);
        if (hashkeyvals.has(hashval)) {
            duplicateLines.push(line);
        } else {
            hashkeyvals.set(hashval, line);
        }
    }

    // --- RLDB & geocode queue — WITH FALLBACK ---
    let geocodeQueue = [], validRecords = [];

    if (hashkeyvals.size > 0) {
        const hashKeys = [...hashkeyvals.keys()];
        writeFileSync(hashkeyvalsPath, 'lc_hash\r\n' + hashKeys.join('\r\n'), 'utf8');

        let rldbSuccess = false;
        const relHashKeyPath = path.basename(hashkeyvalsPath);
        try {
            const lookupResult = await API_MYSQL_Batch_Geocoded_Locations_Lookup(relHashKeyPath);
            
            // ✅ Guard against undefined/null
            if (lookupResult == null) {
                console.warn(`gMaps ⚠️ RLDB lookup returned ${lookupResult} (null/undefined)`);
            } else if (typeof lookupResult !== 'object') {
                console.warn(`gMaps ⚠️ RLDB lookup returned non-object:`, lookupResult);
            } else if (lookupResult.result === true) {
                rldbSuccess = true;

                const cacheHits = lookupResult.cacheHits || [];
                const misses = lookupResult.missingIDs || [];

                console.log(`gMaps 🗃️ RLDB: ${cacheHits.length} cached, ${misses.length} missing (of ${hashKeys.length})`);

                // ✅ Build validRecords from cacheHits — regardless of file presence
                const usidToRow = new Map();
                mainList.forEach(r => usidToRow.set(r.USID, r));

                cacheHits.forEach(hit => {
                    const row = usidToRow.get(hit.USID);
                    if (row && hit.lat != null && hit.lng != null) {
                        validRecords.push({
                            USID: row.USID,
                            Address1: row.Address1,
                            Address2: row.Address2,
                            ZIP: row.ZIP,
                            City: row.City,
                            State: row.State,
                            County: row.County,
                            Name: row.Name,
                            Callout1: row.Callout1,
                            Callout2: row.Callout2,
                            WeekNumber: row.WeekNumber,
                            GroupLetter: row.GroupLetter,
                            realweek: row.realweek,
                            recCreateDate: row.recCreateDate,
                            lat: hit.lat,
                            lng: hit.lng,
                            source: 'rldb_api'
                        });
                    }
                });

                // ✅ Build geocodeQueue from misses
                geocodeQueue = mainList.filter(r => misses.includes(r.USID));

                // ✅ Still try file-based path (for legacy compatibility)
                if (existsSync(hashfailPath) && existsSync(hashmatchPath)) {
                    console.log(`gMaps 📁 RLDB files found — merging additional matches.`);
                    // Reuse your existing file-processing logic here (optional; not required if API payload is reliable)
                    // For now, skip to avoid duplication — API payload is primary source.
                }
            } else {
                console.warn(`gMaps ⚠️ RLDB lookup returned result=${lookupResult.result}:`, lookupResult);
            }
            
        } catch (err) {
            console.warn(`gMaps ❌ RLDB lookup threw error:`, err.message || String(err));
        }
        console.log(`gMaps 📊 RLDB summary: validRecords=${validRecords.length}, geocodeQueue=${geocodeQueue.length}`);
        // ✅ Fallback: if RLDB didn’t produce hashfail/hashmatch, queue ALL mainList
        if (!rldbSuccess || !existsSync(hashfailPath) || !existsSync(hashmatchPath)) {
            console.log(`gMaps 🔄 RLDB incomplete — queuing ALL ${mainList.length} records for geocoding.`);
            geocodeQueue = mainList.map(r => ({
                USID: r.USID, Address1: r.Address1, Address2: r.Address2,
                City: r.City, State: r.State, ZIP: r.ZIP, Name: r.Name,
                County: r.County, Callout1: r.Callout1, Callout2: r.Callout2,
                WeekNumber: r.WeekNumber, GroupLetter: r.GroupLetter,
                realweek: r.realweek, recCreateDate: r.recCreateDate
            }));

            // Write hashresult for consistency
            const headers = `"Address1","Address2","ZIP","City","State","County","ID","Name","Callout1","Callout2","WeekNumber","GroupLetter","realweek","recCreateDate"`;
            const lines = mainList.map(r =>
                `"${r.Address1}","${r.Address2}","${r.ZIP}","${r.City}","${r.State}","${r.County}","${r.USID}","${r.Name}","${r.Callout1}","${r.Callout2}","${r.WeekNumber}","${r.GroupLetter}","${r.realweek}","${r.recCreateDate}"`
            );
            writeFileSync(hashresultPath, [headers, ...lines].join('\r\n'), 'utf8');

        } else {
            // ✅ Original: process hashfail & hashmatch
            if (existsSync(hashfailPath)) {
                const failedHashes = readFileSync(hashfailPath, 'utf8').split(/\r?\n/).filter(Boolean);
                const failedLines = failedHashes.map(h => hashkeyvals.get(h)).filter(Boolean);
                const headers = `"Address1","Address2","ZIP","City","State","County","ID","Name","Callout1","Callout2","WeekNumber","GroupLetter","realweek","recCreateDate"`;
                writeFileSync(hashresultPath, [headers, ...failedLines].join('\r\n'), 'utf8');

                geocodeQueue = failedLines.map(line => {
                    const c = parseCSVLine(line, 14);
                    return {
                        USID: c[6], Address1: c[0] || '', Address2: c[1] || '',
                        City: c[3] || '', State: c[4] || '', ZIP: c[2] || '',
                        Name: c[7] || '', County: c[5] || '',
                        Callout1: c[8] || '', Callout2: c[9] || '',
                        WeekNumber: c[10] || '', GroupLetter: c[11] || '',
                        realweek: c[12] || '', recCreateDate: c[13] || ''
                    };
                });
                unlinkSync(hashfailPath);
            }

            if (existsSync(hashmatchPath)) {
                const matchLines = readFileSync(hashmatchPath, 'utf8').split(/\r?\n/).filter(Boolean);
                const matchMap = new Map();
                matchLines.slice(1).forEach(l => {
                    const [h, lat, lng] = l.split(',');
                    if (h && lat && lng) matchMap.set(h, { lat: parseFloat(lat), lng: parseFloat(lng) });
                });
                for (const [hash, line] of hashkeyvals.entries()) {
                    if (matchMap.has(hash)) {
                        const c = parseCSVLine(line, 14);
                        validRecords.push({
                            USID: c[6], Address1: c[0], Address2: c[1], ZIP: c[2], City: c[3], State: c[4],
                            County: c[5], Name: c[7], Callout1: c[8], Callout2: c[9], WeekNumber: c[10],
                            GroupLetter: c[11], realweek: c[12], recCreateDate: c[13],
                            lat: matchMap.get(hash).lat, lng: matchMap.get(hash).lng, source: 'rldb_cache'
                        });
                    }
                }
                unlinkSync(hashmatchPath);
            }
        }

        unlinkSync(hashkeyvalsPath);
    }

    // --- Duplicates ---
    if (duplicateLines.length > 0) {
        writeFileSync(duplicatesPath, duplicateLines.join('\r\n'), 'utf8');
        console.log(`✅ Duplicates: ${path.basename(duplicatesPath)} (${duplicateLines.length})`);
    }

    // --- Summary & return ---
    console.log(`\n📊 Integrity check complete for ${fname}:`);
    console.log(`   ✅ Valid (RLDB): ${validRecords.length}`);
    console.log(`   ⏳ Pending geocode: ${geocodeQueue.length}`);
    console.log(`   ⚠️  Fixit: ${fixitList.length}`);
    console.log(`   🔧 Repaired: ${repairedList.length}`);
    console.log(`   📬 Unmappable: ${unmappableMap.size}`);
    console.log(`   🗑️  Duplicates: ${duplicateLines.length}`);

    return {
        validRecords,
        geocodeQueue,
        fixitList,
        repairedList,
        fixitMap,
        unmappableMap,
        hashCacheUpdates,
        stats: {
            total: rows.length,
            fixit: fixitList.length,
            repaired: repairedList.length,
            main: mainList.length,
            validCached: validRecords.length,
            rescued: 0,
            toGeocode: geocodeQueue.length,
            unmappable: unmappableMap.size,
            duplicates: duplicateLines.length,
            skipped: false
        },
        sourceFile: fname,
        processedAt: new Date().toISOString()
    };
}

// State name → code map
const States = {
    'Florida': 'FL', 'FL': 'FL',
    'Texas': 'TX', 'TX': 'TX',
    'Puerto Rico': 'PR', 'PR': 'PR',
    'California': 'CA', 'CA': 'CA',
};

module.exports = { 
    CheckDataIntegrity,
    parseCSVLine
};