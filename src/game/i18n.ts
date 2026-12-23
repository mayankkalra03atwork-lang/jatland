import { DistrictId, GameLanguage } from './types';

export interface UiStrings {
  titleMain: string;
  titleSub: string;
  newGame: string;
  continueGame: string;
  settings: string;
  credits: string;
  back: string;
  controlsHint: string;
  languageLabel: string;
  graphicsPreset: string;
  masterVolume: string;
  sfxVolume: string;
  autoDayNight: string;
  cash: string;
  health: string;
  wantedLabel: string;
  missionPrefix: string;
  gpsTarget: string;
  onFoot: string;
  mapBtn: string;
  hornBtn: string;
  exitHint: string;
  pausedTitle: string;
  resumeGame: string;
  saveProgress: string;
  callSuv: string;
  cycleTime: string;
  weatherLabel: string;
  weatherClear: string;
  weatherRain: string;
  returnMainMenu: string;
  mapTitle: string;
  mapSubtitle: string;
  clearWaypoint: string;
  districtsHeading: string;
  gpsRouteBtn: string;
  driveHereBtn: string;
  returnToGame: string;
  controlsTitle: string;
  close: string;
  storyCompleteTitle: string;
  bustedTitle: string;
  missionFailedTitle: string;
  retryMission: string;
  freeRoam: string;
  drivePrompt: (vehicle: string) => string;
  chaiPrompt: string;
  welcomeToast: string;
  chaiHealedToast: string;
  chaiChatToast: string;
  savedToast: string;
  suvDeliveredToast: string;
  policeEvadedToast: string;
  enteredVehicleToast: (vehicle: string) => string;
  nextObjectiveToast: (label: string) => string;
  missionCompleteToast: (title: string, reward: number, nextTitle?: string) => string;
  timeMorning: string;
  timeAfternoon: string;
  timeGolden: string;
  timeNight: string;
  rainStartedToast: string;
  clearSkiesToast: string;
  freeRoamTitle: string;
  freeRoamObjective: string;
  playOnline: string;
  playerTagLabel: string;
  roomCodeLabel: string;
  garageBtn: string;
  garageTitle: string;
  pagdiLabel: string;
  kurtaColorLabel: string;
  tharColorLabel: string;
  glbImportTitle: string;
  glbDropAvatar: string;
  glbDropSuv: string;
  resetProcedural: string;
  onlineLabel: string;
  chatPlaceholder: string;
  sendBtn: string;
  quickChats: string[];
  playerJoinedToast: (name: string) => string;
  playerLeftToast: (name: string) => string;
  haweliName: string;
  haweliRestPrompt: string;
  haweliRestToast: string;
  plantPrompt: (cropLabel: string, cost: number) => string;
  waterPrompt: string;
  harvestPrompt: (cropLabel: string, reward: number) => string;
  cropWheat: string;
  cropCorn: string;
  seedSwitchHint: (cropLabel: string) => string;
  plantedToast: (cropLabel: string) => string;
  wateredToast: string;
  harvestedToast: (cropLabel: string, reward: number) => string;
  tractorHarvestToast: (count: number, reward: number) => string;
  notEnoughCashToast: string;
  gpsHaweliBtn: string;
  fleetTitle: string;
  districtNames: Record<DistrictId, string>;
  missionTitles: Record<number, string>;
  objectiveLabels: Record<string, string>;
}

