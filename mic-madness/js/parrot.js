const ACCENT_DEFS = [
  { id: "en-US", label: "American", emoji: "🇺🇸", test: (voice) => langIs(voice, "en-us") },
  { id: "en-GB", label: "British", emoji: "🇬🇧", test: (voice) => langIs(voice, "en-gb") && !isScottish(voice) },
  { id: "en-AU", label: "Australian", emoji: "🇦🇺", test: (voice) => langIs(voice, "en-au") },
  { id: "en-IE", label: "Irish", emoji: "🇮🇪", test: (voice) => langIs(voice, "en-ie") },
  { id: "en-IN", label: "Indian", emoji: "🇮🇳", test: (voice) => langIs(voice, "en-in") },
  { id: "en-ZA", label: "South African", emoji: "🇿🇦", test: (voice) => langIs(voice, "en-za") },
  { id: "en-NZ", label: "New Zealand", emoji: "🇳🇿", test: (voice) => langIs(voice, "en-nz") },
  { id: "en-CA", label: "Canadian", emoji: "🇨🇦", test: (voice) => langIs(voice, "en-ca") },
  { id: "en-SCT", label: "Scottish", emoji: "🏴", test: isScottish },
  { id: "en-JM", label: "Jamaican", emoji: "🇯🇲", test: isJamaican },
  { id: "en-NG", label: "Nigerian", emoji: "🇳🇬", test: (voice) => langIs(voice, "en-ng") },
  { id: "en-029", label: "Caribbean", emoji: "🌴", test: (voice) => langIs(voice, "en-029") && !isJamaican(voice) },
  { id: "en-SG", label: "Singapore", emoji: "🦁", test: (voice) => langIs(voice, "en-sg") },
  { id: "en-PH", label: "Philippine", emoji: "🇵🇭", test: (voice) => langIs(voice, "en-ph") },
  { id: "en-HK", label: "Hong Kong", emoji: "🇭🇰", test: (voice) => langIs(voice, "en-hk") },
];

const PIRATE_WORDS = {
  hello: "ahoy",
  hi: "ahoy",
  hey: "ahoy",
  yes: "aye",
  yeah: "aye",
  yep: "aye",
  no: "nay",
  nope: "nay",
  friend: "matey",
  friends: "mateys",
  buddy: "matey",
  you: "ye",
  your: "yer",
  "you're": "ye be",
  my: "me",
  the: "th'",
  of: "o'",
  for: "fer",
  to: "t'",
  is: "be",
  are: "be",
  am: "be",
  stop: "avast",
  look: "ahoy",
  money: "doubloons",
  food: "grub",
};

function normalizeLang(lang) {
  return String(lang || "")
    .trim()
    .replace(/_/g, "-")
    .toLowerCase();
}

function langIs(voice, prefix) {
  const lang = normalizeLang(voice.lang);
  return lang === prefix || lang.startsWith(`${prefix}-`);
}

function isScottish(voice) {
  const lang = normalizeLang(voice.lang);
  const name = String(voice.name || "").toLowerCase();
  return lang.includes("scotland") || lang === "en-sct" || name.includes("scottish") || name.includes("scotland");
}

function isJamaican(voice) {
  const lang = normalizeLang(voice.lang);
  const name = String(voice.name || "").toLowerCase();
  return lang === "en-jm" || lang.startsWith("en-jm-") || name.includes("jamaican") || name.includes("jamaica");
}

function isEnglishVoice(voice) {
  const lang = normalizeLang(voice.lang);
  return lang === "en" || lang.startsWith("en-");
}

function preferredVoice(voices) {
  const plain = voices.find((voice) => !String(voice.name || "").includes("+"));
  return plain || voices.find((voice) => voice.default) || voices[0] || null;
}

function extraAccentId(voice) {
  const lang = normalizeLang(voice.lang) || "en";
  return `extra:${lang}`;
}

function extraAccentLabel(voice) {
  const lang = normalizeLang(voice.lang);
  if (!lang || lang === "en") return "English";
  return lang.replace(/^en-/, "").toUpperCase();
}

