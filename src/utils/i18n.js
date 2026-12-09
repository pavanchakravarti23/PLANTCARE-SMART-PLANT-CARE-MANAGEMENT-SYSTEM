/**
 * Multilingual Dictionary & Live DOM Translator (English, Hindi, Kannada) + Web Speech Voice Input Helper.
 * Translates UI headings, buttons, dropdown options, status badges, KPI cards, forms, and tabs
 * while cleanly preserving untranslatable proper nouns, scientific botanical names, numbers, and units in English.
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', speechLang: 'en-IN' },
  { code: 'hi', label: 'हिन्दी (Hindi)', speechLang: 'hi-IN' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)', speechLang: 'kn-IN' }
];

/**
 * Scheduled & regional Indian languages supported by browser Web Speech API
 * paired with ISO 639-1 translation codes.
 */
export const INDIAN_SPEECH_LANGUAGES = [
  { code: 'hi-IN', iso: 'hi', label: 'हिन्दी · Hindi' },
  { code: 'kn-IN', iso: 'kn', label: 'ಕನ್ನಡ · Kannada' },
  { code: 'te-IN', iso: 'te', label: 'తెలుగు · Telugu' },
  { code: 'ta-IN', iso: 'ta', label: 'தமிழ் · Tamil' },
  { code: 'ml-IN', iso: 'ml', label: 'മലയാളം · Malayalam' },
  { code: 'mr-IN', iso: 'mr', label: 'मराठी · Marathi' },
  { code: 'gu-IN', iso: 'gu', label: 'ગુજરાતી · Gujarati' },
  { code: 'bn-IN', iso: 'bn', label: 'বাংলা · Bengali' },
  { code: 'pa-IN', iso: 'pa', label: 'ਪੰਜਾਬੀ · Punjabi' },
  { code: 'or-IN', iso: 'or', label: 'ଓଡ଼ିଆ · Odia' },
  { code: 'as-IN', iso: 'as', label: 'অসমীয়া · Assamese' },
  { code: 'ur-IN', iso: 'ur', label: 'اردو · Urdu' },
  { code: 'ne-IN', iso: 'ne', label: 'नेपाली · Nepali' },
  { code: 'kok-IN', iso: 'gom', label: 'कोंकणी · Konkani' },
  { code: 'sa-IN', iso: 'sa', label: 'संस्कृतम् · Sanskrit' },
  { code: 'en-IN', iso: 'en', label: 'English (India)' }
];

export function renderSpeechLangOptionsHtml(activeAppLang = 'en') {
  const defaultCode = getSpeechLang(activeAppLang);
  return INDIAN_SPEECH_LANGUAGES.map(
    (l) =>
      `<option value="${l.code}" ${l.code === defaultCode ? 'selected' : ''}>${l.label}</option>`
  ).join('');
}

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

/**
 * Exact phrase dictionaries for automatic full-UI translation into Hindi and Kannada.
 * Untranslatable words, brand names, scientific binomials, and user data fall back to English cleanly.
 */
