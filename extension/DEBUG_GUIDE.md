# 🔊 Meet Translator - Enhanced Debug Guide

## How to Debug Translation Issues

### 1. **Quick Debug Test Page**
**NEW**: Open `debug-test.html` in your browser for comprehensive testing:
1. Navigate to the extension folder
2. Open `debug-test.html` in Chrome
3. Run all tests to identify specific issues
4. Export logs for detailed analysis

### 2. **Open Browser Console**
- Press `F12` or `Ctrl+Shift+I` (Chrome DevTools)
- Go to the **Console** tab
- Look for messages starting with `🔊 Meet Translator:`

### 3. **Enhanced Debugging Features**

#### **New Debug Information Available:**
- **Browser Compatibility Check**: Detailed browser support analysis
- **Microphone Diagnostics**: Audio device and permission status
- **Speech Recognition Testing**: Real-time speech API testing
- **Translation API Monitoring**: API response time and error analysis
- **Extension Communication**: Content script and background script status

### 4. **Step-by-Step Debugging Process**

#### **Step 1: Check Extension Loading**
1. Go to `chrome://extensions/`
2. Make sure "Meet Translator" is enabled
3. Check for any error badges on the extension
4. **NEW**: Look for detailed manifest and permission logs

#### **Step 2: Check Background Script**
1. Go to `chrome://extensions/`
2. Click "Service worker" link next to the extension
3. Look for these enhanced logs:
   ```
   🔊 Meet Translator: Background script starting...
   🔊 Meet Translator: Service worker info: {registration: {...}, chrome: {...}}
   🔊 Meet Translator: Extension installed/updated
   🔊 Meet Translator: Manifest info: {name: "...", permissions: [...]}
   🔊 Meet Translator: Background script fully loaded and ready
   ```

