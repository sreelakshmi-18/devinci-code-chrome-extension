// content.js - Injected into Google Meet pages
console.log("🔊 Meet Translator: Content script starting...");
console.log("🔊 Meet Translator: Browser info:", {
	userAgent: navigator.userAgent,
	language: navigator.language,
	onLine: navigator.onLine,
	cookieEnabled: navigator.cookieEnabled,
});
console.log("🔊 Meet Translator: Page info:", {
	url: window.location.href,
	title: document.title,
	readyState: document.readyState,
	domain: document.domain,
});

// Prevent multiple injection
if (window.meetTranslatorLoaded) {
	console.log("🔊 Meet Translator: Already loaded, skipping injection");
	console.log("🔊 Meet Translator: Existing state:", {
		isRecording: window.isRecording,
		hasRecognition: !!window.recognition,
		hasOverlay: !!document.getElementById("meet-translator-overlay"),
	});
} else {
	console.log("🔊 Meet Translator: First time loading, initializing...");
	window.meetTranslatorLoaded = true;

	let isRecording = false;
	let mediaRecorder = null;
	let recognition = null;
	let translationOverlay = null;
	let currentUtterance = null;
	let isSpeaking = false;
	let virtualMic = null;
	let currentLanguagePair = "en-to-hi";

	// Initialize the extension when the page loads
	function initializeExtension() {
		console.log("🔊 Meet Translator: Initializing extension...");
		console.log("🔊 Meet Translator: Current URL:", window.location.href);
		console.log(
			"🔊 Meet Translator: Document ready state:",
			document.readyState
		);

		createTranslationOverlay();
		setupSpeechRecognition();
		initializeVirtualMicrophone();
		addControlButton();

		console.log("🔊 Meet Translator: Extension initialization complete");
	}

	// Initialize virtual microphone
	async function initializeVirtualMicrophone() {
		console.log("🔊 Meet Translator: Initializing virtual microphone...");

		try {
			if (window.VirtualMicrophone) {
				virtualMic = new window.VirtualMicrophone();
				await virtualMic.initialize();
				console.log(
					"🔊 Meet Translator: Virtual microphone initialized successfully"
				);

				// Enable virtual mic for Google Meet
				await virtualMic.enableVirtualMicForMeet();
				console.log(
					"🔊 Meet Translator: Virtual microphone enabled for Meet"
				);

				// Inject virtual mic into Meet interface
				await virtualMic.injectVirtualMicIntoMeet();
				console.log(
					"🔊 Meet Translator: Virtual microphone injected into Meet interface"
				);

				// Update status indicator
				updateVirtualMicStatus(true);
			} else {
				console.error(
					"🔊 Meet Translator: VirtualMicrophone class not available"
				);
				updateVirtualMicStatus(false);
			}
		} catch (error) {
			console.error(
				"🔊 Meet Translator: Virtual microphone initialization failed:",
				error
			);
			updateVirtualMicStatus(false);
		}
	}

	// Update virtual microphone status indicator
	function updateVirtualMicStatus(isActive) {
		const statusElement = document.getElementById("virtual-mic-status");
		if (statusElement) {
			if (isActive) {
				statusElement.style.color = "#4caf50";
				statusElement.title =
					"Audio Routing Active - Hindi audio will be sent to your virtual microphone";
			} else {
				statusElement.style.color = "#f44336";
				statusElement.title =
					"Audio Routing Inactive - Check console for errors";
			}
		}
	}

	// Update translation overlay labels based on current language pair
	function updateTranslationOverlayLabels() {
		const sourceLabel = document.getElementById("source-language-label");
		const targetLabel = document.getElementById("target-language-label");
		const speakButton = document.getElementById("speak-hindi-btn");

		if (!sourceLabel || !targetLabel) return;

		switch (currentLanguagePair) {
			case "en-to-hi":
				sourceLabel.textContent = "English:";
				targetLabel.textContent = "Hindi:";
				if (speakButton) {
					speakButton.textContent = "🎤 Send Hindi to Virtual Mic";
					speakButton.title =
						"Route Hindi audio to your virtual microphone";
				}
				break;
			case "hi-to-en":
				sourceLabel.textContent = "Hindi:";
				targetLabel.textContent = "English:";
				if (speakButton) {
					speakButton.textContent = "🎤 Send English to Virtual Mic";
					speakButton.title =
						"Route English audio to your virtual microphone";
				}
				break;
			default:
				sourceLabel.textContent = "Source:";
				targetLabel.textContent = "Target:";
				if (speakButton) {
					speakButton.textContent = "🎤 Send to Virtual Mic";
					speakButton.title =
						"Route translated audio to your virtual microphone";
				}
		}

		console.log(
			"🔊 Meet Translator: Updated overlay labels for language pair:",
			currentLanguagePair
		);
	}

	// Helper function to get system prompt based on language pair
	function getSystemPrompt(languagePair) {
		switch (languagePair) {
			case "en-to-hi":
				return "You are a professional translator. Translate the given English text to Hindi. Return only the Hindi translation, no explanations or additional text.";
			case "hi-to-en":
				return "You are a professional translator. Translate the given Hindi text to English. Return only the English translation, no explanations or additional text.";
			default:
				return "You are a professional translator. Translate the given text to the target language. Return only the translation, no explanations or additional text.";
		}
	}

	// Helper function to get user prompt based on language pair
	function getUserPrompt(text, languagePair) {
		switch (languagePair) {
			case "en-to-hi":
				return `Translate this English text to Hindi: "${text}"`;
			case "hi-to-en":
				return `Translate this Hindi text to English: "${text}"`;
			default:
				return `Translate this text: "${text}"`;
		}
	}

	// Helper function to get speech recognition language based on language pair
	function getSpeechRecognitionLanguage(languagePair) {
		switch (languagePair) {
			case "en-to-hi":
				return "en-US"; // Listen for English
			case "hi-to-en":
				return "hi-IN"; // Listen for Hindi
			default:
				return "en-US";
		}
	}

	// Update speech recognition language based on current language pair
	function updateSpeechRecognitionLanguage() {
		if (recognition) {
			const newLang = getSpeechRecognitionLanguage(currentLanguagePair);
			if (recognition.lang !== newLang) {
				const wasRunning = isRecording;

				// Stop recognition if it's running
				if (wasRunning) {
					console.log(
						"🔊 Meet Translator: Stopping speech recognition to change language"
					);
					recognition.stop();
				}

				// Update the language
				recognition.lang = newLang;
				console.log(
					"🔊 Meet Translator: Updated speech recognition language to:",
					newLang
				);

				// Restart recognition if it was running
				if (wasRunning) {
					setTimeout(() => {
						console.log(
							"🔊 Meet Translator: Restarting speech recognition with new language"
						);
						recognition.start();
					}, 100);
				}
			}
		}
	}

	// Update audio mode information text
	function updateAudioModeInfo(mode) {
		const infoElement = document.getElementById("virtual-mic-info-text");
		if (!infoElement) return;

		switch (mode) {
			case "virtualMicOnly":
				infoElement.innerHTML =
					"🎤 Audio routed to your virtual microphone only (Recommended)";
				break;
			case "bothOutputs":
				infoElement.innerHTML =
					"🔊🎤 Audio sent to both speakers and virtual microphone (may cause echo)";
				break;
			case "speakerOnly":
				infoElement.innerHTML =
					"🔊 Audio plays through speakers only (test mode)";
				break;
			default:
				infoElement.innerHTML =
					"🎤 Audio will be routed to your system virtual microphone";
		}

		// Show a brief notification about the mode change
		const modeNames = {
			virtualMicOnly: "Virtual Microphone Only",
			bothOutputs: "Both Speaker + Virtual Mic",
			speakerOnly: "Speaker Only (Test Mode)",
		};

		// showSuccess(`Audio mode: ${modeNames[mode] || mode}`);
	}

	// Create floating overlay for translations
	function createTranslationOverlay() {
		console.log("🔊 Meet Translator: Creating translation overlay...");
		translationOverlay = document.createElement("div");
		translationOverlay.id = "meet-translator-overlay";
		translationOverlay.innerHTML = `
    <div style="display: none;">
      <div class="translator-header" >
        <span>🔊 Live Translation</span>
        <span id="virtual-mic-status" title="Virtual Microphone Status">🎤</span>
        <button id="close-translator">×</button>
      </div>
      <div class="translation-content">
        <div class="original-text">
          <label id="source-language-label">English:</label>
          <div id="original-text-content"></div>
        </div>
        <div class="translated-text">
          <label id="target-language-label">Hindi:</label>
          <div id="translated-text-content"></div>
          <div class="tts-controls">
            <button id="speak-hindi-btn" title="Route Hindi audio to your virtual microphone">🎤 Send to Virtual Mic</button>
            <button id="pause-speech-btn" title="Pause speech" style="display: none;">⏸️ Pause</button>
            <button id="stop-speech-btn" title="Stop speech" style="display: none;">⏹️ Stop</button>
          </div>
          <div class="audio-mode-controls">
            <label>
              <input type="radio" name="audioMode" value="virtualMicOnly" checked> Virtual Mic Only (Recommended)
            </label>
            <label>
              <input type="radio" name="audioMode" value="bothOutputs"> Both Speaker + Virtual Mic
            </label>
            <label>
              <input type="radio" name="audioMode" value="speakerOnly"> Speaker Only (Test Mode)
            </label>
          </div>
        </div>
        <div class="virtual-mic-info">
          <small id="virtual-mic-info-text">🎤 Audio will be routed to your system virtual microphone</small>
        </div>
      </div>
      </div>

    `;

		document.body.appendChild(translationOverlay);
		console.log("🔊 Meet Translator: Translation overlay added to DOM");

		// Set initial labels
		updateTranslationOverlayLabels();

		// Add close button functionality
		document
			.getElementById("close-translator")
			.addEventListener("click", () => {
				console.log(
					"🔊 Meet Translator: User closed translation overlay"
				);
				stopSpeech(); // Stop any ongoing speech when closing
				translationOverlay.style.display = "none";
			});

		// Add TTS control button functionality
		document
			.getElementById("speak-hindi-btn")
			.addEventListener("click", () => {
				console.log("🔊 Meet Translator: Speak Hindi button clicked");

				// Check if we're resuming paused speech
				if (speechSynthesis.paused) {
					resumeSpeech();
					return;
				}

				const hindiText = document.getElementById(
					"translated-text-content"
				).textContent;
				if (hindiText && hindiText.trim()) {
					speakHindiToVirtualMic(hindiText);
				} else {
					showError("No Hindi translation available to speak");
				}
			});

		document
			.getElementById("pause-speech-btn")
			.addEventListener("click", () => {
				console.log("🔊 Meet Translator: Pause speech button clicked");
				pauseSpeech();
			});

		document
			.getElementById("stop-speech-btn")
			.addEventListener("click", () => {
				console.log("🔊 Meet Translator: Stop speech button clicked");
				stopSpeech();
			});

		// Add event listeners for audio mode radio buttons
		const audioModeRadios = document.querySelectorAll(
			'input[name="audioMode"]'
		);
		audioModeRadios.forEach((radio) => {
			radio.addEventListener("change", (event) => {
				console.log(
					"🔊 Meet Translator: Audio mode changed to:",
					event.target.value
				);
				updateAudioModeInfo(event.target.value);
			});
		});

		// Set initial audio mode info
		updateAudioModeInfo("virtualMicOnly");
	}

	// Setup Web Speech API for real-time transcription
	function setupSpeechRecognition() {
		console.log("🔊 Meet Translator: Setting up speech recognition...");
		console.log(
			"🔊 Meet Translator: Checking speech recognition support..."
		);
		console.log(
			"🔊 Meet Translator: webkitSpeechRecognition available:",
			"webkitSpeechRecognition" in window
		);
		console.log(
			"🔊 Meet Translator: SpeechRecognition available:",
			"SpeechRecognition" in window
		);
		console.log(
			"🔊 Meet Translator: MediaDevices available:",
			"mediaDevices" in navigator
		);
		console.log(
			"🔊 Meet Translator: getUserMedia available:",
			"getUserMedia" in navigator.mediaDevices
		);

		if (
			!("webkitSpeechRecognition" in window) &&
			!("SpeechRecognition" in window)
		) {
			console.error(
				"🔊 Meet Translator: Speech recognition not supported in this browser"
			);
			console.error("🔊 Meet Translator: Browser details:", {
				name: navigator.userAgent,
				vendor: navigator.vendor,
				platform: navigator.platform,
			});
			showError("Speech recognition not supported in this browser");
			return;
		}

		const SpeechRecognition =
			window.SpeechRecognition || window.webkitSpeechRecognition;
		console.log(
			"🔊 Meet Translator: Using SpeechRecognition API:",
			SpeechRecognition.name
		);

		recognition = new SpeechRecognition();

		recognition.continuous = true;
		recognition.interimResults = true;
		recognition.lang = getSpeechRecognitionLanguage(currentLanguagePair);
		recognition.maxAlternatives = 1;

		console.log("🔊 Meet Translator: Speech recognition configured:", {
			continuous: recognition.continuous,
			interimResults: recognition.interimResults,
			lang: recognition.lang,
			maxAlternatives: recognition.maxAlternatives,
		});

		recognition.onresult = async (event) => {
			console.log(
				"🔊 Meet Translator: Speech recognition result received"
			);
			let finalTranscript = "";
			let interimTranscript = "";

			for (let i = event.resultIndex; i < event.results.length; i++) {
				const transcript = event.results[i][0].transcript;
				const confidence = event.results[i][0].confidence;

				console.log(
					`🔊 Meet Translator: Result ${i}: "${transcript}" (confidence: ${confidence}, final: ${event.results[i].isFinal})`
				);

				if (event.results[i].isFinal) {
					finalTranscript += transcript;
				} else {
					interimTranscript += transcript;
				}
			}

			const currentText = finalTranscript || interimTranscript;
			if (currentText.trim()) {
				console.log(
					"🔊 Meet Translator: Displaying text:",
					currentText
				);
				document.getElementById("original-text-content").textContent =
					currentText;

				// Translate based on current language pair
				if (finalTranscript) {
					console.log(
						"🔊 Meet Translator: Final transcript ready for translation:",
						finalTranscript
					);
					const translation = await translateText(
						finalTranscript,
						currentLanguagePair
					);
					document.getElementById(
						"translated-text-content"
					).textContent = translation;

					// Automatically speak the translation and feed to virtual mic
					if (translation && translation.trim()) {
						console.log(
							"🔊 Meet Translator: Auto-speaking translation"
						);
						speakHindiToVirtualMic(translation);
					}
				}
			}
		};

		recognition.onerror = (event) => {
			console.error(
				"🔊 Meet Translator: Speech recognition error:",
				event.error
			);
			console.error("🔊 Meet Translator: Error details:", event);
			showError(`Speech recognition error: ${event.error}`);

			// Handle specific errors
			if (event.error === "not-allowed") {
				console.error(
					"🔊 Meet Translator: Microphone permission denied"
				);
				showError(
					"Microphone permission denied. Please allow microphone access and try again."
				);
			} else if (event.error === "no-speech") {
				console.log(
					"🔊 Meet Translator: No speech detected, continuing..."
				);
			} else if (event.error === "network") {
				console.error(
					"🔊 Meet Translator: Network error during speech recognition"
				);
				showError(
					"Network error. Please check your internet connection."
				);
			} else if (event.error === "audio-capture") {
				console.error("🔊 Meet Translator: Audio capture error");
				showError("Audio capture error. Please check your microphone.");
			}
		};

		recognition.onstart = () => {
			console.log(
				"🔊 Meet Translator: Speech recognition started successfully"
			);
			showSuccess("Listening for speech...");
		};

		recognition.onend = () => {
			console.log("🔊 Meet Translator: Speech recognition ended");
			console.log(
				"🔊 Meet Translator: Current recording state:",
				isRecording
			);

			if (isRecording) {
				console.log(
					"🔊 Meet Translator: Restarting speech recognition..."
				);
				// Restart if we're still supposed to be recording
				setTimeout(() => {
					if (isRecording) {
						try {
							recognition.start();
						} catch (error) {
							console.error(
								"🔊 Meet Translator: Failed to restart speech recognition:",
								error
							);
						}
					}
				}, 100);
			}
		};
	}

	// Translation function using OpenAI API
	async function translateText(text, languagePair = "en-to-hi") {
		console.log(
			"🔊 Meet Translator: Starting OpenAI translation for text:",
			text
		);
		console.log("🔊 Meet Translator: Language pair:", languagePair);
		console.log(
			"🔊 Meet Translator: Text length:",
			text.length,
			"characters"
		);
		console.log(
			"🔊 Meet Translator: Text preview:",
			text.substring(0, 100) + (text.length > 100 ? "..." : "")
		);
		console.log(
			"🔊 Meet Translator: Network online status:",
			navigator.onLine
		);

		try {
			// Hardcoded OpenAI API key
			const apiKey =
				"test";

			console.log("🔊 Meet Translator: Making OpenAI API request...");
			const startTime = performance.now();

			const response = await fetch(
				"https://api.openai.com/v1/chat/completions",
				{
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${apiKey}`,
					},
					body: JSON.stringify({
						model: "gpt-4o-mini",
						messages: [
							{
								role: "system",
								content: getSystemPrompt(languagePair),
							},
							{
								role: "user",
								content: getUserPrompt(text, languagePair),
							},
						],
						max_tokens: 500,
						temperature: 0.3,
					}),
					signal: AbortSignal.timeout(15000), // 15 second timeout
				}
			);

			const endTime = performance.now();
			console.log(
				"🔊 Meet Translator: OpenAI API request completed in:",
				(endTime - startTime).toFixed(2),
				"ms"
			);

			console.log(
				"🔊 Meet Translator: OpenAI API response status:",
				response.status
			);
			console.log(
				"🔊 Meet Translator: OpenAI API response ok:",
				response.ok
			);

			if (!response.ok) {
				const errorText = await response.text();
				console.error(
					"🔊 Meet Translator: OpenAI API error response:",
					errorText
				);

				if (response.status === 401) {
					showError(
						"Invalid OpenAI API key. Please check your API key in Settings."
					);
				} else if (response.status === 429) {
					showError(
						"OpenAI API rate limit exceeded. Please try again later."
					);
				} else {
					showError(`OpenAI API error: ${response.status}`);
				}

				throw new Error(
					`OpenAI API error: ${response.status} - ${errorText}`
				);
			}

			const responseData = await response.json();
			console.log(
				"🔊 Meet Translator: OpenAI API response data:",
				responseData
			);

			if (responseData.choices && responseData.choices.length > 0) {
				const translation =
					responseData.choices[0].message.content.trim();
				console.log(
					"🔊 Meet Translator: OpenAI translation successful:",
					translation
				);
				console.log(
					"🔊 Meet Translator: Token usage:",
					responseData.usage
				);
				return translation;
			} else {
				throw new Error("No translation received from OpenAI API");
			}
		} catch (error) {
			console.error(
				"🔊 Meet Translator: OpenAI translation failed:",
				error
			);
			console.error(
				"🔊 Meet Translator: Error type:",
				error.constructor.name
			);
			console.error("🔊 Meet Translator: Error stack:", error.stack);

			if (!error.message.includes("API key")) {
				showError(`Translation failed: ${error.message}`);
			}

			// Try background script as fallback
			console.log(
				"🔊 Meet Translator: Attempting background script fallback..."
			);
			try {
				const response = await new Promise((resolve, reject) => {
					console.log(
						"🔊 Meet Translator: Sending message to background script"
					);
					chrome.runtime.sendMessage(
						{
							action: "translate",
							text: text,
							targetLang: "hi",
						},
						(response) => {
							if (chrome.runtime.lastError) {
								console.error(
									"🔊 Meet Translator: Background script message error:",
									chrome.runtime.lastError
								);
								reject(chrome.runtime.lastError);
							} else {
								console.log(
									"🔊 Meet Translator: Background script response:",
									response
								);
								resolve(response);
							}
						}
					);
				});

				if (response && response.success) {
					console.log(
						"🔊 Meet Translator: Background translation successful:",
						response.translation
					);
					return response.translation;
				} else {
					throw new Error(
						response?.error || "Background translation failed"
					);
				}
			} catch (bgError) {
				console.error(
					"🔊 Meet Translator: Background translation also failed:",
					bgError
				);
				console.log(
					"🔊 Meet Translator: Using fallback translation method"
				);
				// Final fallback: Simple word mapping
				return translateWithFallback(text);
			}
		}
	}

	// Simple fallback translation for common words
	function translateWithFallback(text) {
		const simpleTranslations = {
			hello: "नमस्ते",
			goodbye: "अलविदा",
			yes: "हाँ",
			no: "नहीं",
			"thank you": "धन्यवाद",
			please: "कृपया",
			good: "अच्छा",
			bad: "बुरा",
			meeting: "बैठक",
			today: "आज",
			tomorrow: "कल",
		};

		let translated = text.toLowerCase();
		for (const [english, hindi] of Object.entries(simpleTranslations)) {
			translated = translated.replace(new RegExp(english, "g"), hindi);
		}

		return translated;
	}

	// Get current audio mode setting
	function getAudioMode() {
		const radioButtons = document.querySelectorAll(
			'input[name="audioMode"]'
		);
		for (const radio of radioButtons) {
			if (radio.checked) {
				return radio.value;
			}
		}
		return "virtualMicOnly"; // default for system virtual mic setup
	}

	// Text-to-Speech functions for Hindi translation with System Virtual Microphone integration
	async function speakHindiToVirtualMic(hindiText) {
		console.log(
			"🔊 Meet Translator: Routing Hindi text to system virtual microphone:",
			hindiText
		);

		const audioMode = getAudioMode();
		console.log("🔊 Meet Translator: Audio mode:", audioMode);

		// Check if speech synthesis is supported
		if (!("speechSynthesis" in window)) {
			console.error(
				"🔊 Meet Translator: Speech synthesis not supported in this browser"
			);
			showError("Text-to-speech not supported in this browser");
			return;
		}

		// Stop any ongoing speech
		stopSpeech();

		// Handle different audio modes for system virtual microphone
		if (audioMode === "virtualMicOnly") {
			await speakToSystemVirtualMicOnly(hindiText);
		} else if (audioMode === "bothOutputs") {
			await speakToBothSpeakerAndVirtualMic(hindiText);
		} else if (audioMode === "speakerOnly") {
			await speakToSpeakerOnly(hindiText);
		}
	}

	// Speak only to system virtual microphone (recommended mode)
	async function speakToSystemVirtualMicOnly(hindiText) {
		console.log(
			"🔊 Meet Translator: Speaking to system virtual microphone only"
		);

		// Create utterance that will be captured by your virtual microphone setup
		currentUtterance = new SpeechSynthesisUtterance(hindiText);
		currentUtterance.lang = "hi-IN";
		currentUtterance.rate = 0.9;
		currentUtterance.pitch = 1.0;
		currentUtterance.volume = 0.8; // Audible volume for virtual mic capture

		// Set up event listeners
		currentUtterance.onstart = () => {
			console.log(
				"🔊 Meet Translator: TTS started - should be captured by your virtual microphone"
			);
			console.log(
				"🎤 Virtual Mic: This audio should now be available in Google Meet"
			);
			isSpeaking = true;
			updateTTSControls("speaking");
			showSuccess("Audio sent to virtual microphone!");
		};

		currentUtterance.onend = () => {
			console.log(
				"🔊 Meet Translator: TTS ended - audio should have been captured"
			);
			isSpeaking = false;
			currentUtterance = null;
			updateTTSControls("idle");
		};

		currentUtterance.onerror = (event) => {
			console.error("🔊 Meet Translator: TTS error:", event.error);
			isSpeaking = false;
			currentUtterance = null;
			updateTTSControls("idle");
			showError(`Speech error: ${event.error}`);
		};

		currentUtterance.onpause = () => {
			console.log("🔊 Meet Translator: TTS paused");
			updateTTSControls("paused");
		};

		currentUtterance.onresume = () => {
			console.log("🔊 Meet Translator: TTS resumed");
			updateTTSControls("speaking");
		};

		try {
			speechSynthesis.speak(currentUtterance);
			console.log(
				"🔊 Meet Translator: TTS started - your virtual mic should capture this audio"
			);
		} catch (error) {
			console.error("🔊 Meet Translator: Failed to start TTS:", error);
			showError("Failed to start speech synthesis");
			currentUtterance = null;
			isSpeaking = false;
			updateTTSControls("idle");
		}
	}

	// Speak to both speaker and virtual mic (may cause double audio)
	async function speakToBothSpeakerAndVirtualMic(hindiText) {
		console.log(
			"🔊 Meet Translator: Speaking to both speaker and virtual microphone"
		);

		currentUtterance = new SpeechSynthesisUtterance(hindiText);
		currentUtterance.lang = "hi-IN";
		currentUtterance.rate = 0.9;
		currentUtterance.pitch = 1.0;
		currentUtterance.volume = 0.8;

		currentUtterance.onstart = () => {
			console.log(
				"🔊 Meet Translator: TTS started - both speaker and virtual mic active"
			);
			isSpeaking = true;
			updateTTSControls("speaking");
			showSuccess("Audio sent to both speaker and virtual microphone!");
		};

		currentUtterance.onend = () => {
			console.log("🔊 Meet Translator: TTS ended");
			isSpeaking = false;
			currentUtterance = null;
			updateTTSControls("idle");
		};

		currentUtterance.onerror = (event) => {
			console.error("🔊 Meet Translator: TTS error:", event.error);
			isSpeaking = false;
			currentUtterance = null;
			updateTTSControls("idle");
			showError(`Speech error: ${event.error}`);
		};

		try {
			speechSynthesis.speak(currentUtterance);
			console.log("🔊 Meet Translator: TTS started for both outputs");
		} catch (error) {
			console.error("🔊 Meet Translator: Failed to start TTS:", error);
			showError("Failed to start speech synthesis");
			currentUtterance = null;
			isSpeaking = false;
			updateTTSControls("idle");
		}
	}

	// Speak only to speakers (test mode)
	async function speakToSpeakerOnly(hindiText) {
		console.log(
			"🔊 Meet Translator: Speaking to speakers only (test mode)"
		);

		currentUtterance = new SpeechSynthesisUtterance(hindiText);
		currentUtterance.lang = "hi-IN";
		currentUtterance.rate = 0.9;
		currentUtterance.pitch = 1.0;
		currentUtterance.volume = 0.8;

		currentUtterance.onstart = () => {
			console.log("🔊 Meet Translator: TTS started - speaker only mode");
			isSpeaking = true;
			updateTTSControls("speaking");
			showSuccess("Audio playing through speakers only (test mode)");
		};

		currentUtterance.onend = () => {
			console.log("🔊 Meet Translator: TTS ended");
			isSpeaking = false;
			currentUtterance = null;
			updateTTSControls("idle");
		};

		currentUtterance.onerror = (event) => {
			console.error("🔊 Meet Translator: TTS error:", event.error);
			isSpeaking = false;
			currentUtterance = null;
			updateTTSControls("idle");
			showError(`Speech error: ${event.error}`);
		};

		try {
			speechSynthesis.speak(currentUtterance);
			console.log("🔊 Meet Translator: TTS started for speakers only");
		} catch (error) {
			console.error("🔊 Meet Translator: Failed to start TTS:", error);
			showError("Failed to start speech synthesis");
			currentUtterance = null;
			isSpeaking = false;
			updateTTSControls("idle");
		}
	}

	// Legacy function for backward compatibility
	function speakHindi(hindiText) {
		speakHindiToVirtualMic(hindiText);
	}

	function pauseSpeech() {
		console.log("🔊 Meet Translator: Pausing speech...");
		if (speechSynthesis.speaking && !speechSynthesis.paused) {
			speechSynthesis.pause();
			updateTTSControls("paused");
		}
	}

	function resumeSpeech() {
		console.log("🔊 Meet Translator: Resuming speech...");
		if (speechSynthesis.paused) {
			speechSynthesis.resume();
			updateTTSControls("speaking");
		}
	}

	function stopSpeech() {
		console.log("🔊 Meet Translator: Stopping speech...");
		if (speechSynthesis.speaking || speechSynthesis.pending) {
			speechSynthesis.cancel();
		}
		currentUtterance = null;
		isSpeaking = false;
		updateTTSControls("idle");
	}

	function updateTTSControls(state) {
		const speakBtn = document.getElementById("speak-hindi-btn");
		const pauseBtn = document.getElementById("pause-speech-btn");
		const stopBtn = document.getElementById("stop-speech-btn");

		if (!speakBtn || !pauseBtn || !stopBtn) {
			console.warn("🔊 Meet Translator: TTS control buttons not found");
			return;
		}

		switch (state) {
			case "idle":
				speakBtn.style.display = "inline-block";
				speakBtn.textContent = "🔊 Speak";
				speakBtn.disabled = false;
				pauseBtn.style.display = "none";
				stopBtn.style.display = "none";
				break;

			case "speaking":
				speakBtn.style.display = "none";
				pauseBtn.style.display = "inline-block";
				pauseBtn.textContent = "⏸️ Pause";
				stopBtn.style.display = "inline-block";
				break;

			case "paused":
				speakBtn.style.display = "inline-block";
				speakBtn.textContent = "▶️ Resume";
				speakBtn.disabled = false;
				pauseBtn.style.display = "none";
				stopBtn.style.display = "inline-block";
				break;
		}
	}

	// Add control button to Google Meet interface
	function addControlButton() {
		console.log(
			"🔊 Meet Translator: Adding control button to Google Meet interface..."
		);
		console.log("🔊 Meet Translator: Current DOM state:", {
			title: document.title,
			url: window.location.href,
			readyState: document.readyState,
			bodyChildren: document.body ? document.body.children.length : 0,
			hasMainContent: !!document.querySelector("main"),
			hasMeetContainer: !!document.querySelector(
				"[data-allocation-index]"
			),
		});

		// Remove existing button if any
		const existingButton = document.getElementById(
			"translator-control-btn"
		);
		if (existingButton) {
			console.log("🔊 Meet Translator: Removing existing button");
			existingButton.remove();
		}

		// Try multiple selectors for the toolbar
		const possibleToolbars = [
			'div[role="toolbar"]',
			'[jscontroller="kAPkcd"]',
			".VfPpkd-Bz112c-LgbsSe",
			'div[data-is-persistent="true"]',
			".google-material-icons",
			"[data-allocation-index]",
		];

		console.log(
			"🔊 Meet Translator: Searching for toolbar with selectors:",
			possibleToolbars
		);

		let toolbar = null;
		for (const selector of possibleToolbars) {
			const elements = document.querySelectorAll(selector);
			console.log(
				`🔊 Meet Translator: Selector "${selector}" found ${elements.length} elements`
			);

			if (elements.length > 0) {
				// Try to find the most suitable toolbar (usually the one with buttons)
				for (let element of elements) {
					const hasButtons =
						element.querySelectorAll("button").length > 0;
					const isVisible = element.offsetParent !== null;
					console.log(`🔊 Meet Translator: Element check:`, {
						selector,
						hasButtons,
						isVisible,
						className: element.className,
						id: element.id,
						childCount: element.children.length,
					});

					if (hasButtons && isVisible) {
						toolbar = element;
						console.log(
							"🔊 Meet Translator: Selected toolbar element:",
							toolbar
						);
						break;
					}
				}
				if (toolbar) break;
			}
		}

		// If no toolbar found, create floating button
		if (!toolbar) {
			console.log(
				"🔊 Meet Translator: No toolbar found, creating floating button"
			);
			createFloatingButton();
			return;
		}

		const translatorButton = document.createElement("button");
		translatorButton.id = "translator-control-btn";
		translatorButton.innerHTML = "🔊";
		translatorButton.title = "Toggle Live Translation";
		translatorButton.className = "translator-control-button";
		translatorButton.style.cssText = `
      background: #4285f4;
      border: none;
      border-radius: 50%;
      width: 48px;
      height: 48px;
      font-size: 20px;
      cursor: pointer;
      margin: 0 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
    `;

		translatorButton.addEventListener("click", toggleTranslation);
		translatorButton.addEventListener("mouseenter", () => {
			translatorButton.style.backgroundColor = "#3367d6";
		});
		translatorButton.addEventListener("mouseleave", () => {
			translatorButton.style.backgroundColor = isRecording
				? "#ff4444"
				: "#4285f4";
		});

		// Insert the button
		console.log("🔊 Meet Translator: Inserting button into toolbar...");
		if (toolbar.parentElement) {
			console.log(
				"🔊 Meet Translator: Inserting before toolbar in parent element"
			);
			toolbar.parentElement.insertBefore(translatorButton, toolbar);
		} else {
			console.log("🔊 Meet Translator: Appending to toolbar directly");
			toolbar.appendChild(translatorButton);
		}

		console.log(
			"🔊 Meet Translator: Translator button successfully added to toolbar"
		);
	}

	// Create floating button if toolbar integration fails
	function createFloatingButton() {
		console.log(
			"🔊 Meet Translator: Creating floating button as fallback..."
		);
		const floatingButton = document.createElement("button");
		floatingButton.id = "translator-control-btn";
		// floatingButton.innerHTML = '🔊';
		// floatingButton.title = 'Toggle Live Translation';
		floatingButton.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 10000;
      background: #4285f4;
      border: none;
      border-radius: 50%;
      font-size: 24px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
    `;

		floatingButton.addEventListener("click", toggleTranslation);
		floatingButton.addEventListener("mouseenter", () => {
			floatingButton.style.backgroundColor = "#3367d6";
			floatingButton.style.transform = "scale(1.1)";
		});
		floatingButton.addEventListener("mouseleave", () => {
			floatingButton.style.backgroundColor = isRecording
				? "#ff4444"
				: "#4285f4";
			floatingButton.style.transform = "scale(1)";
		});

		document.body.appendChild(floatingButton);
		console.log(
			"🔊 Meet Translator: Floating translator button created and added to DOM"
		);
	}

	// Toggle translation on/off
	function toggleTranslation() {
		console.log("🔊 Meet Translator: Toggle translation clicked");
		console.log(
			"🔊 Meet Translator: Current recording state:",
			isRecording
		);

		if (!isRecording) {
			console.log("🔊 Meet Translator: Starting translation...");
			startTranslation();
		} else {
			console.log("🔊 Meet Translator: Stopping translation...");
			stopTranslation();
		}
	}

	async function startTranslation() {
		console.log("🔊 Meet Translator: startTranslation() called");
		console.log("🔊 Meet Translator: Current state before start:", {
			isRecording: isRecording,
			recognitionExists: !!recognition,
			overlayExists: !!translationOverlay,
			documentHasFocus: document.hasFocus(),
			documentVisibility: document.visibilityState,
		});

		if (!recognition) {
			console.error(
				"🔊 Meet Translator: Speech recognition not available"
			);
			console.error(
				"🔊 Meet Translator: Recognition object is null/undefined"
			);
			showError("Speech recognition not available");
			return;
		}

		try {
			console.log(
				"🔊 Meet Translator: Requesting microphone permission..."
			);
			console.log(
				"🔊 Meet Translator: Navigator.mediaDevices:",
				!!navigator.mediaDevices
			);
			console.log(
				"🔊 Meet Translator: getUserMedia available:",
				"getUserMedia" in navigator.mediaDevices
			);

			// Request microphone permission explicitly
			const stream = await navigator.mediaDevices.getUserMedia({
				audio: {
					echoCancellation: true,
					noiseSuppression: true,
					autoGainControl: true,
				},
			});

			console.log("🔊 Meet Translator: Microphone permission granted");
			console.log("🔊 Meet Translator: Stream details:", {
				id: stream.id,
				active: stream.active,
				audioTracks: stream.getAudioTracks().length,
				videoTracks: stream.getVideoTracks().length,
			});

			// Log audio track details
			stream.getAudioTracks().forEach((track, index) => {
				console.log(`🔊 Meet Translator: Audio track ${index}:`, {
					label: track.label,
					kind: track.kind,
					enabled: track.enabled,
					muted: track.muted,
					readyState: track.readyState,
					settings: track.getSettings(),
				});
			});

			stream.getTracks().forEach((track) => {
				console.log("🔊 Meet Translator: Stopping track:", track.label);
				track.stop();
			}); // Stop the stream, we just needed permission

			isRecording = true;
			console.log("🔊 Meet Translator: Setting isRecording to true");
			console.log("🔊 Meet Translator: Starting speech recognition...");

			try {
				recognition.start();
				console.log(
					"🔊 Meet Translator: Speech recognition start() called successfully"
				);
			} catch (recognitionError) {
				console.error(
					"🔊 Meet Translator: Speech recognition start failed:",
					recognitionError
				);
				console.error(
					"🔊 Meet Translator: Recognition error details:",
					{
						name: recognitionError.name,
						message: recognitionError.message,
						stack: recognitionError.stack,
					}
				);
				isRecording = false;
				showError(
					"Failed to start speech recognition: " +
						recognitionError.message
				);
				return;
			}

			console.log("🔊 Meet Translator: Showing translation overlay...");
			if (translationOverlay) {
				translationOverlay.style.display = "block";
				console.log(
					"🔊 Meet Translator: Translation overlay made visible"
				);
			} else {
				console.error(
					"🔊 Meet Translator: Translation overlay not found!"
				);
				showError("Translation overlay not available");
			}

			const button = document.getElementById("translator-control-btn");
			if (button) {
				console.log(
					"🔊 Meet Translator: Updating button appearance for active state"
				);
				button.style.backgroundColor = "#ff4444";
				button.title = "Stop Translation";
			} else {
				console.warn(
					"🔊 Meet Translator: Control button not found for styling update"
				);
			}

			console.log("🔊 Meet Translator: Translation started successfully");
			showSuccess(
				"Translation started! Speak in English to see Hindi translation."
			);
		} catch (error) {
			console.error(
				"🔊 Meet Translator: Microphone permission error:",
				error
			);
			console.error("🔊 Meet Translator: Error details:", {
				name: error.name,
				message: error.message,
				stack: error.stack,
				code: error.code,
				constraint: error.constraint,
			});

			// Provide specific error messages based on error type
			let errorMessage = "Microphone access failed: ";
			if (error.name === "NotAllowedError") {
				errorMessage +=
					"Permission denied. Please allow microphone access in your browser settings.";
			} else if (error.name === "NotFoundError") {
				errorMessage +=
					"No microphone found. Please connect a microphone and try again.";
			} else if (error.name === "NotReadableError") {
				errorMessage +=
					"Microphone is being used by another application.";
			} else if (error.name === "OverconstrainedError") {
				errorMessage += "Microphone constraints cannot be satisfied.";
			} else if (error.name === "SecurityError") {
				errorMessage +=
					"Security error. Please use HTTPS or localhost.";
			} else {
				errorMessage += error.message || "Unknown error occurred.";
			}

			showError(errorMessage);
		}
	}

	function stopTranslation() {
		console.log("🔊 Meet Translator: stopTranslation() called");
		console.log(
			"🔊 Meet Translator: Previous recording state:",
			isRecording
		);

		isRecording = false;
		if (recognition) {
			console.log("🔊 Meet Translator: Stopping speech recognition...");
			recognition.stop();
		} else {
			console.warn(
				"🔊 Meet Translator: No speech recognition instance to stop"
			);
		}

		const button = document.getElementById("translator-control-btn");
		if (button) {
			console.log(
				"🔊 Meet Translator: Updating button appearance for inactive state"
			);
			button.style.backgroundColor = "";
			button.title = "Start Translation";
		} else {
			console.warn(
				"🔊 Meet Translator: Control button not found for styling update"
			);
		}

		console.log("🔊 Meet Translator: Translation stopped successfully");
	}

	// Message listener for popup communication
	chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
		console.log(
			"🔊 Meet Translator: Content script received message:",
			request
		);
		console.log("🔊 Meet Translator: Message sender:", sender);

		if (request.action === "toggle") {
			console.log(
				"🔊 Meet Translator: Received toggle command from popup"
			);
			if (request.languagePair) {
				currentLanguagePair = request.languagePair;
				console.log(
					"🔊 Meet Translator: Language pair set to:",
					currentLanguagePair
				);
				updateTranslationOverlayLabels();
				updateSpeechRecognitionLanguage();
			}
			toggleTranslation();
			const response = { isActive: isRecording };
			console.log(
				"🔊 Meet Translator: Sending toggle response:",
				response
			);
			sendResponse(response);
			return true;
		} else if (request.action === "getStatus") {
			console.log(
				"🔊 Meet Translator: Received status request from popup"
			);
			const response = { isActive: isRecording };
			console.log(
				"🔊 Meet Translator: Sending status response:",
				response
			);
			sendResponse(response);
			return true;
		} else {
			console.warn(
				"🔊 Meet Translator: Unknown message action:",
				request.action
			);
		}
	});

	// Initialize when page loads with better timing
	function delayedInit() {
		console.log("🔊 Meet Translator: Starting delayed initialization...");
		console.log(
			"🔊 Meet Translator: Document ready state:",
			document.readyState
		);

		setTimeout(() => {
			console.log(
				"🔊 Meet Translator: Running main initialization after 2s delay"
			);
			initializeExtension();

			// Try again after more time if button wasn't added
			setTimeout(() => {
				const button = document.getElementById(
					"translator-control-btn"
				);
				if (!button) {
					console.log(
						"🔊 Meet Translator: Button not found after 5s, trying again..."
					);
					addControlButton();
				} else {
					console.log(
						"🔊 Meet Translator: Button found, initialization complete"
					);
				}
			}, 5000);
		}, 2000);
	}

	console.log("🔊 Meet Translator: Setting up page load listeners...");
	if (document.readyState === "loading") {
		console.log(
			"🔊 Meet Translator: Document still loading, waiting for DOMContentLoaded"
		);
		document.addEventListener("DOMContentLoaded", delayedInit);
	} else {
		console.log(
			"🔊 Meet Translator: Document already loaded, starting initialization"
		);
		delayedInit();
	}

	// Handle page navigation in single-page app
	let currentUrl = location.href;
	console.log("🔊 Meet Translator: Setting up URL observer for:", currentUrl);

	const urlObserver = new MutationObserver(() => {
		if (location.href !== currentUrl) {
			console.log(
				"🔊 Meet Translator: URL changed from",
				currentUrl,
				"to",
				location.href
			);
			currentUrl = location.href;
			// Reinitialize if we navigate to a new meeting
			console.log(
				"🔊 Meet Translator: Reinitializing after navigation..."
			);
			setTimeout(initializeExtension, 2000);
		}
	});

	urlObserver.observe(document.body, {
		childList: true,
		subtree: true,
	});
	console.log("🔊 Meet Translator: URL observer started");

	// Helper functions for showing messages
	function showError(message) {
		showMessage(message, "error");
	}

	function showSuccess(message) {
		showMessage(message, "success");
	}

	function showMessage(message, type = "info") {
		// Remove existing messages
		const existingMessages = document.querySelectorAll(
			".translator-message"
		);
		existingMessages.forEach((msg) => msg.remove());

		const messageDiv = document.createElement("div");
		messageDiv.className = `translator-message translator-${type}`;
		messageDiv.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10000;
      padding: 12px 16px;
      border-radius: 8px;
      font-family: 'Google Sans', Arial, sans-serif;
      font-size: 14px;
      font-weight: 500;
      max-width: 300px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      ${
			type === "error"
				? "background: #fce8e6; color: #d93025; border: 1px solid #fad2cf;"
				: ""
		}
      ${
			type === "success"
				? "background: #e8f5e8; color: #137333; border: 1px solid #ceead6;"
				: ""
		}
      ${
			type === "info"
				? "background: #e8f0fe; color: #1967d2; border: 1px solid #d2e3fc;"
				: ""
		}
    `;
		messageDiv.textContent = message;

		document.body.appendChild(messageDiv);

		// Auto-remove after 5 seconds
		setTimeout(() => {
			if (messageDiv.parentNode) {
				messageDiv.remove();
			}
		}, 5000);
	}

	// Signal that content script is loaded
	console.log("🔊 Meet Translator: Content script fully loaded and ready");
	console.log("🔊 Meet Translator: Extension variables initialized:", {
		isRecording,
		mediaRecorder: !!mediaRecorder,
		recognition: !!recognition,
		translationOverlay: !!translationOverlay,
	});
} // End of meetTranslatorLoaded check
