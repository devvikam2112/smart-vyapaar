import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  LogIn,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { OFFICIAL_TAGLINE, SmartVyapaarLogo } from '@/components/brand/SmartVyapaarLogo';
import {
  ExploreDemoButton,
  HeroQuickExploreForm,
} from '@/components/landing/HeroDemoControls';
import {
  FEATURES,
  LIVE_SAMPLE_CARDS,
  STORE_CATEGORIES,
  WORKFLOW_STEPS,
} from '@/components/landing/LandingData';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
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
            <ExploreDemoButton
              targetPath="/dashboard"
              label="Explore Demo"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-300/40 bg-white/10 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition disabled:opacity-60"
            />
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
        <section className="relative overflow-hidden bg-gradient-to-br from-[#EAFBF1] via-[#F5FCF8] to-white border-b border-emerald-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 border border-emerald-200 px-4 py-1.5 text-xs font-bold text-emerald-800">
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

              <HeroQuickExploreForm />

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <ExploreDemoButton
                  targetPath="/dashboard"
                  label="Explore Interactive Demo"
                  iconClassName="w-4 h-4 text-white"
                  className="inline-flex items-center gap-2 rounded-full bg-[#15803D] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-[#166534] transition disabled:opacity-60"
                />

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
                  Continue with Google
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white p-6 shadow-[0_20px_55px_rgba(11,37,69,0.09)] border border-emerald-100 space-y-5">
                <div className="rounded-2xl bg-gradient-to-br from-[#F7FCF9] to-[#EFF4FA] border border-slate-100 p-5 text-center space-y-3">
                  <div className="flex justify-center">
                    <SmartVyapaarLogo size="lg" showTagline />
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1 text-xs font-bold text-[#0B2545]">
                    <span className="rounded-full bg-white border border-slate-200 px-2.5 py-1">
                      ₹ INR &amp; DD/MM/YYYY
                    </span>
                    <span className="rounded-full bg-white border border-slate-200 px-2.5 py-1">
                      EN • हिन्दी • मराठी
                    </span>
                    <span className="rounded-full bg-white border border-slate-200 px-2.5 py-1">
                      PIN + GSTIN Protected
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
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-[#0B2545]">
                        100% Deterministic + AI Triage
                      </p>
                      <p className="text-xs text-slate-600">
                        Exact expiry &amp; stock math with live demo
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-bold shrink-0">
                    Counter Ready
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="categories" className="py-16 bg-white border-b border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="inline-block rounded-full bg-emerald-100 text-emerald-800 px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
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
                <div
                  key={cat.name}
                  className="rounded-2xl border border-slate-200 bg-[#FAFDFB] p-5 flex items-start gap-4"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-[#0B2545]">{cat.name}</h3>
                    <p className="text-sm text-slate-600 mt-0.5">{cat.subtitle}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 bg-[#F6FBF8] border-b border-emerald-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-block rounded-full bg-emerald-100 text-emerald-800 px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
                  Live Demo Preview
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
                  Inside Shree Ganesh Kirana Sandbox
                </h2>
              </div>
              <ExploreDemoButton
                targetPath="/inventory"
                label="Open Full Inventory"
                iconClassName="w-4 h-4 text-[#15803D]"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#15803D] bg-white px-5 py-2 text-sm font-bold text-[#15803D] hover:bg-emerald-50 transition self-start sm:self-auto"
              />
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {LIVE_SAMPLE_CARDS.map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${card.badgeClass}`}>
                      {card.badge}
                    </span>
                    <h3 className="font-bold text-base text-[#0B2545] leading-snug">{card.title}</h3>
                    <p className="text-xs text-slate-600">{card.meta}</p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex items-baseline justify-between">
                      <span className="text-lg font-extrabold text-[#15803D]">{card.price}</span>
                      <span className="text-xs text-slate-600 font-medium">{card.original}</span>
                    </div>
                    <ExploreDemoButton
                      targetPath={card.href}
                      label={card.cta}
                      iconClassName="w-3.5 h-3.5 text-emerald-300"
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B2545] px-4 py-2 text-xs font-bold text-white hover:bg-[#15803D] transition"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="py-16 lg:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="inline-block rounded-full bg-emerald-100 text-emerald-800 px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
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
                <div key={step.num} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-2.5">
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
                verified store account with GSTIN/PAN check and Security PIN lock.
              </p>
              <div className="flex flex-wrap justify-center gap-3.5 pt-2">
                <ExploreDemoButton
                  targetPath="/dashboard"
                  label="Explore Demo Now"
                  iconClassName="w-4 h-4 text-[#15803D]"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-[#0B2545] hover:bg-emerald-50 transition shadow-md"
                />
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

      <footer className="bg-[#06172E] text-slate-300 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <SmartVyapaarLogo size="sm" inverted showTagline />
            <p className="text-xs text-slate-300 leading-relaxed">
              Smart Business. Better Growth. Empowering India&apos;s local retail shops with
              automated stock triage and hyperlocal marketing.
            </p>
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="font-bold text-white">Platform</p>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li><Link href="/dashboard" className="hover:text-emerald-300">Smart Business Dashboard</Link></li>
              <li><Link href="/inventory" className="hover:text-emerald-300">Inventory Register &amp; Scan</Link></li>
              <li><Link href="/intelligence" className="hover:text-emerald-300">AI Stock Triage &amp; Bundles</Link></li>
              <li><Link href="/promos" className="hover:text-emerald-300">Promo &amp; Poster Studio</Link></li>
            </ul>
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="font-bold text-white">Merchant Access</p>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li><Link href="/signup" className="hover:text-emerald-300">Register Store (GSTIN / PAN)</Link></li>
              <li><Link href="/login" className="hover:text-emerald-300">Merchant Sign In</Link></li>
              <li><Link href="/analytics" className="hover:text-emerald-300">Business Analytics</Link></li>
              <li><Link href="/settings" className="hover:text-emerald-300">Store Profile &amp; Security PIN</Link></li>
              <li><Link href="/privacy" className="hover:text-emerald-300">Privacy Policy</Link></li>
            </ul>
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="font-bold text-white">Supported Languages</p>
            <p className="text-xs text-slate-300">English • हिन्दी (Hindi) • मराठी (Marathi)</p>
            <p className="text-xs text-slate-300 pt-1">Currency: INR (₹) • Date Format: DD/MM/YYYY</p>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-slate-300">
          {OFFICIAL_TAGLINE}
        </div>
      </footer>
    </div>
  );
}