const EN: UiStrings = {
  titleMain: 'DELHI NCR',
  titleSub: 'THE CAPITAL · BADMASHI',
  newGame: 'NEW GAME',
  continueGame: 'CONTINUE',
  settings: 'SETTINGS',
  credits: 'CREDITS',
  back: 'Back',
  controlsHint:
    'WASD Move & Drive · Shift Sprint · Space Jump / Handbrake · F Enter Vehicle · E Interact · H Horn · M Map · Esc Pause',
  languageLabel: 'Language',
  graphicsPreset: 'Graphics Preset',
  masterVolume: 'Master Volume',
  sfxVolume: 'Engine & SFX Volume',
  autoDayNight: 'Dynamic Day / Night Cycle',
  cash: 'Cash',
  health: 'Health',
  wantedLabel: 'DELHI POLICE',
  missionPrefix: 'Mission',
  gpsTarget: 'GPS Target',
  onFoot: 'On Foot',
  mapBtn: 'Map [M]',
  hornBtn: 'Horn [H]',
  exitHint: 'Exit [F]',
  pausedTitle: 'Game Paused',
  resumeGame: 'Resume Game',
  saveProgress: 'Save Progress',
  callSuv: 'Call Kala Sher SUV',
  cycleTime: 'Cycle Time',
  weatherLabel: 'Weather',
  weatherClear: 'Clear',
  weatherRain: 'Monsoon',
  returnMainMenu: 'Return to Main Menu',
  mapTitle: 'Delhi NCR Tactical Map',
  mapSubtitle: 'Click anywhere on the map to set a GPS waypoint · Red dot: You · Gold ring: Destination',
  clearWaypoint: 'Clear Waypoint',
  districtsHeading: '12 Connected NCR Zones',
  gpsRouteBtn: 'GPS Route',
  driveHereBtn: 'Drive Here',
  returnToGame: 'Return to Game [M]',
  controlsTitle: 'Controls Tutorial',
  close: 'Close',
  storyCompleteTitle: 'SOUTH DELHI CONQUERED',
  bustedTitle: 'BUSTED',
  missionFailedTitle: 'MISSION FAILED',
  retryMission: 'Retry Mission',
  freeRoam: 'Free Roam',
  drivePrompt: (v) => `Press F to drive ${v}`,
  chaiPrompt: 'Press E for Masala Chai & Health (₹50)',
  welcomeToast: 'Ram Ram Jat Ji! Your Royal Bullet & HR-26 Thar are right here — press F to ride or E to interact.',
  chaiHealedToast: 'Had Adrak Masala Chai & Momos (-₹50). Full health restored!',
  chaiChatToast: 'Chaiwala: "Kadak adrak chai ready hai, Choudhary Sahab!"',
  savedToast: 'Progress saved to browser storage.',
  suvDeliveredToast: 'HR-26 Kala Sher 4x4 delivered nearby!',
  policeEvadedToast: 'Delhi Police pursuit evaded!',
  enteredVehicleToast: (v) => `Entered ${v}`,
  nextObjectiveToast: (label) => `Next Objective: ${label}`,
  missionCompleteToast: (title, reward, nextTitle) =>
    nextTitle
      ? `Mission Complete: ${title} (+₹${reward.toLocaleString()})! Next: ${nextTitle}`
      : `Mission Complete: ${title} (+₹${reward.toLocaleString()})!`,
  timeMorning: 'Morning',
  timeAfternoon: 'Afternoon',
  timeGolden: 'Golden Hour',
  timeNight: 'Night',
  rainStartedToast: 'Delhi Monsoon Rain started',
  clearSkiesToast: 'Clear South Delhi Skies',
  freeRoamTitle: 'Free Roam South Delhi',
  freeRoamObjective: 'All 6 Story Missions Complete! Rule all 5 districts.',
  playOnline: 'PLAY MULTIPLAYER',
  playerTagLabel: 'Callsign',
  roomCodeLabel: 'Server Room',
  garageBtn: 'Garage [G]',
  garageTitle: 'Jat Garage & 3D Studio',
  pagdiLabel: 'Haryanvi Pagdi (Safa)',
  kurtaColorLabel: 'Kurta Fabric Color',
  tharColorLabel: 'Kala Sher 4x4 Paint',
  glbImportTitle: 'Import Custom .GLB Model (Sketchfab / Blender)',
  glbDropAvatar: 'Load Avatar .GLB',
  glbDropSuv: 'Load SUV .GLB',
  resetProcedural: 'Reset Default Models',
  onlineLabel: 'ONLINE',
  chatPlaceholder: 'Message South Delhi lobby...',
  sendBtn: 'Send',
  quickChats: ['Ram Ram Bhaiyon!', 'Race to Qutub?', 'Hauz Khas Meet!', 'Police Peeche Hai!'],
  playerJoinedToast: (n) => `${n} joined South Delhi`,
  playerLeftToast: (n) => `${n} left the room`,
  haweliName: 'Jat Ki Haweli & Khet',
  haweliRestPrompt: 'Press E to Rest, Heal & Save at Jat Haweli',
  haweliRestToast: 'Rested at Choudhary Haweli! 100% Health, Progress Saved.',
  plantPrompt: (c, cost) => `Press E to Plant ${c} (₹${cost}) · [B] Switch Seed`,
  waterPrompt: 'Press E to Water Crop (2x Growth)',
  harvestPrompt: (c, reward) => `Press E or drive Tractor to Harvest ${c} (+₹${reward})`,
  cropWheat: 'Gehu (Wheat)',
  cropCorn: 'Makka (Corn)',
  seedSwitchHint: (c) => `Selected Seed: ${c}`,
  plantedToast: (c) => `Planted ${c} in your Khet! Water it with E to grow fast.`,
  wateredToast: 'Irrigated crop from Haweli Tubewell! Growing 2x faster.',
  harvestedToast: (c, reward) => `Harvested ${c}! +₹${reward}`,
  tractorHarvestToast: (count, reward) => `Tractor harvested ${count} plot(s)! +₹${reward}`,
  notEnoughCashToast: 'Not enough cash for seeds!',
  gpsHaweliBtn: 'Go to Haweli & Khet',
  fleetTitle: 'Delhi NCR Fleet (Spawn Any)',
  districtNames: {
    hauz_khas: 'Hauz Khas Village',
    greater_kailash: 'Greater Kailash',
    saket: 'Saket',
    mehrauli: 'Mehrauli',
    vasant_kunj: 'Vasant Kunj',
    connaught_place: 'Connaught Place',
    old_delhi: 'Old Delhi · Chandni Chowk',
    lutyens: 'India Gate · Lutyens',
    gurgaon: 'Gurugram · CyberHub',
    noida: 'Noida Sector 18',
    ghaziabad: 'Ghaziabad · Indirapuram',
    faridabad: 'Faridabad · Badkhal',
  },
  missionTitles: {
    1: 'Hauz Khas Awakening',
    2: 'Chai & Parcel Run',
    3: 'M-Block to Citywalk',
    4: 'Press Enclave Timed Run',
    5: 'Qutub Street Circuit',
    6: 'Capital Escape',
    7: 'Chandni Chowk Badmashi',
    8: 'NH-48 Systumm Convoy',
    9: 'NCR Don Finale',
  },
  objectiveLabels: {
    m1_cafe: 'Check in at Social Rooftop Cafe Strip',
    m1_fort: 'Visit the Hauz Khas Fort Entrance',
    m1_lake: 'Reach the Lakefront Promenade',
    m2_pickup: 'Collect Parcel at Kunzum Chai Cafe',
    m2_deliver: 'Deliver Parcel to GK M-Block Market',
    m3_pickup: 'Pick up VIP at GK Luxury Avenue',
    m3_drop: 'Drop off at Saket Citywalk Entrance',
    m4_mid: 'Cross Sri Aurobindo Junction',
    m4_finish: 'Reach Vasant Square Plaza before timer expires',
    m5_cp1: 'Checkpoint 1: Nelson Mandela Junction',
    m5_cp2: 'Checkpoint 2: Qutub Spire Approach',
    m5_cp3: 'Checkpoint 3: Mehrauli-Gurgaon Turn',
    m5_cp4: 'Finish Line: Saket South Boulevard',
    m6_decoy: 'Break through Outer Ring Blockade',
    m6_safe: 'Reach Mehrauli Heritage Safehouse',
    m7_indiagate: 'Cruise past India Gate Arch',
    m7_cp: 'Pick up contact at Connaught Place Circle',
    m7_chandni: 'Meet Ustad outside Jama Masjid & Red Fort',
    m8_cyber: 'Rally at Gurgaon CyberHub (HR-26)',
    m8_faridabad: 'Cross Faridabad Badkhal Toll',
    m8_noida: 'Finish at Noida Sector 18 Market (UP-16)',
    m9_gzb: 'Assert dominance at Ghaziabad Chowk (UP-14)',
    m9_home: 'Escape all police back to Jat Ki Haweli',
  },
};

