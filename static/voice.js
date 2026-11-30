// voice.js - Global Voice Recognition & Text-To-Speech Module

(function() {
    // 1. Inject the Voice Indicator UI into the body
    const indicatorHTML = `
    <div id="voice-indicator" class="dynamic-bg"
        style="display: none; position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%); padding: 12px 25px; border-radius: 30px; z-index: 100000; box-shadow: 0 10px 25px rgba(0,0,0,0.8); border: 2px solid var(--accent, #f9e2af); font-weight: bold; background: rgba(30,30,46,0.9); color: white; align-items: center; gap: 10px; backdrop-filter: blur(10px);">
        <span style="color: red; animation: pulse-glow 1.5s infinite; font-size: 1.2rem; display: inline-block;">🔴</span> 
        <span id="voice-indicator-text">Voice Recognition is ON</span>
    </div>
    `;
    
    if (!document.getElementById('voice-pulse-style')) {
        const style = document.createElement('style');
        style.id = 'voice-pulse-style';
        style.innerHTML = `
        @keyframes pulse-glow {
            0% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.5; transform: scale(1.2); }
            100% { opacity: 1; transform: scale(1); }
        }
        `;
        document.head.appendChild(style);
    }

    const wrapper = document.createElement('div');
    wrapper.innerHTML = indicatorHTML;
    document.body.appendChild(wrapper.firstElementChild);

    // --- TTS (TEXT TO SPEECH) LOGIC ---
    let voices = [];
    let currentAudio = null;
    
    function populateVoiceList() {
        if(typeof speechSynthesis === 'undefined') return;
        voices = speechSynthesis.getVoices();
        
        const voiceSelect = document.getElementById('voice-selector');
        if (voiceSelect) {
            voiceSelect.innerHTML = '';
            const savedVoice = localStorage.getItem('mirrorVoiceName');
            
            // Filter to english voices for cleaner UI (optional)
            const englishVoices = voices.filter(v => v.lang.startsWith('en'));
            const displayVoices = englishVoices.length > 0 ? englishVoices : voices;
            
            if (displayVoices.length === 0) {
                const option = document.createElement('option');
                option.textContent = "System Default / Auto";
                option.value = "";
                voiceSelect.appendChild(option);
            } else {
                displayVoices.forEach((voice) => {
                    const option = document.createElement('option');
                    option.textContent = voice.name;
                    option.value = voice.name;
                    if(voice.name === savedVoice) {
                        option.selected = true;
                    }
                    voiceSelect.appendChild(option);
                });
            }
        }
    }

    if (typeof speechSynthesis !== 'undefined') {
        populateVoiceList();
        if (speechSynthesis.onvoiceschanged !== undefined) {
            speechSynthesis.onvoiceschanged = populateVoiceList;
        }
    }

    window.changeVoice = function() {
        const voiceSelect = document.getElementById('voice-selector');
        if (voiceSelect) {
            localStorage.setItem('mirrorVoiceName', voiceSelect.value);
            speak("Voice profile updated.");
        }
    };

    function speak(text) {
        // Temporarily pause listening while AI is speaking
        if (recognition && voiceActive) {
            recognition.stop();
        }

        // Stop any currently playing audio
        if (currentAudio) {
            currentAudio.pause();
        }
        if (typeof speechSynthesis !== 'undefined') {
            speechSynthesis.cancel();
        }

        // Use Cloud TTS as primary for Raspberry Pi reliability
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=en&client=tw-ob`;
        currentAudio = new Audio(url);
        
        currentAudio.onended = function() {
            // Resume listening after speaking is finished
            if (voiceActive && recognition) {
                try { recognition.start(); } catch(e) {}
            }
        };

        currentAudio.play().catch(err => {
            console.warn("Cloud TTS playback failed, trying built-in TTS fallback", err);
            if (typeof speechSynthesis !== 'undefined') {
                const utterance = new SpeechSynthesisUtterance(text);
                const savedVoiceName = localStorage.getItem('mirrorVoiceName');
                if (savedVoiceName && voices.length > 0) {
                    const selectedVoice = voices.find(v => v.name === savedVoiceName);
                    if (selectedVoice) {
                        utterance.voice = selectedVoice;
                    }
                }
                utterance.onend = currentAudio.onended;
                speechSynthesis.speak(utterance);
            }
        });
    }

    // --- SPEECH RECOGNITION LOGIC ---
    let voiceActive = localStorage.getItem('mirrorVoiceActive') === 'true';
    let recognition;

    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onresult = function(event) {
            const last = event.results.length - 1;
            const originalText = event.results[last][0].transcript.trim();
            const command = originalText.toLowerCase();
            console.log("Voice Command:", command);
            showFeedback('Heard: "' + originalText + '"');

            // Prevent processing empty noise
            if (!command) return;

            // --- COMMAND HANDLING ---
            if (command.includes('music')) {
                speak("Opening the music player.");
                if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
                    if (typeof toggleModal === 'function') toggleModal('modal-music');
                } else {
                    window.location.href = '/';
                }
            } 
            else if (command.includes('weather') || command.includes('dashboard') || command.includes('home')) {
                speak("Heading to the dashboard.");
                if (window.location.pathname !== '/') {
                    window.location.href = '/';
                }
            }
            else if (command.includes('notes')) {
                speak("Opening your smart notes.");
                if (window.location.pathname !== '/notes') {
                    window.location.href = '/notes';
                }
            }
            else if (command.includes('clothes') || command.includes('fitting') || command.includes('change')) {
                speak("Let's pick out an outfit.");
                if (window.location.pathname !== '/customizer') {
                    window.location.href = '/customizer';
                }
            }
            else if (command.includes('doctor') || command.includes('health') || command.includes('medical')) {
                speak("Connecting you to the medical assistant.");
                if (window.location.pathname !== '/doctor') {
                    window.location.href = '/doctor';
                }
            }
            else if (command.includes('canvas') || command.includes('draw') || command.includes('sketch')) {
                speak("Opening the sketch cloth.");
                if (window.location.pathname !== '/canvas') {
                    window.location.href = '/canvas';
                }
            }
            else if (command.includes('calendar') && command.includes('appointment')) {
                const dateMatch = command.match(/in\s+(\d+)\s+([a-z]+)/);
                if (dateMatch) {
                    const day = dateMatch[1].padStart(2, '0');
                    const monthStr = dateMatch[2];
                    const months = { 'january': '01', 'february': '02', 'march': '03', 'april': '04', 'may': '05', 'june': '06', 'july': '07', 'august': '08', 'september': '09', 'october': '10', 'november': '11', 'december': '12' };
                    const month = months[monthStr] || '01';
                    const year = new Date().getFullYear();
                    
                    const dateKey = `${year}-${month}-${day}`;
                    let userNotes = JSON.parse(localStorage.getItem('mirrorNotes')) || {};
                    userNotes[dateKey] = "appointment";
                    localStorage.setItem('mirrorNotes', JSON.stringify(userNotes));
                    
                    if (typeof renderSystemNotes === 'function') renderSystemNotes();
                    if (typeof buildInteractiveCalendar === 'function') buildInteractiveCalendar();
                    
                    showFeedback(`✅ Saved appointment for ${dateMatch[1]} ${monthStr}!`);
                    speak(`Done. I have saved your appointment on ${monthStr} ${dateMatch[1]}.`);
                }
            } else if (command.includes('stop listening') || command.includes('turn off voice')) {
                speak("Turning off voice recognition.");
                stopVoiceRecognition();
            } else {
                let handled = false;
                
                if (window.location.pathname.includes('doctor') && document.getElementById('doctor-input')) {
                    document.getElementById('doctor-input').value = originalText;
                    if (typeof sendDoctorMessage === 'function') sendDoctorMessage();
                    handled = true;
                } else if (window.location.pathname.includes('canvas') && document.getElementById('promptText')) {
                    document.getElementById('promptText').value = originalText;
                    if (typeof generateDesign === 'function') generateDesign();
                    handled = true;
                } else if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
                    document.activeElement.value = originalText;
                    handled = true;
                }

                if (handled) {
                    showFeedback("Entered text automatically.");
                } else {
                    // Generative AI Chat Response
                    showFeedback("Thinking...");
                    fetch('/api/voice_chat', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ text: originalText })
                    })
                    .then(res => res.json())
                    .then(data => {
                        if(data.response) {
                            showFeedback(`AI: "${data.response}"`);
                            speak(data.response);
                        }
                    })
                    .catch(err => {
                        console.error("Voice Chat API Error:", err);
                        showFeedback("Unable to connect to AI server.");
                    });
                }
            }
        };

        recognition.onend = function() {
            // Check if AI is currently speaking. If so, let onend handle the restart.
            const isBuiltInSpeaking = typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking;
            const isCloudAudioSpeaking = currentAudio && !currentAudio.paused && !currentAudio.ended;
            
            if (voiceActive && !isBuiltInSpeaking && !isCloudAudioSpeaking) {
                try {
                    recognition.start();
                } catch(e) {}
            }
        };

        recognition.onerror = function(event) {
            console.error("Speech recognition error:", event.error);
            if (event.error === 'not-allowed') {
                stopVoiceRecognition();
                alert("Microphone access denied. Please allow microphone access to use Voice Recognition.");
            }
        };
    } else {
        console.warn("Voice recognition is not supported in this browser.");
    }

    function showFeedback(text) {
        const textSpan = document.getElementById('voice-indicator-text');
        if (textSpan) {
            const originalText = "Voice Recognition is ON";
            textSpan.innerHTML = text;
            setTimeout(() => {
                if (voiceActive) textSpan.innerHTML = originalText;
            }, 4000);
        }
    }

    function syncUI() {
        const indicator = document.getElementById('voice-indicator');
        if (indicator) {
            indicator.style.display = voiceActive ? 'flex' : 'none';
        }
        
        const btn = document.getElementById('btn-voice');
        const textBtn = document.getElementById('text-voice');
        if (btn && textBtn) {
            if (voiceActive) {
                btn.classList.add('active-toggle');
                textBtn.innerText = "Voice: ON";
            } else {
                btn.classList.remove('active-toggle');
                textBtn.innerText = "Voice Recognition";
            }
        }
    }

    function startVoiceRecognition() {
        if (!recognition) {
            alert("Voice recognition is not supported in this browser.");
            return;
        }
        voiceActive = true;
        localStorage.setItem('mirrorVoiceActive', 'true');
        syncUI();
        speak("Voice Assistant Activated.");
        try {
            recognition.start();
        } catch(err) {
            console.log("Recognition already started");
        }
    }

    function stopVoiceRecognition() {
        voiceActive = false;
        localStorage.setItem('mirrorVoiceActive', 'false');
        syncUI();
        if (recognition) {
            recognition.stop();
        }
        if (currentAudio) {
            currentAudio.pause();
        }
        if (typeof speechSynthesis !== 'undefined') {
            speechSynthesis.cancel();
        }
    }

    // Expose global toggle function
    window.toggleVoiceRecognition = function(e) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        if (voiceActive) {
            stopVoiceRecognition();
        } else {
            startVoiceRecognition();
        }
    };

    // Auto-start on load if it was active
    window.addEventListener('DOMContentLoaded', () => {
        syncUI();
        if (voiceActive && recognition) {
            try {
                recognition.start();
            } catch(e) {}
        }
    });

})();
