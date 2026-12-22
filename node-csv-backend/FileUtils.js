'use strict'

var debugMode = false;
/*
 * This module has to do with Directories, files, file data, filenames
 */
var { extractTeamName }                 = require("./DataUtils"); // Module imports

// node modules
const { 
        statSync,
        existsSync,
        renameSync,
        readdirSync,
        mkdirSync,
        openSync,
        closeSync, 
        readFileSync,
        writeFileSync, 
        unlinkSync,
        copyFileSync
      }                 = require('fs');
const { resolve, join } = require('path');
const chalk             = require('chalk');
const sleep             = require('system-sleep');

// Separate text into an array of lines
function BreakUpFileIntoLines(FileText) {
    return FileText.split(/\r\n|\n/);
}

// generate a file list from a given directory path
// iterate through Subdirectories too!
function* Dispense1by1FilenamesFromADirectory(dir) {
    const ItemsFound = readdirSync(dir, { withFileTypes: true });
    for (const item of ItemsFound) {
        const res = resolve(dir,  item.name);
        if ( item.isDirectory() === true) {
            yield* Dispense1by1FilenamesFromADirectory(res);
        } else {
            yield res;
        }
    }
}
  
// Extract the files creation date
function getfilesize(filepath) {
    if(typeof filepath != "string" || filepath == "")  return -1;
    const { size } = statSync(filepath);
    return size;
}

// Extract the files creation date
function getCreationDate(filepath) {
    if(typeof filepath != "string" || filepath == "")  return -1;
    const { mtime } = statSync(filepath);
    return mtime.toLocaleDateString("en-US");
}

// Copy files from Directory to a Directory
function copyDirectory(source, destination) {
    if( !existsSync(destination) ) 
        mkdirSync(destination, { recursive: true });
    
    readdirSync(source, { withFileTypes: true }).forEach((entry) => {
      let sourcePath = join(source, entry.name);
      let destinationPath = join(destination, entry.name);

      if(!entry.isDirectory())
        console.log(`\tcopying from ${sourcePath} to ${destinationPath}`);
        copyFileSync(sourcePath, destinationPath);
    });
}

// Delete files in Directory
// function deleteDirectory(directory) {
//     if( existsSync(directory) ) {
//         console.log(`\t***deleting directory ${directory}`);
//         DirFileList(directory, true).forEach((filepathname) => {
//             const RegExp = /[A-Z]+/;
//             if( RegExp.test(filepathname) ) {
//                 console.log(`\tDeleting ${filepathname}`);
//                 unlinkSync(filepathname);
//             }
//         });
//         console.log("\t*** deletion completed ***");
//     }
//     return true;
// }

function* Dispense1by1FilenamesFromADirectory(dir) {
  try {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile()) yield join(dir, entry.name);
    }
  } catch (err) {
    console.error(`❌ Failed to read directory: ${dir}`, err.message);
  }
}

// Using Dispense1by1FilenamesFromADirectory(dir) create an array list of files
// if the argument 'false' is passed, it will list all files.
// ✅ In FileUtils.js — pure, no side effects
function listFilesInDirectory(directory, includeOnlyTodays = true) {
  console.log(chalk.cyan(`\t*** Listing files in: ${directory}`));
  const files = DirFileList(directory, includeOnlyTodays);
  console.log(`\tFound ${files.length} files.`);
  return files;
}

// Return an array list of filenames, if boolean=true
// only the files having the current date.
function DirFileList(dir, OnlyTodaysDate = false) {
    // get todays date
    const currentDate = new Date, 
          todaysDate  = currentDate.toLocaleDateString("en-US"); 
  
    let FileList = [];
    for (const f of Dispense1by1FilenamesFromADirectory(dir)) { // iterate through Yeild directory results
      // obtain the the file creation date  
      const fileCreationDate = getCreationDate(f);
      // console.log(`todaysDate = ${todaysDate}, fileCreationDate = ${fileCreationDate}`);

      // if enabled only store the files the were created on today's date.
      if( OnlyTodaysDate === true && todaysDate === fileCreationDate ) FileList.push(f);
      else if( OnlyTodaysDate === false ) FileList.push(f); // else if not enabled capture all files.
    }
    return FileList;
}
 
 // Reads & Returns the entire text from a single file.    
