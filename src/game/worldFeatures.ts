export type InteractiveSpotKind =
  | 'hookah'
  | 'food'
  | 'india_gate'
  | 'rail_museum'
  | 'lotus_temple'
  | 'akshardham'
  | 'qutub_minar'
  | 'red_fort'
  | 'airport'
  | 'daangar'
  | 'petrol';

export interface InteractiveSpot {
  id: string;
  kind: InteractiveSpotKind;
  nameEn: string;
  nameHi: string;
  nameHr: string;
  x: number;
  z: number;
  radius: number;
  cost?: number;
  reward?: number;
  healthRestore?: number;
  staminaRestore?: number;
  clearWanted?: boolean;
  toastEn: string;
  toastHi: string;
  toastHr: string;
}

export interface FlyoverDef {
  id: string;
  label: string;
  axis: 'x' | 'z';
  centerX: number;
  centerZ: number;
  deckLength: number; // flat elevated span
  rampLength: number; // smooth slope on each end
  width: number;
  height: number;
}

export interface GantrySignDef {
  id: string;
  x: number;
  z: number;
  rotationY: number;
  width: number;
  titleHi: string;
  titleEn: string;
  subText: string;
}

export interface OuterKhetDef {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  crop: 'sarson' | 'wheat' | 'corn';
}

// Yamuna River runs north-south between Delhi and Noida/Ghaziabad
export const YAMUNA_RIVER = {
  centerX: 392,
  width: 58,
  minZ: -740,
  maxZ: 740,
};

