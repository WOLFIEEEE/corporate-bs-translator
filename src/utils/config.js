// Default configuration values
export const DEFAULT_CONFIG = {
  // Highlighting settings
  autoHighlight: true, // Automatically highlight jargon on page load
  highlightColor: '#fff3cd', // Default highlight color
  highlightBorder: '#ffc107', // Default border color
  
  // Translation settings
  showTooltipOnHover: true, // Show translation on hover
  clickToTranslate: true, // Click to show full translation
  
  // Dictionary settings
  enabledIndustries: [], // Enabled industry dictionaries
  customDictionariesEnabled: true,
  
  // AI settings
  aiEnabled: true, // Use AI for complex translations
  useLocalAI: true, // Use local AI model
  aiFallback: true, // Fallback to dictionary if AI fails
  
  // UI settings
  highlightStyle: 'default', // default, minimal, bold
  fontSize: 'medium', // small, medium, large
  
  // Data retention
  dataRetentionDays: 90,
  autoCleanup: true,
  
  // Accessibility
  highContrastMode: false,
  reducedMotion: false
};

export const STORAGE_KEYS = {
  CONFIG: 'bsTranslatorConfig',
  JARGON_DICTIONARY: 'jargonDictionary',
  CUSTOM_DICTIONARIES: 'customDictionaries',
  INDUSTRY_DICTIONARIES: 'industryDictionaries',
  TRANSLATION_HISTORY: 'translationHistory',
  USAGE_STATS: 'usageStats'
};

