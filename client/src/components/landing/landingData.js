/**
 * Verified InventIQ project content for the Electric Blue / Midnight Navy landing page.
 * Strictly reflects implemented modules (no pricing tiers or unimplemented claims).
 */

export const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Features', href: '#features' },
  { label: 'Modules', href: '#modules' },
  { label: 'FAQ', href: '#faq' },
];

export const ECOSYSTEM_ROW_1 = [
  'Vyapar CSV Import',
  'Khatabook Exports',
  'WhatsApp Orders',
  'Tesseract Bill OCR',
  'FEFO Batch Tracking',
];

export const ECOSYSTEM_ROW_2 = [
  'Hindi & Hinglish Voice',
  '28-Day WMA Engine',
  'Email OTP Recovery',
  'Installable PWA',
];

export const MAIN_FEATURE_TABS = [
  {
    id: 'forecasting',
    title: 'Demand Forecasting & Safety Stock',
    description:
      'Projects 7-day SKU demand using 28-day history, Weighted Moving Average recency weights, weekend (×1.15) and salary-week (×1.25) multipliers, and 95% service safety buffers.',
    badge: 'Nightly 11 PM Engine',
    kpis: [
      { label: 'Sales Window', value: '28 Days', sub: 'Rolling log history' },
      { label: 'Weekend Boost', value: '×1.15', sub: 'Fri–Sun footfall lift' },
      { label: 'Salary Week', value: '×1.25', sub: '1st–7th demand spike' },
      { label: 'Safety Z-Score', value: '1.65σ', sub: '95% stockout buffer' },
    ],
    rows: [
      { name: 'Aashirvaad Atta 5kg', metric: 'Stock: 4 · ROP: 14', tag: 'Critical' },
      { name: 'Fortune Soyabean Oil 1L', metric: 'Stock: 9 · ROP: 16', tag: 'High' },
      { name: 'Tata Tea Gold 500g', metric: 'Stock: 12 · ROP: 15', tag: 'Medium' },
    ],
  },
  {
    id: 'quick-tap',
    title: '60-Sec Quick-Tap, Voice & CSV',
    description:
      'Log evening Top-25 best-sellers in 1-tap, speak sales hands-free in English, Hindi, or Hinglish, or upload weekly CSV sheets from Vyapar and Khatabook.',
    badge: 'Top-25 Evening Grid',
    kpis: [
      { label: 'Tap Closing', value: '< 60s', sub: '1-tap quantity counter' },
      { label: 'Voice Languages', value: '3 Modes', sub: 'EN / Hinglish / हिंदी' },
      { label: 'CSV Upload', value: '5 MB', sub: 'Vyapar & Khatabook' },
      { label: 'Top Sellers', value: 'Top 25', sub: 'Fast-moving items pinned' },
    ],
    rows: [
      { name: 'Voice: "5 Parle-G, do Colgate"', metric: 'Auto-parsed qty: 5, 2', tag: 'Matched' },
      { name: 'Quick-Tap Batch Save', metric: 'Instant stock deduction', tag: 'FEFO Sync' },
      { name: 'Weekly CSV Sales Import', metric: 'Updates WMA history', tag: 'Synced' },
    ],
  },
  {
    id: 'bill-ocr',
    title: 'Wholesale Invoice OCR & FEFO',
    description:
      'Snap supplier bill photos with Tesseract.js OCR to extract product lines, unit cost, Batch No., and Expiry Date—with automated 14-day & expired batch alerts.',
    badge: 'Tesseract OCR + FEFO',
    kpis: [
      { label: 'Supported Files', value: 'JPG / PNG', sub: 'Photos & TXT challans' },
      { label: 'Expiry Watch', value: '≤ 14 Days', sub: 'Color-coded batch alerts' },
      { label: 'Batch Deduction', value: 'FEFO', sub: 'Earliest expiry sold first' },
      { label: 'Instant Presets', value: '2 Bills', sub: '1-click demo invoices' },
    ],
    rows: [
      { name: 'Sharma Bros Wholesale Bill', metric: 'Oil, Parle-G, Maggi, Colgate', tag: 'Parsed' },
      { name: 'Mumbai Dairy Invoice', metric: 'Batch # & Expiry auto-read', tag: 'FEFO Ready' },
      { name: 'Expiring Soon Watchlist', metric: 'Alerts within 7 & 14 days', tag: 'Protected' },
    ],
  },
  {
    id: 'scorecard',
    title: 'Distributor Reliability & Dynamic Lead Time',
    description:
      'Records actual wholesale delivery turnarounds vs. promised days across the last 3 deliveries and adjusts each supplier’s Safety Stock buffer automatically.',
    badge: 'Rolling 3-Delivery Avg',
    kpis: [
      { label: 'Turnaround Log', value: 'Last 3', sub: 'Rolling delivery avg' },
      { label: 'Auto Lead Buffer', value: 'Dynamic', sub: 'Effective vs promised days' },
      { label: 'On-Time Score', value: 'Tracked %', sub: 'Badge on every supplier' },
      { label: 'MOV Tracking', value: 'Per Vendor', sub: 'Minimum order visibility' },
    ],
    rows: [
      { name: 'Gupta Traders (Promised 2d)', metric: 'Actual avg 1.5 days delivered', tag: 'On-Time' },
      { name: 'Sharma Wholesale (Promised 2d)', metric: 'Actual avg 3.8 days (+1.8d)', tag: 'Buffer Added' },
      { name: 'Stock Received Log', metric: 'Recalculates forecasts live', tag: 'Synced' },
    ],
  },
  {
    id: 'whatsapp',
    title: '1-Click WhatsApp Carton Ordering',
    description:
      'Groups low-stock items per supplier, rounds loose units cleanly up to carton pack sizes, totals estimated cost, and opens pre-filled WhatsApp order links.',
    badge: 'wa.me Deep Links',
    kpis: [
      { label: 'Carton Rounding', value: 'packSize', sub: 'Exact whole cartons' },
      { label: 'Grouping', value: 'By Vendor', sub: 'Clean split per distributor' },
      { label: 'India Format', value: '+91 Auto', sub: '10-digit WhatsApp links' },
      { label: 'Order Status', value: 'Tracked', sub: 'Pending → Sent → Ordered' },
    ],
    rows: [
      { name: 'Ramesh Distributors (+91...)', metric: '4 items · 7 cartons drafted', tag: '1-Click Send' },
      { name: 'Mumbai Dairy Supply', metric: '2 items · Est. ₹2,480', tag: 'Ready' },
      { name: 'Mark Stock Received', metric: 'Logs delivery turnaround', tag: 'Completed' },
    ],
  },
];