const HI: UiStrings = {
  titleMain: 'दिल्ली NCR',
  titleSub: 'द कैपिटल · बदमाशी',
  newGame: 'नया खेल',
  continueGame: 'जारी रखें',
  settings: 'सेटिंग्स',
  credits: 'क्रेडिट्स',
  back: 'वापस',
  controlsHint:
    'WASD चलें/चलाएँ · Shift दौड़ें · Space कूद/हैंडब्रेक · F गाड़ी · E इंटरैक्ट · H हॉर्न · M नक्शा · Esc पॉज़',
  languageLabel: 'भाषा',
  graphicsPreset: 'ग्राफ़िक्स क्वालिटी',
  masterVolume: 'मास्टर वॉल्यूम',
  sfxVolume: 'इंजन व साउंड वॉल्यूम',
  autoDayNight: 'दिन / रात चक्र',
  cash: 'नकद',
  health: 'सेहत',
  wantedLabel: 'दिल्ली पुलिस',
  missionPrefix: 'मिशन',
  gpsTarget: 'जीपीएस दूरी',
  onFoot: 'पैदल',
  mapBtn: 'नक्शा [M]',
  hornBtn: 'हॉर्न [H]',
  exitHint: 'बाहर [F]',
  pausedTitle: 'खेल रुका हुआ है',
  resumeGame: 'खेल जारी रखें',
  saveProgress: 'प्रगति सेव करें',
  callSuv: 'काली थार बुलाएँ',
  cycleTime: 'समय बदलें',
  weatherLabel: 'मौसम',
  weatherClear: 'साफ़',
  weatherRain: 'मानसून',
  returnMainMenu: 'मुख्य मेनू पर जाएँ',
  mapTitle: 'दिल्ली NCR नक्शा',
  mapSubtitle: 'जीपीएस पिन लगाने के लिए नक्शे पर क्लिक करें · लाल: आप · सुनहरा: मंज़िल',
  clearWaypoint: 'पिन हटाएँ',
  districtsHeading: '12 जुड़े हुए NCR इलाके',
  gpsRouteBtn: 'जीपीएस रास्ता',
  driveHereBtn: 'यहाँ चलें',
  returnToGame: 'खेल में लौटें [M]',
  controlsTitle: 'कंट्रोल गाइड',
  close: 'बंद करें',
  storyCompleteTitle: 'साउथ दिल्ली फ़तेह',
  bustedTitle: 'पकड़े गए',
  missionFailedTitle: 'मिशन असफल',
  retryMission: 'फिर से कोशिश करें',
  freeRoam: 'फ्री रोम',
  drivePrompt: (v) => `${v} चलाने के लिए F दबाएँ`,
  chaiPrompt: 'मसाला चाय और सेहत के लिए E दबाएँ (₹50)',
  welcomeToast: 'राम राम चौधरी साहब! रॉयल बुलेट व HR-26 थार पास खड़ी हैं — F से चलाएँ, E से मिलें।',
  chaiHealedToast: 'अदरक मसाला चाय और मोमोज़ लिए (-₹50)। सेहत 100% हुई!',
  chaiChatToast: 'चायवाला: "कड़क अदरक चाय तैयार है, चौधरी साहब!"',
  savedToast: 'आपकी प्रगति ब्राउज़र में सेव हो गई।',
  suvDeliveredToast: 'HR-26 काली थार आपके पास आ गई है!',
  policeEvadedToast: 'दिल्ली पुलिस से पीछा छूटा!',
  enteredVehicleToast: (v) => `${v} में बैठे`,
  nextObjectiveToast: (label) => `अगला लक्ष्य: ${label}`,
  missionCompleteToast: (title, reward, nextTitle) =>
    nextTitle
      ? `मिशन पूरा: ${title} (+₹${reward.toLocaleString()})! अगला: ${nextTitle}`
      : `मिशन पूरा: ${title} (+₹${reward.toLocaleString()})!`,
  timeMorning: 'सुबह',
  timeAfternoon: 'दोपहर',
  timeGolden: 'शाम',
  timeNight: 'रात',
  rainStartedToast: 'दिल्ली मानसून बारिश शुरू',
  clearSkiesToast: 'आसमान साफ़ हो गया',
  freeRoamTitle: 'फ्री रोम साउथ दिल्ली',
  freeRoamObjective: 'सभी 6 मिशन पूरे! पूरे साउथ दिल्ली में घूमो।',
  playOnline: 'ऑनलाइन मल्टीप्लेयर',
  playerTagLabel: 'खिलाड़ी का नाम',
  roomCodeLabel: 'रूम कोड',
  garageBtn: 'गैरेज [G]',
  garageTitle: 'जाट गैरेज व 3D स्टूडियो',
  pagdiLabel: 'रॉयल हरियाणवी पगड़ी',
  kurtaColorLabel: 'कुर्ते का रंग',
  tharColorLabel: 'काली थार का रंग',
  glbImportTitle: 'कस्टम .GLB मॉडल डालें (Sketchfab / Blender)',
  glbDropAvatar: 'अवतार .GLB चुनें',
  glbDropSuv: 'गाड़ी .GLB चुनें',
  resetProcedural: 'डिफ़ॉल्ट मॉडल रीसेट करें',
  onlineLabel: 'ऑनलाइन',
  chatPlaceholder: 'लॉबी में मैसेज लिखें...',
  sendBtn: 'भेजें',
  quickChats: ['राम राम भाइयों!', 'क़ुतुब तक रेस?', 'हौज़ खास में मिलो!', 'पुलिस पीछे है!'],
  playerJoinedToast: (n) => `${n} दिल्ली में जुड़ गए`,
  playerLeftToast: (n) => `${n} रूम से चले गए`,
  haweliName: 'जाट की हवेली और खेत',
  haweliRestPrompt: 'जाट हवेली में आराम व सेव करने के लिए E दबाएँ',
  haweliRestToast: 'चौधरी हवेली में आराम किया! सेहत 100%, गेम सेव हुआ।',
  plantPrompt: (c, cost) => `${c} बोने के लिए E दबाएँ (₹${cost}) · [B] बीज बदलें`,
  waterPrompt: 'फसल को पानी देने के लिए E दबाएँ (तेज़ उगेगी)',
  harvestPrompt: (c, reward) => `${c} काटने के लिए E दबाएँ या ट्रैक्टर चलाएँ (+₹${reward})`,
  cropWheat: 'गेहूँ (Wheat)',
  cropCorn: 'मक्का (Corn)',
  seedSwitchHint: (c) => `बीज चुना: ${c}`,
  plantedToast: (c) => `खेत में ${c} बो दिया! पानी देने के लिए E दबाएँ।`,
  wateredToast: 'ट्यूबवेल से सिंचाई हो गई! फसल दोगुनी तेज़ उगेगी।',
  harvestedToast: (c, reward) => `${c} की कटाई पूरी! +₹${reward}`,
  tractorHarvestToast: (count, reward) => `ट्रैक्टर से ${count} खेत कटे! +₹${reward}`,
  notEnoughCashToast: 'बीज के लिए पर्याप्त पैसे नहीं हैं!',
  gpsHaweliBtn: 'हवेली व खेत जाएँ',
  fleetTitle: 'दिल्ली NCR गाड़ियाँ (तुरंत मँगाएँ)',
  districtNames: {
    hauz_khas: 'हौज़ खास विलेज',
    greater_kailash: 'ग्रेटर कैलाश',
    saket: 'साकेत',
    mehrauli: 'महरौली',
    vasant_kunj: 'वसंत कुंज',
    connaught_place: 'कनॉट प्लेस (CP)',
    old_delhi: 'पुरानी दिल्ली · चाँदनी चौक',
    lutyens: 'इंडिया गेट · लुटियंस',
    gurgaon: 'गुरुग्राम · साइबरहब',
    noida: 'नोएडा सेक्टर 18',
    ghaziabad: 'गाज़ियाबाद · इंदिरापुरम',
    faridabad: 'फ़रीदाबाद · बड़खल',
  },
  missionTitles: {
    1: 'हौज़ खास की शुरुआत',
    2: 'चाय और पार्सल डिलीवरी',
    3: 'एम-ब्लॉक से सिटीवॉक',
    4: 'प्रेस एन्क्लेव तेज़ दौड़',
    5: 'क़ुतुब स्ट्रीट रेस',
    6: 'पुलिस से बच निकलो',
    7: 'चाँदनी चौक बदमाशी',
    8: 'NH-48 सिस्टम कॉन्वॉय',
    9: 'NCR डॉन फिनाले',
  },
  objectiveLabels: {
    m1_cafe: 'सोशल रूफ़टॉप कैफ़े स्ट्रिप पहुँचें',
    m1_fort: 'हौज़ खास किले के दरवाज़े पर जाएँ',
    m1_lake: 'लेकफ्रंट झील किनारे पहुँचें',
    m2_pickup: 'कुंज़म चाय कैफ़े से पार्सल उठाएँ',
    m2_deliver: 'GK एम-ब्लॉक मार्केट में पार्सल दें',
    m3_pickup: 'GK लक्ज़री एवेन्यू से VIP को बैठाएँ',
    m3_drop: 'साकेत सिटीवॉक मॉल गेट पर छोड़ें',
    m4_mid: 'श्री अरबिंदो जंक्शन पार करें',
    m4_finish: 'समय खत्म होने से पहले वसंत स्क्वायर पहुँचें',
    m5_cp1: 'चेकपॉइंट 1: नेल्सन मंडेला जंक्शन',
    m5_cp2: 'चेकपॉइंट 2: क़ुतुब मीनार मार्ग',
    m5_cp3: 'चेकपॉइंट 3: महरौली-गुड़गाँव मोड़',
    m5_cp4: 'फिनिश लाइन: साकेत साउथ बुलेवार्ड',
    m6_decoy: 'आउटर रिंग नाकाबंदी तोड़ें',
    m6_safe: 'महरौली हेरिटेज सेफहाउस पहुँचें',
    m7_indiagate: 'इंडिया गेट के सामने से निकलें',
    m7_cp: 'कनॉट प्लेस सर्कल से साथी को उठाएँ',
    m7_chandni: 'जामा मस्जिद व लाल किला मिलन',
    m8_cyber: 'गुरुग्राम साइबरहब रैली (HR-26)',
    m8_faridabad: 'फ़रीदाबाद बड़खल टोल पार करें',
    m8_noida: 'नोएडा सेक्टर 18 मार्केट पहुँचें (UP-16)',
    m9_gzb: 'गाज़ियाबाद चौक पर दबदबा दिखाएँ (UP-14)',
    m9_home: 'पुलिस को चकमा देकर जाट हवेली लौटें',
  },
};

