"use strict";

/**
 * RepositoryManager.js
 * Reconstructed, formatted, and commented from src/MinifiedCode/RepositoryManager.min.js.
 *
 * Dependencies expected as globals:
 *  - PouchDB
 *  - CryptoJS (for AES encryption/decryption)
 *  - pako (for gzip)
 *  - secretKey (string used by CryptoJS AES)
 *  - gVars.utils.HomeEnv (boolean; true => localhost CouchDB; false => LAN CouchDB)
 *  - window.tabManager (with selectCurrConfigStr)
 *  - deriveMapSetupRepositoryName() (builds the MapSetup repo name)
 *
 * Notes:
 *  - This source preserves the original semantics of the minified code,
 *    including URL-embedded credentials and data flows.
 *  - Some flows are intentionally fragile (e.g., DB.get on missing doc). This file mirrors that behavior exactly.
 */

/* ============================================================
 * Public API
 * ============================================================ */

/**
 * Open a repository pair (local + remote), validate, and optionally replicate.
 * Depending on the state, it may:
 *   - copy remote -> local, or
 *   - copy local -> remote.
 *
 * @param {boolean} NoCouchDBUpdate  When true, skips any replication.
 * @param {string}  nameOfRepository The DB name to open.
 * @param {number}  typeOfRepository 1=MapSettings, 2=MapSetup, 3=glistOfTabs
 * @returns {Promise<{value:boolean, DBname:string, DB:object, Initialized:boolean}>}
 */
/**
 * Opens a repository pair (local + remote), validates, and optionally replicates.
 * Depending on the state, it may:
 *   - copy remote -> local, or
 *   - copy local -> remote.
 *
 * @param {boolean} [NoCouchDBUpdate=false] - When true, skips any replication.
 * @param {string} nameOfRepository - The DB name to open.
 * @param {number} typeOfRepository - 1=MapSettings, 2=MapSetup, 3=glistOfTabs.
 * @returns {Promise<{value:boolean, DBname:string, DB:object, Initialized:boolean}>} - An object containing the repository details.
 */
async function openMapRepository(NoCouchDBUpdate = false, nameOfRepository, typeOfRepository) {
  console.debug(`\t\t*** openMapRepository( NoCouchDBUpdate=${NoCouchDBUpdate}, nameOfRepository=${nameOfRepository} typeOfRepository=${typeOfRepository.toString()} )***`);

  const repoVars         = getRepoVars(typeOfRepository);
  const local            = await openLocalRepository(nameOfRepository, typeOfRepository, repoVars);
  const remote           = await openRemoteRepository(nameOfRepository, typeOfRepository, repoVars);

  let   a                = local.value && remote.value;
  let   b1               = !NoCouchDBUpdate;
  let   b2               = !local.Initialized && remote.Initialized;
  let   c                = !NoCouchDBUpdate;

  if ( a && b1 && c) 
  {
    // Remote exists and is valid: replicate remote => local
    local.value = await copyRemoteRepository2LocalRepository(local.DB, typeOfRepository, repoVars);
  }
  if ( a && b2 && c)
  {
    // Remote initialized (created/validated), push local => remote
    local.value = await copyLocalRepository2RemoteRepository(local.DB, typeOfRepository, repoVars);
  }

  await remote.DB.close();
  return local;
}

/**
 * Compute RepoVars for a given repository type.
 * @param {number} type 1, 2, or 3
 * @param {number} [doc_count_override=0]
 * @returns {{doc_count:number, settingName:string, initialize:function}}
 */
function getRepoVars(type, doc_count_override = 0) {
  if (gVars.utils.DebugRepoMngr) console.debug(`\t\tgetRepoVars(${type}, ${doc_count_override})`);

  if (Number.isInteger(type) === false || type <= 0 || type > 3) {
    console.error(`\t\tError: typeOfRepository is not a number ${type}`);
    return {};
  }

  // Index: [unused, type=1, type=2, type=3]
  return [
    {},
    { doc_count: 5,                  settingName: "MapSettings", initialize: initializeMapRepository },
    { doc_count: 15,                 settingName: "MapSetup",    initialize: initializeMapRepository },
    { doc_count: doc_count_override, settingName: "glistOfTabs", initialize: initializeMapRepository }
  ][type];
}

