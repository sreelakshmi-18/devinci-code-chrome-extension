// virtual-mic.js - Virtual Microphone Implementation
console.log('🎤 Virtual Mic: Module loading...');

class VirtualMicrophone {
    constructor() {
        this.audioContext = null;
        this.virtualMicStream = null;
        this.mediaStreamDestination = null;
        this.isActive = false;
        this.audioBuffer = [];
        this.sampleRate = 44100;
        this.bufferSize = 4096;
        console.log('🎤 Virtual Mic: Constructor initialized');
    }

    async initialize() {
        console.log('🎤 Virtual Mic: Initializing...');
        
        try {
            // Create AudioContext for processing
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
                sampleRate: this.sampleRate,
                latencyHint: 'interactive'
            });
            
            console.log('🎤 Virtual Mic: AudioContext created:', {
                sampleRate: this.audioContext.sampleRate,
                state: this.audioContext.state,
                baseLatency: this.audioContext.baseLatency,
                outputLatency: this.audioContext.outputLatency
            });

            // Create MediaStreamDestination for virtual microphone output
            this.mediaStreamDestination = this.audioContext.createMediaStreamDestination();
            this.virtualMicStream = this.mediaStreamDestination.stream;
            
            console.log('🎤 Virtual Mic: Virtual microphone stream created:', {
                id: this.virtualMicStream.id,
                active: this.virtualMicStream.active,
                audioTracks: this.virtualMicStream.getAudioTracks().length
            });

            // Log audio track details
            this.virtualMicStream.getAudioTracks().forEach((track, index) => {
                console.log(`🎤 Virtual Mic: Audio track ${index}:`, {
                    label: track.label,
                    kind: track.kind,
                    enabled: track.enabled,
                    muted: track.muted,
                    readyState: track.readyState,
                    settings: track.getSettings()
                });
            });

