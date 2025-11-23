/**
 * Rules Engine
 * Fast pattern matching for high-precision risk detection
 */

class RulesEngine {
  constructor() {
    this.patterns = typeof RISK_PATTERNS !== 'undefined' ? RISK_PATTERNS : {};
  }

  /**
   * Analyze text for risk patterns
   * @param {string} text - Text to analyze
   * @returns {Object|null} Risk assessment or null if no match
   */
  analyze(text) {
    if (!text || typeof text !== 'string') {
      return null;
    }

    // Check for negative context (e.g., "we do NOT sell")
    const negativeContext = /\b(?:do\s+not|does\s+not|will\s+not|cannot|can\s+not|never|no\s+longer)\s+/i;
    const hasNegativePrefix = negativeContext.test(text.substring(0, 100));

    // Check RED risks first (highest priority)
    for (const rule of this.patterns.red || []) {
      for (const pattern of rule.patterns) {
        const match = pattern.exec(text);
        if (match) {
          // Check if it's negated
          const beforeMatch = text.substring(Math.max(0, match.index - 50), match.index);
          if (negativeContext.test(beforeMatch)) {
            continue; // Skip if negated
          }
          
          return {
            level: 'red',
            reason: rule.reason,
            confidence: 1.0,
            category: rule.category,
            method: 'rule',
            matchedText: match[0]
          };
        }
      }
    }

    // Check YELLOW risks
    for (const rule of this.patterns.yellow || []) {
      for (const pattern of rule.patterns) {
        const match = pattern.exec(text);
        if (match) {
          const beforeMatch = text.substring(Math.max(0, match.index - 50), match.index);
          if (negativeContext.test(beforeMatch)) {
            continue;
          }
          
          return {
            level: 'yellow',
            reason: rule.reason,
            confidence: 0.85,
            category: rule.category,
            method: 'rule',
            matchedText: match[0]
          };
        }
      }
    }

    // Check GREEN (positive patterns)
    for (const rule of this.patterns.green || []) {
      for (const pattern of rule.patterns) {
        if (pattern.test(text)) {
          return {
            level: 'green',
            reason: rule.reason,
            confidence: 1.0,
            category: rule.category,
            method: 'rule',
            matchedText: null
          };
        }
      }
    }

    return null; // No rule match found
  }

  /**
   * Analyze multiple text segments
   * @param {Array<string>} texts - Array of text segments
   * @returns {Array<Object>} Array of risk assessments
   */
  analyzeBatch(texts) {
    return texts.map(text => this.analyze(text));
  }
}

// Create global instance
const rulesEngine = new RulesEngine();

// Export for use in content script
if (typeof window !== 'undefined') {
  window.rulesEngine = rulesEngine;
}





