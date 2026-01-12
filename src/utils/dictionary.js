// Jargon dictionary management
import { getStorageValue, setStorageValue } from './storage.js';

const DEFAULT_DICTIONARY_KEY = 'jargonDictionary';
const CUSTOM_DICTIONARY_KEY = 'customDictionaries';
const INDUSTRY_DICTIONARY_KEY = 'industryDictionaries';

/**
 * Load default jargon dictionary
 * @returns {Promise<Object>}
 */
export async function loadDefaultDictionary() {
  try {
    // Try to load from storage first
    const stored = await getStorageValue(DEFAULT_DICTIONARY_KEY);
    if (stored) {
      return stored;
    }
    
    // Load from data file
    const response = await fetch(chrome.runtime.getURL('data/jargon-dictionary.json'));
    const dictionary = await response.json();
    
    // Store for future use
    await setStorageValue(DEFAULT_DICTIONARY_KEY, dictionary);
    
    return dictionary;
  } catch (error) {
    console.error('Error loading default dictionary:', error);
    return { common: {} };
  }
}

/**
 * Load custom dictionaries
 * @returns {Promise<Array>}
 */
export async function loadCustomDictionaries() {
  try {
    const custom = await getStorageValue(CUSTOM_DICTIONARY_KEY);
    return custom || [];
  } catch (error) {
    console.error('Error loading custom dictionaries:', error);
    return [];
  }
}

/**
 * Load industry-specific dictionaries
 * @returns {Promise<Object>}
 */
export async function loadIndustryDictionaries() {
  try {
    const industry = await getStorageValue(INDUSTRY_DICTIONARY_KEY);
    const enabled = industry || {};
    
    // Load industry dictionary data
    try {
      const response = await fetch(chrome.runtime.getURL('data/industry-dictionaries.json'));
      const industryData = await response.json();
      
      // Merge enabled industry dictionaries
      const result = {};
      Object.keys(industryData).forEach(industryName => {
        if (enabled[industryName]?.enabled) {
          result[industryName] = industryData[industryName];
        }
      });
      
      return result;
    } catch (error) {
      console.error('Error loading industry dictionary data:', error);
      return {};
    }
  } catch (error) {
    console.error('Error loading industry dictionaries:', error);
    return {};
  }
}

/**
 * Get all active dictionaries merged together
 * @returns {Promise<Object>}
 */
export async function getAllDictionaries() {
  const [defaultDict, customDicts, industryDicts] = await Promise.all([
    loadDefaultDictionary(),
    loadCustomDictionaries(),
    loadIndustryDictionaries()
  ]);
  
  // Merge all dictionaries
  const merged = { ...defaultDict };
  
  // Add custom dictionaries
  customDicts.forEach(custom => {
    if (custom.enabled) {
      Object.assign(merged, custom.terms || {});
    }
  });
  
  // Add industry dictionaries
  Object.keys(industryDicts).forEach(industry => {
    if (industryDicts[industry].enabled) {
      Object.assign(merged, industryDicts[industry].terms || {});
    }
  });
  
  return merged;
}

/**
 * Search for jargon in text
 * @param {string} text - Text to search
 * @param {Object} dictionary - Dictionary to use
 * @returns {Array<Object>} Array of matches with position and translation
 */
export function findJargonInText(text, dictionary) {
  const matches = [];
  const lowerText = text.toLowerCase();
  
  // Flatten dictionary
  const flatDict = {};
  Object.keys(dictionary).forEach(category => {
    if (typeof dictionary[category] === 'object') {
      Object.assign(flatDict, dictionary[category]);
    } else {
      flatDict[category] = dictionary[category];
    }
  });
  
  // Search for each jargon term
  Object.keys(flatDict).forEach(jargon => {
    const lowerJargon = jargon.toLowerCase();
    let index = lowerText.indexOf(lowerJargon);
    
    while (index !== -1) {
      // Check if it's a whole word (basic check)
      const before = index > 0 ? lowerText[index - 1] : ' ';
      const after = index + lowerJargon.length < lowerText.length 
        ? lowerText[index + lowerJargon.length] 
        : ' ';
      
      // Word boundary check (simplified)
      if (!/[a-z]/.test(before) && !/[a-z]/.test(after)) {
        matches.push({
          jargon: jargon,
          translation: flatDict[jargon],
          position: index,
          length: jargon.length,
          original: text.substring(index, index + jargon.length)
        });
      }
      
      // Find next occurrence
      index = lowerText.indexOf(lowerJargon, index + 1);
    }
  });
  
  // Sort by position (reverse for safe replacement)
  matches.sort((a, b) => b.position - a.position);
  
  return matches;
}

/**
 * Add custom jargon term
 * @param {string} jargon - Jargon term
 * @param {string} translation - Plain English translation
 * @param {string} category - Category name
 * @returns {Promise<void>}
 */
export async function addCustomTerm(jargon, translation, category = 'custom') {
  const customDicts = await loadCustomDictionaries();
  
  // Find or create category
  let categoryDict = customDicts.find(d => d.name === category);
  if (!categoryDict) {
    categoryDict = {
      name: category,
      enabled: true,
      terms: {}
    };
    customDicts.push(categoryDict);
  }
  
  // Add term
  categoryDict.terms[jargon] = translation;
  
  // Save
  await setStorageValue(CUSTOM_DICTIONARY_KEY, customDicts);
}

/**
 * Remove custom jargon term
 * @param {string} jargon - Jargon term to remove
 * @returns {Promise<void>}
 */
export async function removeCustomTerm(jargon) {
  const customDicts = await loadCustomDictionaries();
  
  customDicts.forEach(dict => {
    if (dict.terms && dict.terms[jargon]) {
      delete dict.terms[jargon];
    }
  });
  
  await setStorageValue(CUSTOM_DICTIONARY_KEY, customDicts);
}

/**
 * Enable/disable industry dictionary
 * @param {string} industry - Industry name
 * @param {boolean} enabled - Enable or disable
 * @returns {Promise<void>}
 */
export async function setIndustryDictionaryEnabled(industry, enabled) {
  const industryDicts = await loadIndustryDictionaries();
  
  if (!industryDicts[industry]) {
    industryDicts[industry] = {
      enabled: false,
      terms: {}
    };
  }
  
  industryDicts[industry].enabled = enabled;
  await setStorageValue(INDUSTRY_DICTIONARY_KEY, industryDicts);
}