const PHRASE_DICT = {
  hi: {
    // Chrome, sidebar, mobile bottom nav & workspaces
    'Grow Better, Care Smarter': 'बेहतर उगाएं, समझदारी से देखभाल करें',
    'Online · Open APIs': 'ऑनलाइन · ओपन एपीआई',
    'Online · Supabase Live': 'ऑनलाइन · सुपाबेस लाइव',
    'Offline — Reconnect': 'ऑफलाइन — पुनः कनेक्ट करें',
    'Location pending': 'स्थान प्रतीक्षारत',
    'Home': 'होम',
    'Plants': 'पौधे',
    'Hub': 'हब',
    'Calendar': 'कैलेंडर',
    'Settings': 'सेटिंग्स',
    'Citizen & Home Garden Workspace': 'नागरिक और गृह उद्यान कार्यक्षेत्र',
    'Farmer Field Workspace': 'किसान खेत कार्यक्षेत्र',
    'Agricultural Officer Console': 'कृषि अधिकारी कंसोल',

    // Dashboard & Weather
    'Quick Schedule Task': 'त्वरित कार्य तय करें',
    'Quick Add Plant': 'त्वरित पौधा जोड़ें',
    'Add Your First Plant': 'अपना पहला पौधा जोड़ें',
    'Load Sample Garden': 'नमूना बगीचा लोड करें',
    'Add First Plant': 'पहला पौधा जोड़ें',
    'Load Demo Data (5 Plants)': 'डेमो डेटा लोड करें (5 पौधे)',
    'Start Your Smart Plant Care Routine': 'अपनी स्मार्ट पौध देखभाल दिनचर्या शुरू करें',
    'All caught up for today. Your garden is on schedule.': 'आज का सारा काम पूरा है। आपका बगीचा समय पर है।',
    'Live Temp / Wind': 'वर्तमान तापमान / हवा',
    'Observed 7d Rain': 'पिछले 7 दिन की वर्षा',
    'Today ET₀ / UV': 'आज की ET₀ / UV',
    'Sun (Rise / Set)': 'सूर्योदय / सूर्यास्त',
    'Normal Care Window': 'सामान्य देखभाल समय',
    'Safe Spraying Window Now': 'अभी सुरक्षित छिड़काव समय',
    'High Evaporation Alert': 'उच्च वाष्पीकरण चेतावनी',
    'Hold Irrigation — Rain Predicted': 'सिंचाई रोकें — बारिश का अनुमान',
    'Hold — Recent Observed Rain': 'रोकें — हाल ही में वर्षा दर्ज',
    'Heatwave Irrigation Boost': 'लू सिंचाई वृद्धि सलाह',
    'View all': 'सभी देखें',
    'Inspect 5 km Ring': '5 किमी दायरा देखें',
    'Open Hub': 'हब खोलें',
    'Safe': 'सुरक्षित',
    'Wind': 'तेज हवा',
    'Heat': 'तेज गर्मी',
    'Rain': 'बारिश',
    'Done': 'पूर्ण',
    'Completed': 'पूर्ण',
    'Pending Field Reports': 'लंबित खेत रिपोर्ट',
    'Active Advisories': 'सक्रिय सलाह',
    'Real-time ward broadcasts': 'रीयल-टाइम वार्ड प्रसारण',
    'Registered Plots & Trees': 'पंजीकृत खेत और वृक्ष',
    'Logged Irrigation': 'दर्ज सिंचाई',
    'Measured pump/drip logs': 'मापे गए पंप/ड्रिप लॉग',
    'Medium priority queue': 'मध्यम प्राथमिकता सूची',
    'High priority attention': 'उच्च प्राथमिकता ध्यान',
    'Zero overdue': 'कोई लंबित नहीं',
    'Recent Plant Activity': 'हाल की पौध गतिविधि',
    'No pending care activities right now. Schedule a watering or fertilising routine.': 'अभी कोई लंबित देखभाल कार्य नहीं है।',
    'No completed activities recorded yet. Complete a task above to earn +10 reward points.': 'अभी तक कोई पूर्ण गतिविधि दर्ज नहीं है। +10 अंक पाने के लिए कार्य पूरा करें।',
    'Green = Safe (<15 km/h wind, <34°C, <40% rain)': 'हरा = सुरक्षित (<15 km/h हवा, <34°C, <40% वर्षा)',

    // Plant CRUD, Categories, Locations & Sunlight
    'All Categories': 'सभी श्रेणियां',
    'All Locations': 'सभी स्थान',
    'Indoor plants': 'इनडोर पौधे',
    'Outdoor plants': 'आउटडोर पौधे',
    'Flowering plants': 'फूलों के पौधे',
    'Succulents': 'सकुलेंट्स',
    'Herbs': 'जड़ी-बूटियां',
    'Trees': 'वृक्ष',
    'Vegetables': 'सब्जियां',
    'Balcony': 'बालकनी',
    'Living room': 'लिविंग रूम',
    'Bedroom': 'बेडरूम',
    'Kitchen': 'रसोई',
    'Garden': 'बगीचा',
    'Terrace': 'छत',
    'Full sun (6+ hrs)': 'पूर्ण धूप (6+ घंटे)',
    'Bright indirect light': 'तेज अप्रत्यक्ष रोशनी',
    'Partial sun (3-5 hrs)': 'आंशिक धूप (3-5 घंटे)',
    'Low to medium light': 'कम से मध्यम रोशनी',
    'No Plants Registered Yet': 'अभी कोई पौधा पंजीकृत नहीं है',
    'No Matching Plants': 'कोई मेल खाने वाला पौधा नहीं मिला',
    'Reset Filters': 'फ़िल्टर रीसेट करें',
    'View': 'देखें',
    'Edit': 'संपादित करें',
    'Delete': 'हटाएं',
    'Cancel': 'रद्द करें',
    'Save': 'सहेजें',
    'Add': 'जोड़ें',
    'Complete': 'पूर्ण करें',
    'Open Diary': 'डायरी खोलें',
    'Back to My Plants': 'मेरे पौधों पर लौटें',
    'No upcoming care scheduled': 'कोई आगामी देखभाल निर्धारित नहीं',
    'Sunlight Preference': 'धूप की आवश्यकता',
    'Watering Interval': 'सिंचाई अंतराल',
    'Fertilising Interval': 'उर्वरक अंतराल',
    'Date Added': 'जोड़ने की तिथि',
    'No care notes added yet.': 'अभी कोई देखभाल नोट नहीं जोड़ा गया।',
    'Search by plant name, variety, or location...': 'पौधे के नाम, किस्म या स्थान से खोजें...',

    // Care Scheduler & Activity Types
    'Watering': 'सिंचाई (पानी देना)',
    'Fertilising': 'उर्वरक देना',
    'Pruning': 'छंटाई',
    'Repotting': 'रीपॉटिंग (गमला बदलना)',
    'Sunlight check': 'धूप जांच',
    'General maintenance': 'सामान्य देखभाल',
    'Custom activity': 'अन्य गतिविधि',
    'Does not repeat': 'दोहराया नहीं जाता',
    'Every day': 'प्रतिदिन',
    'Every 2 days': 'हर 2 दिन में',
    'Every 3 days': 'हर 3 दिन में',
    'Every week': 'हर सप्ताह',
    'Every 2 weeks': 'हर 2 सप्ताह में',
    'Every month': 'हर महीने',
    'Custom interval': 'कस्टम अंतराल',
    'Today': 'आज',
    'Monthly': 'मासिक',
    'Weekly': 'साप्ताहिक',
    'Daily Task List': 'दैनिक कार्य सूची',
    'Paused': 'रोका गया',
    'No tasks': 'कोई कार्य नहीं',
    'No pending care schedules. Click "Schedule Care" to create a recurring routine.': 'कोई लंबित कार्यक्रम नहीं है।',
    'Pause recurring schedule': 'आवर्ती कार्य रोकें',
    'Resume recurring schedule': 'आवर्ती कार्य पुनः शुरू करें',
    'Sun': 'रवि',
    'Mon': 'सोम',
    'Tue': 'मंगल',
    'Wed': 'बुध',
    'Thu': 'गुरु',
    'Fri': 'शुक्र',
    'Sat': 'शनि',

    // Reminders & Status Badges
    'Priority Reminder Engine': 'प्राथमिकता रिमाइंडर इंजन',
    'All Active': 'सभी सक्रिय',
    'Overdue': 'समय समाप्त',
    'Due Today': 'आज देय',
    'Upcoming': 'आगामी',
    'Skipped': 'छोड़ा गया',
    'High Priority': 'उच्च प्राथमिकता',
    'Medium Priority': 'मध्यम प्राथमिकता',
    'Normal Priority': 'सामान्य प्राथमिकता',
    'Resolved': 'निस्तारित',
    'Snooze +1d': '1 दिन टालें',
    'Snooze': 'टालें',
    'Reschedule': 'पुनः निर्धारित करें',
    'Skip': 'छोड़ें',
    'Enable Notifications': 'सूचनाएं चालू करें',
    'Notifications Permitted': 'सूचनाएं अनुमत हैं',
    'No Reminders in This Queue': 'इस सूची में कोई रिमाइंडर नहीं',
    'You have no pending care reminders right now.': 'अभी आपका कोई देखभाल रिमाइंडर लंबित नहीं है।',

    // Growth Diary
    'Plant Growth Diary': 'पौध विकास डायरी',
    'Visual Growth Tracking:': 'दृश्य विकास ट्रैकिंग:',
    'Filter by Plant:': 'पौधे के अनुसार फ़िल्टर:',
    'All Plants': 'सभी पौधे',
    'Before & After Comparison': 'पहले और बाद की तुलना',
    'Compare any two chronological entries for a plant.': 'एक पौधे की किन्हीं दो तिथियों की तुलना करें।',
    'Before Entry': 'पहले की प्रविष्टि',
    'After Entry': 'बाद की प्रविष्टि',
    'No Growth Entries Yet': 'अभी कोई विकास प्रविष्टि नहीं है',
    'Log Growth Entry': 'विकास प्रविष्टि दर्ज करें',

    // Recommendations / Agri Guide
    'Plant Care Guide': 'पौध देखभाल गाइड',
    'NPK & Compost Calculator': 'NPK और खाद कैलकुलेटर',
    'Crop Symptom Triage (IPM)': 'फसल लक्षण जांच (IPM)',
    'Rule-Based General Guidance (Non-AI):': 'नियम-आधारित सामान्य मार्गदर्शन (गैर-AI):',
    'Exact Species Match': 'सटीक प्रजाति मिलान',
    'Category General Guidance': 'श्रेणी सामान्य मार्गदर्शन',
    'Starting Watering Interval': 'प्रारंभिक सिंचाई अंतराल',
    'Starting Fertilising Cadence': 'प्रारंभिक उर्वरक अंतराल',
    'Recommended Soil': 'अनुशंसित मिट्टी',
    'Care Guidance Breakdown': 'देखभाल मार्गदर्शन विवरण',
    'Suggested Starting Care Activities': 'सुझाए गए प्रारंभिक देखभाल कार्य',
    'Customise': 'अनुकूलित करें',
    'Practical Care Tips': 'व्यावहारिक देखभाल सुझाव',
    'Plot & Soil Health Card Inputs': 'खेत और मृदा स्वास्थ्य कार्ड विवरण',
    'Calculated Dosage': 'गणना की गई मात्रा',
    'Crop': 'फसल',
    'Soil pH': 'मिट्टी का pH',
    'Plot Area': 'खेत का क्षेत्रफल',
    'Area Unit': 'इकाई',
    'Acres': 'एकड़',
    'Hectares': 'हेक्टेयर',
    'Sq. ft': 'वर्ग फुट',
    'Nitrogen (N)': 'नाइट्रोजन (N)',
    'Phosphorus (P₂O₅)': 'फॉस्फोरस (P₂O₅)',
    'Potassium (K₂O)': 'पोटाश (K₂O)',
    'Organic Compost / FYM': 'जैविक खाद / गोबर खाद',
    'Recommended Split Application': 'विभाजित उपयोग अनुसूची',
    'IPM First-Aid & Escalation': 'IPM प्राथमिक उपचार और सलाह',

    // Community Hub Tabs, Map, Directions, Plots, Ledger, Trees & Officer Queue
    'Live Map & Services': 'लाइव मैप और सेवाएं',
    'Directions': 'दिशा-निर्देश',
    'Clear Route': 'मार्ग हटाएं',
    'Change Location': 'स्थान बदलें',
    'Scan Nearby Services': 'आसपास की सेवाएं खोजें',
    'Log Actual Watering': 'वास्तविक सिंचाई दर्ज करें',
    'Add Field Plot': 'खेत प्लॉट जोड़ें',
    'Post Mandi Rate': 'मंडी भाव दर्ज करें',
    'Log Expense / Sale': 'खर्च / बिक्री दर्ज करें',
    'Adopt Tree': 'पौधा गोद लें',
    'Report Field Issue': 'खेत समस्या रिपोर्ट करें',
    'Publish Official Advisory': 'आधिकारिक सलाह जारी करें',
    'Your Location': 'आपका स्थान',
    'Red 5 km Circle:': 'लाल 5 किमी घेरा:',
    'Verified Outbreak Risk Zone': 'सत्यापित प्रकोप जोखिम क्षेत्र',
    'Adopted Trees': 'गोद लिए वृक्ष',
    'Nearby Nurseries & Agri Offices': 'नजदीकी नर्सरी और कृषि कार्यालय',
    'Within 15 km via OpenStreetMap Overpass API': 'OpenStreetMap के माध्यम से 15 किमी के भीतर',
    'Crop Rotation Advisor': 'फसल चक्र सलाहकार',
    'Soil & Irrigation': 'मिट्टी और सिंचाई',
    'Sowing Date': 'बुवाई की तिथि',
    'Crop ET₀ Target': 'फसल ET₀ लक्ष्य',
    'Actual Measured Irrigation Logs': 'मापी गई सिंचाई के लॉग',
    'No Agricultural Plots Added Yet': 'अभी कोई कृषि प्लॉट नहीं जोड़ा गया है',
    'Total Logged Expenses': 'कुल दर्ज खर्च',
    'Harvest Revenue': 'फसल बिक्री आय',
    'Net Balance': 'शुद्ध लाभ / शेष',
    'Actual Cost / kg': 'वास्तविक लागत / किग्रा',
    'Verified Local Mandi Rates': 'सत्यापित स्थानीय मंडी भाव',
    'Crop Expense & Harvest Ledger': 'फसल खर्च और उपज खाता',
    'Adopt a Community Sapling': 'सामुदायिक पौधा गोद लें',
    'Civic Survival Rate': 'नागरिक जीवित रहने की दर',
    '30-Day+ Audited': '30-दिन+ सत्यापित',
    'Water (+10)': 'पानी (+10)',
    'Survival Audit (+15)': 'जीवित जांच (+15)',
    'Thriving': 'स्वस्थ और बढ़ता हुआ',
    'Needs Water': 'पानी की आवश्यकता',
    'Needs Care': 'देखभाल आवश्यक',
    'At Risk': 'खतरे में',
    'Attention Needed': 'ध्यान देने योग्य',
    'Planted (Day 1)': 'रोपा गया (दिन 1)',
    '30-Day Verified': '30-दिन सत्यापित',
    '60-Day Verified': '60-दिन सत्यापित',
    '90-Day Verified': '90-दिन सत्यापित',
    'All Reports': 'सभी रिपोर्ट',
    'Verified Solutions': 'सत्यापित समाधान',
    'Verify': 'सत्यापित करें',
    'Resolve': 'हल करें',
    'Dismiss': 'खारिज करें',
    'Promote to Advisory': 'सलाह के रूप में प्रसारित करें',
    'Officer Note:': 'अधिकारी टिप्पणी:',
    'Verified Bio-Control Solution:': 'सत्यापित जैव-नियंत्रण समाधान:',
    'No matching field reports or verified solutions found.': 'कोई मेल खाने वाली रिपोर्ट या समाधान नहीं मिला।',
    'Search verified crop solutions, pests, bio-control...': 'सत्यापित समाधान, कीट या जैव-नियंत्रण खोजें...',

    // Crops, Stages, Soils, Irrigation
    'Seedling': 'अंकुर अवस्था',
    'Vegetative': 'वानस्पतिक अवस्था',
    'Flowering': 'फूल आने की अवस्था',
    'Fruiting / Grain Fill': 'फल / दाना भरने की अवस्था',
    'Harvest Ready': 'कटाई के लिए तैयार',
    'Drip irrigation': 'ड्रिप (टपक) सिंचाई',
    'Sprinkler': 'फव्वारा (स्प्रिंकलर) सिंचाई',
    'Flood / Furrow': 'नाली / खुला पानी सिंचाई',
    'Rain-fed / Manual': 'वर्षा आधारित / हाथ से सिंचाई',
    'Loamy': 'दोमट मिट्टी',
    'Clayey': 'चिकनी मिट्टी',
    'Sandy': 'बलुई मिट्टी',
    'Red / Laterite': 'लाल / लैटेराइट मिट्टी',
    'Black Cotton (Vertisol)': 'काली मिट्टी',
    'Tomato': 'टमाटर',
    'Rice (Paddy)': 'धान (चावल)',
    'Wheat': 'गेहूं',
    'Mustard': 'सरसों',
    'Maize': 'मक्का',
    'Potato': 'आलू',
    'Cotton': 'कपास',
    'Chickpea (Chana)': 'चना',
    'Groundnut': 'मूंगफली',
    'Onion': 'प्याज',

    // Rewards & Insights
    'Total Reward Points': 'कुल पुरस्कार अंक',
    '+10 per completed care task': 'प्रति पूर्ण कार्य +10 अंक',
    'Current Care Streak': 'वर्तमान देखभाल स्ट्रीक',
    'Weekly Consistency': 'साप्ताहिक नियमितता',
    'Active days in last 7 days': 'पिछले 7 दिनों में सक्रिय दिन',
    'Badges Unlocked': 'प्राप्त बैज',
    'Milestone achievements': 'उपलब्धि सम्मान',
    'Monthly Care Progress': 'मासिक देखभाल प्रगति',
    'Achievement Badges': 'उपलब्धि बैज',
    'Unlocked': 'प्राप्त',
    'Care & Community Impact Report': 'देखभाल और सामुदायिक प्रभाव रिपोर्ट',
    'Print / Save PDF Report': 'रिपोर्ट प्रिंट / PDF सहेजें',
    'Registered Plants & Plots': 'पंजीकृत पौधे और प्लॉट',
    'Completed Activities': 'पूर्ण गतिविधियां',
    'Water Saved (Rain-Guard)': 'बचाया गया पानी (रेन-गार्ड)',
    'Software-only ET₀ & rain model': 'सॉफ्टवेयर-आधारित ET₀ और वर्षा मॉडल',
    'Community Officer Actions': 'सामुदायिक अधिकारी कार्रवाई',
    'Civic Sapling Survival': 'सामुदायिक पौधा जीवित दर',
    'Weekly Completion Rate': 'साप्ताहिक पूर्णता दर',
    '30-Day Care Activity': '30-दिन देखभाल गतिविधि',
    'Plant-Wise Activity Chart': 'पौधे के अनुसार गतिविधि चार्ट',
    'Plant-Wise Summary': 'पौधे के अनुसार सारांश',

    // Settings, Forms & Location Modal
    'Online Real-Time Architecture:': 'ऑनलाइन रीयल-टाइम सिस्टम:',
    'Profile, Role & Live Location': 'प्रोफ़ाइल, भूमिका और लाइव स्थान',
    'Display Name': 'प्रदर्शित नाम',
    'Workspace Role': 'कार्यक्षेत्र भूमिका',
    'Citizen / Home Gardener': 'नागरिक / गृह माली',
    'Agricultural Officer': 'कृषि अधिकारी',
    'Theme Surface': 'थीम रंग',
    'Botanical Cream (Default)': 'वानस्पतिक क्रीम (डिफ़ॉल्ट)',
    'Soft Sage Wash': 'सॉफ्ट सेज ग्रीन',
    'Display & Voice Language': 'प्रदर्शन और वॉयस भाषा',
    'Date Format': 'दिनांक प्रारूप',
    'Time Format': 'समय प्रारूप',
    'Browser Notifications': 'ब्राउज़र सूचनाएं',
    'In-app reminders only': 'केवल ऐप के भीतर रिमाइंडर',
    'Interactive Botanical Ambience': 'इंटरैक्टिव वानस्पतिक वातावरण',
    'Subtle Floating Leaves & Flowers (On)': 'हल्के तैरते पत्ते और फूल (चालू)',
    'Minimal Static Surface (Off)': 'स्थिर सरल पृष्ठ (बंद)',
    'Browser + In-app alerts': 'ब्राउज़र + ऐप अलर्ट',
    'Active Confirmed Location': 'सक्रिय पुष्टिकृत स्थान',
    'Share QR': 'QR साझा करें',
    'Share Live App & QR Code': 'लाइव ऐप और QR कोड साझा करें',
    'Public App URL': 'सार्वजनिक ऐप URL',
    'Copy Link': 'लिंक कॉपी करें',
    'Download QR PNG': 'QR PNG डाउनलोड करें',
    'Show QR Code': 'QR कोड दिखाएं',
    'Save Preferences': 'पसंद सहेजें',
    'Test Notification': 'सूचना परीक्षण करें',
    'Export Application Data (JSON)': 'ऐप डेटा निर्यात करें (JSON)',
    'Import Backup Data (JSON)': 'बैकअप डेटा आयात करें (JSON)',
    'Sample Demonstration Data': 'नमूना प्रदर्शन डेटा',
    'Danger Zone — Reset Application Data': 'डेटा रीसेट करें',
    'Set Your Live Location to Continue': 'आगे बढ़ने के लिए अपना स्थान चुनें',
    'Change Live Location': 'लाइव स्थान बदलें',
    'Detect Current GPS Location': 'वर्तमान GPS स्थान खोजें',
    'Use My GPS': 'मेरा GPS उपयोग करें',
    'Or Search Area, Cross, Landmark, Pincode, or City': 'या क्षेत्र, क्रॉस, लैंडमार्क, पिनकोड या शहर खोजें',
    'Search': 'खोजें',
    'Select': 'चुनें',
    'Plot Name *': 'प्लॉट का नाम *',
    'Current Crop *': 'वर्तमान फसल *',
    'Previous Season Crop (for rotation check)': 'पिछले मौसम की फसल (फसल चक्र जांच)',
    'First season / Fallow / Unknown': 'पहला मौसम / परती / अज्ञात',
    'Plot Area *': 'प्लॉट क्षेत्रफल *',
    'Unit': 'इकाई',
    'Growth Stage': 'विकास चरण',
    'Soil Type': 'मिट्टी का प्रकार',
    'Irrigation Method': 'सिंचाई विधि',
    'Village / Ward': 'गांव / वार्ड',
    'Sowing / Transplanting Date': 'बुवाई / रोपाई की तिथि',
    'Save Field Plot': 'खेत प्लॉट सहेजें',
    'Field Observation Notes *': 'खेत निरीक्षण विवरण *',
    'Observed Symptoms': 'देखे गए लक्षण',
    'Observed Severity': 'तीव्रता स्तर',
    'Send Geo-Tagged Report': 'जियो-टैग रिपोर्ट भेजें',
    'Submit Geo-Tagged Field Issue to Officer': 'अधिकारी को खेत समस्या रिपोर्ट भेजें',
    'Log Growth Observation': 'विकास निरीक्षण दर्ज करें',
    'Growth Observations *': 'विकास टिप्पणियां *',
    'Save Entry': 'प्रविष्टि सहेजें'
  },

  kn: {
    // Chrome, sidebar, mobile bottom nav & workspaces
    'Grow Better, Care Smarter': 'ಉತ್ತಮವಾಗಿ ಬೆಳೆಸಿ, ಬುದ್ಧಿವಂತಿಕೆಯಿಂದ ಆರೈಕೆ ಮಾಡಿ',
    'Online · Open APIs': 'ಆನ್‌ಲೈನ್ · ಓಪನ್ APIಗಳು',
    'Online · Supabase Live': 'ಆನ್‌ಲೈನ್ · ಸುಪಬೇಸ್ ಲೈವ್',
    'Offline — Reconnect': 'ಆಫ್‌ಲೈನ್ — ಮರುಸಂಪರ್ಕಿಸಿ',
    'Location pending': 'ಸ್ಥಳ ಬಾಕಿ ಇದೆ',
    'Home': 'ಮುಖಪುಟ',
    'Plants': 'ಸಸಿಗಳು',
    'Hub': 'ಕೇಂದ್ರ',
    'Calendar': 'ಕ್ಯಾಲೆಂಡರ್',
    'Settings': 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    'Citizen & Home Garden Workspace': 'ನಾಗರಿಕ ಮತ್ತು ಮನೆ ತೋಟ ಕಾರ್ಯಕ್ಷೇತ್ರ',
    'Farmer Field Workspace': 'ರೈತ ಜಮೀನು ಕಾರ್ಯಕ್ಷೇತ್ರ',
    'Agricultural Officer Console': 'ಕೃಷಿ ಅಧಿಕಾರಿ ಕನ್ಸೋಲ್',

    // Dashboard & Weather
    'Quick Schedule Task': 'ತ್ವರಿತ ಆರೈಕೆ ನಿಗದಿ',
    'Quick Add Plant': 'ತ್ವರಿತ ಸಸಿ ಸೇರಿಸಿ',
    'Add Your First Plant': 'ನಿಮ್ಮ ಮೊದಲ ಸಸಿಯನ್ನು ಸೇರಿಸಿ',
    'Load Sample Garden': 'ಮಾದರಿ ತೋಟವನ್ನು ಲೋಡ್ ಮಾಡಿ',
    'Add First Plant': 'ಮೊದಲ ಸಸಿ ಸೇರಿಸಿ',
    'Load Demo Data (5 Plants)': 'ಮಾದರಿ ಡೇಟಾ ಲೋಡ್ ಮಾಡಿ (5 ಸಸಿಗಳು)',
    'Start Your Smart Plant Care Routine': 'ನಿಮ್ಮ ಸ್ಮಾರ್ಟ್ ಸಸಿ ಆರೈಕೆ ದಿನಚರಿ ಪ್ರಾರಂಭಿಸಿ',
    'All caught up for today. Your garden is on schedule.': 'ಇಂದಿನ ಎಲ್ಲಾ ಕೆಲಸಗಳು ಪೂರ್ಣಗೊಂಡಿವೆ. ನಿಮ್ಮ ತೋಟ ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿದೆ.',
    'Live Temp / Wind': 'ಪ್ರಸ್ತುತ ಉಷ್ಣಾಂಶ / ಗಾಳಿ',
    'Observed 7d Rain': 'ಕಳೆದ 7 ದಿನಗಳ ಮಳೆ',
    'Today ET₀ / UV': 'ಇಂದಿನ ET₀ / UV',
    'Sun (Rise / Set)': 'ಸೂರ್ಯೋದಯ / ಸೂರ್ಯಾಸ್ತ',
    'Normal Care Window': 'ಸಾಮಾನ್ಯ ಆರೈಕೆ ಸಮಯ',
    'Safe Spraying Window Now': 'ಈಗ ಸುರಕ್ಷಿತ ಸಿಂಪಡಣೆ ಸಮಯ',
    'High Evaporation Alert': 'ಅಧಿಕ ಆವಿಯಾಗುವಿಕೆ ಎಚ್ಚರಿಕೆ',
    'Hold Irrigation — Rain Predicted': 'ನೀರಾವರಿ ನಿಲ್ಲಿಸಿ — ಮಳೆ ಮುನ್ಸೂಚನೆ',
    'Hold — Recent Observed Rain': 'ನಿಲ್ಲಿಸಿ — ಇತ್ತೀಚಿನ ಮಳೆ ದಾಖಲಾಗಿದೆ',
    'Heatwave Irrigation Boost': 'ಬಿಸಿಗಾಳಿ ನೀರಾವರಿ ಹೆಚ್ಚಳ ಸಲಹೆ',
    'View all': 'ಎಲ್ಲವನ್ನೂ ನೋಡಿ',
    'Inspect 5 km Ring': '5 ಕಿ.ಮೀ ವ್ಯಾಪ್ತಿ ನೋಡಿ',
    'Open Hub': 'ಕೇಂದ್ರ ತೆರೆಯಿರಿ',
    'Safe': 'ಸುರಕ್ಷಿತ',
    'Wind': 'ಗಾಳಿ',
    'Heat': 'ಬಿಸಿಲು',
    'Rain': 'ಮಳೆ',
    'Done': 'ಪೂರ್ಣ',
    'Completed': 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    'Pending Field Reports': 'ಬಾಕಿ ಜಮೀನು ವರದಿಗಳು',
    'Active Advisories': 'ಸಕ್ರಿಯ ಸಲಹೆಗಳು',
    'Real-time ward broadcasts': 'ನೇರ ವಾರ್ಡ್ ಪ್ರಸಾರಗಳು',
    'Registered Plots & Trees': 'ನೋಂದಾಯಿತ ಜಮೀನು ಮತ್ತು ಮರಗಳು',
    'Logged Irrigation': 'ದಾಖಲಾದ ನೀರಾವರಿ',
    'Measured pump/drip logs': 'ಅಳೆದ ಪಂಪ್/ಹನಿ ಲಾಗ್‌ಗಳು',
    'Medium priority queue': 'ಮಧ್ಯಮ ಆದ್ಯತೆ ಪಟ್ಟಿ',
    'High priority attention': 'ಹೆಚ್ಚಿನ ಆದ್ಯತೆ ಗಮನ',
    'Zero overdue': 'ಯಾವುದೇ ಬಾಕಿ ಇಲ್ಲ',
    'Recent Plant Activity': 'ಇತ್ತೀಚಿನ ಸಸಿ ಚಟುವಟಿಕೆ',
    'No pending care activities right now. Schedule a watering or fertilising routine.': 'ಪ್ರಸ್ತುತ ಯಾವುದೇ ಬಾಕಿ ಆರೈಕೆ ಕೆಲಸಗಳಿಲ್ಲ.',
    'No completed activities recorded yet. Complete a task above to earn +10 reward points.': '+10 ಅಂಕಗಳನ್ನು ಗಳಿಸಲು ಮೇಲಿನ ಕೆಲಸವನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.',
    'Green = Safe (<15 km/h wind, <34°C, <40% rain)': 'ಹಸಿರು = ಸುರಕ್ಷಿತ (<15 km/h ಗಾಳಿ, <34°C, <40% ಮಳೆ)',

    // Plant CRUD, Categories, Locations & Sunlight
    'All Categories': 'ಎಲ್ಲಾ ವರ್ಗಗಳು',
    'All Locations': 'ಎಲ್ಲಾ ಸ್ಥಳಗಳು',
    'Indoor plants': 'ಒಳಾಂಗಣ ಸಸಿಗಳು',
    'Outdoor plants': 'ಹೊರಾಂಗಣ ಸಸಿಗಳು',
    'Flowering plants': 'ಹೂವಿನ ಸಸಿಗಳು',
    'Succulents': 'ರಸಭರಿತ ಸಸಿಗಳು (ಸಕ್ಯುಲೆಂಟ್ಸ್)',
    'Herbs': 'ಔಷಧೀಯ ಸಸಿಗಳು',
    'Trees': 'ಮರಗಳು',
    'Vegetables': 'ತರಕಾರಿಗಳು',
    'Balcony': 'ಬಾಲ್ಕನಿ',
    'Living room': 'ಲಿವಿಂಗ್ ರೂಮ್',
    'Bedroom': 'ಮಲಗುವ ಕೋಣೆ',
    'Kitchen': 'ಅಡುಗೆಮನೆ',
    'Garden': 'ತೋಟ',
    'Terrace': 'ಮೇಲ್ಛಾವಣಿ (ಟೆರೇಸ್)',
    'Full sun (6+ hrs)': 'ಪೂರ್ಣ ಬಿಸಿಲು (6+ ಗಂಟೆ)',
    'Bright indirect light': 'ಪ್ರಕಾಶಮಾನ ಪರೋಕ್ಷ ಬೆಳಕು',
    'Partial sun (3-5 hrs)': 'ಭಾಗಶಃ ಬಿಸಿಲು (3-5 ಗಂಟೆ)',
    'Low to medium light': 'ಕಡಿಮೆ ಅಥವಾ ಮಧ್ಯಮ ಬೆಳಕು',
    'No Plants Registered Yet': 'ಇನ್ನೂ ಯಾವುದೇ ಸಸಿ ನೋಂದಾಯಿಸಿಲ್ಲ',
    'No Matching Plants': 'ಹೊಂದಾಣಿಕೆಯ ಸಸಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    'Reset Filters': 'ಫಿಲ್ಟರ್ ಮರುಹೊಂದಿಸಿ',
    'View': 'ವೀಕ್ಷಿಸಿ',
    'Edit': 'ತಿದ್ದುಪಡಿ',
    'Delete': 'ಅಳಿಸಿ',
    'Cancel': 'ರದ್ದುಮಾಡಿ',
    'Save': 'ಉಳಿಸಿ',
    'Add': 'ಸೇರಿಸಿ',
    'Complete': 'ಪೂರ್ಣಗೊಳಿಸಿ',
    'Open Diary': 'ಡೈರಿ ತೆರೆಯಿರಿ',
    'Back to My Plants': 'ನನ್ನ ಸಸಿಗಳಿಗೆ ಹಿಂತಿರುಗಿ',
    'No upcoming care scheduled': 'ಮುಂದಿನ ಆರೈಕೆ ನಿಗದಿಯಾಗಿಲ್ಲ',
    'Sunlight Preference': 'ಸೂರ್ಯನ ಬೆಳಕಿನ ಅಗತ್ಯ',
    'Watering Interval': 'ನೀರು ಹಾಕುವ ಅಂತರ',
    'Fertilising Interval': 'ಗೊಬ್ಬರ ಹಾಕುವ ಅಂತರ',
    'Date Added': 'ಸೇರಿಸಿದ ದಿನಾಂಕ',
    'No care notes added yet.': 'ಇನ್ನೂ ಯಾವುದೇ ಆರೈಕೆ ಟಿಪ್ಪಣಿ ಸೇರಿಸಿಲ್ಲ.',
    'Search by plant name, variety, or location...': 'ಸಸಿ ಹೆಸರು, ತಳಿ ಅಥವಾ ಸ್ಥಳದಿಂದ ಹುಡುಕಿ...',

    // Care Scheduler & Activity Types
    'Watering': 'ನೀರು ಹಾಕುವುದು',
    'Fertilising': 'ಗೊಬ್ಬರ ಹಾಕುವುದು',
    'Pruning': 'ಕತ್ತರಿಸುವುದು (ಪ್ರೂನಿಂಗ್)',
    'Repotting': 'ಕುಂಡ ಬದಲಾಯಿಸುವುದು',
    'Sunlight check': 'ಬಿಸಿಲು ಪರಿಶೀಲನೆ',
    'General maintenance': 'ಸಾಮಾನ್ಯ ನಿರ್ವಹಣೆ',
    'Custom activity': 'ಇತರ ಚಟುವಟಿಕೆ',
    'Does not repeat': 'ಪುನರಾವರ್ತನೆಯಾಗುವುದಿಲ್ಲ',
    'Every day': 'ಪ್ರತಿದಿನ',
    'Every 2 days': 'ಪ್ರತಿ 2 ದಿನಗಳಿಗೊಮ್ಮೆ',
    'Every 3 days': 'ಪ್ರತಿ 3 ದಿನಗಳಿಗೊಮ್ಮೆ',
    'Every week': 'ಪ್ರತಿ ವಾರ',
    'Every 2 weeks': 'ಪ್ರತಿ 2 ವಾರಗಳಿಗೊಮ್ಮೆ',
    'Every month': 'ಪ್ರತಿ ತಿಂಗಳು',
    'Custom interval': 'ಕಸ್ಟಮ್ ಅಂತರ',
    'Today': 'ಇಂದು',
    'Monthly': 'ತಿಂಗಳ',
    'Weekly': 'ವಾರದ',
    'Daily Task List': 'ದೈನಂದಿನ ಕೆಲಸಗಳ ಪಟ್ಟಿ',
    'Paused': 'ತಾತ್ಕಾಲಿಕವಾಗಿ ನಿಲ್ಲಿಸಲಾಗಿದೆ',
    'No tasks': 'ಕೆಲಸಗಳಿಲ್ಲ',
    'No pending care schedules. Click "Schedule Care" to create a recurring routine.': 'ಯಾವುದೇ ಬಾಕಿ ವೇಳಾಪಟ್ಟಿಗಳಿಲ್ಲ.',
    'Pause recurring schedule': 'ಪುನರಾವರ್ತಿತ ವೇಳಾಪಟ್ಟಿ ನಿಲ್ಲಿಸಿ',
    'Resume recurring schedule': 'ವೇಳಾಪಟ್ಟಿ ಪುನರಾರಂಭಿಸಿ',
    'Sun': 'ಭಾನು',
    'Mon': 'ಸೋಮ',
    'Tue': 'ಮಂಗಳ',
    'Wed': 'ಬುಧ',
    'Thu': 'ಗುರು',
    'Fri': 'ಶುಕ್ರ',
    'Sat': 'ಶನಿ',

    // Reminders & Status Badges
    'Priority Reminder Engine': 'ಆದ್ಯತೆ ಜ್ಞಾಪನೆ ಎಂಜಿನ್',
    'All Active': 'ಎಲ್ಲಾ ಸಕ್ರಿಯ',
    'Overdue': 'ಅವಧಿ ಮೀರಿದೆ',
    'Due Today': 'ಇಂದು ಬಾಕಿ',
    'Upcoming': 'ಮುಂಬರುವ',
    'Skipped': 'ಬಿಟ್ಟುಬಿಡಲಾಗಿದೆ',
    'High Priority': 'ಹೆಚ್ಚಿನ ಆದ್ಯತೆ',
    'Medium Priority': 'ಮಧ್ಯಮ ಆದ್ಯತೆ',
    'Normal Priority': 'ಸಾಮಾನ್ಯ ಆದ್ಯತೆ',
    'Resolved': 'ಪರಿಹರಿಸಲಾಗಿದೆ',
    'Snooze +1d': '1 ದಿನ ಮುಂದೂಡಿ',
    'Snooze': 'ಮುಂದೂಡಿ',
    'Reschedule': 'ಮರುನಿಗದಿ ಮಾಡಿ',
    'Skip': 'ಬಿಟ್ಟುಬಿಡಿ',
    'Enable Notifications': 'ಅಧಿಸೂಚನೆ ಸಕ್ರಿಯಗೊಳಿಸಿ',
    'Notifications Permitted': 'ಅಧಿಸೂಚನೆ ಅನುಮತಿಸಲಾಗಿದೆ',
    'No Reminders in This Queue': 'ಈ ಪಟ್ಟಿಯಲ್ಲಿ ಯಾವುದೇ ಜ್ಞಾಪನೆಗಳಿಲ್ಲ',
    'You have no pending care reminders right now.': 'ನಿಮ್ಮ ಬಳಿ ಪ್ರಸ್ತುತ ಯಾವುದೇ ಬಾಕಿ ಜ್ಞಾಪನೆಗಳಿಲ್ಲ.',

    // Growth Diary
    'Plant Growth Diary': 'ಸಸಿ ಬೆಳವಣಿಗೆ ಡೈರಿ',
    'Visual Growth Tracking:': 'ದೃಶ್ಯ ಬೆಳವಣಿಗೆ ಟ್ರ್ಯಾಕಿಂಗ್:',
    'Filter by Plant:': 'ಸಸಿಯ ಮೂಲಕ ಫಿಲ್ಟರ್ ಮಾಡಿ:',
    'All Plants': 'ಎಲ್ಲಾ ಸಸಿಗಳು',
    'Before & After Comparison': 'ಮೊದಲು ಮತ್ತು ನಂತರ ಹೋಲಿಕೆ',
    'Compare any two chronological entries for a plant.': 'ಒಂದು ಸಸಿಯ ಯಾವುದೇ ಎರಡು ದಿನಾಂಕಗಳ ಚಿತ್ರಗಳನ್ನು ಹೋಲಿಸಿ.',
    'Before Entry': 'ಮೊದಲ ದಾಖಲೆ',
    'After Entry': 'ನಂತರದ ದಾಖಲೆ',
    'No Growth Entries Yet': 'ಇನ್ನೂ ಯಾವುದೇ ಬೆಳವಣಿಗೆ ದಾಖಲೆಗಳಿಲ್ಲ',
    'Log Growth Entry': 'ಬೆಳವಣಿಗೆ ದಾಖಲೆ ಸೇರಿಸಿ',

    // Recommendations / Agri Guide
    'Plant Care Guide': 'ಸಸಿ ಆರೈಕೆ ಮಾರ್ಗದರ್ಶಿ',
    'NPK & Compost Calculator': 'NPK ಮತ್ತು ಗೊಬ್ಬರ ಕ್ಯಾಲ್ಕುಲೇಟರ್',
    'Crop Symptom Triage (IPM)': 'ಬೆಳೆ ರೋಗ ಲಕ್ಷಣ ಪರೀಕ್ಷೆ (IPM)',
    'Rule-Based General Guidance (Non-AI):': 'ನಿಯಮ-ಆಧಾರಿತ ಸಾಮಾನ್ಯ ಮಾರ್ಗದರ್ಶಿ (AI ಅಲ್ಲ):',
    'Exact Species Match': 'ನಿಖರ ತಳಿ ಹೊಂದಾಣಿಕೆ',
    'Category General Guidance': 'ವರ್ಗ ಸಾಮಾನ್ಯ ಮಾರ್ಗದರ್ಶಿ',
    'Starting Watering Interval': 'ಆರಂಭಿಕ ನೀರು ಹಾಕುವ ಅಂತರ',
    'Starting Fertilising Cadence': 'ಆರಂಭಿಕ ಗೊಬ್ಬರ ಅಂತರ',
    'Recommended Soil': 'ಶಿಫಾರಸು ಮಾಡಿದ ಮಣ್ಣು',
    'Care Guidance Breakdown': 'ಆರೈಕೆ ಮಾರ್ಗದರ್ಶಿ ವಿವರ',
    'Suggested Starting Care Activities': 'ಸೂಚಿಸಿದ ಆರಂಭಿಕ ಆರೈಕೆ ಚಟುವಟಿಕೆಗಳು',
    'Customise': 'ಕಸ್ಟಮೈಸ್ ಮಾಡಿ',
    'Practical Care Tips': 'ಪ್ರಾಯೋಗಿಕ ಆರೈಕೆ ಸಲಹೆಗಳು',
    'Plot & Soil Health Card Inputs': 'ಜಮೀನು ಮತ್ತು ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಕಾರ್ಡ್ ವಿವರ',
    'Calculated Dosage': 'ಲೆಕ್ಕಹಾಕಿದ ಪ್ರಮಾಣ',
    'Crop': 'ಬೆಳೆ',
    'Soil pH': 'ಮಣ್ಣಿನ pH',
    'Plot Area': 'ಜಮೀನು ವಿಸ್ತೀರ್ಣ',
    'Area Unit': 'ಘಟಕ',
    'Acres': 'ಎಕರೆ',
    'Hectares': 'ಹೆಕ್ಟೇರ್',
    'Sq. ft': 'ಚದರ ಅಡಿ',
    'Nitrogen (N)': 'ಸಾರಜನಕ (N)',
    'Phosphorus (P₂O₅)': 'ರಂಜಕ (P₂O₅)',
    'Potassium (K₂O)': 'ಪೊಟ್ಯಾಶ್ (K₂O)',
    'Organic Compost / FYM': 'ಸಾವಯವ ಗೊಬ್ಬರ / ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ',
    'Recommended Split Application': 'ಶಿಫಾರಸು ಮಾಡಿದ ಹಂತವಾರು ಬಳಕೆ',
    'IPM First-Aid & Escalation': 'IPM ಪ್ರಥಮ ಚಿಕಿತ್ಸೆ ಮತ್ತು ಸಲಹೆ',

    // Community Hub Tabs, Map, Directions, Plots, Ledger, Trees & Officer Queue
    'Live Map & Services': 'ನೇರ ನಕ್ಷೆ ಮತ್ತು ಸೇವೆಗಳು',
    'Directions': 'ದಾರಿ ತೋರಿಸಿ',
    'Clear Route': 'ದಾರಿ ಅಳಿಸಿ',
    'Change Location': 'ಸ್ಥಳ ಬದಲಾಯಿಸಿ',
    'Scan Nearby Services': 'ಹತ್ತಿರದ ಸೇವೆಗಳನ್ನು ಹುಡುಕಿ',
    'Log Actual Watering': 'ನೈಜ ನೀರಾವರಿ ದಾಖಲಿಸಿ',
    'Add Field Plot': 'ಜಮೀನು ಪ್ಲಾಟ್ ಸೇರಿಸಿ',
    'Post Mandi Rate': 'ಮಂಡಿ ದರ ದಾಖಲಿಸಿ',
    'Log Expense / Sale': 'ಖರ್ಚು / ಮಾರಾಟ ದಾಖಲಿಸಿ',
    'Adopt Tree': 'ಮರ ದತ್ತು ಪಡೆಯಿರಿ',
    'Report Field Issue': 'ಜಮೀನು ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ',
    'Publish Official Advisory': 'ಅಧಿಕೃತ ಸಲಹೆ ಪ್ರಕಟಿಸಿ',
    'Your Location': 'ನಿಮ್ಮ ಸ್ಥಳ',
    'Red 5 km Circle:': 'ಕೆಂಪು 5 ಕಿ.ಮೀ ವೃತ್ತ:',
    'Verified Outbreak Risk Zone': 'ದೃಢೀಕೃತ ರೋಗ ಹರಡುವಿಕೆ ವಲಯ',
    'Adopted Trees': 'ದತ್ತು ಪಡೆದ ಮರಗಳು',
    'Nearby Nurseries & Agri Offices': 'ಹತ್ತಿರದ ನರ್ಸರಿ ಮತ್ತು ಕೃಷಿ ಕಚೇರಿಗಳು',
    'Within 15 km via OpenStreetMap Overpass API': 'OpenStreetMap ಮೂಲಕ 15 ಕಿ.ಮೀ ವ್ಯಾಪ್ತಿಯಲ್ಲಿ',
    'Crop Rotation Advisor': 'ಬೆಳೆ ಪರಿಭ್ರಮಣ ಸಲಹೆಗಾರ',
    'Soil & Irrigation': 'ಮಣ್ಣು ಮತ್ತು ನೀರಾವರಿ',
    'Sowing Date': 'ಬಿತ್ತನೆ ದಿನಾಂಕ',
    'Crop ET₀ Target': 'ಬೆಳೆ ET₀ ಗುರಿ',
    'Actual Measured Irrigation Logs': 'ಅಳೆದ ನೀರಾವರಿ ದಾಖಲೆಗಳು',
    'No Agricultural Plots Added Yet': 'ಇನ್ನೂ ಯಾವುದೇ ಕೃಷಿ ಪ್ಲಾಟ್ ಸೇರಿಸಿಲ್ಲ',
    'Total Logged Expenses': 'ಒಟ್ಟು ದಾಖಲಾದ ಖರ್ಚು',
    'Harvest Revenue': 'ಬೆಳೆ ಮಾರಾಟ ಆದಾಯ',
    'Net Balance': 'ನಿವ್ವಳ ಲಾಭ / ಬಾಕಿ',
    'Actual Cost / kg': 'ನೈಜ ವೆಚ್ಚ / ಕೆಜಿ',
    'Verified Local Mandi Rates': 'ದೃಢೀಕೃತ ಸ್ಥಳೀಯ ಮಂಡಿ ದರಗಳು',
    'Crop Expense & Harvest Ledger': 'ಬೆಳೆ ಖರ್ಚು ಮತ್ತು ಇಳುವರಿ ಲೆಡ್ಜರ್',
    'Adopt a Community Sapling': 'ಸಮುದಾಯ ಸಸಿಯನ್ನು ದತ್ತು ಪಡೆಯಿರಿ',
    'Civic Survival Rate': 'ನಾಗರಿಕ ಸಸಿ ಬದುಕುಳಿಯುವ ದರ',
    '30-Day+ Audited': '30-ದಿನ+ ಪರಿಶೀಲಿತ',
    'Water (+10)': 'ನೀರು (+10)',
    'Survival Audit (+15)': 'ಬದುಕುಳಿಯುವ ಪರಿಶೀಲನೆ (+15)',
    'Thriving': 'ಸೊಂಪಾಗಿ ಬೆಳೆಯುತ್ತಿದೆ',
    'Needs Water': 'ನೀರು ಅಗತ್ಯವಿದೆ',
    'Needs Care': 'ಆರೈಕೆ ಅಗತ್ಯವಿದೆ',
    'At Risk': 'ಅಪಾಯದಲ್ಲಿದೆ',
    'Attention Needed': 'ಗಮನ ಅಗತ್ಯವಿದೆ',
    'Planted (Day 1)': 'ನೆಟ್ಟ ದಿನ (ದಿನ 1)',
    '30-Day Verified': '30-ದಿನ ದೃಢೀಕೃತ',
    '60-Day Verified': '60-ದಿನ ದೃಢೀಕೃತ',
    '90-Day Verified': '90-ದಿನ ದೃಢೀಕೃತ',
    'All Reports': 'ಎಲ್ಲಾ ವರದಿಗಳು',
    'Verified Solutions': 'ದೃಢೀಕೃತ ಪರಿಹಾರಗಳು',
    'Verify': 'ದೃಢೀಕರಿಸಿ',
    'Resolve': 'ಪರಿಹರಿಸಿ',
    'Dismiss': 'ತಿರಸ್ಕರಿಸಿ',
    'Promote to Advisory': 'ಅಧಿಕೃತ ಸಲಹೆಯಾಗಿ ಪ್ರಸಾರ ಮಾಡಿ',
    'Officer Note:': 'ಅಧಿಕಾರಿ ಟಿಪ್ಪಣಿ:',
    'Verified Bio-Control Solution:': 'ದೃಢೀಕೃತ ಜೈವಿಕ ನಿಯಂತ್ರಣ ಪರಿಹಾರ:',
    'No matching field reports or verified solutions found.': 'ಯಾವುದೇ ಹೊಂದಾಣಿಕೆಯ ವರದಿ ಅಥವಾ ಪರಿಹಾರಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',
    'Search verified crop solutions, pests, bio-control...': 'ದೃಢೀಕೃತ ಪರಿಹಾರಗಳು, ಕೀಟಗಳು ಅಥವಾ ಜೈವಿಕ ನಿಯಂತ್ರಣ ಹುಡುಕಿ...',

    // Crops, Stages, Soils, Irrigation
    'Seedling': 'ಮೊಳಕೆ ಹಂತ',
    'Vegetative': 'ಬೆಳವಣಿಗೆ ಹಂತ',
    'Flowering': 'ಹೂಬಿಡುವ ಹಂತ',
    'Fruiting / Grain Fill': 'ಕಾಯಿ / ಕಾಳು ಕಟ್ಟುವ ಹಂತ',
    'Harvest Ready': 'ಕೊಯ್ಲಿಗೆ ಸಿದ್ಧ',
    'Drip irrigation': 'ಹನಿ ನೀರಾವರಿ',
    'Sprinkler': 'ತುಂತುರು (ಸ್ಪ್ರಿಂಕ್ಲರ್) ನೀರಾವರಿ',
    'Flood / Furrow': 'ಸಾಲು / ಕಾಲುವೆ ನೀರಾವರಿ',
    'Rain-fed / Manual': 'ಮಳೆಯಾಧಾರಿತ / ಕೈಯಿಂದ ನೀರು',
    'Loamy': 'ಗೋಡು ಮಣ್ಣು',
    'Clayey': 'ಜೇಡಿ ಮಣ್ಣು',
    'Sandy': 'ಮರಳು ಮಣ್ಣು',
    'Red / Laterite': 'ಕೆಂಪು / ಲ್ಯಾಟರೈಟ್ ಮಣ್ಣು',
    'Black Cotton (Vertisol)': 'ಕಪ್ಪು ಹತ್ತಿ ಮಣ್ಣು',
    'Tomato': 'ಟೊಮ್ಯಾಟೊ',
    'Rice (Paddy)': 'ಭತ್ತ (ಅಕ್ಕಿ)',
    'Wheat': 'ಗೋಧಿ',
    'Mustard': 'ಸಾಸಿವೆ',
    'Maize': 'ಮೆಕ್ಕೆಜೋಳ',
    'Potato': 'ಆಲೂಗಡ್ಡೆ',
    'Cotton': 'ಹತ್ತಿ',
    'Chickpea (Chana)': 'ಕಡಲೆ',
    'Groundnut': 'ಶೇಂಗಾ (ಕಡಲೆಕಾಯಿ)',
    'Onion': 'ಈರುಳ್ಳಿ',

    // Rewards & Insights
    'Total Reward Points': 'ಒಟ್ಟು ಬಹುಮಾನ ಅಂಕಗಳು',
    '+10 per completed care task': 'ಪೂರ್ಣಗೊಂಡ ಪ್ರತಿ ಕೆಲಸಕ್ಕೆ +10 ಅಂಕಗಳು',
    'Current Care Streak': 'ಪ್ರಸ್ತುತ ಆರೈಕೆ ಸರಣಿ',
    'Weekly Consistency': 'ವಾರದ ನಿಯಮಿತತೆ',
    'Active days in last 7 days': 'ಕಳೆದ 7 ದಿನಗಳಲ್ಲಿ ಸಕ್ರಿಯ ದಿನಗಳು',
    'Badges Unlocked': 'ಪಡೆದ ಬ್ಯಾಡ್ಜ್‌ಗಳು',
    'Milestone achievements': 'ಮೈಲಿಗಲ್ಲು ಸಾಧನೆಗಳು',
    'Monthly Care Progress': 'ತಿಂಗಳ ಆರೈಕೆ ಪ್ರಗತಿ',
    'Achievement Badges': 'ಸಾಧನೆ ಬ್ಯಾಡ್ಜ್‌ಗಳು',
    'Unlocked': 'ಪಡೆದಿದೆ',
    'Care & Community Impact Report': 'ಆರೈಕೆ ಮತ್ತು ಸಮುದಾಯ ಪರಿಣಾಮ ವರದಿ',
    'Print / Save PDF Report': 'ವರದಿ ಪ್ರಿಂಟ್ / PDF ಉಳಿಸಿ',
    'Registered Plants & Plots': 'ನೋಂದಾಯಿತ ಸಸಿಗಳು ಮತ್ತು ಪ್ಲಾಟ್‌ಗಳು',
    'Completed Activities': 'ಪೂರ್ಣಗೊಂಡ ಚಟುವಟಿಕೆಗಳು',
    'Water Saved (Rain-Guard)': 'ಉಳಿಸಿದ ನೀರು (ರೈನ್-ಗಾರ್ಡ್)',
    'Software-only ET₀ & rain model': 'ತಂತ್ರಾಂಶ-ಆಧಾರಿತ ET₀ ಮತ್ತು ಮಳೆ ಮಾದರಿ',
    'Community Officer Actions': 'ಸಮುದಾಯ ಅಧಿಕಾರಿ ಕ್ರಮಗಳು',
    'Civic Sapling Survival': 'ನಾಗರಿಕ ಸಸಿ ಬದುಕುಳಿಯುವಿಕೆ',
    'Weekly Completion Rate': 'ವಾರದ ಪೂರ್ಣತಾ ದರ',
    '30-Day Care Activity': '30-ದಿನದ ಆರೈಕೆ ಚಟುವಟಿಕೆ',
    'Plant-Wise Activity Chart': 'ಸಸಿವಾರು ಚಟುವಟಿಕೆ ನಕ್ಷೆ',
    'Plant-Wise Summary': 'ಸಸಿವಾರು ಸಾರಾಂಶ',

    // Settings, Forms & Location Modal
    'Online Real-Time Architecture:': 'ಆನ್‌ಲೈನ್ ನೇರ ವಾಸ್ತುಶಿಲ್ಪ:',
    'Profile, Role & Live Location': 'ಪ್ರೊಫೈಲ್, ಪಾತ್ರ ಮತ್ತು ನೇರ ಸ್ಥಳ',
    'Display Name': 'ಪ್ರದರ್ಶನ ಹೆಸರು',
    'Workspace Role': 'ಕಾರ್ಯಕ್ಷೇತ್ರ ಪಾತ್ರ',
    'Citizen / Home Gardener': 'ನಾಗರಿಕ / ಮನೆ ತೋಟಗಾರ',
    'Agricultural Officer': 'ಕೃಷಿ ಅಧಿಕಾರಿ',
    'Theme Surface': 'ಥೀಮ್ ಬಣ್ಣ',
    'Botanical Cream (Default)': 'ಸಸ್ಯಶಾಸ್ತ್ರೀಯ ಕ್ರೀಮ್ (ಡೀಫಾಲ್ಟ್)',
    'Soft Sage Wash': 'ಮೃದು ಹಸಿರು',
    'Display & Voice Language': 'ಪ್ರದರ್ಶನ ಮತ್ತು ಧ್ವನಿ ಭಾಷೆ',
    'Date Format': 'ದಿನಾಂಕ ಸ್ವರೂಪ',
    'Time Format': 'ಸಮಯ ಸ್ವರೂಪ',
    'Browser Notifications': 'ಬ್ರೌಸರ್ ಅಧಿಸೂಚನೆಗಳು',
    'In-app reminders only': 'ಆ್ಯಪ್ ಒಳಗಿನ ಜ್ಞಾಪನೆಗಳು ಮಾತ್ರ',
    'Interactive Botanical Ambience': 'ಸಂವಾದಾತ್ಮಕ ಸಸ್ಯಶಾಸ್ತ್ರೀಯ ವಾತಾವರಣ',
    'Subtle Floating Leaves & Flowers (On)': 'ಮೃದುವಾಗಿ ತೇಲುವ ಎಲೆ ಮತ್ತು ಹೂಗಳು (ಆನ್)',
    'Minimal Static Surface (Off)': 'ಸ್ಥಿರ ಸರಳ ಮೇಲ್ಮೈ (ಆಫ್)',
    'Browser + In-app alerts': 'ಬ್ರೌಸರ್ + ಆ್ಯಪ್ ಎಚ್ಚರಿಕೆಗಳು',
    'Active Confirmed Location': 'ಸಕ್ರಿಯ ದೃಢೀಕೃತ ಸ್ಥಳ',
    'Share QR': 'QR ಹಂಚಿಕೊಳ್ಳಿ',
    'Share Live App & QR Code': 'ಲೈವ್ ಆ್ಯಪ್ ಮತ್ತು QR ಕೋಡ್ ಹಂಚಿಕೊಳ್ಳಿ',
    'Public App URL': 'ಸಾರ್ವಜನಿಕ ಆ್ಯಪ್ URL',
    'Copy Link': 'ಲಿಂಕ್ ನಕಲಿಸಿ',
    'Download QR PNG': 'QR PNG ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
    'Show QR Code': 'QR ಕೋಡ್ ತೋರಿಸಿ',
    'Save Preferences': 'ಆದ್ಯತೆಗಳನ್ನು ಉಳಿಸಿ',
    'Test Notification': 'ಪರೀಕ್ಷಾ ಅಧಿಸೂಚನೆ',
    'Export Application Data (JSON)': 'ಆ್ಯಪ್ ಡೇಟಾ ರಫ್ತು ಮಾಡಿ (JSON)',
    'Import Backup Data (JSON)': 'ಬ್ಯಾಕಪ್ ಡೇಟಾ ಆಮದು ಮಾಡಿ (JSON)',
    'Sample Demonstration Data': 'ಮಾದರಿ ಪ್ರದರ್ಶನ ಡೇಟಾ',
    'Danger Zone — Reset Application Data': 'ಡೇಟಾ ಮರುಹೊಂದಿಸಿ',
    'Set Your Live Location to Continue': 'ಮುಂದುವರಿಸಲು ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    'Change Live Location': 'ನೇರ ಸ್ಥಳ ಬದಲಾಯಿಸಿ',
    'Detect Current GPS Location': 'ಪ್ರಸ್ತುತ GPS ಸ್ಥಳವನ್ನು ಪತ್ತೆಹಚ್ಚಿ',
    'Use My GPS': 'ನನ್ನ GPS ಬಳಸಿ',
    'Or Search Area, Cross, Landmark, Pincode, or City': 'ಅಥವಾ ಪ್ರದೇಶ, ಕ್ರಾಸ್, ಪಿನ್‌ಕೋಡ್ ಅಥವಾ ನಗರ ಹುಡುಕಿ',
    'Search': 'ಹುಡುಕಿ',
    'Select': 'ಆಯ್ಕೆಮಾಡಿ',
    'Plot Name *': 'ಪ್ಲಾಟ್ ಹೆಸರು *',
    'Current Crop *': 'ಪ್ರಸ್ತುತ ಬೆಳೆ *',
    'Previous Season Crop (for rotation check)': 'ಹಿಂದಿನ ಋತುವಿನ ಬೆಳೆ (ಬೆಳೆ ಪರಿಭ್ರಮಣೆ ಪರಿಶೀಲನೆ)',
    'First season / Fallow / Unknown': 'ಮೊದಲ ಋತು / ಬೀಳು / ತಿಳಿದಿಲ್ಲ',
    'Plot Area *': 'ಪ್ಲಾಟ್ ವಿಸ್ತೀರ್ಣ *',
    'Unit': 'ಘಟಕ',
    'Growth Stage': 'ಬೆಳವಣಿಗೆ ಹಂತ',
    'Soil Type': 'ಮಣ್ಣಿನ ವಿಧ',
    'Irrigation Method': 'ನೀರಾವರಿ ವಿಧಾನ',
    'Village / Ward': 'ಗ್ರಾಮ / ವಾರ್ಡ್',
    'Sowing / Transplanting Date': 'ಬಿತ್ತನೆ / ನಾಟಿ ದಿನಾಂಕ',
    'Save Field Plot': 'ಜಮೀನು ಪ್ಲಾಟ್ ಉಳಿಸಿ',
    'Field Observation Notes *': 'ಜಮೀನು ವೀಕ್ಷಣೆ ಟಿಪ್ಪಣಿಗಳು *',
    'Observed Symptoms': 'ಕಂಡುಬಂದ ಲಕ್ಷಣಗಳು',
    'Observed Severity': 'ತೀವ್ರತೆಯ ಮಟ್ಟ',
    'Send Geo-Tagged Report': 'ಜಿಯೋ-ಟ್ಯಾಗ್ ವರದಿ ಕಳುಹಿಸಿ',
    'Submit Geo-Tagged Field Issue to Officer': 'ಅಧಿಕಾರಿಗೆ ಜಮೀನು ಸಮಸ್ಯೆ ವರದಿ ಸಲ್ಲಿಸಿ',
    'Log Growth Observation': 'ಬೆಳವಣಿಗೆ ವೀಕ್ಷಣೆ ದಾಖಲಿಸಿ',
    'Growth Observations *': 'ಬೆಳವಣಿಗೆ ಟಿಪ್ಪಣಿಗಳು *',
    'Save Entry': 'ದಾಖಲೆ ಉಳಿಸಿ'
  }
};

