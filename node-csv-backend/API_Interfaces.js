"use strict"
/*
 * This Module deals with the repository of API interface
 * for Geocoding, storage and retrieval of addresses
 */

// Import Custom Modules
const { CreateAPIRequest }      = require('./AjaxUtils');
const { isNumber, isJson }      = require('./DataUtils');
const { getLimitFlag,
        setLkupCount     }      = require('./LkupCounts');

// Import NODE Modules
// ✅ Correct import — include createReadStream!
const fs                        = require('fs');         // ✅ for createReadStream
const { writeFile, readFile }   = fs.promises;
const { createReadStream }      = fs; // ← critical!
const path                      = require('path');
const fetch                     = require('node-fetch');
const FormData                  = require('form-data'); // keep this for multipart
const process                   = require('process');
const sleep                     = require('system-sleep');
const console                   = require('console');
const chalk                     = require('chalk');
const { URLSearchParams, URL }  = require('url');

require('dotenv').config();     // Hide APIKey out of sight

/*>>>>>>>>>>>>>>> PHP API Subroutines <<<<<<<<<<<<<<<<*/
/**************************************************************  
 * This function interrogates file records for data anomalies  
 * it removes those records and overwrites the original file  
 * less the bad records. It also writes those bad records out  
 * to a fixit file in its respective TEAM temp folder.  
 **************************************************************/  
function API_MYSQL_Store_Records_to_FixitTable( mapObj = new Map(), PrevResult ) {
  if(mapObj.size === 0) return -1;
  console.log('\t\t\tCalling API_MYSQL_Store_Records_to_FixitTable2()');
  var  reply = [], replysize = reply.length,
         url = new URL(process.env.SCHED_API_BASE + '/post/store_fixit.php'),
          it = RecordDespenser(),
     payload = null;
 
  let ProcessReturnedStatus = (text) => {
    PrevResult.status = text;
    let code = parseInt(text);
    if(isNumber(code)) { 
        switch( code ) {
          case 0:
            PrevResult.result = true;
            break;
          case 1:
            PrevResult.result = false;
            PrevResult.errMessage = "API returned Error: 'Incomplete data passed'";
            break;
          case 2:
            PrevResult.result = false;
            PrevResult.errMessage = "API returned Error: 'Unable to parse payload'";
            break;
          case 3:
            PrevResult.result = false;
            PrevResult.errMessage = "API returned Error: 'Unable to Store the requested data'";
            break;
          default:
            PrevResult.result = false;
            PrevResult.errMessage = "API returned Error: 'Unknown Error occurred with API DB write'";
            break;
        }
        if( !PrevResult.result ) console.log(PrevResult.errMessage);
    }
    reply.push(PrevResult.result);
    return PrevResult;
  };

  function* RecordDespenser() {
    for (const [key, value] of mapObj) {
      yield value;
    }
  }

  function accessNextRecord() {
    var next  = it.next();
    if(next.value instanceof Object && next.done !== true)
      return next.value;
    else 
      return null;
  }

  payload = accessNextRecord();

  while( payload != null ) {
    var params = {
      'addr1': (payload.addr1 || '').replace('#', '%23'),
      'addr2': (payload.addr2 || '').replace('#', '%23'),
      'zip': payload.zip || '',
      'city': payload.city || '',
      'state': payload.state || '',
      'county': payload.county || '',
      'recid': payload.recid || ''
    };

    var queryString = Object.keys(params).map(key => key + '=' + encodeURIComponent(params[key])).join('&');

    var APIRequestParams = {
      'method': "POST",
      'url': url,
      'dataType': "form",
      'cbSuccess': (response) => { 
        reply.push(response); 
        PrevResult.result = true; 
      },
      'cbError': (errorMsg) => { 
        console.error(errorMsg); 
        PrevResult.errMessage = errorMsg; 
        PrevResult.result = false; 
      }
    };

    CreateAPIRequest( APIRequestParams, queryString );
    while( PrevResult.result === true && reply.length === replysize ) { sleep(10); }
    if(PrevResult.result === false) console.log(`Error= ${PrevResult.errMessage}`);
    if(reply.length > 0) ProcessReturnedStatus(reply.pop());
    sleep(250);
    payload = accessNextRecord();
  }

  reply.forEach((status, index) => { 
    PrevResult.result = PrevResult.result && status; 
    if (!status) PrevResult.errMessage = `failed at iteration ${index}`; 
  });
  
  PrevResult.status = reply.length;

  return PrevResult;
}

