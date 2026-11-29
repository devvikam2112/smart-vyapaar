# SmartVyapaar — AI-Powered Inventory Intelligence & Hyperlocal Commerce Assistant

**Tagline:** *SmartVyapaar – Apna Vyapaar, Ab Aur Bhi Smart!*  
**Live Demo:** https://the-smart-vyapaar.vercel.app/  
**Repository:** https://github.com/devvikam2112/smart-vyapaar.git

---

## 1. The Retail Problem We Solve

Independent Indian retailers—kirana stores, medical pharmacies, bakeries, boutiques, and general provision stores—lose substantial working capital every week to two preventable bottlenecks:

1. **Silent Shelf Expiry & Overstocking:** Perishable batches (dairy, bread, packaged snacks) expire unnoticed until stock must be written off at a 100% loss, while over-ordered slow movers lock up cash.
2. **Stockouts & Zero Marketing Bandwidth:** Fast-moving daily staples run out without structured supplier reorder quantities, and small shopkeepers rarely have time to design localized promotional copy, festive discounts, or counter posters in English, Hindi, and Marathi.

**SmartVyapaar** turns daily register entries into deterministic **3-bucket stock triage**, grounded **AI store advice**, and 1-click multilingual **WhatsApp broadcasts + printable counter posters**.

---

## 2. How Each Core Requirement Is Addressed

| Requirement | SmartVyapaar Implementation | Key Modules |
|---|---|---|
| **1. Strict Inventory Input & Validation** | Add stock via structured modal form, bulk CSV/TSV/pipe paste (capped at 150 rows / 50 KB), GST/PAN verified merchant onboarding, 1-click **Counter Sale (`−1`, `−5`, `−N`) & Restock (`+5`)**, formula-safe CSV export, or Gemini Vision bill scanning. Rejects negative/NaN values, empty names, impossible calendar dates (`29/02/2026`, `31/04/2026`), oversized payloads (`413`), XSS/HTML tags, and prompt-injection delimiters (`<user_input>`). | [`validation/inventory.ts`](src/lib/validation/inventory.ts), [`security/sanitize.ts`](src/lib/security/sanitize.ts), [`api/inventory/`](src/app/api/inventory/route.ts) |
| **2. Deterministic + AI Stock Triage (3 Exact Buckets)** | Pure mathematical triage classifies inventory into **(1) Urgent Clearance** (expired, 0–14 day expiry windows, overstock, slow-moving rate), **(2) Restock Alerts** (at or below safety floor with target reorder qty & INR estimate), and **(3) Smart Bundling** (pairing excess/near-expiry items with fast movers + **Own Bundle** custom builder). Server-side Gemini AI enriches recommendations via strict Zod schemas and <8.5s `AbortController` timeouts. | [`triage/engine.ts`](src/lib/triage/engine.ts), [`ai/gemini.ts`](src/lib/ai/gemini.ts), [`ai/client.ts`](src/lib/ai/client.ts) |
| **3. Hyperlocal Promo & Counter Poster Studio** | Generates editable **WhatsApp Broadcasts**, **Product Ad Copy**, **Clearance Alerts**, **Bundle Promos**, **Short Captions**, and downloadable/printable **Counter Signboard PNGs** (Dukaan / Festive / Minimal themes) across **4 tones** (`friendly`, `urgent`, `festive`, `formal`) and **3 languages** (`English`, `हिन्दी`, `मराठी`), with one-click **Copy**, WhatsApp share links, and **Google Maps Store Directions**. | [`ai/fallback.ts`](src/lib/ai/fallback.ts), [`CounterPosterPreview.tsx`](src/components/promos/CounterPosterPreview.tsx), [`api/promos/`](src/app/api/promos/route.ts) |
| **4. Graceful AI Fallback, Security & Accessibility** | Whenever `GEMINI_API_KEY` is absent, times out, or returns invalid JSON, deterministic retail rules & localized promo templates take over seamlessly with clear badges and zero crashes. All AI calls execute strictly server-side with rate limiting, `HttpOnly` AES-256-GCM + HMAC-SHA256 sessions, **Counter Security PIN Lock** (`scrypt` 4–6 digit PIN + 15-min signed unlock cookie + `/api/auth/pin` brute-force lock), CSP/HSTS headers, and WCAG 2.1 AA compliance (`#main-content`, focus traps, >=4.5:1 contrast, `prefers-reduced-motion`, 360px responsive shell). | [`auth/session.ts`](src/lib/auth/session.ts), [`api/auth/pin`](src/app/api/auth/pin/route.ts), [`PinLockOverlay.tsx`](src/components/layout/PinLockOverlay.tsx), [`next.config.ts`](next.config.ts) |

---

## 3. Modular System Architecture

