/*
 * @Author: John.Doucette 
 * @Date: 2022-01-21 11:29:55 
 * @Last Modified by: John Doucette
 * @Last Modified time: 2025-10-22 09:28:01 09:28:01
 *
 * Utility for comparing strings by percentage match, using SOUNDEX and substring logic.
 * Now includes:
 *   - Normalization for common vowel pair sound-alikes (e.g., 'au' -> 'o')
 *   - OPTIONAL single-vowel normalization (e.g., 'a' ↔ 'o', 'e' ↔ 'i') — disabled by default
 */

console.log("StringMatchByPercentage.js loaded");

/**
 * Normalizes common vowel pair sound-alikes to their phonetic equivalents.
 * This helps catch misspellings like 'au' for 'o', 'ie' for 'y', 'eau' for 'u', etc.
 * @param {string} word - The word to normalize.
 * @param {boolean} [normalizeSingleVowels=false] - Whether to normalize single vowels.
 * @returns {string} - The normalized word.
 */
function normalizeVowelPairs(word, normalizeSingleVowels = false) {
    // Order matters: longer patterns first
    const replacements = [
        { pattern: /roberto/gi, replacement: 'robert' },
        { pattern: /jon/gi, replacement: 'john' },
        { pattern: /mike/gi, replacement: 'michael' },
        { pattern: /tom/gi, replacement: 'thomas' },
        { pattern: /chris/gi, replacement: 'christopher' },
        { pattern: /steve/gi, replacement: 'stephen' },
        { pattern: /jim/gi, replacement: 'james' },
        { pattern: /bill/gi, replacement: 'william' },
        { pattern: /bob/gi, replacement: 'robert' },
        { pattern: /dave/gi, replacement: 'david' },
        { pattern: /pat/gi, replacement: 'patrick' },
        { pattern: /dan/gi, replacement: 'daniel' },
        { pattern: /ed/gi, replacement: 'edward' },
        { pattern: /frank/gi, replacement: 'francis' },
        { pattern: /joe/gi, replacement: 'joseph' },
        { pattern: /rick/gi, replacement: 'richard' },
        { pattern: /tim/gi, replacement: 'timothy' },
        { pattern: /ken/gi, replacement: 'kenneth' },
        { pattern: /lou/gi, replacement: 'louis' },
        { pattern: /hal/gi, replacement: 'harold' },
        { pattern: /art/gi, replacement: 'arthur' },
        { pattern: /ted/gi, replacement: 'theodore' },
        { pattern: /ron/gi, replacement: 'ronald' },
        { pattern: /don/gi, replacement: 'donald' },
        { pattern: /gene/gi, replacement: 'eugene' },
        { pattern: /joey/gi, replacement: 'joseph' },
        { pattern: /tony/gi, replacement: 'anthony' },
        { pattern: /lee/gi, replacement: 'leonard' },
        { pattern: /sam/gi, replacement: 'samuel' },
        { pattern: /fred/gi, replacement: 'frederick' },
        { pattern: /harry/gi, replacement: 'henry' },
        { pattern: /jack/gi, replacement: 'john' },
        { pattern: /billy/gi, replacement: 'william' },
        { pattern: /bobby/gi, replacement: 'robert' },
        { pattern: /charlie/gi, replacement: 'charles' },
        { pattern: /danny/gi, replacement: 'daniel' },
        { pattern: /peter/gi, replacement: 'pierre' },
        { pattern: /sue/gi, replacement: 'susan' },
        { pattern: /kathy/gi, replacement: 'catherine' },
        { pattern: /kate/gi, replacement: 'catherine' },
        { pattern: /beth/gi, replacement: 'elizabeth' },
        { pattern: /liz/gi, replacement: 'elizabeth' },
        { pattern: /nancy/gi, replacement: 'ann' },
        { pattern: /ann/gi, replacement: 'anne' },
        { pattern: /marie/gi, replacement: 'mary' },
        { pattern: /margaret/gi, replacement: 'maggie' },
        { pattern: /peggy/gi, replacement: 'margaret' },
        { pattern: /donna/gi, replacement: 'donna' }, // no change
        { pattern: /tracy/gi, replacement: 'teresa' },
        { pattern: /sharon/gi, replacement: 'shirley' },
        { pattern: /carol/gi, replacement: 'caroline' },
        { pattern: /diane/gi, replacement: 'diana' },
        { pattern: /barbara/gi, replacement: 'barb' },
        { pattern: /debbie/gi, replacement: 'deborah' },
        { pattern: /sandy/gi, replacement: 'alexandra' },
        { pattern: /tina/gi, replacement: 'christina' },
        { pattern: /linda/gi, replacement: 'lynne' },
        { pattern: /karen/gi, replacement: 'kathleen' },
        { pattern: /amy/gi, replacement: 'amanda' },
        { pattern: /judy/gi, replacement: 'judith' },
        { pattern: /janet/gi, replacement: 'jane' },
        { pattern: /martha/gi, replacement: 'marcy' },
        { pattern: /joan/gi, replacement: 'joanne' },
        { pattern: /gloria/gi, replacement: 'glory' },
        { pattern: /dorothy/gi, replacement: 'dottie' },
        { pattern: /ruth/gi, replacement: 'ruthie' },
        { pattern: /shirley/gi, replacement: 'sherry' },
        { pattern: /cindy/gi, replacement: 'cynthia' },
        { pattern: /jennifer/gi, replacement: 'jenny' },
        { pattern: /kristin/gi, replacement: 'christine' },
        { pattern: /melissa/gi, replacement: 'mel' },
        { pattern: /heather/gi, replacement: 'heidi' },
        { pattern: /nicole/gi, replacement: 'nicki' },
        { pattern: /rebecca/gi, replacement: 'becky' },
        { pattern: /angela/gi, replacement: 'angel' },
        { pattern: /monica/gi, replacement: 'mona' },
        { pattern: /laura/gi, replacement: 'laurie' },
        { pattern: /amy/gi, replacement: 'amanda' },
        { pattern: /dawn/gi, replacement: 'dawn' }, // no change
        { pattern: /tracy/gi, replacement: 'tricia' },
        { pattern: /kelly/gi, replacement: 'kathleen' },
        { pattern: /tara/gi, replacement: 'taryn' },
        { pattern: /sarah/gi, replacement: 'sally' },
        { pattern: /emily/gi, replacement: 'em' },
        { pattern: /anna/gi, replacement: 'anne' },
        { pattern: /katie/gi, replacement: 'kathryn' },
        { pattern: /alyssa/gi, replacement: 'alison' },
        { pattern: /amber/gi, replacement: 'amanda' },
        { pattern: /megan/gi, replacement: 'meg' },
        { pattern: /courtney/gi, replacement: 'corinne' },
        { pattern: /ashley/gi, replacement: 'ash' },
        { pattern: /michelle/gi, replacement: 'mich' },
        { pattern: /jessica/gi, replacement: 'jess' },
        { pattern: /brittany/gi, replacement: 'bri' },
        { pattern: /nicole/gi, replacement: 'nicki' },
        { pattern: /julie/gi, replacement: 'jules' },
        { pattern: /samantha/gi, replacement: 'sam' },
        { pattern: /lauren/gi, replacement: 'lori' },
        { pattern: /natalie/gi, replacement: 'nat' },
        { pattern: /kelsey/gi, replacement: 'kels' },
        { pattern: /amber/gi, replacement: 'amanda' },
        { pattern: /molly/gi, replacement: 'mary' },
        { pattern: /jenna/gi, replacement: 'jenn' },
        { pattern: /kayla/gi, replacement: 'kay' },
        { pattern: /sara/gi, replacement: 'sally' },
        { pattern: /alexis/gi, replacement: 'alex' },
        { pattern: /mackenzie/gi, replacement: 'mac' },
        { pattern: /jordan/gi, replacement: 'jordy' },
        { pattern: /taylor/gi, replacement: 'tay' },
        { pattern: /morgan/gi, replacement: 'morg' },
        { pattern: /avery/gi, replacement: 'avi' },
        { pattern: /addison/gi, replacement: 'addie' },
        { pattern: /hailey/gi, replacement: 'hail' },
        { pattern: /autumn/gi, replacement: 'fall' },
        { pattern: /zoe/gi, replacement: 'zoey' },
        { pattern: /grace/gi, replacement: 'gracie' },
        { pattern: /ella/gi, replacement: 'ellie' },
        { pattern: /layla/gi, replacement: 'laila' },
        { pattern: /hannah/gi, replacement: 'hann' },
        { pattern: /mia/gi, replacement: 'mi' },
        { pattern: /scarlett/gi, replacement: 'scar' },
        { pattern: /chloe/gi, replacement: 'cloe' },
        { pattern: /victoria/gi, replacement: 'vicky' },
        { pattern: /ruby/gi, replacement: 'rubie' },
        { pattern: /ariel/gi, replacement: 'ari' },
        { pattern: /nora/gi, replacement: 'norah' },
        { pattern: /iris/gi, replacement: 'irene' },
        { pattern: /skylar/gi, replacement: 'sky' },
        { pattern: /madison/gi, replacement: 'maddie' },
        { pattern: /kennedy/gi, replacement: 'ken' },
        { pattern: /finn/gi, replacement: 'fin' },
        { pattern: /leo/gi, replacement: 'leon' },
        { pattern: /luca/gi, replacement: 'luciano' },
        { pattern: /milo/gi, replacement: 'miles' },
        { pattern: /max/gi, replacement: 'maxwell' },
        { pattern: /eli/gi, replacement: 'elijah' },
        { pattern: /leo/gi, replacement: 'leonardo' },
        { pattern: /jude/gi, replacement: 'judah' },
        { pattern: /theo/gi, replacement: 'theodore' },
        { pattern: /asher/gi, replacement: 'ash' },
        { pattern: /jackson/gi, replacement: 'jack' },
        { pattern: /levi/gi, replacement: 'lev' },
        { pattern: /maverick/gi, replacement: 'mav' },
        { pattern: /rhett/gi, replacement: 'rhett' }, // no change
        { pattern: /kai/gi, replacement: 'kai' }, // no change
        { pattern: /jax/gi, replacement: 'jackson' },
        { pattern: /finn/gi, replacement: 'finn' }, // no change
        { pattern: /rex/gi, replacement: 'reginald' },
        { pattern: /ozzy/gi, replacement: 'oscar' },
        { pattern: /knox/gi, replacement: 'knox' }, // no change
        { pattern: /sage/gi, replacement: 'sage' }, // no change
        { pattern: /tucker/gi, replacement: 'tuck' },
        { pattern: /beau/gi, replacement: 'bow' },
        { pattern: /colt/gi, replacement: 'colton' },
        { pattern: /dax/gi, replacement: 'dax' }, // no change
        { pattern: /drew/gi, replacement: 'andrew' },
        { pattern: /evan/gi, replacement: 'eugene' },
        { pattern: /gavin/gi, replacement: 'gave' },
        { pattern: /hudson/gi, replacement: 'hud' },
        { pattern: /jake/gi, replacement: 'jacob' },
        { pattern: /jason/gi, replacement: 'jay' },
        { pattern: /jose/gi, replacement: 'joseph' },
        { pattern: /kevin/gi, replacement: 'ken' },
        { pattern: /logan/gi, replacement: 'log' },
        { pattern: /mason/gi, replacement: 'mace' },
        { pattern: /nolan/gi, replacement: 'nole' },
        { pattern: /parker/gi, replacement: 'park' },
        { pattern: /quinn/gi, replacement: 'quint' },
        { pattern: /raymond/gi, replacement: 'ray' },
        { pattern: /remy/gi, replacement: 'rem' },
        { pattern: /ricardo/gi, replacement: 'rick' },
        { pattern: /robin/gi, replacement: 'robbie' },
        { pattern: /sawyer/gi, replacement: 'saw' },
        { pattern: /sebastian/gi, replacement: 'seb' },
        { pattern: /spencer/gi, replacement: 'spence' },
        { pattern: /trent/gi, replacement: 'trenton' },
        { pattern: /tyler/gi, replacement: 'ty' },
        { pattern: /wesley/gi, replacement: 'wes' },
        { pattern: /xavier/gi, replacement: 'xavi' },
        { pattern: /zachary/gi, replacement: 'zach' },
        { pattern: /zane/gi, replacement: 'zain' },
        { pattern: /zayn/gi, replacement: 'zain' },
        { pattern: /zion/gi, replacement: 'z' },
        { pattern: /aaron/gi, replacement: 'eran' },
        { pattern: /abigail/gi, replacement: 'abby' },
        { pattern: /adeline/gi, replacement: 'addy' },
        { pattern: /alana/gi, replacement: 'alan' },
        { pattern: /alexa/gi, replacement: 'alex' },
        { pattern: /alison/gi, replacement: 'ali' },
        { pattern: /alyson/gi, replacement: 'ali' },
        { pattern: /amanda/gi, replacement: 'mandy' },
        { pattern: /amber/gi, replacement: 'amanda' },
        { pattern: /amelia/gi, replacement: 'amelie' },
        { pattern: /anastasia/gi, replacement: 'ana' },
        { pattern: /andrea/gi, replacement: 'andi' },
        { pattern: /angie/gi, replacement: 'angela' },
        { pattern: /annabel/gi, replacement: 'annie' },
        { pattern: /april/gi, replacement: 'apr' },
        { pattern: /arabella/gi, replacement: 'bella' },
        { pattern: /ariana/gi, replacement: 'ari' },
        { pattern: /arlene/gi, replacement: 'arnie' },
        { pattern: /ashleigh/gi, replacement: 'ash' },
        { pattern: /aubrey/gi, replacement: 'aub' },
        { pattern: /ava/gi, replacement: 'av' },
        { pattern: /aviana/gi, replacement: 'avi' },
        { pattern: /bailey/gi, replacement: 'bail' },
        { pattern: /bella/gi, replacement: 'bell' },
        { pattern: /blake/gi, replacement: 'blak' },
        { pattern: /bridget/gi, replacement: 'bri' },
        { pattern: /brooke/gi, replacement: 'bro' },
        { pattern: /camille/gi, replacement: 'cam' },
        { pattern: /carmen/gi, replacement: 'car' },
        { pattern: /cassandra/gi, replacement: 'cass' },
        { pattern: /catalina/gi, replacement: 'cata' },
        { pattern: /cecilia/gi, replacement: 'ceci' },
        { pattern: /chloe/gi, replacement: 'cloe' },
        { pattern: /claire/gi, replacement: 'clara' },
        { pattern: /colette/gi, replacement: 'cole' },
        { pattern: /connie/gi, replacement: 'con' },
        { pattern: /cora/gi, replacement: 'cor' },
        { pattern: /daisy/gi, replacement: 'dais' },
        { pattern: /danielle/gi, replacement: 'dani' },
        { pattern: /delilah/gi, replacement: 'del' },
        { pattern: /diana/gi, replacement: 'di' },
        { pattern: /donna/gi, replacement: 'donna' }, // no change
        { pattern: /drew/gi, replacement: 'andrew' },
        { pattern: /eddie/gi, replacement: 'edward' },
        { pattern: /elena/gi, replacement: 'elen' },
        { pattern: /elise/gi, replacement: 'eliza' },
        { pattern: /ellen/gi, replacement: 'ellie' },
        { pattern: /emery/gi, replacement: 'emer' },
        { pattern: /emma/gi, replacement: 'emm' },
        { pattern: /enid/gi, replacement: 'en' },
        { pattern: /eva/gi, replacement: 'eve' },
        { pattern: /faith/gi, replacement: 'fay' },
        { pattern: /felicity/gi, replacement: 'feli' },
        { pattern: /florence/gi, replacement: 'flor' },
        { pattern: /frances/gi, replacement: 'frank' },
        { pattern: /gabriella/gi, replacement: 'gabi' },
        { pattern: /gabrielle/gi, replacement: 'gabi' },
        { pattern: /gigi/gi, replacement: 'gigi' }, // no change
        { pattern: /gracie/gi, replacement: 'grace' },
        { pattern: /gwen/gi, replacement: 'gwendolyn' },
        { pattern: /haley/gi, replacement: 'hail' },
        { pattern: /hazel/gi, replacement: 'haz' },
        { pattern: /heather/gi, replacement: 'heidi' },
        { pattern: /helen/gi, replacement: 'hel' },
        { pattern: /holly/gi, replacement: 'hol' },
        { pattern: /imogen/gi, replacement: 'imo' },
        { pattern: /irene/gi, replacement: 'iren' },
        { pattern: /isabelle/gi, replacement: 'izzy' },
        { pattern: /ivory/gi, replacement: 'iv' },
        { pattern: /jade/gi, replacement: 'jay' },
        { pattern: /janelle/gi, replacement: 'jane' },
        { pattern: /jasmine/gi, replacement: 'jazz' },
        { pattern: /jennifer/gi, replacement: 'jenny' },
        { pattern: /jessica/gi, replacement: 'jess' },
        { pattern: /jillian/gi, replacement: 'jill' },
        { pattern: /joan/gi, replacement: 'joanne' },
        { pattern: /jocelyn/gi, replacement: 'joss' },
        { pattern: /jody/gi, replacement: 'jodie' },
        { pattern: /jodi/gi, replacement: 'jodie' },
        { pattern: /jody/gi, replacement: 'jodie' },
        { pattern: /jordan/gi, replacement: 'jordy' },
        { pattern: /josephine/gi, replacement: 'josie' },
        { pattern: /julia/gi, replacement: 'julie' },
        { pattern: /juliet/gi, replacement: 'julie' },
        { pattern: /justine/gi, replacement: 'jus' },
        { pattern: /kaitlyn/gi, replacement: 'kait' },
        { pattern: /karen/gi, replacement: 'kathleen' },
        { pattern: /kayla/gi, replacement: 'kay' },
        { pattern: /kendall/gi, replacement: 'ken' },
        { pattern: /kenzie/gi, replacement: 'ken' },
        { pattern: /kiera/gi, replacement: 'kier' },
        { pattern: /kimberly/gi, replacement: 'kim' },
        { pattern: /kira/gi, replacement: 'kier' },
        { pattern: /kristen/gi, replacement: 'kris' },
        { pattern: /kylee/gi, replacement: 'kyle' },
        { pattern: /laila/gi, replacement: 'layla' },
        { pattern: /laura/gi, replacement: 'lorie' },
        // Add more as needed

        // ... existing vowel pairs ...
        { pattern: /eau/g, replacement: 'u' },   // 'eau' sounds like long 'u'
        { pattern: /au/g,  replacement: 'o' },   // 'au' sounds like 'o'
        { pattern: /ou/g,  replacement: 'u' },   // 'ou' can sound like 'u'
        { pattern: /ie/g,  replacement: 'y' },   // 'ie' sounds like 'y'
        { pattern: /ei/g,  replacement: 'a' },   // 'ei' can sound like 'a'
        { pattern: /ai/g,  replacement: 'e' },   // 'ai' can sound like 'e'
        { pattern: /oa/g,  replacement: 'o' },   // 'oa' is 'o'
        { pattern: /oo/g,  replacement: 'u' },   // 'oo' can sound like 'u'
        { pattern: /ea/g,  replacement: 'e' },   // 'ea' can sound like 'e'
        { pattern: /ue/g,  replacement: 'u' },   // 'ue' can sound like 'u'
        { pattern: /ey/g,  replacement: 'y' }   // 'ey' can sound like 'y'
    ];
    
    let result = word;
    for (const {pattern, replacement} of replacements) {
        result = result.replace(pattern, replacement);
    }

    // === NEW: Single-vowel normalization (optional) ===
    if (normalizeSingleVowels) {
        // Only apply if global flag is enabled
        const enableSingleVowelNorm = 
            typeof window !== 'undefined' && 
            window.gVars?.utils?.enableSingleVowelNorm === false;

        if (enableSingleVowelNorm) {
            const singleVowelMap = {
                'a': 'o', // cat ↔ cot
                'o': 'a',
                'e': 'i', // bet ↔ bit
                'i': 'e',
                'u': 'o'  // cut ↔ cot
            };
            result = result.split('').map(char => 
                singleVowelMap[char] || char
            ).join('');
        }
    }

    return result;
}