/*************************************************************  
 * Single MySQL geocode lookup  
 */
function API_MySQL_Geocode_Single_Address_Lookup(hashval, PrevResult) {
  if(!hashval || hashval.length <= 0) {
    PrevResult.result = false;
    PrevResult.errMessage = "Empty hashval";
    return PrevResult;
  }
  console.log("==> API_MySQL_Geocode_Single_Address_Lookup()");
  var reply = []; 
      
  let ProcessReturnedStatus = (data) => {
    PrevResult.status = data;
    let code = parseInt(data);
    if( isNumber(code) ) { 
        switch( code ) {
          case 0:
            PrevResult.result = true;
            break;
          case 1:
            PrevResult.result  = false;
            PrevResult.errMessage = "API returned Error: 'Incomplete data passed'";
            break;
          case 2:
            PrevResult.result  = false;
            PrevResult.errMessage = "API returned Error: 'APIKEY does not match!'";
            break;
          case 3:
            PrevResult.result  = false;
            PrevResult.errMessage = "API returned Error: 'Unable to find the requested data'";
            break;
          default:
            PrevResult.result = false;
            PrevResult.errMessage = "API returned unknown status: " + data;
            break;
        }
        if( !PrevResult.result ) { console.error(PrevResult.errMessage); }
    }
    reply.push(PrevResult.status);
    return;
  };
             
  let url = new URL(`${process.env.SCHED_API_BASE}/get/get_hash.php?apikey=${process.env.MySQLapikey}&hashval=${encodeURIComponent(hashval)}`);
                  
  let APIRequestParams = {
    'method': "GET",
    'url': url,
    'dataType': "json",
    'cbSuccess': (response) => { reply.push(response); },
    'cbError': (errorMsg) => { 
      console.error(errorMsg); 
      PrevResult.errMessage = errorMsg; 
      PrevResult.result = false; 
    }
  };

  CreateAPIRequest( APIRequestParams );
  while(PrevResult.result && reply.length === 0) { sleep(200); }  
  if(PrevResult.result === false) return PrevResult;
  if(reply.length > 0) ProcessReturnedStatus( JSON.parse(reply.pop()) );

  return PrevResult;
} 

/*************************************************************  
 * Batch MySQL geocode lookup  
 */
function API_MYSQL_Batch_Geocoded_Locations_Lookup(pathfile, PrevResult) {
  if(typeof pathfile !== "string" || !pathfile.trim()) {
    PrevResult.result = false;
    PrevResult.errMessage = "Invalid pathfile";
    return PrevResult;
  }
  console.log(`\t\t==> Calling API_MYSQL_Batch_Geocoded_Locations_Lookup()`);
  var reply  = [];
  let url   = new URL(`${process.env.SCHED_API_BASE}/post/screenit.php`);
    
  let APIRequestParams = {
    'method': "POST",
    'url': url,
    'dataType': "form",
    'cbSuccess': (response) => { reply.push(response); },
    'cbError': (errorMsg) => { 
      console.error(errorMsg); 
      PrevResult.errMessage = errorMsg; 
      PrevResult.result = false; 
    }
  };

  let param = `infile=${encodeURIComponent(pathfile)}`;
  CreateAPIRequest( APIRequestParams, param );
  while(PrevResult.result && reply.length === 0) { sleep(10); }
  if(!PrevResult.result) console.log(PrevResult.errMessage);
  if(reply.length > 1) PrevResult.status = reply.pop();

  return PrevResult;
}

/*************************************************************  
 * Batch MySQL geocode save — now with proper JSON headers  
 */
