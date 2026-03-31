# Conversion Checklist

> Ordered task list for merging both Nexprove TaxHub blueprints into a unified production Next.js application.

---

## Legend

- ⬜ Not started
- 🟡 In progress
- ✅ Done
- 🔴 Blocked
- ⚠️ Critical / security-sensitive

---

## Phase 0 — Project Scaffolding

| # | Task | Priority | Notes |
|---|---|---|---|
| 0.1 | ⬜ Initialize Next.js project with `npx create-next-app@latest` | 🔴 High | App Router, TypeScript, ESLint, CSS Modules. |
| 0.2 | ⬜ Configure `tsconfig.json` with `strict: true` | 🔴 High | Enable all strict checks from day one. |
| 0.3 | ⬜ Set up path aliases (`@/components`, `@/lib`, `@/types`, `@/data`) | 🔴 High | Verify in `tsconfig.json`. |
| 0.4 | ⬜ Create full folder structure per Architecture Guide | Medium | Including `/dashboard/*` routes and `/chat`. |
| 0.5 | ⬜ Set up `.env.local` + `.env.example` | ⚠️ Critical | `ANTHROPIC_API_KEY=sk-ant-...` — never commit `.env.local`. |
| 0.6 | ⬜ Configure ESLint + Prettier | Medium | See Coding Standards for config. |
| 0.7 | ⬜ Set up Git + initial commit | Medium | `.gitignore`: `.env.local`, `node_modules/`, `.next/`. |
| 0.8 | ⬜ Install dependencies | Medium | `pdfjs-dist` (replaces CDN injection). |

---

## Phase 1 — Design System & Types

| # | Task | Priority | Notes |
|---|---|---|---|
| 1.1 | ⬜ Define all TypeScript interfaces | 🔴 High | `Transaction`, `TaxResult`, `CITResult`, `VATResult`, `WHTResult`, `TaxBand`, `FilingStep`, `ChecklistItem`, `ChatMessage`, `Currency`, `ExchangeRates` |
| 1.2 | ⬜ Merge color systems into `globals.css` tokens | 🔴 High | v7's `C` and dashboard's `COLORS` → unified CSS custom properties. Dashboard has the richer palette — use as base. |
| 1.3 | ⬜ Set up fonts with `next/font` | Medium | `DM Sans` (body) + `JetBrains Mono` (numbers). Replace both files' `<link>` tags. |
| 1.4 | ⬜ Create shared CSS animations | Low | `fadeUp`, `blink`, `float`, `glow` → `globals.css`. |
| 1.5 | ⬜ Create `theme.ts` constants for JS usage | Medium | Category colors, calculator-page accent colors, etc. |

---

## Phase 2 — Pure Logic Extraction (No UI)

### Tax Computation (from Dashboard)

| # | Task | Priority | Notes |
|---|---|---|---|
| 2.1 | ⬜ Extract `computePIT()` → `src/lib/tax/pit.ts` | 🔴 High | Supports **both** old PITA and NTA 2025. Include rent relief logic. |
| 2.2 | ⬜ Extract `computeCIT()` → `src/lib/tax/cit.ts` | 🔴 High | Old (3-tier) and NTA 2025 (2-tier) + TET, IT Levy, Dev Levy. |
| 2.3 | ⬜ Extract `computeVAT()` → `src/lib/tax/vat.ts` | 🔴 High | Output/input netting at 7.5%. |
| 2.4 | ⬜ Extract `computeWHT()` → `src/lib/tax/wht.ts` | 🔴 High | All 9 payment types × resident/non-resident. |
| 2.5 | ⬜ Extract tax band constants → `src/lib/tax/constants.ts` | Medium | `PIT_BANDS_OLD`, `PIT_BANDS_NEW`, `WHT_RATES`, CIT thresholds. |
| 2.6 | ⬜ Write unit tests for ALL tax functions | 🔴 High | PIT: both regimes, edge cases. CIT: all turnover brackets. WHT: all 18 rate combos. |

### Utilities (from both files)