/**
 * Open local (PouchDB) repository, validate, and possibly copy defaults
 * from a standard "IP" repo to the local tab repo (type 1 with tab name pattern).
 *
 * @param {string} name
 * @param {number} type
 * @param {{doc_count:number, settingName:string, initialize:function}} vars
 * @returns {Promise<{value:boolean, DBname:string, DB:object, Initialized:boolean}>}
 */
/**
 * Opens a local (PouchDB) repository, validates, and possibly copies defaults
 * from a standard "IP" repo to the local tab repo (type 1 with tab name pattern).
 *
 * @param {string} name - The name of the repository.
 * @param {number} type - The type of repository (1, 2, or 3).
 * @param {{doc_count:number, settingName:string, initialize:function}} repoVars - Repository variables.
 * @returns {Promise<{value:boolean, DBname:string, DB:object, Initialized:boolean}>} - An object containing the repository details.
 */
async function openLocalRepository(name, type, repoVars) {
  if (gVars.utils.DebugRepoMngr) console.debug(`\t\t==> openLocalRepository(${name}, ${repoVars.doc_count}, ${repoVars.settingName}) <===`);

  let repo = await openRepositoryAndValidate(name, type, repoVars);

  // Check name matches PC tab naming convention: pc##########_# or pc##########_##
  const check4TabName = /(pc{1}[0-9]{8,10}_[1-9]{1,2})/gi.test(repo.DBname);

  console.debug("local.Initialized", repo.Initialized,"\nlocal.DBname", repo.DBname,"\ncheck4TabName", check4TabName,"\n");
  
  // // If it's the MapSettings repo (type 1) for a tab name, copy defaults into the local tab repo
  // if (repo.value === true &&
  //     repo.Initialized === true &&
  //     type === 1 &&
  //     check4TabName === true) repo.value = await copyValuesFromStdIPRepo2LocalTabRepo(repo.DB, type, repoVars);

  return repo;
}

/**
 * Opens a remote PouchDB repository.
 * It constructs the remote database name based on the environment and then validates it.
 * @param {string} name - The name of the repository.
 * @param {number} type - The type of repository (1, 2, or 3).
 * @param {{doc_count:number, settingName:string, initialize:function}} repoVars - Repository variables.
 * @returns {Promise<{value:boolean, DBname:string, DB:object, Initialized:boolean}>} - An object containing the repository details.
 */
/* Replace the existing openRemoteRepository with this version*/
async function openRemoteRepository(name, type, repoVars) {
    // Hard-coded admin credentials embedded in the URL (as per minified code)
    // gVars.utils.HomeEnv toggles between localhost and fixed LAN host.
    // NOTE: This preserves original behavior; adjust for production security needs separately.
    const remoteDBname = remoteCouchUrl();
    console.debug(`\t\t==> openRemoteRepository(${remoteDBname}, ${type}, ${repoVars} <===`);
    return openRepositoryAndValidate(remoteDBname, type, repoVars);
}

/**
 * Create or open a PouchDB database and validate it for expected usage.
 *
 * @param {string} dbname
 * @param {number} type
 * @param {{doc_count:number, settingName:string, initialize:function}} repoVars
 * @returns {Promise<{value:boolean, DBname:string, DB:object, Initialized:boolean}>}
 */