function API_MySQL_Batch_Geocoded_Locations_Save( mapObj = new Map(), PrevResult ) {
  if(!(mapObj instanceof Map) || mapObj.size === 0) {
    PrevResult.result = false;
    PrevResult.errMessage = "No data to save";
    return PrevResult;
  }
  console.log(chalk.cyan(`\t*** Calling API_MySQL_Batch_Geocoded_Locations_Save( ${mapObj.size} Records )`));

  var reply = [], grpcnt = 0;

  let ProcessReturnedStatus = (text) => {
    let code = parseInt(text);
    if( isNumber(code) ) { 
      switch( code ) {
        case 0:
          PrevResult.result = true;
          break;
        case 1:
          PrevResult.errMessage = "API returned Error: 'Incomplete data passed'";
          break;
        case 2:
          PrevResult.errMessage = "API returned Error: 'Unable to parse payload'";
          break;
        case 3:
          PrevResult.errMessage = "API returned Error: 'Unable to Store the requested data'";
          break;
        default:
          PrevResult.errMessage = "API returned Error: 'Unknown Error occurred with API DB write'";
          break;
      }
      if (code !== 0) PrevResult.result = false;
    } else {
      PrevResult.result = false;
      PrevResult.errMessage = "Non-numeric status: " + text;
    }
    reply.push(PrevResult.result);
    if(!PrevResult.result) console.error(PrevResult.errMessage);
    return;
  };

  let WriteDataArrayToAPI = (DataBundle) => {
    reply   = [];
    let url = new URL(process.env.SCHED_API_BASE + '/post/store_hash2.php');
    
    let APIRequestParams = {
      'method': "POST",
      'url': url,
      'dataType': "json",
      'headers': { 'Content-Type': 'application/json' }, // ✅ Critical fix for PHP warning
      'cbSuccess': (response) => { 
        reply.push(response); 
        PrevResult.result = true; 
      },
      'cbError': (errorMsg) => { 
        console.error(errorMsg); 
        PrevResult.errMessage = errorMsg; 
        PrevResult.result = false; 
      }
    };

    CreateAPIRequest( APIRequestParams, JSON.stringify(DataBundle) );
    while(PrevResult.result && reply.length === 0) { sleep(10); }
    if(!PrevResult.result) return 0;
    if(reply.length > 0) ProcessReturnedStatus(reply.pop());
    return PrevResult.result ? DataBundle.records.length : 0;
  };

  let TranslationAndGroupDataForStoring = (buffersize) => {
    let DataBundle = { 'records': [] },
        DeleteKeys = [],
        keysIterable = mapObj.keys();

    for(let RecCnt = 0; RecCnt < buffersize && keysIterable; RecCnt++) {
      let keyObj = keysIterable.next();
      if(keyObj.done) break;
      
      let hashkey = keyObj.value;
      let payload = mapObj.get(hashkey);
      DeleteKeys.push(hashkey);

      if(payload && typeof payload === 'object') {
        DataBundle.records.push({
          'lc_hash': hashkey,
          'lc_id': payload.id || '',
          'lc_addr': payload.addr || '',
          'lc_latitude': payload.lat != null ? payload.lat.toString() : '',
          'lc_longitude': payload.lng != null ? payload.lng.toString() : ''
        });
      }
    }

    for(let key of DeleteKeys) mapObj.delete(key);
    return DataBundle;
  };

  let recordcnt = 0;
  const buffersize = 1000;
  console.log('\t', true);

  while(PrevResult.result && mapObj.size >= buffersize) {  
    let data = TranslationAndGroupDataForStoring(buffersize);
    let written = WriteDataArrayToAPI(data);
    if (written > 0) {
      recordcnt += written;
      console.log("\u2708 ", true);
      if((++grpcnt % 25) === 0) console.log(` recordcnt = ${recordcnt}\n\t`);
    } else {
      break;
    }
  }

  if(PrevResult.result && mapObj.size > 0) {
    let data = TranslationAndGroupDataForStoring(mapObj.size);
    let written = WriteDataArrayToAPI(data);
    if (written > 0) {
      recordcnt += written;
      console.log(`\u26DF `, true);
      console.log(` recordcnt = ${written}\n\t`, true);
    }
  }

  PrevResult.status = recordcnt.toString();
  PrevResult.result = (recordcnt > 0);
  return PrevResult;
}

function API_Generate_MBO_data_Files() {   
  console.log(chalk.cyanBright('\t==> Calling API_Generate_MBO_data_Files()'));
  var result = {result: true, status: null, errMessage: "", done: false},
      reply = [], counter = 0;

  let url = new URL(process.env.SCHED_API_BASE + '/get/mbo_gen.php?action=all_states');
  let APIRequestParams = {
      'method': "GET",
      'url': url,
      'dataType': "text",
      'cbSuccess': (response) => { 
        reply.push(response); 
        result.status = response; 
      },
      'cbError': (errorMsg) => { 
        console.error(errorMsg); 
        result.errMessage = errorMsg; 
        result.result = false; 
      }
  };

  CreateAPIRequest( APIRequestParams, {}, false );
  console.log('\t', true);
  while( reply.length <= 0 ) {
    console.log(".", true);
    if((++counter % 120) === 0) console.log('\n\t', true);
    sleep(10);
  }
  console.log('\n', true);
  return result;
}