export const INTERACTIVE_SPOTS: InteractiveSpot[] = [
  // --- HOOKAH (हुक्का) BAITHAKS ---
  {
    id: 'hookah_haweli',
    kind: 'hookah',
    nameEn: 'Choudhary Hookah Baithak',
    nameHi: 'चौधरी हुक्का बैठक',
    nameHr: 'ताऊ का देसी हुक्का',
    x: -101.4,
    z: 76.0,
    radius: 4.5,
    healthRestore: 100,
    staminaRestore: 100,
    toastEn: 'Fresh Hookah pull! Stress gone, Health & Stamina 100%!',
    toastHi: 'वाह! देसी हुक्के का दम लग गया, पूरी ताक़त वापस!',
    toastHr: 'वाअह भाई! हुक्के का ज़बरदस्त दम लाग गया, जोश 100%!',
  },
  {
    id: 'hookah_old_delhi',
    kind: 'hookah',
    nameEn: 'Chandni Chowk Shahi Hookah',
    nameHi: 'चाँदनी चौक शाही हुक्का',
    nameHr: 'पुरानी दिल्ली हुक्का अड्डा',
    x: 162,
    z: -572,
    radius: 5.5,
    cost: 40,
    healthRestore: 100,
    staminaRestore: 100,
    toastEn: 'Shahi Mint Hookah at Chandni Chowk! Refreshed!',
    toastHi: 'चाँदनी चौक का शाही हुक्का पी लिया, मज़ा आ गया!',
    toastHr: 'मौज कर दी भाई, मिंट हुक्का पी के ताज़गी आ गई!',
  },
  {
    id: 'hookah_hkv',
    kind: 'hookah',
    nameEn: 'Hauz Khas Lounge Hookah',
    nameHi: 'हौज़ ख़ास लाउंज हुक्का',
    nameHr: 'हौज़ ख़ास हुक्का लाउंज',
    x: 12,
    z: -24,
    radius: 5.5,
    cost: 120,
    healthRestore: 100,
    staminaRestore: 100,
    toastEn: 'Hauz Khas rooftop vibe & fresh hookah! Energy maxed!',
    toastHi: 'हौज़ ख़ास रूफ़टॉप हुक्का! पूरी एनर्जी फुल!',
    toastHr: 'अरे वाह! हौज़ ख़ास में हुक्के का जलवा, फुल जोश!',
  },

  // --- STREET FOOD STALLS (खाना-पीना) ---
  {
    id: 'food_paranthe',
    kind: 'food',
    nameEn: 'Paranthe Wali Gali',
    nameHi: 'पराँठे वाली गली',
    nameHr: 'देशी घी के पराँठे',
    x: 148,
    z: -571,
    radius: 6.0,
    cost: 60,
    healthRestore: 100,
    staminaRestore: 100,
    toastEn: 'Crispy Desi Ghee Aloo-Paneer Parantha & Lassi! (+HP)',
    toastHi: 'देसी घी के करारे पराँठे और मलाई लस्सी खा ली!',
    toastHr: 'देसी घी के पराँठे खा लिए, पूरा पेट भर गया!',
  },
  {
    id: 'food_cp_bhature',
    kind: 'food',
    nameEn: 'CP Chole Bhature',
    nameHi: 'CP छोले भटूरे',
    nameHr: 'कनॉट प्लेस छोले भटूरे',
    x: -54,
    z: -488,
    radius: 6.5,
    cost: 80,
    healthRestore: 100,
    staminaRestore: 100,
    toastEn: 'Hot CP Chole Bhature & pickle! Full power!',
    toastHi: 'गरमा-गरम छोले भटूरे और अचार खा लिया!',
    toastHr: 'कमाल के छोले भटूरे थे भाई, ताक़त फुल हो गई!',
  },
  {
    id: 'food_gk_chai',
    kind: 'food',
    nameEn: 'GK M-Block Kulhad Chai',
    nameHi: 'GK कुल्हड़ चाय व समोसा',
    nameHr: 'GK की कड़क चाय',
    x: 228,
    z: -130,
    radius: 6.0,
    cost: 40,
    healthRestore: 60,
    staminaRestore: 100,
    toastEn: 'Kadak Kulhad Chai & crisp Samosa at GK M-Block!',
    toastHi: 'GK M-ब्लॉक की कड़क कुल्हड़ चाय और समोसा!',
    toastHr: 'अदरक वाली कड़क चाय पी के दिमाग़ खुल गया!',
  },
  {
    id: 'food_saket_jalebi',
    kind: 'food',
    nameEn: 'Saket Rabri Jalebi',
    nameHi: 'साकेत रबड़ी जलेबी',
    nameHr: 'साकेत गरम जलेबी',
    x: 188,
    z: 170,
    radius: 6.0,
    cost: 70,
    healthRestore: 80,
    staminaRestore: 100,
    toastEn: 'Sweet Kesariya Rabri Jalebi in Saket!',
    toastHi: 'साकेत की मीठी केसरिया रबड़ी जलेबी!',
    toastHr: 'रबड़ी जलेबी खा के स्वाद आ गया भाई!',
  },
  {
    id: 'food_ggn_lassi',
    kind: 'food',
    nameEn: 'CyberHub Highway Lassi',
    nameHi: 'साइबरहब मलाई लस्सी',
    nameHr: 'HR-26 मलाई लस्सी',
    x: -508,
    z: 208,
    radius: 6.5,
    cost: 60,
    healthRestore: 80,
    staminaRestore: 100,
    toastEn: 'Chilled malai lassi in Gurugram CyberHub!',
    toastHi: 'गुरुग्राम साइबरहब की ठंडी मलाई लस्सी!',
    toastHr: 'हरियाणवी मलाई लस्सी पी ली, गर्मी ग़ायब!',
  },
  {
    id: 'food_noida_rolls',
    kind: 'food',
    nameEn: 'Noida Sec-18 Kathi Rolls',
    nameHi: 'नोएडा Sec-18 काठी रोल',
    nameHr: 'नोएडा काठी रोल',
    x: 508,
    z: -128,
    radius: 6.5,
    cost: 90,
    healthRestore: 100,
    staminaRestore: 100,
    toastEn: 'Spicy Sector-18 Paneer Tikka Roll! Yum!',
    toastHi: 'नोएडा सेक्टर 18 का चटपटा काठी रोल खा लिया!',
    toastHr: 'ज़बरदस्त काठी रोल था भाई, ताक़त आ गई!',
  },
  {
    id: 'food_gzb_dhaba',
    kind: 'food',
    nameEn: 'NH-9 Highway Dhaba',
    nameHi: 'NH-9 हाईवे ढाबा',
    nameHr: 'गाज़ियाबाद दाल मखनी ढाबा',
    x: 492,
    z: -488,
    radius: 7.0,
    cost: 100,
    healthRestore: 100,
    staminaRestore: 100,
    toastEn: 'Dal Makhani, Butter Naan & Masala Chaas at NH-9 Dhaba!',
    toastHi: 'NH-9 ढाबे की दाल मखनी और बटर नान!',
    toastHr: 'ढाबे का असली देसी खाना खा लिया भाई!',
  },

  // --- ICONIC DELHI NCR LANDMARKS ---
  {
    id: 'lm_india_gate',
    kind: 'india_gate',
    nameEn: 'India Gate · Amar Jawan Jyoti',
    nameHi: 'इंडिया गेट · अमर जवान ज्योति',
    nameHr: 'इंडिया गेट सलामी',
    x: 0,
    z: -378,
    radius: 16,
    reward: 500,
    clearWanted: true,
    healthRestore: 100,
    staminaRestore: 100,
    toastEn: 'Jai Hind! Salute at India Gate. Wanted cleared +₹500 honor!',
    toastHi: 'जय हिन्द! इंडिया गेट पर सलामी दी। +₹500 सम्मान बोनस!',
    toastHr: 'जय हिन्द! इंडिया गेट पै सलामी दी, सारा केस ख़त्म +₹500!',
  },
  {
    id: 'lm_rail_museum',
    kind: 'rail_museum',
    nameEn: 'National Rail Museum (Fairy Queen)',
    nameHi: 'राष्ट्रीय रेल संग्रहालय (फ़ेयरी क्वीन)',
    nameHr: 'रेल म्यूज़ियम छुक-छुक इंजन',
    x: -178,
    z: -245,
    radius: 15,
    reward: 350,
    toastEn: 'CHOO-CHOO! Fairy Queen steam whistle blown! Built in 1855! (+₹350)',
    toastHi: 'छुक-छुक! 1855 की फ़ेयरी क्वीन भाप इंजन की सीटी बजाई! (+₹350)',
    toastHr: 'छुक-छुक! पुराने रेल इंजन की सीटी बजा दी भाई! (+₹350)',
  },
  {
    id: 'lm_lotus_temple',
    kind: 'lotus_temple',
    nameEn: 'Lotus Temple',
    nameHi: 'लोटस टेंपल (कमल मंदिर)',
    nameHr: 'लोटस टेंपल',
    x: 318,
    z: 210,
    radius: 16,
    healthRestore: 100,
    staminaRestore: 100,
    clearWanted: true,
    toastEn: 'Peaceful silence inside Lotus Temple. Mind calm, HP 100%!',
    toastHi: 'लोटस टेंपल में असीम शांति मिली। सेहत 100%!',
    toastHr: 'लोटस टेंपल में सुकून मिल गया भाई, पूरा आराम!',
  },
  {
    id: 'lm_akshardham',
    kind: 'akshardham',
    nameEn: 'Akshardham Temple',
    nameHi: 'स्वामीनारायण अक्षरधाम',
    nameHr: 'अक्षरधाम मंदिर',
    x: 458,
    z: -255,
    radius: 18,
    reward: 400,
    healthRestore: 100,
    staminaRestore: 100,
    toastEn: 'Akshardham Aarti blessing! +₹400 Prasad & full energy!',
    toastHi: 'अक्षरधाम आरती का आशीर्वाद मिला! +₹400 प्रसाद!',
    toastHr: 'अक्षरधाम के दर्शन हो गए भाई, जय स्वामीनारायण! +₹400',
  },
  {
    id: 'lm_qutub',
    kind: 'qutub_minar',
    nameEn: 'Qutub Minar Heritage Point',
    nameHi: 'क़ुतुब मीनार दर्शन',
    nameHr: 'क़ुतुब मीनार',
    x: -228,
    z: 196,
    radius: 14,
    reward: 300,
    toastEn: 'Qutub Minar tower viewed! 72.5m tall UNESCO site (+₹300)!',
    toastHi: 'क़ुतुब मीनार देखा! 72.5 मीटर ऊँची ऐतिहासिक मीनार (+₹300)!',
    toastHr: 'क़ुतुब मीनार देख लिया भाई, कमाल की जगह है! (+₹300)',
  },
  {
    id: 'lm_red_fort',
    kind: 'red_fort',
    nameEn: 'Red Fort (Lal Qila)',
    nameHi: 'लाल क़िला',
    nameHr: 'लाल क़िला तिरंगा सलामी',
    x: 315,
    z: -598,
    radius: 16,
    reward: 450,
    clearWanted: true,
    toastEn: 'Saluted the Tiranga at Red Fort! +₹450!',
    toastHi: 'लाल क़िले पर तिरंगे को सलाम किया! +₹450!',
    toastHr: 'लाल क़िले पै तिरंगे नै सलामी दी भाई! +₹450',
  },
  {
    id: 'lm_airport',
    kind: 'airport',
    nameEn: 'IGI Airport Terminal 3',
    nameHi: 'IGI एयरपोर्ट टर्मिनल 3',
    nameHr: 'दिल्ली एयरपोर्ट T3',
    x: -555,
    z: -245,
    radius: 18,
    reward: 500,
    toastEn: 'IGI Terminal 3 runway check! Jet departure spotted (+₹500)!',
    toastHi: 'IGI एयरपोर्ट T3 पर विमान उड़ान देखी (+₹500)!',
    toastHr: 'दिल्ली एयरपोर्ट T3 देख लिया, जहाज़ उड़ रहा सै! (+₹500)',
  },

  // --- DAANGAR (डांगर / COWS) ---
  {
    id: 'daangar_haweli',
    kind: 'daangar',
    nameEn: 'Haweli Desi Gai (Daangar)',
    nameHi: 'हवेली देसी गाय (डांगर)',
    nameHr: 'हवेली की देसी गऊ',
    x: -86,
    z: 89,
    radius: 5.5,
    reward: 250,
    staminaRestore: 100,
    toastEn: 'Fresh milk collected from Haweli cow! (+₹250 dairy income)',
    toastHi: 'ताज़ा देसी दूध निकाला! (+₹250 आमदनी)',
    toastHr: 'हवेली की गऊ का ताज़ा दूध काढ़ लिया! (+₹250)',
  },
  {
    id: 'daangar_hk',
    kind: 'daangar',
    nameEn: 'Hauz Khas Street Cow',
    nameHi: 'गऊ माता (हौज़ ख़ास)',
    nameHr: 'हौज़ ख़ास की गऊ',
    x: -7.4,
    z: 15.2,
    radius: 4.5,
    reward: 100,
    healthRestore: 50,
    toastEn: 'Fed fresh roti to cow! Blessing received (+₹100 karma)!',
    toastHi: 'गऊ माता को रोटी खिलाई, आशीर्वाद मिला! (+₹100)',
    toastHr: 'गऊ नै रोटी खवाई, पुण्य मिल गया भाई! (+₹100)',
  },
  {
    id: 'daangar_od',
    kind: 'daangar',
    nameEn: 'Chandni Chowk Cow',
    nameHi: 'गऊ माता (चाँदनी चौक)',
    nameHr: 'पुरानी दिल्ली की गऊ',
    x: 168,
    z: -571.5,
    radius: 4.8,
    reward: 100,
    healthRestore: 50,
    toastEn: 'Fed roti to Chandni Chowk cow! Happy moo! (+₹100)',
    toastHi: 'चाँदनी चौक में गाय को रोटी खिलाई! (+₹100)',
    toastHr: 'रोटी खवा के आशीर्वाद ले लिया भाई! (+₹100)',
  },
  {
    id: 'fuel_hkv',
    kind: 'petrol',
    nameEn: 'Bharat Fuel Petrol Station',
    nameHi: 'भारत फ़्यूल पेट्रोल पंप',
    nameHr: 'पेट्रोल पंप (सर्विस)',
    x: 25,
    z: 38.5,
    radius: 9.5,
    cost: 100,
    healthRestore: 40,
    staminaRestore: 100,
    toastEn: 'Tank topped up & vehicle repaired! (-₹100)',
    toastHi: 'पेट्रोल टंकी फुल और गाड़ी की सर्विस हो गई! (-₹100)',
    toastHr: 'टंकी फुल अर गाड़ी चकाचक कर दी भाई! (-₹100)',
  },
  {
    id: 'paan_hkv',
    kind: 'food',
    nameEn: 'Gupta Paan & Chai Kiosk',
    nameHi: 'गुप्ता पान व चाय की दुकान',
    nameHr: 'गुप्ता पान अर कड़क चा',
    x: 11.2,
    z: 38.8,
    radius: 4.8,
    cost: 35,
    healthRestore: 65,
    staminaRestore: 100,
    toastEn: 'Fresh Meetha Paan & Cutting Chai! (-₹35) Refreshed!',
    toastHi: 'बनारसी मीठा पान और कटिंग चाय! (-₹35) ताज़गी आ गई!',
    toastHr: 'मीठा पान अर कड़क चा पी ली भाई! (-₹35)',
  },
];

