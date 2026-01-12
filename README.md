# Corporate BS Translator

**Translate corporate jargon into plain English - 100% free, local AI**

A Chrome extension that automatically highlights corporate jargon on any webpage and translates it into plain English. All processing happens locally in your browser using AI - no data is sent to external servers.

## Features

- ✅ **Automatic Highlighting** - Jargon is automatically highlighted on any webpage
- ✅ **100+ Common Phrases** - Pre-loaded dictionary of common corporate jargon
- ✅ **Click to Translate** - Click highlighted jargon to see plain English translation
- ✅ **Quick Translate** - Paste text in popup for instant translation
- ✅ **Custom Dictionary** - Add your own jargon terms
- ✅ **Industry Dictionaries** - Tech, Finance, Healthcare, Legal
- ✅ **Translation History** - Save and review past translations
- ✅ **Export History** - Export your translation history
- ✅ **Local AI** - Uses Transformers.js for complex translations (optional)
- ✅ **100% Free** - No subscriptions, no limits, no payments
- ✅ **Privacy-First** - All processing happens locally

## Installation

### From Source

1. Clone or download this repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build the extension:
   ```bash
   npm run build
   ```
4. Load in Chrome:
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist/` folder

## Usage

### Automatic Highlighting

1. Visit any webpage with corporate jargon
2. Jargon is automatically highlighted in yellow
3. Hover over highlighted text to see translation
4. Click highlighted text for full translation overlay

### Quick Translate

1. Click the extension icon
2. Paste text containing jargon
3. Click "Translate"
4. View plain English translation
5. Copy the result

### Custom Dictionary

1. Open Settings (click gear icon)
2. Go to "Dictionaries" tab
3. Add your own jargon terms
4. Terms are immediately available

### Industry Dictionaries

1. Open Settings
2. Go to "Dictionaries" tab
3. Enable industry-specific dictionaries:
   - Technology
   - Finance
   - Healthcare
   - Legal

## Development

```bash
# Install dependencies
npm install

# Development build with watch
npm run dev

# Production build
npm run build

# Run tests
npm test
```

## Privacy

- **100% Local Processing** - All translation happens in your browser
- **No Data Collection** - No analytics, no tracking
- **No External Servers** - Everything runs locally
- **No API Calls** - No data sent to external services
- **Local Storage Only** - Your data stays on your device

## Technical Details

- **Manifest V3** - Modern Chrome extension format
- **Transformers.js** - Local AI model for complex translations
- **Webpack** - Module bundling
- **Vitest** - Testing framework

## License

MIT License - See LICENSE file for details

## Contributing

Contributions welcome! Please feel free to submit a Pull Request.

## Support

For issues, questions, or suggestions, please open an issue on GitHub.

---

**Made with ❤️ for clearer communication**
