/**
 * MEDICAL PRESCRIPTION OCR POST-PROCESSING MODULE
 * 
 * Expert backend engineering for extracting structured data from
 * noisy OCR text of handwritten doctor prescriptions.
 * 
 * ARCHITECTURE: Rule-based NLP + Medical Heuristics (No ML)
 * TARGET: 90%+ usability for demo-quality output
 * SAFETY: Prioritizes readability over automation
 * 
 * @author Medical OCR Demo Team
 * @version 2.0
 */

// ============================================
// MEDICAL DICTIONARY - Common Medicine Corrections
// ============================================

const MEDICINE_DICTIONARY = {
  // Antibiotics
  'amoxicilin': 'Amoxicillin',
  'amoxycillin': 'Amoxicillin',
  'amoxieillin': 'Amoxicillin',
  'azithromycin': 'Azithromycin',
  'azithromvcin': 'Azithromycin',
  'azythromycin': 'Azithromycin',
  'ciprofloxacin': 'Ciprofloxacin',
  'ciprofloxacim': 'Ciprofloxacin',
  'doxycycline': 'Doxycycline',
  'doxvcycline': 'Doxycycline',
  
  // Pain & Fever
  'paracetamol': 'Paracetamol',
  'paracetamo1': 'Paracetamol',
  'paracetamal': 'Paracetamol',
  'ibuprofen': 'Ibuprofen',
  'ibuprolem': 'Ibuprofen',
  'diclofenac': 'Diclofenac',
  'diclofenac': 'Diclofenac',
  'aspirin': 'Aspirin',
  'aspirim': 'Aspirin',
  
  // Gastro
  'omeprazole': 'Omeprazole',
  'omeprazo1e': 'Omeprazole',
  'omeprazol': 'Omeprazole',
  'pantoprazole': 'Pantoprazole',
  'pantoprazo1e': 'Pantoprazole',
  'ranitidine': 'Ranitidine',
  'ranitidime': 'Ranitidine',
  'domperidone': 'Domperidone',
  'domperidon': 'Domperidone',
  
  // Respiratory
  'cetirizine': 'Cetirizine',
  'cetirizin': 'Cetirizine',
  'cetrizine': 'Cetirizine',
  'montelukast': 'Montelukast',
  'montelukast': 'Montelukast',
  'salbutamol': 'Salbutamol',
  'salbutamo1': 'Salbutamol',
  
  // Diabetes
  'metformin': 'Metformin',
  'metformim': 'Metformin',
  'glimepiride': 'Glimepiride',
  'glimepride': 'Glimepiride',
  'insulin': 'Insulin',
  'insulin': 'Insulin',
  
  // Cardiovascular
  'atenolol': 'Atenolol',
  'atenolo1': 'Atenolol',
  'amlodipine': 'Amlodipine',
  'amlodipim': 'Amlodipine',
  'atorvastatin': 'Atorvastatin',
  'atorvastatim': 'Atorvastatin',
  'losartan': 'Losartan',
  'losartam': 'Losartan',
  
  // Vitamins & Supplements
  'vitamin': 'Vitamin',
  'vitamim': 'Vitamin',
  'calcium': 'Calcium',
  'calcjum': 'Calcium',
  'iron': 'Iron',
  'irom': 'Iron',
  'folic': 'Folic Acid',
  'zincovit': 'Zincovit',
  'becosules': 'Becosules',
};

// ============================================
// COMMON OCR CHARACTER ERRORS
// ============================================

const OCR_ERROR_PATTERNS = {
  // Dosage frequency
  '0D': 'OD',
  '0d': 'OD',
  '1D': 'ID',
  '8D': 'BD',
  'bd': 'BD',
  'tds': 'TDS',
  'qds': 'QDS',
  'hs': 'HS',
  'prn': 'PRN',
  'stat': 'STAT',
  'sos': 'SOS',
  
  // Timing
  'af': 'AF',
  'bf': 'BF',
  'wf': 'WF',
  
  // Medicine forms
  'tab': 'Tab',
  'cap': 'Cap',
  'syr': 'Syr',
  'inj': 'Inj',
  'susp': 'Susp',
  'oint': 'Oint',
  'drops': 'Drops',
  
  // Units
  'mg': 'mg',
  'ml': 'ml',
  'mcg': 'mcg',
  'gm': 'gm',
};

// ============================================
// SECTION KEYWORDS FOR CLASSIFICATION
// ============================================