// Rideable Ghodi (Horse) initial spawn inside Choudhary Jat Ki Haweli
export const HAWELI_HORSE_SPAWN = {
  x: -102.5,
  z: 89,
  heading: Math.PI * 0.58,
};

// Elevated Driveable Flyovers & Yamuna Bridges
export const FLYOVERS: FlyoverDef[] = [
  {
    id: 'flyover_dnd',
    label: 'DND Yamuna Flyway',
    axis: 'x',
    centerX: 392,
    centerZ: 20,
    deckLength: 92,
    rampLength: 42,
    width: 24,
    height: 5.4,
  },
  {
    id: 'flyover_signature',
    label: 'Signature Bridge (Yamuna North)',
    axis: 'x',
    centerX: 392,
    centerZ: -500,
    deckLength: 88,
    rampLength: 40,
    width: 22,
    height: 5.8,
  },
  {
    id: 'flyover_rajpath_yamuna',
    label: 'Akshardham Yamuna Bridge',
    axis: 'x',
    centerX: 392,
    centerZ: -340,
    deckLength: 86,
    rampLength: 38,
    width: 22,
    height: 4.8,
  },
];

// Authentic green Indian highway overhead gantries (bilingual Hindi + English)
export const HIGHWAY_GANTRIES: GantrySignDef[] = [
  {
    id: 'gantry_nh48',
    x: -360,
    z: 20,
    rotationY: Math.PI / 2,
    width: 24,
    titleHi: 'NH-48 गुड़गाँव · साइबरहब',
    titleEn: 'GURUGRAM · CYBERHUB  8 KM',
    subText: '← IGI AIRPORT T3   |   SOHNA RD →',
  },
  {
    id: 'gantry_dnd',
    x: 318,
    z: 20,
    rotationY: Math.PI / 2,
    width: 24,
    titleHi: 'डीएनडी फ़्लाईओवर · नोएडा',
    titleEn: 'DND FLYWAY · NOIDA SEC-18',
    subText: '← AKSHARDHAM   |   YAMUNA EXPRESSWAY →',
  },
  {
    id: 'gantry_nh9',
    x: 316,
    z: -500,
    rotationY: Math.PI / 2,
    width: 22,
    titleHi: 'NH-9 ग़ाज़ियाबाद · इंदिरापुरम',
    titleEn: 'GHAZIABAD · INDIRAPURAM',
    subText: '← RED FORT / CHANDNI CHOWK',
  },
  {
    id: 'gantry_india_gate',
    x: 90,
    z: -245,
    rotationY: 0,
    width: 22,
    titleHi: 'इंडिया गेट · कनॉट प्लेस',
    titleEn: 'INDIA GATE · CP · RAIL MUSEUM',
    subText: '← RAIL MUSEUM 2 KM   |   OLD DELHI ↑',
  },
  {
    id: 'gantry_mathura',
    x: 200,
    z: 405,
    rotationY: 0,
    width: 22,
    titleHi: 'मथुरा रोड NH-19 · फ़रीदाबाद',
    titleEn: 'FARIDABAD · BADKHAL (HR-51)',
    subText: '← SURAJKUND   |   NOIDA EXPY →',
  },
  {
    id: 'gantry_rail_museum',
    x: -140,
    z: -200,
    rotationY: 0,
    width: 16,
    titleHi: 'राष्ट्रीय रेल संग्रहालय',
    titleEn: 'NATIONAL RAIL MUSEUM  200m ←',
    subText: 'CHANAKYAPURI · FAIRY QUEEN 1855',
  },
];