// Lowercase trimmed lookup index per language for fast case-insensitive exact matches
const LOWER_PHRASE_INDEX = Object.fromEntries(
  Object.entries(PHRASE_DICT).map(([lang, map]) => {
    const idx = new Map();
    for (const [eng, trans] of Object.entries(map)) {
      idx.set(eng.toLowerCase(), trans);
    }
    return [lang, idx];
  })
);

function translateDynamicPattern(trimmed, lang) {
  const isHi = lang === 'hi';
  // Greetings: "Good morning, X" / "Good afternoon, X" / "Good evening, X"
  let m = trimmed.match(/^Good (morning|afternoon|evening),\s*(.+)$/i);
  if (m) {
    const tod = m[1].toLowerCase();
    const gMap = isHi
      ? { morning: 'सुप्रभात', afternoon: 'नमस्कार', evening: 'शुभ संध्या' }
      : { morning: 'ಶುಭೋದಯ', afternoon: 'ಶುಭ ಮಧ್ಯಾಹ್ನ', evening: 'ಶುಭ ಸಂಜೆ' };
    return `${gMap[tod]}, ${m[2]}`;
  }

  // "N reward points"
  m = trimmed.match(/^(\d+)\s+reward points$/i);
  if (m) return isHi ? `${m[1]} पुरस्कार अंक` : `${m[1]} ಬಹುಮಾನ ಅಂಕಗಳು`;

  // "N-day current streak"
  m = trimmed.match(/^(\d+)-day current streak$/i);
  if (m) return isHi ? `${m[1]}-दिन की वर्तमान स्ट्रीक` : `${m[1]} ದಿನಗಳ ಪ್ರಸ್ತುತ ಸರಣಿ`;

  // "N agricultural plots"
  m = trimmed.match(/^(\d+)\s+agricultural plots$/i);
  if (m) return isHi ? `${m[1]} कृषि प्लॉट` : `${m[1]} ಕೃಷಿ ಪ್ಲಾಟ್‌ಗಳು`;

  // "N% rate"
  m = trimmed.match(/^(\d+)%\s+rate$/i);
  if (m) return isHi ? `${m[1]}% दर` : `${m[1]}% ದರ`;

  // "X completed vs Y scheduled in the last 7 days (Z%)"
  m = trimmed.match(/^(\d+)\s+completed vs\s+(\d+)\s+scheduled in the last 7 days\s+\((\d+%)\)$/i);
  if (m) {
    return isHi
      ? `पिछले 7 दिनों में ${m[2]} निर्धारित में से ${m[1]} पूर्ण (${m[3]})`
      : `ಕಳೆದ 7 ದಿನಗಳಲ್ಲಿ ${m[2]} ನಿಗದಿತ ಕೆಲಸಗಳಲ್ಲಿ ${m[1]} ಪೂರ್ಣ (${m[3]})`;
  }

  // Tab buttons with counts: "Plots & Water Log (N)", "Adopt-a-Tree (N)", "Reports & Advisories (N)"
  m = trimmed.match(/^Plots & Water Log\s*(\(\d+\))?$/i);
  if (m) return `${isHi ? 'प्लॉट और सिंचाई लॉग' : 'ಪ್ಲಾಟ್ ಮತ್ತು ನೀರಾವರಿ ಲಾಗ್'} ${m[1] || ''}`.trim();

  m = trimmed.match(/^Crop Ledger & Mandi$/i);
  if (m) return isHi ? 'फसल खाता और मंडी' : 'ಬೆಳೆ ಲೆಡ್ಜರ್ ಮತ್ತು ಮಂಡಿ';

  m = trimmed.match(/^Adopt-a-Tree\s*(\(\d+\))?$/i);
  if (m) return `${isHi ? 'पौधा गोद लें' : 'ಮರ ದತ್ತು'} ${m[1] || ''}`.trim();

  m = trimmed.match(/^Reports & Advisories\s*(\(\d+\))?$/i);
  if (m) return `${isHi ? 'रिपोर्ट और सलाह' : 'ವರದಿಗಳು ಮತ್ತು ಸಲಹೆಗಳು'} ${m[1] || ''}`.trim();

  // "Real Nearby Nurseries & Agri Services (N)"
  m = trimmed.match(/^Real Nearby Nurseries & Agri Services\s*(\(\d+\))?$/i);
  if (m) return `${isHi ? 'नजदीकी नर्सरी और कृषि सेवाएं' : 'ಹತ್ತಿರದ ನರ್ಸರಿ ಮತ್ತು ಕೃಷಿ ಸೇವೆಗಳು'} ${m[1] || ''}`.trim();

  // "Official Agricultural Officer Advisories (N)"
  m = trimmed.match(/^Official Agricultural Officer Advisories\s*(\(\d+\))?$/i);
  if (m) return `${isHi ? 'आधिकारिक कृषि अधिकारी सलाह' : 'ಅಧಿಕೃತ ಕೃಷಿ ಅಧಿಕಾರಿ ಸಲಹೆಗಳು'} ${m[1] || ''}`.trim();

  // "Community Field Issue Reports & Solutions Archive (N)"
  m = trimmed.match(/^Community Field Issue Reports & Solutions Archive\s*(\(\d+\))?$/i);
  if (m) {
    return `${
      isHi ? 'सामुदायिक खेत रिपोर्ट और समाधान संग्रह' : 'ಸಮುದಾಯ ಜಮೀನು ವರದಿ ಮತ್ತು ಪರಿಹಾರ ಸಂಗ್ರಹ'
    } ${m[1] || ''}`.trim();
  }

  // "Actual Measured Irrigation Logs (N)"
  m = trimmed.match(/^Actual Measured Irrigation Logs\s*(\(\d+\))?$/i);
  if (m) return `${isHi ? 'मापी गई सिंचाई के लॉग' : 'ಅಳೆದ ನೀರಾವರಿ ದಾಖಲೆಗಳು'} ${m[1] || ''}`.trim();

  // "5 km Outbreak Risk Zone Alert: X (Y km away)"
  m = trimmed.match(/^5 km Outbreak Risk Zone Alert:\s*(.+)\s+\(([\d.]+)\s+km away\)$/i);
  if (m) {
    return isHi
      ? `5 किमी प्रकोप जोखिम चेतावनी: ${m[1]} (${m[2]} किमी दूर)`
      : `5 ಕಿ.ಮೀ ರೋಗ ಹರಡುವಿಕೆ ಎಚ್ಚರಿಕೆ: ${m[1]} (${m[2]} ಕಿ.ಮೀ ದೂರ)`;
  }

  // "In-Map Route: X"
  m = trimmed.match(/^In-Map Route:\s*(.+)$/i);
  if (m) return `${isHi ? 'मैप के अंदर मार्ग:' : 'ನಕ್ಷೆಯೊಳಗಿನ ಮಾರ್ಗ:'} ${m[1]}`;

  // "X L Logged Irrigation"
  m = trimmed.match(/^([\d,]+)\s*L\s+Logged Irrigation$/i);
  if (m) return isHi ? `${m[1]} ली. दर्ज सिंचाई` : `${m[1]} ಲೀ. ದಾಖಲಾದ ನೀರಾವರಿ`;

  // "X verified outbreaks"
  m = trimmed.match(/^(\d+)\s+verified outbreaks$/i);
  if (m) return isHi ? `${m[1]} सत्यापित प्रकोप` : `${m[1]} ದೃಢೀಕೃತ ಪ್ರಕರಣಗಳು`;

  // "Next: ..."
  m = trimmed.match(/^Next:\s*(.+)$/i);
  if (m) return `${isHi ? 'अगली फसल:' : 'ಮುಂದಿನ ಬೆಳೆ:'} ${m[1]}`;

  return null;
}

