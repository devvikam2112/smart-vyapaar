import {
  Bot,
  FileSpreadsheet,
  Languages,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export const STORE_CATEGORIES = [
  { name: 'Kirana & Grocery', subtitle: 'Daily staples, oil, dairy & packaged foods' },
  { name: 'Medical & Pharmacy', subtitle: 'Batch expiry tracking & critical stock alerts' },
  { name: 'Bakery & Dairy', subtitle: 'Same-day shelf clearance & breakfast combos' },
  { name: 'Clothing & Boutique', subtitle: 'Overstock festive bundles & seasonal offers' },
  { name: 'General & Provision', subtitle: 'Multi-category registers & GST/PAN checks' },
  { name: 'Stationery & Books', subtitle: 'School-season bundles & supplier restocking' },
];

export const LIVE_SAMPLE_CARDS = [
  {
    badge: 'Urgent Clearance',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    title: 'Amul Taaza Toned Milk (500 ml)',
    meta: '28 units • Expires in 2 days',
    price: '₹18.20',
    original: '₹28.00',
    cta: 'Launch 35% Promo',
    href: '/promos',
  },
  {
    badge: 'Restock Alert',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    title: 'Tata Salt Iodized (1 kg)',
    meta: 'Only 3 left (Min threshold: 15)',
    price: '+42 units',
    original: 'Est. ₹1,176',
    cta: 'View Reorder Plan',
    href: '/intelligence',
  },
  {
    badge: 'Smart Bundle',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    title: 'Haldiram Bhujia + Real Juice Combo',
    meta: 'Pairs overstock snacks with beverages',
    price: '₹208',
    original: 'MRP ₹245',
    cta: 'Customize Bundle',
    href: '/promos',
  },
  {
    badge: 'Hyperlocal Promo',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    title: 'WhatsApp + Counter Poster (हिन्दी / मराठी)',
    meta: 'Includes Google Maps store directions',
    price: 'PNG + Print',
    original: '4 Marketing Tones',
    cta: 'Open Promo Studio',
    href: '/promos',
  },
];

export const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Register or Launch Demo',
    body: 'Sign in with Email + GSTIN/PAN check, Google Sign-In, or click Explore Demo with zero setup.',
  },
  {
    num: '02',
    title: 'Input, Paste, or Scan Stock',
    body: 'Add items via form, CSV upload, bulk paste, or bill photo scan with strict negative & date checks.',
  },
  {
    num: '03',
    title: 'Deterministic 3-Bucket Triage',
    body: 'Exact math flags Urgent Clearance, Restock Alerts, and Smart Bundling without LLM guesswork.',
  },
  {
    num: '04',
    title: 'Ask Vyapaar AI Advisor',
    body: 'Chat in English, Hindi, or Marathi for live shelf counts, sales plans, and pricing advice.',
  },
  {
    num: '05',
    title: 'WhatsApp + Counter Posters',
    body: 'Share localized offers with Google Maps shop pins and download high-res counter posters.',
  },
  {
    num: '06',
    title: 'Sync to Google Sheets & PIN Lock',
    body: 'Export clean INR valuations, lock counters with a 4–6 digit PIN, and isolate merchant workspaces.',
  },
];

export const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Strict Register & Bill Validation',
    description:
      'Rejects negative prices/stock, catches malformed Indian dates (DD/MM/YYYY), and neutralizes CSV/XSS injection.',
  },
  {
    icon: Sparkles,
    title: 'AI-Driven Stock Triage',
    description:
      'Separates exact expiry & threshold calculations from Gemini contextual intelligence for reliable store decisions.',
  },
  {
    icon: Languages,
    title: 'EN / हिन्दी / मराठी Studio',
    description:
      'Switch the entire interface and promotional generator seamlessly across English, Hindi, and Marathi.',
  },
  {
    icon: Layers,
    title: 'Own Bundle Builder',
    description:
      'Combine any 2–6 products from your shop into custom discounted combos with instant savings previews.',
  },
  {
    icon: Bot,
    title: 'Live Vyapaar AI Chat',
    description:
      'Multi-turn conversational advisor grounded directly in your live store register, budgets, and triage alerts.',
  },
  {
    icon: FileSpreadsheet,
    title: 'GST/PAN Check, PIN & Sheets',
    description:
      'Verify business GSTIN (Mod-36 checksum) or PAN, protect shared counters with a Security PIN, and export to Google Sheets.',
  },
];
