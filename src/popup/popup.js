// Popup UI logic for Corporate BS Translator
import { showSuccess, showError, showInfo } from '../utils/ui-helpers.js';
import { getAllDictionaries, findJargonInText } from '../utils/dictionary.js';

const browserAPI = typeof chrome !== 'undefined' && chrome.runtime ? chrome : browser;

// State
let translationHistory = [];

// Load config and stats
async function loadConfig() {
  try {
    const response = await browserAPI.runtime.sendMessage({ action: 'getConfig' });
    return response.config || {};
  } catch (error) {
    console.error('Error loading config:', error);
    return {};
  }
}

// Load today's stats
async function loadStats() {
  try {
    const today = new Date().toISOString().split('T')[0];
    const result = await browserAPI.storage.local.get(`usageStats_${today}`);
    const count = result[`usageStats_${today}`] || 0;
    document.getElementById('today-count').textContent = count;
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

// Get highlight count from current page
async function getPageHighlightCount() {
  try {
    const tabs = await browserAPI.tabs.query({ active: true, currentWindow: true });
    if (tabs.length === 0) return 0;
    
    const response = await browserAPI.tabs.sendMessage(tabs[0].id, {
      action: 'getHighlightCount'
    });
    return response?.count || 0;
  } catch (error) {
    return 0;
  }
}

// Translate text (returns translated text)
async function translateText(text, showUI = true) {
  if (!text || text.trim().length === 0) {
    if (showUI) {
      showError('Please enter some text to translate');
    }
    return null;
  }
  
  try {
    const config = await loadConfig();
    const useAI = config.aiEnabled !== false;
    
    const dictionary = await getAllDictionaries();
    const matches = findJargonInText(text, dictionary);
    
    if (matches.length === 0) {
      if (showUI) {
        showInfo('No jargon found in the text');
      }
      return null;
    }
    
    let translated;
    
    // Use AI for complex sentences if enabled
    if (useAI && (matches.length > 1 || text.length > 50)) {
      try {
        const { translateWithAI } = await import('../ai/bs-translator.js');
        translated = await translateWithAI(text, dictionary);
      } catch (error) {
        console.warn('AI translation failed, using dictionary:', error);
        // Fallback to dictionary
        translated = translateWithDictionary(text, matches);
      }
    } else {
      // Use dictionary-based translation
      translated = translateWithDictionary(text, matches);
    }
    
    if (showUI) {
      // Show result
      const resultDiv = document.getElementById('translate-result');
      const outputDiv = document.getElementById('translate-output');
      outputDiv.textContent = translated;
      resultDiv.style.display = 'block';
      
      // Save to history
      saveToHistory(text, translated, matches);
      
      // Update stats
      const today = new Date().toISOString().split('T')[0];
      const stats = await browserAPI.storage.local.get(`usageStats_${today}`);
      const count = (stats[`usageStats_${today}`] || 0) + 1;
      await browserAPI.storage.local.set({ [`usageStats_${today}`]: count });
      document.getElementById('today-count').textContent = count;
      
      showSuccess('Translation complete!');
    }
    
    return translated;
  } catch (error) {
    console.error('Error translating:', error);
    if (showUI) {
      showError('Failed to translate text');
    }
    return null;
  }
}

// Dictionary-based translation helper
function translateWithDictionary(text, matches) {
  let translated = text;
  matches.reverse().forEach(match => {
    const before = translated.substring(0, match.position);
    const after = translated.substring(match.position + match.length);
    translated = `${before}${match.translation}${after}`;
  });
  return translated;
}

// Save translation to history
async function saveToHistory(original, translated, matches) {
  const entry = {
    original,
    translated,
    matches: matches.length,
    timestamp: Date.now()
  };
  
  translationHistory.unshift(entry);
  if (translationHistory.length > 10) {
    translationHistory = translationHistory.slice(0, 10);
  }
  
  // Save to storage
  try {
    await browserAPI.storage.local.set({ translationHistory });
    displayHistory();
  } catch (error) {
    console.error('Error saving history:', error);
  }
}

// Display history
function displayHistory() {
  const historySection = document.getElementById('history-section');
  const historyList = document.getElementById('history-list');
  
  if (translationHistory.length === 0) {
    historySection.style.display = 'none';
    return;
  }
  
  historySection.style.display = 'block';
  historyList.innerHTML = translationHistory.map((entry, index) => {
    const date = new Date(entry.timestamp);
    return `
      <div class="history-item">
        <div class="history-header">
          <span class="history-date">${date.toLocaleTimeString()}</span>
          <span class="history-matches">${entry.matches} jargon${entry.matches !== 1 ? 's' : ''}</span>
        </div>
        <div class="history-original">${escapeHtml(entry.original.substring(0, 100))}${entry.original.length > 100 ? '...' : ''}</div>
        <div class="history-translated">${escapeHtml(entry.translated.substring(0, 100))}${entry.translated.length > 100 ? '...' : ''}</div>
        <button class="btn btn-small btn-link" onclick="viewHistoryItem(${index})">View Full</button>
      </div>
    `;
  }).join('');
}

// View full history item
window.viewHistoryItem = function(index) {
  const entry = translationHistory[index];
  if (!entry) return;
  
  document.getElementById('translate-input').value = entry.original;
  document.getElementById('translate-output').textContent = entry.translated;
  document.getElementById('translate-result').style.display = 'block';
};

// Copy result
function copyResult() {
  const output = document.getElementById('translate-output').textContent;
  navigator.clipboard.writeText(output).then(() => {
    showSuccess('Copied to clipboard!');
    const btn = document.getElementById('copy-result-btn');
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = 'Copy';
    }, 2000);
  }).catch(err => {
    showError('Failed to copy');
  });
}

