import { useState, useRef, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import Papa from 'papaparse';
import {
  Minus,
  Plus,
  ShoppingBag,
  Mic,
  MicOff,
  Upload,
  FileSpreadsheet,
  X,
  Download,
  CheckCircle2,
  AlertTriangle,
  Search,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Star,
} from 'lucide-react';
import apiClient from '../api/client';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition as CapSpeechPlugin } from '@capacitor-community/speech-recognition';

/* ── Capacitor detection helper ───────────────────────────────────────────── */
const isNativeAndroid = () => {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
};

/* ── Number word dictionary (English + Hinglish + Hindi Devanagari + Phonetic) ── */
const NUMBER_WORDS = {
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  twentyfive: 25, thirty: 30, forty: 40, fifty: 50, sixty: 60, hundred: 100,

  // Hindi / Hinglish phonetics
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5,
  chhe: 6, che: 6, saat: 7, aath: 8, ath: 8, nau: 9,
  das: 10, dass: 10, gyarah: 11, barah: 12, terah: 13, chaudah: 14,
  pandrah: 15, pandra: 15, solah: 16, satrah: 17, atharah: 18,
  unnees: 19, bees: 20, bis: 20, pachis: 25, pacchees: 25,
  tees: 30, chalis: 40, pachaas: 50, pachas: 50, sau: 100,

  // Hindi Devanagari words
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पांच': 5,
  'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10,
  'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15,
  'सोलह': 16, 'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20,
  'पच्चीस': 25, 'तीस': 30, 'चालीस': 40, 'पचास': 50, 'सौ': 100,

  // English acoustic approximations when user speaks Hindi in English mode
  'thats': 10, "that's": 10, 'does': 10,
};

const DEVANAGARI_DIGITS = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

/* ── English Devanagari to English Display Dictionary ─────────────────────── */
const ENGLISH_DEVANAGARI_DICT = {
  // Common Kirana Brands & Products
  'कोलगेट': 'Colgate',
  'पेस्ट': 'Paste',
  'दंत': 'Dant',
  'मंजन': 'Manjan',
  'फ्रूटी': 'Frooti',
  'लाइफबॉय': 'Lifebuoy',
  'सोप': 'Soap',
  'साबुन': 'Soap',
  'ऑयल': 'Oil',
  'तेल': 'Oil',
  'मीठा तेल': 'Oil',
  'बटर': 'Butter',
  'मक्खन': 'Butter',
  'मिल्क': 'Milk',
  'दूध': 'Milk',
  'फुल क्रीम': 'Full Cream',
  'दही': 'Curd',
  'कर्ड': 'Curd',
  'बिस्कुट': 'Biscuit',
  'मैगी': 'Maggi',
  'नूडल्स': 'Noodles',
  'नूडल': 'Noodles',
  'सर्फ': 'Surf',
  'एक्सेल': 'Excel',
  'विम': 'Vim',
  'बार': 'Bar',
  'जेल': 'Gel',
  'बर्तन': 'Dishwash',
  'डेटॉल': 'Dettol',
  'हैंडवॉश': 'Handwash',
  'बिसलेरी': 'Bisleri',
  'पानी': 'Water',
  'वाटर': 'Water',
  'फॉर्च्यून': 'Fortune',
  'फॉर्चून': 'Fortune',
  'सनफ्लावर': 'Sunflower',
  'सफोला': 'Saffola',
  'गोल्ड': 'Gold',
  'पारले': 'Parle',
  'पारले जी': 'Parle-G',
  'पारले-जी': 'Parle-G',
  'गुड': 'Good',
  'डे': 'Day',
  'गुड डे': 'Good Day',
  'बर्बन': 'Bourbon',
  'लेस': 'Lays',
  'चिप्स': 'Chips',
  'कुरकुरे': 'Kurkure',
  'कोक': 'Coke',
  'कोका': 'Coca',
  'कोला': 'Cola',
  'टाटा': 'Tata',
  'नमक': 'Salt',
  'सॉल्ट': 'Salt',
  'चीनी': 'Sugar',
  'शक्कर': 'Sugar',
  'शुगर': 'Sugar',
  'आटा': 'Atta',
  'आशीर्वाद': 'Aashirvaad',
  'दाल': 'Dal',
  'तूर': 'Toor Dal',
  'अरहर': 'Toor Dal',
  'चना': 'Chana Dal',
  'हारपिक': 'Harpic',
  'शैम्पू': 'Shampoo',
  'रेड': 'Red',
  'लेबल': 'Label',
  'रेड लेबल': 'Red Label',
  'टी': 'Tea',
  'चाय': 'Tea',
  'पत्ती': 'Tea',
  'कॉफी': 'Coffee',
  'नेस्कैफे': 'Nescafe',
  'गेंदा': 'Genda',
  'फूल': 'Phool',
  'अमूल': 'Amul',
  'शरबत': 'Sharbat',
  'रूह अफज़ा': 'Rooh Afza',
  'रूहअफजा': 'Rooh Afza',
  'कॉर्न': 'Corn',
  'फ्लेक्स': 'Flakes',

  // Units & Quantities
  'पैकेट': 'pack',
  'पैक': 'pack',
  'पैक्स': 'packs',
  'बोतल': 'bottle',
  'बॉटल': 'bottle',
  'पीस': 'pcs',
  'कप': 'cup',
  'बोरी': 'bag',
  'बैग': 'bag',
  'किलो': 'kg',
  'लीटर': 'L',
  'ग्राम': 'g',
  'डब्बा': 'box',
  'पेटी': 'carton',

  // Conjunctions & Verbs
  'और': 'and',
  'तथा': 'and',
  'व': 'and',
  'या': 'or',
  'एंड': 'and',
  'सोल्ड': 'sold',
  'टुडे': 'today',
  'आज': 'today',
  'बिका': 'sold',
  'बिकी': 'sold',
  'बिके': 'sold',
  'बेचा': 'sold',
  'दिए': 'given',
  'दिया': 'given',
  'का': 'of',
  'की': 'of',
  'के': 'of',
  'वाले': '',
  'वाली': '',
  'वाला': '',
  'है': '',
  'हैं': '',
  'था': '',
  'थी': '',
  'थे': ''
};

/* ── Transliterate any remaining Devanagari to clean Latin characters ─────── */
function transliterateDevanagariToLatin(str) {
  if (!str) return '';
  const devMap = {
    'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri',
    'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o', 'ऍ': 'e',
    'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
    'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
    'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
    'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
    'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'bh', 'म': 'm',
    'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v',
    'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
    'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u',
    'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
    '्': '', 'ं': 'n', 'ँ': 'n', 'ः': 'h', '़': '',
    'फ़': 'f', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh'
  };
  const consonants = 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहफ़ज़ड़ढ़';
  const matras = 'ािीुूेैोौॉॅ्';

  let out = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const next = str[i + 1];
    if (devMap[ch] !== undefined) {
      out += devMap[ch];
      if (consonants.includes(ch) && next && !matras.includes(next) && next !== ' ') {
        out += 'a';
      }
    } else {
      out += ch;
    }
  }
  return out;
}