| # | Task | Priority | Notes |
|---|---|---|---|
| 2.7 | ⬜ Extract `formatNaira()`, `formatCurrency()` → `src/lib/currency.ts` | Medium | Unify v7's `fmt`/`fmtC` and dashboard's `fmt`. Use `toLocaleString()`. |
| 2.8 | ⬜ Extract `detectCurrency()` → `src/lib/currency.ts` | Medium | From v7. |

### File Parsing (from v7)

| # | Task | Priority | Notes |
|---|---|---|---|
| 2.9 | ⬜ Extract `parseCSV()` → `src/lib/parsers/csv.ts` | 🔴 High | Accept `string` + `fileName`, return `Transaction[]`. |
| 2.10 | ⬜ Extract `parsePDF()` → `src/lib/parsers/pdf.ts` | 🔴 High | Use `pdfjs-dist` npm. Dynamic import for code splitting. |
| 2.11 | ⬜ Extract `categorize()` → `src/lib/parsers/categorize.ts` | Medium | Auto-categorization rules. |
| 2.12 | ⬜ Write unit tests for parsers | 🔴 High | Use real (anonymized) bank statement samples. |

### AI (from v7)

| # | Task | Priority | Notes |
|---|---|---|---|
| 2.13 | ⬜ Extract `parseAI()` → `src/lib/ai.ts` | Medium | Parses `---TAX---` and `---STEPS---` blocks. |

---

## Phase 3 — Static Data Extraction (from Dashboard)

| # | Task | Priority | Notes |
|---|---|---|---|
| 3.1 | ⬜ Extract CIT checklist → `src/data/checklists.ts` | Medium | 8 documents with format/limit/critical flags. |
| 3.2 | ⬜ Extract PIT checklist → `src/data/checklists.ts` | Medium | 7 documents. |
| 3.3 | ⬜ Extract VAT checklist → `src/data/checklists.ts` | Medium | 4 documents. |
| 3.4 | ⬜ Extract 13-step filing guide → `src/data/filing-steps.ts` | Medium | 4 phases × steps with titles and detail text. |
| 3.5 | ⬜ Extract WHT rate matrix → `src/lib/tax/constants.ts` | Medium | 9 types × 2 residency statuses. |
| 3.6 | ⬜ Extract dashboard module cards → `src/data/dashboard.ts` | Low | 6 module cards with icons, descriptions, routes. |

---

## Phase 4 — API Route (Security Critical)

| # | Task | Priority | Notes |
|---|---|---|---|
| 4.1 | ⬜ ⚠️ Create `/api/ai/route.ts` | 🔴 Critical | Server-side Anthropic proxy. API key from `process.env`. |
| 4.2 | ⬜ Move system prompt (`SYS`) to server | 🔴 High | Update to include NTA 2025 regime awareness. |
| 4.3 | ⬜ Add input validation | 🔴 High | Validate `messages` array shape, limit length. |
| 4.4 | ⬜ Add AI output validation | Medium | Re-compute tax with `computePIT()` to verify AI math. |
| 4.5 | ⬜ Add timeout handling | Medium | 12s timeout. |
| 4.6 | ⬜ Add rate limiting | Medium | Per-IP or per-session. |
| 4.7 | ⬜ Create client-side `askAI()` that calls `/api/ai` | 🔴 High | Replace direct Anthropic fetch in v7. |

---

## Phase 5 — Custom Hooks

| # | Task | Priority | Notes |
|---|---|---|---|
| 5.1 | ⬜ Create `useChat()` hook | 🔴 High | messages, history, isLoading, sendMessage(). |
| 5.2 | ⬜ Create `useTransactions()` hook | 🔴 High | transactions, rates, toggleExclusion(), excludeByName(). |
| 5.3 | ⬜ Create `useFileUpload()` hook | Medium | File validation, parsing orchestration. |
| 5.4 | ⬜ Create `ChatProvider` context | Medium | Wraps `useChat`. |
| 5.5 | ⬜ Create `TransactionProvider` context | Medium | Wraps `useTransactions`. |
| 5.6 | ⬜ Create `useCalculator()` hook | Low | Optional shared pattern for calculator pages (input + result memoization). |

