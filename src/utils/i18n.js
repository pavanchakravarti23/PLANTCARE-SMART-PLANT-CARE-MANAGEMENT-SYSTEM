/**
 * Multilingual Dictionary (English, Hindi, Kannada) & Web Speech Voice Input Helper.
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', speechLang: 'en-IN' },
  { code: 'hi', label: 'हिन्दी (Hindi)', speechLang: 'hi-IN' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)', speechLang: 'kn-IN' }
];

const TRANSLATIONS = {
  en: {
    nav_dashboard: 'Dashboard',
    nav_plants: 'My Plants',
    nav_community: 'Field & Community',
    nav_calendar: 'Care Calendar',
    nav_reminders: 'Reminders',
    nav_growth: 'Growth Diary',
    nav_recommendations: 'Agri & Care Guide',
    nav_rewards: 'Rewards',
    nav_insights: 'Impact & Insights',
    nav_settings: 'Settings',
    role_workspace: 'Workspace Mode',
    role_citizen: 'Citizen',
    role_farmer: 'Farmer',
    role_officer: 'Officer',
    btn_add_plant: 'Add Plant',
    btn_schedule: 'Schedule Care',
    btn_reminders: 'Reminders',
    btn_location: 'Location',
    btn_speak: 'Speak Note',
    dash_weekly_progress: 'Weekly Care Progress',
    dash_upcoming: 'Upcoming Care Activities',
    dash_recent: 'Recent Plant Activity',
    dash_spray_24h: '24-Hour Safe-Spraying Forecast Strip',
    kpi_total_plants: 'Total Plants',
    kpi_due_today: 'Tasks Due Today',
    kpi_overdue: 'Overdue Tasks',
    kpi_completed: 'Completed Tasks',
    outbreak_alert_title: '5 km Outbreak Risk Zone Alert'
  },
  hi: {
    nav_dashboard: 'डैशबोर्ड',
    nav_plants: 'मेरे पौधे',
    nav_community: 'खेत और समुदाय',
    nav_calendar: 'देखभाल कैलेंडर',
    nav_reminders: 'रिमाइंडर',
    nav_growth: 'विकास डायरी',
    nav_recommendations: 'कृषि और देखभाल गाइड',
    nav_rewards: 'पुरस्कार',
    nav_insights: 'प्रभाव और रिपोर्ट',
    nav_settings: 'सेटिंग्स',
    role_workspace: 'कार्य मोड',
    role_citizen: 'नागरिक',
    role_farmer: 'किसान',
    role_officer: 'अधिकारी',
    btn_add_plant: 'पौधा जोड़ें',
    btn_schedule: 'कार्य तय करें',
    btn_reminders: 'रिमाइंडर',
    btn_location: 'स्थान',
    btn_speak: 'बोलकर लिखें',
    dash_weekly_progress: 'साप्ताहिक देखभाल प्रगति',
    dash_upcoming: 'आगामी देखभाल कार्य',
    dash_recent: 'हाल की गतिविधि',
    dash_spray_24h: '24-घंटे सुरक्षित छिड़काव विंडो',
    kpi_total_plants: 'कुल पौधे',
    kpi_due_today: 'आज के कार्य',
    kpi_overdue: 'लंबित कार्य',
    kpi_completed: 'पूर्ण कार्य',
    outbreak_alert_title: '5 किमी प्रकोप जोखिम चेतावनी'
  },
  kn: {
    nav_dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    nav_plants: 'ನನ್ನ ಸಸಿಗಳು',
    nav_community: 'ಕೃಷಿ ಮತ್ತು ಸಮುದಾಯ',
    nav_calendar: 'ಆರೈಕೆ ಕ್ಯಾಲೆಂಡರ್',
    nav_reminders: 'ಜ್ಞಾಪನೆಗಳು',
    nav_growth: 'ಬೆಳವಣಿಗೆ ಡೈರಿ',
    nav_recommendations: 'ಕೃಷಿ ಮತ್ತು ಆರೈಕೆ ಮಾರ್ಗದರ್ಶಿ',
    nav_rewards: 'ಬಹುಮಾನಗಳು',
    nav_insights: 'ಪರಿಣಾಮ ಮತ್ತು ವರದಿ',
    nav_settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    role_workspace: 'ಕಾರ್ಯ ವಿಧಾನ',
    role_citizen: 'ನಾಗರಿಕ',
    role_farmer: 'ರೈತ',
    role_officer: 'ಅಧಿಕಾರಿ',
    btn_add_plant: 'ಸಸಿ ಸೇರಿಸಿ',
    btn_schedule: 'ಆರೈಕೆ ನಿಗದಿ',
    btn_reminders: 'ಜ್ಞಾಪನೆಗಳು',
    btn_location: 'ಸ್ಥಳ',
    btn_speak: 'ಮಾತನಾಡಿ ಬರೆಯಿರಿ',
    dash_weekly_progress: 'ವಾರದ ಆರೈಕೆ ಪ್ರಗತಿ',
    dash_upcoming: 'ಮುಂದಿನ ಆರೈಕೆ ಕೆಲಸಗಳು',
    dash_recent: 'ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ',
    dash_spray_24h: '24-ಗಂಟೆ ಸುರಕ್ಷಿತ ಸಿಂಪಡಣೆ ಸಮಯ',
    kpi_total_plants: 'ಒಟ್ಟು ಸಸಿಗಳು',
    kpi_due_today: 'ಇಂದಿನ ಕೆಲಸಗಳು',
    kpi_overdue: 'ಬಾಕಿ ಕೆಲಸಗಳು',
    kpi_completed: 'ಪೂರ್ಣಗೊಂಡ ಕೆಲಸಗಳು',
    outbreak_alert_title: '5 ಕಿ.ಮೀ ರೋಗ ಹರಡುವಿಕೆ ಎಚ್ಚರಿಕೆ'
  }
};

export function t(key, lang = 'en') {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  return dict[key] || TRANSLATIONS.en[key] || key;
}

export function getSpeechLang(lang = 'en') {
  return SUPPORTED_LANGUAGES.find((l) => l.code === lang)?.speechLang || 'en-IN';
}

export function isVoiceInputSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

/**
 * Starts browser Web Speech dictation and appends spoken text into targetTextarea.
 */
export function startVoiceDictation(targetTextarea, lang = 'en', { onStart, onEnd, onError } = {}) {
  if (!isVoiceInputSupported()) {
    onError?.('Voice dictation requires Chrome or Edge Web Speech support.');
    return null;
  }
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRec();
  recognition.lang = getSpeechLang(lang);
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => onStart?.();
  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript?.trim();
    if (transcript && targetTextarea) {
      const existing = targetTextarea.value.trim();
      targetTextarea.value = existing ? `${existing} ${transcript}` : transcript;
      targetTextarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };
  recognition.onerror = (evt) => {
    onError?.(evt?.error === 'not-allowed' ? 'Microphone permission denied.' : 'Could not capture speech.');
  };
  recognition.onend = () => onEnd?.();

  recognition.start();
  return recognition;
}