/**
 * Compares two name parts using Soundex + substring fallback
 */
function isNameMatch(a, b) {
    if (a === b) return true;
    if (a.includes(b) || b.includes(a)) return true;
    return soundex(a) === soundex(b);
}

/**
 * Standard Soundex implementation (no vowel normalization in core logic)
 */
function soundex(s) {
    if (!s || s.length === 0) return '';
    const t = s.toLowerCase();
    const f = t[0];
    const codes = { b:1, f:1, p:1, v:1, c:2, g:2, j:2, k:2, q:2, s:2, x:2, z:2, d:3, t:3, l:4, m:5, n:5, r:6 };
    let encoded = f;
    let prevCode = '';
    for (let i = 1; i < t.length; i++) {
        const char = t[i];
        const code = codes[char] || (['a','e','i','o','u','h','w','y'].includes(char) ? '' : null);
        if (code === null) continue; // skip non-letters? or treat as is
        if (code !== '' && code !== prevCode) {
            encoded += code;
            prevCode = code;
        }
        if (encoded.length === 4) break;
    }
    return (encoded + '000').slice(0, 4).toUpperCase();
}
/**
 * Cleans and normalizes a user input string.
 * - Removes commas, converts to lowercase, splits into words, removes garbage words, and normalizes vowel pairs.
 * @param {string} u - The input string to clean.
 * @returns {string[]} - An array of cleaned and normalized words.
 */
