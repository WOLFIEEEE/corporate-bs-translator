# Corporate BS Translator Extension - Implementation Plan

## Overview
**Corporate BS Translator** highlights jargon-heavy text on web pages and rewrites it in plain English. "Let's leverage synergies to move the needle" becomes "Let's work together to actually do something." Free tier provides basic translation, paid tier offers advanced features and customization.

## Features (All Free - Local AI)

### Core Features
- **Advanced Jargon Detection**: Detects subtle corporate speak (all local AI)
- **Unlimited translations** (all processing local, no limits)
- **Custom Dictionaries**: Add your own jargon terms
- **Industry-Specific Dictionaries**: Tech, Finance, Healthcare, Legal, etc.
- **Bulk Translation**: Translate entire pages/documents
- **Translation History**: Save and review translations
- **Export Options**: Export translated text
- **Smart Suggestions**: Learn from your corrections
- **Local AI Processing**: All AI runs locally in browser using Transformers.js
- **Privacy-First**: No data sent to external servers, everything stays on your device

## Technical Architecture

### Project Structure
```
Corporate BS Translator/
├── manifest.json
├── package.json
├── webpack.config.js
├── vitest.config.js
├── src/
│   ├── background/
│   │   └── service-worker.js      # Background processing, rate limiting
│   ├── content/
│   │   ├── content-script.js     # Page scanning, highlight injection
│   │   ├── translator-overlay.js # Translation UI overlay
│   │   ├── translator-overlay.css
│   │   └── text-processor.js     # Text extraction and processing
│   ├── popup/
│   │   ├── popup.html            # Main extension popup
│   │   ├── popup.js              # UI logic, history
│   │   └── popup.css
│   ├── options/
│   │   ├── options.html          # Settings, subscription, dictionaries
│   │   ├── options.js
│   │   └── options.css
│   ├── ai/
│   │   ├── bs-translator.js     # Core translation logic
│   │   ├── model-loader.js      # Load Transformers.js model (optional)
│   │   ├── jargon-detector.js   # Detect corporate jargon
│   │   └── plain-english.js     # Generate plain English
│   ├── utils/
│   │   ├── storage.js           # Storage abstraction
│   │   ├── config.js            # Configuration defaults
│   │   ├── usage-tracker.js    # Optional usage tracking (local analytics)
│   │   ├── dictionary.js        # Jargon dictionary management
│   │   ├── text-highlighter.js  # Highlight jargon on page
│   │   ├── history.js          # Translation history (paid)
│   │   └── ui-helpers.js       # UI utilities
│   └── assets/
│       └── icons/
└── data/
    ├── jargon-dictionary.json   # Standard jargon dictionary
    ├── industry-dictionaries/  # Industry-specific dictionaries
    │   ├── tech.json
    │   ├── finance.json
    │   ├── healthcare.json
    │   └── legal.json
    └── patterns.json           # Jargon patterns for detection
```

## Core Features

### 1. Jargon Detection

#### Detection Methods
1. **Dictionary Matching**: Match against known jargon phrases
2. **Pattern Recognition**: Detect jargon patterns (e.g., "leverage X to Y")
3. **Context Analysis**: Understand context to identify jargon
4. **AI Detection** (Paid): Use AI to detect subtle corporate speak

#### Common Jargon Examples
- "Leverage synergies" → "Work together"
- "Move the needle" → "Make a difference"
- "Circle back" → "Follow up later"
- "Touch base" → "Talk"
- "Deep dive" → "Detailed analysis"
- "Low-hanging fruit" → "Easy wins"
- "Think outside the box" → "Be creative"
- "Bandwidth" → "Time/capacity"
- "Ping" → "Contact"
- "ASAP" → "As soon as possible"
- "EOD" → "End of day"
- "Bleeding edge" → "Very new/experimental"
- "Best practice" → "Recommended approach"
- "Scalable solution" → "Solution that can grow"
- "Action items" → "Tasks to do"

### 2. Text Highlighting

#### Highlight System
- **Auto-highlight**: Automatically highlight jargon on page load (optional)
- **Manual Highlight**: User selects text to translate
- **Hover Preview**: Show translation on hover
- **Click to Translate**: Click highlighted text to see full translation

#### Highlight Styles
- **Free**: Simple yellow highlight
- **Paid**: Customizable colors, styles, opacity

### 3. Translation Engine

#### Basic Translation (Free)
- Dictionary-based replacement
- Simple phrase matching
- Context-aware (basic)

#### Advanced Translation (Paid)
- AI-powered translation for complex sentences
- Context understanding
- Maintains original meaning
- Natural language generation

### 4. Dictionary Management

#### Standard Dictionary (Free)
- ~100 common corporate jargon phrases
- Basic translations
- Regular updates