// Outer NCR Khets (mustard/sarson, wheat & corn belt so there is zero empty wasteland!)
export const OUTER_KHETS: OuterKhetDef[] = [
  { id: 'khet_najafgarh_1', x: -580, z: 430, w: 120, d: 95, crop: 'sarson' },
  { id: 'khet_najafgarh_2', x: -430, z: 430, w: 110, d: 90, crop: 'wheat' },
  { id: 'khet_chattarpur_1', x: -340, z: 420, w: 100, d: 110, crop: 'sarson' },
  { id: 'khet_chattarpur_2', x: -340, z: 620, w: 120, d: 85, crop: 'corn' },
  { id: 'khet_fbd_1', x: 50, z: 635, w: 130, d: 75, crop: 'wheat' },
  { id: 'khet_fbd_2', x: 380, z: 635, w: 140, d: 75, crop: 'sarson' },
  { id: 'khet_noida_south', x: 645, z: 320, w: 90, d: 140, crop: 'sarson' },
  { id: 'khet_noida_east', x: 645, z: 140, w: 90, d: 110, crop: 'wheat' },
  { id: 'khet_gzb_north', x: 645, z: -290, w: 90, d: 125, crop: 'corn' },
  { id: 'khet_west_airport', x: -640, z: -430, w: 105, d: 125, crop: 'sarson' },
  { id: 'khet_north_burari', x: -30, z: -660, w: 145, d: 65, crop: 'wheat' },
  { id: 'khet_north_east', x: 460, z: -655, w: 135, d: 65, crop: 'sarson' },
];

