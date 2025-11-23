/**
 * AI Classifier
 * API-based risk classification using OpenRouter AI
 */

class AIClassifier {
  constructor() {
    this.apiKey = null;
    this.model = 'openai/gpt-3.5-turbo'; // Default OpenRouter model
    this.baseURL = 'https://openrouter.ai/api/v1';
    this.cache = new Map();
  }

  /**
   * Initialize with API key
   * @param {string} apiKey - OpenRouter API key
   */
  async initialize(apiKey) {
    this.apiKey = apiKey;
  }

  /**
   * Classify text for risk
   * @param {string} text - Text to classify
   * @returns {Promise<Object>} Risk assessment
   */
  async classify(text) {
    if (!this.apiKey) {
      throw new Error('API key not set');
    }

    if (!text || text.trim().length < 10) {
      return null;
    }

    // Check cache
    const cacheKey = this.hashText(text);
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    try {
      const result = await this.callAPI(text);
      this.cache.set(cacheKey, result);
      return result;
    } catch (error) {
      console.error('AI classification error:', error);
      return null;
    }
  }

  /**
   * Classify multiple texts in batch
   * @param {Array<string>} texts - Array of texts
   * @returns {Promise<Array<Object>>} Array of risk assessments
   */
  async classifyBatch(texts) {
    const results = await Promise.all(
      texts.map(text => this.classify(text))
    );
    return results.filter(r => r !== null);
  }

  /**
   * Call the OpenRouter API
   * @param {string} text - Text to analyze
   * @returns {Promise<Object>} Risk assessment
   */
  async callAPI(text) {
    const prompt = this.buildPrompt(text);
    return await this.callOpenRouter(prompt);
  }

  /**
   * Build classification prompt
   * @param {string} text - Text to analyze
   * @returns {string} Prompt
   */
  buildPrompt(text) {
    return `Analyze this terms and conditions text snippet for user risk. Return ONLY valid JSON in this exact format:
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
  }

  /**
   * Call OpenRouter API
   * @param {string} prompt - Prompt
   * @returns {Promise<Object>} Risk assessment
   */
  async callOpenRouter(prompt) {
    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        'HTTP-Referer': window.location?.origin || 'https://terms-scanner-extension',
        'X-Title': 'Terms Scanner Extension'
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a legal risk analyzer. Return only valid JSON.'
          },
          {
            role: 'user',
            content: prompt
          }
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

  /**
   * Parse API response
   * @param {string} content - API response content
   * @returns {Object} Risk assessment
   */
  parseResponse(content) {
    if (!content) {
      return null;
    }

    // Extract JSON from response (may have markdown code blocks)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return null;
    }

    try {
      const parsed = JSON.parse(jsonMatch[0]);
      
      // Validate structure
      if (!['red', 'yellow', 'green'].includes(parsed.level)) {
        return null;
      }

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

  /**
   * Hash text for caching
   * @param {string} text - Text to hash
   * @returns {string} Hash
   */
  hashText(text) {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash.toString();
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear();
  }
}

// Export for use in background script
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AIClassifier;
}