async function openRepositoryAndValidate(dbname, type, repoVars) {
  console.debug(`\t\t==> openRepositoryAndValidate(${dbname}, ${type}, ${repoVars}) <==`);
  // Just refer to it as a "repository" as it can be either local or remote
  let repository     = { value: false, DBname: dbname, DB: {}, Initialized: false };

  // Create PouchDB handle
  repository.DB      = await new PouchDB(repository.DBname, { latest_rev: true, skip_setup: true });
  repository.value   = await doesThisRepositoryExist(repository.DB, repoVars.doc_count);
  if (repository.value === false){ //if needs initialization
    repository       = await repoVars.initialize(repository.DBname, type);
    // Validate existence with expected doc_count
    repository.value = await doesThisRepositoryExist(repository.DB, repoVars.doc_count);
  } 

  if (repository.value === true) console.debug("\t\t*** Validated ***"); else console.debug("\t\t*** FAILED to Validate ***");

  return repository;
}

/**
 * Determines whether a repository exists by checking its document count.
 * For doc_count 14 or 15, the function returns true regardless of actual count (as in minified).
 *
 * @param {PouchDB.Database} db - The PouchDB database instance.
 * @param {number} [expectedDocCount=5] - The expected number of documents in the repository.
 * @param {boolean} [checkIfNotInitialized=false] - If true, returns true if doc_count is 0.
 * @returns {Promise<boolean>} - True if the repository exists and is valid, false otherwise.
 */
async function doesThisRepositoryExist(db, expectedDocCount = 5, checkIfNotInitialized = false) {
  var exists    = false;
  if (db instanceof PouchDB === true) {
    let info = await db.info((err, info)=>{
                                            if (err) {
                                              console.debug(err);
                                              return null;
                                            } else {
                                              return info;
                                            }
                                          }
                            );  
    if(info.doc_count === 0 && checkIfNotInitialized) return true;
    if(info === null && !checkIfNotInitialized) return false;
    if ( info.doc_count === expectedDocCount ) exists = true;
    if ( info.doc_count >= 14  && expectedDocCount >= 14 ) exists = true;
    console.debug(`\t\t\tDataBase = [ ${db.name}, Verified ${info.doc_count} Docs, Exists = ${exists}]`);
  }
 
  return exists;
}

/**
 * Copy all docs from local repo to remote repo.
 *
 * @param {PouchDB.Database} localDB
 * @param {number} type 1=MapSettings, 2=MapSetup
 * @param {{doc_count:number, settingName:string}} repoVars
 * @returns {Promise<boolean>}
 */
/**
 * Copies all documents from a local repository to a remote repository.
 *
 * @param {PouchDB.Database} localDB - The local PouchDB database instance.
 * @param {number} type - The type of repository (1=MapSettings, 2=MapSetup).
 * @param {{doc_count:number, settingName:string}} repoVars - Repository variables.
 * @returns {Promise<boolean>} - A promise that resolves to true if the copy was successful, false otherwise.
 */