#### **Step 3: Test on Google Meet**
1. Open [meet.google.com](https://meet.google.com)
2. Join or start a meeting
3. Open console (F12) and look for enhanced logs:
   ```
   🔊 Meet Translator: Content script starting...
   🔊 Meet Translator: Browser info: {userAgent: "...", language: "..."}
   🔊 Meet Translator: Page info: {url: "...", title: "...", domain: "..."}
   🔊 Meet Translator: Google Meet page loaded
   🔊 Meet Translator: Content script fully loaded and ready
   ```

#### **Step 4: Check Button Creation**
Look for these enhanced logs in the console:
```
🔊 Meet Translator: Adding control button to Google Meet interface...
🔊 Meet Translator: Current DOM state: {title: "...", bodyChildren: 10, hasMainContent: true}
🔊 Meet Translator: Selector "div[role="toolbar"]" found 3 elements
🔊 Meet Translator: Element check: {selector: "...", hasButtons: true, isVisible: true}
🔊 Meet Translator: Selected toolbar element: [object HTMLDivElement]
🔊 Meet Translator: Translator button successfully added to toolbar
```

**If button not found:**
```
🔊 Meet Translator: No toolbar found, creating floating button
🔊 Meet Translator: Floating translator button created and added to DOM
```

#### **Step 5: Test Translation Start**
1. Click the 🔊 button (either in toolbar or floating)
2. Look for these enhanced logs:
   ```
   🔊 Meet Translator: Toggle translation clicked
   🔊 Meet Translator: Current state before start: {isRecording: false, recognitionExists: true}
   🔊 Meet Translator: Starting translation...
   🔊 Meet Translator: Requesting microphone permission...
   🔊 Meet Translator: Navigator.mediaDevices: true
   🔊 Meet Translator: getUserMedia available: true
   🔊 Meet Translator: Microphone permission granted
   🔊 Meet Translator: Stream details: {id: "...", active: true, audioTracks: 1}
   🔊 Meet Translator: Audio track 0: {label: "Default", enabled: true, readyState: "live"}
   🔊 Meet Translator: Speech recognition start() called successfully
   🔊 Meet Translator: Translation overlay made visible
   🔊 Meet Translator: Translation started successfully
   ```

#### **Step 6: Test Speech Recognition**
1. Speak clearly in English
2. Look for these logs:
   ```
   🔊 Meet Translator: Speech recognition result received
   🔊 Meet Translator: Result 0: "hello world" (confidence: 0.9, final: true)
   🔊 Meet Translator: Final transcript ready for translation: hello world
   ```

#### **Step 7: Test Translation API**
When speech is detected, look for enhanced API logs:
```
🔊 Meet Translator: Starting translation for text: hello world
🔊 Meet Translator: Text length: 11 characters
🔊 Meet Translator: Network online status: true
🔊 Meet Translator: Making API request...
🔊 Meet Translator: API request completed in: 245.67 ms
🔊 Meet Translator: API response status: 200
🔊 Meet Translator: API response ok: true
🔊 Meet Translator: Raw API response: {"responseData":{"translatedText":"नमस्ते दुनिया"...
🔊 Meet Translator: Parsed translation API response data: {responseStatus: 200, responseData: {...}}
🔊 Meet Translator: Translation successful: नमस्ते दुनिया
🔊 Meet Translator: Translation quality match: 0.85
```

### 5. **Common Issues and Enhanced Solutions**

#### **Issue: No Console Logs at All**
- **Solution**: Extension not loaded properly
- **Fix**: Go to `chrome://extensions/`, disable and re-enable the extension

#### **Issue: "Content script not loaded" Error**
- **Solution**: Script injection failed
- **Fix**: Refresh the Google Meet page and try again

#### **Issue: "Microphone permission denied"**
- **Solution**: Browser blocked microphone access
- **Enhanced Diagnostics**: Look for specific error details in logs:
  - `NotAllowedError`: Permission denied - check browser settings
  - `NotFoundError`: No microphone detected - connect audio device
  - `NotReadableError`: Microphone in use by another app
  - `SecurityError`: HTTPS required or security policy issue
- **Fix**: 
  1. Click the lock icon in address bar
  2. Set Microphone to "Allow"
  3. Refresh page and try again
  4. **NEW**: Use debug-test.html to isolate microphone issues

#### **Issue: "Speech recognition not supported"**
- **Solution**: Browser doesn't support Web Speech API
- **Fix**: Use Chrome or Edge browser (Firefox not supported)

#### **Issue: Speech Recognition Starts but No Results**
- **Solution**: Microphone not working or too quiet
- **Fix**: 
  1. Check microphone is working in other apps
  2. Speak louder and clearer
  3. Check microphone permissions

#### **Issue: Translation API Errors**
- **Solution**: Network or API issues
- **Enhanced Diagnostics**: Check detailed API logs for:
  - HTTP status codes and response times
  - Network connectivity status
  - API response parsing errors
  - Rate limiting indicators
- **Fix**: 
  1. Check internet connection
  2. Try again in a few minutes (API rate limiting)
  3. Extension will fall back to simple word mapping
  4. **NEW**: Use debug-test.html to test API directly

#### **Issue: Button Not Appearing**
- **Solution**: Google Meet UI changed or selector not working
- **Fix**: Extension creates floating button as backup - look for it in bottom-right corner

### 6. **Enhanced Test Pages**
Use the included test pages to isolate issues:

#### **debug-test.html (NEW)**
1. Open `debug-test.html` in Chrome
2. Run comprehensive tests:
   - Browser compatibility check
   - Microphone access and audio stream testing
   - Speech recognition functionality
   - Translation API testing
   - Extension integration testing
3. Export detailed logs for analysis

#### **test-page.html (Original)**
1. Open `test-page.html` in browser
2. Test basic functionality
3. Helps identify Google Meet vs. core functionality issues

### 7. **Enhanced Verbose Logging**
All logs are now significantly enhanced with the 🔊 prefix:
- **Browser Environment**: User agent, capabilities, permissions
- **Microphone Details**: Device info, stream properties, audio levels
- **Speech Recognition**: API availability, configuration, real-time results
- **Translation API**: Request/response timing, error details, fallback status
- **Extension Integration**: Manifest info, content script status, communication logs

Watch the console while using the extension to see exactly where it fails with detailed context.

### 8. **Report Issues**
When reporting issues, please include:
1. Browser version and user agent
2. Operating system and platform details
3. Full console logs from the debugging session
4. Steps to reproduce the issue
5. **NEW**: Results from debug-test.html
6. **NEW**: Exported log files from the debug page
7. **NEW**: Specific error codes and detailed error messages

---

## Enhanced Troubleshooting Checklist

### **Basic Checks**
- [ ] Extension enabled in `chrome://extensions/`
- [ ] Using Chrome/Edge browser (not Firefox)
- [ ] On `meet.google.com` page
- [ ] Microphone permission granted
- [ ] Console shows content script loaded
- [ ] Button visible (toolbar or floating)
- [ ] Speech recognition starts when clicked
- [ ] Speaking clearly in English
- [ ] Internet connection working
- [ ] No other extensions interfering

### **NEW: Enhanced Diagnostic Checks**
- [ ] Run debug-test.html for comprehensive testing
- [ ] Check browser compatibility scores
- [ ] Verify microphone audio stream is active
- [ ] Test translation API directly
- [ ] Confirm extension communication working
- [ ] Review detailed error logs with specific error codes
- [ ] Check for HTTPS/security policy issues
- [ ] Verify webNavigation permission is granted

### **Advanced Debugging**
- [ ] Export and analyze detailed logs
- [ ] Test in incognito mode
- [ ] Disable other extensions temporarily
- [ ] Check for Chrome policy restrictions
- [ ] Test with different microphone devices
- [ ] Verify network connectivity and proxy settings

---

**Most Common Fix**: Refresh the Google Meet page and try again!
**NEW Enhanced Fix**: Use debug-test.html to identify the specific failing component!