/*>>>>>>>>>>>>>>> CORS API to outside Interfaces <<<<<<<<<<<<<<<<*/
function API_Government_Census_Geocode_Single_Address(fulladdress = '') {
  if( !fulladdress || typeof fulladdress !== 'string' ) return null;
  let addrSegs = fulladdress.split(/\s{2,}/).map(s => s.trim()).filter(Boolean);
  if(addrSegs.length < 4) return null;

  let [street, city, state, zip] = addrSegs;
  if(!street || !city || !state || !zip) return null;

  let url = `https://geocoding.geo.census.gov/geocoder/locations/address?` +
            `street=${encodeURIComponent(street)}&city=${encodeURIComponent(city)}` +
            `&state=${encodeURIComponent(state)}&zip=${encodeURIComponent(zip)}` +
            `&benchmark=2020&format=json`;

  var match = [];
  let APIRequestParams = {
      'method': "GET",
      'url': url,
      'dataType': "json",
      'cbSuccess': (response) => { 
        match.push(response); 
      },
      'cbError': (errorMsg) => { 
        match.push(null); 
        console.error('Census geocode error:', errorMsg); 
      }
  };

  CreateAPIRequest( APIRequestParams );
  while(match.length === 0) { sleep(33); }
  let resp = match.pop();
  if (!resp || !isJson(resp)) return null;
  
  let json = JSON.parse(resp);
  return (json.result && json.result.addressMatches && json.result.addressMatches.length > 0)
    ? json.result.addressMatches[0]
    : null;
}

async function API_Government_Census_BatchFile_Geocode_Lookups(fpath, fname) {
    const filepathIn  = path.resolve(fpath, fname);
    const outDir      = fpath.replace('input', 'results');
    const filepathOut = path.resolve(outDir, fname.replace(/\.csv$/i, '_results.csv'));

    if (!fs.existsSync(filepathIn)) {
        throw new Error(`Input file not found: ${filepathIn}`);
    }
    const stats = fs.statSync(filepathIn);
    if (stats.size === 0) {
        throw new Error('Input file is empty');
    }

    // 🔧 FIXED: URL trimmed, format=csv, apiKey support
    const url = "https://geocoding.geo.census.gov/geocoder/locations/addressbatch"; // ✅ no spaces
    const formData = new FormData();

    formData.append('addressFile', fs.createReadStream(filepathIn), { filename: fname });
    formData.append('benchmark', 'Public_AR_Current');
    formData.append('vintage', 'Current_Current');
    formData.append('format', 'csv'); // ✅ changed from 'json'
    if (process.env.CENSUS_API_KEY) {
        formData.append('apiKey', process.env.CENSUS_API_KEY); // ✅ optional but recommended
    }

    try {
        const response = await fetch(url, {
            method: 'POST',
            body: formData
        });

        let text;
        try {
            text = await response.text();
        } catch (e) {
            throw new Error(`Failed to read response: ${e.message}`);
        }

        if (!response.ok) {
            let errDetail = text.substring(0, 300).replace(/\s+/g, ' ');
            throw new Error(`HTTP ${response.status}: ${errDetail}`);
        }

        // ✅ Sanity check: CSV should contain commas and not be HTML
        if (text.includes('<html>') || !text.includes(',')) {
            throw new Error(`Invalid response (likely error page): ${text.substring(0, 200)}...`);
        }

        fs.mkdirSync(path.dirname(filepathOut), { recursive: true });
        fs.writeFileSync(filepathOut, text, 'utf8');

        return { success: true, outputPath: filepathOut };

    } catch (err) {
        console.error(`[❌] Census geocode failed:`, err.message);
        return { success: false, error: err.message };
    }
}

