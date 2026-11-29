import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { OFFICIAL_TAGLINE, SmartVyapaarLogo } from '@/components/brand/SmartVyapaarLogo';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#F5FCF8] text-slate-900">
      <header className="bg-gradient-to-r from-[#0B2545] via-[#0B2E4B] to-[#114B36] text-white border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="rounded-lg">
            <SmartVyapaarLogo size="sm" inverted />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to Home
          </Link>
        </div>
      </header>

      <main id="main-content" className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <article className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-2.5 text-[#15803D]">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            <span className="text-xs font-bold uppercase tracking-wider">Privacy &amp; Data Security</span>
          </div>

          <div className="space-y-2 border-b border-slate-100 pb-5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
              SmartVyapaar Privacy Policy
            </h1>
            <p className="text-sm text-slate-600">{OFFICIAL_TAGLINE}</p>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B2545]">1. Information We Collect</h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              When you register a store account or choose <strong>Continue with Google</strong>,
              SmartVyapaar receives only your basic account identifiers (name, email address, and
              account ID) strictly to authenticate your session and isolate your shop inventory from
              other stores and demo accounts.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B2545]">2. Optional Google Sheets Integration</h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              If you explicitly choose to connect Google Sheets from Store Settings or Inventory,
              SmartVyapaar uses your authorized OAuth token solely to export your inventory table and
              valuations into a spreadsheet in your own Google Drive. We never read unrelated Drive
              files or sell merchant inventory data.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B2545]">3. Store Data Isolation &amp; Demo Mode</h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              Explore Demo sessions run inside an isolated sample sandbox (`demo__`) separate from
              verified merchant accounts (`local__` and `google__`). Local store passwords are
              hashed using Node.js `scrypt`, and session cookies are HMAC-signed and HTTP-only.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B2545]">4. Contact &amp; Data Deletion</h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              For privacy questions or workspace removal requests, contact the project maintainer at{' '}
              <a
                href="mailto:prabhavikam@gmail.com"
                className="font-semibold text-[#15803D] hover:underline"
              >
                prabhavikam@gmail.com
              </a>
              .
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