const SECTION_KEYWORDS = {
  patientInfo: ['name', 'age', 'patient', 'date', 'gender', 'male', 'female', 'years', 'yrs', 'y/o'],
  medicine: ['tab', 'cap', 'syr', 'inj', 'susp', 'oint', 'drops', 'tablet', 'capsule', 'syrup', 'injection', 'mg', 'ml'],
  advice: ['advice', 'instruction', 'avoid', 'drink', 'rest', 'diet', 'take', 'follow'],
  followUp: ['follow', 'up', 'revisit', 'next', 'visit', 'review', 'after', 'days', 'weeks'],
  tests: ['test', 'lab', 'investigation', 'blood', 'urine', 'x-ray', 'scan', 'ecg', 'echo'],
  doctor: ['dr', 'doctor', 'mbbs', 'md', 'ms', 'qualification', 'reg', 'registration'],
};

// ============================================
// 1. NORMALIZE TEXT
// ============================================

/**
 * Normalizes raw OCR text by:
 * - Removing extra whitespace
 * - Fixing broken newlines
 * - Standardizing casing for medical terms
 * 
 * @param {string} text - Raw OCR text
 * @returns {string} Normalized text
 */
function normalizeText(text) {
  if (!text) return '';
  
  // Remove carriage returns
  let normalized = text.replace(/\r/g, '');
  
  // Replace multiple spaces with single space
  normalized = normalized.replace(/ {2,}/g, ' ');
  
  // Fix broken newlines (words split across lines)
  normalized = normalized.replace(/([a-z])-\n([a-z])/gi, '$1$2');
  
  // Remove lines with only special characters
  normalized = normalized.split('\n')
    .filter(line => /[a-zA-Z0-9]/.test(line))
    .join('\n');
  
  // Trim each line
  normalized = normalized.split('\n')
    .map(line => line.trim())
    .join('\n');
  
  // Remove excessive newlines (more than 2)
  normalized = normalized.replace(/\n{3,}/g, '\n\n');
  
  return normalized;
}

// ============================================
// 2. TOKENIZE LINES
// ============================================

/**
 * Splits text into clean lines - PRESERVES ALL TEXT
 * Only removes truly empty lines
 * 
 * @param {string} text - Normalized text
 * @returns {string[]} Array of clean lines (ALL TEXT PRESERVED)
 */
function tokenizeLines(text) {
  if (!text) return [];
  
  const lines = text.split('\n');
  const cleanLines = [];
  
  for (let line of lines) {
    line = line.trim();
    
    // Only skip completely empty lines
    if (!line) continue;
    
    // PRESERVE EVERYTHING ELSE - let humans decide what's noise
    cleanLines.push(line);
  }
  
  return cleanLines;
}

// ============================================
// 3. FIX COMMON OCR ERRORS
// ============================================

/**
 * Corrects common OCR character misrecognitions
 * Examples: 0D → OD, 1D → ID, af → AF
 * 
 * @param {string} line - Single line of text
 * @returns {string} Corrected line
 */
function fixCommonOCRErrors(line) {
  if (!line) return '';
  
  let fixed = line;
  
  // Apply OCR error corrections
  for (const [error, correction] of Object.entries(OCR_ERROR_PATTERNS)) {
    // Use word boundary regex for accurate replacement
    const regex = new RegExp(`\\b${error}\\b`, 'gi');
    fixed = fixed.replace(regex, correction);
  }
  
  // Remove repeated symbols (e.g., "---" or "===")
  fixed = fixed.replace(/([^\w\s])\1{2,}/g, '$1');
  
  // Fix common number-letter confusion
  fixed = fixed.replace(/\b1\s*-\s*0\s*-\s*1\b/g, '1-0-1');
  fixed = fixed.replace(/\b1\s*-\s*1\s*-\s*1\b/g, '1-1-1');
  fixed = fixed.replace(/\b0\s*-\s*1\s*-\s*0\b/g, '0-1-0');
  
  return fixed;
}

// ============================================
// 4. MEDICAL DICTIONARY CORRECTION
// ============================================

/**
 * Auto-corrects common medicine spelling mistakes
 * Case-insensitive fuzzy matching
 * 
 * @param {string} line - Line potentially containing medicine name
 * @returns {string} Line with corrected medicine names
 */