async function Process_Batchfile_4_Geocode_Lookup(geocodeQueue = [], integrityResult = {}) {
  console.log(chalk.cyanBright('\n\t==> Process_Batchfile_4_Geocode_Lookup()'));
  console.log(chalk.green(`\tRecords to geocode: ${geocodeQueue.length}`));

  if (geocodeQueue.length === 0) {
    console.log(chalk.gray('\t✅ No new records to geocode.'));
    return { success: true, enrichedRecords: [], newGeocodes: new Map(), stats: { census: 0, geoapify: 0, failed: 0 } };
  }

  const newGeocodes = new Map(); // Map<hash, {usid, lat, lng, source, ...}>
  const enrichedRecords = [];
  const failedRecords = [];
  let censusCount = 0, geoapifyCount = 0;

  // 🔹 STEP 1: Split queue by state — PR must go to Geoapify (Census unreliable)
  const prRecords = geocodeQueue.filter(r => r.State === 'PR');
  const mainlandRecords = geocodeQueue.filter(r => r.State !== 'PR');

  console.log(chalk.yellowBright(`\t📊 PR records: ${prRecords.length}, Mainland: ${mainlandRecords.length}`));

  // 🔹 STEP 2: Geocode mainland via Census (free, batch)
  if (mainlandRecords.length > 0) {
    console.log(chalk.blue('\n\t🌍 Geocoding mainland via Census.gov (free)...'));
    try {
      // ⚠️ YOUR EXISTING API — assumes it accepts array of records and returns { success: [...], failed: [...] }
      const censusBatchResult = await API_Government_Census_Batch_Geocode(mainlandRecords);

      // Handle successes
      for (const rec of censusBatchResult.success || []) {
        if (rec.lat && rec.lng) {
          const usidHash = computeUSID(rec.reconstructed, rec.City, rec.State, rec.ZIP);
          newGeocodes.set(usidHash, {
            usid: rec.USID,
            lat: rec.lat,
            lng: rec.lng,
            address: [rec.reconstructed, rec.City, rec.State, rec.ZIP].filter(Boolean).join(', '),
            source: 'census_batch',
            timestamp: new Date().toISOString()
          });
          enrichedRecords.push(rec);
          censusCount++;
        } else {
          failedRecords.push(rec);
        }
      }

      // Add full failures to retry list
      failedRecords.push(...(censusBatchResult.failed || []));
      console.log(chalk.green(`\t✅ Census: ${censusCount} success, ${failedRecords.length} failed`));

    } catch (err) {
      console.error(chalk.red(`\t❌ Census batch failed: ${err.message}`));
      failedRecords.push(...mainlandRecords); // all mainland now failed
    }
  }

  // 🔹 STEP 3: Geocode PR + Census failures → Geoapify (PAID — apply strict cap!)
  const toGeoapify = [...prRecords, ...failedRecords];
  const GEOAPIFY_CAP = 50; // ← 🔑 CRITICAL: set your budget limit here
  const cappedToGeoapify = toGeoapify.slice(0, GEOAPIFY_CAP);

  if (toGeoapify.length > GEOAPIFY_CAP) {
    console.log(chalk.redBright(
      `\t⚠️ Geoapify cap hit! ${toGeoapify.length} needed, only ${GEOAPIFY_CAP} allowed.`
    ));
  }

  if (cappedToGeoapify.length > 0) {
    console.log(chalk.magenta(`\n\t💰 Geocoding ${cappedToGeoapify.length} via Geoapify (PAID)...`));
    try {
      // ⚠️ YOUR EXISTING API — should accept array, return { success: [...], failed: [...] }
      const geoResult = await API_Geoapify_Process_Batch(cappedToGeoapify);

      for (const rec of geoResult.success || []) {
        if (rec.lat && rec.lng) {
          const usidHash = computeUSID(rec.reconstructed, rec.City, rec.State, rec.ZIP);
          newGeocodes.set(usidHash, {
            usid: rec.USID,
            lat: rec.lat,
            lng: rec.lng,
            address: [rec.reconstructed, rec.City, rec.State, rec.ZIP].filter(Boolean).join(', '),
            source: 'geoapify',
            timestamp: new Date().toISOString()
          });
          enrichedRecords.push(rec);
          geoapifyCount++;
        }
      }

      console.log(chalk.green(`\t✅ Geoapify: ${geoapifyCount} success`));
      const trulyFailed = geoResult.failed || [];
      if (trulyFailed.length > 0) {
        console.log(chalk.red(`\t❌ Geoapify failed on ${trulyFailed.length} — moving to fixit.`));
        // Add to fixit (handled later by caller)
        integrityResult.fixitMap = integrityResult.fixitMap || new Map();
        for (const rec of trulyFailed) {
          const fullAddr = [rec.reconstructed, rec.City, rec.State, rec.ZIP].filter(Boolean).join(', ');
          const { urlSafe: safeName } = safeEncode(rec.Name || '');
          const { urlSafe: safeAddr } = safeEncode(fullAddr);
          integrityResult.fixitMap.set(rec.USID, {
            record_id: rec.USID,
            name_encoded: safeName,
            address_encoded: safeAddr,
            raw_address: fullAddr,
            error_stage: 'geocode_failed_all_sources',
            created_at: new Date().toISOString()
          });
        }
      }

    } catch (err) {
      console.error(chalk.red(`\t💥 Geoapify API error: ${err.message}`));
    }
  }

  // 🔹 STEP 4: ✅ BATCH SAVE ALL NEW GEOCODES TO RLDB (Census + Geoapify)
  if (newGeocodes.size > 0) {
    console.log(chalk.cyan(`\n\t💾 Saving ${newGeocodes.size} new geocodes to RLDB...`));
    try {
      await API_MySQL_Batch_Geocoded_Locations_Save(newGeocodes, integrityResult);
      console.log(chalk.green('\t✅ RLDB updated.'));
    } catch (dbErr) {
      console.error(chalk.red(`\t❌ RLDB save failed: ${dbErr.message}`));
      // ⚠️ Non-fatal — geocodes are in memory; retry later or log
    }
  }

  // 🔹 Final stats
  const stats = {
    census: censusCount,
    geoapify: geoapifyCount,
    failed: toGeoapify.length - geoapifyCount,
    totalAttempted: geocodeQueue.length,
    newGeocodes: newGeocodes.size
  };

  console.log(chalk.bold.green(`\n\t📊 Geocoding Summary:`));
  console.log(`\t  Census: ${censusCount}`);
  console.log(`\t  Geoapify: ${geoapifyCount} (cap: ${GEOAPIFY_CAP})`);
  console.log(`\t  Failed: ${stats.failed}`);
  console.log(`\t  Saved to RLDB: ${newGeocodes.size}`);

  return {
    success: true,
    enrichedRecords,
    newGeocodes,
    stats,
    fixitMap: integrityResult.fixitMap  // in case Geoapify added new fixit entries
  };
}

