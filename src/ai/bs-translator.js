// AI-powered BS translator for complex sentences
import { loadModel, isModelLoaded } from './model-loader.js';
import { getAllDictionaries, findJargonInText } from '../utils/dictionary.js';

let modelCache = null;

/**
 * Translate text using AI for complex sentences
 * @param {string} text - Text to translate
 * @param {Object} dictionary - Dictionary for fallback
 * @returns {Promise<string>}
 */
export async function translateWithAI(text, dictionary = null) {
  // First, try dictionary-based translation
  if (!dictionary) {
    dictionary = await getAllDictionaries();
  }
  
  const matches = findJargonInText(text, dictionary);
  
  // If no jargon found, return original
  if (matches.length === 0) {
    return text;
  }
  
  // If simple replacement works, use it
  if (matches.length === 1 && text.trim().length < 50) {
    return text.replace(matches[0].jargon, matches[0].translation);
  }
  
  // For complex sentences, try AI
  try {
    if (!isModelLoaded()) {
      // Fallback to dictionary if model not loaded
      return translateWithDictionary(text, matches);
    }
    
    const model = await loadModel();
    modelCache = model;
    
    // Build prompt
    const jargonList = matches.map(m => `"${m.jargon}" means "${m.translation}"`).join(', ');
    const prompt = `Translate this corporate jargon into plain English. Context: ${jargonList}. Text: "${text}". Translation:`;
    
    // Generate translation
    const result = await model(prompt, {
      max_new_tokens: Math.min(text.length * 2, 200),
      temperature: 0.5,
      top_p: 0.9,
      do_sample: true
    });
    
    let translation = result[0].generated_text;
    
    // Extract just the translation part
    if (translation.includes(prompt)) {
      translation = translation.substring(translation.indexOf(prompt) + prompt.length).trim();
    }
    
    // Clean up
    translation = translation.split('\n')[0].trim();
    
    // Remove quotes if present
    translation = translation.replace(/^["']|["']$/g, '');
    
    if (translation.length === 0) {
      return translateWithDictionary(text, matches);
    }
    
    return translation;
  } catch (error) {
    console.error('AI translation error:', error);
    // Fallback to dictionary
    return translateWithDictionary(text, matches);
  }
}

/**
 * Translate using dictionary only (fallback)
 * @param {string} text - Text to translate
 * @param {Array<Object>} matches - Jargon matches
 * @returns {string}
 */
function translateWithDictionary(text, matches) {
  let translated = text;
  
  // Replace in reverse order to maintain positions
  matches.reverse().forEach(match => {
    const before = translated.substring(0, match.position);
    const after = translated.substring(match.position + match.length);
    translated = `${before}${match.translation}${after}`;
  });
  
  return translated;
}

/**
 * Check if AI is available
 * @returns {Promise<boolean>}
 */
export async function isAIAvailable() {
  try {
    return isModelLoaded() || await loadModel() !== null;
  } catch (error) {
    return false;
  }
}