function medicalDictionaryCorrection(line) {
  if (!line) return '';
  
  let corrected = line;
  
  // Case-insensitive replacement for each medicine
  for (const [misspelled, correct] of Object.entries(MEDICINE_DICTIONARY)) {
    const regex = new RegExp(`\\b${misspelled}\\b`, 'gi');
    corrected = corrected.replace(regex, correct);
  }
  
  return corrected;
}

// ============================================
// 5. DETECT SECTION
// ============================================

/**
 * Classifies a line into one of the prescription sections:
 * - patientInfo: Name, age, date, gender
 * - medicine: Medications and dosages
 * - advice: Doctor's instructions
 * - followUp: Next visit information
 * - tests: Lab investigations
 * - doctor: Doctor details
 * 
 * @param {string} line - Single line of text
 * @returns {string} Section name or 'unknown'
 */
function detectSection(line) {
  if (!line) return 'unknown';
  
  const lowerLine = line.toLowerCase();
  
  // Score each section based on keyword matches
  const scores = {};
  for (const [section, keywords] of Object.entries(SECTION_KEYWORDS)) {
    scores[section] = 0;
    for (const keyword of keywords) {
      if (lowerLine.includes(keyword)) {
        scores[section]++;
      }
    }
  }
  
  // Find section with highest score
  let maxScore = 0;
  let detectedSection = 'unknown';
  
  for (const [section, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      detectedSection = section;
    }
  }
  
  // If no keywords matched, return unknown
  return maxScore > 0 ? detectedSection : 'unknown';
}

// ============================================
// 6. PARSE MEDICINE LINE - MODULAR EXTRACTION
// ============================================

/**
 * Extracts medicine name from line
 * @param {string} line - Medicine line
 * @returns {string} Medicine name or empty string
 */
function extractName(line) {
  if (!line) return '';
  
  // Try pattern matching for structured names
  const nameMatch = line.match(/^[^\d]*?([A-Z][a-zA-Z\s]+?)(?:\s+\d|\s+Tab|\s+Cap|\s+Syr|\s+Inj|$)/);
  if (nameMatch) {
    return nameMatch[1].trim();
  }
  
  // Fallback: take first 2-3 meaningful words
  const words = line.split(/\s+/).filter(w => w.length > 2);
  return words.slice(0, 2).join(' ');
}

/**
 * Extracts dosage pattern from line
 * @param {string} line - Medicine line
 * @returns {string} Dosage pattern or empty string
 */
function extractDosage(line) {
  if (!line) return '';
  
  const dosagePatterns = [
    /\b(\d\s*-\s*\d\s*-\s*\d)\b/,  // 1-0-1, 1-1-1
    /\b(OD|BD|TDS|QDS|HS|PRN|STAT|SOS)\b/i,
    /\b(\d+\s*mg|\d+\s*ml|\d+\s*mcg)\b/i
  ];
  
  for (const pattern of dosagePatterns) {
    const match = line.match(pattern);
    if (match) {
      return match[1].toUpperCase();
    }
  }
  
  return '';
}

/**
 * Extracts timing information from line
 * @param {string} line - Medicine line
 * @returns {string} Timing (AF/BF/WF) or empty string
 */
function extractTiming(line) {
  if (!line) return '';
  
  const timingMatch = line.match(/\b(AF|BF|WF|before food|after food|with food)\b/i);
  if (timingMatch) {
    return timingMatch[1].toUpperCase();
  }
  
  return '';
}

/**
 * Extracts duration from line
 * @param {string} line - Medicine line
 * @returns {string} Duration or empty string
 */
function extractDuration(line) {
  if (!line) return '';
  
  const durationMatch = line.match(/(\d+)\s*(day|days|week|weeks|month|months)/i);
  if (durationMatch) {
    return `${durationMatch[1]} ${durationMatch[2].toLowerCase()}`;
  }
  
  return '';
}

/**
 * Parses a medicine line into structured components
 * Uses modular extraction functions for clean separation
 * 
 * @param {string} line - Line containing medicine information
 * @returns {Object} Structured medicine object
 */
function parseMedicineLine(line) {
  if (!line) return null;
  
  return {
    raw: line,
    name: extractName(line) || '',
    dosage: extractDosage(line) || '',
    timing: extractTiming(line) || '',
    duration: extractDuration(line) || ''
  };
}

// ============================================
// 7. BUILD STRUCTURED OUTPUT
// ============================================