/**
 * Translates a single English UI phrase into target language (`hi` | `kn`), returning
 * the original English string unchanged when no translation entry exists.
 */
export function translatePhrase(rawText, lang = 'en') {
  if (!rawText || lang === 'en' || !PHRASE_DICT[lang]) return rawText;
  const trimmed = String(rawText).trim();
  if (!trimmed || trimmed.length > 260) return rawText;

  // Preserve scientific botanical names or pure numbers/dates untouched
  if (/^[\d\s.,:%°/+()-]+$/.test(trimmed)) return rawText;

  const exactIdx = LOWER_PHRASE_INDEX[lang];
  const direct = exactIdx.get(trimmed.toLowerCase());
  if (direct) {
    const leading = rawText.match(/^\s*/)?.[0] || '';
    const trailing = rawText.match(/\s*$/)?.[0] || '';
    return `${leading}${direct}${trailing}`;
  }

  const patternTranslated = translateDynamicPattern(trimmed, lang);
  if (patternTranslated) {
    const leading = rawText.match(/^\s*/)?.[0] || '';
    const trailing = rawText.match(/\s*$/)?.[0] || '';
    return `${leading}${patternTranslated}${trailing}`;
  }

  return rawText;
}

const origTextMap = new WeakMap();
const origAttrMap = new WeakMap();
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA', 'SVG']);

