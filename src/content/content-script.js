/**
 * Content Script
 * Main scanning logic for terms and conditions pages
 */

class TermsScanner {
  constructor() {
    this.enabled = true;
    this.scannedNodes = new WeakSet();
    this.highlightedElements = new Set();
    this.aiQueue = [];
    this.processingAI = false;
    this.scanDebounceTimer = null;
    this.redAlerts = []; // Track red alerts for popup
    this.settings = {
      showGreen: false,
      minConfidence: 0.5 // Fixed at 50%
    };
    this.initialize();
  }

  async initialize() {
    // Load settings
    await this.loadSettings();

    // Initial scan
    this.scanPage();

    // Watch for DOM changes
    this.observeChanges();

    // Listen for settings changes
    chrome.storage.onChanged.addListener((changes) => {
      if (changes.enabled) {
        this.enabled = changes.enabled.newValue;
        if (this.enabled) {
          this.scanPage();
        } else {
          this.clearHighlights();
        }
      }
      if (changes.showGreen) {
        this.loadSettings().then(() => this.scanPage());
      }
    });

    // Listen for messages from popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'rescan') {
        this.redAlerts = []; // Clear alerts on rescan
        this.clearHighlights();
        this.scanPage();
        sendResponse({ success: true });
      } else if (request.action === 'settingsUpdated') {
        this.loadSettings().then(() => {
          this.clearHighlights();
          this.scanPage();
        });
        sendResponse({ success: true });
      } else if (request.action === 'getRedAlerts') {
        sendResponse({ success: true, alerts: this.redAlerts });
        return true;
      }
      return true;
    });
  }

  async loadSettings() {
    const stored = await chrome.storage.local.get(['enabled', 'showGreen']);
    this.enabled = stored.enabled !== false;
    this.settings.showGreen = stored.showGreen || false;
    this.settings.minConfidence = 0.5; // Fixed at 50%
  }

  /**
   * Scan page for terms and conditions text
   */
  scanPage() {
    if (!this.enabled) return;

    // Debounce rapid scans
    clearTimeout(this.scanDebounceTimer);
    this.scanDebounceTimer = setTimeout(() => {
      try {
        this.performScan();
      } catch (error) {
        console.error('Scan error:', error);
      }
    }, 500);
  }

  async performScan() {
    if (!this.enabled) return;

    // Extract text segments
    const segments = textProcessor.extractFromElements();
    
    for (const segment of segments) {
      if (this.scannedNodes.has(segment.node)) continue;

      // Process each sentence
      for (const sentence of segment.sentences) {
        await this.processText(sentence, segment.node);
      }

      this.scannedNodes.add(segment.node);
    }

    // Process AI queue
    this.processAIQueue();
  }

  /**
   * Process a text segment
   * @param {string} text - Text to process
   * @param {Node} contextNode - DOM node context
   */
  async processText(text, contextNode) {
    // First, try rules engine (fast, synchronous)
    const ruleResult = rulesEngine.analyze(text);

    if (ruleResult) {
      // Rule matched - apply highlight immediately
      this.applyHighlight(text, ruleResult, contextNode);
    } else {
      // No rule match - queue for AI analysis
      this.aiQueue.push({ text, contextNode });
    }
  }

  /**
   * Apply highlight to text
   * @param {string} text - Text to highlight
   * @param {Object} assessment - Risk assessment
   * @param {Node} contextNode - DOM node
   */
  applyHighlight(text, assessment, contextNode) {
    // Filter by settings
    if (assessment.level === 'green' && !this.settings.showGreen) {
      return;
    }

    if (assessment.confidence < this.settings.minConfidence) {
      return;
    }

    // Track red alerts for popup
    if (assessment.level === 'red') {
      const alertText = text.substring(0, 200); // Truncate for display
      const alert = {
        text: alertText,
        reason: assessment.reason,
        category: assessment.category || 'Risk Detected',
        method: assessment.method || 'rule'
      };
      
      // Avoid duplicates
      const isDuplicate = this.redAlerts.some(a => 
        a.text === alert.text && a.reason === alert.reason
      );
      
      if (!isDuplicate) {
        this.redAlerts.push(alert);
        // Store in chrome.storage for popup access
        chrome.storage.local.set({ redAlerts: this.redAlerts });
      }
    }

    // Find text in DOM
    const textNodes = this.findTextNodes(contextNode, text);
    
    for (const textNode of textNodes) {
      if (this.highlightedElements.has(textNode)) continue;

      try {
        this.highlightTextNode(textNode, assessment);
        this.highlightedElements.add(textNode);
      } catch (error) {
        console.error('Highlight error:', error);
      }
    }
  }

  /**
   * Find text nodes containing the text
   * @param {Node} rootNode - Root node
   * @param {string} searchText - Text to find
   * @returns {Array<Node>} Array of text nodes
   */
  findTextNodes(rootNode, searchText) {
    const nodes = [];
    const normalizedSearch = searchText.trim().toLowerCase();
    
    // Skip if search text is too short
    if (normalizedSearch.length < 10) {
      return nodes;
    }

    const walker = document.createTreeWalker(
      rootNode,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          // Skip already highlighted nodes
          const parent = node.parentElement;
          if (parent && (parent.classList.contains('risk-red') || 
                         parent.classList.contains('risk-yellow') || 
                         parent.classList.contains('risk-green'))) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    let node;
    while ((node = walker.nextNode())) {
      const nodeText = node.textContent.trim().toLowerCase();
      // Check if text contains the search text (with some flexibility)
      if (nodeText.includes(normalizedSearch) || 
          normalizedSearch.includes(nodeText.substring(0, normalizedSearch.length))) {
        nodes.push(node);
      }
    }

    return nodes;
  }

  /**
   * Highlight a text node
   * @param {Node} textNode - Text node to highlight
   * @param {Object} assessment - Risk assessment
   */
  highlightTextNode(textNode, assessment) {
    try {
      const parent = textNode.parentElement;
      if (!parent || !textNode.parentNode) return;

      // Check if already highlighted
      if (parent.classList.contains('risk-red') || 
          parent.classList.contains('risk-yellow') || 
          parent.classList.contains('risk-green')) {
        return;
      }

      const text = textNode.textContent;
      if (!text || text.trim().length === 0) return;

      const level = assessment.level;
      const reason = assessment.reason;
      const confidence = assessment.confidence;
      const method = assessment.method || 'rule';

      // Create highlight span
      const span = document.createElement('span');
      span.className = `risk-${level}`;
      span.setAttribute('data-risk-reason', reason);
      span.setAttribute('data-risk-confidence', confidence.toFixed(2));
      span.setAttribute('data-risk-method', method);
      span.textContent = text;

      // Replace text node with span
      if (textNode.parentNode) {
        textNode.parentNode.replaceChild(span, textNode);
        // Add tooltip
        this.addTooltip(span, assessment);
      }
    } catch (error) {
      console.error('Error highlighting text node:', error);
    }
  }

  /**
   * Add tooltip to highlighted element
   * @param {Element} element - Element to add tooltip to
   * @param {Object} assessment - Risk assessment
   */
  addTooltip(element, assessment) {
    let tooltip = document.createElement('div');
    tooltip.className = 'risk-tooltip';
    tooltip.innerHTML = `
      <div class="risk-tooltip-title">${assessment.level.toUpperCase()} Risk</div>
      <div class="risk-tooltip-reason">${this.escapeHtml(assessment.reason)}</div>
      <div class="risk-tooltip-meta">
        Detected by: ${assessment.method === 'rule' ? 'Rule-based' : 'AI'}
        ${assessment.method === 'ai' ? `<span class="risk-tooltip-confidence">Confidence: ${(assessment.confidence * 100).toFixed(0)}%</span>` : ''}
      </div>
    `;

    document.body.appendChild(tooltip);

    // Show on hover
    element.addEventListener('mouseenter', (e) => {
      this.showTooltip(tooltip, element);
    });

    element.addEventListener('mouseleave', () => {
      this.hideTooltip(tooltip);
    });

    element.addEventListener('mousemove', (e) => {
      this.positionTooltip(tooltip, element, e);
    });
  }

  /**
   * Show tooltip
   * @param {Element} tooltip - Tooltip element
   * @param {Element} target - Target element
   */
  showTooltip(tooltip, target) {
    const rect = target.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    
    // Position above or below
    const spaceAbove = rect.top;
    const spaceBelow = window.innerHeight - rect.bottom;
    
    if (spaceAbove > tooltipRect.height + 10) {
      tooltip.classList.add('top');
      tooltip.style.top = `${rect.top - tooltipRect.height - 10}px`;
      tooltip.style.bottom = 'auto';
    } else {
      tooltip.classList.add('bottom');
      tooltip.style.top = `${rect.bottom + 10}px`;
      tooltip.style.bottom = 'auto';
    }

    tooltip.style.left = `${Math.max(10, Math.min(rect.left, window.innerWidth - tooltipRect.width - 10))}px`;
    tooltip.classList.add('visible');
  }

  /**
   * Position tooltip
   * @param {Element} tooltip - Tooltip element
   * @param {Element} target - Target element
   * @param {Event} event - Mouse event
   */
  positionTooltip(tooltip, target, event) {
    const tooltipRect = tooltip.getBoundingClientRect();
    let left = event.clientX - tooltipRect.width / 2;
    
    // Keep within viewport
    left = Math.max(10, Math.min(left, window.innerWidth - tooltipRect.width - 10));
    tooltip.style.left = `${left}px`;
  }

  /**
   * Hide tooltip
   * @param {Element} tooltip - Tooltip element
   */
  hideTooltip(tooltip) {
    tooltip.classList.remove('visible');
  }

  /**
   * Process AI queue
   */
  async processAIQueue() {
    if (this.processingAI || this.aiQueue.length === 0) return;

    this.processingAI = true;

    // Check if extension is enabled (API key is hardcoded)
    const settings = await chrome.storage.local.get(['enabled']);
    if (!settings.enabled) {
      this.processingAI = false;
      this.aiQueue = [];
      return;
    }

    // Process queue in batches
    const batchSize = 5;
    const batch = this.aiQueue.splice(0, batchSize);

    try {
      const results = await chrome.runtime.sendMessage({
        action: 'classifyBatch',
        texts: batch.map(item => item.text)
      });

      if (results && results.success && results.results) {
        for (let i = 0; i < batch.length && i < results.results.length; i++) {
          const assessment = results.results[i];
          if (assessment) {
            this.applyHighlight(batch[i].text, assessment, batch[i].contextNode);
          }
        }
      }
    } catch (error) {
      console.error('AI processing error:', error);
      // On error, continue processing but with delay
    } finally {
      this.processingAI = false;

      // Process next batch if queue not empty
      if (this.aiQueue.length > 0) {
        setTimeout(() => this.processAIQueue(), 1000);
      }
    }
  }

  /**
   * Observe DOM changes
   */
  observeChanges() {
    const observer = new MutationObserver((mutations) => {
      let shouldRescan = false;

      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0) {
          shouldRescan = true;
          break;
        }
      }

      if (shouldRescan) {
        this.scanPage();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * Clear all highlights
   */
  clearHighlights() {
    try {
      document.querySelectorAll('.risk-red, .risk-yellow, .risk-green').forEach(el => {
        try {
          const text = el.textContent;
          const textNode = document.createTextNode(text);
          if (el.parentNode) {
            el.parentNode.replaceChild(textNode, el);
          }
        } catch (error) {
          console.error('Error clearing highlight:', error);
        }
      });

      document.querySelectorAll('.risk-tooltip').forEach(tooltip => {
        try {
          tooltip.remove();
        } catch (error) {
          console.error('Error removing tooltip:', error);
        }
      });

      this.highlightedElements.clear();
      this.scannedNodes = new WeakSet();
      this.redAlerts = [];
      chrome.storage.local.set({ redAlerts: [] });
      textProcessor.reset();
    } catch (error) {
      console.error('Error clearing highlights:', error);
    }
  }

  /**
   * Escape HTML
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize scanner when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new TermsScanner();
  });
} else {
  new TermsScanner();
}

