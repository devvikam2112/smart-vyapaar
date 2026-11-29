# SmartVyapaar — AI-Powered Smart Retail & Hyperlocal Commerce Platform

**Tagline:** *SmartVyapaar – Apna Vyapaar, Ab Aur Bhi Smart!*

SmartVyapaar is a counter-ready SaaS platform built for India's neighborhood kirana stores, pharmacies, bakeries, boutiques, and general stores. It transforms daily stock registers into automated 3-bucket triage (**Urgent Clearance**, **Restock Alerts**, **Smart Bundling**), interactive **AI Vyapaar Chat**, and ready-to-share **English / हिन्दी / मराठी** WhatsApp campaigns with printable counter posters and Google Maps directions.

---

## Core Capabilities

1. **Inventory Input & Strict Validation (`/inventory`)**
   - Single-item modal, bulk text/CSV paste, Gemini Vision bill/label scanner (`/api/inventory/scan`), formula-safe CSV export, and Google Sheets export.
   - Client + server Zod validation rejects negative quantities/prices, impossible calendar dates (`30/02/2026`), and strips XSS/HTML/CSV formula injection payloads.
2. **Deterministic + AI Stock Triage (`/intelligence`)**
   - Exact math calculates expiry countdowns, low-stock reorder quantities, discount recovery values, and overstock ceilings.
   - Server-side Google Gemini (`@google/genai`) enhances clearance actions and smart product bundles with strict Zod schema validation and automatic deterministic fallback.
3. **Hyperlocal Promo & Counter Poster Studio (`/promos`)**
   - Multilingual (**English, हिन्दी, मराठी**) & 6-tone WhatsApp broadcasts with integrated **Google Maps "Visit Shop"** directions link.
   - **Own Bundle** builder lets shopkeepers combine any 2–6 products, save custom deals, and generate high-res **PNG / Printable Counter Posters** across 3 retail themes.
4. **Live Inventory-Aware AI Vyapaar Assistant (`/api/chat`)**
   - Multi-turn conversational assistant grounded directly in the merchant's live inventory, expiry risks, restock budgets, and bundling opportunities across EN/HI/MR.
5. **Authentication, Business Verification & Tenant Isolation**
   - **Explore Demo** sandbox (`demo__*`), **Store Email/Password** (`/signup`, `/login`) with `scrypt` password hashing + **GSTIN Mod-36 checksum & PAN verification** (`/api/verify/tax-id`), and genuine **Google OAuth 2.0** (`/api/auth/google`).
   - Strict tenant separation ensures demo data never mixes with real merchant records.

---

## Quick Local Start

```bash
cp .env.example .env.local   # Optional for local demo; add keys for live Gemini/Google OAuth
npm install
npm run dev
```

Open `http://localhost:3000` and click **Explore Demo** or register a store account.

## Verification & Testing

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

## Cloud Run Deployment Readiness

SmartVyapaar uses Next.js `output: 'standalone'` with a multi-stage `Dockerfile` listening on `PORT=8080`. Configure `SESSION_SECRET`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `NEXT_PUBLIC_APP_URL` as Cloud Run environment variables.
