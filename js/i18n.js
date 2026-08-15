/**
 * Agri-Load Internationalization (i18n) and Voice Adaptation Module
 * Supports English, Telugu, Hindi, Tamil with Speech Synthesis and Voice Recognition.
 */

(function () {
  const STORAGE_KEY = 'agri-load-lang';
  const SUPPORTED_LANGS = ['en', 'te', 'hi', 'ta'];
  const LANG_LOCALES = {
    en: 'en-IN',
    te: 'te-IN',
    hi: 'hi-IN',
    ta: 'ta-IN'
  };

  const LANG_NAMES = {
    en: 'English',
    te: 'తెలుగు (Telugu)',
    hi: 'हिन्दी (Hindi)',
    ta: 'தமிழ் (Tamil)'
  };

  let currentLang = localStorage.getItem(STORAGE_KEY) || 'en';
  if (!SUPPORTED_LANGS.includes(currentLang)) {
    currentLang = 'en';
  }

  const translations = {};
  const listeners = [];

  // Fallback inline cache in case fetch from local file:// protocol is restricted by browser security
  const embeddedFallback = {
    en: {
      "nav": { "brand": "Agri-Load", "tagline": "Pooling for Farmers & Travelers", "home": "Home", "farmerPortal": "Farmer Portal", "travelerPortal": "Traveler Portal", "map": "Map", "marketRates": "Market Rates", "paymentHistory": "Payment History", "getStarted": "Get Started", "login": "Login / Sign Up", "logout": "Logout", "accessibility": "Voice Mode" },
      "accessibility": { "title": "Accessibility Voice Mode", "modeOn": "Accessibility Mode ON", "modeOff": "Accessibility Mode OFF", "stepGuideTitle": "📋 Step by Step Voice Guide", "voiceControlsTitle": "🎧 Voice Navigation", "repeat": "🔊 Repeat Spoken Instructions", "stop": "🔇 Stop Speaking" },
      "hero": { "badge": "Smart Rural Logistics", "title": "Agri-Load 🚜🚗", "subtitle": "Pooling for Farmers & Travelers", "demoButton": "Demo Mode", "learnMore": "Learn More" }
    }
  };

  async function loadLanguage(lang) {
    if (translations[lang]) {
      return translations[lang];
    }
    try {
      const res = await fetch(`locales/${lang}.json`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const data = await res.json();
      translations[lang] = data;
      return data;
    } catch (e) {
      console.warn(`Could not fetch locales/${lang}.json, checking embedded`, e);
      return embeddedFallback[lang] || embeddedFallback['en'] || {};
    }
  }

  function getNestedTranslation(obj, path) {
    if (!obj) return null;
    const parts = path.split('.');
    let cur = obj;
    for (const part of parts) {
      if (cur && typeof cur === 'object' && part in cur) {
        cur = cur[part];
      } else {
        return null;
      }
    }
    return cur;
  }

  function translateDOM() {
    const dict = translations[currentLang] || translations['en'] || {};

    // Elements with data-i18n
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = getNestedTranslation(dict, key) || getNestedTranslation(translations['en'], key);
      if (val) {
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          el.value = val;
        } else {
          el.textContent = val;
        }
      }
    });

    // Elements with data-i18n-html
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      const val = getNestedTranslation(dict, key) || getNestedTranslation(translations['en'], key);
      if (val) {
        el.innerHTML = val;
      }
    });

    // Placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      const val = getNestedTranslation(dict, key) || getNestedTranslation(translations['en'], key);
      if (val) {
        el.setAttribute('placeholder', val);
      }
    });

    // Titles / Tooltips / Aria labels
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      const val = getNestedTranslation(dict, key) || getNestedTranslation(translations['en'], key);
      if (val) {
        el.setAttribute('title', val);
        el.setAttribute('aria-label', val);
      }
    });

    // Update select dropdowns value if present
    document.querySelectorAll('.language-select-dropdown').forEach((sel) => {
      sel.value = currentLang;
    });

    // Update html lang attribute
    document.documentElement.lang = currentLang;
  }

  const i18n = {
    getLanguage: () => currentLang,
    getLocaleCode: () => LANG_LOCALES[currentLang] || 'en-IN',
    getSupportedLanguages: () => SUPPORTED_LANGS,
    getLanguageName: (code) => LANG_NAMES[code] || code,

    setLanguage: async function (lang) {
      if (!SUPPORTED_LANGS.includes(lang)) return;
      currentLang = lang;
      localStorage.setItem(STORAGE_KEY, lang);
      await loadLanguage(lang);
      translateDOM();

      // Announce language change if accessibility mode is on
      if (document.body.classList.contains('accessibility-mode')) {
        const announcement = this.t('accessibility.modeOn') || `Language set to ${LANG_NAMES[lang]}`;
        this.speak(announcement);
      }

      listeners.forEach((fn) => fn(lang));
    },

    onLanguageChange: function (fn) {
      listeners.push(fn);
    },

    t: function (key, fallback = '') {
      const dict = translations[currentLang] || translations['en'] || {};
      const val = getNestedTranslation(dict, key);
      if (val !== null && val !== undefined) return val;
      const enVal = getNestedTranslation(translations['en'], key);
      if (enVal !== null && enVal !== undefined) return enVal;
      return fallback || key;
    },

    // Adapts SpeechSynthesis voice to the active language
    speak: function (textOrKey, onEnd) {
      const synth = window.speechSynthesis;
      if (!synth) {
        console.warn('Speech Synthesis not supported by this browser');
        return;
      }

      synth.cancel(); // Stop prior speech

      // Determine text
      const textToSpeak = this.t(textOrKey, textOrKey);
      if (!textToSpeak) return;

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      const targetLang = LANG_LOCALES[currentLang] || 'en-IN';
      utterance.lang = targetLang;
      utterance.rate = 0.92; // Clear pacing for non-literate comprehension
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      // Select matching voice if available
      const voices = synth.getVoices ? synth.getVoices() : [];
      const matchingVoice = voices.find((v) => v.lang === targetLang || v.lang.startsWith(currentLang));
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }

      if (onEnd) {
        utterance.onend = onEnd;
      }

      synth.speak(utterance);
    },

    // Stops any active speech
    stopSpeaking: function () {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    },

    // Initializes i18n
    init: async function () {
      await loadLanguage('en'); // Always preload English
      if (currentLang !== 'en') {
        await loadLanguage(currentLang);
      }
      translateDOM();

      // Bind all language switcher dropdowns
      document.querySelectorAll('.language-select-dropdown').forEach((sel) => {
        sel.value = currentLang;
        sel.addEventListener('change', (e) => {
          this.setLanguage(e.target.value);
        });
      });
    }
  };

  window.i18n = i18n;

  // Auto-init on DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => i18n.init());
  } else {
    i18n.init();
  }
})();