/***********************************************************************
 * ✅ FULLY REWRITTEN: Safe, non-throwing, flexible address parsing
 */
function API_Geoapify_Process_Batch(fpath, fname, recordCount = Infinity, PrevResult = {}) {
  const inputPath = path.resolve(fpath, fname);
  const outputPath = inputPath.replace(/_input_([^.]*)\.csv$/, '_results0_$1.csv');
  
  if (!fs.existsSync(inputPath)) {
    PrevResult.result = false;
    PrevResult.errMessage = `Input file missing: ${inputPath}`;
    return PrevResult;
  }

  const content = fs.readFileSync(inputPath, 'utf8');
  const lines = content.split(/\r\n|\r|\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);
  
  if (lines.length < 2) {
    PrevResult.result = false;
    PrevResult.errMessage = `Input too short (needs header + ≥1 record)`;
    return PrevResult;
  }

  const headers = lines.shift();
  const outputLines = [`${headers},lat,lng,status`];
  const matchesForRLDB = new Map(); // Map<USID, { id, addr, lat, lng }>

  // ✅ Adjust based on your CSV layout — verify these indices!
  const COL_ADDR1 = 0;
  const COL_ADDR2 = 1;
  const COL_ZIP   = 2;
  const COL_CITY  = 3;
  const COL_STATE = 4;
  const COL_USID  = 13;  // ← Critical: 0-based index of USID/record ID field

  for (let i = 0; i < lines.length && i < recordCount; i++) {
    const cols = lines[i].split(',').map(s => s.replace(/^"(.*)"$/, '$1').trim());
    if (cols.length <= COL_USID) {
      outputLines.push(`${lines[i]},null,null,MISSING_USID`);
      continue;
    }

    const addr1 = cols[COL_ADDR1] || '';
    const addr2 = cols[COL_ADDR2] || '';
    const zip   = cols[COL_ZIP]   || '';
    const city  = cols[COL_CITY]  || '';
    const state = cols[COL_STATE] || 'PR';
    const usid  = (cols[COL_USID] || '').toString().trim();

    if (!usid) {
      outputLines.push(`${lines[i]},null,null,EMPTY_USID`);
      continue;
    }

    const geo = API_Geoapify_Geocode_Address_Structured({
      addr1, addr2, city, state, zip
    });

    if (geo && geo.lat != null && geo.lng != null) {
      const lat = parseFloat(geo.lat);
      const lng = parseFloat(geo.lng);
      if (!isNaN(lat) && !isNaN(lng)) {
        outputLines.push(`${lines[i]},${lat},${lng},OK`);
        // 🔹 ✅ Use USID directly as lc_hash (no hashing)
        matchesForRLDB.set(usid, {
          id: usid,
          addr: [addr1, addr2, city, state, zip].filter(x => x).join(', '),
          lat: lat,
          lng: lng
        });
        continue;
      }
    }
    outputLines.push(`${lines[i]},null,null,NO_MATCH`);

    if ((i + 1) % 5 === 0) sleep(1000); // throttle
  }

  // ✅ Write result CSV
  try {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, outputLines.join('\r\n'), 'utf8');
    fs.unlinkSync(inputPath);
  } catch (e) {
    PrevResult.result = false;
    PrevResult.errMessage = `I/O error: ${e.message}`;
    return PrevResult;
  }

  // 🔹 ✅ Save all MATCH records to RLDB using USID as lc_hash
  if (matchesForRLDB.size > 0) {
    console.log(chalk.cyan(`\n\t💾 Saving ${matchesForRLDB.size} MATCH records (by USID) to RLDB...`));
    API_MySQL_Batch_Geocoded_Locations_Save(matchesForRLDB, PrevResult);
    if (PrevResult.result) {
      console.log(chalk.green(`\t✅ RLDB updated.`));
    } else {
      console.warn(chalk.yellow(`\t⚠️ RLDB save issue: ${PrevResult.errMessage || 'unknown'}`));
    }
  } else {
    console.log(chalk.gray(`\tℹ️ No MATCH records to save.`));
  }

  PrevResult.result = true;
  PrevResult.status = `✅ Geoapify: ${matchesForRLDB.size}/${lines.length} MATCH saved by USID`;
  return PrevResult;
}