// Highlight page
async function highlightPage() {
  try {
    const tabs = await browserAPI.tabs.query({ active: true, currentWindow: true });
    if (tabs.length === 0) {
      showError('No active tab found');
      return;
    }
    
    await browserAPI.tabs.sendMessage(tabs[0].id, {
      action: 'highlightPage'
    });
    
    showSuccess('Page highlighted!');
    
    // Update highlight count
    setTimeout(async () => {
      const count = await getPageHighlightCount();
      document.getElementById('page-highlights').textContent = count;
    }, 1000);
  } catch (error) {
    console.error('Error highlighting page:', error);
    showError('Failed to highlight page. Make sure you\'re on a valid webpage.');
  }
}

// Remove highlights
async function removeHighlights() {
  try {
    const tabs = await browserAPI.tabs.query({ active: true, currentWindow: true });
    if (tabs.length === 0) {
      showError('No active tab found');
      return;
    }
    
    await browserAPI.tabs.sendMessage(tabs[0].id, {
      action: 'removeHighlights'
    });
    
    showSuccess('Highlights removed!');
    document.getElementById('page-highlights').textContent = '0';
  } catch (error) {
    console.error('Error removing highlights:', error);
    showError('Failed to remove highlights');
  }
}

// Bulk translate selected text
let bulkTranslatedText = '';
let bulkOriginalText = '';

async function bulkTranslateSelected() {
  try {
    const tabs = await browserAPI.tabs.query({ active: true, currentWindow: true });
    if (tabs.length === 0) {
      showError('No active tab found');
      return;
    }
    
    // Get selected text from page
    const response = await browserAPI.tabs.sendMessage(tabs[0].id, {
      action: 'getSelectedText'
    });
    
    if (!response || !response.text || response.text.trim().length === 0) {
      showError('Please select some text on the page first');
      return;
    }
    
    bulkOriginalText = response.text;
    
    // Translate the selected text (without showing UI)
    const translated = await translateText(bulkOriginalText, false);
    if (translated) {
      bulkTranslatedText = translated;
      
      // Show result
      const resultDiv = document.getElementById('bulk-result');
      const outputDiv = document.getElementById('bulk-output');
      outputDiv.textContent = bulkTranslatedText;
      resultDiv.style.display = 'block';
      
      // Show replace button
      document.getElementById('bulk-replace-btn').style.display = 'inline-block';
      
      showSuccess('Text translated!');
    } else {
      showError('No jargon found in selected text');
    }
  } catch (error) {
    console.error('Error translating selected text:', error);
    showError('Failed to translate selected text. Make sure text is selected on the page.');
  }
}

// Replace selected text on page
async function replaceSelectedOnPage() {
  if (!bulkTranslatedText) {
    showError('No translated text to replace');
    return;
  }
  
  try {
    const tabs = await browserAPI.tabs.query({ active: true, currentWindow: true });
    if (tabs.length === 0) {
      showError('No active tab found');
      return;
    }
    
    // Replace text on page
    const response = await browserAPI.tabs.sendMessage(tabs[0].id, {
      action: 'replaceSelectedText',
      original: bulkOriginalText,
      translated: bulkTranslatedText
    });
    
    if (response && response.success) {
      showSuccess('Text replaced on page!');
      
      // Hide result
      document.getElementById('bulk-result').style.display = 'none';
      document.getElementById('bulk-replace-btn').style.display = 'none';
      bulkTranslatedText = '';
      bulkOriginalText = '';
    } else {
      showError('Failed to replace text on page');
    }
  } catch (error) {
    console.error('Error replacing text:', error);
    showError('Failed to replace text on page');
  }
}

// Copy bulk translation
function copyBulkTranslation() {
  if (!bulkTranslatedText) {
    showError('No translation to copy');
    return;
  }
  
  navigator.clipboard.writeText(bulkTranslatedText).then(() => {
    showSuccess('Copied to clipboard!');
    const btn = document.getElementById('bulk-copy-btn');
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = 'Copy';
    }, 2000);
  }).catch(err => {
    showError('Failed to copy');
  });
}

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Event listeners
document.getElementById('translate-btn').addEventListener('click', () => {
  const input = document.getElementById('translate-input').value;
  translateText(input, true);
});

document.getElementById('copy-result-btn').addEventListener('click', copyResult);

document.getElementById('highlight-page-btn').addEventListener('click', highlightPage);

document.getElementById('remove-highlights-btn').addEventListener('click', removeHighlights);

document.getElementById('bulk-translate-btn').addEventListener('click', bulkTranslateSelected);
document.getElementById('bulk-replace-btn').addEventListener('click', replaceSelectedOnPage);
document.getElementById('bulk-replace-confirm-btn').addEventListener('click', replaceSelectedOnPage);
document.getElementById('bulk-copy-btn').addEventListener('click', copyBulkTranslation);

document.getElementById('settings-btn').addEventListener('click', () => {
  browserAPI.runtime.openOptionsPage();
});

document.getElementById('view-settings-btn').addEventListener('click', () => {
  browserAPI.runtime.openOptionsPage();
});

// Enter key to translate
document.getElementById('translate-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.ctrlKey) {
    translateText(e.target.value);
  }
});

// Initialize
async function init() {
  await loadStats();
  
  // Load history
  try {
    const result = await browserAPI.storage.local.get('translationHistory');
    translationHistory = result.translationHistory || [];
    displayHistory();
  } catch (error) {
    console.error('Error loading history:', error);
  }
  
  // Get page highlight count
  const count = await getPageHighlightCount();
  document.getElementById('page-highlights').textContent = count;
}

init();
