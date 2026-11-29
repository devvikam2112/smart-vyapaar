'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  FileSpreadsheet,
  FlaskConical,
  Languages,
  Layers,
  LogIn,
  Megaphone,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { OFFICIAL_TAGLINE, SmartVyapaarLogo } from '@/components/brand/SmartVyapaarLogo';

const STORE_CATEGORIES = [
  { name: 'Kirana & Grocery', subtitle: 'Daily staples, oil, dairy & packaged foods' },
  { name: 'Medical & Pharmacy', subtitle: 'Batch expiry tracking & critical stock alerts' },
  { name: 'Bakery & Dairy', subtitle: 'Same-day shelf clearance & breakfast combos' },
  { name: 'Clothing & Boutique', subtitle: 'Overstock festive bundles & seasonal offers' },
  { name: 'General & Provision', subtitle: 'Multi-category registers & GST/PAN checks' },
  { name: 'Stationery & Books', subtitle: 'School-season bundles & supplier restocking' },
];

const LIVE_SAMPLE_CARDS = [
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
    badgeClass: 'bg-emerald-50 text-[#15803D] border-emerald-200',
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
    original: '6 Marketing Tones',
    cta: 'Open Promo Studio',
    href: '/promos',
  },
];

const WORKFLOW_STEPS = [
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
    title: 'Sync to Google Sheets & CSV',
    body: 'Export clean INR valuations and expiry statuses anytime with strict merchant data isolation.',
  },
];