---

## Phase 6 — UI Components

### 6A — Shared UI Primitives (from Dashboard)

| # | Task | Priority | Notes |
|---|---|---|---|
| 6A.1 | ⬜ `Input.tsx` + CSS Module | 🔴 High | Label, prefix/suffix, number/text. Used by all calculators + chat. |
| 6A.2 | ⬜ `Select.tsx` + CSS Module | 🔴 High | Label, options. Used by PIT/CIT (regime), WHT (type, residency). |
| 6A.3 | ⬜ `ResultRow.tsx` + CSS Module | 🔴 High | Label/value with highlight and sub-row modes. Used everywhere. |
| 6A.4 | ⬜ `Badge.tsx` + CSS Module | Medium | Color + text. Used for regime tags, format labels, categories. |
| 6A.5 | ⬜ `Button.tsx` + CSS Module | Medium | Primary, secondary, ghost variants. |
| 6A.6 | ⬜ `Card.tsx` + CSS Module | Medium | Reusable card container (input panels, result panels). |
| 6A.7 | ⬜ `ComingSoonBadge.tsx` + CSS Module | Low | Warning-styled badge for roadmap features. |

### 6B — Dashboard Layout Components

| # | Task | Priority | Notes |
|---|---|---|---|
| 6B.1 | ⬜ `Sidebar.tsx` + CSS Module | 🔴 High | Logo, nav tabs, footer. Must be responsive (collapsible on mobile). |
| 6B.2 | ⬜ `TabButton.tsx` + CSS Module | Medium | Active/inactive states, icon + label. |
| 6B.3 | ⬜ `DeadlineCard.tsx` + CSS Module | Low | Gradient card for deadline/NTA alerts. |
| 6B.4 | ⬜ `ModuleCard.tsx` + CSS Module | Low | Dashboard grid card linking to calculator. |

### 6C — Calculator Components

| # | Task | Priority | Notes |
|---|---|---|---|
| 6C.1 | ⬜ `PITCalculator.tsx` + CSS Module | 🔴 High | Input panel + result panel, dual regime. |
| 6C.2 | ⬜ `CITCalculator.tsx` + CSS Module | 🔴 High | With category badges and levy breakdown. |
| 6C.3 | ⬜ `VATCalculator.tsx` + CSS Module | Medium | Sales/purchases + result. |
| 6C.4 | ⬜ `WHTCalculator.tsx` + CSS Module | Medium | Amount/type/residency + result + TIN warning. |
| 6C.5 | ⬜ `RegimeSelector.tsx` + CSS Module | Medium | Shared old/new regime picker for PIT and CIT. |
| 6C.6 | ⬜ `BandBreakdown.tsx` + CSS Module | Medium | Tax band visualization (used in PIT result). |

### 6D — Document & Guide Components

| # | Task | Priority | Notes |
|---|---|---|---|
| 6D.1 | ⬜ `FileLimitWarning.tsx` + CSS Module | Low | TaxProMax 200KB warning banner. |
| 6D.2 | ⬜ `ChecklistSection.tsx` + CSS Module | Medium | Section header + document items. |
| 6D.3 | ⬜ `DocumentItem.tsx` + CSS Module | Medium | Document row with critical indicator, format badge, limit. |
| 6D.4 | ⬜ `PhaseSection.tsx` + CSS Module | Medium | Filing guide phase with colored left border. |
| 6D.5 | ⬜ `GuideStep.tsx` + CSS Module | Medium | Numbered step with title and detail. |

### 6E — Chat Components (from v7)

| # | Task | Priority | Notes |
|---|---|---|---|
| 6E.1 | ⬜ `ChatHeader.tsx` + CSS Module | Medium | Back button, logo, file count badge. |
| 6E.2 | ⬜ `UserBubble.tsx` + CSS Module | Medium | Right-aligned green bubble. |
| 6E.3 | ⬜ `AIBubble.tsx` + CSS Module | Medium | Left-aligned with "N" avatar. |
| 6E.4 | ⬜ `TypingIndicator.tsx` + CSS Module | Low | Three pulsing dots. |
| 6E.5 | ⬜ `ChatMessages.tsx` + CSS Module | Medium | Scrollable message list. Auto-scroll. |
| 6E.6 | ⬜ `ChatInput.tsx` + CSS Module | Medium | Text input + send button. |
| 6E.7 | ⬜ `FileUploadButton.tsx` + CSS Module | Medium | 📎 button with hidden file input. |

