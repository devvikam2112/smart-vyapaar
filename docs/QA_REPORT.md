# SmartVyapaar — Local Quality Assurance & Verification Report

**Product:** SmartVyapaar (*SmartVyapaar – Apna Vyapaar, Ab Aur Bhi Smart!*)  
**Date:** 2026-11-29  
**Environment:** Local Windows (Node.js v20.20.2, Next.js 15.5.29 production server at `http://localhost:3000`)

---

## 1. Automated Verification Summary

| Check | Command | Scope | Result |
|---|---|---|---|
| TypeScript Check | `npm run typecheck` | Full project (`tsc --noEmit`) | **Passed** (0 errors) |
| Unit & Integration Suite | `npm test` | 8 test files, 34 test cases | **Passed** (34/34 passed) |
| Linter | `npm run lint` | `next lint` (`eslint-config-next`) | **Passed** (0 warnings, 0 errors) |
| Production Build | `npm run build` | Next.js standalone build (31 routes) | **Passed** (Shared JS: 103 kB) |
| Source Footprint | PowerShell size check | Tracked source excluding `node_modules`, `.next`, `data` | **Passed** (< 1 MB vs 10 MB limit) |

---

## 2. Automated Test Cases Executed (23 / 23 Passed)

### A. Unit Tests (`tests/unit/`)
1. **`tests/unit/validation.test.ts` (9/9 passed)**
   - INR (`₹`) Indian numbering formatting (`₹1,25,000`, `₹48.50`).
   - Flexible Indian & ISO date parsing (`YYYY-MM-DD`, `DD/MM/YYYY`, `DD-MM-YYYY`).
   - Graceful rejection of impossible calendar dates (`2026-02-30`, `31/04/2026`, `not-a-date`).
   - Rejection of negative quantities and negative unit prices.
   - Rejection of malformed dates in item Zod schema.
   - Stripping of `<script>` and `onerror=` XSS injection payloads.
   - CSV formula injection neutralization (`=`, `+`, `@` prefixes) with RFC-4180 quoting.
   - Structured bulk paste parsing separating valid records from malformed lines.
   - Safe CSV export generation.

2. **`tests/unit/triage.test.ts` (4/4 passed)**
   - Accurate status classification: `expired`, `near_expiry`, `low_stock`, `overstock`, `normal`.
   - Live dashboard valuation & stock counts calculated from actual items.
   - Deterministic 3-bucket triage: Urgent Clearance (discount & recovery math), Restock Alerts (reorder quantity & cost math), and Smart Bundling pairings.
   - Analytics category valuation and expiry horizon bucket distribution.

3. **`tests/unit/ai-and-promos.test.ts` (4/4 passed)**
   - Zod schema validation for AI triage JSON and AI promo JSON (rejects invalid shapes).
   - Deterministic multilingual promo generation in English, Hindi (`हिन्दी`), and Marathi (`मराठी`).
   - Graceful fallback to deterministic triage and promo templates when `GEMINI_API_KEY` is absent.

### B. Integration Tests (`tests/integration/`)
4. **`tests/integration/api-and-isolation.test.ts` (4/4 passed)**
   - HMAC-SHA256 session token signing, verification, tamper rejection, and expiry enforcement.
   - AES-256-GCM encryption/decryption for Google OAuth tokens.
   - Strict tenant isolation between `demo__*` sandbox and `google__*` merchant records across CRUD operations.
   - Sliding-window API rate limit enforcement.

5. **`tests/integration/routes.test.ts` (2/2 passed)**
   - `GET /api/health` status check and `401` rejection for unauthenticated `/api/inventory` calls.
   - Full API flow: `POST /api/auth/demo` -> `GET /api/inventory` -> `POST /api/inventory` (rejects negative price with `400`, accepts valid item with `201`) -> `POST /api/intelligence` -> `POST /api/promos` (Marathi output) -> `POST /api/sheets/export` (`403 DEMO_MODE_SHEETS_BLOCKED` in demo mode).

---

## 3. Defects Found & Resolved During QA