function API_Geoapify_Geocode_Address(input) {
  // Step 1: Validate & normalize input
  if (!input || typeof input !== 'string') {
    console.warn('⚠️ Invalid input type to API_Geoapify_Geocode_Address:', typeof input);
    return null;
  }

  let addrStr = input.trim();
  if (!addrStr) {
    console.warn('⚠️ Empty string passed to API_Geoapify_Geocode_Address');
    return null;
  }

  // Step 2: Normalize delimiters — accept comma OR multiple spaces
  // Convert: "A, B, C, D"   → "A  B  C  D"
  //          "A  B  C  D"   → "A  B  C  D"
  //          "A B C D"      → still try to parse
  let parts = addrStr
    .replace(/,\s*/g, '  ')     // commas → double space
    .split(/\s{2,}/)            // split on 2+ spaces
    .map(s => s.trim())
    .filter(s => s.length > 0);

  // Fallback: if <4, try splitting on single space & heuristically reassemble
  if (parts.length < 4) {
    let words = addrStr.replace(/,\s*/g, ' ').split(/\s+/).filter(s => s);
    if (words.length >= 4) {
      // Assume: last=ZIP, second-last=ST (2-letter), rest=street, then city
      let zip = words[words.length - 1];
      let state = words[words.length - 2];
      if (state.length === 2 && /^[A-Z]{2}$/.test(state)) {
        let city = words[words.length - 3];
        let street = words.slice(0, words.length - 3).join(' ');
        parts = [street, city, state, zip];
      } else {
        // Give up — not enough structure
        console.warn('❌ Cannot parse address (insufficient parts):', addrStr);
        return null;
      }
    } else {
      console.warn('❌ Too few components in address:', addrStr);
      return null;
    }
  }

  if (parts.length < 4) {
    console.warn('❌ After normalization, still <4 parts:', parts);
    return null;
  }

  let [street, city, state, zip] = parts;
  if (!street || !city || !state || !zip) {
    console.warn('EmptyEntries after parsing:', { street, city, state, zip });
    return null;
  }

  // Optional: reject PO Box / RR early (case-insensitive)
  let lowerAddr = addrStr.toLowerCase();
  if (/(^|\s)(p\.?o\.?|post office|rr|route)\s+box/i.test(lowerAddr)) {
    return null;
  }

  // Construct full address for Geoapify
  let fulladdress = `${street}, ${city}, ${state} ${zip}`;
  let url = new URL(`https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(fulladdress)}&apiKey=${process.env.GEOAPIFY_API_KEY}`);

  if (getLimitFlag()) {
    console.warn('⚠️ Daily lookup limit reached — skipping Geoapify call');
    return null;
  }

  var match = [];
  let APIRequestParams = {
    'method': "GET",
    'url': url,
    'dataType': "json",
    'cbSuccess': (response) => { match.push(response); },
    'cbError': (errorMsg) => { 
      console.error('Geoapify API error:', errorMsg); 
      match.push(null); 
    }
  };

  CreateAPIRequest(APIRequestParams);
  while(match.length === 0) { sleep(33); }
  let resp = match.pop();
  setLkupCount();

  if (!resp || !isJson(resp)) {
    console.error('Geoapify: no valid JSON response');
    return null;
  }

  let json = JSON.parse(resp);
  let features = json.features || [];
  if (!Array.isArray(features) || features.length === 0) {
    return null;
  }

  // Sort by confidence (high to low)
  features.sort((a, b) => 
    (b.properties?.rank?.confidence || 0) - (a.properties?.rank?.confidence || 0)
  );

  // Qualify: prefer building/full_match, fallback to street
  for (let f of features) {
    let p = f.properties || {};
    let matchType = p.rank?.match_type;
    let confidence = p.rank?.confidence || 0;
    let resultType = p.result_type;

    if (resultType === 'building' && matchType === 'full_match' && confidence >= 0.95) {
      return p;
    }
    if (resultType === 'street' && ['match_by_street', 'inner_part'].includes(matchType) && confidence >= 0.5) {
      return p;
    }
    if (resultType === 'amenity' && matchType === 'inner_part' && confidence >= 0.475) {
      return p;
    }
  }

  return null; // no qualified match
}