### 6F — Transaction Components (from v7)

| # | Task | Priority | Notes |
|---|---|---|---|
| 6F.1 | ⬜ `TxRow.tsx` + CSS Module | 🔴 High | Expandable row. Must be `React.memo`'d. |
| 6F.2 | ⬜ `TxDetail.tsx` + CSS Module | Medium | Expanded detail panel. |
| 6F.3 | ⬜ `TxFilters.tsx` + CSS Module | Medium | Incoming / Excluded / All tabs. |
| 6F.4 | ⬜ `CurrencyRateInput.tsx` + CSS Module | Medium | Exchange rate input. |
| 6F.5 | ⬜ `ExemptInput.tsx` + CSS Module | Medium | Name-based exclusion. |
| 6F.6 | ⬜ `TxReview.tsx` + CSS Module | 🔴 High | Orchestrates all transaction sub-components. |

### 6G — Tax Result Components (from v7)

| # | Task | Priority | Notes |
|---|---|---|---|
| 6G.1 | ⬜ `TaxCard.tsx` + CSS Module | Medium | Chat PIT result card. Use `computePIT()` + `ResultRow`. |
| 6G.2 | ⬜ `StepsCard.tsx` + CSS Module | Medium | AI-generated filing steps. |
| 6G.3 | ⬜ `StepItem.tsx` + CSS Module | Low | Individual step row. |

---

## Phase 7 — Page Assembly

| # | Task | Priority | Notes |
|---|---|---|---|
| 7.1 | ⬜ Build `src/app/layout.tsx` | 🔴 High | Root layout: fonts, global CSS, metadata. |
| 7.2 | ⬜ Build `src/app/page.tsx` (Landing) | Medium | Two CTAs: "File with AI →" and "Tax Calculators →". |
| 7.3 | ⬜ Build `src/app/dashboard/layout.tsx` | 🔴 High | Sidebar layout shell. Responsive. |
| 7.4 | ⬜ Build `src/app/dashboard/page.tsx` | Medium | Dashboard overview with deadline cards + module grid. |
| 7.5 | ⬜ Build `src/app/dashboard/pit/page.tsx` | 🔴 High | PIT calculator page. |
| 7.6 | ⬜ Build `src/app/dashboard/cit/page.tsx` | 🔴 High | CIT calculator page. |
| 7.7 | ⬜ Build `src/app/dashboard/vat/page.tsx` | Medium | VAT calculator page. |
| 7.8 | ⬜ Build `src/app/dashboard/wht/page.tsx` | Medium | WHT calculator page. |
| 7.9 | ⬜ Build `src/app/dashboard/docs/page.tsx` | Medium | Document prep page with checklists. |
| 7.10 | ⬜ Build `src/app/dashboard/guide/page.tsx` | Medium | Filing guide page. |
| 7.11 | ⬜ Build `src/app/dashboard/submit/page.tsx` | Low | Auto-submit roadmap page. |
| 7.12 | ⬜ Build `src/app/chat/layout.tsx` | Medium | Chat providers wrapper. |
| 7.13 | ⬜ Build `src/app/chat/page.tsx` | 🔴 High | Full chat interface. |
| 7.14 | ⬜ Add `loading.tsx` for `/chat` and `/dashboard` | Low | Loading skeletons. |

---

## Phase 8 — SEO & Metadata

| # | Task | Priority | Notes |
|---|---|---|---|
| 8.1 | ⬜ Add `metadata` exports to root layout | Medium | Title, description, Open Graph, Twitter cards. |
| 8.2 | ⬜ Add page-level metadata to each dashboard page | Medium | Unique title/description per calculator. |
| 8.3 | ⬜ Add structured data (JSON-LD) | Low | `SoftwareApplication` or `WebApplication` schema. |
| 8.4 | ⬜ Create `robots.txt` and `sitemap.xml` | Low | All public pages. |
| 8.5 | ⬜ Add `favicon.ico` and app icons | Low | — |