/**
 * Returns the smooth drivable road/flyover elevation at world (x, z).
 * Ensures cars, bikes, horses, and the player smoothly climb flyover ramps.
 */
export function getGroundHeightAt(x: number, z: number): number {
  let maxY = 0;
  for (const f of FLYOVERS) {
    const along = f.axis === 'x' ? Math.abs(x - f.centerX) : Math.abs(z - f.centerZ);
    const across = f.axis === 'x' ? Math.abs(z - f.centerZ) : Math.abs(x - f.centerX);
    if (across > f.width * 0.56) continue;
    const halfDeck = f.deckLength * 0.5;
    if (along <= halfDeck) {
      if (f.height > maxY) maxY = f.height;
    } else if (along <= halfDeck + f.rampLength) {
      const t = 1 - (along - halfDeck) / f.rampLength;
      // Smooth cosine ease for buttery vehicle suspension transitions
      const smooth = 0.5 - 0.5 * Math.cos(t * Math.PI);
      const y = smooth * f.height;
      if (y > maxY) maxY = y;
    }
  }
  return maxY;
}

export function isPointInYamuna(x: number, z: number): boolean {
  return (
    Math.abs(x - YAMUNA_RIVER.centerX) < YAMUNA_RIVER.width * 0.5 &&
    z >= YAMUNA_RIVER.minZ &&
    z <= YAMUNA_RIVER.maxZ
  );
}

export function findNearestInteractiveSpot(
  x: number,
  z: number,
  overrideRadius?: number,
): InteractiveSpot | null {
  let best: InteractiveSpot | null = null;
  let bestDist = Infinity;
  for (const spot of INTERACTIVE_SPOTS) {
    const r = overrideRadius ?? spot.radius;
    const d = Math.hypot(spot.x - x, spot.z - z);
    if (d < r && d < bestDist) {
      bestDist = d;
      best = spot;
    }
  }
  return best;
}
