// Options page logic for Corporate BS Translator
import { getConfig, setStorageValue } from '../utils/storage.js';
import { STORAGE_KEYS, DEFAULT_CONFIG } from '../utils/config.js';
import { 
  addCustomTerm, 
  removeCustomTerm, 
  loadCustomDictionaries,
  setIndustryDictionaryEnabled 
} from '../utils/dictionary.js';

const browserAPI = typeof chrome !== 'undefined' && chrome.runtime ? chrome : browser;

// Tab switching
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    switchTab(tab);
  });
});

function switchTab(tabName) {
  // Update nav buttons
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  
  // Update tabs
  document.querySelectorAll('.options-tab').forEach(tab => {
    tab.classList.toggle('active', tab.id === `${tabName}-tab`);
  });
  
  // Load tab-specific data
  if (tabName === 'dictionaries') {
    loadCustomTerms();
    loadIndustryDictionaries();
  } else if (tabName === 'history') {
    loadHistory();
  }
}

// Load and display settings
async function loadSettings() {
  try {
    const config = await getConfig();
    const settings = { ...DEFAULT_CONFIG, ...config };
    
    document.getElementById('auto-highlight').checked = settings.autoHighlight !== false;
    document.getElementById('show-tooltip').checked = settings.showTooltipOnHover !== false;
    document.getElementById('click-to-translate').checked = settings.clickToTranslate !== false;
    document.getElementById('ai-enabled').checked = settings.aiEnabled !== false;
    
    if (settings.highlightColor) {
      document.getElementById('highlight-color').value = settings.highlightColor;
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

// Save settings
async function saveSettings() {
  try {
    const config = {
      autoHighlight: document.getElementById('auto-highlight').checked,
      showTooltipOnHover: document.getElementById('show-tooltip').checked,
      clickToTranslate: document.getElementById('click-to-translate').checked,
      aiEnabled: document.getElementById('ai-enabled').checked,
      highlightColor: document.getElementById('highlight-color').value
    };
    
    await setStorageValue(STORAGE_KEYS.CONFIG, config);
    
    // Notify background
    browserAPI.runtime.sendMessage({ action: 'saveConfig', config });
    
    showMessage('Settings saved!', 'success');
  } catch (error) {
    console.error('Error saving settings:', error);
    showMessage('Failed to save settings', 'error');
  }
}

// Settings event listeners
document.getElementById('auto-highlight').addEventListener('change', saveSettings);
document.getElementById('show-tooltip').addEventListener('change', saveSettings);
document.getElementById('click-to-translate').addEventListener('change', saveSettings);
document.getElementById('ai-enabled').addEventListener('change', saveSettings);
document.getElementById('highlight-color').addEventListener('change', saveSettings);

// Custom dictionary management
async function loadCustomTerms() {
  try {
    const customDicts = await loadCustomDictionaries();
    const list = document.getElementById('custom-terms-list');
    
    if (customDicts.length === 0) {
      list.innerHTML = '<p style="color: var(--text-muted); padding: 16px; text-align: center;">No custom terms yet. Add your first term above!</p>';
      return;
    }
    
    list.innerHTML = customDicts.map(dict => {
      if (!dict.terms || Object.keys(dict.terms).length === 0) {
        return '';
      }
      
      return Object.entries(dict.terms).map(([jargon, translation]) => `
        <div class="term-item">
          <span class="term-jargon">${escapeHtml(jargon)}</span>
          <span class="term-arrow">→</span>
          <span class="term-translation">${escapeHtml(translation)}</span>
          <button class="btn btn-small btn-danger" data-jargon="${escapeHtml(jargon)}" onclick="removeTerm('${escapeHtml(jargon)}')">Remove</button>
        </div>
      `).join('');
    }).join('');
  } catch (error) {
    console.error('Error loading custom terms:', error);
  }
}

// Add term
document.getElementById('add-term-btn').addEventListener('click', async () => {
  const jargon = document.getElementById('new-jargon').value.trim();
  const translation = document.getElementById('new-translation').value.trim();
  
  if (!jargon || !translation) {
    showMessage('Please enter both jargon and translation', 'error');
    return;
  }
  
  try {
    await addCustomTerm(jargon, translation);
    document.getElementById('new-jargon').value = '';
    document.getElementById('new-translation').value = '';
    await loadCustomTerms();
    showMessage('Term added!', 'success');
  } catch (error) {
    console.error('Error adding term:', error);
    showMessage('Failed to add term', 'error');
  }
});

// Remove term
window.removeTerm = async function(jargon) {
  try {
    await removeCustomTerm(jargon);
    await loadCustomTerms();
    showMessage('Term removed!', 'success');
  } catch (error) {
    console.error('Error removing term:', error);
    showMessage('Failed to remove term', 'error');
  }
};

// Industry dictionaries
async function loadIndustryDictionaries() {
  try {
    const result = await browserAPI.storage.local.get(STORAGE_KEYS.INDUSTRY_DICTIONARIES);
    const industryDicts = result[STORAGE_KEYS.INDUSTRY_DICTIONARIES] || {};
    
    document.querySelectorAll('.industry-item input').forEach(checkbox => {
      const industry = checkbox.dataset.industry;
      checkbox.checked = industryDicts[industry]?.enabled || false;
    });
  } catch (error) {
    console.error('Error loading industry dictionaries:', error);
  }
}

document.querySelectorAll('.industry-item input').forEach(checkbox => {
  checkbox.addEventListener('change', async () => {
    const industry = checkbox.dataset.industry;
    const enabled = checkbox.checked;
    
    try {
      await setIndustryDictionaryEnabled(industry, enabled);
      showMessage(`${industry} dictionary ${enabled ? 'enabled' : 'disabled'}`, 'success');
    } catch (error) {
      console.error('Error toggling industry dictionary:', error);
      showMessage('Failed to update dictionary', 'error');
    }
  });
});

// History management
async function loadHistory() {
  try {
    const result = await browserAPI.storage.local.get(STORAGE_KEYS.TRANSLATION_HISTORY);
    const history = result[STORAGE_KEYS.TRANSLATION_HISTORY] || [];
    
    const list = document.getElementById('history-list');
    
    if (history.length === 0) {
      list.innerHTML = '<p style="color: var(--text-muted); padding: 16px; text-align: center;">No translation history yet.</p>';
      return;
    }
    
    list.innerHTML = history.slice(0, 50).map(entry => {
      const date = new Date(entry.timestamp);
      return `
        <div class="history-item-full">
          <div class="history-header">
            <span>${date.toLocaleString()}</span>
            <span>${entry.matches || 0} jargon${entry.matches !== 1 ? 's' : ''}</span>
          </div>
          <div class="history-original">${escapeHtml(entry.original)}</div>
          <div class="history-translated">${escapeHtml(entry.translated)}</div>
        </div>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading history:', error);
  }
}

// Clear history
document.getElementById('clear-history-btn').addEventListener('click', async () => {
  if (!confirm('Are you sure you want to clear all translation history?')) {
    return;
  }
  
  try {
    await browserAPI.storage.local.set({ [STORAGE_KEYS.TRANSLATION_HISTORY]: [] });
    await loadHistory();
    showMessage('History cleared!', 'success');
  } catch (error) {
    console.error('Error clearing history:', error);
    showMessage('Failed to clear history', 'error');
  }
});

// Export history
document.getElementById('export-history-btn').addEventListener('click', async () => {
  try {
    const result = await browserAPI.storage.local.get(STORAGE_KEYS.TRANSLATION_HISTORY);
    const history = result[STORAGE_KEYS.TRANSLATION_HISTORY] || [];
    
    const dataStr = JSON.stringify(history, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `bs-translator-history-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
    showMessage('History exported!', 'success');
  } catch (error) {
    console.error('Error exporting history:', error);
    showMessage('Failed to export history', 'error');
  }
});

// Utility functions
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showMessage(message, type = 'info') {
  // Simple message display (could be enhanced with a toast system)
  const msgDiv = document.createElement('div');
  msgDiv.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 20px;
    background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
    color: white;
    border-radius: 8px;
    z-index: 10000;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  `;
  msgDiv.textContent = message;
  document.body.appendChild(msgDiv);
  
  setTimeout(() => {
    msgDiv.remove();
  }, 3000);
}

// Initialize
loadSettings();
switchTab('general');
