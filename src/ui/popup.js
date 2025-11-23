/**
 * Popup UI Script
 * Handles settings and controls
 */

class PopupController {
  constructor() {
    this.settings = {
      enabled: true,
      showGreen: false
    };
    this.initialize();
  }

  async initialize() {
    // Load settings
    await this.loadSettings();

    // Setup event listeners
    this.setupListeners();

    // Update UI
    this.updateUI();
  }

  async loadSettings() {
    const stored = await chrome.storage.local.get([
      'enabled',
      'showGreen'
    ]);

    this.settings.enabled = stored.enabled !== false;
    this.settings.showGreen = stored.showGreen || false;
  }

  setupListeners() {
    // Extension toggle
    const toggleEnabled = document.getElementById('toggleEnabled');
    toggleEnabled.addEventListener('click', () => {
      this.settings.enabled = !this.settings.enabled;
      this.updateToggle();
      this.saveSettings();
    });

    // Show green checkbox
    const showGreenCheckbox = document.getElementById('showGreen');
    showGreenCheckbox.checked = this.settings.showGreen;
    showGreenCheckbox.addEventListener('change', (e) => {
      this.settings.showGreen = e.target.checked;
      this.saveSettings();
    });

    // Rescan button
    document.getElementById('rescan').addEventListener('click', () => {
      this.rescanPage();
    });

    // Clear cache button
    document.getElementById('clearCache').addEventListener('click', () => {
      this.clearCache();
    });
  }

  updateUI() {
    this.updateToggle();
    document.getElementById('showGreen').checked = this.settings.showGreen;
    
    this.updateStats();
    this.updateRedAlerts();
    
    // Refresh alerts every 2 seconds
    setInterval(() => {
      this.updateRedAlerts();
    }, 2000);
  }

  updateToggle() {
    const toggle = document.getElementById('toggleEnabled');
    if (this.settings.enabled) {
      toggle.classList.add('active');
    } else {
      toggle.classList.remove('active');
    }
  }

  async saveSettings() {
    await chrome.storage.local.set({
      enabled: this.settings.enabled,
      showGreen: this.settings.showGreen
    });

    // Notify content script
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.tabs.sendMessage(tab.id, { action: 'settingsUpdated' });
    }
  }

  async rescanPage() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      try {
        await chrome.tabs.sendMessage(tab.id, { action: 'rescan' });
        this.showStatus('apiStatus', 'Page rescanned', 'success');
        setTimeout(() => {
          document.getElementById('apiStatus').innerHTML = '';
        }, 2000);
      } catch (error) {
        this.showStatus('apiStatus', 'Failed to rescan page', 'error');
      }
    }
  }

  async clearCache() {
    try {
      await chrome.storage.local.remove(['aiCache']);
      this.showStatus('apiStatus', 'Cache cleared', 'success');
      setTimeout(() => {
        document.getElementById('apiStatus').innerHTML = '';
      }, 2000);
    } catch (error) {
      this.showStatus('apiStatus', 'Failed to clear cache', 'error');
    }
  }

  showStatus(elementId, message, type) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.className = `status ${type}`;
  }

  async updateStats() {
    // Get stats from storage
    const stats = await chrome.storage.local.get(['risksFound', 'pagesScanned']);
    document.getElementById('risksFound').textContent = stats.risksFound || 0;
    document.getElementById('pagesScanned').textContent = stats.pagesScanned || 0;
  }

  async updateRedAlerts() {
    try {
      // Get alerts from storage (set by content script)
      const data = await chrome.storage.local.get(['redAlerts']);
      const alerts = data.redAlerts || [];

      const container = document.getElementById('redAlertsContainer');
      const noAlerts = document.getElementById('noAlerts');
      const alertsList = document.getElementById('alertsList');

      if (alerts.length === 0) {
        noAlerts.style.display = 'block';
        alertsList.innerHTML = '';
      } else {
        noAlerts.style.display = 'none';
        alertsList.innerHTML = alerts.map((alert, index) => `
          <div class="alert-item">
            <div class="alert-text">${this.escapeHtml(alert.text)}${alert.text.length >= 200 ? '...' : ''}</div>
            <div class="alert-reason">⚠️ ${this.escapeHtml(alert.reason)}</div>
            <div class="alert-meta">Detected by: ${alert.method === 'rule' ? 'Rule-based' : 'AI'}</div>
          </div>
        `).join('');
      }
    } catch (error) {
      console.error('Error updating red alerts:', error);
    }
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize popup
new PopupController();