export const CORE_MODULES = [
  {
    title: 'Quick-Tap & Voice Entry',
    description:
      'Log Top-25 daily sales with one tap, record Hinglish/Hindi voice entries hands-free, or import Vyapar and Khatabook CSV sheets.',
    wash: 'from-[#F3E8FF]/70 via-[#F8F3FF]/30 to-white',
    iconName: 'Zap',
  },
  {
    title: 'Distributor Scorecard & MOV',
    description:
      'Compares actual delivery days against promised timelines over the last 3 deliveries and adjusts safety stock buffers per supplier.',
    wash: 'from-[#E0F2FE]/70 via-[#F0F9FF]/30 to-white',
    iconName: 'Truck',
  },
  {
    title: 'Email OTP & Secure Recovery',
    description:
      'Mandatory email OTP verification for new stores, phone + password login, and 6-digit email verification code password reset.',
    wash: 'from-[#FFE4E6]/70 via-[#FFF1F2]/30 to-white',
    iconName: 'ShieldCheck',
  },
  {
    title: 'Wholesale Bill OCR & FEFO',
    description:
      'Scan distributor bill images with Tesseract OCR to extract quantities, unit costs, Batch No., and Expiry Date into FEFO stock batches.',
    wash: 'from-[#FFEDD5]/70 via-[#FFF7ED]/30 to-white',
    iconName: 'ScanText',
  },
  {
    title: '1-Click WhatsApp Reorders',
    description:
      'Rounds low-stock recommendations up to supplier carton pack sizes and opens formatted WhatsApp order messages per distributor.',
    wash: 'from-[#EFF6FF]/75 via-[#F5F9FF]/30 to-white',
    iconName: 'MessageCircle',
  },
  {
    title: 'Dead Stock & Expiry Watch',
    description:
      'Surfaces products untouched for 30+ days cleanly alongside 7-day and 14-day batch expiry alerts so no shelf inventory spoils unseen.',
    wash: 'from-[#DCFCE7]/70 via-[#F0FDF4]/30 to-white',
    iconName: 'Clock',
  },
];

