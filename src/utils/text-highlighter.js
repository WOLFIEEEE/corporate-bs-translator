// Text highlighting utilities for jargon detection
import { getAllDictionaries, findJargonInText } from './dictionary.js';

const HIGHLIGHT_CLASS = 'bs-jargon-highlight';
const HIGHLIGHT_STYLE_ID = 'bs-translator-styles';

/**
 * Inject highlight styles into page
 */
function injectHighlightStyles() {
  if (document.getElementById(HIGHLIGHT_STYLE_ID)) {
    return; // Already injected
  }
  
  const style = document.createElement('style');
  style.id = HIGHLIGHT_STYLE_ID;
  style.textContent = `
    .${HIGHLIGHT_CLASS} {
      background-color: #fff3cd;
      border-bottom: 2px dashed #ffc107;
      cursor: help;
      position: relative;
      transition: background-color 0.2s;
    }
    
    .${HIGHLIGHT_CLASS}:hover {
      background-color: #ffe69c;
    }
    
    .${HIGHLIGHT_CLASS}.bs-jargon-active {
      background-color: #ffc107;
      border-bottom: 2px solid #ff9800;
    }
  `;
  
  document.head.appendChild(style);
}

/**
 * Highlight jargon in a text node
 * @param {Node} textNode - Text node to process
 * @param {Array<Object>} matches - Jargon matches
 * @returns {DocumentFragment} Fragment with highlighted text
 */
function highlightTextNode(textNode, matches) {
  const fragment = document.createDocumentFragment();
  let lastIndex = 0;
  const text = textNode.textContent;
  
  matches.forEach(match => {
    // Add text before match
    if (match.position > lastIndex) {
      fragment.appendChild(
        document.createTextNode(text.substring(lastIndex, match.position))
      );
    }
    
    // Create highlight span
    const span = document.createElement('span');
    span.className = HIGHLIGHT_CLASS;
    span.textContent = match.original;
    span.dataset.jargon = match.jargon;
    span.dataset.translation = match.translation;
    span.title = match.translation; // Tooltip
    
    fragment.appendChild(span);
    lastIndex = match.position + match.length;
  });
  
  // Add remaining text
  if (lastIndex < text.length) {
    fragment.appendChild(
      document.createTextNode(text.substring(lastIndex))
    );
  }
  
  return fragment;
}

/**
 * Check if node should be processed
 * @param {Node} node - Node to check
 * @returns {boolean}
 */
function shouldProcessNode(node) {
  // Skip script, style, and already processed nodes
  if (node.nodeType !== Node.TEXT_NODE) {
    return false;
  }
  
  const parent = node.parentElement;
  if (!parent) {
    return false;
  }
  
  // Skip certain tags
  const skipTags = ['SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME', 'SVG', 'CANVAS'];
  if (skipTags.includes(parent.tagName)) {
    return false;
  }
  
  // Skip if already contains highlights
  if (parent.querySelector(`.${HIGHLIGHT_CLASS}`)) {
    return false;
  }
  
  // Skip very short text
  if (node.textContent.trim().length < 10) {
    return false;
  }
  
  return true;
}

/**
 * Highlight jargon in an element
 * @param {HTMLElement} element - Element to process
 * @param {Object} dictionary - Dictionary to use
 * @returns {Promise<number>} Number of highlights added
 */
export async function highlightJargonInElement(element, dictionary) {
  if (!element || !dictionary) {
    return 0;
  }
  
  injectHighlightStyles();
  
  const text = element.textContent || '';
  if (text.length < 10) {
    return 0;
  }
  
  const matches = findJargonInText(text, dictionary);
  if (matches.length === 0) {
    return 0;
  }
  
  // Process text nodes
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) => {
        return shouldProcessNode(node) 
          ? NodeFilter.FILTER_ACCEPT 
          : NodeFilter.FILTER_REJECT;
      }
    }
  );
  
  const nodesToReplace = [];
  let node;
  
  while ((node = walker.nextNode())) {
    const nodeMatches = findJargonInText(node.textContent, dictionary);
    if (nodeMatches.length > 0) {
      nodesToReplace.push({ node, matches: nodeMatches });
    }
  }
  
  // Replace nodes (in reverse order to maintain indices)
  nodesToReplace.reverse().forEach(({ node, matches }) => {
    const fragment = highlightTextNode(node, matches);
    node.parentNode.replaceChild(fragment, node);
  });
  
  return matches.length;
}

/**
 * Remove all highlights from an element
 * @param {HTMLElement} element - Element to clean
 */
export function removeHighlights(element) {
  if (!element) {
    return;
  }
  
  const highlights = element.querySelectorAll(`.${HIGHLIGHT_CLASS}`);
  highlights.forEach(highlight => {
    const parent = highlight.parentNode;
    if (parent) {
      parent.replaceChild(
        document.createTextNode(highlight.textContent),
        highlight
      );
      parent.normalize(); // Merge adjacent text nodes
    }
  });
}

/**
 * Highlight jargon on entire page
 * @param {Object} dictionary - Dictionary to use
 * @returns {Promise<number>} Number of highlights added
 */
export async function highlightJargonOnPage(dictionary) {
  if (!dictionary) {
    dictionary = await getAllDictionaries();
  }
  
  // Get main content areas
  const contentSelectors = [
    'article',
    'main',
    '[role="main"]',
    '.content',
    '.post',
    '.article',
    'p',
    'div'
  ];
  
  let totalHighlights = 0;
  
  for (const selector of contentSelectors) {
    const elements = document.querySelectorAll(selector);
    for (const element of elements) {
      // Skip if already processed or too nested
      if (element.querySelector(`.${HIGHLIGHT_CLASS}`)) {
        continue;
      }
      
      // Skip if too many child elements (likely a container)
      if (element.children.length > 10) {
        continue;
      }
      
      const count = await highlightJargonInElement(element, dictionary);
      totalHighlights += count;
    }
  }
  
  return totalHighlights;
}

/**
 * Get translation for highlighted jargon
 * @param {HTMLElement} highlightElement - Highlighted element
 * @returns {string|null} Translation or null
 */
export function getTranslation(highlightElement) {
  if (!highlightElement || !highlightElement.classList.contains(HIGHLIGHT_CLASS)) {
    return null;
  }
  
  return highlightElement.dataset.translation || null;
}

