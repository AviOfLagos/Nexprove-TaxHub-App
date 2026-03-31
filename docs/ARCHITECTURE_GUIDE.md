# Architecture Guide

> Deep-dive into how both blueprints merge into a production Next.js architecture.

---

## Table of Contents

1. [Blueprint Anatomy — Both Files](#1-blueprint-anatomy)
2. [Merging Strategy](#2-merging-strategy)
3. [Component Decomposition](#3-component-decomposition)
4. [Data Flow](#4-data-flow)
5. [Tax Computation Engine](#5-tax-computation-engine)
6. [AI Integration Architecture](#6-ai-integration-architecture)
7. [Transaction Processing Pipeline](#7-transaction-processing-pipeline)
8. [Routing & Navigation](#8-routing--navigation)
9. [State Architecture](#9-state-architecture)
10. [Shared UI Primitives](#10-shared-ui-primitives)
11. [Static Data Architecture](#11-static-data-architecture)

---

## 1. Blueprint Anatomy

### Filing Assistant — `nexprove-taxhub-v7.jsx` (555 lines)

| Lines | Block | Responsibility |
|---|---|---|
| 1–12 | Constants & Formatters | Color map `C`, currency formatters `fmt`, `fmtC` |
| 14–74 | AI Layer | System prompt `SYS`, `askAI()` fetch, `parseAI()` response parser |
| 76–184 | File Processing | `detectCurrency()`, `parseCSV()`, `parsePDF()`, `categorize()` |
| 186–266 | `TxRow` | Single transaction row (expandable, with metadata) |
| 268–337 | `TxReview` | Transaction list with filters, exclude-by-name, confirm button |
| 339–378 | `TaxCard` | PIT result display with band breakdown |
| 380–392 | `StepsCard` | Filing step-by-step guide |
| 394–527 | `App` | Main app: chat view, state, file handling, message rendering |
| 529–554 | `HomePage` | Landing page with CTA |

### Dashboard — `nexprove-taxhub-dashboard.jsx` (694 lines)

| Lines | Block | Responsibility |
|---|---|---|
| 1–49 | Constants | `COLORS`, `PIT_BANDS_OLD`, `PIT_BANDS_NEW`, `fmt` |
| 51–123 | Tax Computations | `computePIT()`, `computeCIT()`, `computeVAT()`, `computeWHT()` |
| 125–185 | UI Primitives | `Input`, `Select`, `ResultRow`, `Badge`, `TabButton`, `ComingSoonBadge` |
| 188–240 | `DashboardPage` | Overview with deadline cards and module grid |
| 242–310 | `PITPage` | Personal Income Tax calculator (old + NTA 2025) |
| 312–369 | `CITPage` | Company Income Tax calculator with levies |
| 371–407 | `VATPage` | VAT calculator (7.5%) |
| 409–458 | `WHTPage` | Withholding Tax with 9 payment types |
| 461–533 | `DocsPage` | Document checklists (CIT, PIT, VAT) |
| 535–617 | `GuidePage` | 13-step filing walkthrough |
| 619–636 | `SubmitPage` | Auto-filing roadmap (coming soon) |
| 638–693 | `NexproveTaxHub` | Main app with sidebar and tab routing |

---

## 2. Merging Strategy

These two blueprints serve different purposes and should merge as **sibling sections** of one unified app:

```
Nexprove TaxHub (Unified Next.js App)
│
├── / (Landing Page)
│   └── Two CTAs: "File with AI →" and "Tax Calculators →"
│
├── /chat (Filing Assistant — from v7)
│   └── AI chat, bank upload, transaction review
│
└── /dashboard (Tax Hub — from dashboard)
    ├── /dashboard (Overview with deadline cards)
    ├── /dashboard/pit (PIT Calculator)
    ├── /dashboard/cit (CIT Calculator)
    ├── /dashboard/vat (VAT Calculator)
    ├── /dashboard/wht (WHT Calculator)
    ├── /dashboard/docs (Document Prep)
    ├── /dashboard/guide (Filing Guide)
    └── /dashboard/submit (Auto-Submit roadmap)
```

### Key Merge Points

1. **Color systems**: v7 uses `C`, dashboard uses `COLORS` — merge into one `globals.css` token set
2. **Currency formatting**: Both have `fmt()` — unify into `src/lib/currency.ts`
3. **PIT computation**: v7 has AI-driven PIT; dashboard has proper `computePIT()` with both regimes — **use the dashboard's function as the source of truth**
4. **Font loading**: Both inject `<link>` tags — replace with one `next/font` setup in root layout
5. **Navigation**: v7 uses `useState("home"|"chat")`; dashboard uses `window.__setTab` — both become proper routing

### Conflict Resolution

| Area | v7 Version | Dashboard Version | Resolution |
|---|---|---|---|
| PIT calculation | AI-prompted (old regime only) | `computePIT()` (old + NTA 2025) | **Dashboard wins** — use `computePIT()`, validate AI output against it |
| Color palette | `C` object | `COLORS` object | **Merge**: Dashboard has more colors, adopt its full set into tokens |
| Filing steps | AI-generated inline | Static 13-step with phases | **Dashboard wins** for the guide page; v7's AI steps remain in chat |
| UI primitives | None | `Input`, `Select`, `ResultRow`, `Badge` | **Dashboard wins** — promote to shared component library |

---

## 3. Component Decomposition

### Full Component Tree (Merged)

```
RootLayout
├── LandingPage (Server Component)
│   ├── NavBar
│   ├── Hero
│   ├── Features
│   └── Footer
│
├── ChatLayout
│   └── ChatPage
│       ├── ChatHeader
│       ├── ChatMessages
│       │   ├── UserBubble
│       │   ├── AIBubble
│       │   ├── TaxCard
│       │   │   └── BandBreakdown
│       │   ├── StepsCard → StepItem
│       │   └── TypingIndicator
│       ├── TxReview
│       │   ├── CurrencyRateInput
│       │   ├── TxFilters
│       │   ├── TxRow → TxDetail
│       │   ├── ExemptInput
│       │   └── ConfirmButton
│       └── ChatInput
│           ├── FileUploadButton
│           └── SendButton
│
└── DashboardLayout (with Sidebar)
    ├── Sidebar
    │   ├── Logo
    │   ├── TabButton (×8)
    │   └── Footer
    ├── DashboardOverview
    │   ├── DeadlineCard (×3)
    │   └── ModuleCard (×6)
    ├── PITCalculator
    │   ├── RegimeSelector
    │   ├── InputPanel (Input, Select)
    │   ├── ResultPanel
    │   │   ├── ResultRow (×N)
    │   │   └── BandBreakdown
    │   └── RegimeInfoBox
    ├── CITCalculator
    │   ├── RegimeSelector
    │   ├── InputPanel
    │   ├── ResultPanel
    │   │   ├── CategoryBadges
    │   │   ├── ResultRow (×N)
    │   │   └── LevyBreakdown
    │   └── RegimeInfoBox
    ├── VATCalculator
    │   ├── InputPanel
    │   ├── ResultPanel
    │   │   └── ResultRow (×N)
    │   └── VATInfoBox
    ├── WHTCalculator
    │   ├── InputPanel (amount, type, residency)
    │   ├── ResultPanel
    │   │   └── ResultRow (×N)
    │   └── TINWarning
    ├── DocumentPrep
    │   ├── FileLimitWarning
    │   ├── ChecklistSection (×3)
    │   │   └── DocumentItem (×N)
    │   └── ComingSoonBadge
    ├── FilingGuide
    │   ├── PhaseSection (×4)
    │   │   └── GuideStep (×N)
    │   └── AutoSubmitCTA
    └── SubmitPage (coming soon roadmap)
```

### Shared / Reusable Components

These components should live in `src/components/ui/` and be used across both interfaces:

| Component | Used In | Source |
|---|---|---|
| `Input` | All calculators, ExemptInput, CurrencyRateInput | Dashboard |
| `Select` | PIT (regime), CIT (regime), WHT (type, residency) | Dashboard |
| `ResultRow` | All calculator result panels, TaxCard | Dashboard |
| `Badge` | Category badges, regime indicators, format labels | Dashboard |
| `Button` | CTA, confirm, filter tabs | Both (needs creation) |
| `Card` | All calculator panels, checklist sections | Both (needs creation) |
| `ComingSoonBadge` | DocsPage, SubmitPage, Auto-filing CTA | Dashboard |

---

## 4. Data Flow

### Dashboard Flow (simple — no AI)

```
User Input (calculator form)
    │
    ├── Input/Select components control local state
    │
    ├── useMemo computes result (pure function)
    │
    └── ResultPanel renders output
```

Each calculator page is **self-contained** — no shared state needed between PIT, CIT, VAT, WHT pages. State can be local `useState` within each page component.

### Filing Assistant Flow (complex — AI + files)

```
  ChatProvider (context)              TransactionProvider (context)
  ├── messages[]                      ├── transactions[]
  ├── history[] (AI context)          ├── rates{}
  ├── isLoading                       ├── addTransactions()
  ├── sendMessage()                   ├── toggleExclusion()
  └── addSystemMessage()              └── confirmIncome() → chat
          │                                    │
          └────────────┬───────────────────────┘
                       │
              ChatPage (connects both)
```

### Cross-Cutting: Where Chat Meets Dashboard

When a user computes PIT in the filing assistant, the AI calls `computePIT()` via the system prompt. In the conversion, we should:

1. **Use the same `computePIT()` function** in both the chat and the dashboard
2. **Validate AI output** — after the AI returns a tax result, re-compute with `computePIT()` and flag any discrepancies
3. Allow the chat to **link to the dashboard** ("Want to explore other tax types? →")

---

## 5. Tax Computation Engine

### Module Structure

```
src/lib/tax/
├── constants.ts    # PIT_BANDS_OLD, PIT_BANDS_NEW, WHT_RATES, CIT_THRESHOLDS
├── pit.ts          # computePIT(gross, regime, rent?)
├── cit.ts          # computeCIT(turnover, profit, regime)
├── vat.ts          # computeVAT(sales, purchases)
└── wht.ts          # computeWHT(amount, type, isResident)
```

### PIT — Dual Regime Support

```typescript
// src/lib/tax/constants.ts
export const PIT_BANDS_OLD: TaxBand[] = [
  { min: 0,         max: 300_000,   rate: 0.07 },
  { min: 300_000,   max: 600_000,   rate: 0.11 },
  { min: 600_000,   max: 1_100_000, rate: 0.15 },
  { min: 1_100_000, max: 1_600_000, rate: 0.19 },
  { min: 1_600_000, max: 3_200_000, rate: 0.21 },
  { min: 3_200_000, max: Infinity,  rate: 0.24 },
];

export const PIT_BANDS_NEW: TaxBand[] = [
  { min: 0,          max: 800_000,    rate: 0.00 },   // Tax-free
  { min: 800_000,    max: 2_800_000,  rate: 0.15 },
  { min: 2_800_000,  max: 4_800_000,  rate: 0.18 },
  { min: 4_800_000,  max: 6_800_000,  rate: 0.20 },
  { min: 6_800_000,  max: 50_000_000, rate: 0.23 },
  { min: 50_000_000, max: Infinity,   rate: 0.25 },
];
```

### CIT — Company Categories

```typescript
// Old regime thresholds
Small:  turnover ≤ ₦25M  → 0% CIT
Medium: turnover ≤ ₦100M → 20% CIT
Large:  turnover > ₦100M → 30% CIT
+ TET (2.5%) + IT Levy (1%)

// New regime (NTA 2025)
Small:  turnover ≤ ₦50M  → 0% CIT (Exempt)
Large:  turnover > ₦50M  → 25% CIT
+ Development Levy (4%)
```

### WHT — Rate Matrix

```
Payment Type        | Resident | Non-Resident
--------------------|----------|-------------
Professional        | 5%       | 10%
Contract            | 5%       | 7.5%
Management          | 5%       | 10%
Rent                | 10%      | 10%
Dividend            | 10%      | 10%
Interest            | 10%      | 10%
Royalty             | 5%       | 10%
Directors' Fees     | 15%      | 20%
Sale of Goods       | 2%       | 2%
```

### Critical Testing Requirements

| Function | Test Cases |
|---|---|
| `computePIT` old | ₦0, ₦300k, ₦5M, ₦50M, minimum tax trigger, CRA edge cases |
| `computePIT` new | ₦0, ₦800k (fully exempt), ₦50M boundary, rent relief cap at ₦500k |
| `computeCIT` old | Turnover at ₦25M boundary, ₦100M boundary, zero profit |
| `computeCIT` new | Turnover at ₦50M boundary, zero profit, Development Levy calc |
| `computeVAT` | Zero sales, zero purchases, large values, net = 0 edge |
| `computeWHT` | All 9 payment types × resident/non-resident = 18 test cases |

---

## 6. AI Integration Architecture

### Current (v7 Only)

```
Browser ──fetch──→ api.anthropic.com
         (API key in client-side code!)
```

### Target

```
Browser ──fetch──→ /api/ai (Next.js Route Handler)
                      │
                      ├── Validate input
                      ├── Rate limit check
                      ├── Trim to last 10 messages
                      │
                      └──fetch──→ api.anthropic.com
                                  (API key from env)
```

### Updated System Prompt

The AI system prompt should be updated to know about the NTA 2025 regime:

```
Current prompt: Computes only old PITA bands
Updated prompt: Should ask which regime, or compute both and compare
```

### AI Response Validation

After the AI returns `---TAX---` data, **re-compute server-side** using `computePIT()` to verify:

```typescript
// In /api/ai/route.ts
const aiResult = parseAIResponse(aiText);
if (aiResult.tax) {
  const verified = computePIT(aiResult.tax.gross, "old");
  if (Math.abs(verified.tax - aiResult.tax.tax) > 100) {
    // AI made a math error — use computed result instead
    aiResult.tax = verified;
  }
}
```

---

## 7. Transaction Processing Pipeline

*(Same as before — only in the Filing Assistant)*

```
File Upload → Validation → CSV/PDF Parser → Currency Detection
→ Categorization → User Review → Confirm Income → AI Chat
```

See the v7 analysis in `CODING_STANDARDS.md` §6 for full details.

---

## 8. Routing & Navigation

### Route Structure

```
/                       → Landing page (Server Component)
/chat                   → AI Filing Assistant
/dashboard              → Dashboard overview
/dashboard/pit          → PIT Calculator
/dashboard/cit          → CIT Calculator
/dashboard/vat          → VAT Calculator
/dashboard/wht          → WHT Calculator
/dashboard/docs         → Document Preparation
/dashboard/guide        → Filing Guide
/dashboard/submit       → Auto-Submit (coming soon)
/api/ai                 → Anthropic proxy (server-side)
```

### Dashboard Layout with Sidebar

```tsx
// src/app/dashboard/layout.tsx
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.container}>
      <Sidebar />
      <main className={styles.content}>
        {children}
      </main>
    </div>
  );
}
```

### Navigation Between Interfaces

The landing page should offer clear paths to both experiences:

```
┌─────────────────────────────────────────┐
│          Nexprove TaxHub                │
│                                         │
│  ┌─────────────┐  ┌─────────────────┐  │
│  │ 💬 File      │  │ 🧮 Tax           │  │
│  │ with AI      │  │ Calculators      │  │
│  │ → /chat      │  │ → /dashboard     │  │
│  └─────────────┘  └─────────────────┘  │
└─────────────────────────────────────────┘
```

### Eliminating `window.__setTab`

The dashboard currently uses a dangerous anti-pattern:

```javascript
// ❌ CURRENT — Global mutation
window.__setTab = setTab;
// Called from DashboardPage card buttons:
onClick={() => window.__setTab?.(c.tab)}
```

This becomes proper navigation:

```tsx
// ✅ TARGET — Next.js Link
import Link from "next/link";
<Link href={`/dashboard/${card.route}`}>
  {card.title}
</Link>
```

---

## 9. State Architecture

### Dashboard Pages — Local State Only

Each calculator page is independent. No shared state needed:

```tsx
// src/app/dashboard/pit/page.tsx
"use client";
export default function PITPage() {
  const [gross, setGross] = useState("");
  const [regime, setRegime] = useState<"old" | "new">("old");
  const [rent, setRent] = useState("");

  const result = useMemo(
    () => gross ? computePIT(Number(gross), regime, Number(rent)) : null,
    [gross, regime, rent]
  );

  return <PITCalculator result={result} ... />;
}
```

### Filing Assistant — Context Providers

```tsx
// src/app/chat/layout.tsx
export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return (
    <ChatProvider>
      <TransactionProvider>
        {children}
      </TransactionProvider>
    </ChatProvider>
  );
}
```

### Key Insight: No Cross-Interface State

The dashboard and chat don't need to share state. They are independent experiences that happen to share:
- The same tax computation functions (`computePIT`, etc.)
- The same UI components (`Input`, `Badge`, etc.)
- The same design tokens

---

## 10. Shared UI Primitives

The dashboard already has well-designed primitive components. These should be extracted and shared:

### `Input` Component

```tsx
// src/components/ui/Input.tsx
interface InputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  prefix?: string;
  suffix?: string;
  type?: string;
  placeholder?: string;
}
```

### `Select` Component

```tsx
// src/components/ui/Select.tsx
interface SelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}
```

### `ResultRow` Component

```tsx
// src/components/ui/ResultRow.tsx
interface ResultRowProps {
  label: string;
  value: string;
  highlight?: boolean;
  sub?: boolean;
}
```

### `Badge` Component

```tsx
// src/components/ui/Badge.tsx
interface BadgeProps {
  children: React.ReactNode;
  color?: string;
  bg?: string;
}
```

---

## 11. Static Data Architecture

The dashboard has significant amounts of static content (checklists, filing steps, WHT rates). Extract these from components:

```typescript
// src/data/checklists.ts
export const CIT_CHECKLIST: ChecklistItem[] = [
  { doc: "Audited Financial Statements (IFRS-compliant)", format: "PDF", limit: "200KB", critical: true },
  { doc: "Tax Computation Schedule", format: "PDF", limit: "200KB", critical: true },
  // ...
];

export const PIT_CHECKLIST: ChecklistItem[] = [...];
export const VAT_CHECKLIST: ChecklistItem[] = [...];

// src/data/filing-steps.ts
export const FILING_PHASES: FilingPhase[] = [
  {
    phase: "Pre-Filing",
    color: "info",
    steps: [
      { number: "1", title: "Obtain your TIN", detail: "..." },
      // ...
    ],
  },
  // ...
];
```

This makes the data:
- Testable independently
- Reusable (filing steps could also feed the AI's knowledge)
- Translatable (for future i18n)
- Editable without touching component code
