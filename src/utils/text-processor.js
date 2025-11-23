/**
 * Text Processor
 * Extracts and processes text from DOM elements
 */

class TextProcessor {
  constructor() {
    this.processedNodes = new WeakSet();
  }

  /**
   * Extract text nodes from DOM
   * @param {Node} rootNode - Root node to search from
   * @returns {Array<Object>} Array of {node, text, sentences}
   */
  extractTextNodes(rootNode = document.body) {
    const textSegments = [];
    const walker = document.createTreeWalker(
      rootNode,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          // Skip script, style, and already processed nodes
          const parent = node.parentElement;
          if (!parent || this.processedNodes.has(node)) {
            return NodeFilter.FILTER_REJECT;
          }
          
          const tagName = parent.tagName?.toLowerCase();
          if (['script', 'style', 'noscript', 'meta', 'head'].includes(tagName)) {
            return NodeFilter.FILTER_REJECT;
          }
          
          // Only process visible text
          if (this.isVisible(parent)) {
            return NodeFilter.FILTER_ACCEPT;
          }
          
          return NodeFilter.FILTER_REJECT;
        }
      }
    );

    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent.trim();
      if (text.length > 10) { // Minimum text length
        const sentences = this.splitIntoSentences(text);
        if (sentences.length > 0) {
          textSegments.push({
            node: node,
            parent: node.parentElement,
            text: text,
            sentences: sentences
          });
          this.processedNodes.add(node);
        }
      }
    }

    return textSegments;
  }

  /**
   * Split text into sentences
   * @param {string} text - Text to split
   * @returns {Array<string>} Array of sentences
   */
  splitIntoSentences(text) {
    // Split by sentence endings, but preserve the punctuation
    const sentences = text
      .split(/(?<=[.!?])\s+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);
    
    // If no sentence endings found, split by length
    if (sentences.length === 0 || (sentences.length === 1 && sentences[0].length > 200)) {
      // Split long text into chunks
      const chunks = [];
      let current = '';
      const words = text.split(/\s+/);
      
      for (const word of words) {
        if ((current + ' ' + word).length > 200 && current.length > 0) {
          chunks.push(current.trim());
          current = word;
        } else {
          current = current ? current + ' ' + word : word;
        }
      }
      if (current) chunks.push(current.trim());
      return chunks;
    }
    
    return sentences;
  }

  /**
   * Check if element is visible
   * @param {Element} element - Element to check
   * @returns {boolean} True if visible
   */
  isVisible(element) {
    if (!element) return false;
    
    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  /**
   * Get text from specific elements (paragraphs, list items, headings)
   * @param {Node} rootNode - Root node
   * @returns {Array<Object>} Array of text segments
   */
  extractFromElements(rootNode = document.body) {
    const selectors = 'p, li, h1, h2, h3, h4, h5, h6, div, span, td, th, blockquote';
    const elements = rootNode.querySelectorAll(selectors);
    const segments = [];

    elements.forEach(element => {
      if (!this.isVisible(element)) return;
      if (element.querySelector('p, li, h1, h2, h3, h4, h5, h6')) return; // Skip parents of other elements
      
      const text = element.textContent.trim();
      if (text.length > 10) {
        const sentences = this.splitIntoSentences(text);
        if (sentences.length > 0) {
          segments.push({
            node: element,
            text: text,
            sentences: sentences
          });
        }
      }
    });

    return segments;
  }

  /**
   * Reset processed nodes (for re-scanning)
   */
  reset() {
    this.processedNodes = new WeakSet();
  }
}

// Create global instance
const textProcessor = new TextProcessor();

// Export for use in content script
if (typeof window !== 'undefined') {
  window.textProcessor = textProcessor;
}





