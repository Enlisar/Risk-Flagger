/**
 * Background Service Worker
 * Handles AI API calls, caching, and rate limiting
 */

// Inline AI Classifier for service worker compatibility
class AIClassifier {
  constructor() {
    this.apiKey = null;
    this.model = 'openai/gpt-3.5-turbo';
    this.baseURL = 'https://openrouter.ai/api/v1';
    this.cache = new Map();
  }

  async initialize(apiKey) {
    this.apiKey = apiKey;
  }

  async classify(text) {
    if (!this.apiKey || !text || text.trim().length < 10) {
      return null;
    }

    const cacheKey = this.hashText(text);
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    try {
      const result = await this.callAPI(text);
      if (result) {
        this.cache.set(cacheKey, result);
        if (this.cache.size > 1000) {
          const firstKey = this.cache.keys().next().value;
          this.cache.delete(firstKey);
        }
      }
      return result;
    } catch (error) {
      console.error('AI classification error:', error);
      return null;
    }
  }

  async callAPI(text) {
    const prompt = `Analyze this terms and conditions text snippet for user risk. Return ONLY valid JSON in this exact format:
{
  "level": "red" | "yellow" | "green",
  "reason": "brief explanation in 1 sentence",
  "confidence": 0.0-1.0
}

Risk levels:
- "red": High risk (data sale, liability waiver, auto-charge, arbitration clauses)
- "yellow": Medium risk (vague language, optional sharing, data collection)
- "green": Safe/neutral language

Text to analyze: "${text.substring(0, 500)}"

JSON response:`;

    return await this.callOpenRouter(prompt);
  }

  async callOpenRouter(prompt) {
    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        'HTTP-Referer': 'https://terms-scanner-extension',
        'X-Title': 'Terms Scanner Extension'
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: 'You are a legal risk analyzer. Return only valid JSON.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 150
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(`OpenRouter API error: ${error.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content?.trim();
    return this.parseResponse(content);
  }

  parseResponse(content) {
    if (!content) return null;
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    try {
      const parsed = JSON.parse(jsonMatch[0]);
      if (!['red', 'yellow', 'green'].includes(parsed.level)) return null;
      return {
        level: parsed.level,
        reason: parsed.reason || 'AI-detected risk',
        confidence: Math.max(0, Math.min(1, parsed.confidence || 0.7)),
        method: 'ai',
        category: 'AI Analysis'
      };
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      return null;
    }
  }

  hashText(text) {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString();
  }
}

class BackgroundService {
  constructor() {
    this.aiClassifier = new AIClassifier();
    this.requestQueue = [];
    this.processing = false;
    this.rateLimitDelay = 100; // ms between requests
    this.lastRequestTime = 0;
    this.cache = new Map();
    this.initialize();
  }

  async initialize() {
    // Initialize with hardcoded API key
    const API_KEY = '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';
    await this.aiClassifier.initialize(API_KEY);
    
    // Load settings
    const settings = await chrome.storage.local.get(['enabled']);

    // Listen for messages from content script
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender, sendResponse);
      return true; // Keep channel open for async response
    });

    // Listen for settings changes (API key is hardcoded, no need to listen for changes)
  }

  async handleMessage(request, sender, sendResponse) {
    try {
      switch (request.action) {
        case 'classify':
          const result = await this.classifyText(request.text);
          sendResponse({ success: true, result });
          break;

        case 'classifyBatch':
          const results = await this.classifyBatch(request.texts);
          sendResponse({ success: true, results });
          break;

        case 'getSettings':
          const settings = await chrome.storage.local.get(['apiKey', 'enabled']);
          sendResponse({ success: true, settings });
          break;

        case 'updateSettings':
          await chrome.storage.local.set(request.settings);
          // API key is hardcoded, no need to update
          sendResponse({ success: true });
          break;

        default:
          sendResponse({ success: false, error: 'Unknown action' });
      }
    } catch (error) {
      console.error('Background service error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async classifyText(text) {
    // Check cache first
    const cacheKey = this.getCacheKey(text);
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    // Rate limiting
    await this.rateLimit();

    try {
      const result = await this.aiClassifier.classify(text);
      
      // Cache result
      if (result) {
        this.cache.set(cacheKey, result);
        // Limit cache size
        if (this.cache.size > 1000) {
          const firstKey = this.cache.keys().next().value;
          this.cache.delete(firstKey);
        }
      }

      return result;
    } catch (error) {
      console.error('Classification error:', error);
      return null;
    }
  }

  async classifyBatch(texts) {
    const results = [];
    
    for (const text of texts) {
      const result = await this.classifyText(text);
      if (result) {
        results.push(result);
      }
      await this.rateLimit();
    }

    return results;
  }

  async rateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    
    if (timeSinceLastRequest < this.rateLimitDelay) {
      await new Promise(resolve => 
        setTimeout(resolve, this.rateLimitDelay - timeSinceLastRequest)
      );
    }
    
    this.lastRequestTime = Date.now();
  }

  getCacheKey(text) {
    // Simple hash for caching
    let hash = 0;
    const str = text.substring(0, 100); // Use first 100 chars for key
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString();
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.tabs.create({
    url: chrome.runtime.getURL("/payment/index.html")
  });
});

// Initialize service
const backgroundService = new BackgroundService();