/**
 * Recursively translates text nodes and input placeholders inside `root`, cleanly restoring
 * original English strings when switching back to `en` or across `hi` <-> `kn`.
 */
export function translateElementTree(root, lang = 'en') {
  if (!root || typeof document === 'undefined' || typeof NodeFilter === 'undefined') return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
      if (parent.closest('.leaflet-container')) return NodeFilter.FILTER_REJECT;
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const nodes = [];
  let curr = walker.nextNode();
  while (curr) {
    nodes.push(curr);
    curr = walker.nextNode();
  }

  for (const textNode of nodes) {
    if (!origTextMap.has(textNode)) {
      origTextMap.set(textNode, textNode.nodeValue);
    }
    const baseText = origTextMap.get(textNode);
    const nextVal = lang === 'en' ? baseText : translatePhrase(baseText, lang);
    if (textNode.nodeValue !== nextVal) {
      textNode.nodeValue = nextVal;
    }
  }

  // Translate placeholders & aria-labels on interactive elements
  const attrs = ['placeholder', 'aria-label', 'title'];
  root.querySelectorAll('input[placeholder], textarea[placeholder], [aria-label], [title]').forEach((el) => {
    if (!origAttrMap.has(el)) origAttrMap.set(el, {});
    const saved = origAttrMap.get(el);
    for (const attr of attrs) {
      if (!el.hasAttribute(attr)) continue;
      if (saved[attr] === undefined) {
        saved[attr] = el.getAttribute(attr);
      }
      const nextAttr = lang === 'en' ? saved[attr] : translatePhrase(saved[attr], lang);
      if (el.getAttribute(attr) !== nextAttr) {
        el.setAttribute(attr, nextAttr);
      }
    }
  });
}

