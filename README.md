# Nexprove TaxHub

> **AI-powered Nigerian tax filing platform** — compute Personal Income Tax, Company Income Tax, VAT, and Withholding Tax. Upload bank statements, review transactions, get filing step-by-step guides.

---

## 🧾 What Is This?

Nexprove TaxHub is a comprehensive Nigerian tax platform with two main interfaces:

### 1. Filing Assistant (Chat Interface) — `nexprove-taxhub-v7.jsx`
A conversational AI-powered tool that helps individual taxpayers:
- **Declare income** — type naturally ("I earn ₦400k/month") or upload bank statements (CSV/PDF)
- **Review transactions** — parsed with full metadata (sender, channel, date, reference, balance), include/exclude items
- **Compute PIT** — using PITA 2011 graduated bands (7%→24%), CRA relief, minimum tax
- **Get filing steps** — TIN, State IRS, Form A, required documents, TCC

### 2. Tax Hub Dashboard — `nexprove-taxhub-dashboard.jsx`
A multi-tool dashboard for comprehensive Nigerian tax obligations:

| Module | Description |
|---|---|
| **👤 Personal Income Tax (PIT)** | Calculator supporting **both** old PITA and new **NTA 2025** regimes |
| **🏢 Company Income Tax (CIT)** | CIT computation with graduated rates (Small/Medium/Large), TET, IT Levy, Development Levy |
| **📊 VAT Calculator** | Output VAT, input credits, net payable at 7.5% |
| **✂️ Withholding Tax (WHT)** | 9 payment types × resident/non-resident rates |
| **📋 Document Preparation** | Filing checklists for CIT, PIT, VAT with format specs and FIRS TaxProMax 200KB limits |
| **🗺️ Filing Guide** | 13-step walkthrough: Pre-filing → CIT on TaxProMax → VAT filing → PIT at State IRS |
| **🚀 Auto-Submit** | Roadmap for direct FIRS TaxProMax integration (coming soon) |

---

## 🏗️ Current State (Single-File Blueprints)

Both interfaces are currently **single-file JSX prototypes**. They need to merge into one unified Next.js application.

| Area | Filing Assistant (v7) | Dashboard | Target (Next.js) |
|---|---|---|---|
| **Lines** | 555 | 694 | Split across 40+ files |
| **Routing** | `useState("home"\|"chat")` | `useState("dashboard"\|"pit"\|"cit"...)` | App Router pages |
| **Styling** | Inline `style={{}}` | Inline `style={{}}` | CSS Modules + tokens |
| **AI** | Direct browser→Anthropic | None | Server-side API route |
| **Tax Computation** | AI-driven via prompt | Proper `computePIT/CIT/VAT/WHT` functions | Extract to `src/lib/tax/` |
| **Tax Regimes** | Old (PITA) only | Old + New (NTA 2025) | Both regimes |
| **File Parsing** | CSV + PDF.js (CDN) | None | Proper npm deps |
| **Fonts** | `<link>` in component | `<link>` in component | `next/font` |
| **UI Primitives** | None (raw divs) | `Input`, `Select`, `ResultRow`, `Badge`, `TabButton` | Proper component library |
| **State** | All in `App()` | All in `NexproveTaxHub()`, uses `window.__setTab` (anti-pattern) | Context providers |
| **SEO** | None | None | Full metadata + structured data |

---

## 📂 Target Project Structure (Next.js App Router)

