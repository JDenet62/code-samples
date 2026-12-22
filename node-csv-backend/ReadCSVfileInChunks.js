// src/js/CSVReader.js
const fs = require('fs');
const Papa = require('papaparse');

/**
 * Parses a CSV file asynchronously, chunk by chunk.
 * @param {string} filepath - Path to CSV file
 * @param {number} [chunkSize=10000] - Rows per chunk
 * @returns {Promise<Array>} - Promise resolving to array of parsed records
 */
async function parseCSVFile(filepath, chunkSize = 10000) {
  return new Promise((resolve, reject) => {
    const records = [];
    let errorOccurred = false;

    // Create read stream
    const stream = fs.createReadStream(filepath);
    
    const config = {
      header: true,
      skipEmptyLines: true,
      delimiter: ',',          // auto-detected if omitted
      quoteChar: '"',
      dynamicTyping: true,     // converts "123" → 123, "true" → true, etc.
      chunk: (results) => {
        if (errorOccurred) return;
        
        if (results.errors && results.errors.length > 0) {
          console.warn(`⚠️ CSV chunk errors:`, results.errors.slice(0, 3));
        }
        
        if (Array.isArray(results.data)) {
          records.push(...results.data);
        }
      },
      complete: () => {
        if (!errorOccurred) {
          console.log(`✅ CSV parsing complete: ${records.length} records`);
          resolve(records);
        }
      },
      error: (error) => {
        errorOccurred = true;
        const msg = error.message || String(error);
        console.error(`💥 CSV parse error:`, msg);
        reject(new Error(`CSV parse failed: ${msg}`));
      }
    };

    // ✅ CORRECT: Use Papa.parse with Node stream via pipe
    stream.pipe(Papa.parse(Papa.NODE_STREAM_INPUT, config));
  });
}

/**
 * Legacy wrapper for compatibility (if needed)
 */
async function streamFileInChunks(filepath, chunkSize = 10000) {
  try {
    const lines = await parseCSVFile(filepath, chunkSize);
    return lines;
  } catch (err) {
    console.error('streamFileInChunks failed:', err.message);
    throw err;
  }
}

module.exports = {
  parseCSVFile,
  streamFileInChunks  // alias for backward compat
};