/* ── Uniform English Confirmation Formatter ──────────────────────────────── */
function formatDisplayTranscript(rawText, matchedResults = []) {
  if (!rawText) return '';

  // 1. If products were recognized, format them as a 100% uniform English sentence
  if (matchedResults && matchedResults.length > 0) {
    return matchedResults.map((m) => `${m.qty} × ${m.name}`).join(', ');
  }

  // 2. Otherwise convert raw speech into 100% clean Latin / English script
  let text = rawText.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] || d);

  // Replace recognized Devanagari words from the dictionary
  for (const [hi, en] of Object.entries(ENGLISH_DEVANAGARI_DICT)) {
    if (en) {
      const rx = new RegExp(hi, 'g');
      text = text.replace(rx, en);
    }
  }

  // Transliterate any remaining Devanagari characters so there is ZERO mixed script
  text = transliterateDevanagariToLatin(text);

  return text
    .replace(/[।]/g, '.')
    .replace(/[^a-zA-Z0-9\s.,\-+×]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ── Universal Devanagari to Latin Transliteration ────────────────────────── */
function universalPhonetic(str) {
  if (!str) return '';
  let s = str.toLowerCase();

  const devMap = {
    'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri',
    'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o', 'ऍ': 'e',
    'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
    'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
    'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
    'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
    'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'bh', 'म': 'm',
    'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v',
    'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
    'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u',
    'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
    '्': '', 'ं': 'n', 'ँ': 'n', 'ः': 'h', '़': '',
    'फ़': 'f', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh'
  };

  const consonants = 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहफ़ज़ड़ढ़';
  const matras = 'ािीुूेैोौॉॅ्';

  let devOut = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const next = s[i + 1];
    if (devMap[ch] !== undefined) {
      devOut += devMap[ch];
      if (consonants.includes(ch) && next && !matras.includes(next) && next !== ' ') {
        devOut += 'a';
      }
    } else {
      devOut += ch;
    }
  }

  // Common Hindi noun translations to English Kirana equivalents
  devOut = devOut
    .replace(/\b(sabun|saboon|saabun)\b/g, 'soap')
    .replace(/\b(tel|tail|tael)\b/g, 'oil')
    .replace(/\b(doodh|dudh|dud)\b/g, 'milk')
    .replace(/\b(makhan|makkhan)\b/g, 'butter')
    .replace(/\b(namak|nimak)\b/g, 'salt')
    .replace(/\b(chini|cheeni|shakkar)\b/g, 'sugar')
    .replace(/\b(pani|paani)\b/g, 'water')
    .replace(/\b(chai|chay|patti)\b/g, 'tea')
    .replace(/\b(biscuit|biscut|biskut)\b/g, 'biscuit')
    .replace(/\b(aata|atta|gehu)\b/g, 'atta');

  // Phonetic reductions & acoustic normalization
  return devOut
    .replace(/ph/g, 'f')
    .replace(/life/g, 'laif')
    .replace(/buoy/g, 'boi')
    .replace(/boy/g, 'boi')
    .replace(/soap/g, 'sop')
    .replace(/oo/g, 'u')
    .replace(/ee/g, 'i')
    .replace(/ea/g, 'e')
    .replace(/oa/g, 'o')
    .replace(/ou/g, 'u')
    .replace(/ck/g, 'k')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/w/g, 'v')
    .replace(/aa/g, 'a')
    .replace(/(.)\1+/g, '$1') // collapse repeated characters
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

/* ── Levenshtein Distance Similarity (0.0 to 1.0) ─────────────────────────── */
function similarity(s1, s2) {
  if (s1 === s2) return 1.0;
  if (!s1 || !s2) return 0.0;
  const l1 = s1.length;
  const l2 = s2.length;
  const d = [];
  for (let i = 0; i <= l1; i++) d[i] = [i];
  for (let j = 0; j <= l2; j++) d[0][j] = j;
  for (let i = 1; i <= l1; i++) {
    for (let j = 1; j <= l2; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
    }
  }
  const maxLen = Math.max(l1, l2);
  return (maxLen - d[l1][l2]) / maxLen;
}

// Aliases for common kirana products (English, Hinglish & Devanagari)
const PRODUCT_ALIASES = [
  // User custom items & Marigold
  { keywords: ['genda phool', 'genda fool', 'ginda fool', 'genda', 'ginda', 'phool', 'गेंदा फूल', 'गेंदा', 'फूल', 'marigold', 'marie gold'], match: 'genda phool' },

  // Butter & Dairy
  { keywords: ['amul butter', 'butter', 'makhan', 'makkhan', 'मक्खन', 'बटर', 'अमूल बटर', 'अमुल बटर'], match: 'amul butter' },
  { keywords: ['amul milk', 'amul doodh', 'milk', 'doodh', 'full cream', 'दूध', 'अमूल दूध', 'अमुल दूध', 'अमूल मिल्क'], match: 'amul full cream' },
  { keywords: ['curd', 'dahi', 'दही', 'mother dairy curd'], match: 'curd' },

  // Biscuits & Snacks
  { keywords: ['parle', 'parle-g', 'parleg', 'biscuit', 'biscut', 'पारले', 'पारले जी', 'बिस्कुट'], match: 'parle-g' },
  { keywords: ['good day', 'goodday', 'गुड डे'], match: 'good day' },
  { keywords: ['bourbon', 'बर्बन'], match: 'bourbon' },
  { keywords: ['maggi', 'maggie', 'noodles', 'noodle', 'मैगी', 'नूडल्स'], match: 'maggi' },
  { keywords: ['lays', 'lay', 'chips', 'classic', 'चिप्स', 'लेस'], match: 'lays' },
  { keywords: ['kurkure', 'tedhe medhe', 'कुरकुरे'], match: 'kurkure' },

  // Oils & Staples
  { keywords: ['fortune', 'sunflower', 'oil', 'tel', 'meetha tel', 'तेल', 'फॉर्च्यून', 'फॉर्चून'], match: 'fortune' },
  { keywords: ['saffola', 'gold oil', 'सफोला'], match: 'saffola' },
  { keywords: ['atta', 'aata', 'aashirvaad', 'ashirwad', 'gehu', 'आटा', 'आशीर्वाद'], match: 'aashirvaad' },
  { keywords: ['salt', 'namak', 'tata salt', 'नमक'], match: 'tata salt' },
  { keywords: ['sugar', 'cheeni', 'chini', 'shakkar', 'चीनी', 'शक्कर'], match: 'sugar' },
  { keywords: ['toor dal', 'tur dal', 'arhar', 'toor', 'तूर दाल', 'अरहर', 'दाल'], match: 'toor dal' },
  { keywords: ['chana dal', 'chana', 'चना दाल'], match: 'chana dal' },

  // Beverages
  { keywords: ['coca cola', 'coke', 'thums up', 'cold drink', 'कोक', 'कोका कोला'], match: 'coca-cola' },
  { keywords: ['frooti', 'mango', 'फ्रूटी'], match: 'frooti' },
  { keywords: ['bisleri', 'water', 'pani', 'paani', 'पानी', 'बिसलेरी'], match: 'bisleri' },
  { keywords: ['red label', 'chai', 'tea', 'patti', 'चाय', 'पत्ती'], match: 'red label' },
  { keywords: ['tata tea', 'tea gold', 'टाटा टी'], match: 'tata tea' },
  { keywords: ['nescafe', 'coffee', 'कॉफी'], match: 'nescafe' },
  { keywords: ['rooh afza', 'rose syrup', 'sharbat', 'शरबत'], match: 'rooh afza' },
  { keywords: ['corn flakes', 'kelloggs', 'कॉर्न फ्लेक्स'], match: 'corn flakes' },

  // Personal Care & Household
  { keywords: ['lifebuoy', 'soap', 'sabun', 'साबुन'], match: 'lifebuoy' },
  { keywords: ['colgate', 'toothpaste', 'paste', 'dant manjan', 'कोलगेट', 'पेस्ट'], match: 'colgate' },
  { keywords: ['head and shoulders', 'shampoo', 'head & shoulders', 'शैम्पू'], match: 'head & shoulders' },
  { keywords: ['dettol', 'handwash', 'डेटॉल'], match: 'dettol' },
  { keywords: ['vim', 'bartan', 'dishwash', 'विम'], match: 'vim' },
  { keywords: ['harpic', 'हारपिक'], match: 'harpic' },
  { keywords: ['surf', 'surf excel', 'detergent', 'powder', 'सर्फ'], match: 'surf excel' },
];

function todayLabel() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