#### Industry Dictionaries (Paid)
- **Tech**: "Sprint", "Scrum", "Agile", "DevOps", etc.
- **Finance**: "ROI", "EBITDA", "Leverage", "Equity", etc.
- **Healthcare**: "Patient outcomes", "Care coordination", etc.
- **Legal**: "Due diligence", "Force majeure", etc.
- **Marketing**: "Brand equity", "Customer journey", etc.

#### Custom Dictionaries (Paid)
- Add your own jargon terms
- Create custom translations
- Organize by category
- Import/export dictionaries

### 5. Bulk Translation (Paid)

#### Features
- Translate entire page at once
- Translate selected paragraphs
- Translate documents (PDF, Word)
- Batch processing

### 6. Translation History (Paid)

#### Features
- Save translations
- Review past translations
- Search history
- Export history
- Learn from corrections

## Implementation Details

### Jargon Detection
```javascript
async function detectJargon(text) {
  const dictionary = await loadDictionary();
  const patterns = await loadPatterns();
  
  const detected = [];
  
  // Dictionary matching
  for (const [jargon, translation] of Object.entries(dictionary)) {
    if (text.toLowerCase().includes(jargon.toLowerCase())) {
      detected.push({
        jargon: jargon,
        translation: translation,
        position: text.indexOf(jargon)
      });
    }
  }
  
  // Pattern matching
  for (const pattern of patterns) {
    const matches = text.match(pattern.regex);
    if (matches) {
      detected.push({
        jargon: matches[0],
        translation: pattern.translation,
        position: text.indexOf(matches[0])
      });
    }
  }
  
  return detected;
}
```

### Text Highlighting
```javascript
function highlightJargon(element, jargonData) {
  const text = element.textContent;
  let highlightedText = text;
  
  // Sort by position (reverse) to maintain indices
  jargonData.sort((a, b) => b.position - a.position);
  
  jargonData.forEach(item => {
    const before = highlightedText.substring(0, item.position);
    const jargon = highlightedText.substring(item.position, item.position + item.jargon.length);
    const after = highlightedText.substring(item.position + item.jargon.length);
    
    highlightedText = before + 
      `<span class="bs-jargon" data-translation="${item.translation}">${jargon}</span>` + 
      after;
  });
  
  element.innerHTML = highlightedText;
  
  // Add hover listeners
  element.querySelectorAll('.bs-jargon').forEach(span => {
    span.addEventListener('mouseenter', showTranslation);
    span.addEventListener('click', showFullTranslation);
  });
}
```

### Translation Overlay
```javascript
function showTranslation(event) {
  const translation = event.target.dataset.translation;
  const tooltip = createTooltip(translation);
  
  // Position tooltip near highlighted text
  const rect = event.target.getBoundingClientRect();
  tooltip.style.top = `${rect.bottom + 5}px`;
  tooltip.style.left = `${rect.left}px`;
  
  document.body.appendChild(tooltip);
  
  event.target.addEventListener('mouseleave', () => {
    tooltip.remove();
  });
}
```

### AI Translation (Paid)
```javascript
async function translateWithAI(text, jargon) {
  const prompt = `Translate this corporate jargon into plain English: "${jargon}" in context: "${text}"`;
  
  const model = await loadModel();
  const result = await model(prompt, {
    max_new_tokens: 100,
    temperature: 0.7,
    top_p: 0.9
  });
  
  return result[0].generated_text;
}
```

### Usage Tracking (Optional)
```javascript
// Optional: Track usage for analytics (local only)
async function trackUsage() {
  const today = new Date().toISOString().split('T')[0];
  const usage = await getStorageValue(`translationUsage_${today}`) || 0;
  await setStorageValue(`translationUsage_${today}`, usage + 1);
}
// Note: No limits, just for user insights
```

## User Experience Flow

### Basic Workflow (Free)
1. User visits webpage with corporate jargon
2. Extension automatically highlights jargon (if enabled)
3. User hovers over highlighted text
4. Tooltip shows plain English translation
5. User clicks for full translation (counts toward daily limit)
6. Translation shown in overlay

### Premium Workflow
1. User visits webpage
2. Extension highlights jargon (customizable style)
3. User can:
   - Hover for quick translation (unlimited)
   - Click for full translation (unlimited)
   - Translate entire page
   - Add custom jargon to dictionary
   - Save translation to history

### Popup Interface
- **Quick Translate**: Paste text, get translation
- **Dictionary**: Manage jargon dictionaries (paid)
- **History**: View past translations (paid)
- **Settings**: Configure preferences
- **Subscription**: Upgrade to premium

## Settings & Configuration

### User Preferences
- Auto-highlight on page load (on/off)
- Highlight color/style
- Translation method (dictionary/AI)
- Industry dictionary selection
- Keyboard shortcuts
- Show translations on hover (on/off)