---

## Phase 9 — Polish & Quality

| # | Task | Priority | Notes |
|---|---|---|---|
| 9.1 | ⬜ Responsive design audit | 🔴 High | Both blueprints are desktop-only. Sidebar must collapse on mobile. Calculator grids must stack. |
| 9.2 | ⬜ Accessibility audit | Medium | ARIA labels, keyboard nav, color contrast, semantic HTML. |
| 9.3 | ⬜ Error boundaries | Medium | Chat errors, file parsing errors, calculator edge cases. |
| 9.4 | ⬜ Empty/placeholder states | Low | No income entered, no files uploaded, etc. |
| 9.5 | ⬜ Performance: Virtualize transaction lists | Low | `react-window` for 50+ rows. |
| 9.6 | ⬜ Performance: Lazy-load PDF parser | Medium | Dynamic import within `useFileUpload`. |
| 9.7 | ⬜ Component tests | Medium | All calculators, TxRow, TxReview, ChatInput. |
| 9.8 | ⬜ E2E test: Calculator flow | Medium | Enter values → verify result matches manual computation. |
| 9.9 | ⬜ E2E test: Chat flow | Low | Upload CSV → review → confirm → tax result. |

---

## Phase 10 — Deployment

| # | Task | Priority | Notes |
|---|---|---|---|
| 10.1 | ⬜ Configure for Vercel deployment | Medium | `next.config.ts`, environment variables. |
| 10.2 | ⬜ Set `ANTHROPIC_API_KEY` in Vercel dashboard | ⚠️ Critical | Never in code. |
| 10.3 | ⬜ Set up CI/CD (GitHub Actions) | Medium | Lint + type-check + test on PR. |
| 10.4 | ⬜ Custom domain config | Low | `taxhub.nexprove.com` or similar. |
| 10.5 | ⬜ Security headers in `next.config.ts` | Medium | CSP, X-Frame-Options, etc. |

---

## Future Enhancements (Post-MVP)

| Feature | Description |
|---|---|
| 🔐 Authentication | User accounts, saved filing history |
| 📤 FIRS Auto-Submission | Direct filing to TaxProMax |
| 🏛️ LIRS Integration | eTax portal for Lagos state PIT |
| 📊 Multi-state PAYE | Batch filing across state IRS portals |
| 📧 e-Invoicing | MBS Access Point Provider |
| 📎 Document Optimizer | Auto-compress PDFs to 200KB for TaxProMax |
| 🌍 i18n | Hausa, Yoruba, Igbo translations |
| 📱 PWA | Installable progressive web app |
| 💾 Offline Mode | Service worker for poor connectivity areas |
| 📧 Email Reports | Send computation summary by email |
| 📊 Year-over-Year | Compare tax obligations across years |
| 🤖 AI in Dashboard | Let AI help with CIT/VAT/WHT (not just PIT chat) |

---

## Summary

| Phase | Tasks | Critical Items |
|---|---|---|
| Phase 0 — Scaffolding | 8 | Project init, env setup |
| Phase 1 — Design System | 5 | Types, tokens, fonts |
| Phase 2 — Logic Extraction | 13 | All tax functions, parsers, AI |
| Phase 3 — Static Data | 6 | Checklists, filing steps |
| Phase 4 — API Route | 7 | **⚠️ Security: Move API key server-side** |
| Phase 5 — Hooks | 6 | Chat, transactions, file upload |
| Phase 6 — UI Components | 30+ | Shared primitives, calculators, chat, transactions |
| Phase 7 — Page Assembly | 14 | All routes wired up |
| Phase 8 — SEO | 5 | Metadata, structured data |
| Phase 9 — Polish | 9 | Responsive, a11y, tests |
| Phase 10 — Deployment | 5 | Vercel, CI/CD |

**Total: ~100+ tasks across 11 phases**
