# SmartVyapaar — Architecture & Technical Overview

**Tagline:** *SmartVyapaar – Apna Vyapaar, Ab Aur Bhi Smart!*

## 1. System Architecture

SmartVyapaar is built as a single-service full-stack **Next.js (App Router) + TypeScript + Tailwind CSS** application designed for low-latency local operation and compact Cloud Run containerization.

```text
Browser UI (Counter-Ready, WCAG AA, EN/HI/MR)
   │
   ├── /api/auth/*         ── Google OAuth 2.0 (google-auth-library) + Signed HttpOnly Session + Isolated Demo
   ├── /api/inventory/*    ── Zod + Injection Sanitization + CSV Export (Formula Safe)
   ├── /api/intelligence   ── Deterministic Triage Engine + Server-side Gemini (@google/genai)
   ├── /api/promos         ── Multilingual Promo Studio (EN/HI/MR) + Deterministic Fallback
   ├── /api/sheets/export  ── Google Sheets API v4 (Minimal spreadsheets scope)
   └── /api/merchant       ── Onboarding Profile & Live Notification Center
          │
          ▼
   Repository Layer (src/lib/db/repository.ts)
     ├── Demo Mode: Isolated `demo__<id>` namespace (pre-seeded Indian kirana items)
     └── Google Mode: Firebase Firestore REST (when configured) or `google__<sub_id>` local persistent store
```

## 2. Key Engineering Decisions

1. **Deterministic Calculations + AI Contextual Layer:**
   - Expiry countdowns, stock thresholds, reorder quantities, discount pricing, and valuation totals are computed deterministically in `src/lib/triage/engine.ts`—never guessed by an LLM.
   - Gemini (`@google/genai`) operates strictly server-side in `src/lib/ai/gemini.ts` with `responseSchema` structured JSON output validated by Zod, plus automatic fallback when `GEMINI_API_KEY` is absent or unavailable.
2. **Zero-Bloat Google Ecosystem Integration:**
   - Uses `google-auth-library` directly for Google OAuth 2.0 ID token verification, Service Account JWT auth for Firestore, and OAuth access tokens for Google Sheets API v4—avoiding monolithic SDK bloat.
3. **Security Hardening:**
   - HMAC-SHA256 signed `HttpOnly` session cookies (`sv_session`) with AES-256-GCM encrypted OAuth token storage.
   - Strict tenant separation (`demo__*` vs `google__*`) and `firestore.rules`.
   - Input sanitization against XSS/HTML payloads and CSV formula injection neutralization.
   - Security response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) and sliding-window API rate limiting.

## 3. Local Development Setup

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000` and click **Explore Demo** (no credentials required) or configure `.env.local` for live Google OAuth 2.0, Gemini AI, Google Sheets, and Firestore.