export function t(key, lang = 'en') {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  return dict[key] || TRANSLATIONS.en[key] || key;
}

export function getSpeechLang(lang = 'en') {
  if (String(lang).includes('-')) return lang;
  return SUPPORTED_LANGUAGES.find((l) => l.code === lang)?.speechLang || 'en-IN';
}

export function isVoiceInputSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

/**
 * Translates spoken Indian-language text into English using free keyless public APIs
 * (Google GTX primary for wide Indian language support + MyMemory fallback).
 */
export async function translateIndianTextToEnglish(text, sourceLang = 'auto') {
  const cleaned = String(text || '').trim();
  if (!cleaned) return null;

  const iso = String(sourceLang || 'auto').split('-')[0].toLowerCase();
  const hasNonAscii = /[^\u0000-\u007F]/.test(cleaned);
  if (iso === 'en' && !hasNonAscii) return null;

  const gtxSource = iso === 'en' ? 'auto' : iso;
  try {
    const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      gtxSource
    )}&tl=en&dt=t&q=${encodeURIComponent(cleaned)}`;
    const res = await fetch(gtxUrl);
    if (res.ok) {
      const json = await res.json();
      const translated = Array.isArray(json?.[0])
        ? json[0].map((part) => part?.[0] || '').join('').trim()
        : '';
      if (translated) return translated;
    }
  } catch {
    // fallback to MyMemory below
  }

  if (gtxSource !== 'auto') {
    try {
      const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        cleaned
      )}&langpair=${encodeURIComponent(gtxSource)}|en`;
      const res = await fetch(mmUrl);
      if (res.ok) {
        const json = await res.json();
        const translated = json?.responseData?.translatedText?.trim();
        if (translated) return translated;
      }
    } catch {
      // ignore if unreachable
    }
  }

  return null;
}