function getFileContents(Pathfile) {
  // ✅ Normalize path (handle \\ vs /, resolve relative paths)
  const path = require('path');
  const resolvedPath = path.resolve(Pathfile);
  
  console.log(`[DEBUG] 📖 getFileContents: checking "${resolvedPath}"`);

  if (!existsSync(resolvedPath)) {
    const err = new Error(`File not found: ${resolvedPath}`);
    err.code = 'ENOENT';
    console.error(`[DEBUG] ❌ ${err.message}`);
    throw err;
  }

  try {
    const content = readFileSync(resolvedPath, 'utf8'); // ✅ simpler encoding
    console.log(`[DEBUG] ✅ Read ${content.length} chars from "${path.basename(resolvedPath)}"`);
    return content;
  } catch (err) {
    err.message = `Failed to read file "${resolvedPath}": ${err.message}`;
    console.error(`[DEBUG] 🛑 getFileContents error:`, err.message);
    throw err;
  }
}

function ReadAllAndExractLineRecords(filepath) {
    const content = getFileContents(filepath);
    // Handle \r (PR), \n (Unix), \r\n (Windows)
    return content.split(/\r\n|\r|\n/).map(l => l.trim()).filter(l => l !== '');   
}

// Physically Writes an [array of lines] out to the file passed.
function WriteAllLinesOut2ThisFile(fd, lines) {
    let result = false;
    // function statement to actually write lines
    const WriteLines = (fd,rows) => { 
                                    // iterate through the array of lines
                                    rows.forEach(row => { // current line
                                        if(!row.includes('undefined'))
                                            writeFileSync(fd, row); //write 1 line out
                                    });
                                    return true;
                                  };

    // Write out all Lines to the file = fd
    try {
        result = WriteLines(fd,lines); // invoke the function       
    }
    catch(err) {
        let error = 'Error occurred in WriteAllLinesOut2ThisFile()' +
                    `\r\n${err.name} ${err.message}` +
                    `\r\n${err.stack}`;
        console.log(error);
        if( (err.name).search('Error EPERM operation not permitted') ) {
            exit(1); 
        }
        throw err;
    }
    finally {
        return result;
    }
}

// Write out an array of Lines to a CSV file based on the filePath
function WriteRecordsOut2CSVFile(filePath, lines){
    console.log('\t\tWriteRecordsOut2CSVFile()');
    let result = false;
    if( !lines || lines.length < 1) return result;
    // Write Output to a CSV file
    try {
        let fd = openSync(filePath, 'w+'); // open/overwrite file for write operation.
        result = WriteAllLinesOut2ThisFile(fd, lines);
        closeSync(fd); fd = undefined;
    } catch (err) {
        let error = 'Error occurred in WriteRecordsOut2CSVFile()' +
                    `\r\n${err.name} ${err.message}` +
                    `\r\n${err.stack}`; 
        console.log(error);
        throw err;
    }
    finally {
        return result;
    }
}

function RenameFile(sourceFile,targetFile) {
    console.log(`\tRenaming File\r\n\tFROM: ${sourceFile}\r\n\tTO: ${targetFile}`);
    try {
        renameSync(sourceFile,targetFile);
    }
    catch(err) {
        let error = `Error Renaming File\r\n${err.message}`;
        console.log(error);
        throw error;
    }
    return;
}

function extractTeamName(filename) {
  const match = filename.match(/^Team(\d+)_/);
  return match ? `Team${match[1]}` : null;
}

function extractTeamNamesFromFiles(filePaths) {
  return new Set(
    filePaths
      .map(fp => path.basename(fp))
      .map(extractTeamName)
      .filter(name => name !== null)
  );
}

module.exports = {
    Dispense1by1FilenamesFromADirectory,
    getfilesize,
    getCreationDate,
    listFilesInDirectory,
    Dispense1by1FilenamesFromADirectory,
    copyDirectory,
    DirFileList,
    extractTeamName,
    getFileContents,
    RenameFile,
    extractTeamName,
    extractTeamNamesFromFiles,
    BreakUpFileIntoLines,
    ReadAllAndExractLineRecords,
    WriteAllLinesOut2ThisFile,
    WriteRecordsOut2CSVFile
};