export function listAvailableAccents(voices) {
  const english = (voices || []).filter(isEnglishVoice);
  const used = new Set();
  const accents = [];

  ACCENT_DEFS.forEach((def) => {
    const matches = english.filter(def.test);
    const voice = preferredVoice(matches);
    if (!voice) return;
    matches.forEach((item) => used.add(item.voiceURI || item.name));
    accents.push({
      id: def.id,
      label: def.label,
      emoji: def.emoji,
      voice,
      kind: "accent",
    });
  });

  english.forEach((voice) => {
    const key = voice.voiceURI || voice.name;
    if (used.has(key)) return;
    if (accents.some((accent) => accent.voice && normalizeLang(accent.voice.lang) === normalizeLang(voice.lang))) {
      used.add(key);
      return;
    }
    accents.push({
      id: extraAccentId(voice),
      label: extraAccentLabel(voice),
      emoji: "🗣️",
      voice,
      kind: "accent",
    });
    used.add(key);
  });

  return accents;
}

export function toPirateSpeak(text) {
  return String(text || "").replace(/[A-Za-z']+/g, (word) => {
    const mapped = PIRATE_WORDS[word.toLowerCase()];
    if (!mapped) return word;
    if (word === word.toUpperCase()) return mapped.toUpperCase();
    if (word[0] === word[0].toUpperCase()) return mapped[0].toUpperCase() + mapped.slice(1);
    return mapped;
  });
}