function clean(u) {
    u = u.replace(/,/g, ''); // Remove commas globally
    u = u.toLowerCase().split(" ");
    const garbageWords = ["garbage"]; // Array of words to exclude
    const cleaned = [];
    for (let y = 0; y < u.length; y++) {
        const word = u[y];
        if (word && !garbageWords.includes(word)) {
            // Don't use & or $ in comparison
            let val = word.replace(/\$/g, "").replace(/&/g, "");
            // ✅ Pass normalizeSingleVowels flag
            val = normalizeVowelPairs(val, true);
            cleaned.push(val);
        }
    }
    return cleaned;
}

/**
 * Checks if a word is a recognized title.
 * @param {string} word - The word to check.
 * @returns {boolean} - True if the word is a title, false otherwise.
 */
function isTitle(word) {
    const titles = ["mr", "mrs", "ms", "miss", "dr", "honorable", "sgt", "ssgt", "cpl", "cdr", "lt", "col", "gen", "maj", "capt", "rn", "colgen", "briggen", "majgen", "ltgen"];
    return titles.includes(word.toLowerCase());
}

/**
 * Checks if a word is a recognized preposition.
 * @param {string} word - The word to check.
 * @returns {boolean} - True if the word is a preposition, false otherwise.
 */
function isPreposition(word) {
    const prepositions = ["de", "of", "of the house"];
    return prepositions.includes(word.toLowerCase());
}

