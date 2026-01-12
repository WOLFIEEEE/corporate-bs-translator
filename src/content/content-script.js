// Content script for Corporate BS Translator
import { highlightJargonOnPage, getTranslation } from '../utils/text-highlighter.js';
import { getAllDictionaries } from '../utils/dictionary.js';
import { getConfig } from '../utils/storage.js';
import { DEFAULT_CONFIG } from '../utils/config.js';

// Helper to get config (with fallback)
async function getConfigValue() {
  try {
    const config = await getConfig();
    return { ...DEFAULT_CONFIG, ...config };
  } catch (error) {
    return DEFAULT_CONFIG;
  }
}

const browserAPI = typeof chrome !== 'undefined' && chrome.runtime ? chrome : browser;

// State
let isHighlighting = false;
let highlightCount = 0;

/**
 * Initialize jargon highlighting on page
 */
async function initializeHighlighting() {
  if (isHighlighting) {
    return; // Already highlighting
  }
  
  const config = await getConfig();
  const autoHighlight = config.autoHighlight !== false;
  
  if (!autoHighlight) {
    return;
  }
  
  // Wait for page to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      highlightPage();
    });
  } else {
    // Small delay to ensure page is fully rendered
    setTimeout(highlightPage, 500);
  }
}

/**
 * Highlight jargon on the page
 */
async function highlightPage() {
  if (isHighlighting) {
    return;
  }
  
  isHighlighting = true;
  
  try {
    const dictionary = await getAllDictionaries();
    const count = await highlightJargonOnPage(dictionary);
    highlightCount = count;
    
    // Notify background script
    browserAPI.runtime.sendMessage({
      action: 'jargonHighlighted',
      count: count,
      url: window.location.href
    });
  } catch (error) {
    console.error('Error highlighting jargon:', error);
  } finally {
    isHighlighting = false;
  }
}

// Hover tooltip state
let hoverTooltip = null;
let hoverTimeout = null;

/**
 * Handle hover on highlighted jargon
 */
function handleJargonHover(event) {
  const target = event.target;
  if (!target.classList.contains('bs-jargon-highlight')) {
    return;
  }
  
  const translation = getTranslation(target);
  if (!translation) {
    return;
  }
  
  // Check if tooltip is enabled
  getConfigValue().then(config => {
    const showTooltip = config.showTooltipOnHover !== false;
    if (!showTooltip) {
      return;
    }
    
    // Clear any existing timeout
    if (hoverTimeout) {
      clearTimeout(hoverTimeout);
    }
    
    // Show tooltip after short delay
    hoverTimeout = setTimeout(() => {
      showHoverTooltip(target, translation);
    }, 300); // 300ms delay to avoid flickering
  });
}

/**
 * Handle mouse leave on highlighted jargon
 */
function handleJargonLeave(event) {
  const target = event.target;
  if (!target.classList.contains('bs-jargon-highlight')) {
    return;
  }
  
  // Clear timeout
  if (hoverTimeout) {
    clearTimeout(hoverTimeout);
    hoverTimeout = null;
  }
  
  // Hide tooltip
  if (hoverTooltip) {
    hoverTooltip.remove();
    hoverTooltip = null;
  }
}

/**
 * Show hover tooltip
 */
function showHoverTooltip(element, translation) {
  // Remove existing tooltip
  if (hoverTooltip) {
    hoverTooltip.remove();
  }
  
  // Create tooltip
  hoverTooltip = document.createElement('div');
  hoverTooltip.className = 'bs-hover-tooltip';
  hoverTooltip.textContent = translation;
  
  // Position tooltip
  const rect = element.getBoundingClientRect();
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
  
  // Position above by default, below if not enough space
  let top = rect.top + scrollTop - 5;
  let left = rect.left + scrollLeft + (rect.width / 2);
  
  document.body.appendChild(hoverTooltip);
  
  // Adjust position based on tooltip size
  const tooltipRect = hoverTooltip.getBoundingClientRect();
  
  // Center horizontally
  left = left - (tooltipRect.width / 2);
  
  // Check if tooltip goes off-screen
  if (left < scrollLeft + 10) {
    left = scrollLeft + 10;
  } else if (left + tooltipRect.width > scrollLeft + window.innerWidth - 10) {
    left = scrollLeft + window.innerWidth - tooltipRect.width - 10;
  }
  
  // Check if enough space above, otherwise show below
  if (rect.top < tooltipRect.height + 10) {
    top = rect.bottom + scrollTop + 5;
  } else {
    top = top - tooltipRect.height;
  }
  
  hoverTooltip.style.top = `${top}px`;
  hoverTooltip.style.left = `${left}px`;
  
  // Add arrow pointing to element
  const arrow = document.createElement('div');
  arrow.className = 'bs-hover-tooltip-arrow';
  hoverTooltip.appendChild(arrow);
  
  // Position arrow
  if (rect.top >= tooltipRect.height + 10) {
    // Tooltip above
    arrow.style.bottom = '-6px';
    arrow.style.left = `${rect.left + scrollLeft + (rect.width / 2) - left}px`;
  } else {
    // Tooltip below
    arrow.style.top = '-6px';
    arrow.style.left = `${rect.left + scrollLeft + (rect.width / 2) - left}px`;
    arrow.style.transform = 'rotate(180deg)';
  }
}

/**
 * Handle click on highlighted jargon
 */