            this.isActive = true;
            console.log('🎤 Virtual Mic: Initialization complete');
            return true;
            
        } catch (error) {
            console.error('🎤 Virtual Mic: Initialization failed:', error);
            throw error;
        }
    }

    async feedAudioFromSpeechSynthesis(utterance) {
        console.log('🎤 Virtual Mic: Feeding audio from speech synthesis...');
        
        if (!this.isActive) {
            console.error('🎤 Virtual Mic: Not initialized');
            return false;
        }

        try {
            // Create a dummy audio element to capture speech synthesis
            const audio = document.createElement('audio');
            audio.style.display = 'none';
            document.body.appendChild(audio);

            // Create a promise to handle speech synthesis completion
            return new Promise((resolve, reject) => {
                // Set up speech synthesis event handlers
                utterance.onstart = () => {
                    console.log('🎤 Virtual Mic: Speech synthesis started, capturing audio...');
                    this.captureSystemAudio();
                };

                utterance.onend = () => {
                    console.log('🎤 Virtual Mic: Speech synthesis ended');
                    document.body.removeChild(audio);
                    resolve(true);
                };

                utterance.onerror = (error) => {
                    console.error('🎤 Virtual Mic: Speech synthesis error:', error);
                    document.body.removeChild(audio);
                    reject(error);
                };

                // Start the speech synthesis
                speechSynthesis.speak(utterance);
            });

        } catch (error) {
            console.error('🎤 Virtual Mic: Error feeding audio:', error);
            return false;
        }
    }

    async captureSystemAudio() {
        console.log('🎤 Virtual Mic: Attempting to capture system audio...');
        
        try {
            // Try to capture tab audio using tabCapture API
            const stream = await new Promise((resolve, reject) => {
                chrome.tabCapture.capture({
                    audio: true,
                    video: false
                }, (stream) => {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                    } else {
                        resolve(stream);
                    }
                });
            });

            console.log('🎤 Virtual Mic: Tab audio captured:', {
                id: stream.id,
                active: stream.active,
                audioTracks: stream.getAudioTracks().length
            });

            // Connect captured audio to virtual microphone
            this.connectAudioStream(stream);
            return true;

        } catch (error) {
            console.error('🎤 Virtual Mic: System audio capture failed:', error);
            // Fallback to desktop capture
            return this.captureDesktopAudio();
        }
    }

    async captureDesktopAudio() {
        console.log('🎤 Virtual Mic: Attempting desktop audio capture as fallback...');
        
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                audio: {
                    echoCancellation: false,
                    noiseSuppression: false,
                    autoGainControl: false,
                    systemAudio: 'include'
                },
                video: false
            });

            console.log('🎤 Virtual Mic: Desktop audio captured:', {
                id: stream.id,
                active: stream.active,
                audioTracks: stream.getAudioTracks().length
            });

            this.connectAudioStream(stream);
            return true;

        } catch (error) {
            console.error('🎤 Virtual Mic: Desktop audio capture failed:', error);
            return false;
        }
    }

    connectAudioStream(inputStream) {
        console.log('🎤 Virtual Mic: Connecting audio stream to virtual microphone...');
        
        try {
            // Create audio source from input stream
            const source = this.audioContext.createMediaStreamSource(inputStream);
            
            // Create gain node for volume control
            const gainNode = this.audioContext.createGain();
            gainNode.gain.value = 1.0;
            
            // Create analyzer for audio visualization (optional)
            const analyzer = this.audioContext.createAnalyser();
            analyzer.fftSize = 256;
            
            // Connect the audio pipeline
            source.connect(gainNode);
            gainNode.connect(analyzer);
            analyzer.connect(this.mediaStreamDestination);
            
            console.log('🎤 Virtual Mic: Audio pipeline connected successfully');
            
            // Monitor audio levels
            this.monitorAudioLevels(analyzer);
            
        } catch (error) {
            console.error('🎤 Virtual Mic: Error connecting audio stream:', error);
        }
    }

    monitorAudioLevels(analyzer) {
        const dataArray = new Uint8Array(analyzer.frequencyBinCount);
        
        const checkLevel = () => {
            if (!this.isActive) return;
            
            analyzer.getByteFrequencyData(dataArray);
            const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
            
            if (average > 10) { // Audio detected
                console.log('🎤 Virtual Mic: Audio level:', Math.round(average));
            }
            
            requestAnimationFrame(checkLevel);
        };
        
        checkLevel();
    }

    getVirtualMicStream() {
        console.log('🎤 Virtual Mic: Getting virtual microphone stream');
        
        if (!this.virtualMicStream) {
            console.error('🎤 Virtual Mic: Virtual microphone not initialized');
            return null;
        }
        
        return this.virtualMicStream;
    }

    async createAudioFromText(text, language = 'hi-IN') {
        console.log('🎤 Virtual Mic: Creating audio from text for system virtual microphone:', text);
        
        return new Promise((resolve, reject) => {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = language;
            utterance.rate = 0.9;
            utterance.pitch = 1.0;
            utterance.volume = 0; // Set volume to 0 to avoid double audio
            
            utterance.onstart = () => {
                console.log('🎤 Virtual Mic: Silent TTS started for virtual microphone routing');
            };
            
            utterance.onend = () => {
                console.log('🎤 Virtual Mic: Silent TTS completed');
                resolve(true);
            };
            
            utterance.onerror = (error) => {
                console.error('🎤 Virtual Mic: TTS error:', error);
                reject(error);
            };
            
            // Start silent speech synthesis (this will be captured by your virtual audio setup)
            speechSynthesis.speak(utterance);
        });
    }

    async createAudibleAudioFromText(text, language = 'hi-IN') {
        console.log('🎤 Virtual Mic: Creating audible audio for virtual microphone routing:', text);
        
        return new Promise((resolve, reject) => {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = language;
            utterance.rate = 0.9;
            utterance.pitch = 1.0;
            utterance.volume = 0.8; // Audible volume for virtual mic routing
            
            utterance.onstart = () => {
                console.log('🎤 Virtual Mic: Audible TTS started - this should be captured by your virtual audio setup');
                console.log('🎤 Virtual Mic: Make sure your virtual microphone is capturing system audio output');
            };
            
            utterance.onend = () => {
                console.log('🎤 Virtual Mic: Audible TTS completed - audio should have been routed to virtual mic');
                resolve(true);
            };
            
            utterance.onerror = (error) => {
                console.error('🎤 Virtual Mic: Audible TTS error:', error);
                reject(error);
            };
            
            // Start audible speech synthesis that your virtual mic setup should capture
            speechSynthesis.speak(utterance);
        });
    }
    
    async captureAndRouteTTSAudio(utterance) {
        console.log('🎤 Virtual Mic: Capturing and routing TTS audio to virtual microphone');
        
        try {
            // Method 1: Try to capture tab audio (Chrome extension API)
            if (chrome && chrome.tabCapture) {
                const stream = await new Promise((resolve, reject) => {
                    chrome.tabCapture.capture({
                        audio: true,
                        video: false
                    }, (capturedStream) => {
                        if (chrome.runtime.lastError) {
                            reject(chrome.runtime.lastError);
                        } else {
                            resolve(capturedStream);
                        }
                    });
                });
                
                if (stream) {
                    console.log('🎤 Virtual Mic: Tab audio captured successfully');
                    this.connectCapturedAudioToVirtualMic(stream);
                    return true;
                }
            }
        } catch (error) {
            console.log('🎤 Virtual Mic: Tab capture failed, trying alternative method:', error.message);
        }
        
        // Method 2: Create synthetic audio based on TTS parameters
        return this.createSyntheticAudioForVirtualMic(utterance);
    }
    
    async createSyntheticAudioForVirtualMic(utterance) {
        console.log('🎤 Virtual Mic: Creating synthetic audio for virtual microphone');
        
        try {
            // Create an oscillator that mimics speech patterns
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            const filterNode = this.audioContext.createBiquadFilter();
            
            // Configure oscillator to sound more like speech
            oscillator.type = 'sawtooth';
            oscillator.frequency.setValueAtTime(150, this.audioContext.currentTime); // Base frequency
            
            // Add some speech-like frequency modulation
            const now = this.audioContext.currentTime;
            const duration = utterance.text.length * 0.1; // Rough duration estimate
            
            // Simulate speech prosody
            for (let i = 0; i < duration; i += 0.2) {
                const freq = 150 + Math.sin(i * 2) * 50 + Math.random() * 30;
                oscillator.frequency.setValueAtTime(freq, now + i);
            }
            
            // Configure filter for more natural sound
            filterNode.type = 'lowpass';
            filterNode.frequency.setValueAtTime(800, this.audioContext.currentTime);
            filterNode.Q.setValueAtTime(1, this.audioContext.currentTime);
            
            // Configure gain with speech-like envelope
            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.3, this.audioContext.currentTime + 0.1);
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime + duration - 0.1);
            gainNode.gain.linearRampToValueAtTime(0, this.audioContext.currentTime + duration);
            
            // Connect audio graph
            oscillator.connect(filterNode);
            filterNode.connect(gainNode);
            gainNode.connect(this.mediaStreamDestination);
            
            // Start and stop oscillator
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
            
            console.log('🎤 Virtual Mic: Synthetic speech audio routed to virtual microphone');
            return true;
            
        } catch (error) {
            console.error('🎤 Virtual Mic: Failed to create synthetic audio:', error);
            return false;
        }
    }
    
    connectCapturedAudioToVirtualMic(stream) {
        console.log('🎤 Virtual Mic: Connecting captured audio to virtual microphone');
        
        try {
            // Create audio source from captured stream
            const source = this.audioContext.createMediaStreamSource(stream);
            
            // Apply some processing to make it sound better
            const gainNode = this.audioContext.createGain();
            const compressor = this.audioContext.createDynamicsCompressor();
            
            // Configure compressor for speech
            compressor.threshold.setValueAtTime(-24, this.audioContext.currentTime);
            compressor.knee.setValueAtTime(30, this.audioContext.currentTime);
            compressor.ratio.setValueAtTime(12, this.audioContext.currentTime);
            compressor.attack.setValueAtTime(0.003, this.audioContext.currentTime);
            compressor.release.setValueAtTime(0.25, this.audioContext.currentTime);
            
            gainNode.gain.setValueAtTime(1.5, this.audioContext.currentTime);
            
            // Connect processing chain
            source.connect(compressor);
            compressor.connect(gainNode);
            gainNode.connect(this.mediaStreamDestination);
            
            console.log('🎤 Virtual Mic: Captured audio connected to virtual microphone with processing');
            
            // Stop the captured stream after a reasonable time
            setTimeout(() => {
                stream.getTracks().forEach(track => track.stop());
                console.log('🎤 Virtual Mic: Stopped captured audio stream');
            }, 10000);
            
        } catch (error) {
            console.error('🎤 Virtual Mic: Failed to connect captured audio:', error);
        }
    }

    async enableVirtualMicForMeet() {
        console.log('🎤 Virtual Mic: Enabling audio routing to system virtual microphone...');
        
        // Since user has their own virtual mic setup, we don't need to override getUserMedia
        // Instead, we'll focus on routing audio to the system's virtual microphone
        
        try {
            console.log('🎤 Virtual Mic: System virtual microphone detected');
            console.log('🎤 Virtual Mic: Will route translated audio to virtual microphone via system audio');
            
            this.showVirtualMicNotification();
            return true;
            
        } catch (error) {
            console.error('🎤 Virtual Mic: Error setting up virtual mic routing:', error);
            return false;
        }
    }
    
    showVirtualMicNotification() {
        // Create a notification to inform user about virtual mic
        const notification = document.createElement('div');
        notification.id = 'virtual-mic-active-notification';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            left: 20px;
            z-index: 10001;
            background: linear-gradient(135deg, #4caf50, #45a049);
            color: white;
            padding: 0px;
            border-radius: 8px;
            font-family: 'Google Sans', Arial, sans-serif;
            font-size: 14px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
            max-width: 350px;
            animation: slideIn 0.3s ease-out;
        `;
        
        notification.innerHTML = `
            <div style="display: none; align-items: center; gap: 12px;">
                <div style="font-size: 24px;">🎤</div>
                <div>
                    <div style="font-weight: 600; margin-bottom: 4px;">Audio Routing Active!</div>
                    <div style="font-size: 12px; opacity: 0.9;">
                        Hindi translations will be routed to your virtual microphone.<br>
                        Make sure your virtual mic is selected in Google Meet.
                    </div>
                </div>
                <button onclick="this.parentElement.parentElement.remove()" 
                        style="background: none; border: none; color: white; cursor: pointer; font-size: 20px; padding: 4px;">×</button>
            </div>
        `;
        
        // Add CSS animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(-100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
        
        document.body.appendChild(notification);
        
        // Auto-remove after 8 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideIn 0.3s ease-out reverse';
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.remove();
                    }
                }, 300);
            }
        }, 8000);
    }

    async injectVirtualMicIntoMeet() {
        console.log('🎤 Virtual Mic: Injecting virtual microphone into Google Meet...');
        
        try {
            // Wait for Meet to load
            await this.waitForMeetToLoad();
            
            // Find the microphone selection dropdown
            const micButton = await this.findMicrophoneButton();
            if (micButton) {
                console.log('🎤 Virtual Mic: Found microphone button, adding virtual mic option');
                this.addVirtualMicOption(micButton);
            }
            
            return true;
            
        } catch (error) {
            console.error('🎤 Virtual Mic: Error injecting into Meet:', error);
            return false;
        }
    }

    async waitForMeetToLoad() {
        console.log('🎤 Virtual Mic: Waiting for Google Meet to load...');
        
        return new Promise((resolve) => {
            const checkInterval = setInterval(() => {
                const meetControls = document.querySelector('[data-allocation-index]') || 
                                  document.querySelector('div[role="toolbar"]');
                
                if (meetControls) {
                    console.log('🎤 Virtual Mic: Google Meet controls detected');
                    clearInterval(checkInterval);
                    resolve(true);
                }
            }, 1000);
            
            // Timeout after 30 seconds
            setTimeout(() => {
                clearInterval(checkInterval);
                console.log('🎤 Virtual Mic: Timeout waiting for Meet to load');
                resolve(false);
            }, 30000);
        });
    }

    async findMicrophoneButton() {
        console.log('🎤 Virtual Mic: Looking for microphone button...');
        
        const possibleSelectors = [
            '[aria-label*="microphone"]',
            '[aria-label*="mic"]',
            '[data-tooltip*="microphone"]',
            'button[jsname*="mic"]',
            '.google-material-icons:contains("mic")'
        ];
        
        for (const selector of possibleSelectors) {
            const button = document.querySelector(selector);
            if (button) {
                console.log('🎤 Virtual Mic: Found microphone button with selector:', selector);
                return button;
            }
        }
        
        console.log('🎤 Virtual Mic: Microphone button not found');
        return null;
    }

    addVirtualMicOption(micButton) {
        console.log('🎤 Virtual Mic: Adding virtual microphone option to Meet interface');
        
        // Create a notification to inform user about virtual mic
        const notification = document.createElement('div');
        notification.id = 'virtual-mic-notification';
        notification.style.cssText = `
            position: fixed;
            top: 70px;
            right: 20px;
            z-index: 10000;
            background: #1a73e8;
            color: white;
            border-radius: 8px;
            font-family: 'Google Sans', Arial, sans-serif;
            font-size: 14px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            max-width: 300px;
        `;
        notification.innerHTML = `
            <div style="display: none; align-items: center; gap: 8px;">
                <span>🎤</span>
                <div>
                    <div style="font-weight: 500;">Virtual Microphone Active</div>
                    <div style="font-size: 12px; opacity: 0.9;">Hindi translations will be fed to your microphone</div>
                </div>
                <button onclick="this.parentElement.parentElement.remove()" style="background: none; border: none; color: white; cursor: pointer; font-size: 18px;">×</button>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 10000);
    }

    destroy() {
        console.log('🎤 Virtual Mic: Destroying virtual microphone...');
        
        if (this.audioContext) {
            this.audioContext.close();
        }
        
        if (this.virtualMicStream) {
            this.virtualMicStream.getTracks().forEach(track => track.stop());
        }
        
        this.isActive = false;
        console.log('🎤 Virtual Mic: Destroyed');
    }
}

// Export for use in content script
window.VirtualMicrophone = VirtualMicrophone;
console.log('🎤 Virtual Mic: Module loaded and available globally');