const HR: UiStrings = {
  titleMain: 'दिल्ली NCR',
  titleSub: 'हरियाणा का छोरा · बदमाशी',
  newGame: 'नया खेल चाल्ले',
  continueGame: 'आग्गे खेल',
  settings: 'सेटिंग्स',
  credits: 'क्रेडिट्स',
  back: 'पाच्छै',
  controlsHint:
    'WASD चाल/गाड़ी · Shift भाज · Space कूद/हैंडब्रेक · F गाड़ी · E काम/मिल · H हॉर्न · M नक्शा · Esc पॉज़',
  languageLabel: 'बोली (Language)',
  graphicsPreset: 'ग्राफ़िक्स सेटिंग',
  masterVolume: 'आवाज़ (Master)',
  sfxVolume: 'गाड़ी व हॉर्न आवाज़',
  autoDayNight: 'दिन-रात बदलता टाइम',
  cash: 'रोकड़ा',
  health: 'ताक़त',
  wantedLabel: 'दिल्ली पुलिस पाच्छै',
  missionPrefix: 'काम',
  gpsTarget: 'रास्ता दूरी',
  onFoot: 'पैदल',
  mapBtn: 'नक्शा [M]',
  hornBtn: 'हॉर्न [H]',
  exitHint: 'उतर [F]',
  pausedTitle: 'गेम रोक्या सै',
  resumeGame: 'चालू कर भाई',
  saveProgress: 'सेव कर दे',
  callSuv: 'HR-26 काली थार मंगा',
  cycleTime: 'टाइम बदल',
  weatherLabel: 'मौसम',
  weatherClear: 'साफ़ मौसम',
  weatherRain: 'मेह बरसे',
  returnMainMenu: 'मेन मेनू पे जा',
  mapTitle: 'पूरी दिल्ली NCR का नक्शा',
  mapSubtitle: 'जड़ै जाना सै नक्शे पे दाब दे · लाल: तू · सुनहरा: ठिकाना',
  clearWaypoint: 'निशान हटा',
  districtsHeading: '12 जुड़े होए NCR इलाके',
  gpsRouteBtn: 'रास्ता दिखा',
  driveHereBtn: 'उड़ै चाल',
  returnToGame: 'गेम में चाल [M]',
  controlsTitle: 'बटन की जाणकारी',
  close: 'बंद कर',
  storyCompleteTitle: 'पूरा दिल्ली जीत लिया!',
  bustedTitle: 'पुलिस ने धर लिया',
  missionFailedTitle: 'काम बिगड़ गया',
  retryMission: 'दोबारा ट्राई कर',
  freeRoam: 'खुल्ला घूम',
  drivePrompt: (v) => `${v} में बैठण खातिर F दाब`,
  chaiPrompt: 'मसाला चा अर मोमोज़ खातिर E दाब (₹50)',
  welcomeToast: 'राम राम जाट भाई! साम्हणे बुलेट अर HR-26 थार खड़ी सै — F दाब के चला दे!',
  chaiHealedToast: 'कड़क अदरक की चा अर मोमोज़ खा लिए (-₹50)। ताक़त 100% होगी!',
  chaiChatToast: 'चा वाला: "राम राम जाट जी! एक नंबर अदरक चा बणा रखी सै!"',
  savedToast: 'तेरा गेम सेव हो लिया भाई।',
  suvDeliveredToast: 'तेरी HR-26 काली थार साम्हणे आगी!',
  policeEvadedToast: 'दिल्ली पुलिस ते पीछा छुड़ा लिया!',
  enteredVehicleToast: (v) => `${v} में बैठ लिया`,
  nextObjectiveToast: (label) => `अगला काम: ${label}`,
  missionCompleteToast: (title, reward, nextTitle) =>
    nextTitle
      ? `मौज कर दी! ${title} पूरा (+₹${reward.toLocaleString()}) · अगला: ${nextTitle}`
      : `मौज कर दी! ${title} पूरा (+₹${reward.toLocaleString()})!`,
  timeMorning: 'तड़के (सुबह)',
  timeAfternoon: 'दुपहर',
  timeGolden: 'सांझ',
  timeNight: 'रात',
  rainStartedToast: 'सावन का मेह बरसण लाग गया!',
  clearSkiesToast: 'मेह थम गया, मौसम साफ़ सै',
  freeRoamTitle: 'खुल्ला घूम साउथ दिल्ली',
  freeRoamObjective: 'सारे 6 काम पूरे कर दिए! अब टशन में घूम भाई।',
  playOnline: 'ऑनलाइन गेम चाल्ले',
  playerTagLabel: 'तेरा नाम (Tag)',
  roomCodeLabel: 'अड्डा / रूम कोड',
  garageBtn: 'गैराज [G]',
  garageTitle: 'जाट गैराज अर कस्टम 3D',
  pagdiLabel: 'हरियाणवी पगड़ी (साफा)',
  kurtaColorLabel: 'कुर्ते का रंग',
  tharColorLabel: 'HR-26 थार का पेंट',
  glbImportTitle: 'Sketchfab / Blender ते .GLB मॉडल लगा',
  glbDropAvatar: 'छोरे का .GLB लगा',
  glbDropSuv: 'गाड़ी का .GLB लगा',
  resetProcedural: 'असली जाट व थार ला',
  onlineLabel: 'ऑनलाइन',
  chatPlaceholder: 'भाइयों ते बात कर...',
  sendBtn: 'भेज दे',
  quickChats: ['राम राम भाइयों!', 'क़ुतुब पे रेस लावें?', 'हौज़ खास आ जाओ!', 'पुलिस पाच्छै पड़गी!'],
  playerJoinedToast: (n) => `${n} अड्डे में आ गया`,
  playerLeftToast: (n) => `${n} निकल लिया`,
  haweliName: 'जाट की हवेली अर खेत',
  haweliRestPrompt: 'अपणी हवेली में आराम अर गेम सेव खातिर E दाब',
  haweliRestToast: 'चौधरी हवेली में आराम कर लिया! ताक़त 100%, गेम सेव होग्या।',
  plantPrompt: (c, cost) => `${c} बोण खातिर E दाब (₹${cost}) · [B] बीज बदल`,
  waterPrompt: 'खेत में पाणी लाण खातिर E दाब (दुगनी तेजी ते उगेगी)',
  harvestPrompt: (c, reward) => `${c} काटण खातिर E दाब या ट्रैक्टर चला (+₹${reward})`,
  cropWheat: 'गेहूँ (Gehu)',
  cropCorn: 'मक्का (Makka)',
  seedSwitchHint: (c) => `बीज: ${c}`,
  plantedToast: (c) => `खेत में ${c} बो दिया भाई! पाणी दे दे E ते।`,
  wateredToast: 'ट्यूबवेल ते पाणी लग गया! फसल फटाफट पकेगी।',
  harvestedToast: (c, reward) => `फसल काट ली ${c}! +₹${reward} मिल गए!`,
  tractorHarvestToast: (count, reward) => `स्वराज ट्रैक्टर ते ${count} खेत काट दिए! +₹${reward}`,
  notEnoughCashToast: 'बीज खातिर रोकड़ा कम सै भाई!',
  gpsHaweliBtn: 'हवेली अर खेत जा',
  fleetTitle: 'पूरी दिल्ली NCR गाड़ियाँ (मंगा ले)',
  districtNames: {
    hauz_khas: 'हौज़ खास विलेज',
    greater_kailash: 'ग्रेटर कैलाश',
    saket: 'साकेत',
    mehrauli: 'महरौली',
    vasant_kunj: 'वसंत कुंज',
    connaught_place: 'कनॉट प्लेस (CP)',
    old_delhi: 'पुरानी दिल्ली · चाँदनी चौक',
    lutyens: 'इंडिया गेट · लुटियंस',
    gurgaon: 'गुड़गाँव · साइबरहब (HR-26)',
    noida: 'नोएडा सेक्टर 18 (UP-16)',
    ghaziabad: 'गाज़ियाबाद (UP-14)',
    faridabad: 'फ़रीदाबाद · बड़खल (HR-51)',
  },
  missionTitles: {
    1: 'हौज़ खास में एंट्री',
    2: 'चा अर पार्सल की डिलीवरी',
    3: 'M-ब्लॉक ते सिटीवॉक मॉल',
    4: 'प्रेस एन्क्लेव तेज़ रेस',
    5: 'क़ुतुब रोड धमाका रेस',
    6: 'पुलिस ते बच के निकल',
    7: 'चाँदनी चौक बदमाशी',
    8: 'NH-48 सिस्टम कॉन्वॉय',
    9: 'NCR का डॉन फिनाले',
  },
  objectiveLabels: {
    m1_cafe: 'सोशल रूफ़टॉप कैफ़े गली में जा',
    m1_fort: 'हौज़ खास किले के गेट पे जा',
    m1_lake: 'झील (लेक) के किनारे घूम के आ',
    m2_pickup: 'कुंज़म चा कैफ़े ते पार्सल ठा ले',
    m2_deliver: 'GK M-ब्लॉक मार्केट में पार्सल दे के आ',
    m3_pickup: 'GK बड़ी कोठी गली ते VIP ने बैठा ले',
    m3_drop: 'साकेत सिटीवॉक मॉल गेट पे छोड़ के आ',
    m4_mid: 'श्री अरबिंदो चौक पार कर फटाफट',
    m4_finish: 'टाइम मुकण ते पहले वसंत स्क्वायर पहुंच',
    m5_cp1: 'चेकपॉइंट 1: नेल्सन मंडेला मोड़',
    m5_cp2: 'चेकपॉइंट 2: क़ुतुब मीनार सड़क',
    m5_cp3: 'चेकपॉइंट 3: महरौली-गुड़गाँव रोड',
    m5_cp4: 'आखिरी लाइन: साकेत साउथ रोड',
    m6_decoy: 'आउटर रिंग नाका तोड़ के निकल जा',
    m6_safe: 'महरौली पुराने अड्डे (सेफहाउस) पहुंच',
    m7_indiagate: 'इंडिया गेट के साम्हणे ते निकल',
    m7_cp: 'CP सर्कल ते यार ने बैठा ले',
    m7_chandni: 'जामा मस्जिद अर लाल किला पहुंच',
    m8_cyber: 'गुड़गाँव साइबरहब काफिला (HR-26)',
    m8_faridabad: 'फ़रीदाबाद बड़खल टोल पार कर',
    m8_noida: 'नोएडा सेक्टर 18 पहुंच (UP-16)',
    m9_gzb: 'गाज़ियाबाद चौक पे टशन दिखा (UP-14)',
    m9_home: 'पुलिस ने भगा के अपणी हवेली पहुंच',
  },
};

export const UI_STRINGS: Record<GameLanguage, UiStrings> = {
  en: EN,
  hi: HI,
  hr: HR,
};

export const LANGUAGE_OPTIONS: Array<{ id: GameLanguage; label: string }> = [
  { id: 'hr', label: 'हरियाणवी' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'en', label: 'English' },
];