async function copyLocalRepository2RemoteRepository(localDB, type, repoVars) {
  if(localDB === undefined || type === undefined || repoVars === undefined)  return false;
  console.debug(`\t===> copyLocalRepository2RemoteRepository( ${localDB.name}, ${type}, ${repoVars}) <===`);

  // Create a new structure for managing local Database instance
  let local                   = Object.seal({ value: false, DBname: localDB.name, DB: localDB, Initialized: false });
  local.value                 = await doesThisRepositoryExist(local.DB, repoVars.doc_count);
  if (!local.value) { console.debug("local Database is bad"); return false; }

  // Open remote DB
  const remote                = await openRemoteRepository(local.DBname, type, repoVars);
  remote.value                = await doesThisRepositoryExist(remote.DB, repoVars.doc_count);
  if (!remote.value) { console.debug("Remote Database is bad"); return false; } 

  // Are both DB's open & ready for the copying process?
  let prevResultValue = local.value && remote.value;
  if (prevResultValue === true) console.debug("copyLocalRepository2RemoteRepository => Local & Remote Database are opened and Ready!");


  if (prevResultValue === true && type === 1 || type === 2) {

    // display progress circle
    if (repoVars.doc_count === 15) showCircularProgressBar(repoVars.doc_count);

    // log time start
    if (gVars.utils.DebugRepoMngr) console.time(`Replicate ${repoVars.settingName} CFG UP TO REMOTE_DB`);
    console.debug(`\t\t/+ Begin saving ${repoVars.settingName} to RemoteDB +/`);
    
    // Now get all documents in this localDB should be 5 or 15 to prep for copying
    const res                 = await local.DB.allDocs({ include_docs: true,
                                                         limit: repoVars.doc_count,
                                                         binary: true })
                                              .catch((e) => console.debug(e));
    const rows                = res.rows;

    for (let i = 0; i < rows.length; i++) {

      // get 1st doc to copy from
      let srcDoc              = rows[i].doc;

      // Get the same name doc from the remote DB by 'name'
      let destDoc             = await remote.DB.get(srcDoc.name)
                                               .catch((e) => console.debug(e));

      // Preserve revision (as per original code; no-op if undefined)
      destDoc._rev             = destDoc._rev;

      // Copy DOC data according to docType
      if (srcDoc.docType === "blob") {
        destDoc.blob           = srcDoc.blob;
      } else {
        destDoc.value          = srcDoc.value;
      }

      // copy all flags for that data
      if (srcDoc.CompressedData != null) {
        destDoc.CompressedData = srcDoc.CompressedData;
      }
      if (srcDoc.EncryptedData  != null) {
        destDoc.EncryptedData  = srcDoc.EncryptedData;
      }

      // Write DOC copy to destination.
      let putResult            = await remote.DB.put(destDoc, { force: true }).catch((e) => console.debug(e));
      console.debug("\t\t", putResult);

      prevResultValue          = prevResultValue && putResult.ok;
      if (prevResultValue === true && repoVars.doc_count >= 14 ) circularProgressBar(repoVars.doc_count, i + 1);
    }
    if (gVars.utils.DebugRepoMngr) console.timeLog(`Replicate ${repoVars.settingName} CFG UP TO REMOTE_DB`);
    hideCircularProgressBar();
  }

  return prevResultValue;
}

/**
 * Copy all docs from remote repo to local repo.
 *
 * @param {PouchDB.Database} localDB
 * @param {number} type 1=MapSettings, 2=MapSetup
 * @param {{doc_count:number, settingName:string}} vars
 * @returns {Promise<boolean|{value:boolean,DBname:string,DB:object,Initialized:boolean}>}
 */
/**
 * Copies all documents from a remote repository to a local repository.
 *
 * @param {PouchDB.Database} localDB - The local PouchDB database instance.
 * @param {number} type - The type of repository (1=MapSettings, 2=MapSetup).
 * @param {{doc_count:number, settingName:string}} repoVars - Repository variables.
 * @returns {Promise<boolean>} - A promise that resolves to true if the copy was successful, false otherwise.
 */