/**
 * Checks if a word is a recognized suffix.
 * @param {string} word - The word to check.
 * @returns {boolean} - True if the word is a suffix, false otherwise.
 */
function isSuffix(word) {
    const suffixes = ["sr", "jr", "esq", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
    return suffixes.includes(word.toLowerCase());
}

/**
 * Determines the type of a given word (Title, Preposition, Suffix, or Name).
 * @param {string} word - The word to classify.
 * @returns {number} - The Typ bitmask for the word, or 0 if it's a regular name part.
 */
function getWordType(word) {
    if (isTitle(word)) return Typ.Title;
    if (isPreposition(word)) return Typ.Preposition;
    if (isSuffix(word)) return Typ.Suffix;
    return 0; // Default to a regular name part (First, Middle, Last)
}

/**
 * Categorizes a cleaned array of words based on the Order_Of_Names ENUM.
 * @param {string[]} cleanedWords - An array of cleaned and normalized words.
 * @returns {number} - The ID from Typ representing the category, or 0 if no match.
 */
let Typ = Object.freeze({
    First: 1, // 1
    Middle1: 2, // 2
    Middle2: 4, // 4
    Last: 8, // 8
    Title: 16, // 16
    Preposition: 32, // 32
    Suffix: 64 // 64
});
let Order_Of_Names = Object.freeze({
    First: { wordCnt: 1, ID: Typ.First },
    Middle1: { wordCnt: 2, ID: Typ.Middle1 },
    Middle2: { wordCnt: 2, ID: Typ.Middle2 },
    Last: { wordCnt: 2, ID: Typ.Last },
    Title: { wordCnt: 1, ID: Typ.Title },
    Preposition: { wordCnt: 1, ID: Typ.Preposition },
    Suffix: { wordCnt: 1, ID: Typ.Suffix }
});
function categorizeSearchStringByOrderOfNames(cleanedWords) {
    const wordCount = cleanedWords.length;
    let detectedType = 0;
    
    if (wordCount === 0) {
        console.log("categorizeSearchStringByOrderOfNames: Empty cleanedWords, returning 0.");
        return 0; // No words to categorize
    }

    // Check for titles, prepositions, and suffixes
    const hasTitle = isTitle(cleanedWords[0]);
    const hasSuffix = isSuffix(cleanedWords[wordCount - 1]);
    let hasPreposition = false;
    for (let i = 1; i < wordCount - 1; i++) {
        if (isPreposition(cleanedWords[i])) {
            hasPreposition = true;
            break;
        }
    }

    // Example: 2-word names
    if (wordCount === 2 && !hasTitle && !hasPreposition && !hasSuffix) {
        detectedType = Typ.First | Typ.Last;
    }
    // Example: 3-word names
    else if (wordCount === 3) {
        if (hasTitle && !hasPreposition && !hasSuffix) { // Title First Last
            detectedType = Typ.Title | Typ.First | Typ.Last;
        } else if (!hasTitle && !hasPreposition && hasSuffix) { // First Last Suffix
            detectedType = Typ.First | Typ.Last | Typ.Suffix;
        } else if (!hasTitle && hasPreposition && !hasSuffix) { // First Preposition Last
            detectedType = Typ.First | Typ.Preposition | Typ.Last;
        } else if (!hasTitle && !hasPreposition && !hasSuffix) { // First Middle1 Last
            detectedType = Typ.First | Typ.Middle1 | Typ.Last;
        }
    }
    // Example: 4-word names
    else if (wordCount === 4) {
        if (hasTitle && !hasPreposition && !hasSuffix) { // Title First Middle1 Last
            detectedType = Typ.Title | Typ.First | Typ.Middle1 | Typ.Last;
        } else if (!hasTitle && !hasPreposition && hasSuffix) { // First Middle1 Last Suffix
            detectedType = Typ.First | Typ.Middle1 | Typ.Last | Typ.Suffix;
        } else if (hasTitle && !hasPreposition && hasSuffix) { // Title First Last Suffix
            detectedType = Typ.Title | Typ.First | Typ.Last | Typ.Suffix;
        } else if (!hasTitle && hasPreposition && !hasSuffix) { // First Middle1 Preposition Last
            detectedType = Typ.First | Typ.Middle1 | Typ.Preposition | Typ.Last;
        } else if (hasTitle && hasPreposition && !hasSuffix) { // Title First Preposition Last
            detectedType = Typ.Title | Typ.First | Typ.Preposition | Typ.Last;
        } else if (!hasTitle && !hasPreposition && !hasSuffix) { // First Middle1 Middle2 Last
            detectedType = Typ.First | Typ.Middle1 | Typ.Middle2 | Typ.Last;
        }
    }
    // Example: 5-word names
    else if (wordCount === 5) {
        if (hasTitle && !hasPreposition && hasSuffix) { // Title First Middle1 Last Suffix
            detectedType = Typ.Title | Typ.First | Typ.Middle1 | Typ.Last | Typ.Suffix;
        } else if (hasTitle && !hasPreposition && !hasSuffix) { // Title First Middle1 Middle2 Last
            detectedType = Typ.Title | Typ.First | Typ.Middle1 | Typ.Middle2 | Typ.Last;
        } else if (!hasTitle && !hasPreposition && hasSuffix) { // First Middle1 Middle2 Last Suffix
            detectedType = Typ.First | Typ.Middle1 | Typ.Middle2 | Typ.Last | Typ.Suffix;
        }
    }

    // Iterate through Order_Of_Names to find a matching ID and word count
    for (const key in Order_Of_Names) {
        if (Object.hasOwnProperty.call(Order_Of_Names, key)) {
            const order = Order_Of_Names[key];
            if (order.wordCnt === wordCount && order.ID === detectedType) {
                console.log(`categorizeSearchStringByOrderOfNames: Cleaned words: ${cleanedWords.join(' ')}, Detected Type: ${order.ID} (Key: ${key})`);
                return order.ID;
            }
        }
    }

    console.log(`categorizeSearchStringByOrderOfNames: No matching category found for words: ${cleanedWords.join(' ')}, Detected Type: ${detectedType}, Word Count: ${wordCount}`);
    return 0; // No matching category found
}

/**
 * Compares two full names, allowing omission of middle *initials* (single letters),
 * but not full middle names.
 * @param {string} correct - Correct full name (e.g., "Roberto C Lopez")
 * @param {string} user - User input name (e.g., "Roberto Lopez")
 * @returns {boolean}
 */
function compare(correct, user) {
    // Helper: clean and split name into parts, ignoring titles/suffixes for now
    function parseName(name) {
        return name
            .toLowerCase()
            .replace(/[,]/g, '')
            .split(/\s+/)
            .filter(part => part.length > 0);
    }

    const correctParts = parseName(correct);
    const userParts    = parseName(user);

    // Must have at least first and last name
    if (correctParts.length < 2 || userParts.length < 2) {
        return false;
    }

    // Extract first and last from both
    const correctFirst = correctParts[0];
    const correctLast  = correctParts[correctParts.length - 1];
    const userFirst    = userParts[0];
    const userLast     = userParts[userParts.length - 1];

    // First and last must match (Soundex or substring)
    if (!isNameMatch(correctFirst, userFirst) || !isNameMatch(correctLast, userLast)) {
        return false;
    }

    // If both have exactly 2 parts → match
    if (correctParts.length === 2 && userParts.length === 2) {
        return true;
    }

    // Case: user omitted middle, correct has middle
    if (userParts.length === 2 && correctParts.length === 3) {
        const middle = correctParts[1];
        // Only allow omission if middle is a single letter (initial)
        if (middle.length === 1) {
            return true;
        }
    }

    // Swapped Case: correct omitted middle, user has middle (less common, but symmetric)
    if (correctParts.length === 2 && userParts.length === 3) {
        const middle = userParts[1];
        if (middle.length === 1) {
            return true;
        }
    }

    // Both have 3 parts → all must match
    if (correctParts.length === 3 && userParts.length === 3) {
        return isNameMatch(correctParts[1], userParts[1]);
    }

    // For >3 parts, fall back to stricter logic or return false
    // (You can extend this if needed)
    return false;
}

// Enable single-vowel normalization in gVars (add this to your main app init)
// window.gVars.utils.enableSingleVowelNorm = true;