function handleJargonClick(event) {
  const target = event.target;
  if (!target.classList.contains('bs-jargon-highlight')) {
    return;
  }
  
  event.preventDefault();
  event.stopPropagation();
  
  // Hide hover tooltip if visible
  if (hoverTooltip) {
    hoverTooltip.remove();
    hoverTooltip = null;
  }
  
  const translation = getTranslation(target);
  if (translation) {
    showTranslationOverlay(target, translation);
  }
}

/**
 * Show translation overlay
 */
function showTranslationOverlay(element, translation) {
  // Remove existing overlay
  const existing = document.getElementById('bs-translator-overlay');
  if (existing) {
    existing.remove();
  }
  
  // Create overlay
  const overlay = document.createElement('div');
  overlay.id = 'bs-translator-overlay';
  overlay.className = 'bs-translator-overlay';
  
  const rect = element.getBoundingClientRect();
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
  
  overlay.style.top = `${rect.bottom + scrollTop + 5}px`;
  overlay.style.left = `${rect.left + scrollLeft}px`;
  
  overlay.innerHTML = `
    <div class="bs-translator-overlay-content">
      <div class="bs-translator-overlay-header">
        <span class="bs-translator-jargon">${element.textContent}</span>
        <button class="bs-translator-close" aria-label="Close">×</button>
      </div>
      <div class="bs-translator-overlay-body">
        <div class="bs-translator-label">Plain English:</div>
        <div class="bs-translator-translation">${translation}</div>
      </div>
      <div class="bs-translator-overlay-footer">
        <button class="bs-translator-copy">Copy Translation</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(overlay);
  
  // Close button
  overlay.querySelector('.bs-translator-close').addEventListener('click', () => {
    overlay.remove();
  });
  
  // Copy button
  overlay.querySelector('.bs-translator-copy').addEventListener('click', () => {
    navigator.clipboard.writeText(translation).then(() => {
      const btn = overlay.querySelector('.bs-translator-copy');
      btn.textContent = 'Copied!';
      setTimeout(() => {
        btn.textContent = 'Copy Translation';
      }, 2000);
    });
  });
  
  // Close on outside click
  setTimeout(() => {
    document.addEventListener('click', function closeOnOutsideClick(e) {
      if (!overlay.contains(e.target) && e.target !== element) {
        overlay.remove();
        document.removeEventListener('click', closeOnOutsideClick);
      }
    });
  }, 100);
  
  // Close on Escape
  const escapeHandler = (e) => {
    if (e.key === 'Escape') {
      overlay.remove();
      document.removeEventListener('keydown', escapeHandler);
    }
  };
  document.addEventListener('keydown', escapeHandler);
}

/**
 * Remove all highlights from page
 */
function removeAllHighlights() {
  const highlights = document.querySelectorAll('.bs-jargon-highlight');
  highlights.forEach(highlight => {
    const parent = highlight.parentNode;
    if (parent) {
      parent.replaceChild(
        document.createTextNode(highlight.textContent),
        highlight
      );
      parent.normalize();
    }
  });
  highlightCount = 0;
}

/**
 * Get selected text from page
 */
function getSelectedText() {
  const selection = window.getSelection();
  if (selection.rangeCount === 0) {
    return null;
  }
  
  const range = selection.getRangeAt(0);
  return {
    text: selection.toString(),
    range: {
      startContainer: range.startContainer,
      startOffset: range.startOffset,
      endContainer: range.endContainer,
      endOffset: range.endOffset
    }
  };
}

/**
 * Replace selected text on page
 */
function replaceSelectedText(original, translated) {
  const selection = window.getSelection();
  if (selection.rangeCount === 0) {
    return false;
  }
  
  try {
    const range = selection.getRangeAt(0);
    range.deleteContents();
    range.insertNode(document.createTextNode(translated));
    selection.removeAllRanges();
    return true;
  } catch (error) {
    console.error('Error replacing text:', error);
    return false;
  }
}

/**
 * Handle messages from background script
 */
browserAPI.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'highlightPage':
      highlightPage().then(() => {
        sendResponse({ success: true, count: highlightCount });
      });
      return true; // Keep channel open for async response
      
    case 'removeHighlights':
      removeAllHighlights();
      sendResponse({ success: true });
      break;
      
    case 'getHighlightCount':
      sendResponse({ count: highlightCount });
      break;
      
    case 'getSelectedText':
      const selection = getSelectedText();
      sendResponse({ 
        text: selection ? selection.text : null,
        success: selection !== null
      });
      break;
      
    case 'replaceSelectedText':
      const success = replaceSelectedText(message.original, message.translated);
      sendResponse({ success });
      break;
      
    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// Initialize on load
initializeHighlighting();

// Re-highlight on dynamic content (for SPAs)
const observer = new MutationObserver((mutations) => {
  let shouldRehighlight = false;
  
  mutations.forEach((mutation) => {
    if (mutation.addedNodes.length > 0) {
      // Check if significant content was added
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const text = node.textContent || '';
          if (text.length > 100) {
            shouldRehighlight = true;
          }
        }
      });
    }
  });
  
  if (shouldRehighlight && !isHighlighting) {
    // Debounce re-highlighting
    setTimeout(highlightPage, 1000);
  }
});

// Observe document changes
observer.observe(document.body, {
  childList: true,
  subtree: true
});

// Add hover and click listeners for highlighted jargon
document.addEventListener('mouseover', handleJargonHover, true);
document.addEventListener('mouseout', handleJargonLeave, true);
document.addEventListener('click', handleJargonClick, true);