async function copyRemoteRepository2LocalRepository(localDB, type, repoVars) {
  if(localDB === undefined || type === undefined || repoVars === undefined)  return false;
  console.debug(`\t===> copyRemoteRepository2LocalRepository( ${localDB.name}, ${type}, ${repoVars}) <===`);

  // Create a new structure for managing local Database instance
  let local                   = Object.seal({ value: false, DBname: localDB.name, DB: localDB, Initialized: false });
  local.value                 = await doesThisRepositoryExist(local.DB, repoVars.doc_count);
  if (!local.value) { console.debug("local Database is bad"); return false; }

  // Open remote DB
  let remote                  = await openRemoteRepository(local.DBname, type, repoVars);
  remote.value                = await doesThisRepositoryExist(remote.DB, repoVars.doc_count);
  if (!local.value) { console.debug("Remote Database is bad"); return false; } 

  // Are both DB's open & ready for the copying process?
  let prevResultValue = local.value && remote.value;
  if (prevResultValue === true) console.debug("copyRemoteRepository2LocalRepository => Local & Remote Database are opened and Ready!");

  if (prevResultValue === true && type === 1 || type === 2) {
    // // display progress circle
    // if (repoVars.doc_count === 15) showCircularProgressBar(repoVars.doc_count);

    // log time start
    if (gVars.utils.DebugRepoMngr) console.time(`Replicate ${repoVars.settingName} CFG DN TO LOCAL_DB`);
    console.debug(`\t\t/+ Begin saving ${repoVars.settingName} to LocalDB +/`);

    // Now get all documents in this localDB should be 5 or 15 to prep for copying
    const res                 = await remote.DB.allDocs({ include_docs: true,
                                                          latest_rev: true,
                                                          revs_limit: 1,
                                                          binary: true })
                                               .catch((e) => console.debug(e));
    const rows                = res.rows;

    for (let i = 0; i < rows.length; i++)
    {
      // get 1st doc to copy from CouchDB
      let srcDoc              = rows[i].doc;

      // Get the same name doc from the remote DB by 'name'
      let destDoc             = await local.DB.get(srcDoc.name)
                                              .catch((e) => console.debug(e));

      // Preserve revision (as per original code; no-op if undefined)
      destDoc._rev             = destDoc._rev;

      // Copy DOC data according to docType
      if (destDoc.docType === "blob") {
        destDoc.blob           = srcDoc.blob;
      } else {
        destDoc.value          = srcDoc.value;
      }

      // copy all flags for that data
      if (srcDoc.CompressedData != null) {
        destDoc.CompressedData = srcDoc.CompressedData;
      }
      if (srcDoc.EncryptedData  != null) {
        destDoc.EncryptedData  = srcDoc.EncryptedData;
      }
      // Write DOC copy to destination.
      let putResult            = await local.DB.put(destDoc, { force: true }).catch((e) => console.debug(e));
      console.debug("\t\t", putResult);

      prevResultValue          = prevResultValue && putResult.ok;
      // if (prevResultValue === true && repoVars.doc_count >= 14 ) circularProgressBar(repoVars.doc_count, i + 1);
    }
    if (gVars.utils.DebugRepoMngr) console.timeLog(`Replicate ${repoVars.settingName} CFG DN TO LOCAL_DB`);
    // hideCircularProgressBar();
  }

  return prevResultValue;
}

/**
 * Copy default values from standard IP repository to local tab repository.
 * Used when opening a tab-specific MapSettings repo.
 *
 * @param {PouchDB.Database} localDB
 * @param {number} type
 * @param {{doc_count:number, settingName:string}} vars
 * @returns {Promise<boolean|{value:boolean,DBname:string,DB:object,Initialized:boolean}>}
 */
/**
 * Copies default values from a standard IP repository to a local tab repository.
 * Used when opening a tab-specific MapSettings repo.
 *
 * @param {PouchDB.Database} localDB - The local PouchDB database instance.
 * @param {number} type - The type of repository.
 * @param {{doc_count:number, settingName:string}} repoVars - Repository variables.
 * @returns {Promise<boolean>} - A promise that resolves to true if the copy was successful, false otherwise.
 */
