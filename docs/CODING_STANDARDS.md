# Coding Standards & Best Practices

> Guidelines for converting Nexprove TaxHub Filing Assistant from a single-file prototype to a production-grade Next.js application.

---

## Table of Contents

1. [TypeScript First](#1-typescript-first)
2. [Component Architecture](#2-component-architecture)
3. [Styling Strategy](#3-styling-strategy)
4. [State Management](#4-state-management)
5. [API & Data Layer](#5-api--data-layer)
6. [File Parsing & Processing](#6-file-parsing--processing)
7. [Error Handling](#7-error-handling)
8. [Performance](#8-performance)
9. [Security](#9-security)
10. [Testing](#10-testing)
11. [Accessibility](#11-accessibility)
12. [Code Quality Tooling](#12-code-quality-tooling)

---

## 1. TypeScript First

### Why
The v7 blueprint is plain JavaScript with zero type safety. Every function parameter, return value, and state shape is implicit. This is the single biggest source of bugs at scale.

### Standards

```typescript
// ❌ BAD — What the v7 blueprint does
const fmt = (n) => "₦" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// ✅ GOOD — Typed, named, documented
/**
 * Format a number as Nigerian Naira with thousand separators.
 * @example formatNaira(1500000) → "₦1,500,000"
 */
export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}
```

### Rules

- **All files must be `.ts` or `.tsx`** — no `.js` / `.jsx`.
- **No `any` type** — use `unknown` and narrow with type guards when needed.
- **Define interfaces for all data shapes** in `src/types/`:

```typescript
// src/types/index.ts
export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: "credit" | "debit";
  category: TransactionCategory;
  currency: Currency;
  bank: string;
  excluded: boolean;
  reason: string;
  meta: TransactionMeta;
}

export type Currency = "NGN" | "USD" | "GBP" | "EUR";

export type TransactionCategory =
  | "income"
  | "salary"
  | "project"
  | "gift"
  | "loan"
  | "self_transfer"
  | "refund"
  | "exempt_person"
  | "expense";

export interface TransactionMeta {
  sender?: string;
  channel?: string;
  reference?: string;
  balance?: string;
  rawLine?: string;
  [key: string]: string | undefined;
}

export interface TaxResult {
  gross: number;
  relief: number;
  taxable: number;
  tax: number;
  rate: number;
  monthly: number;
  bands: TaxBand[];
  isMinimumTax: boolean;
  regime: "old" | "new";
}

export interface CITResult {
  turnover: number;
  profit: number;
  rate: number;
  category: string;
  cit: number;
  tet: number;
  devLevy: number;
  itLevy: number;
  total: number;
  regime: "old" | "new";
}

export interface VATResult {
  sales: number;
  purchases: number;
  outputVAT: number;
  inputVAT: number;
  netVAT: number;
}

export interface WHTResult {
  amount: number;
  type: WHTPaymentType;
  isResident: boolean;
  rate: number;
  wht: number;
}

export type WHTPaymentType =
  | "professional"
  | "contract"
  | "management"
  | "rent"
  | "dividend"
  | "interest"
  | "royalty"
  | "directors"
  | "goods";

export interface ChecklistItem {
  doc: string;
  format: string;
  limit: string;
  critical: boolean;
}

export interface FilingPhase {
  phase: string;
  color: string;
  steps: FilingStep[];
}

export interface TaxBand {
  rate: number;
  appliedOn: number;
  taxAmount: number;
}

export interface FilingStep {
  number: string;
  title: string;
  description: string;
}
```

- **Use `const` assertions and enums sparingly** — prefer union types.
- **Enable `strict: true`** in `tsconfig.json`.

---

## 2. Component Architecture

### Current Problem
The v7 file has **everything in one file**: 5 components, AI logic, file parsers, tax computation, formatting utilities, color constants, and inline styles — all 555 lines tangled together.

### Decomposition Rules

1. **One component per file** — `TxRow.tsx`, `TaxCard.tsx`, etc.
2. **Max 150 lines per component file** — if it's longer, extract sub-components or hooks.
3. **Keep components "dumb" where possible** — pass data down, events up.
4. **Use custom hooks to extract logic** — `useChat`, `useTransactions`, `useFileUpload`.

### Naming Conventions

| Item | Convention | Example |
|---|---|---|
| Component files | PascalCase | `TaxCard.tsx` |
| Hook files | camelCase with `use` prefix | `useChat.ts` |
| Utility files | camelCase | `formatCurrency.ts` |
| Type files | camelCase | `index.ts` (in `types/`) |
| CSS Module files | PascalCase matching component | `TaxCard.module.css` |
| Constants | UPPER_SNAKE_CASE | `TAX_BANDS`, `DEFAULT_RATES` |
| Functions | camelCase, verb-first | `parseCSVFile()`, `computeTax()` |

### Component Patterns

```tsx
// ✅ GOOD — Clean component structure
"use client";

import { useState } from "react";
import type { Transaction, ExchangeRates } from "@/types";
import { formatNaira } from "@/lib/currency";
import styles from "./TxRow.module.css";

interface TxRowProps {
  transaction: Transaction;
  rates: ExchangeRates;
  onToggleExclusion: (id: string) => void;
}

export function TxRow({ transaction, rates, onToggleExclusion }: TxRowProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  // ... component logic
}
```

### Server vs Client Components

| Component | Server or Client? | Why |
|---|---|---|
| `HomePage` | **Server** | Static content, SEO metadata |
| `ChatPage` layout | **Server** | Metadata, layout shell |
| `ChatInterface` | **Client** | User interaction, real-time state |
| `TxRow` | **Client** | Expandable UI, toggle actions |
| `TaxCard` | **Client** | Could be server if data is passed as props, but lives inside chat |
| `StepsCard` | **Server** | Static display, no interactivity needed |

---

## 3. Styling Strategy

### Current Problem
The v7 blueprint uses **inline style objects everywhere** — over 100 `style={{}}` props. This creates:
- No reusability
- No hover/focus/media-query support
- Massive JSX noise
- Impossible to theme or maintain

### Approach: CSS Modules + Design Tokens

#### Step 1 — Design Tokens in `globals.css`

```css
/* src/styles/globals.css */
:root {
  /* Colors */
  --color-bg: #0A0F1C;
  --color-surface: #111827;
  --color-card: #1A2332;
  --color-border: #2A3548;
  --color-text: #F1F5F9;
  --color-muted: #8B9BB4;
  --color-dim: #5A6A80;

  --color-green: #10B981;
  --color-green-glow: rgba(16, 185, 129, 0.12);
  --color-blue: #3B82F6;
  --color-amber: #F59E0B;
  --color-amber-bg: rgba(245, 158, 11, 0.08);
  --color-purple: #A78BFA;
  --color-red: #EF4444;

  --gradient-primary: linear-gradient(135deg, #10B981, #059669);

  /* Typography */
  --font-sans: "DM Sans", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", monospace;

  /* Spacing */
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 12px;
  --space-lg: 16px;
  --space-xl: 24px;

  /* Radii */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-full: 9999px;
}
```

#### Step 2 — CSS Module per Component

```css
/* components/tax/TaxCard.module.css */
.card {
  padding: var(--space-lg);
  background: var(--color-card);
  border-radius: var(--radius-lg);
  border: 1px solid rgba(16, 185, 129, 0.2);
}

.label {
  font-size: 0.5625rem;
  color: var(--color-green);
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  margin-bottom: var(--space-sm);
}

.value {
  font-size: 1.0625rem;
  font-weight: 700;
  font-family: var(--font-mono);
}
```

### Rules

- **Never use inline styles** in the converted code.
- **Never use hardcoded color values** in components — always reference tokens.
- **Use CSS Modules for component-scoped styles** — not global class names.
- **Use `globals.css` only for tokens, resets, and animations**.
- **Responsive design**: Use CSS `clamp()`, `min()`, and media queries — the v7 has zero responsive considerations.

---

## 4. State Management

### Current Problem
The v7 `App()` component holds **all state**: messages, chat history, transactions, exchange rates, file count, AI busy flag, and current view — all via `useState`. This doesn't scale.

### Strategy: Context + Custom Hooks

```
┌──────────────────────────────────┐
│         ChatProvider             │
│  ┌────────────────────────────┐  │
│  │  messages, history, aiBusy │  │
│  │  sendMessage(), reset()    │  │
│  └────────────────────────────┘  │
│                                  │
│      TransactionProvider         │
│  ┌────────────────────────────┐  │
│  │  transactions, rates       │  │
│  │  addTransactions()         │  │
│  │  toggleExclusion()         │  │
│  │  setRate(), confirmIncome()│  │
│  └────────────────────────────┘  │
└──────────────────────────────────┘
```

### Hook Examples

```typescript
// src/hooks/useChat.ts
export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [history, setHistory] = useState<AIMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = useCallback(async (text: string) => {
    // Add user message to UI
    // Call API route (NOT direct Anthropic fetch)
    // Parse response, add AI message
  }, [history]);

  return { messages, isLoading, sendMessage };
}
```

### Rules

- **No prop drilling past 2 levels** — use context or composition.
- **Keep state close to where it's used** — don't hoist everything to root.
- **Derived state should be computed, not stored**:

```typescript
// ❌ BAD — storing derived state
const [incomeTotal, setIncomeTotal] = useState(0);

// ✅ GOOD — compute from source of truth
const incomeTotal = useMemo(
  () => transactions
    .filter(t => t.type === "credit" && !t.excluded)
    .reduce((sum, t) => sum + toNGN(t), 0),
  [transactions, rates]
);
```

---

## 5. API & Data Layer

### Critical Security Fix

The v7 blueprint **calls the Anthropic API directly from the browser**. This means:
- The API key must be embedded in client code (or proxied unsafely)
- Anyone can inspect network requests and steal the key
- No rate limiting, no input validation

### Solution: Next.js API Route

```typescript
// src/app/api/ai/route.ts
import { NextRequest, NextResponse } from "next/server";

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const SYSTEM_PROMPT = `...`; // Move SYS prompt here

export async function POST(request: NextRequest) {
  // 1. Validate request body
  const body = await request.json();
  const { messages } = body;

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "Invalid messages" }, { status: 400 });
  }

  // 2. Limit message history (last 10)
  const trimmed = messages.slice(-10);

  // 3. Call Anthropic server-side
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 600,
      system: SYSTEM_PROMPT,
      messages: trimmed,
    }),
  });

  const data = await response.json();
  const text = data?.content?.[0]?.text || "Could you rephrase that?";

  return NextResponse.json({ text });
}
```

### Rules

- **API keys only in `.env.local`** — never in client code, never committed.
- **Add `.env.local` to `.gitignore`** immediately.
- **Provide `.env.example`** with placeholder values.
- **Validate all API inputs** on the server side.
- **Add rate limiting** (e.g., `next-rate-limit` or Vercel's built-in).
- **Set timeouts** — the v7 uses 12s, keep that as server-side timeout.

---

## 6. File Parsing & Processing

### Current Problem
- CSV parsing is a single 45-line function with deeply nested conditionals
- PDF parsing dynamically loads pdf.js via DOM script injection (CDN)
- No error boundaries around parsing
- No file size limits

### Standards

- **Install `pdfjs-dist` as a proper npm dependency** — no CDN script injection.
- **Separate parsers into individual modules**: `src/lib/parsers/csv.ts`, `src/lib/parsers/pdf.ts`.
- **Add file validation**:
  - Max file size: 10MB
  - Allowed types: `.csv`, `.txt`, `.pdf`
  - Max files per upload: 5
- **Pure functions** — parsers should take input, return `Transaction[]`, throw on failure.
- **Unit test every parser** with sample bank statement fixtures.

```typescript
// ✅ GOOD — Clean parser interface
export async function parseCSVFile(
  rawText: string,
  fileName: string
): Promise<Transaction[]> {
  const currency = detectCurrency(rawText);
  const lines = rawText.split("\n").filter(Boolean);

  if (lines.length < 2) {
    throw new ParseError("File must contain at least a header row and one data row.");
  }

  const headers = parseHeaders(lines[0]);
  return lines.slice(1)
    .map((line, index) => parseLine(line, headers, index, fileName, currency))
    .filter((tx): tx is Transaction => tx !== null);
}
```

---

## 7. Error Handling

### Current Problem
The v7 blueprint uses bare `catch` blocks with no error information:
```javascript
// ❌ In v7 — errors are silently swallowed
} catch { return null; }
```

### Standards

- **Always type and log errors**:

```typescript
} catch (error) {
  console.error("[AI] Request failed:", error);
  if (error instanceof AbortError) {
    return { error: "Request timed out. Please try again." };
  }
  return { error: "Something went wrong. Please try again." };
}
```

- **Use Error Boundaries** for component-level failures:

```tsx
// src/components/ErrorBoundary.tsx
"use client";
export function ChatErrorBoundary({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary fallback={<ErrorFallback />}>
      {children}
    </ErrorBoundary>
  );
}
```

- **User-facing errors must be helpful** — not "something went wrong."
- **Never expose stack traces or internal details** to users.

---

## 8. Performance

### Rules

- **Use `next/font`** instead of Google Fonts `<link>` tags for zero layout shift.
- **Lazy-load the PDF parser** — don't load `pdfjs-dist` until a PDF is dropped.
- **Use `React.memo`** on `TxRow` — the transaction list can have hundreds of items.
- **Virtualize long lists** — use `react-window` or `@tanstack/react-virtual` for 50+ transaction rows.
- **Debounce the exempt-by-name input** — currently it filters on every keystroke.
- **Use `loading.tsx`** for route-level loading states.
- **Images**: Use `next/image` for any images/logos.

---

## 9. Security

| Issue | v7 Status | Required Fix |
|---|---|---|
| API key exposure | ❌ Key sent from browser | ✅ Server-side API route |
| Input sanitization | ❌ None | ✅ Sanitize chat input, file names |
| XSS via narrations | ❌ Raw text rendered | ✅ React handles this, but audit `dangerouslySetInnerHTML` usage |
| File upload limits | ❌ No limits | ✅ Max size, type, count validation |
| CORS | ❌ Direct API call | ✅ Same-origin API route |
| Rate limiting | ❌ None | ✅ Add per-IP rate limits |
| CSP headers | ❌ None | ✅ Configure in `next.config.ts` |

---

## 10. Testing

### Minimum Requirements

- **Unit tests** for all pure functions:
  - `computeTax()` — verify against manual PIT calculations
  - `parseCSV()` — test with real Nigerian bank statement formats
  - `parsePDF()` — test with sample PDF extracts
  - `categorize()` — verify auto-categorization rules
  - `formatNaira()`, `formatCurrency()` — edge cases (0, negatives, large numbers)
- **Component tests** for interactive components:
  - `TxRow` — expand/collapse, toggle exclusion
  - `TxReview` — filtering, exempt by name
  - `ChatInput` — send on Enter, disabled while loading
- **Integration test**: End-to-end flow from file upload → review → confirm → tax result

### Tools

- **Vitest** or **Jest** for unit tests
- **React Testing Library** for component tests
- **Playwright** for E2E tests

---

## 11. Accessibility

The v7 blueprint has **zero accessibility support**. Fix:

- Add `aria-label` to all icon-only buttons (the ← back button, ↑ send button, 📎 file button).
- Add `role="status"` and `aria-live="polite"` to the typing indicator.
- Ensure color contrast ratios meet WCAG AA (some of the `dim` text on `bg` may fail).
- Add keyboard navigation for transaction rows (currently click-only).
- Use semantic HTML: `<main>`, `<nav>`, `<article>`, `<button>` — not styled `<div>`.
- File input must have a visible label or `aria-label`.

---

## 12. Code Quality Tooling

### Required Config

```jsonc
// .eslintrc.json
{
  "extends": [
    "next/core-web-vitals",
    "next/typescript",
    "plugin:@typescript-eslint/recommended"
  ],
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/no-unused-vars": "error",
    "no-console": ["warn", { "allow": ["error", "warn"] }],
    "prefer-const": "error",
    "react/no-inline-styles": "warn"
  }
}
```

---

## 13. Anti-Patterns from Blueprints — Must Fix

### `window.__setTab` (Dashboard)

The dashboard blueprint uses a **global window mutation** for inter-component communication:

```javascript
// ❌ CRITICAL ANTI-PATTERN — in nexprove-taxhub-dashboard.jsx
window.__setTab = setTab;
// Called from child components:
onClick={() => window.__setTab?.(c.tab)}
```

**Why it's dangerous**:
- Bypasses React's data flow entirely
- Breaks with SSR (no `window` on server)
- Memory leaks, race conditions, untestable

**Fix**: Replace with Next.js `<Link>` routing. Each tab becomes a route (`/dashboard/pit`, etc.).

### Direct Anthropic API calls (v7)

```javascript
// ❌ API key exposed to browser
const r = await fetch("https://api.anthropic.com/v1/messages", {
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ model: "claude-sonnet-4-20250514", ... })
});
```

**Fix**: Proxy through Next.js API route at `/api/ai`.

### CDN Script Injection (v7)

```javascript
// ❌ Dynamic script tag creation
const s = document.createElement("script");
s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
document.head.appendChild(s);
```

**Fix**: `npm install pdfjs-dist`, then `import` or `dynamic import`.

---

## 14. Static Data Separation

### Why

The dashboard blueprint embeds large static data arrays directly inside component functions (checklists with 8+ items, filing guides with 13 steps). This makes components unnecessarily long and the data hard to reuse or translate.

### Rule: Extract all static data to `src/data/` modules

```typescript
// ❌ BAD — Data inside component (current dashboard pattern)
function DocsPage() {
  const checklists = [
    { title: "CIT Filing", items: [
      { doc: "Audited Financial Statements...", format: "PDF", ... },
      // ... 8 more items
    ]},
    // ... 2 more checklists
  ];
  return <div>...</div>;
}

// ✅ GOOD — Data in separate module
// src/data/checklists.ts
export const CIT_CHECKLIST: ChecklistItem[] = [
  { doc: "Audited Financial Statements...", format: "PDF", limit: "200KB", critical: true },
  // ...
];

// src/app/dashboard/docs/page.tsx
import { CIT_CHECKLIST, PIT_CHECKLIST, VAT_CHECKLIST } from "@/data/checklists";
```

### Benefits
- Data is testable independently
- Data is reusable (e.g., feed filing steps to AI prompt)
- Data is translatable (for future i18n)
- Components stay under 150 lines

---

## 15. Dual Tax Regime Pattern

### Context

Nigeria is transitioning from the old tax regime (PITA/CITA) to the **Nigeria Tax Administration 2025 (NTA 2025)** effective January 2026. Both the PIT and CIT calculators must support both regimes.

### Pattern: Regime as Parameter

```typescript
// ✅ GOOD — Regime is a parameter, not a separate function
export function computePIT(
  grossIncome: number,
  regime: "old" | "new",
  annualRent: number = 0
): TaxResult {
  const bands = regime === "old" ? PIT_BANDS_OLD : PIT_BANDS_NEW;
  // ... relief logic differs by regime
  // ... minimum tax only applies to old regime
}
```

### UI Pattern

Each calculator that supports dual regimes should:
1. Default to `"old"` (current filing requirement)
2. Show a clear regime selector with context ("Current PITA" vs "NTA 2025 — From Jan 2026")
3. Display a Badge indicating the active regime
4. Show regime-specific info boxes explaining the calculation method

---

### Commit Conventions

Follow **Conventional Commits**:

```
feat: add TxRow component with expand/collapse
fix: correct CRA relief calculation for edge case
refactor: extract chat logic into useChat hook
docs: add architecture guide
style: convert TaxCard inline styles to CSS Module
```

### Pre-commit

- **Prettier** for formatting (2-space indent, trailing commas)
- **ESLint** for code quality
- **Husky + lint-staged** for pre-commit hooks
