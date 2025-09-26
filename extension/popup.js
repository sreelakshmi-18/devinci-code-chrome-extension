// popup.js - Controls for the extension popup
console.log('🔊 Meet Translator: Popup script starting...');

document.addEventListener('DOMContentLoaded', function() {
    console.log('🔊 Meet Translator: Popup DOM loaded');
    console.log('🔊 Meet Translator: Popup environment:', {
      chrome: {
        runtime: !!chrome.runtime,
        tabs: !!chrome.tabs,
        scripting: !!chrome.scripting
      },
      document: {
        readyState: document.readyState,
        URL: document.URL,
        title: document.title
      },
      window: {
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight
      }
    });
    
    const toggleBtn = document.getElementById('toggle-btn');
    const statusEl = document.getElementById('status');
    const statusText = document.getElementById('status-text');
    const settingsBtn = document.getElementById('settings-btn');
    const languagePairSelect = document.getElementById('language-pair');
    
    console.log('🔊 Meet Translator: Popup elements found:', {
      toggleBtn: !!toggleBtn,
      statusEl: !!statusEl,
      statusText: !!statusText,
      settingsBtn: !!settingsBtn,
      languagePairSelect: !!languagePairSelect
    });
    
    if (!toggleBtn || !statusEl || !statusText || !settingsBtn || !languagePairSelect) {
      console.error('🔊 Meet Translator: Missing popup elements!');
      return;
    }
    
    // Load saved language preference
    loadLanguagePreference();
    
    // Check current status
    console.log('🔊 Meet Translator: Checking initial translation status...');
    checkTranslationStatus();
    
    toggleBtn.addEventListener('click', async function() {
      console.log('🔊 Meet Translator: Toggle button clicked');
      console.log('🔊 Meet Translator: Button state before click:', {
        textContent: toggleBtn.textContent,
        className: toggleBtn.className,
        disabled: toggleBtn.disabled
      });
      
      try {
        console.log('🔊 Meet Translator: Querying active tab...');
        const tabs = await chrome.tabs.query({active: true, currentWindow: true});
        console.log('🔊 Meet Translator: Query returned', tabs.length, 'tabs');
        const popupContainer=document.getElementById("popup-container")
        if(popupContainer)popupContainer.style.display="none";
        
        if (tabs.length === 0) {
          console.error('🔊 Meet Translator: No active tab found');
          showError('No active tab found');
          return;
        }
        
        const tab = tabs[0];
        console.log('🔊 Meet Translator: Active tab:', {
          id: tab.id,
          url: tab.url,
          title: tab.title,
          windowId: tab.windowId,
          active: tab.active,
          status: tab.status,
          discarded: tab.discarded
        });
        
        if (!tab.url.includes('meet.google.com')) {
          console.warn('🔊 Meet Translator: Not on Google Meet page');
          showError('Please open Google Meet first.');
          return;
        }
        
        console.log('🔊 Meet Translator: On Google Meet page, proceeding...');
        
        // First, check if content script is already loaded
        console.log('🔊 Meet Translator: Checking if content script is loaded...');
        try {
          const response = await new Promise((resolve, reject) => {
            chrome.tabs.sendMessage(tab.id, {action: 'getStatus'}, (response) => {
              if (chrome.runtime.lastError) {
                console.log('🔊 Meet Translator: Content script not loaded:', chrome.runtime.lastError.message);
                reject(chrome.runtime.lastError);
              } else {
                console.log('🔊 Meet Translator: Content script status response:', response);
                resolve(response);
              }
            });
          });
          
          console.log('🔊 Meet Translator: Content script is loaded, sending toggle command...');
          // Content script is already loaded, just toggle
          const languagePair = languagePairSelect.value;
          chrome.tabs.sendMessage(tab.id, {action: 'toggle', languagePair: languagePair}, function(response) {
            console.log('🔊 Meet Translator: Toggle response:', response);
            if (response) {
              updateStatus(response.isActive || false);
            } else {
              console.warn('🔊 Meet Translator: No response from toggle command');
            }
          });
          
        } catch (error) {
          // Content script not loaded, inject it
          console.log('🔊 Meet Translator: Content script not loaded, injecting...');
          try {
            await chrome.scripting.executeScript({
              target: {tabId: tab.id},
              files: ['content.js']
            });
            console.log('🔊 Meet Translator: Content script injected successfully');
            
            // Wait for script to initialize, then toggle
            console.log('🔊 Meet Translator: Waiting 1s for content script to initialize...');
            setTimeout(() => {
              console.log('🔊 Meet Translator: Sending toggle command to newly injected script...');
              const languagePair = languagePairSelect.value;
              chrome.tabs.sendMessage(tab.id, {action: 'toggle', languagePair: languagePair}, function(response) {
                if (chrome.runtime.lastError) {
                  console.error('🔊 Meet Translator: Message error after injection:', chrome.runtime.lastError);
                  showError('Content script not ready. Please wait a moment and try again.');
                } else if (response) {
                  console.log('🔊 Meet Translator: Toggle successful after injection:', response);
                  updateStatus(response.isActive || false);
                } else {
                  console.error('🔊 Meet Translator: No response from content script after injection');
                  showError('No response from content script. Try refreshing the page.');
                }
              });
            }, 1000);
            
          } catch (injectionError) {
            console.error('🔊 Meet Translator: Injection failed:', injectionError);
            showError('Failed to load translator. Try refreshing the page.');
          }
        }
        
      } catch (error) {
        console.error('🔊 Meet Translator: Toggle error:', error);
        console.error('🔊 Meet Translator: Error stack:', error.stack);
        showError('Error: ' + error.message);
      }
    });
    
    settingsBtn.addEventListener('click', function() {
      console.log('🔊 Meet Translator: Settings button clicked');
      toggleSettingsPanel();
    });

    languagePairSelect.addEventListener('change', function() {
      console.log('🔊 Meet Translator: Language pair changed to:', languagePairSelect.value);
      saveLanguagePreference(languagePairSelect.value);
    });

    // Settings panel functionality
    function toggleSettingsPanel() {
      const settingsPanel = document.getElementById('settings-panel');
      const isVisible = settingsPanel.style.display !== 'none';
      
      if (isVisible) {
        settingsPanel.style.display = 'none';
      } else {
        settingsPanel.style.display = 'block';
        loadCurrentSettings();
      }
    }

    // Load language preference from storage
    async function loadLanguagePreference() {
      try {
        const result = await chrome.storage.sync.get(['languagePair']);
        const savedLanguagePair = result.languagePair || 'en-to-hi';
        languagePairSelect.value = savedLanguagePair;
        console.log('🔊 Meet Translator: Loaded language preference:', savedLanguagePair);
      } catch (error) {
        console.error('🔊 Meet Translator: Error loading language preference:', error);
      }
    }

    // Save language preference to storage
    async function saveLanguagePreference(languagePair) {
      try {
        await chrome.storage.sync.set({ languagePair: languagePair });
        console.log('🔊 Meet Translator: Language preference saved:', languagePair);
      } catch (error) {
        console.error('🔊 Meet Translator: Error saving language preference:', error);
      }
    }

    // Load current API key from storage
    async function loadCurrentSettings() {
      try {
        const result = await chrome.storage.sync.get(['openaiApiKey']);
        const apiKeyInput = document.getElementById('openai-api-key');
        if (result.openaiApiKey) {
          apiKeyInput.value = result.openaiApiKey;
        }
      } catch (error) {
        console.error('🔊 Meet Translator: Error loading settings:', error);
      }
    }

    // Save settings button
    document.getElementById('save-settings').addEventListener('click', async function() {
      const apiKey = document.getElementById('openai-api-key').value.trim();
      
      if (!apiKey) {
        alert('Please enter your OpenAI API key');
        return;
      }

      if (!apiKey.startsWith('sk-')) {
        alert('Invalid API key format. OpenAI API keys start with "sk-"');
        return;
      }

      try {
        await chrome.storage.sync.set({ openaiApiKey: apiKey });
        console.log('🔊 Meet Translator: API key saved successfully');
        alert('Settings saved successfully!');
        toggleSettingsPanel();
      } catch (error) {
        console.error('🔊 Meet Translator: Error saving settings:', error);
        alert('Error saving settings: ' + error.message);
      }
    });

    // Cancel settings button
    document.getElementById('cancel-settings').addEventListener('click', function() {
      toggleSettingsPanel();
    });
    
    function checkTranslationStatus() {
      console.log('🔊 Meet Translator: Checking translation status...');
      
      chrome.tabs.query({active: true, currentWindow: true}, async function(tabs) {
        const tab = tabs[0];
        
        console.log('🔊 Meet Translator: Status check for tab:', {
          id: tab.id,
          url: tab.url,
          title: tab.title
        });
        
        if (!tab.url.includes('meet.google.com')) {
          console.log('🔊 Meet Translator: Not on Google Meet page, setting inactive status');
          updateStatus(false);
          statusText.textContent = 'Open Google Meet';
          return;
        }
        
        console.log('🔊 Meet Translator: On Google Meet page, checking content script...');
        
        // Try to inject content script first
        try {
          console.log('🔊 Meet Translator: Attempting to inject content script...');
          await chrome.scripting.executeScript({
            target: {tabId: tab.id},
            files: ['content.js']
          });
          console.log('🔊 Meet Translator: Content script injection completed');
        } catch (error) {
          console.log('🔊 Meet Translator: Content script already injected or injection failed:', error.message);
        }
        
        // Check status after a brief delay
        console.log('🔊 Meet Translator: Waiting 300ms before status check...');
        setTimeout(() => {
          console.log('🔊 Meet Translator: Requesting status from content script...');
          chrome.tabs.sendMessage(tab.id, {action: 'getStatus'}, function(response) {
            if (chrome.runtime.lastError) {
              console.log('🔊 Meet Translator: Status check error:', chrome.runtime.lastError);
              updateStatus(false);
            } else {
              console.log('🔊 Meet Translator: Status check response:', response);
              updateStatus(response?.isActive || false);
            }
          });
        }, 300);
      });
    }
    
    function updateStatus(isActive) {
      console.log('🔊 Meet Translator: Updating popup status to:', isActive);
      
      if (isActive) {
        statusEl.className = 'status active';
        statusText.textContent = 'Active';
        toggleBtn.textContent = 'Stop Translation';
        toggleBtn.className = 'secondary-btn';
        console.log('🔊 Meet Translator: Popup UI updated to active state');
      } else {
        statusEl.className = 'status inactive';
        statusText.textContent = 'Inactive';
        toggleBtn.textContent = 'Start Translation';
        toggleBtn.className = 'primary-btn';
        console.log('🔊 Meet Translator: Popup UI updated to inactive state');
      }
    }
    
    function showError(message) {
      console.log('🔊 Meet Translator: Showing error in popup:', message);
      
      const errorDiv = document.createElement('div');
      errorDiv.style.cssText = `
        background: #fce8e6;
        color: #d93025;
        padding: 8px 12px;
        border-radius: 4px;
        margin-top: 10px;
        font-size: 12px;
        border: 1px solid #fad2cf;
      `;
      errorDiv.textContent = message;
      document.body.appendChild(errorDiv);
      
      setTimeout(() => {
        console.log('🔊 Meet Translator: Removing error message from popup');
        errorDiv.remove();
      }, 3000);
    }
  });