const FEATURES = [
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
    title: 'GST/PAN Check & Sheets Backup',
    description:
      'Verify business GSTIN (Mod-36 checksum) or PAN and export formatted registers to Google Sheets.',
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [launchingDemo, setLaunchingDemo] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [demoError, setDemoError] = useState<string | null>(null);

  async function launchDemoAndGo(targetPath = '/dashboard') {
    setLaunchingDemo(true);
    setDemoError(null);
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: false }),
      });
      if (!res.ok) {
        setDemoError('Could not launch demo workspace. Please try again.');
        return;
      }
      router.push(targetPath);
    } catch {
      setDemoError('Network error while launching demo workspace.');
    } finally {
      setLaunchingDemo(false);
    }
  }

  function handleQuickExplore(e: React.FormEvent) {
    e.preventDefault();
    const q = quickQuery.toLowerCase();
    if (/(promo|poster|whatsapp|bundle|combo|hindi|marathi)/i.test(q)) {
      void launchDemoAndGo('/promos');
    } else if (/(expir|triage|restock|alert|clear)/i.test(q)) {
      void launchDemoAndGo('/intelligence');
    } else if (/(analytics|chart|valuation)/i.test(q)) {
      void launchDemoAndGo('/analytics');
    } else {
      void launchDemoAndGo('/inventory');
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Rich Deep Navy-to-Emerald Top Header */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-[#0B2545] via-[#0B2E4B] to-[#114B36] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <SmartVyapaarLogo size="sm" inverted />

          <nav
            aria-label="Landing Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-100"
          >
            <a href="#categories" className="hover:text-emerald-300 transition">
              Categories
            </a>
            <a href="#features" className="hover:text-emerald-300 transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-emerald-300 transition">
              How It Works
            </a>
            <Link href="/login" className="inline-flex items-center gap-1.5 hover:text-emerald-300 transition">
              <LogIn className="w-4 h-4" aria-hidden="true" />
              Login
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void launchDemoAndGo('/dashboard')}
              disabled={launchingDemo}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-300/40 bg-white/10 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition disabled:opacity-60"
            >
              <FlaskConical className="w-4 h-4 text-emerald-300" aria-hidden="true" />
              {launchingDemo ? 'Opening...' : 'Explore Demo'}
            </button>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-[#0B2545] hover:bg-emerald-50 transition shadow-sm"
            >
              Get Started <ArrowRight className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* 1. Airy Mint-to-White Editorial SaaS Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#EAFBF1] via-[#F5FCF8] to-white border-b border-emerald-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 border border-emerald-200 px-4 py-1.5 text-xs font-bold text-[#15803D]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{OFFICIAL_TAGLINE}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.08] text-[#0B2545]">
                Smart Stock Triage,
                <span className="block text-[#15803D]">Faster Local Sales.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                Built for India&apos;s kirana stores, pharmacies, bakeries, and local boutiques.
                Catch near-expiry batches early, prevent daily stockouts, and broadcast ready
                WhatsApp offers in English, हिन्दी, or मराठी.
              </p>

              {/* Interactive Pill Quick-Try Search Bar */}
              <form
                onSubmit={handleQuickExplore}
                className="max-w-xl rounded-full bg-white border-2 border-emerald-200 p-1.5 pl-4 shadow-md flex items-center gap-2 focus-within:border-[#15803D] transition"
              >
                <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <label htmlFor="hero-quick-search" className="sr-only">
                  Search a retail workflow or sample inventory flow
                </label>
                <input
                  id="hero-quick-search"
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Try: expiring milk, restock alerts, Hindi WhatsApp promo..."
                  className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none min-w-0"
                />
                <button
                  type="submit"
                  disabled={launchingDemo}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#166534] transition shrink-0"
                >
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  Explore
                </button>
              </form>

              {demoError && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-sm text-red-800"
                >
                  {demoError}
                </p>
              )}

              {/* Clean Pill Action Buttons (all with crisp visible borders) */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void launchDemoAndGo('/dashboard')}
                  disabled={launchingDemo}
                  className="inline-flex items-center gap-2 rounded-full bg-[#15803D] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-[#166534] transition disabled:opacity-60"
                >
                  <FlaskConical className="w-4 h-4" aria-hidden="true" />
                  {launchingDemo ? 'Launching Demo...' : 'Explore Interactive Demo'}
                </button>

                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-full border-2 border-[#0B2545] bg-white px-6 py-2.5 text-sm font-bold text-[#0B2545] hover:bg-slate-50 transition"
                >
                  <Store className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  Register Store / Login
                </Link>

                <a
                  href="/api/auth/google"
                  className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition shadow-sm"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  Continue with Google
                </a>
              </div>
            </div>

            {/* Elevated Pure-White Showcase Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white p-6 shadow-[0_20px_55px_rgba(11,37,69,0.09)] border border-emerald-100 space-y-5">
                <div className="rounded-2xl bg-gradient-to-br from-[#F7FCF9] to-[#EFF4FA] border border-slate-100 p-5 text-center space-y-3">
                  <div className="flex justify-center">
                    <SmartVyapaarLogo size="lg" showTagline />
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1 text-[11px] font-bold text-[#0B2545]">
                    <span className="rounded-full bg-white border border-slate-200 px-2.5 py-1">
                      ₹ INR &amp; DD/MM/YYYY
                    </span>
                    <span className="rounded-full bg-white border border-slate-200 px-2.5 py-1">
                      EN • हिन्दी • मराठी
                    </span>
                    <span className="rounded-full bg-white border border-slate-200 px-2.5 py-1">
                      GSTIN / PAN Verified
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="font-bold text-red-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
                      Britannia Bread (1d left)
                    </span>
                    <span className="font-extrabold text-red-700">35% Flash Offer</span>
                  </div>
                  <div className="rounded-xl border border-amber-100 bg-amber-50/70 px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-950 flex items-center gap-1.5">
                      <TrendingDown className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                      Tata Salt 1kg (3 left)
                    </span>
                    <span className="font-extrabold text-amber-900">Reorder +42</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#15803D] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-[#0B2545]">
                        100% Deterministic + AI Triage
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Exact expiry &amp; stock math with live demo
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-100 text-[#15803D] px-3 py-1 text-[11px] font-bold shrink-0">
                    Counter Ready
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Store Categories Grid */}
        <section id="categories" className="py-16 bg-white border-b border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="inline-block rounded-full bg-emerald-100 text-[#15803D] px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
                Indian Retail Categories
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
                Built for Every Neighborhood Store Counter
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Tailored workflows for daily-need retailers managing perishables, fast movers, and
                seasonal stock.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {STORE_CATEGORIES.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => void launchDemoAndGo('/dashboard')}
                  className="text-left rounded-2xl border border-slate-200 bg-[#FAFDFB] hover:bg-white hover:border-emerald-300 hover:shadow-md p-5 transition flex items-start gap-4"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 text-[#15803D] flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-[#0B2545]">{cat.name}</h3>
                    <p className="text-sm text-slate-600 mt-0.5">{cat.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Live Sample Store Showcase */}
        <section className="py-16 bg-[#F6FBF8] border-b border-emerald-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-block rounded-full bg-emerald-100 text-[#15803D] px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
                  Live Demo Preview
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
                  Inside Shree Ganesh Kirana Sandbox
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void launchDemoAndGo('/inventory')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#15803D] bg-white px-5 py-2 text-sm font-bold text-[#15803D] hover:bg-emerald-50 transition self-start sm:self-auto"
              >
                Open Full Inventory <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {LIVE_SAMPLE_CARDS.map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${card.badgeClass}`}
                    >
                      {card.badge}
                    </span>
                    <h3 className="font-bold text-base text-[#0B2545] leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-xs text-slate-600">{card.meta}</p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex items-baseline justify-between">
                      <span className="text-lg font-extrabold text-[#15803D]">{card.price}</span>
                      <span className="text-xs text-slate-500 font-medium">{card.original}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void launchDemoAndGo(card.href)}
                      className="w-full rounded-xl bg-[#0B2545] px-4 py-2 text-xs font-bold text-white hover:bg-[#15803D] transition"
                    >
                      {card.cta}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Platform Capabilities */}
        <section id="features" className="py-16 lg:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="inline-block rounded-full bg-emerald-100 text-[#15803D] px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
                Platform Capabilities
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0B2545]">
                Everything a Busy Counter Needs, Zero Complexity
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <article
                    key={feat.title}
                    className="rounded-2xl border border-slate-200 p-6 bg-white hover:border-emerald-300 hover:shadow-md transition space-y-3"
                  >
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#15803D]">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold text-[#0B2545]">{feat.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{feat.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. 6-Step Workflow */}
        <section id="how-it-works" className="py-16 bg-[#EFF4FA] border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="inline-block rounded-full bg-white border border-slate-300 text-[#0B2545] px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
                End-to-End Flow
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
                How SmartVyapaar Operates
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-2.5"
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#15803D] text-white font-mono text-xs font-bold">
                    {step.num}
                  </span>
                  <h3 className="text-base font-bold text-[#0B2545]">{step.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Merchant Benefits + Premium CTA Banner */}
        <section id="benefits" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="grid md:grid-cols-3 gap-6">
              <div className="rounded-2xl border border-slate-200 p-6 space-y-2">
                <TrendingUp className="w-6 h-6 text-[#15803D]" aria-hidden="true" />
                <h3 className="font-bold text-lg text-[#0B2545]">Recover Shelf Cash</h3>
                <p className="text-sm text-slate-600">
                  Convert near-expiry and excess stock into fast local sales before write-offs happen.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-6 space-y-2">
                <Megaphone className="w-6 h-6 text-[#15803D]" aria-hidden="true" />
                <h3 className="font-bold text-lg text-[#0B2545]">Zero-Effort Marketing</h3>
                <p className="text-sm text-slate-600">
                  Ready WhatsApp broadcasts with Google Maps links and PNG counter posters in 3 languages.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-6 space-y-2">
                <BarChart3 className="w-6 h-6 text-[#15803D]" aria-hidden="true" />
                <h3 className="font-bold text-lg text-[#0B2545]">Honest Live Analytics</h3>
                <p className="text-sm text-slate-600">
                  100% live ₹ valuation, expiry horizon breakdown, and isolated private merchant workspaces.
                </p>
              </div>
            </div>

            <div className="rounded-3xl bg-gradient-to-r from-[#0B2545] via-[#0B324B] to-[#15803D] text-white p-8 sm:p-12 text-center space-y-5 shadow-xl">
              <h2 className="text-2xl sm:text-4xl font-extrabold">
                Make Your Neighborhood Store Smarter Today
              </h2>
              <p className="text-sm sm:text-base text-slate-100 max-w-2xl mx-auto">
                Explore the pre-loaded Kirana Demo Store immediately—no sign-up needed—or create a
                verified store account with GSTIN/PAN check.
              </p>
              <div className="flex flex-wrap justify-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => void launchDemoAndGo('/dashboard')}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-[#0B2545] hover:bg-emerald-50 transition shadow-md"
                >
                  <FlaskConical className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  Explore Demo Now
                </button>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-full border-2 border-white bg-transparent px-7 py-3 text-sm font-bold text-white hover:bg-white/10 transition"
                >
                  Sign In to Portal
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean 4-Column Footer */}
      <footer className="bg-[#06172E] text-slate-300 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <SmartVyapaarLogo size="sm" inverted showTagline />
            <p className="text-xs text-slate-400 leading-relaxed">
              Smart Business. Better Growth. Empowering India&apos;s local retail shops with
              automated stock triage and hyperlocal marketing.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="font-bold text-white">Platform</p>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li>
                <Link href="/dashboard" className="hover:text-emerald-300">
                  Smart Business Dashboard
                </Link>
              </li>
              <li>
                <Link href="/inventory" className="hover:text-emerald-300">
                  Inventory Register &amp; Scan
                </Link>
              </li>
              <li>
                <Link href="/intelligence" className="hover:text-emerald-300">
                  AI Stock Triage &amp; Bundles
                </Link>
              </li>
              <li>
                <Link href="/promos" className="hover:text-emerald-300">
                  Promo &amp; Poster Studio
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="font-bold text-white">Merchant Access</p>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li>
                <Link href="/signup" className="hover:text-emerald-300">
                  Register Store (GSTIN / PAN)
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-emerald-300">
                  Merchant Sign In
                </Link>
              </li>
              <li>
                <Link href="/analytics" className="hover:text-emerald-300">
                  Business Analytics
                </Link>
              </li>
              <li>
                <Link href="/settings" className="hover:text-emerald-300">
                  Store Profile &amp; Sheets
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-emerald-300">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="font-bold text-white">Supported Languages</p>
            <p className="text-xs text-slate-300">English • हिन्दी (Hindi) • मराठी (Marathi)</p>
            <p className="text-xs text-slate-400 pt-1">
              Currency: INR (₹) • Date Format: DD/MM/YYYY
            </p>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
          {OFFICIAL_TAGLINE}
        </div>
      </footer>
    </div>
  );
}