async function copyValuesFromStdIPRepo2LocalTabRepo(localDB, type, repoVars) {
  console.debug(`\t===> copyValuesFromStandardRepo2LocalTabRepo( ${localDB.name}, ${type}, ${repoVars}) <===`);

  const local      = { value: false, DBname: localDB.name, DB: localDB, Initialized: false };
  const ipName     = await window.tabManager.selectCurrConfigStr(true); // standard IP repo name
  const remote     = {
    value: false,
    DBname: remoteCouchUrl(),
    DB: {},
    Initialized: false
  };

  let prevResultValue = false;

  local.value      = await doesThisRepositoryExist(localDB, repoVars.doc_count, true);
  if (!local.value) console.debug("Database param passed is bad");

  // Open remote standard IP DB
  remote.DB        = await new PouchDB(remote.DBname, { latest_rev: true, skip_setup: true });
  remote.value     = await doesThisRepositoryExist(remote.DB, repoVars.doc_count);

  prevResultValue  = local.value && remote.value;
  if (prevResultValue === true) console.debug("copyValuesFromStdIPRepo2LocalTabRepo => Local & Remote Database are opened and Ready!");

  if (prevResultValue === true) {
    // if (repoVars.doc_count === 15) showCircularProgressBar(repoVars.doc_count, 0);

    if (gVars.utils.DebugRepoMngr) console.time(`\t\tReplicate ${repoVars.settingName}LAST CFG FROM COUCHDB TO LOCALDB`);
    console.debug("\t\t/+ Begin replicating remoteDB to localDB +/");

    const res      = await remote.DB.allDocs({ include_docs: true }).catch((e) => console.debug(e));
    const rows     = res.rows;

    for (let i = 0; i < rows.length; i++) {
      let srcDoc   = rows[i].doc;

      // Read or create local doc (minified uses get with options)
      let destDoc = await local.DB.get(srcDoc.name)
                                   .catch((e) => console.debug(e));

      // Preserve revision
      destDoc._rev = destDoc._rev;

      // Copy by docType
      if (srcDoc.docType === "blob") {
        destDoc.blob = srcDoc.blob;
      } else {
        destDoc.value = srcDoc.value;
      }

      if (srcDoc.CompressedData != null) {
        destDoc.CompressedData = srcDoc.CompressedData;
      }
      if (srcDoc.EncryptedData != null) {
        destDoc.EncryptedData = srcDoc.EncryptedData;
      }

      // Write local doc
      let putResult = await local.DB.put(destDoc, { force: true }).catch((e) => console.debug(e));
      console.debug("\t\t", putResult);
      prevResultValue = prevResultValue && putResult.ok;
      // if (prevResultValue === true && repoVars.doc_count === 15) circularProgressBar(vars.doc_count, i + 1); 
    }
    if (gVars.utils.DebugRepoMngr) console.time(`\t\tReplicate ${repoVars.settingName}LAST CFG FROM COUCHDB TO LOCALDB`);
    // hideCircularProgressBar();
  } else {
    if (local.value === false) {
      console.debug("\t*** localDB TAB Repository Doesn't Exists");
      prevResultValue = false;
    }
    if (remote.value === false) {
      console.debug("\t*** RemoteDB Standard Repository Doesn't Exists");
      prevResultValue = false;
    }
  }

  await remote.DB.close();
  return prevResultValue;
}

/**
 * Delete a MapSetup repository (both local and central/remote).
 *
 * @param {string} dbname
 * @param {number} [expected=15]
 * @returns {Promise<object>} Destroy results
 */
/**
 * Deletes a MapSetup repository (both local and central/remote).
 *
 * @param {string} dbname - The name of the database to delete.
 * @param {number} [expected=15] - The expected number of documents in the repository.
 * @returns {Promise<object>} - A promise that resolves to the destruction results.
 */
async function deleteMapSetup_FROM_CentralRepository(dbname, expected = 15) {
  console.debug(`\t===> DeleteMapSetup_(${dbname}) <===`);

  let result = { ok: false };

  // Local delete
  const localDB = await new PouchDB(dbname, { skip_setup: true });
  if ((await doesThisRepositoryExist(localDB, expected)) === true) {
    result = await localDB.destroy((_e) => { 0; });
  }
  console.debug(result);

  // Remote delete
  const remoteUrl = remoteCouchUrl();
  console.debug(remoteUrl);

  const remoteDB = await new PouchDB(remoteUrl, { skip_setup: true });
  if ((await doesThisRepositoryExist(remoteDB, expected)) === true) {
    result = await remoteDB.destroy((_e) => { 0; });
  }
  console.debug(result);

  return result;
}

/**
 * Initialize and seed a repository with default docs.
 *
 * @param {string} dbname
 * @param {number} type 1=MapSettings, 2=MapSetup
 * @returns {Promise<{value:boolean, DBname:string, DB:object, Initialized:boolean}>}
 */