export default function QuickTapPage() {
  const qc = useQueryClient();

  // Top workflow mode & active view filters
  const [pageMode, setPageMode] = useState('quicktap'); // 'quicktap' | 'closing' | 'csv'
  const [activeTab, setActiveTab] = useState('top'); // 'top' | 'all' | 'selected'
  const [searchQuery, setSearchQuery] = useState('');

  // Map of { productId → quantitySold }
  const [counts, setCounts] = useState({});
  // Map of { productId → remainingStockInputString } for End-of-Day Closing Count
  const [remainingCounts, setRemainingCounts] = useState({});

  // Voice recognition state (Automatic multilingual recognition)
  const [isListening, setIsListening] = useState(false);
  const [voiceBanner, setVoiceBanner] = useState(null); // { rawText, matches: [{ name, qty, unit }] }
  const recognitionRef = useRef(null);

  // CSV Import modal state
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [csvPreview, setCsvPreview] = useState([]);
  const [importingCsv, setImportingCsv] = useState(false);

  // CSV Import summary banner (post-import)
  const [lastImportSummary, setLastImportSummary] = useState(null);

  /* ── Fetch ALL user products (for comprehensive matching & catalog) ──────── */
  const { data: allProducts = [], isLoading: isLoadingAll } = useQuery({
    queryKey: ['products-all'],
    queryFn: async () => {
      const res = await apiClient.get('/products?limit=100');
      const payload = res.data?.data || res.data;
      return payload?.products || (Array.isArray(payload) ? payload : []);
    },
  });

  const safeAllProducts = Array.isArray(allProducts) ? allProducts : [];

  /* ── Top sellers list ────────────────────────────────────────────────────── */
  const topSellers = useMemo(() => {
    return safeAllProducts.filter((p) => p.isTopSeller);
  }, [safeAllProducts]);

  /* ── Filtered products to display on screen ──────────────────────────────── */
  const displayProducts = useMemo(() => {
    let list = [];
    if (activeTab === 'top') {
      list = topSellers.length > 0 ? topSellers : safeAllProducts;
    } else if (activeTab === 'selected') {
      list = safeAllProducts.filter((p) => (counts[p._id] ?? 0) > 0);
    } else {
      list = safeAllProducts;
    }

    if (!searchQuery.trim()) return list;

    const query = searchQuery.toLowerCase().trim();
    return list.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        (p.brand && p.brand.toLowerCase().includes(query)) ||
        (p.category && p.category.toLowerCase().includes(query))
    );
  }, [safeAllProducts, topSellers, activeTab, searchQuery, counts]);

  /* ── Save sales mutation ────────────────────────────────────────────────── */
  const saveSales = useMutation({
    mutationFn: (entries) => apiClient.post('/sales/batch', { entries }),
    onSuccess: () => {
      toast.success("Today's sales saved & stock levels updated!");
      setCounts({});
      setRemainingCounts({});
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['products-all'] });
      qc.invalidateQueries({ queryKey: ['top-sellers'] });
      qc.invalidateQueries({ queryKey: ['reorder-suggestions'] });
      qc.invalidateQueries({ queryKey: ['expiry-alerts'] });
      qc.invalidateQueries({ queryKey: ['dead-stock'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to save sales.');
    },
  });

  const increment = (id) =>
    setCounts((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));

  const decrement = (id) =>
    setCounts((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) - 1) }));

  const handleSave = () => {
    const entries = Object.entries(counts)
      .filter(([, qty]) => qty > 0)
      .map(([productId, quantitySold]) => ({
        productId,
        quantitySold,
        date: todayISO(),
        source: 'manual',
      }));

    if (entries.length === 0) {
      toast('No sales recorded yet — tap + on products or use Voice Note.', { icon: '🛒' });
      return;
    }
    saveSales.mutate(entries);
  };

  /* ── End-of-Day Closing Count computations ─────────────────────────────── */
  const closingEntries = useMemo(() => {
    const list = [];
    for (const p of safeAllProducts) {
      const raw = remainingCounts[p._id];
      if (raw === undefined || raw === '') continue;
      const remaining = Math.max(0, Number(raw));
      if (Number.isNaN(remaining)) continue;
      const sold = Math.max(0, (p.currentStock || 0) - remaining);
      if (sold > 0) {
        list.push({
          productId: p._id,
          name: p.name,
          unit: p.unit || 'units',
          sold,
          amount: sold * (p.sellingPrice || 0),
        });
      }
    }
    return list;
  }, [safeAllProducts, remainingCounts]);

  const closingTotalUnits = closingEntries.reduce((s, e) => s + e.sold, 0);
  const closingTotalAmount = closingEntries.reduce((s, e) => s + e.amount, 0);

  const closingProducts = useMemo(() => {
    const base = [...safeAllProducts].sort((a, b) => Number(Boolean(b.isTopSeller)) - Number(Boolean(a.isTopSeller)));
    if (!searchQuery.trim()) return base;
    const q = searchQuery.toLowerCase().trim();
    return base.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q))
    );
  }, [safeAllProducts, searchQuery]);

  const handleSaveClosingCount = () => {
    if (closingEntries.length === 0) {
      toast('Enter remaining shelf counts lower than current stock first.', { icon: '📋' });
      return;
    }
    saveSales.mutate(
      closingEntries.map((e) => ({
        productId: e.productId,
        quantitySold: e.sold,
        date: todayISO(),
        source: 'manual',
      }))
    );
  };

  /* ── Universal Multi-tiered Product Matcher (Voice & CSV) ─────────────── */
  const findProductMatch = (desc) => {
    if (!desc || !safeAllProducts.length) return null;
    const cleanDesc = desc.toLowerCase().trim();
    const normSpoken = universalPhonetic(cleanDesc);
    if (!normSpoken || normSpoken.length < 2) return null;

    // Tier 1: Score ALL matching Kirana aliases and pick the MOST SPECIFIC (longest) match
    // This prevents generic words like "dal", "oil", "tea", "biscuit" from overriding
    // specific products like "chana dal", "saffola oil", "tata tea", "good day biscuit".
    let bestAliasProduct = null;
    let bestAliasScore = 0;

    for (const alias of PRODUCT_ALIASES) {
      for (const kw of alias.keywords) {
        const kwLower = kw.toLowerCase();
        const kwNorm = universalPhonetic(kwLower);
        const exactWordMatch = new RegExp(`(^|\\s)${kwLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`).test(cleanDesc);
        const normWordMatch = kwNorm && new RegExp(`(^|\\s)${kwNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`).test(normSpoken);
        const substrMatch = cleanDesc.includes(kwLower) || (kwNorm && kwNorm.length >= 3 && normSpoken.includes(kwNorm));

        if (exactWordMatch || normWordMatch || substrMatch) {
          const found = safeAllProducts.find((p) => p.name.toLowerCase().includes(alias.match.toLowerCase()));
          if (found) {
            // Prefer multi-word and exact word matches over short single-word substring matches
            const score = (kwLower.length * 10) + (exactWordMatch || normWordMatch ? 50 : 0);
            if (score > bestAliasScore) {
              bestAliasScore = score;
              bestAliasProduct = found;
            }
          }
        }
      }
    }

    if (bestAliasProduct) return bestAliasProduct;

    // Tier 2: Direct phonetic substring matching across all catalog products (min 3 chars)
    if (normSpoken.length >= 3) {
      let bestSubProduct = null;
      let bestSubLen = 0;
      for (const p of safeAllProducts) {
        const normCatalog = universalPhonetic(p.name);
        if (normCatalog.length >= 3 && (normCatalog.includes(normSpoken) || normSpoken.includes(normCatalog))) {
          const matchLen = Math.min(normCatalog.length, normSpoken.length);
          if (matchLen > bestSubLen) {
            bestSubLen = matchLen;
            bestSubProduct = p;
          }
        }
      }
      if (bestSubProduct) return bestSubProduct;
    }

    // Tier 3: Universal fuzzy acoustic scoring (Levenshtein token distance)
    const spokenTokens = normSpoken.split(/\s+/).filter(Boolean);
    let bestProduct = null;
    let bestScore = 0;

    for (const p of safeAllProducts) {
      const normCatalog = universalPhonetic(`${p.name} ${p.brand || ''} ${p.category || ''}`);
      const catalogTokens = normCatalog.split(/\s+/).filter(
        (t) => isNaN(t) && t !== 'g' && t !== 'ml' && t !== 'l' && t !== 'kg'
      );

      let totalScore = 0;
      for (const st of spokenTokens) {
        let maxTokScore = 0;
        for (const ct of catalogTokens) {
          const sim = similarity(st, ct);
          if (sim > maxTokScore) maxTokScore = sim;
        }
        totalScore += maxTokScore;
      }
      const avgScore = spokenTokens.length ? totalScore / spokenTokens.length : 0;
      if (avgScore > bestScore) {
        bestScore = avgScore;
        bestProduct = p;
      }
    }

    return bestScore >= 0.60 ? bestProduct : null;
  };

  /* ── Extract 1 or more products from a single description span ──────────── */
  const extractProductsFromDesc = (desc) => {
    if (!desc) return [];
    const tokens = desc.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return [];

    // Try matching the full phrase first
    const fullMatch = findProductMatch(desc);
    if (!fullMatch) return [];

    // Check if there are extra tokens that belong to a DIFFERENT product
    // (e.g., user said "5 maggi chana dal" without "and" or a second number)
    if (tokens.length >= 2) {
      const matchedCatalogNorm = universalPhonetic(`${fullMatch.name} ${fullMatch.brand || ''}`);
      const remainingTokens = tokens.filter((tok) => {
        const tokNorm = universalPhonetic(tok);
        if (!tokNorm || tokNorm.length < 2) return false;
        // Keep token if it doesn't belong to the matched product or its aliases
        const inCatalog = matchedCatalogNorm.split(/\s+/).some((ct) => similarity(tokNorm, ct) >= 0.72);
        if (inCatalog) return false;

        // Also check if this token is part of the matched product's alias keywords
        const matchedAlias = PRODUCT_ALIASES.find((a) =>
          fullMatch.name.toLowerCase().includes(a.match.toLowerCase())
        );
        if (matchedAlias) {
          const inAlias = matchedAlias.keywords.some((kw) => {
            const kwNorm = universalPhonetic(kw);
            return kwNorm.split(/\s+/).some((kt) => similarity(tokNorm, kt) >= 0.75);
          });
          if (inAlias) return false;
        }
        return true;
      });

      if (remainingTokens.length > 0 && remainingTokens.length < tokens.length) {
        const extraMatches = extractProductsFromDesc(remainingTokens.join(' '));
        const uniqueExtras = extraMatches.filter((p) => p._id !== fullMatch._id);
        return [fullMatch, ...uniqueExtras];
      }
    }

    return [fullMatch];
  };

  /* ── Robust Multi-Product Voice Input Parser ────────────────────────────── */
  const parseVoiceInput = (rawText) => {
    if (!rawText) return;

    let text = rawText.toLowerCase().trim();

    // 1. Replace Devanagari numerals (० to ९) with 0-9
    text = text.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] || d);

    // 2. Separate attached numbers and units (e.g. "2kg" -> "2 kg", "5packs" -> "5 packs")
    text = text.replace(/(\d+)\s*(kg|kilo|g|gm|gram|l|ltr|litre|liter|ml|pcs|pc|pack|packs|packet|packets|bottle|bottles)\b/gi, '$1 $2');

    // 3. Replace number words (English + Hinglish + Devanagari + phonetic) with digits
    // Sort words by length descending so multi-word numbers match first
    const sortedNumWords = Object.entries(NUMBER_WORDS).sort((a, b) => b[0].length - a[0].length);
    for (const [word, val] of sortedNumWords) {
      const escaped = word.replace("'", "\\'");
      const rx = new RegExp(`(?<=^|[\\s.,!?:;])${escaped}(?=$|[\\s.,!?:;])`, 'gi');
      text = text.replace(rx, ` ${val} `);
    }

    // 4. Strip Hindi danda (।), dots, commas, question marks, quotes, brackets
    text = text.replace(/[।.,?!;:"'()\\/]/g, ' ');

    // 5. Clean common conversational filler words, but keep product names
    const conversationalFillers = [
      'aaj', 'bika', 'bik gaya', 'bik gaye', 'biki', 'bike', 'gaya', 'gaye', 'becha', 'beche',
      'diya', 'diye', 'hoga', 'hai', 'hain', 'ka', 'ki', 'ke', 'ko', 'wali', 'wale',
      'bhaiya', 'bhai', 'likho', 'likh lo', 'daalo', 'karo', 'total', 'huye', 'hua',
      'sold', 'today', 'sale', 'give', 'me', 'please', 'bhi', 'dena', 'de', 'le', 'lo', 'of',
      'आज', 'बिका', 'बिकी', 'बिके', 'बिक गया', 'बिक गए', 'गया', 'गए', 'दिया', 'दिए', 'बेचा', 'बेचे', 'होगा', 'है', 'हैं',
      'का', 'की', 'के', 'को', 'वाले', 'वाली', 'भैया', 'लिखो', 'डालो', 'करो', 'हुए', 'हुआ', 'भी', 'देना'
    ];
    for (const f of conversationalFillers) {
      const rx = new RegExp(`(?<=^|\\s)${f}(?=$|\\s)`, 'gi');
      text = text.replace(rx, ' ');
    }

    // 6. Clean common packaging unit words
    const unitFillers = [
      'packet', 'packets', 'pack', 'packs', 'bottle', 'bottles', 'piece', 'pieces', 'pcs', 'pc',
      'cup', 'cups', 'bori', 'bag', 'bags', 'units', 'unit', 'litres', 'litre', 'liter', 'liters', 'ltr',
      'kg', 'kilo', 'gram', 'gm', 'dabba', 'dappe', 'peti', 'carton', 'can', 'cans',
      'पैकेट', 'पैक', 'पैक्स', 'बोतल', 'बॉटल', 'पीस', 'कप', 'बोरी', 'बैग', 'किलो', 'लीटर', 'डब्बा', 'पेटी', 'कार्टन'
    ];
    for (const u of unitFillers) {
      const rx = new RegExp(`(?<=^|\\s)${u}(?=$|\\s)`, 'gi');
      text = text.replace(rx, ' ');
    }

    // 7. Split input on conjunctions and phrase separators
    // \bor\b MUST have \b word boundary so words like "fortune" or "bourbon" are not broken!
    const clauses = text.split(/\s*(?:,|;|\band\b|\baur\b|और|\bor\b|\bthen\b|\bphir\b|फिर|\balso\b|\bplus\b|\+|\&)\s*/i).filter((c) => c.trim());
    const segments = [];

    for (const clause of clauses) {
      const tokens = clause.trim().split(/\s+/).filter(Boolean);
      if (tokens.length === 0) continue;

      // Identify positions of all numeric tokens
      const numPositions = [];
      tokens.forEach((tok, idx) => {
        if (/^\d+$/.test(tok)) {
          numPositions.push(idx);
        }
      });

      if (numPositions.length === 0) {
        // No number in clause -> treat as quantity 1
        const desc = tokens.join(' ').trim();
        if (desc) segments.push({ qty: 1, desc });
      } else if (numPositions.length === 1) {
        const numIdx = numPositions[0];
        const qty = parseInt(tokens[numIdx], 10);
        const descTokens = tokens.filter((_, idx) => idx !== numIdx);
        const desc = descTokens.join(' ').trim();
        if (desc && qty > 0) segments.push({ qty, desc });
      } else {
        // Multiple numbers in a single clause:
        // Handle <qty> <desc> <qty> <desc>, <desc> <qty> <desc> <qty>, AND mixed adjacent numbers (e.g. "maggi 5 2 chana dal")
        const startsWithNum = numPositions[0] === 0;
        const endsWithNum = numPositions[numPositions.length - 1] === tokens.length - 1;

        if (startsWithNum && !endsWithNum) {
          // Pattern: <qty1> <desc1...> <qty2> <desc2...>
          for (let i = 0; i < numPositions.length; i++) {
            const startNum = numPositions[i];
            const nextNum = i + 1 < numPositions.length ? numPositions[i + 1] : tokens.length;
            const qty = parseInt(tokens[startNum], 10);
            const desc = tokens.slice(startNum + 1, nextNum).join(' ').trim();
            if (desc && qty > 0) {
              segments.push({ qty, desc });
            }
          }
        } else if (!startsWithNum && endsWithNum) {
          // Pattern: <desc1...> <qty1> <desc2...> <qty2> (or mixed "maggi 5 2 chana dal" handled via adjacent check)
          let cursor = 0;
          for (let i = 0; i < numPositions.length; i++) {
            const numPos = numPositions[i];
            const qty = parseInt(tokens[numPos], 10);
            const descBefore = tokens.slice(cursor, numPos).join(' ').trim();
            if (descBefore && qty > 0) {
              segments.push({ qty, desc: descBefore });
              cursor = numPos + 1;
            } else if (!descBefore && i === numPositions.length - 1) {
              cursor = numPos + 1;
            } else {
              // Adjacent number belongs to the tokens AFTER it
              const nextNum = i + 1 < numPositions.length ? numPositions[i + 1] : tokens.length;
              const descAfter = tokens.slice(numPos + 1, nextNum).join(' ').trim();
              if (descAfter && qty > 0) {
                segments.push({ qty, desc: descAfter });
                cursor = nextNum;
              }
            }
          }
        } else {
          // Mixed boundary pattern (e.g., "maggi 5 2 chana dal" or "5 maggi chana dal 2")
          let cursor = 0;
          for (let i = 0; i < numPositions.length; i++) {
            const numPos = numPositions[i];
            const qty = parseInt(tokens[numPos], 10);
            const nextNum = i + 1 < numPositions.length ? numPositions[i + 1] : tokens.length;
            const descAfter = tokens.slice(numPos + 1, nextNum).join(' ').trim();
            const descBefore = tokens.slice(cursor, numPos).join(' ').trim();

            if (numPos === cursor && descAfter) {
              segments.push({ qty, desc: descAfter });
              cursor = nextNum;
            } else if (descBefore) {
              segments.push({ qty, desc: descBefore });
              cursor = numPos + 1;
            }
          }
          if (cursor < tokens.length) {
            const leftover = tokens.slice(cursor).join(' ').trim();
            if (leftover) segments.push({ qty: 1, desc: leftover });
          }
        }
      }
    }

    // Fallback: If no segments were extracted but there's a digit somewhere
    if (segments.length === 0) {
      const numMatch = text.match(/\b(\d+)\b/);
      if (numMatch) {
        const qty = parseInt(numMatch[1], 10);
        const desc = text.replace(/\b\d+\b/g, '').trim();
        if (desc && qty > 0) segments.push({ qty, desc });
      }
    }

    const matchedResults = [];
    const updated = { ...counts };

    for (const seg of segments) {
      const matchedList = extractProductsFromDesc(seg.desc);
      for (const matched of matchedList) {
        updated[matched._id] = (updated[matched._id] || 0) + seg.qty;
        matchedResults.push({
          productId: matched._id,
          name: matched.name,
          qty: seg.qty,
          unit: matched.unit || 'units',
        });
      }
    }

    // Generate 100% uniform English display text for confirmation banner & toasts
    const uniformDisplay = formatDisplayTranscript(rawText, matchedResults);

    if (matchedResults.length > 0) {
      setCounts(updated);
      setVoiceBanner({
        rawText: uniformDisplay,
        matches: matchedResults,
      });
      toast.success(`Voice Recognized: Added ${matchedResults.length} item(s)!`);
    } else {
      setVoiceBanner({
        rawText: uniformDisplay,
        matches: [],
      });
      toast(`Heard: "${uniformDisplay}". Could not match products. Try: "5 Maggi, 2 Fortune Oil"`, {
        icon: '🎙️',
        duration: 4500,
      });
    }
  };

  /* ── Voice Input: Android (Capacitor plugin) + Web (Web Speech API) ──────── */
  const toggleListening = async () => {
    // ── Android native path via @capacitor-community/speech-recognition ───────
    if (isNativeAndroid()) {
      const SR = CapSpeechPlugin;
      // If already listening → stop
      if (isListening) {
        try { await SR.stop(); } catch (_) { /* ignore */ }
        setIsListening(false);
        return;
      }

      // Request microphone permission
      let permResult;
      try {
        permResult = await SR.requestPermissions();
      } catch (e) {
        toast.error('Could not request microphone permission.');
        return;
      }
      if (permResult?.speechRecognition !== 'granted' && permResult?.microphone !== 'granted') {
        toast.error('Microphone permission denied. Please enable it in App Settings → Permissions.');
        return;
      }

      // Check if the device supports speech recognition
      const { available } = await SR.available().catch(() => ({ available: false }));
      if (!available) {
        toast.error('Speech recognition is not available on this device.');
        return;
      }

      setIsListening(true);
      setVoiceBanner(null);

      try {
        const { matches } = await SR.start({
          language: 'hi-IN',
          maxResults: 3,
          popup: false,          // no Android system dialog
          partialResults: false,
        });

        // Pick the best (first) result
        const transcript = matches?.[0] ?? '';
        if (transcript) {
          parseVoiceInput(transcript);
        } else {
          toast("Couldn't hear anything. Please speak clearly and try again.", { icon: '🎙️' });
        }
      } catch (err) {
        const code = err?.message || '';
        if (code.includes('No match') || code.includes('nomatch')) {
          toast("Couldn't hear anything clearly. Try again.", { icon: '🎙️' });
        } else if (code.includes('permission') || code.includes('denied')) {
          toast.error('Microphone access denied. Enable it in device Settings.');
        } else if (code.includes('network')) {
          toast.error('Voice recognition needs an internet connection on Android.');
        } else {
          toast.error('Voice recognition error. Please try again.');
          console.error('Capacitor SR error:', err);
        }
      } finally {
        setIsListening(false);
      }
      return;
    }

    // ── Web / iOS path via Web Speech API (Chrome, Edge, desktop) ────────────
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice input requires Google Chrome or Microsoft Edge on this device.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'hi-IN';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceBanner(null);
    };

    recognition.onresult = (event) => {
      const transcriptText = event.results[0][0].transcript;
      parseVoiceInput(transcriptText);
      setIsListening(false);
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      if (event.error === 'not-allowed') {
        toast.error('Microphone access denied. Please allow microphone in browser settings.');
      } else if (event.error === 'network') {
        toast.error('Voice recognition requires an internet connection.');
      } else if (event.error === 'no-speech') {
        toast("No speech detected. Please try again.", { icon: '🎙️' });
      } else {
        toast.error('Microphone error. Please try again.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  /* ── CSV Parsing & Local Preview ────────────────────────────────────────── */
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFile(file);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = results.data || [];
        const previewRows = rows.map((row) => {
          const rawName = (
            row.name ||
            row.productName ||
            row.item ||
            row['Product Name'] ||
            row['Item Name'] ||
            ''
          ).toString().trim();
          const qty = Number(
            row.quantitySold ||
            row.quantity_sold ||
            row.qty ||
            row.quantity ||
            row['Quantity'] ||
            row['Qty'] ||
            0
          );
          const matched = findProductMatch(rawName);

          return {
            rawName,
            qty,
            matchedProduct: matched,
          };
        });
        setCsvPreview(previewRows);
      },
    });
  };

  /* ── Action 1: Load CSV directly into Quick-Tap counters on page ────────── */
  const handleLoadCsvIntoCounters = () => {
    if (!csvPreview.length) return;

    const newCounts = { ...counts };
    let loadedCount = 0;

    csvPreview.forEach((row) => {
      if (row.matchedProduct && row.qty > 0) {
        newCounts[row.matchedProduct._id] = (newCounts[row.matchedProduct._id] || 0) + row.qty;
        loadedCount++;
      }
    });

    if (loadedCount === 0) {
      toast.error('Could not match any products from CSV with your inventory.');
      return;
    }

    setCounts(newCounts);
    setPageMode('quicktap');
    setActiveTab('selected');
    setShowCsvModal(false);
    toast.success(`Loaded ${loadedCount} items from CSV into Quick-Tap counters! Adjust numbers & click Save.`);
  };

  /* ── Action 2: Direct Server Upload & Stock Log ─────────────────────────── */
  const handleDirectUpload = async (e) => {
    e.preventDefault();
    if (!csvFile) {
      toast.error('Please select a CSV file first.');
      return;
    }

    setImportingCsv(true);
    const formData = new FormData();
    formData.append('file', csvFile);

    try {
      const res = await apiClient.post('/sales/import/csv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const payload = res.data?.data || res.data;
      const importedItems = payload?.items || [];
      const unmatched = payload?.unmatched || [];

      // Store summary card to display prominently on page
      setLastImportSummary({
        fileName: csvFile.name,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        count: importedItems.length,
        items: importedItems,
        unmatched,
      });

      toast.success(`Successfully imported ${importedItems.length} sales and updated stock!`);
      setShowCsvModal(false);
      setCsvFile(null);
      setCsvPreview([]);

      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['products-all'] });
      qc.invalidateQueries({ queryKey: ['top-sellers'] });
      qc.invalidateQueries({ queryKey: ['reorder-suggestions'] });
      qc.invalidateQueries({ queryKey: ['expiry-alerts'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to import CSV. Check format.');
    } finally {
      setImportingCsv(false);
    }
  };

  const downloadSampleCsv = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      encodeURIComponent(
        'Product Name,Quantity,Date\n' +
        'Fortune Sunflower Oil 1L,4,2026-10-20\n' +
        'Parle-G 100g,15,2026-10-20\n' +
        'Maggi Noodles 70g,8,2026-10-20\n' +
        'Amul Full Cream Milk 1L,10,2026-10-20\n' +
        'Bisleri 1L,6,2026-10-20\n'
      );
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', 'inventiq_sales_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalItems = Object.values(counts).reduce((sum, v) => sum + v, 0);
  const selectedCount = Object.values(counts).filter((v) => v > 0).length;
  const totalAmount = useMemo(() => {
    return Object.entries(counts).reduce((sum, [id, qty]) => {
      if (qty <= 0) return sum;
      const p = safeAllProducts.find((item) => item._id === id);
      return sum + (p?.sellingPrice ? p.sellingPrice * qty : 0);
    }, 0);
  }, [counts, safeAllProducts]);

  if (isLoadingAll) return <LoadingSpinner size="lg" />;

  return (
    <div className="space-y-4 md:space-y-5 pb-36">
      {/* ── Top Header ──────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#041C3A] tracking-tight font-heading">
              Daily Sales &amp; Cash Entry
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{todayLabel()}</p>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-2">
            {/* Voice Note Button */}
            <button
              type="button"
              onClick={toggleListening}
              className={`flex items-center gap-1.5 text-xs min-h-[42px] px-3.5 rounded-xl border font-semibold transition-all ${
                isListening
                  ? 'bg-[#FEE2E2] text-[#B91C1C] border-red-300 animate-pulse'
                  : 'bg-[#EEF5FF] border-[#DBEAFE] text-[#007AFF] hover:bg-[#DBEAFE]'
              }`}
              title="Tap to speak items sold today in Hindi or English (e.g. '10 milk 5 oil')"
            >
              {isListening ? <MicOff size={15} /> : <Mic size={15} />}
              <span>{isListening ? 'Listening…' : 'Voice Note'}</span>
            </button>

            {/* CSV Import Modal Shortcut */}
            <button
              type="button"
              onClick={() => setPageMode('csv')}
              className="btn-outline text-xs min-h-[42px] px-3.5 bg-white font-semibold rounded-xl"
              title="Import from Vyapar / Khatabook / Excel"
            >
              <FileSpreadsheet size={15} className="text-[#007AFF]" />
              <span className="hidden sm:inline">Import CSV</span>
              <span className="sm:hidden">CSV</span>
            </button>
          </div>
        </div>

        {/* Top 3 Workflow Mode Tabs */}
        <div className="grid grid-cols-3 gap-1.5 bg-[#F5F7FA] p-1 rounded-xl border border-slate-100 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setPageMode('quicktap')}
            className={`min-h-[40px] px-2 rounded-lg transition-all truncate ${
              pageMode === 'quicktap'
                ? 'bg-white text-[#007AFF] shadow-xs font-bold'
                : 'text-slate-600 hover:text-[#041C3A]'
            }`}
          >
            Quick-Tap
          </button>
          <button
            type="button"
            onClick={() => setPageMode('closing')}
            className={`min-h-[40px] px-2 rounded-lg transition-all truncate ${
              pageMode === 'closing'
                ? 'bg-white text-[#007AFF] shadow-xs font-bold'
                : 'text-slate-600 hover:text-[#041C3A]'
            }`}
          >
            Closing Count
          </button>
          <button
            type="button"
            onClick={() => setPageMode('csv')}
            className={`min-h-[40px] px-2 rounded-lg transition-all truncate ${
              pageMode === 'csv'
                ? 'bg-white text-[#007AFF] shadow-xs font-bold'
                : 'text-slate-600 hover:text-[#041C3A]'
            }`}
          >
            Import CSV
          </button>
        </div>
      </div>

      {/* ── Voice Feedback Banner ─────────────────────────────────────────── */}
      {voiceBanner && (
        <div
          className={`p-3.5 rounded-xl border text-xs space-y-2 transition-all ${voiceBanner.matches.length > 0
            ? 'bg-green-50 border-green-200 text-green-950'
            : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-semibold flex-wrap">
              <Sparkles size={15} className={voiceBanner.matches.length > 0 ? 'text-green-600 shrink-0' : 'text-amber-600 shrink-0'} />
              <span>{voiceBanner.matches.length > 0 ? 'Voice Recognized:' : 'Voice Heard:'}</span>
              <span className="font-semibold text-gray-800 bg-white/90 px-2 py-0.5 rounded border border-gray-200 shadow-2xs">
                "{voiceBanner.rawText}"
              </span>
            </div>
            <button
              onClick={() => setVoiceBanner(null)}
              className="text-gray-400 hover:text-gray-700 text-sm font-bold ml-2"
            >
              ✕
            </button>
          </div>

          {voiceBanner.matches.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-[11px] font-bold text-green-700">Stock Updated:</span>
              {voiceBanner.matches.map((m, idx) => (
                <span
                  key={idx}
                  className="bg-white border border-green-300 text-green-800 font-bold px-2 py-0.5 rounded shadow-2xs text-[11px]"
                >
                  {m.name}: +{m.qty} {m.unit}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-amber-800">
              No matching products found. Tip: Say numbers and product names clearly, like{' '}
              <strong>"10 fortune oil 5 maggi"</strong> or <strong>"parle-g 10"</strong>.
            </p>
          )}
        </div>
      )}

      {/* ── Persistent CSV Import Summary Card ─────────────────────────────── */}
      {lastImportSummary && (
        <div className="card border-primary-300 bg-primary-50/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="text-primary-600" size={18} />
              <h3 className="font-bold text-gray-800 text-sm">
                CSV Sales Imported: <span className="text-primary-700">{lastImportSummary.fileName}</span>
              </h3>
              <span className="text-[11px] text-gray-500">({lastImportSummary.timestamp})</span>
            </div>
            <button
              onClick={() => setLastImportSummary(null)}
              className="text-gray-400 hover:text-gray-600 font-bold text-sm"
              title="Dismiss summary"
            >
              ✕
            </button>
          </div>

          <p className="text-xs text-gray-600">
            Recorded <strong>{lastImportSummary.count} products</strong> directly into sales history and updated inventory stock levels:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
            {lastImportSummary.items.map((it, idx) => (
              <div key={idx} className="bg-white border border-primary-200 rounded-lg p-2.5 shadow-2xs space-y-1">
                <div className="flex justify-between items-start">
                  <span className="font-semibold text-gray-800 truncate pr-1">{it.productName}</span>
                  <span className="font-bold text-primary-700 bg-primary-100 px-1.5 py-0.5 rounded text-[10px] shrink-0">
                    -{it.quantitySold} {it.unit}
                  </span>
                </div>
                {it.previousStock !== undefined && (
                  <div className="flex items-center gap-1 text-[11px] text-gray-500">
                    <span>Stock: {it.previousStock}</span>
                    <ArrowRight size={11} className="text-gray-400" />
                    <span className="font-bold text-gray-800">{it.newStock} remaining</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {lastImportSummary.unmatched && lastImportSummary.unmatched.length > 0 && (
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1.5 rounded-lg text-xs mt-2">
              <AlertTriangle size={14} className="text-amber-600 shrink-0" />
              <span>
                {lastImportSummary.unmatched.length} row(s) skipped (not found in catalog):{' '}
                {lastImportSummary.unmatched.map((u) => u.name).join(', ')}
              </span>
            </div>
          )}
        </div>
      )}

      {/* ── Search & Filter Controls Card (Quick-Tap & Closing modes) ──────── */}
      {pageMode !== 'csv' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3.5 space-y-3">
          {/* Real-time Search Bar */}
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                pageMode === 'closing'
                  ? 'Search staple to enter closing shelf count...'
                  : 'Search product or brand to tap...'
              }
              className="w-full pl-10 pr-8 py-2.5 text-xs md:text-sm border border-slate-200 rounded-xl bg-[#F5F7FA] focus:bg-white focus:outline-none focus:border-[#007AFF]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#041C3A] text-xs p-1"
              >
                ✕
              </button>
            )}
          </div>

          {pageMode === 'quicktap' && (
            <div className="grid grid-cols-3 gap-1.5 bg-[#F5F7FA] p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('top')}
                className={`py-2 px-1.5 rounded-lg text-center transition-all truncate flex items-center justify-center gap-1 ${
                  activeTab === 'top'
                    ? 'bg-white text-[#041C3A] shadow-xs font-bold'
                    : 'text-slate-500 hover:text-[#041C3A]'
                }`}
              >
                <span>Top Sellers</span>
                <span className="text-[11px] opacity-75">({topSellers.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`py-2 px-1.5 rounded-lg text-center transition-all truncate flex items-center justify-center gap-1 ${
                  activeTab === 'all'
                    ? 'bg-white text-[#041C3A] shadow-xs font-bold'
                    : 'text-slate-500 hover:text-[#041C3A]'
                }`}
              >
                <span>All SKUs</span>
                <span className="text-[11px] opacity-75">({safeAllProducts.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('selected')}
                className={`py-2 px-1.5 rounded-lg text-center transition-all truncate flex items-center justify-center gap-1 ${
                  activeTab === 'selected'
                    ? 'bg-[#007AFF] text-white shadow-xs font-bold'
                    : selectedCount > 0
                      ? 'bg-[#EEF5FF] text-[#007AFF] font-bold'
                      : 'text-slate-500 hover:text-[#041C3A]'
                }`}
              >
                <span>Selected</span>
                <span className="text-[11px]">({selectedCount})</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── MODE 1: Quick-Tap Counters Grid ─────────────────────────────────── */}
      {pageMode === 'quicktap' && (
        <>
          {displayProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm text-center py-12 text-slate-400">
              <p className="font-semibold text-[#041C3A] text-sm">No matching products found.</p>
              <p className="text-xs text-slate-500 mt-1">
                {activeTab === 'selected'
                  ? 'No products keyed in yet today. Tap + on any product or use Voice Note.'
                  : 'Try clearing your search query or switch to "All SKUs".'}
              </p>
              {activeTab === 'selected' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className="btn-outline text-xs mt-3 mx-auto py-2 px-4"
                >
                  Browse All SKUs
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {displayProducts.map((product) => {
                const qty = counts[product._id] ?? 0;
                const isLow = product.currentStock <= (product.reorderPoint || 5);
                return (
                  <div
                    key={product._id}
                    className={`p-3.5 bg-white rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                      qty > 0
                        ? 'border-[#007AFF] bg-[#EEF5FF]/40 ring-1 ring-[#007AFF]/25 shadow-sm'
                        : 'border-slate-100 hover:border-slate-200 shadow-xs'
                    }`}
                  >
                    {/* Product Info, Price & Stock */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-bold text-[#041C3A] text-xs sm:text-sm leading-snug">
                          {product.name}
                        </h4>
                        {product.isTopSeller && (
                          <span className="text-[10px] bg-[#FEF3C7] text-[#B45309] px-1.5 py-0.5 rounded-md font-bold flex items-center gap-0.5 shrink-0">
                            <Star size={9} fill="currentColor" /> Top
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1 flex-wrap">
                        <span className="bg-[#F5F7FA] text-slate-600 px-2 py-0.5 rounded-md text-[10px] font-medium">
                          {product.category}
                        </span>
                        {product.sellingPrice ? (
                          <span className="font-extrabold text-[#041C3A] text-xs nums">
                            ₹{product.sellingPrice}
                          </span>
                        ) : null}
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                            isLow ? 'bg-[#FEE2E2] text-[#B91C1C] font-bold' : 'text-slate-500'
                          }`}
                        >
                          Stock: {product.currentStock} {product.unit || 'units'}
                        </span>
                      </div>

                      {qty > 0 && product.sellingPrice ? (
                        <div className="text-[11px] font-bold text-[#007AFF] mt-1 nums">
                          Subtotal: {qty} × ₹{product.sellingPrice} = ₹{(qty * product.sellingPrice).toLocaleString('en-IN')}
                        </div>
                      ) : null}
                    </div>

                    {/* Tactile 44px Quick-Tap Stepper */}
                    <div className="flex items-center gap-1 shrink-0 bg-[#F5F7FA] p-1 rounded-xl border border-slate-200/70">
                      <button
                        type="button"
                        onClick={() => decrement(product._id)}
                        disabled={qty === 0}
                        className={`w-11 h-11 rounded-lg flex items-center justify-center font-bold transition-all active:scale-90 ${
                          qty > 0
                            ? 'bg-white text-[#B91C1C] hover:bg-red-50 shadow-2xs border border-slate-200'
                            : 'text-slate-300 cursor-not-allowed opacity-40'
                        }`}
                        title="Decrease (-1)"
                      >
                        <Minus size={15} />
                      </button>

                      <div className="w-10 text-center select-none">
                        <span
                          className={`text-base font-black block leading-none nums ${
                            qty > 0 ? 'text-[#007AFF]' : 'text-slate-300'
                          }`}
                        >
                          {qty}
                        </span>
                        <span className="text-[9px] text-slate-400 uppercase tracking-tight block mt-0.5 truncate font-medium">
                          {product.unit || 'units'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => increment(product._id)}
                        className="w-11 h-11 rounded-lg bg-[#007AFF] hover:bg-[#0062CC] active:scale-90 text-white flex items-center justify-center font-bold shadow-xs transition-all"
                        title="Increase (+1)"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Floating Save Bar */}
          {totalItems > 0 && (
            <div className="fixed bottom-[72px] lg:bottom-6 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
              <div className="pointer-events-auto max-w-3xl mx-auto p-3.5 rounded-2xl bg-white/95 backdrop-blur-md border border-[#DBEAFE] shadow-xl shadow-blue-900/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#041C3A] text-sm sm:text-base leading-tight nums">
                      {totalItems} item{totalItems !== 1 ? 's' : ''}
                      {totalAmount > 0 && (
                        <span className="text-[#007AFF] font-extrabold ml-1">
                          • ₹{totalAmount.toLocaleString('en-IN')}
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 block truncate mt-0.5 font-medium">
                    Across {selectedCount} unique product{selectedCount !== 1 ? 's' : ''}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCounts({})}
                    className="min-h-[42px] px-3 text-slate-600 hover:text-[#B91C1C] hover:bg-red-50 rounded-xl transition text-xs font-semibold flex items-center gap-1 border border-slate-200 bg-[#F5F7FA]"
                    title="Reset all counters"
                  >
                    <RotateCcw size={13} />
                    <span className="hidden sm:inline">Reset</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saveSales.isPending}
                    className="btn-primary min-h-[42px] px-4 sm:px-5 text-xs sm:text-sm font-bold"
                  >
                    {saveSales.isPending ? 'Saving…' : 'Save Daily Sales'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── MODE 2: End-of-Day Closing Count ─────────────────────────────────── */}
      {pageMode === 'closing' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <p className="font-bold text-[#041C3A]">End-of-Day Shelf Depletion Count</p>
              <p className="text-slate-600 mt-0.5">
                Enter remaining units on your shelf tonight. InventIQ auto-calculates cash sales:{' '}
                <strong className="text-[#041C3A]">Sold = Opening Stock − Remaining Tonight</strong>.
              </p>
            </div>
            {Object.keys(remainingCounts).length > 0 && (
              <button
                type="button"
                onClick={() => setRemainingCounts({})}
                className="text-xs font-semibold text-[#007AFF] hover:underline self-start sm:self-center shrink-0"
              >
                Clear All Inputs
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {closingProducts.map((p) => {
              const rawVal = remainingCounts[p._id] ?? '';
              const hasInput = rawVal !== '';
              const remaining = hasInput ? Math.max(0, Number(rawVal) || 0) : null;
              const sold = remaining !== null ? Math.max(0, (p.currentStock || 0) - remaining) : 0;

              return (
                <div
                  key={p._id}
                  className={`bg-white rounded-2xl border p-4 flex items-center justify-between gap-3 transition-all ${
                    sold > 0 ? 'border-[#007AFF] bg-[#EEF5FF]/30 shadow-sm' : 'border-slate-100 shadow-xs'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-[#041C3A] text-sm truncate">{p.name}</h4>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-1">
                      <span>Opening: <strong className="text-[#041C3A] nums">{p.currentStock}</strong> {p.unit}</span>
                      {sold > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] font-bold nums">
                          Sold: {sold} {p.unit} (₹{(sold * (p.sellingPrice || 0)).toLocaleString('en-IN')})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 w-28">
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1">
                      Remaining Left
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={p.currentStock}
                      placeholder={String(p.currentStock)}
                      value={rawVal}
                      onChange={(e) =>
                        setRemainingCounts((prev) => ({ ...prev, [p._id]: e.target.value }))
                      }
                      className="w-full min-h-[42px] px-3 py-1.5 text-sm font-bold text-[#041C3A] bg-[#F5F7FA] border border-slate-200 rounded-xl focus:bg-white focus:border-[#007AFF] focus:outline-none nums"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {closingTotalUnits > 0 && (
            <div className="fixed bottom-[72px] lg:bottom-6 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
              <div className="pointer-events-auto max-w-3xl mx-auto p-3.5 rounded-2xl bg-white/95 backdrop-blur-md border border-[#DBEAFE] shadow-xl shadow-blue-900/10 flex items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-[#041C3A] text-sm sm:text-base nums">
                    {closingTotalUnits} units depleted
                    {closingTotalAmount > 0 && (
                      <span className="text-[#007AFF] font-extrabold ml-1.5">
                        • ₹{closingTotalAmount.toLocaleString('en-IN')}
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] text-slate-500 block">
                    Across {closingEntries.length} product(s) from shelf count
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleSaveClosingCount}
                  disabled={saveSales.isPending}
                  className="btn-primary min-h-[42px] px-5 text-xs sm:text-sm font-bold shrink-0"
                >
                  {saveSales.isPending ? 'Saving…' : 'Save Closing Count'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── MODE 3: Inline CSV Importer (Vyapar / Khatabook) ─────────────────── */}
      {pageMode === 'csv' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6 max-w-2xl mx-auto space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-[#041C3A] text-base sm:text-lg flex items-center gap-2">
              <FileSpreadsheet className="text-[#007AFF]" size={20} />
              Import Sales from Vyapar / Khatabook CSV
            </h3>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Export daily sales from <strong>Vyapar</strong>, <strong>Khatabook</strong>, or Excel and upload the CSV here.
            InventIQ automatically matches your catalog products and updates FEFO inventory batches.
          </p>

          <form onSubmit={handleDirectUpload} className="space-y-4">
            <div className="border-2 border-dashed border-[#93C5FD] rounded-2xl p-6 text-center bg-[#F8FBFF] hover:bg-[#EEF5FF]/70 transition-colors">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
                id="csv-inline-input"
              />
              <label htmlFor="csv-inline-input" className="cursor-pointer block">
                <Upload size={28} className="mx-auto text-[#007AFF] mb-2" />
                <span className="text-xs sm:text-sm font-bold text-[#041C3A] block">
                  {csvFile ? csvFile.name : 'Click to select CSV file'}
                </span>
                <span className="text-[11px] text-slate-500 mt-1 block">Supports standard .csv format</span>
              </label>
            </div>

            {csvPreview.length > 0 && (
              <div className="space-y-2 border border-slate-200 rounded-2xl p-3.5 bg-[#F5F7FA]">
                <div className="flex items-center justify-between text-xs font-bold text-[#041C3A]">
                  <span>Parsed Items ({csvPreview.length})</span>
                  <span className="text-[#007AFF] font-semibold text-[11px]">
                    {csvPreview.filter((r) => r.matchedProduct).length} matched to inventory
                  </span>
                </div>

                <div className="divide-y divide-slate-200/70 text-xs max-h-56 overflow-y-auto pr-1">
                  {csvPreview.map((row, idx) => (
                    <div key={idx} className="py-2 flex items-center justify-between gap-2">
                      <div className="truncate">
                        <span className="font-semibold text-[#041C3A]">{row.rawName || 'Unnamed'}</span>
                        {row.matchedProduct ? (
                          <span className="block text-[10px] text-[#15803D] font-medium">
                            Matched: {row.matchedProduct.name} (Stock: {row.matchedProduct.currentStock})
                          </span>
                        ) : (
                          <span className="block text-[10px] text-[#B45309] font-medium">
                            Not matched in catalog (will be skipped)
                          </span>
                        )}
                      </div>
                      <span className="font-bold text-[#041C3A] bg-white border border-slate-200 px-2.5 py-1 rounded-lg text-[11px] shrink-0 nums">
                        {row.qty} units
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
              <button
                type="button"
                onClick={downloadSampleCsv}
                className="text-[#007AFF] hover:underline flex items-center gap-1 font-semibold"
              >
                <Download size={13} />
                Download Sample CSV
              </button>
              <span className="text-slate-500 text-[11px]">Required headers: Product Name, Quantity</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleLoadCsvIntoCounters}
                disabled={!csvFile || csvPreview.length === 0}
                className="btn-outline flex-1 text-xs py-2.5 font-semibold disabled:opacity-40"
              >
                Load into Quick-Tap Counters
              </button>

              <button
                type="submit"
                disabled={!csvFile || importingCsv}
                className="btn-primary flex-1 text-xs py-2.5 font-bold disabled:opacity-40"
              >
                {importingCsv ? 'Importing…' : 'Log Directly to Stock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── CSV Import Modal with Live Preview ───────────────────────────────── */}
      {showCsvModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
                <FileSpreadsheet className="text-primary-600" size={20} />
                Import Sales from Billing App
              </h3>
              <button
                onClick={() => {
                  setShowCsvModal(false);
                  setCsvFile(null);
                  setCsvPreview([]);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Export sales from <strong>Vyapar</strong>, <strong>Khatabook</strong>, or any spreadsheet and import them here. InventIQ automatically matches product names and updates inventory stock.
            </p>

            <form onSubmit={handleDirectUpload} className="space-y-4">
              <div className="border-2 border-dashed border-gray-200 rounded-xl p-5 text-center hover:border-primary-400 transition-colors bg-gray-50/50">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="hidden"
                  id="csv-file-input"
                />
                <label htmlFor="csv-file-input" className="cursor-pointer block">
                  <Upload size={28} className="mx-auto text-primary-600 mb-2" />
                  <span className="text-xs font-semibold text-gray-700 block">
                    {csvFile ? csvFile.name : 'Click to select CSV file'}
                  </span>
                  <span className="text-[11px] text-gray-400 mt-1 block">Supports standard .csv format</span>
                </label>
              </div>

              {/* Live Preview of parsed rows */}
              {csvPreview.length > 0 && (
                <div className="space-y-2 border border-gray-100 rounded-xl p-3 bg-gray-50/70">
                  <div className="flex items-center justify-between text-xs font-bold text-gray-700">
                    <span>Parsed Items ({csvPreview.length})</span>
                    <span className="text-primary-600 font-semibold text-[11px]">
                      {csvPreview.filter((r) => r.matchedProduct).length} matched to inventory
                    </span>
                  </div>

                  <div className="divide-y divide-gray-100 text-xs max-h-48 overflow-y-auto pr-1">
                    {csvPreview.map((row, idx) => (
                      <div key={idx} className="py-2 flex items-center justify-between gap-2">
                        <div className="truncate">
                          <span className="font-semibold text-gray-800">{row.rawName || 'Unnamed'}</span>
                          {row.matchedProduct ? (
                            <span className="block text-[10px] text-green-600 font-medium">
                              ✓ Matched: {row.matchedProduct.name} (Stock: {row.matchedProduct.currentStock})
                            </span>
                          ) : (
                            <span className="block text-[10px] text-amber-600 font-medium">
                              ⚠ Not matched in catalog (will be skipped)
                            </span>
                          )}
                        </div>
                        <span className="font-bold text-gray-800 bg-white border border-gray-200 px-2 py-0.5 rounded text-[11px] shrink-0">
                          {row.qty} units
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className="text-primary-600 hover:underline flex items-center gap-1 font-medium"
                >
                  <Download size={13} />
                  Download Sample CSV
                </button>
                <span className="text-gray-400 text-[11px]">Required headers: Product Name, Quantity</span>
              </div>

              {/* Action Buttons: Dual Option (Counters Draft vs Immediate Log) */}
              <div className="flex flex-col gap-2 pt-2 border-t border-gray-100">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleLoadCsvIntoCounters}
                    disabled={!csvFile || csvPreview.length === 0}
                    className="btn-outline flex-1 text-xs py-2.5 font-semibold disabled:opacity-40"
                    title="Populate the sales counter cards so you can review and adjust numbers before saving"
                  >
                    Load into Sales Counters
                  </button>

                  <button
                    type="submit"
                    disabled={!csvFile || importingCsv}
                    className="btn-primary flex-1 text-xs py-2.5 font-semibold disabled:opacity-40"
                    title="Directly save sales to database and immediately deduct stock"
                  >
                    {importingCsv ? 'Importing…' : 'Log Directly to Stock'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowCsvModal(false);
                    setCsvFile(null);
                    setCsvPreview([]);
                  }}
                  className="text-xs text-gray-400 hover:text-gray-600 py-1"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
