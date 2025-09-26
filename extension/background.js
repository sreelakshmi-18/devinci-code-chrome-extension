// background.js - Service worker for the extension
console.log('🔊 Meet Translator: Background script starting...');
console.log('🔊 Meet Translator: Service worker info:', {
  registration: self.registration ? {
    scope: self.registration.scope,
    updateViaCache: self.registration.updateViaCache
  } : 'No registration',
  chrome: {
    runtime: !!chrome.runtime,
    tabs: !!chrome.tabs,
    scripting: !!chrome.scripting,
    webNavigation: !!chrome.webNavigation
  }
});

chrome.runtime.onInstalled.addListener((details) => {
    console.log('🔊 Meet Translator: Extension installed/updated');
    console.log('🔊 Meet Translator: Install details:', {
      reason: details.reason,
      previousVersion: details.previousVersion,
      id: details.id,
      temporary: details.temporary
    });
    
    // Log manifest details
    const manifest = chrome.runtime.getManifest();
    console.log('🔊 Meet Translator: Manifest info:', {
      name: manifest.name,
      version: manifest.version,
      manifestVersion: manifest.manifest_version,
      permissions: manifest.permissions,
      hostPermissions: manifest.host_permissions
    });
  });
  
  // Handle messages from content script and popup
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('🔊 Meet Translator: Background received message:', request);
    console.log('🔊 Meet Translator: Message sender:', sender);
    
    if (request.action === 'translate') {
      console.log('🔊 Meet Translator: Processing translation request for:', request.text);
      // Handle translation requests if needed
      translateText(request.text, request.languagePair || 'en-to-hi')
        .then(translation => {
          console.log('🔊 Meet Translator: Background translation successful:', translation);
          sendResponse({success: true, translation});
        })
        .catch(error => {
          console.error('🔊 Meet Translator: Background translation failed:', error);
          sendResponse({success: false, error: error.message});
        });
      return true; // Indicates async response
    } else {
      console.warn('🔊 Meet Translator: Unknown message action in background:', request.action);
    }
  });
  
  // Translation function using OpenAI (backup for content script)
  async function translateText(text, languagePair = 'en-to-hi') {
    console.log('🔊 Meet Translator: Background OpenAI translateText called with:', text, languagePair);
    
    try {
      // Hardcoded OpenAI API key
      const apiKey = 'test';
      
      console.log('🔊 Meet Translator: Background making OpenAI API request...');
      
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: getSystemPrompt(languagePair)
            },
            {
              role: 'user',
              content: getUserPrompt(text, languagePair)
            }
          ],
          max_tokens: 500,
          temperature: 0.3
        }),
        signal: AbortSignal.timeout(15000) // 15 second timeout
      });
      
      console.log('🔊 Meet Translator: Background OpenAI API response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('🔊 Meet Translator: Background OpenAI API error:', errorText);
        throw new Error(`OpenAI API error: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('🔊 Meet Translator: Background OpenAI API response data:', data);
      
      if (data.choices && data.choices.length > 0) {
        const translation = data.choices[0].message.content.trim();
        console.log('🔊 Meet Translator: Background OpenAI translation successful:', translation);
        return translation;
      } else {
        throw new Error('No translation received from OpenAI API');
      }
    } catch (error) {
      console.error('🔊 Meet Translator: Background OpenAI translation error:', error);
      throw error;
    }
  }

  // Helper function to get system prompt based on language pair
  function getSystemPrompt(languagePair) {
    switch (languagePair) {
      case 'en-to-hi':
        return 'You are a professional translator. Translate the given English text to Hindi. Return only the Hindi translation, no explanations or additional text.';
      case 'hi-to-en':
        return 'You are a professional translator. Translate the given Hindi text to English. Return only the English translation, no explanations or additional text.';
      default:
        return 'You are a professional translator. Translate the given text to the target language. Return only the translation, no explanations or additional text.';
    }
  }

  // Helper function to get user prompt based on language pair
  function getUserPrompt(text, languagePair) {
    switch (languagePair) {
      case 'en-to-hi':
        return `Translate this English text to Hindi: "${text}"`;
      case 'hi-to-en':
        return `Translate this Hindi text to English: "${text}"`;
      default:
        return `Translate this text: "${text}"`;
    }
  }
  
  // Handle extension icon click to open popup
  chrome.action.onClicked.addListener((tab) => {
    console.log('🔊 Meet Translator: Extension icon clicked for tab:', tab.id);
    // This will open the popup automatically
  });
  
  // Auto-inject content script when Google Meet pages load
  chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    console.log('🔊 Meet Translator: Tab updated:', {
      tabId,
      status: changeInfo.status,
      url: tab.url,
      title: tab.title,
      changeInfo: changeInfo
    });
    
    if (changeInfo.status === 'complete' && tab.url && tab.url.includes('meet.google.com')) {
      console.log('🔊 Meet Translator: Google Meet page loaded, tab:', tabId, 'URL:', tab.url);
      console.log('🔊 Meet Translator: Tab details:', {
        id: tab.id,
        windowId: tab.windowId,
        active: tab.active,
        pinned: tab.pinned,
        status: tab.status,
        discarded: tab.discarded
      });
      
      try {
        // Check if content script is already loaded by trying to send a message
        console.log('🔊 Meet Translator: Checking if content script is loaded for tab:', tabId);
        const messagePromise = new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('Message timeout'));
          }, 1000);
          
          chrome.tabs.sendMessage(tabId, {action: 'getStatus'}, function(response) {
            clearTimeout(timeout);
            if (chrome.runtime.lastError) {
              reject(chrome.runtime.lastError);
            } else {
              resolve(response);
            }
          });
        });
        
        try {
          const response = await messagePromise;
          console.log('🔊 Meet Translator: Content script already loaded for tab:', tabId, 'Response:', response);
        } catch (messageError) {
          console.log('🔊 Meet Translator: Content script not loaded, auto-injecting for tab:', tabId);
          console.log('🔊 Meet Translator: Message error:', messageError);
          
          // Content script not loaded, inject it
          try {
            await chrome.scripting.executeScript({
              target: {tabId: tabId},
              files: ['content.js']
            });
            console.log('🔊 Meet Translator: Content script auto-injected successfully for tab:', tabId);
          } catch (injectionError) {
            console.error('🔊 Meet Translator: Auto-injection failed for tab:', tabId, {
              error: injectionError.message,
              stack: injectionError.stack
            });
          }
        }
      } catch (err) {
        console.error('🔊 Meet Translator: Auto-injection check failed for tab:', tabId, {
          error: err.message,
          stack: err.stack
        });
      }
    }
  });
  
  // Inject CSS when content script loads
  chrome.webNavigation?.onDOMContentLoaded?.addListener(async (details) => {
    if (details.url.includes('meet.google.com')) {
      console.log('🔊 Meet Translator: DOM loaded for Google Meet page, injecting CSS for tab:', details.tabId);
      
      try {
        await chrome.scripting.insertCSS({
          target: {tabId: details.tabId},
          files: ['styles.css']
        });
        console.log('🔊 Meet Translator: CSS injected successfully for tab:', details.tabId);
      } catch (err) {
        console.error('🔊 Meet Translator: CSS injection error for tab:', details.tabId, err.message);
      }
    }
  });
  
  console.log('🔊 Meet Translator: Background script fully loaded and ready');