async function initializeMapRepository(dbname, type) {
  console.debug(`\t\t\t==> initializeMapRepository( ${dbname}, ${type} ) <==`);
  let prevResultValue = true;
  let repository   = {
    value: false,
    DBname: dbname,
    DB: {},
    Initialized: true
  };

  const repoVars   = getRepoVars(type);

  // Create DB with rev limits
  repository.DB    = await new PouchDB(repository.DBname, { revs_limit: 1 });
  repository.value = await doesThisRepositoryExist(repository.DB, repoVars.doc_count, true);

  if (repository.value === true) {
    console.debug(`\t\t\t\t*** ${repository.DBname} has been created ***`);
  }

  // Seed: MapSettings
  if (repository.value === true && type === 1) {
    console.debug("\t\t\t\tinitialializing typeOfRepository === 1");

    await repository.DB.bulkDocs([
      { _id: "team",     name: "team",     value: "NoTeam" },
      { _id: "sched",    name: "sched",    value: "NoUser" },
      { _id: "state",    name: "state",    value: "Kansas" },
      { _id: "filename", name: "filename", value: "" },
      { _id: "diocese",  name: "diocese",  value: 0 }
    ], (err, res) => {
      if (err) {
        console.debug(err);
      } else {
        if (res !== null && Array.isArray(res)) {
          res.forEach((x) => { console.debug(`${x._id} stored ${x.ok}`); prevResultValue = prevResultValue && x.ok; });
        }
      }
    });

    console.debug(`\t\t\t\t***Initialized ${repoVars.settingName} Repository is completed ***`);
  }

  // Seed: MapSetup
  if (repository.value === true && type === 2) {
    console.debug("\t\t\t\tinitialializing typeOfRepository === 2");
    let emptyArr                  = [],
        emptyMap                  = new Map(),
        defaultCounty             = "BHTN",
        defaultZip                = "BHTN",
        defaultMapView            = { lat: "39.106667", lng: "-94.676392", zoom: "5" },
        defaultZoom               = 13,
        defaultToggleSettings     = [true, true, false, false, false, false], // context menu switches
        defaultAllLayerCheckboxes = [true, false, false, false, true, true, true, true, true], // 3-radio buttons and 6-layer controls
        defaultFundVals           = gVars.TriSliderCtrlVals;

    await repository.DB.bulkDocs([
      { _id: "shapes",  name: "shapes",  docType: "blob",  blob: encryptData(emptyMap), CompressedData: false, EncryptedData: true },
      { _id: "routes",  name: "routes",  docType: "blob",  blob: encryptData(emptyMap), CompressedData: false, EncryptedData: true },
      { _id: "drvmaps", name: "drvmaps", docType: "blob",  blob: encryptData(emptyMap), CompressedData: false, EncryptedData: true },
      { _id: "sqicons", name: "sqicons", docType: "blob",  blob: encryptData(emptyArr), CompressedData: false, EncryptedData: true },

      { _id: "data0", name: "data0", docType: "blob",  blob: encryptData(emptyArr), CompressedData: false, EncryptedData: true },
      { _id: "data1", name: "data1", docType: "blob",  blob: encryptData(emptyArr), CompressedData: false, EncryptedData: true },
      { _id: "data2", name: "data2", docType: "blob",  blob: encryptData(emptyArr), CompressedData: false, EncryptedData: true },
      { _id: "data3", name: "data3", docType: "blob",  blob: encryptData(emptyArr), CompressedData: false, EncryptedData: true },

      { _id: "CountySettings",  name: "CountySettings",  docType: "value", value: encryptData(defaultCounty), CompressedData: false, EncryptedData: true },
      { _id: "ZipcodeSettings", name: "ZipcodeSettings", docType: "value", value: encryptData(defaultZip),    CompressedData: false, EncryptedData: true },
      { _id: "mapView",         name: "mapView",         docType: "value", value: encryptData(defaultMapView),CompressedData: false, EncryptedData: true },
      { _id: "zLvlBreakOut",    name: "zLvlBreakOut",    docType: "value", value: encryptData(defaultZoom),   CompressedData: false, EncryptedData: true },

      { _id: "ToggleSwitchSettings", name: "ToggleSwitchSettings", docType: "blob", blob: encryptData(defaultToggleSettings), CompressedData: false, EncryptedData: true },
      { _id: "AllLayerCheckboxes",  name: "AllLayerCheckboxes",  docType: "blob", blob: encryptData(defaultAllLayerCheckboxes), CompressedData: false, EncryptedData: true },
      { _id: "FundimentalVals",     name: "FundimentalVals",     docType: "blob", blob: encryptData(defaultFundVals), CompressedData: false, EncryptedData: true }
    ], (err, res) => {
      if (err) {
        console.debug(err);
      } else {
        if (res !== null && Array.isArray(res)) {
          res.forEach((x) => { console.debug(`${x._id} stored ${x.ok}`); prevResultValue = prevResultValue && x.ok; });
        }
      }
    });
    repository.value = prevResultValue;
    console.debug(`\t\t\t\tParam Docs added to "${repository.DBname}" repository ok`);
    repository.value = doesThisRepositoryExist(repository.DB, repoVars.doc_count); // note: original code did not await
  }

  return repository;
}