```
Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS)
│
├── src/app/                   # SSR Landing + Modular App Routes & REST API
│   ├── page.tsx               # SSR public landing + compact client HeroDemoControls island
│   ├── dashboard/, inventory/, intelligence/, promos/, analytics/, settings/
│   └── api/                   # Server-only REST endpoints (rate-limited & Zod-validated)
│       ├── auth/              # Demo sandbox, Local scrypt login/signup, Counter PIN lock, Google OAuth
│       ├── inventory/         # Unified GET (items + triage + PIN), Counter PATCH, Bulk, Sample Seed, Scan, CSV
│       ├── intelligence/      # Deterministic + Gemini 3-bucket triage
│       ├── promos/, bundles/  # Multilingual Promo Studio & Custom Bundle CRUD
│       ├── chat/              # Multi-turn Vyapaar AI Advisor
│       └── sheets/, verify/   # Google Sheets export + GSTIN Mod-36 / PAN validation
│
├── src/lib/
│   ├── ai/                    # client.ts (AbortController + cache), prompts.ts, fallback.ts, gemini.ts, chat.ts, chatLocal.ts
│   ├── db/                    # repository.ts + authRepository.ts, notificationService.ts, localStore.ts (mtime cache), blobStore.ts, firestoreStore.ts
│   ├── i18n/                  # Lazy loadLocaleStrings() splitting en.ts / hi.ts / mr.ts chunks
│   ├── security/              # sanitize.ts (XSS/CSV/prompt-injection) & rateLimit.ts (LRU/TTL rightmost IP)
│   ├── triage/                # Deterministic math engine (expiry, restock, overstock, bundles, analytics)
│   └── validation/            # Zod v4 schemas, CSV parser/exporter, GSTIN/PAN verification
│
└── tests/                     # Vitest unit, mocked AI integration & WCAG AA audit suites
```

---

## 4. Local Setup & Environment Variables

### Quick Start

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`:
- Click **Explore Demo Now** on the homepage to inspect a pre-loaded kirana sandbox (`demo__`) with one click.
- Or register/sign in and click **Load Sample Store Data** inside `/dashboard` or `/inventory` to populate curated products immediately.

### Environment Variables Reference

| Variable | Required | Scope | Purpose |
|---|:---:|---|---|
| `SESSION_SECRET` | Yes (Prod) | Server | 32+ char key for HMAC-SHA256 session cookies & AES-256-GCM token encryption |
| `NEXT_PUBLIC_APP_URL` | Yes | Client/Server | Canonical origin for OAuth callbacks and `Secure` cookie detection |
| `GEMINI_API_KEY` | Optional | Server | Enables live Google Gemini triage, Vision bill OCR, Chat, and localized Promo generation (falls back cleanly if unset) |
| `GEMINI_MODEL` | Optional | Server | Primary Gemini model (defaults to `gemini-flash-lite-latest` with fast failover) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional | Server | Enables genuine Google OAuth 2.0 sign-in & minimal-scope Google Sheets export |
| `BLOB_READ_WRITE_TOKEN` / `BLOB_STORE_ID` | Optional | Server | Enables Vercel Private Blob tenant persistence across serverless invocations |
| `FIREBASE_PROJECT_ID` / `CLIENT_EMAIL` / `PRIVATE_KEY` | Optional | Server | Optional Firestore persistence for Google merchant tenants |
| `SMARTVYAPAAR_DATA_DIR` | Optional | Server/Tests | Overrides JSON file persistence directory (used to isolate tests in `os.tmpdir()`) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional | Client | Enables optional embedded Maps preview alongside generated Maps links |

---

## 5. Verification, Security & Test Coverage Summary

Run full verification anytime:

```bash
npm run typecheck      # TypeScript strict check
npm run lint           # ESLint (Next 16 flat config, 0 errors/warnings)
npm run test           # Vitest unit + integration + accessibility test suites
npm run test:coverage  # V8 line/statement/branch/function coverage report
npm run build          # Next.js 16 production build
npm audit --omit=dev   # Zero production vulnerabilities
```

### Observed Test & Coverage Results

- **Test Suite:** **11 test files, 50/50 tests passing** (`vitest run --coverage`)
  - **Unit Tests:** Indian date/currency parsing including leap-year edge cases (`29/02/2024` vs `29/02/2026`), negative/absurd bounds & bulk row caps, XSS/CSV/prompt-injection sanitization, scrypt auth & GSTIN/PAN verification, 3-bucket triage & overlap-safe KPIs, all 4 promo tones across EN/HI/MR, dynamic `loadLocaleStrings()` lazy locale loading, `mtimeMs` snapshot cache isolation, rate limiter eviction & rightmost IP extraction, and full-repo WCAG 2.1 AA contrast + focus-trap checks (`InventoryFormModal`, `CounterSaleModal`, `PinLockOverlay`).
  - **Integration Tests:** End-to-end API route lifecycle, unified `GET /api/inventory` triage delivery, full Counter Security PIN lifecycle (`set` / `lock` / invalid `401` / unlock / `remove` / brute-force `429`), Sign-Out cookie revocation & fresh Sign-In `requiresPin` + redacted `GET /api/inventory` + `423 Locked` API guard enforcement, isolated demo/local tenants, mocked `@google/genai` success + malformed JSON recovery + Vision scan fallback, bundles CRUD, merchant preferences, CSV export, `413` oversized payload protection, and `429` burst rate limiting.
- **V8 Coverage Highlights (`src/lib` & `src/app/api`):**
  - `src/lib/triage/engine.ts`: **96.59% lines** (`100%` functions)
  - `src/lib/auth/apiGuard.ts`: **92.85% lines** (`100%` functions)
  - `src/lib/format/indian.ts`: **100% lines** (`100%` functions)
  - `src/lib/security/sanitize.ts`: **100% lines** (`100%` functions)
  - `src/lib/ai/fallback.ts`, `prompts.ts` & `db/notificationService.ts`: **100% lines** (`100%` functions)
  - `src/lib/ai/gemini.ts`: **92.15% lines** (`92.85%` functions)
  - `src/lib/validation/inventory.ts` & `taxId.ts`: **89.32%** / **93.02% lines**
  - Overall tracked API + core engine coverage: **74.9% lines** (**81.32% functions**, **72.62% statements**)
