'use strict'

/*
 * This module hold misc function to do reoccuring tasks on data
 */
// Return the TEAM name portion of FileName
function extractTeamName(fname) {
    const x         = fname.indexOf('_');
    if(fname.split('')[0] != 'T') return "";
    return (x > 0)? fname.substring(0, x) : "";
}

/*
 * This function derives valid team names for processing *
 */
 function getTeamNameList (List) {
    if( !List || !(List.fname instanceof Array) || List.fname.length < 1  ) { console.error('No List'); return []; }
    // get a list of active team folers
    let gatherTeamFolders = new Set();
    List.fname.forEach((fn) => {
        if (fn != null && fn != "" ) {
            // console.log(fn);
            let thisFname = extractTeamName(fn);
            gatherTeamFolders.add( thisFname );
        }
    });
    return [ ...gatherTeamFolders ]; // convert back to array
}

// Test if a string contains a number? returns boolean;
function hasNumber(myString) {
    return /\d/.test(myString);
}

function isNumber(val) {
    return !isNaN(val);
}

/*
 * This function splits lines into fields or columns by looking at
 * opening and closing double quotes. Any comma within the quotes
 * will be replaced with a space chr/
 */ 
function getUnicodeCharacter(cp) {

    if (cp >= 0 && cp <= 0xD7FF || cp >= 0xE000 && cp <= 0xFFFF) {
        return String.fromCharCode(cp);
    } else if (cp >= 0x10000 && cp <= 0x10FFFF) {

        // we substract 0x10000 from cp to get a 20-bits number
        // in the range 0..0xFFFF
        cp -= 0x10000;

        // we add 0xD800 to the number formed by the first 10 bits
        // to give the first byte
        var first = ((0xffc00 & cp) >> 10) + 0xD800

        // we add 0xDC00 to the number formed by the low 10 bits
        // to give the second byte
        var second = (0x3ff & cp) + 0xDC00;

        return String.fromCharCode(first) + String.fromCharCode(second);
    }
}

/*
 * When some correspondance fails a JSON may not be returned.
 * So this function helps me determine if string is JSON.
 */
 function isJson(str) {
    try {
        JSON.parse(str);
    } catch(e) {
        console.error(e);
        return false;
    }
    return true;
}

// ✅ Legacy fallback (if ever needed)
function SplitColumnsIn2AnArray(line, expected = 14) {
  return line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
    .map(s => s.trim().replace(/^"(.*)"$/, '$1'))
    .concat(Array(expected).fill(''))
    .slice(0, expected);
}

module.exports = {
    isJson,
    isNumber,
    hasNumber,
    extractTeamName,
    getTeamNameList,
    getUnicodeCharacter,
    SplitColumnsIn2AnArray
};
    