/**
 * AES encrypt any serializable value to a string.
 * @param {*} value
 * @returns {string}
 */
/**
 * AES encrypts any serializable value to a string.
 * @param {*} value - The value to encrypt.
 * @returns {string} - The encrypted string.
 */
function encryptData(value) {
  let json = JSON.stringify(value);
  return CryptoJS.AES.encrypt(json, secretKey).toString();
}

/**
 * AES decrypt string to original value.
 * @param {string} cipherText
 * @returns {*}
 */
/**
 * AES decrypts a string to its original value.
 * @param {string} cipherText - The encrypted string.
 * @returns {*} - The decrypted value.
 */
/**
 * CouchDB address with its login, set at deploy time (never written in the code).
 */
function remoteCouchUrl() {
  return gVars.utils.CouchDBUrl;
}

function decryptData(cipherText) {
  let plain = CryptoJS.AES.decrypt(cipherText, secretKey).toString(CryptoJS.enc.Utf8);
  return isJSON_stringified(plain) ? JSON.parse(plain) : plain;
}

/**
 * Inflate a gzipped Uint8Array/ArrayBuffer into string.
 * @param {Uint8Array|ArrayBuffer} gz
 * @returns {string}
 */
/**
 * Inflates a gzipped Uint8Array/ArrayBuffer into a string.
 * @param {Uint8Array|ArrayBuffer} gz - The gzipped data.
 * @returns {string} - The decompressed string.
 */
function gzipDecompress(gz) {
  const out = pako.ungzip(gz);
  return new TextDecoder().decode(out);
}

/**
 * Update a circular progress bar display.
 * Assumes the DOM contains:
 *   .progress-circle-indicator (svg stroke element)
 *   .progress-circle-text (text node)
 *
 * @param {number} totalItemsCnt
 * @param {number} currentItemCnt
 * @returns {boolean}
 */
function circularProgressBar(totalItemsCnt = 14, currentItemCnt = 0) {
  const diameterK = 0.7853981633974483;
  const indicator = document.querySelector(".progress-circle-indicator");
  const percent   = (currentItemCnt / totalItemsCnt) * 100;
  document.querySelector(".progress-circle-text").textContent = Math.floor(percent) + "%";

  // This uses a constant to convert degrees to stroke-dashoffset
  let degrees = 3.6 * percent;
  indicator.setAttribute("stroke-dashoffset", (360 - degrees) * diameterK);
  return true;
}

/**
 * Shows and resets the circular progress bar.
 * @param {number} totalItemsCnt - The total number of items for the progress bar.
 */
function showCircularProgressBar(totalItemsCnt) {
  let root = document.querySelector(".progress-circle");
  circularProgressBar(totalItemsCnt, 0);
  root.style.display = "inline-flex";
}

/**
 * Hides the circular progress bar.
 */
function hideCircularProgressBar() {
  document.querySelector(".progress-circle").style.display = "none";
}