/**
 * Organizes processed lines into structured JSON output
 * CRITICAL: Preserves ALL unclassified text for human review
 * ALL SECTIONS ARE ARRAYS for consistent data structure
 * 
 * @param {string[]} lines - Array of processed lines
 * @returns {Object} Structured prescription data
 */
function buildStructuredOutput(lines) {
  const output = {
    patientInfo: [],      // 🔥 Array format
    medicines: [],
    advice: [],
    followUp: [],         // 🔥 Array format
    tests: [],
    doctor: [],           // 🔥 Array format
    unclassified: []      // 🔥 Captures ALL unclassified text
  };
  
  for (const line of lines) {
    let placed = false;  // 🔥 Track if line was classified
    const section = detectSection(line);
    
    // Try to place in appropriate section
    if (section === 'patientInfo') {
      output.patientInfo.push(line);
      placed = true;
    }
    else if (section === 'medicine') {
      const medicine = parseMedicineLine(line);
      if (medicine && medicine.name) {
        output.medicines.push(medicine);
        placed = true;
      }
    }
    else if (section === 'advice') {
      output.advice.push(line);
      placed = true;
    }
    else if (section === 'followUp') {
      output.followUp.push(line);
      placed = true;
    }
    else if (section === 'tests') {
      output.tests.push(line);
      placed = true;
    }
    else if (section === 'doctor') {
      output.doctor.push(line);
      placed = true;
    }
    
    // 🔥 CRITICAL: If not placed anywhere, preserve in unclassified
    // NEVER LOSE TEXT - let humans review and decide
    if (!placed) {
      output.unclassified.push(line);
    }
  }
  
  // 🔥 GUARANTEE: Unclassified MUST ALWAYS have content for human review
  // If empty, add a verification note to ensure human oversight
  if (output.unclassified.length === 0) {
    output.unclassified.push('✓ All text automatically classified - Manual review recommended');
  }
  
  return output;
}

// ============================================
// 8. MAIN PROCESSING FUNCTION
// ============================================

/**
 * MAIN ENTRY POINT
 * Processes raw OCR text through complete NLP pipeline
 * 
 * @param {string} rawText - Raw OCR output from Tesseract
 * @returns {Object} Structured, cleaned prescription data
 * 
 * @example
 * const result = processPrescriptionText(ocrText);
 * console.log(result.medicines); // Array of medicine objects
 */
function processPrescriptionText(rawText) {
  try {
    // STEP 1: Normalize text
    const normalized = normalizeText(rawText);
    
    // STEP 2: Tokenize into clean lines
    const lines = tokenizeLines(normalized);
    
    // STEP 3-4: Fix OCR errors and apply dictionary corrections
    const correctedLines = lines.map(line => {
      let fixed = fixCommonOCRErrors(line);
      fixed = medicalDictionaryCorrection(fixed);
      return fixed;
    });
    
    // STEP 5-7: Build structured output
    const sections = buildStructuredOutput(correctedLines);
    
    // Add statistics (including unclassified count for human review)
    const stats = {
      totalLines: correctedLines.length,
      medicinesFound: sections.medicines.length,
      adviceCount: sections.advice.length,
      testsCount: sections.tests.length,
      unclassifiedCount: sections.unclassified.length  // 🔥 Alert humans to manual review needs (always >= 1)
    };
    
    // 🔥 Return in requested format
    return {
      success: true,
      rawText: rawText,           // 🔥 FULL OCR TEXT at top level
      sections: sections,         // 🔥 All sections as arrays
      stats: stats,
      processedLines: correctedLines
    };
    
  } catch (error) {
    console.error('NLP Processing Error:', error);
    return {
      success: false,
      error: error.message,
      rawText: rawText || '',     // 🔥 Preserve raw text even on error
      sections: {
        patientInfo: [],
        medicines: [],
        advice: [],
        followUp: [],
        tests: [],
        doctor: [],
        unclassified: [rawText || '❌ Processing error - Original text preserved']  // 🔥 Always include unclassified array with content
      },
      stats: {
        totalLines: 0,
        medicinesFound: 0,
        adviceCount: 0,
        testsCount: 0,
        unclassifiedCount: 1
      }
    };
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  processPrescriptionText,
  // Export individual pipeline functions for testing
  normalizeText,
  tokenizeLines,
  fixCommonOCRErrors,
  medicalDictionaryCorrection,
  detectSection,
  parseMedicineLine,
  buildStructuredOutput,
  // Export modular extraction functions for testing
  extractName,
  extractDosage,
  extractTiming,
  extractDuration
};