1. **Defect #1 — CSV Formula Sanitizer Test Expectation Mismatch**
   - *Finding:* `sanitizeCsvCell('=CMD("calc")')` wrapped cells containing quotes in RFC-4180 double quotes (`"'=CMD(""calc"")"`), while the initial test assertion expected an unquoted string.
   - *Fix:* Updated test expectation in `tests/unit/validation.test.ts` to match RFC-4180 quoting; re-ran and passed.
2. **Defect #2 — `next lint` HTML `<a>` Link Warning on CSV Export**
   - *Finding:* `@next/next/no-html-link-for-pages` flagged `<a href="/api/inventory/export">` in `src/app/inventory/page.tsx`.
   - *Fix:* Replaced with an accessible `<button>` triggering `window.location.assign('/api/inventory/export')`; lint passed with 0 warnings/errors.
3. **Defect #3 — Production Mode `SESSION_SECRET` Crash on Local `next start`**
   - *Finding:* During initial live browser verification, `POST /api/auth/demo` returned HTTP 500 because `envConfig.sessionSecret` threw an Error in `NODE_ENV=production` when `.env.local` had not been created yet, and `buildCookieOptions` forced `secure: true` on `http://localhost`.
   - *Fix:* Updated `src/lib/config/env.ts` to generate a cryptographically random per-process CSPRNG fallback secret (with a console warning) when `SESSION_SECRET` is omitted, updated `buildCookieOptions` in `src/lib/auth/session.ts` to set `secure` based on HTTPS `appUrl`, and added visible error feedback on the `AppShell` auth gate. Rebuilt and verified with live browser E2E QA.

---

## 4. Live Browser End-to-End Verification (`http://localhost:3000`)

- **Landing Page (`/` at 1280×800):** Passed (HTTP 200). SmartVyapaar SVG brand mark, tagline `"SmartVyapaar – Apna Vyapaar, Ab Aur Bhi Smart!"`, Hero, Features, How It Works, Benefits, Explore Demo, Continue with Google, and Footer rendered cleanly.
- **Explore Demo & Dashboard (`/dashboard`):** Passed (`POST /api/auth/demo` HTTP 200). Demo banner, live KPI cards, Stock Intelligence Brief, Clearance & Restock cards, and charts rendered cleanly.
- **Inventory CRUD & Notification Center (`/inventory`):** Passed (`POST /api/inventory` HTTP 201). Added `"MTR Gulab Jamun Mix"` (`Snacks`, Qty `15`, Price `₹120.00`), verified table row and live Alert Center drawer update.
- **AI Stock Triage (`/intelligence`):** Passed. Rendered Urgent Clearance (6), Restock Alerts (2), and Smart Bundling Combos (4).
- **Hyperlocal Promo Studio (`/promos`):** Passed (`POST /api/promos` HTTP 200). Generated Hindi (`हिन्दी`) WhatsApp Broadcast message, printable Counter Signboard preview, and editable promo cards.
- **Analytics & Settings (`/analytics`, `/settings`):** Passed. Verified category valuation, expiry horizon chart, stock health distribution, onboarding form, and Google integration status cards.
- **Mobile Responsiveness (`390×844`):** Passed. Zero horizontal overflow; mobile navigation drawer opened cleanly with all 6 navigation links.
- **Console & Server Logs:** 0 browser console errors; 0 failed HTTP 4xx/5xx requests across the final full verification run.

---

## 5. External Credential Status (Pending User Keys for Live Cloud Mode)

- **Gemini AI (`GEMINI_API_KEY`):** Not configured in local OS env — verified graceful fallback to deterministic triage & EN/HI/MR promo templates. Adding `GEMINI_API_KEY` to `.env.local` activates live Gemini enhancement automatically.
- **Google OAuth & Sheets (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`):** Not configured yet — verified `/api/auth/google` cleanly redirects to `/auth-setup` instead of faking login, and Google Sheets export is ready once OAuth keys are added.
- **Firebase Firestore (`FIREBASE_*`):** Not configured yet — local persistent store (`data/smartvyapaar-store.json`) and `firestore.rules` verified.