export const STORY_SLIDES = [
  {
    store: 'Quick-Tap + Dead Stock Control',
    quote:
      'Instead of typing every small cash item at checkout, shopkeepers tap their Top-25 fast movers in under 60 seconds each night—feeding accurate sales logs while keeping Dead Stock alerts visible.',
    author: 'Evening Store Workflow',
    role: 'Quick-Tap · Voice Input · CSV Import',
  },
  {
    store: 'Tesseract OCR & FEFO Batch Sync',
    quote:
      'Snap a distributor invoice photo to parse line quantities, unit rates, batch numbers, and expiry dates cleanly—syncing FEFO deduction so older stock sells before expiring on the shelf.',
    author: 'Wholesale Receiving Flow',
    role: 'Bill Scanner · Batch # · 14-Day Expiry Alerts',
  },
  {
    store: 'Dynamic Lead Time & WhatsApp Orders',
    quote:
      'When a distributor consistently delivers in 4 days instead of the promised 2, InventIQ increases Safety Stock automatically for that supplier’s items and builds 1-click carton WhatsApp orders.',
    author: 'Automated Restock Flow',
    role: '3-Delivery Rolling Avg · Pack-Size Rounding · wa.me',
  },
];

export const CHAT_FAQS = [
  {
    code: 'Q1',
    question: 'How does InventIQ log daily cash sales without slowing down my counter?',
    answer:
      'Use our Top-25 Quick-Tap grid or speak items aloud in English, Hindi, or Hinglish via built-in voice entry—plus weekly CSV import from Vyapar or Khatabook—to deduct batches in under 60 seconds.',
  },
  {
    code: 'Q2',
    question: 'Can I scan distributor bills for Batch No. and Expiry Dates?',
    answer:
      'Yes. Upload a bill photo or delivery challan into Invoice OCR, review parsed quantities, costs, Batch #, and Expiry Dates, and confirm to update current stock with automatic FEFO batch tracking.',
  },
  {
    code: 'Q3',
    question: 'Do my wholesale distributors need to install an app to receive orders?',
    answer:
      'No app needed on their side. InventIQ groups critical and low-stock SKUs per distributor, rounds quantities to carton pack sizes, and opens a ready-to-send WhatsApp message link.',
  },
  {
    code: 'Q4',
    question: 'How does the Distributor Reliability Scorecard adjust lead times?',
    answer:
      'When deliveries arrive and you log turnaround days, InventIQ averages the last 3 deliveries against promised days to calculate effectiveLeadTime and boost Safety Stock buffers for delayed suppliers.',
  },
  {
    code: 'Q5',
    question: 'How do Dead Stock alerts and password recovery work?',
    answer:
      'Products with no sales over 30+ days are flagged in Dead Stock (with tools to inspect or update recent sales), and all accounts support 6-digit email OTP verification for signups and Forgot Password resets.',
  },
];

export const FOOTER_COLUMNS = [
  {
    title: 'SECTION HUB',
    links: [
      { label: 'Home', href: '#home' },
      { label: 'About', href: '#about' },
      { label: 'Features', href: '#features' },
      { label: 'Modules', href: '#modules' },
      { label: 'Contact', href: '#contact' },
    ],
  },
  {
    title: 'PRODUCT',
    links: [
      { label: 'Quick-Tap & Voice', to: '/register' },
      { label: 'Invoice OCR Scanner', href: '#features' },
      { label: 'Forecast Engine', to: '/dashboard' },
      { label: 'Supplier Scorecard', href: '#modules' },
    ],
  },
  {
    title: 'ACCOUNT & LEGAL',
    links: [
      { label: 'Login', to: '/login' },
      { label: 'Start Free Trial', to: '/register' },
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms of Service', to: '/terms' },
      { label: 'GitHub', external: 'https://github.com/GoelLakshay0511/InventIQ' },
    ],
  },
];
