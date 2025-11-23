# Terms & Conditions Risk Scanner

A Chrome browser extension that helps users read terms and conditions by applying traffic light coloring to highlight dangerous clauses. Uses a hybrid approach combining rule-based pattern matching (for precision) and AI classification (for recall and nuance).

## Features

- 🚦 **Traffic Light System**: Red (high risk), Yellow (medium risk), Green (safe)
- 🔍 **Hybrid Detection**: Rule-based patterns for obvious risks + AI for nuanced detection
- 💡 **Hover Tooltips**: Explanations of why text is flagged as risky
- ⚡ **Fast Performance**: Rules run synchronously, AI processes asynchronously
- 🎯 **Configurable**: Toggle extension, adjust confidence thresholds

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the extension directory

## Setup

1. Click the extension icon in your browser toolbar
2. Enter your OpenRouter API key:
   - Get your key from [OpenRouter AI](https://openrouter.ai/keys)
   - OpenRouter provides access to multiple AI models (GPT-3.5, GPT-4, Claude, etc.)
3. Click "Save API Key"

## Usage

1. Navigate to any webpage with terms and conditions
2. The extension automatically scans the page
3. Dangerous clauses are highlighted:
   - **Red**: High risk (data sale, liability waivers, auto-renewal, arbitration)
   - **Yellow**: Medium risk (vague language, data collection, optional sharing)
   - **Green**: Safe/neutral language (optional, disabled by default)
4. Hover over highlighted text to see explanations

## How It Works

### Rule-Based Detection (High Precision)
Fast pattern matching catches obvious high-risk phrases:
- Data sharing: "sell your data", "third-party sharing"
- Liability waivers: "no liability", "as-is"
- Auto-renewal: "automatically renew", "recurring charge"
- Arbitration: "binding arbitration", "waive class action"

### AI Detection (High Recall)
AI handles nuanced language and implied meaning:
- Long, complex sentences
- Context-dependent risks
- Vague or indirect language
- Provides confidence scores and explanations

### Hybrid Approach
1. Text is first checked against rules (instant)
2. Unmatched text is queued for AI analysis
3. Results are cached to avoid duplicate API calls
4. Both methods provide explainable results

## Project Structure

```
├── manifest.json                 # Extension configuration
├── src/
│   ├── content/
│   │   └── content-script.js    # Main scanning logic
│   ├── background/
│   │   └── background.js         # Service worker for AI calls
│   ├── rules/
│   │   ├── risk-patterns.js     # Pattern definitions
│   │   └── rules-engine.js      # Pattern matching engine
│   ├── ai/
│   │   └── ai-classifier.js     # AI API integration
│   ├── utils/
│   │   └── text-processor.js   # Text extraction utilities
│   └── ui/
│       ├── popup.html           # Settings UI
│       └── popup.js             # Popup logic
├── styles/
│   └── injected.css             # Traffic light styles
└── README.md
```

## Configuration

### Extension Settings

- **Enable Scanner**: Toggle extension on/off
- **Show Green Highlights**: Display safe/neutral language highlights
- **Minimum Confidence**: Filter AI results by confidence score (0-100%)

### API Provider

- **OpenRouter AI**: Unified API providing access to multiple AI models
  - Default model: `openai/gpt-3.5-turbo`
  - Can access GPT-3.5, GPT-4, Claude, and many other models
  - Get your API key from [openrouter.ai/keys](https://openrouter.ai/keys)

## Development

### Adding New Risk Patterns

Edit `src/rules/risk-patterns.js` to add new patterns:

```javascript
{
  category: 'Your Category',
  patterns: [
    /\byour\s+pattern\b/gi,
  ],
  reason: 'Explanation for users'
}
```

### Customizing AI Prompts

Edit the `buildPrompt()` method in `src/ai/ai-classifier.js` to adjust AI behavior.

## Privacy & Security

- API keys are stored locally in Chrome storage (encrypted)
- No data is sent to third parties except your chosen AI provider
- Text analysis happens in real-time, no persistent storage of page content
- Cache is limited to 1000 entries and cleared on extension reload

## Limitations

- Requires an API key for AI features (rules work without API key)
- API costs apply based on usage
- May not catch all risks (use as a tool, not legal advice)
- Performance depends on page size and API response times

## Troubleshooting

**Extension not highlighting:**
- Check that extension is enabled in popup
- Verify API key is saved correctly
- Check browser console for errors

**AI not working:**
- Verify API key is valid
- Check API provider selection
- Ensure you have API credits/quota

**Highlights not appearing:**
- Try clicking "Rescan Current Page" in popup
- Check if page content is dynamically loaded
- Verify minimum confidence threshold

## License

MIT License - Feel free to use for your hackathon project!

## Contributing

This is a hackathon project. Feel free to fork and improve!

## Acknowledgments

Built for HackHatch2 hackathon with focus on:
- Hybrid rules + AI approach
- Explainability and transparency
- User-friendly interface
- Performance optimization

