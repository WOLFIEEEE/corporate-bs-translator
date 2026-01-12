// Background service worker for Corporate BS Translator
import { getConfig, setStorageValue } from '../utils/storage.js';
import { STORAGE_KEYS } from '../utils/config.js';

const browserAPI = typeof chrome !== 'undefined' && chrome.runtime ? chrome : browser;

// Initialize on install
browserAPI.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    // Initialize default config
    const config = await getConfig();
    if (!config.autoHighlight) {
      await setStorageValue(STORAGE_KEYS.CONFIG, {
        autoHighlight: true,
        showTooltipOnHover: true,
        clickToTranslate: true,
        aiEnabled: true,
        useLocalAI: true
      });
    }
    
    console.log('Corporate BS Translator extension installed');
  } else if (details.reason === 'update') {
    console.log('Corporate BS Translator extension updated');
  }
});

// Handle messages from content scripts and popup
browserAPI.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const safeSendResponse = (data) => {
    try {
      sendResponse(data);
    } catch (e) {
      console.error('Error sending response:', e);
    }
  };
  
  (async () => {
    try {
      switch (message.action) {
        case 'getConfig':
          const config = await getConfig();
          safeSendResponse({ config });
          break;
        
        case 'jargonHighlighted':
          // Track usage (optional, for analytics)
          const today = new Date().toISOString().split('T')[0];
          const stats = await browserAPI.storage.local.get(`usageStats_${today}`) || {};
          const count = (stats[`usageStats_${today}`] || 0) + (message.count || 0);
          await browserAPI.storage.local.set({ [`usageStats_${today}`]: count });
          safeSendResponse({ success: true });
          break;
        
        case 'saveConfig':
          await setStorageValue(STORAGE_KEYS.CONFIG, message.config);
          safeSendResponse({ success: true });
          break;
        
        default:
          safeSendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      safeSendResponse({ error: error.message || 'Unknown error' });
    }
  })();
  
  return true; // Keep message channel open for async response
});