```
nexprove-filling-assist/
├── public/
│   └── assets/
├── src/
│   ├── app/
│   │   ├── layout.tsx                  # Root layout, fonts, metadata
│   │   ├── page.tsx                    # Landing / Home page
│   │   ├── dashboard/
│   │   │   ├── layout.tsx              # Sidebar navigation layout
│   │   │   ├── page.tsx                # Dashboard overview
│   │   │   ├── pit/page.tsx            # Personal Income Tax
│   │   │   ├── cit/page.tsx            # Company Income Tax
│   │   │   ├── vat/page.tsx            # VAT Calculator
│   │   │   ├── wht/page.tsx            # Withholding Tax
│   │   │   ├── docs/page.tsx           # Document Preparation
│   │   │   ├── guide/page.tsx          # Filing Guide
│   │   │   └── submit/page.tsx         # Auto-Submit (coming soon)
│   │   ├── chat/
│   │   │   └── page.tsx                # AI Filing Assistant
│   │   └── api/
│   │       └── ai/
│   │           └── route.ts            # Anthropic proxy (server-side)
│   ├── components/
│   │   ├── ui/                         # Input, Select, ResultRow, Badge, Button, Card
│   │   ├── layout/                     # Sidebar, NavBar, Footer, Header
│   │   ├── chat/                       # ChatBubble, ChatInput, TypingIndicator
│   │   ├── tax/                        # TaxCard, StepsCard, BandBreakdown
│   │   ├── transactions/               # TxRow, TxReview, TxFilters
│   │   ├── calculators/                # PITCalculator, CITCalculator, VATCalculator, WHTCalculator
│   │   └── docs/                       # ChecklistCard, DocumentItem
│   ├── lib/
│   │   ├── tax/
│   │   │   ├── pit.ts                  # computePIT (old + NTA 2025)
│   │   │   ├── cit.ts                  # computeCIT (old + NTA 2025)
│   │   │   ├── vat.ts                  # computeVAT
│   │   │   ├── wht.ts                  # computeWHT (all payment types)
│   │   │   └── constants.ts            # PIT_BANDS_OLD, PIT_BANDS_NEW, WHT_RATES
│   │   ├── ai.ts                       # AI client + response parser
│   │   ├── parsers/
│   │   │   ├── csv.ts                  # CSV parser
│   │   │   └── pdf.ts                  # PDF parser
│   │   └── currency.ts                 # formatNaira, detectCurrency
│   ├── hooks/
│   │   ├── useChat.ts
│   │   ├── useTransactions.ts
│   │   └── useCalculator.ts            # Shared calculator state pattern
│   ├── types/
│   │   └── index.ts                    # All TypeScript interfaces
│   ├── data/
│   │   ├── checklists.ts              # CIT, PIT, VAT document checklists
│   │   └── filing-steps.ts            # 13-step filing guide data
│   └── styles/
│       ├── globals.css
│       └── theme.ts
├── docs/
│   ├── CODING_STANDARDS.md
│   ├── ARCHITECTURE_GUIDE.md
│   └── CONVERSION_CHECKLIST.md
├── .env.local
├── .eslintrc.json
├── tsconfig.json
├── next.config.ts
├── package.json
└── README.md
```

---

## 🔑 Key Features (Combined Platform)

### Tax Calculators
- **PIT** — Old PITA (CRA = max(₦200k, 1%) + 20%) and New NTA 2025 (₦800k exempt, rent relief up to ₦500k)
- **CIT** — Turnover-based brackets: Small (₦0/₦0), Medium (20%), Large (30%) + TET, IT Levy, Dev Levy
- **VAT** — 7.5% with output/input credit netting
- **WHT** — 9 payment categories × resident/non-resident, with TIN penalty warnings

### AI Filing Assistant
- Natural language income declaration
- Bank statement upload (CSV/PDF) with smart parsing
- Transaction review with metadata (sender, channel, reference)
- AI-powered tax computation and filing step generation

### Document Preparation
- CIT filing checklist (8 documents with format specs)
- PIT filing checklist (7 documents)
- VAT monthly filing checklist (4 documents)
- TaxProMax 200KB file limit warnings and compression guidance

### Filing Guide
- 13-step walkthrough across 4 phases:
  1. Pre-Filing (TIN, TaxProMax registration, document prep)
  2. CIT Filing on TaxProMax (assessment, upload, self-assessment, payment)
  3. VAT Filing on TaxProMax (schedules, submission)
  4. PIT Filing at State Level (state IRS, Form A, TCC)

### Planned Features
- Auto-submission to FIRS TaxProMax
- LIRS eTax portal integration
- Multi-state PAYE batch filing
- e-Invoicing (MBS Access Point)
- Document auto-compression & upload

---

## 🚀 Getting Started (After Conversion)

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env.local
# Add: ANTHROPIC_API_KEY=sk-ant-...

# Run development server
npm run dev
```

---

## 📚 Documentation

| Document | Purpose |
|---|---|
| [CODING_STANDARDS.md](docs/CODING_STANDARDS.md) | TypeScript, components, styling, state, API security, testing, a11y |
| [ARCHITECTURE_GUIDE.md](docs/ARCHITECTURE_GUIDE.md) | Component decomposition, data flow, merging both blueprints |
| [CONVERSION_CHECKLIST.md](docs/CONVERSION_CHECKLIST.md) | 80+ ordered tasks across 10 phases |

---

## 🛡️ Security Notes

- **API keys**: v7 calls Anthropic from browser — **must** move to server-side API route
- **`window.__setTab`**: Dashboard uses a global window mutation — must replace with proper routing/context
- **File uploads**: All parsing is client-side, no user data leaves browser (except AI chat)
- **No auth yet**: Future versions will add user accounts and saved filing history

---

## 📂 Blueprint Files

| File | Description |
|---|---|
| `nexprove-taxhub-v7.jsx` | AI Filing Assistant — chat interface, bank statement parsing, PIT computation |
| `nexprove-taxhub-dashboard.jsx` | Tax Hub Dashboard — PIT/CIT/VAT/WHT calculators, document prep, filing guide |

---

## 📄 License

Proprietary — © Nexprove 2025–2026. All rights reserved.