function recognitionClass() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function createParrot(options) {
  const {
    accentGrid,
    pirateToggle,
    talkButton,
    stopTalkButton,
    speakButton,
    replayButton,
    textBox,
    pitchInput,
    rateInput,
    pitchValue,
    rateValue,
    statusEl,
    supportEl,
  } = options;

  const state = {
    accents: [],
    selectedId: "",
    pirate: false,
    listening: false,
    lastSpoken: "",
    recognition: null,
  };

  function setStatus(message, kind = "info") {
    if (!statusEl) return;
    statusEl.hidden = !message;
    statusEl.dataset.kind = kind;
    statusEl.textContent = message || "";
  }

  function currentAccent() {
    return state.accents.find((accent) => accent.id === state.selectedId) || state.accents[0] || null;
  }

  function spokenText() {
    const raw = (textBox.value || "").trim();
    return state.pirate ? toPirateSpeak(raw) : raw;
  }

  function refreshVoiceButtons() {
    const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
    state.accents = listAvailableAccents(voices);
    if (!state.accents.some((accent) => accent.id === state.selectedId)) {
      state.selectedId = state.accents[0]?.id || "";
    }
    accentGrid.innerHTML = "";
    if (!window.speechSynthesis) {
      setStatus("This browser cannot talk back. Try Chrome, Edge, or Safari.", "warn");
      return;
    }
    if (!state.accents.length) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "No English talking voices were found on this device yet.";
      accentGrid.appendChild(empty);
      return;
    }
    state.accents.forEach((accent) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "accent-btn";
      button.dataset.accent = accent.id;
      button.setAttribute("aria-pressed", accent.id === state.selectedId ? "true" : "false");
      button.innerHTML = `<span class="emoji">${accent.emoji}</span><span>${accent.label}</span>`;
      button.addEventListener("click", () => {
        state.selectedId = accent.id;
        refreshVoiceButtons();
      });
      accentGrid.appendChild(button);
    });
  }

  function updateSliderLabels() {
    pitchValue.textContent = Number(pitchInput.value).toFixed(1);
    rateValue.textContent = Number(rateInput.value).toFixed(1);
  }

  function speakNow(text) {
    if (!window.speechSynthesis) {
      setStatus("This browser cannot talk back. Try Chrome, Edge, or Safari.", "warn");
      return;
    }
    const phrase = (text || "").trim();
    if (!phrase) {
      setStatus("Type something or talk first, then the parrot can repeat it.", "warn");
      return;
    }
    const accent = currentAccent();
    const utterance = new SpeechSynthesisUtterance(phrase);
    if (accent?.voice) {
      utterance.voice = accent.voice;
      utterance.lang = accent.voice.lang || "en-US";
    } else {
      utterance.lang = "en-US";
    }
    utterance.pitch = Number(pitchInput.value) || 1;
    utterance.rate = Number(rateInput.value) || 1;
    utterance.onend = () => setStatus("The parrot finished talking.", "ok");
    utterance.onerror = (event) => {
      const reason = event?.error || "";
      if (reason === "interrupted" || reason === "canceled") return;
      setStatus("The parrot could not talk just now. Try again.", "warn");
    };
    state.lastSpoken = phrase;
    replayButton.disabled = false;
    const mode = state.pirate ? "Pirate word-swap" : accent?.label || "English";
    setStatus(`Parrot is talking in ${mode}...`, "ok");
    window.speechSynthesis.cancel();
    window.setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 60);
  }

  function stopListening() {
    state.listening = false;
    talkButton.hidden = false;
    stopTalkButton.hidden = true;
    talkButton.classList.remove("is-hot");
    if (state.recognition) {
      try {
        state.recognition.stop();
      } catch {
        // Already stopped.
      }
    }
  }

  function startListening() {
    const Rec = recognitionClass();
    if (!Rec) {
      setStatus("Talk-in is not supported in this browser. Typing still works!", "warn");
      return;
    }
    window.speechSynthesis?.cancel();
    const recognition = new Rec();
    recognition.lang = currentAccent()?.voice?.lang || "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    state.recognition = recognition;
    state.listening = true;
    talkButton.hidden = true;
    stopTalkButton.hidden = false;
    talkButton.classList.add("is-hot");
    setStatus("Listening... say something, then pause.", "info");

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      textBox.value = transcript.trim();
    };
    recognition.onerror = (event) => {
      const error = event.error || "";
      if (error === "not-allowed" || error === "service-not-allowed") {
        setStatus("The microphone is blocked. Typing still works!", "warn");
      } else if (error === "no-speech") {
        setStatus("The parrot did not hear anything. Try talking again, or type.", "warn");
      } else {
        setStatus("Talk-in could not start. Typing still works!", "warn");
      }
    };
    recognition.onend = () => {
      const heard = (textBox.value || "").trim();
      stopListening();
      if (heard) speakNow(spokenText());
      else if (statusEl.dataset.kind !== "warn") {
        setStatus("The parrot is ready. Talk or type something.", "info");
      }
    };

    try {
      recognition.start();
    } catch {
      stopListening();
      setStatus("Talk-in could not start. Typing still works!", "warn");
    }
  }

  function bind() {
    const Rec = recognitionClass();
    if (!Rec) {
      talkButton.hidden = true;
      stopTalkButton.hidden = true;
      supportEl.hidden = false;
      supportEl.textContent = "Talk-in is not supported in this browser. You can still type, and the parrot can say it back.";
    } else {
      supportEl.hidden = true;
    }

    refreshVoiceButtons();
    if (window.speechSynthesis) {
      window.speechSynthesis.addEventListener("voiceschanged", refreshVoiceButtons);
      let tries = 0;
      const timer = window.setInterval(() => {
        refreshVoiceButtons();
        tries += 1;
        if (state.accents.length || tries >= 20) window.clearInterval(timer);
      }, 250);
    }

    updateSliderLabels();
    pitchInput.addEventListener("input", updateSliderLabels);
    rateInput.addEventListener("input", updateSliderLabels);

    pirateToggle.addEventListener("click", () => {
      state.pirate = !state.pirate;
      pirateToggle.setAttribute("aria-pressed", state.pirate ? "true" : "false");
      pirateToggle.classList.toggle("is-on", state.pirate);
    });

    talkButton.addEventListener("click", startListening);
    stopTalkButton.addEventListener("click", () => {
      stopListening();
      setStatus("Stopped listening.", "info");
    });
    speakButton.addEventListener("click", () => speakNow(spokenText()));
    replayButton.addEventListener("click", () => speakNow(state.lastSpoken || spokenText()));
    replayButton.disabled = true;
  }

  return {
    bind,
    stop() {
      stopListening();
      window.speechSynthesis?.cancel();
    },
    refreshVoiceButtons,
  };
}