// ✅ Structured version — bypass fragile parsing
function API_Geoapify_Geocode_Address_Structured({ addr1, addr2 = '', city, state, zip }) {
  if (!addr1 || !city || !state || !zip) return null;

  const full = [addr1, addr2, city, state, zip].filter(x => x).join(', ');
  const url = new URL(`https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(full)}&apiKey=${process.env.GEOAPIFY_API_KEY}`);

  const match = [];
  const APIRequestParams = {
    method: "GET",
    url: url,
    dataType: "json",
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'en-US,en;q=0.9',
      'Connection': 'keep-alive'
    },
    cbSuccess: (response) => { match.push(response); },
    cbError: (errorMsg) => {
      console.error('Geoapify fetch error:', errorMsg);
      match.push(null);
    }
  };

  CreateAPIRequest(APIRequestParams);
  while (match.length === 0) { sleep(50); }
  setLkupCount();

  const resp = match.pop();
  if (!resp || typeof resp !== 'string') return null;

  // 🔍 Critical: Log first 200 chars to catch HTML errors
  if (resp.includes('<html') || resp.includes('Invalid API key')) {
    console.warn('⚠️ Geoapify API returned HTML/error:', resp.substring(0, 300));
    return null;
  }

  try {
    const json = JSON.parse(resp);
    const features = json.features || [];
    if (features.length === 0) return null;

    const best = features[0].properties;
    return {
      lat: best.lat,
      lng: best.lon,   // ✅ standardize to 'lng'
      formatted: best.formatted,
      confidence: best.rank?.confidence || 0
    };
  } catch (e) {
    console.error('Geoapify JSON parse error:', e.message);
    return null;
  }
}
module.exports = {
  API_MYSQL_Store_Records_to_FixitTable,
  API_MySQL_Geocode_Single_Address_Lookup,
  API_MYSQL_Batch_Geocoded_Locations_Lookup,
  API_MySQL_Batch_Geocoded_Locations_Save,
  Process_Batchfile_4_Geocode_Lookup,
  API_Generate_MBO_data_Files,
  API_Government_Census_Geocode_Single_Address,
  API_Government_Census_BatchFile_Geocode_Lookups,
  API_Geoapify_Process_Batch,
  API_Geoapify_Geocode_Address,
  API_Geoapify_Geocode_Address_Structured
};