export function formatVoiceNoteValue(basePrefix, spokenText, englishText, needsTranslation, isPending = false) {
  const prefix = String(basePrefix || '').trim();
  const body = String(spokenText || '').trim();
  if (!body) return prefix;

  let entry = body;
  if (needsTranslation) {
    if (englishText && englishText.toLowerCase() !== body.toLowerCase()) {
      entry = `${body}\n(English: ${englishText})`;
    } else if (isPending) {
      entry = `${body}\n(English: translating...)`;
    }
  }

  return prefix ? `${prefix}\n\n${entry}` : entry;
}

/**
 * Starts continuous real-time browser Web Speech dictation across Indian languages.
 * Types live spoken script as user speaks, and places the English translation inside brackets directly below.
 */
export function startVoiceDictation(targetTextarea, langOrSpeechCode = 'en-IN', { onStart, onEnd, onError } = {}) {
  if (!isVoiceInputSupported()) {
    onError?.('Voice dictation requires Chrome or Edge Web Speech support.');
    return null;
  }

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const speechBcp47 = getSpeechLang(langOrSpeechCode);
  const langMeta = INDIAN_SPEECH_LANGUAGES.find((l) => l.code === speechBcp47);
  const isoCode = langMeta?.iso || speechBcp47.split('-')[0];

  const recognition = new SpeechRec();
  recognition.lang = speechBcp47;
  recognition.interimResults = true;
  recognition.continuous = true;
  recognition.maxAlternatives = 1;

  const basePrefix = targetTextarea ? targetTextarea.value.trim() : '';
  let latestSpoken = '';
  let latestEnglish = '';
  let lastTranslateAt = 0;
  let translateTimer = null;
  let translationJobSeq = 0;

  const applyValue = (isPending = false) => {
    if (!targetTextarea || !latestSpoken) return;
    const hasNonAscii = /[^\u0000-\u007F]/.test(latestSpoken);
    const needsTranslation = isoCode !== 'en' || hasNonAscii;
    targetTextarea.value = formatVoiceNoteValue(basePrefix, latestSpoken, latestEnglish, needsTranslation, isPending);
    targetTextarea.dispatchEvent(new Event('input', { bubbles: true }));
  };

  const runLiveTranslation = async (textSnapshot, force = false) => {
    const text = String(textSnapshot || '').trim();
    if (!text) return;
    const hasNonAscii = /[^\u0000-\u007F]/.test(text);
    const srcIso = hasNonAscii && isoCode === 'en' ? 'auto' : isoCode;
    if (srcIso === 'en') return;

    const now = Date.now();
    if (!force && now - lastTranslateAt < 500) {
      if (!translateTimer) {
        translateTimer = setTimeout(() => {
          translateTimer = null;
          runLiveTranslation(latestSpoken, true);
        }, 520);
      }
      return;
    }

    lastTranslateAt = now;
    const seq = ++translationJobSeq;
    const translated = await translateIndianTextToEnglish(text, srcIso);
    if (seq !== translationJobSeq) return;
    if (translated) {
      latestEnglish = translated;
      applyValue(false);
    }
  };

  recognition.onstart = () => onStart?.();
  recognition.onresult = (event) => {
    let settled = '';
    let interim = '';
    for (let i = 0; i < event.results.length; i++) {
      const chunk = event.results[i]?.[0]?.transcript || '';
      if (event.results[i].isFinal) {
        settled += `${chunk} `;
      } else {
        interim += chunk;
      }
    }
    latestSpoken = `${settled}${interim}`.trim();
    if (!latestSpoken) return;

    const hasNonAscii = /[^\u0000-\u007F]/.test(latestSpoken);
    const needsTranslation = isoCode !== 'en' || hasNonAscii;
    applyValue(needsTranslation && !latestEnglish);
    if (needsTranslation) {
      runLiveTranslation(latestSpoken, Boolean(!interim.trim()));
    }
  };

  recognition.onerror = (evt) => {
    if (evt?.error === 'aborted' || evt?.error === 'no-speech') return;
    onError?.(evt?.error === 'not-allowed' ? 'Microphone permission denied.' : 'Could not capture speech.');
  };

  recognition.onend = () => {
    if (translateTimer) {
      clearTimeout(translateTimer);
      translateTimer = null;
    }
    if (latestSpoken) {
      runLiveTranslation(latestSpoken, true);
    }
    onEnd?.();
  };

  recognition.start();
  return {
    recognition,
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore if already stopped
      }
    }
  };
}