### Dictionary Settings (Paid)
- Enable/disable industry dictionaries
- Manage custom dictionaries
- Import/export dictionaries
- Dictionary priority order

### Usage Statistics (Optional)
- View usage statistics (local only)
- Reset usage data
- Export usage data

## Permissions Required
```json
{
  "permissions": [
    "storage",
    "activeTab",
    "scripting"
  ],
  "host_permissions": [
    "<all_urls>"
  ],
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content/content-script.js"],
      "run_at": "document_idle"
    }
  ],
  "web_accessible_resources": [
    {
      "resources": ["content/translator-overlay.css"],
      "matches": ["<all_urls>"]
    }
  ]
}
```

## Data Storage

### Local Storage Keys
- `bsTranslatorConfig`: User configuration
- `dailyUsage`: Daily translation count (for analytics only, no limits)
- `jargonDictionary`: Standard dictionary
- `customDictionaries`: User-created dictionaries
- `translationHistory`: History of translations
- `industryDictionaries`: Enabled industry dictionaries

## Privacy & Security

### Privacy
- **No Data Collection**: All processing local
- **No Server Calls**: Everything runs on device
- **History Storage**: Local only
- **Dictionary Data**: Stored locally

### Security
- Validate subscription status
- Sanitize user input
- Secure storage of custom dictionaries
- No external API calls

## Testing Strategy

### Unit Tests
- Jargon detection
- Dictionary matching
- Pattern recognition
- Translation logic
- Rate limiting

### Integration Tests
- Text highlighting
- Translation overlay
- Dictionary management
- History functionality

### E2E Tests
- Full translation workflow
- Free tier limits
- Paid tier features
- Cross-site compatibility

## Performance Considerations

### Optimization
- Lazy load AI model (if used)
- Cache dictionaries
- Debounce page scanning
- Batch highlight operations
- Efficient text processing

### Memory Management
- Unload model when not in use
- Limit history size
- Clean up old usage data
- Efficient dictionary storage

## Local AI Implementation

### AI Model Loading
```javascript
// Load Transformers.js model on first use
async function loadTranslatorModel() {
  const { pipeline } = await import('@xenova/transformers');
  const model = await pipeline('text2text-generation', 'Xenova/t5-small');
  return model;
}
```

### Feature Access
```javascript
// All features are free and available
async function canUseFeature(feature) {
  // All features available, no gating
  return true;
}
```

## Marketing & Growth

### Value Proposition
- "100% Free - No subscriptions, no limits"
- "Privacy-First - All AI runs locally in your browser"
- "Unlimited translations"
- "Custom jargon dictionaries"
- "Industry-specific dictionaries"
- "Bulk translation"
- "Translation history"
- "Works completely offline"

## Future Enhancements

### Phase 2 Features
- Team dictionaries (shared custom dictionaries)
- API access
- Browser extension for Firefox/Edge
- Mobile app
- Integration with writing tools

### Phase 3 Features
- Real-time collaboration
- Jargon analytics (track most common jargon)
- Multi-language support
- Voice-to-text translation
- Browser extension for Safari

## Development Timeline

### Phase 1: MVP (4 weeks)
- Week 1: Project setup, jargon detection
- Week 2: Text highlighting, basic translation
- Week 3: UI/UX, popup interface
- Week 4: Testing, bug fixes

### Phase 2: Premium Features (3 weeks)
- Week 1: Subscription system, rate limiting
- Week 2: Custom dictionaries, industry dictionaries
- Week 3: Bulk translation, history, AI translation

### Phase 3: Polish & Launch (2 weeks)
- Week 1: Performance optimization, security
- Week 2: Documentation, marketing materials

## Success Metrics

### Key Metrics
- Daily active users (DAU)
- Average translations per user
- Feature usage patterns
- User retention

## Competitive Analysis

### Competitors
- PlainLanguage.gov (government resource, not extension)
- Jargon Buster (similar concept, different execution)

### Differentiation
- **Browser Native**: Works on any webpage
- **Real-time Highlighting**: See translations as you browse
- **Custom Dictionaries**: Unique customization feature
- **Affordable**: Lower price point

## Risk Mitigation

### Technical Risks
- Performance on large pages → Optimize scanning, lazy loading
- False positives → Improve detection algorithms
- Browser compatibility → Test extensively

### Business Risks
- Low conversion → Improve free tier, better marketing
- Competition → Focus on unique features (custom dictionaries)
- Niche market → Expand to general "plain language" tool

## Conclusion

Corporate BS Translator is a completely free extension that runs entirely on local AI in your browser. All features are available without any limits or subscriptions. The local AI approach ensures complete privacy and works offline, making it appealing to privacy-conscious users who want to cut through corporate jargon without any cost or data sharing.

