import { useState, useMemo, useCallback } from "react";

// ─── Constants ───────────────────────────────────────────────────
const COLORS = {
  bg: "#0B1120",
  surface: "#111827",
  surfaceHover: "#1a2234",
  card: "#1E293B",
  cardHover: "#253347",
  border: "#334155",
  borderLight: "#475569",
  text: "#F8FAFC",
  textMuted: "#94A3B8",
  textDim: "#64748B",
  accent: "#10B981",
  accentGlow: "rgba(16,185,129,0.15)",
  accentHover: "#059669",
  warning: "#F59E0B",
  warningBg: "rgba(245,158,11,0.1)",
  danger: "#EF4444",
  info: "#3B82F6",
  infoBg: "rgba(59,130,246,0.1)",
  purple: "#8B5CF6",
  purpleBg: "rgba(139,92,246,0.1)",
};

const PIT_BANDS_OLD = [
  { min: 0, max: 300000, rate: 0.07 },
  { min: 300000, max: 600000, rate: 0.11 },
  { min: 600000, max: 1100000, rate: 0.15 },
  { min: 1100000, max: 1600000, rate: 0.19 },
  { min: 1600000, max: 3200000, rate: 0.21 },
  { min: 3200000, max: Infinity, rate: 0.24 },
];

const PIT_BANDS_NEW = [
  { min: 0, max: 800000, rate: 0.0 },
  { min: 800000, max: 2800000, rate: 0.15 },
  { min: 2800000, max: 4800000, rate: 0.18 },
  { min: 4800000, max: 6800000, rate: 0.2 },
  { min: 6800000, max: 50000000, rate: 0.23 },
  { min: 50000000, max: Infinity, rate: 0.25 },
];

const fmt = (n) =>
  "₦" +
  Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// ─── Tax Computation Logic ───────────────────────────────────────
function computePIT(grossIncome, regime = "old", annualRent = 0) {
  let taxableIncome, reliefDetails;
  if (regime === "old") {
    const cra1 = Math.max(200000, grossIncome * 0.01);
    const cra2 = grossIncome * 0.2;
    const totalRelief = cra1 + cra2;
    taxableIncome = Math.max(0, grossIncome - totalRelief);
    reliefDetails = { type: "CRA", cra1, cra2, totalRelief };
  } else {
    const rentRelief = Math.min(annualRent * 0.2, 500000);
    taxableIncome = Math.max(0, grossIncome - rentRelief);
    reliefDetails = { type: "Rent Relief", rentRelief };
  }
  const bands = regime === "old" ? PIT_BANDS_OLD : PIT_BANDS_NEW;
  let tax = 0, remaining = taxableIncome, breakdown = [];
  for (const band of bands) {
    if (remaining <= 0) break;
    const width = band.max === Infinity ? remaining : band.max - band.min;
    const taxable = Math.min(remaining, width);
    const t = taxable * band.rate;
    breakdown.push({ ...band, taxable, tax: t });
    tax += t;
    remaining -= taxable;
  }
  const effectiveRate = grossIncome > 0 ? (tax / grossIncome) * 100 : 0;
  const minimumTax = regime === "old" ? grossIncome * 0.01 : 0;
  const finalTax = regime === "old" ? Math.max(tax, minimumTax) : tax;
  return { grossIncome, taxableIncome, tax: finalTax, effectiveRate: grossIncome > 0 ? (finalTax / grossIncome) * 100 : 0, breakdown, reliefDetails, minimumTax, regime };
}

function computeCIT(turnover, profit, regime = "old") {
  let rate, category;
  if (regime === "old") {
    if (turnover <= 25000000) { rate = 0; category = "Small"; }
    else if (turnover <= 100000000) { rate = 0.2; category = "Medium"; }
    else { rate = 0.3; category = "Large"; }
  } else {
    if (turnover <= 50000000) { rate = 0; category = "Small (Exempt)"; }
    else { rate = 0.25; category = "Large"; }
  }
  const cit = profit * rate;
  const tet = regime === "old" ? profit * 0.025 : 0;
  const devLevy = regime === "new" ? profit * 0.04 : 0;
  const itLevy = regime === "old" ? profit * 0.01 : 0;
  const total = cit + tet + devLevy + itLevy;
  return { turnover, profit, rate, category, cit, tet, devLevy, itLevy, total, regime };
}

function computeVAT(sales, purchases) {
  const outputVAT = sales * 0.075;
  const inputVAT = purchases * 0.075;
  const netVAT = Math.max(0, outputVAT - inputVAT);
  return { sales, purchases, outputVAT, inputVAT, netVAT };
}

function computeWHT(amount, type, isResident = true) {
  const rates = {
    professional: { resident: 0.05, nonResident: 0.10 },
    contract: { resident: 0.05, nonResident: 0.075 },
    management: { resident: 0.05, nonResident: 0.10 },
    rent: { resident: 0.10, nonResident: 0.10 },
    dividend: { resident: 0.10, nonResident: 0.10 },
    interest: { resident: 0.10, nonResident: 0.10 },
    royalty: { resident: 0.05, nonResident: 0.10 },
    directors: { resident: 0.15, nonResident: 0.20 },
    goods: { resident: 0.02, nonResident: 0.02 },
  };
  const r = rates[type] || rates.professional;
  const rate = isResident ? r.resident : r.nonResident;
  const wht = amount * rate;
  return { amount, type, isResident, rate, wht };
}

// ─── Components ──────────────────────────────────────────────────
const Input = ({ label, value, onChange, prefix = "₦", suffix, type = "number", placeholder }) => (
  <div style={{ marginBottom: 16 }}>
    <label style={{ display: "block", fontSize: 12, color: COLORS.textMuted, marginBottom: 6, fontWeight: 500, letterSpacing: "0.05em", textTransform: "uppercase" }}>{label}</label>
    <div style={{ display: "flex", alignItems: "center", background: COLORS.bg, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: "0 12px", transition: "border 0.2s" }}>
      {prefix && <span style={{ color: COLORS.textDim, fontSize: 14, marginRight: 4 }}>{prefix}</span>}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || "0"}
        style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: COLORS.text, fontSize: 16, padding: "12px 0", fontFamily: "'JetBrains Mono', monospace" }}
      />
      {suffix && <span style={{ color: COLORS.textDim, fontSize: 13 }}>{suffix}</span>}
    </div>
  </div>
);

const Select = ({ label, value, onChange, options }) => (
  <div style={{ marginBottom: 16 }}>
    <label style={{ display: "block", fontSize: 12, color: COLORS.textMuted, marginBottom: 6, fontWeight: 500, letterSpacing: "0.05em", textTransform: "uppercase" }}>{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{ width: "100%", background: COLORS.bg, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, fontSize: 14, padding: "12px", outline: "none", cursor: "pointer" }}
    >
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
);

const ResultRow = ({ label, value, highlight, sub }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${COLORS.border}22` }}>
    <div>
      <span style={{ color: sub ? COLORS.textDim : COLORS.textMuted, fontSize: sub ? 12 : 14 }}>{label}</span>
    </div>
    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: highlight ? 18 : 14, fontWeight: highlight ? 700 : 400, color: highlight ? COLORS.accent : COLORS.text }}>{value}</span>
  </div>
);

const Badge = ({ children, color = COLORS.accent, bg }) => (
  <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600, background: bg || `${color}22`, color, letterSpacing: "0.04em", textTransform: "uppercase" }}>{children}</span>
);

const TabButton = ({ active, onClick, children, icon }) => (
  <button onClick={onClick} style={{
    display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 8, border: "none",
    background: active ? COLORS.accentGlow : "transparent", color: active ? COLORS.accent : COLORS.textMuted,
    fontSize: 13, fontWeight: active ? 600 : 400, cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap",
    borderLeft: active ? `2px solid ${COLORS.accent}` : "2px solid transparent",
  }}>
    <span style={{ fontSize: 16 }}>{icon}</span>{children}
  </button>
);

const ComingSoonBadge = () => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 20, background: COLORS.warningBg, border: `1px solid ${COLORS.warning}33` }}>
    <span style={{ fontSize: 12 }}>🚧</span>
    <span style={{ fontSize: 11, fontWeight: 600, color: COLORS.warning, letterSpacing: "0.06em", textTransform: "uppercase" }}>Coming Soon</span>
  </div>
);

// ─── Page Components ─────────────────────────────────────────────
function DashboardPage() {
  const cards = [
    { icon: "👤", title: "Personal Income Tax", desc: "PIT calculator with old & NTA 2025 regimes", tab: "pit", color: COLORS.accent },
    { icon: "🏢", title: "Company Income Tax", desc: "CIT computation for small, medium & large", tab: "cit", color: COLORS.info },
    { icon: "📊", title: "VAT Calculator", desc: "Output VAT, input credits & net payable", tab: "vat", color: COLORS.purple },
    { icon: "✂️", title: "Withholding Tax", desc: "WHT rates by payment type & residency", tab: "wht", color: COLORS.warning },
    { icon: "📋", title: "Document Prep", desc: "Checklists & file optimization guides", tab: "docs", color: "#EC4899" },
    { icon: "🗺️", title: "Filing Guide", desc: "Step-by-step TaxProMax walkthrough", tab: "guide", color: "#06B6D4" },
  ];
  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 28, fontWeight: 700, color: COLORS.text, margin: 0, lineHeight: 1.3 }}>Tax Filing Hub</h2>
        <p style={{ color: COLORS.textMuted, fontSize: 14, margin: "8px 0 0", lineHeight: 1.6 }}>Compute obligations, prepare documents, and get step-by-step filing instructions for Nigerian taxes.</p>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 28, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 200, padding: 16, borderRadius: 10, background: `linear-gradient(135deg, ${COLORS.accent}15, ${COLORS.accent}05)`, border: `1px solid ${COLORS.accent}33` }}>
          <div style={{ fontSize: 11, color: COLORS.accent, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>2025 Filing Deadline</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.text, fontFamily: "'JetBrains Mono', monospace" }}>March 31, 2026</div>
          <div style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 2 }}>Individual PIT returns</div>
        </div>
        <div style={{ flex: 1, minWidth: 200, padding: 16, borderRadius: 10, background: `linear-gradient(135deg, ${COLORS.warning}15, ${COLORS.warning}05)`, border: `1px solid ${COLORS.warning}33` }}>
          <div style={{ fontSize: 11, color: COLORS.warning, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>New Regime</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.text, fontFamily: "'JetBrains Mono', monospace" }}>NTA 2025</div>
          <div style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 2 }}>Effective Jan 1, 2026</div>
        </div>
        <div style={{ flex: 1, minWidth: 200, padding: 16, borderRadius: 10, background: `linear-gradient(135deg, ${COLORS.info}15, ${COLORS.info}05)`, border: `1px solid ${COLORS.info}33` }}>
          <div style={{ fontSize: 11, color: COLORS.info, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>Late Filing Penalty</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.text, fontFamily: "'JetBrains Mono', monospace" }}>₦100,000</div>
          <div style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 2 }}>First month (NTA 2025)</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
        {cards.map((c) => (
          <button key={c.tab} onClick={() => window.__setTab?.(c.tab)} style={{
            textAlign: "left", padding: 20, borderRadius: 12, background: COLORS.card, border: `1px solid ${COLORS.border}`,
            cursor: "pointer", transition: "all 0.2s", position: "relative", overflow: "hidden",
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = c.color + "66"; e.currentTarget.style.background = COLORS.cardHover; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = COLORS.border; e.currentTarget.style.background = COLORS.card; }}
          >
            <div style={{ position: "absolute", top: 0, right: 0, width: 80, height: 80, background: `radial-gradient(circle at top right, ${c.color}11, transparent)` }} />
            <div style={{ fontSize: 28, marginBottom: 10 }}>{c.icon}</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: COLORS.text, marginBottom: 4 }}>{c.title}</div>
            <div style={{ fontSize: 12, color: COLORS.textDim, lineHeight: 1.5 }}>{c.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function PITPage() {
  const [gross, setGross] = useState("");
  const [rent, setRent] = useState("");
  const [regime, setRegime] = useState("old");
  const result = useMemo(() => gross ? computePIT(Number(gross), regime, Number(rent) || 0) : null, [gross, rent, regime]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: COLORS.text, margin: 0 }}>Personal Income Tax</h2>
          <p style={{ color: COLORS.textMuted, fontSize: 13, margin: "4px 0 0" }}>Compute PIT under both old PITA and new NTA 2025 regimes</p>
        </div>
        <Badge color={regime === "old" ? COLORS.info : COLORS.accent}>{regime === "old" ? "PITA (Current)" : "NTA 2025"}</Badge>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div style={{ padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
          <h3 style={{ fontSize: 13, color: COLORS.textMuted, margin: "0 0 16px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>Input</h3>
          <Select label="Tax Regime" value={regime} onChange={setRegime} options={[
            { value: "old", label: "Current (PITA) — 2025 Filing" },
            { value: "new", label: "NTA 2025 — From Jan 2026" },
          ]} />
          <Input label="Annual Gross Income" value={gross} onChange={setGross} placeholder="e.g. 5000000" />
          {regime === "new" && <Input label="Annual Rent Paid" value={rent} onChange={setRent} placeholder="For Rent Relief (max ₦500k)" />}

          <div style={{ marginTop: 16, padding: 12, background: COLORS.bg, borderRadius: 8, fontSize: 12, color: COLORS.textDim, lineHeight: 1.6 }}>
            {regime === "old"
              ? "CRA = Higher of ₦200,000 or 1% of gross + 20% of gross. Minimum tax = 1% of total income."
              : "First ₦800,000 is tax-free. Rent Relief = 20% of annual rent, capped at ₦500,000. No minimum tax."}
          </div>
        </div>

        <div style={{ padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
          <h3 style={{ fontSize: 13, color: COLORS.textMuted, margin: "0 0 16px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>Result</h3>
          {result ? (
            <div>
              <ResultRow label="Gross Income" value={fmt(result.grossIncome)} />
              {result.reliefDetails.type === "CRA" ? (
                <>
                  <ResultRow label="CRA (higher of ₦200k/1%)" value={fmt(result.reliefDetails.cra1)} sub />
                  <ResultRow label="CRA (20% of gross)" value={fmt(result.reliefDetails.cra2)} sub />
                  <ResultRow label="Total Relief" value={fmt(result.reliefDetails.totalRelief)} />
                </>
              ) : (
                <ResultRow label="Rent Relief" value={fmt(result.reliefDetails.rentRelief)} />
              )}
              <ResultRow label="Taxable Income" value={fmt(result.taxableIncome)} />
              <div style={{ margin: "12px 0 8px", fontSize: 11, color: COLORS.textDim, textTransform: "uppercase", letterSpacing: "0.06em" }}>Band Breakdown</div>
              {result.breakdown.filter(b => b.taxable > 0).map((b, i) => (
                <ResultRow key={i} label={`${(b.rate * 100).toFixed(0)}% on ${fmt(b.taxable)}`} value={fmt(b.tax)} sub />
              ))}
              {regime === "old" && result.minimumTax > result.tax && (
                <ResultRow label="Minimum Tax (1%)" value={fmt(result.minimumTax)} />
              )}
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: `2px solid ${COLORS.accent}33` }}>
                <ResultRow label="Total Tax Payable" value={fmt(result.tax)} highlight />
                <ResultRow label="Effective Rate" value={result.effectiveRate.toFixed(2) + "%"} />
                <ResultRow label="Monthly PAYE" value={fmt(result.tax / 12)} />
              </div>
            </div>
          ) : (
            <div style={{ padding: 40, textAlign: "center", color: COLORS.textDim, fontSize: 13 }}>Enter your gross income to compute PIT</div>
          )}
        </div>
      </div>
    </div>
  );
}

function CITPage() {
  const [turnover, setTurnover] = useState("");
  const [profit, setProfit] = useState("");
  const [regime, setRegime] = useState("old");
  const result = useMemo(() => turnover && profit ? computeCIT(Number(turnover), Number(profit), regime) : null, [turnover, profit, regime]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: COLORS.text, margin: 0 }}>Company Income Tax</h2>
          <p style={{ color: COLORS.textMuted, fontSize: 13, margin: "4px 0 0" }}>CIT computation with graduated rates and levies</p>
        </div>
        <Badge color={regime === "old" ? COLORS.info : COLORS.accent}>{regime === "old" ? "CITA (Current)" : "NTA 2025"}</Badge>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div style={{ padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
          <h3 style={{ fontSize: 13, color: COLORS.textMuted, margin: "0 0 16px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>Input</h3>
          <Select label="Tax Regime" value={regime} onChange={setRegime} options={[
            { value: "old", label: "Current (CITA) — 2025 Filing" },
            { value: "new", label: "NTA 2025 — From April 2026" },
          ]} />
          <Input label="Annual Turnover" value={turnover} onChange={setTurnover} />
          <Input label="Assessable Profit" value={profit} onChange={setProfit} />
        </div>

        <div style={{ padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
          <h3 style={{ fontSize: 13, color: COLORS.textMuted, margin: "0 0 16px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>Result</h3>
          {result ? (
            <div>
              <div style={{ marginBottom: 16, display: "flex", gap: 8 }}>
                <Badge color={result.rate === 0 ? COLORS.accent : COLORS.warning}>{result.category}</Badge>
                <Badge color={COLORS.info}>{(result.rate * 100).toFixed(0)}% CIT Rate</Badge>
              </div>
              <ResultRow label="Turnover" value={fmt(result.turnover)} />
              <ResultRow label="Assessable Profit" value={fmt(result.profit)} />
              <ResultRow label="CIT" value={fmt(result.cit)} />
              {regime === "old" ? (
                <>
                  <ResultRow label="Tertiary Education Tax (2.5%)" value={fmt(result.tet)} sub />
                  <ResultRow label="IT Levy (1%)" value={fmt(result.itLevy)} sub />
                </>
              ) : (
                <ResultRow label="Development Levy (4%)" value={fmt(result.devLevy)} sub />
              )}
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: `2px solid ${COLORS.accent}33` }}>
                <ResultRow label="Total Tax Liability" value={fmt(result.total)} highlight />
              </div>
            </div>
          ) : (
            <div style={{ padding: 40, textAlign: "center", color: COLORS.textDim, fontSize: 13 }}>Enter turnover and profit to compute CIT</div>
          )}
        </div>
      </div>
    </div>
  );
}

function VATPage() {
  const [sales, setSales] = useState("");
  const [purchases, setPurchases] = useState("");
  const result = useMemo(() => sales ? computeVAT(Number(sales), Number(purchases) || 0) : null, [sales, purchases]);

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: COLORS.text, margin: "0 0 4px" }}>VAT Calculator</h2>
      <p style={{ color: COLORS.textMuted, fontSize: 13, margin: "0 0 24px" }}>Compute output VAT, input VAT credits, and net payable at 7.5%</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div style={{ padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
          <Input label="Total Taxable Sales (excl. VAT)" value={sales} onChange={setSales} />
          <Input label="Total Taxable Purchases (excl. VAT)" value={purchases} onChange={setPurchases} />
          <div style={{ padding: 12, background: COLORS.bg, borderRadius: 8, fontSize: 12, color: COLORS.textDim, lineHeight: 1.6 }}>
            VAT rate: 7.5%. Filed monthly by the 21st. Exempt: medical, education, basic food. From 2026: essential goods become zero-rated with full input recovery.
          </div>
        </div>
        <div style={{ padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
          {result ? (
            <div>
              <ResultRow label="Taxable Sales" value={fmt(result.sales)} />
              <ResultRow label="Output VAT (7.5%)" value={fmt(result.outputVAT)} />
              <ResultRow label="Taxable Purchases" value={fmt(result.purchases)} />
              <ResultRow label="Input VAT Credit" value={`(${fmt(result.inputVAT)})`} />
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: `2px solid ${COLORS.accent}33` }}>
                <ResultRow label="Net VAT Payable" value={fmt(result.netVAT)} highlight />
              </div>
            </div>
          ) : (
            <div style={{ padding: 40, textAlign: "center", color: COLORS.textDim, fontSize: 13 }}>Enter sales figures to compute VAT</div>
          )}
        </div>
      </div>
    </div>
  );
}

function WHTPage() {
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("professional");
  const [resident, setResident] = useState("yes");
  const result = useMemo(() => amount ? computeWHT(Number(amount), type, resident === "yes") : null, [amount, type, resident]);

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: COLORS.text, margin: "0 0 4px" }}>Withholding Tax</h2>
      <p style={{ color: COLORS.textMuted, fontSize: 13, margin: "0 0 24px" }}>2025 WHT rates per Deduction of Tax at Source Regulations</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div style={{ padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
          <Input label="Payment Amount" value={amount} onChange={setAmount} />
          <Select label="Payment Type" value={type} onChange={setType} options={[
            { value: "professional", label: "Professional / Technical Services" },
            { value: "contract", label: "All Types of Contracts" },
            { value: "management", label: "Management / Consultancy" },
            { value: "rent", label: "Rent" },
            { value: "dividend", label: "Dividend" },
            { value: "interest", label: "Interest" },
            { value: "royalty", label: "Royalty" },
            { value: "directors", label: "Directors' Fees" },
            { value: "goods", label: "Sale of Goods" },
          ]} />
          <Select label="Recipient Residency" value={resident} onChange={setResident} options={[
            { value: "yes", label: "Nigerian Resident" },
            { value: "no", label: "Non-Resident" },
          ]} />
        </div>
        <div style={{ padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
          {result ? (
            <div>
              <ResultRow label="Payment Amount" value={fmt(result.amount)} />
              <ResultRow label="WHT Rate" value={(result.rate * 100).toFixed(0) + "%"} />
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: `2px solid ${COLORS.accent}33` }}>
                <ResultRow label="WHT to Deduct" value={fmt(result.wht)} highlight />
                <ResultRow label="Net Payment to Recipient" value={fmt(result.amount - result.wht)} />
              </div>
              <div style={{ marginTop: 16, padding: 12, background: COLORS.warningBg, borderRadius: 8, fontSize: 12, color: COLORS.warning, lineHeight: 1.6 }}>
                ⚠️ Recipients without a valid TIN face <strong>double</strong> the WHT rate. WHT remittance is due by the 21st of the following month.
              </div>
            </div>
          ) : (
            <div style={{ padding: 40, textAlign: "center", color: COLORS.textDim, fontSize: 13 }}>Enter payment details to compute WHT</div>
          )}
        </div>
      </div>
    </div>
  );
}

function DocsPage() {
  const checklists = [
    {
      title: "Company Income Tax (CIT) Filing",
      items: [
        { doc: "Audited Financial Statements (IFRS-compliant)", format: "PDF", limit: "200KB", critical: true },
        { doc: "Tax Computation Schedule", format: "PDF", limit: "200KB", critical: true },
        { doc: "Capital Allowance Schedule (by asset class)", format: "Excel", limit: "200KB", critical: true },
        { doc: "Self-Assessment Form (CIT 001)", format: "PDF", limit: "200KB", critical: false },
        { doc: "WHT Credit Notes", format: "PDF", limit: "200KB", critical: false },
        { doc: "Evidence of Prior Tax Payments", format: "PDF", limit: "200KB", critical: false },
        { doc: "Memorandum & Articles of Association", format: "PDF", limit: "200KB", critical: false },
        { doc: "Certificate of Incorporation + TIN Certificate", format: "PDF", limit: "200KB", critical: false },
      ],
    },
    {
      title: "Personal Income Tax (PIT) Filing",
      items: [
        { doc: "Completed Form A (Self-Assessment)", format: "PDF", limit: "—", critical: true },
        { doc: "Employment letter / appointment letter", format: "PDF", limit: "—", critical: false },
        { doc: "Payslips or salary schedule (12 months)", format: "PDF/Excel", limit: "—", critical: true },
        { doc: "Evidence of other income sources", format: "PDF", limit: "—", critical: false },
        { doc: "PAYE deduction evidence (Form H1 from employer)", format: "PDF", limit: "—", critical: true },
        { doc: "TIN certificate", format: "PDF", limit: "—", critical: true },
        { doc: "Rent receipts (for NTA 2025 Rent Relief)", format: "PDF", limit: "—", critical: false },
      ],
    },
    {
      title: "VAT Filing (Monthly)",
      items: [
        { doc: "Sales schedule (max 1,000 items per upload)", format: "Excel template", limit: "TaxProMax", critical: true },
        { doc: "Purchase schedule with supplier TINs", format: "Excel template", limit: "TaxProMax", critical: true },
        { doc: "Exempt goods/services schedule", format: "Online form", limit: "—", critical: false },
        { doc: "Zero-rated items schedule", format: "Online form", limit: "—", critical: false },
      ],
    },
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: COLORS.text, margin: 0 }}>Document Preparation</h2>
          <p style={{ color: COLORS.textMuted, fontSize: 13, margin: "4px 0 0" }}>Checklists, format specs, and file optimization guides</p>
        </div>
        <ComingSoonBadge />
      </div>

      <div style={{ padding: 16, background: COLORS.warningBg, borderRadius: 10, border: `1px solid ${COLORS.warning}33`, marginBottom: 24 }}>
        <div style={{ fontSize: 13, color: COLORS.warning, fontWeight: 600, marginBottom: 6 }}>⚡ Critical: TaxProMax 200KB File Limit</div>
        <div style={{ fontSize: 12, color: COLORS.textMuted, lineHeight: 1.6 }}>
          FIRS TaxProMax limits document uploads to <strong style={{ color: COLORS.text }}>200KB per file</strong>. Audited accounts regularly exceed this. Use our document optimizer (coming soon) to compress, split, and format PDFs for upload. For now: export at 72 DPI, remove images, use PDF compression tools.
        </div>
      </div>

      {checklists.map((cl, i) => (
        <div key={i} style={{ marginBottom: 20, padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, color: COLORS.text, margin: "0 0 16px" }}>{cl.title}</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {cl.items.map((item, j) => (
              <div key={j} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: COLORS.bg, borderRadius: 8, fontSize: 13 }}>
                <span style={{ fontSize: 16 }}>{item.critical ? "🔴" : "🟡"}</span>
                <span style={{ flex: 1, color: COLORS.text }}>{item.doc}</span>
                <Badge color={COLORS.info}>{item.format}</Badge>
                {item.limit !== "—" && <Badge color={COLORS.textDim} bg={COLORS.surface}>{item.limit}</Badge>}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function GuidePage() {
  const steps = [
    {
      phase: "Pre-Filing",
      color: COLORS.info,
      items: [
        { step: "1", title: "Obtain your TIN", detail: "Visit apps.firs.gov.ng/tinverification to verify. If unregistered: corporates auto-get TIN from CAC at incorporation. Individuals: register at tin.jtb.gov.ng with BVN or NIN." },
        { step: "2", title: "Register on TaxProMax", detail: "Go to taxpromax.firs.gov.ng/search → Select registration source (CAC/State/Individual) → Provide RC number, directors' info, email, ID, proof of address → FIRS processes in 2–5 working days." },
        { step: "3", title: "Prepare documents", detail: "Use the Document Prep checklist. Compress all PDFs to under 200KB. For VAT: download the Excel template from TaxProMax for sales/purchase schedules." },
      ],
    },
    {
      phase: "CIT Filing on TaxProMax",
      color: COLORS.accent,
      items: [
        { step: "4", title: "Login & navigate to Assessment", detail: "Login at taxpromax.firs.gov.ng/taxpayer/login → Dashboard → Assessment → Select Company Income Tax → Insert period." },
        { step: "5", title: "Upload required documents", detail: "Upload: Audited Accounts (PDF ≤200KB), Tax Computation (PDF), Notes to Account (Excel), Memo & Articles (PDF). Numbers must be entered WITHOUT commas." },
        { step: "6", title: "Complete self-assessment", detail: "Fill in taxable profit, capital allowances, tax payable. System auto-computes based on your turnover bracket. Select payment installments (2, 3, or 4)." },
        { step: "7", title: "Submit & pay", detail: "Declaration checkbox → Submit → System generates Remita Payment Reference (RRR) → Pay online or at any bank branch using the RRR." },
      ],
    },
    {
      phase: "VAT Filing on TaxProMax",
      color: COLORS.purple,
      items: [
        { step: "8", title: "Navigate to VAT Assessment", detail: "Dashboard → Assessment → Select VAT → Insert period → Process → Confirm → Taxes Due → Process to commence filing." },
        { step: "9", title: "Complete three schedules", detail: "Schedule 1: Exempt goods/services. Schedule 2: Zero-rated items. Schedule 3: Sales adjustments. Upload sales schedule (max 1,000 transactions per batch)." },
        { step: "10", title: "Enter totals & submit", detail: "Enter total sales exclusive of VAT → System auto-computes output VAT, deducts input credits → Declaration → Submit → Pay via RRR." },
      ],
    },
    {
      phase: "PIT Filing (State Level)",
      color: COLORS.warning,
      items: [
        { step: "11", title: "Identify your state IRS", detail: "PIT is filed with the SIRS where you RESIDE (not work). Lagos: etax.lirs.net. FCT: fctirs.gov.ng. Other states may require in-person filing." },
        { step: "12", title: "Complete Form A", detail: "Declare all income: employment, rental, investments, freelance. Attach payslips, Form H1, TIN certificate. For NTA 2025: claim Rent Relief with receipts." },
        { step: "13", title: "Submit & obtain TCC", detail: "Submit Form A by March 31. After assessment is processed and tax paid, apply for Tax Clearance Certificate (TCC) — required for government contracts, loans, forex." },
      ],
    },
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: COLORS.text, margin: 0 }}>Step-by-Step Filing Guide</h2>
          <p style={{ color: COLORS.textMuted, fontSize: 13, margin: "4px 0 0" }}>Complete walkthrough for filing on TaxProMax and state portals</p>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {steps.map((phase, pi) => (
          <div key={pi} style={{ padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}`, borderLeft: `3px solid ${phase.color}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <Badge color={phase.color}>{phase.phase}</Badge>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {phase.items.map((item, i) => (
                <div key={i} style={{ display: "flex", gap: 14, padding: "12px 14px", background: COLORS.bg, borderRadius: 8 }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: `${phase.color}22`, display: "flex", alignItems: "center", justifyContent: "center", color: phase.color, fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{item.step}</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.text, marginBottom: 4 }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: COLORS.textMuted, lineHeight: 1.7 }}>{item.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 24, padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, color: COLORS.text, margin: 0 }}>Direct Submission to FIRS</h3>
          <ComingSoonBadge />
        </div>
        <p style={{ fontSize: 13, color: COLORS.textMuted, lineHeight: 1.7, margin: 0 }}>
          Automated filing directly from Nexprove TaxHub to TaxProMax and state portals is under development. For now, use the calculators above to compute your obligations and follow the step-by-step guide to file manually. We're pursuing FIRS e-Invoicing Access Point Provider licensing for direct integration.
        </p>
      </div>
    </div>
  );
}

function SubmitPage() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, textAlign: "center", padding: 40 }}>
      <div style={{ width: 80, height: 80, borderRadius: 20, background: COLORS.warningBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, marginBottom: 24 }}>🚀</div>
      <h2 style={{ fontSize: 24, fontWeight: 700, color: COLORS.text, margin: "0 0 12px" }}>Auto-Filing Coming Soon</h2>
      <p style={{ color: COLORS.textMuted, fontSize: 14, lineHeight: 1.7, maxWidth: 480, margin: "0 0 24px" }}>
        We're building direct integration with FIRS TaxProMax and state IRS portals. Once live, you'll be able to compute, prepare, and submit your tax returns — all from Nexprove TaxHub.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
        {["FIRS TaxProMax auto-submission", "LIRS eTax portal integration", "Multi-state PAYE batch filing", "e-Invoicing (MBS Access Point)", "Document auto-compression & upload"].map((f, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 20px", background: COLORS.card, borderRadius: 8, border: `1px solid ${COLORS.border}`, fontSize: 13, color: COLORS.textMuted }}>
            <span style={{ color: COLORS.warning }}>◻</span>{f}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────
export default function NexproveTaxHub() {
  const [tab, setTab] = useState("dashboard");
  window.__setTab = setTab;

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: "⊞" },
    { id: "pit", label: "Personal Tax", icon: "👤" },
    { id: "cit", label: "Company Tax", icon: "🏢" },
    { id: "vat", label: "VAT", icon: "📊" },
    { id: "wht", label: "Withholding Tax", icon: "✂️" },
    { id: "docs", label: "Doc Prep", icon: "📋" },
    { id: "guide", label: "Filing Guide", icon: "🗺️" },
    { id: "submit", label: "Submit", icon: "🚀" },
  ];

  const pages = { dashboard: DashboardPage, pit: PITPage, cit: CITPage, vat: VATPage, wht: WHTPage, docs: DocsPage, guide: GuidePage, submit: SubmitPage };
  const Page = pages[tab] || DashboardPage;

  return (
    <div style={{ display: "flex", height: "100vh", background: COLORS.bg, fontFamily: "'DM Sans', 'Segoe UI', sans-serif", color: COLORS.text, overflow: "hidden" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet" />

      {/* Sidebar */}
      <div style={{ width: 220, background: COLORS.surface, borderRight: `1px solid ${COLORS.border}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <div style={{ padding: "20px 16px", borderBottom: `1px solid ${COLORS.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: `linear-gradient(135deg, ${COLORS.accent}, #059669)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 700, color: "#fff" }}>N</div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: COLORS.text, letterSpacing: "-0.02em" }}>Nexprove</div>
              <div style={{ fontSize: 10, color: COLORS.accent, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>TaxHub</div>
            </div>
          </div>
        </div>

        <div style={{ flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto" }}>
          {tabs.map((t) => (
            <TabButton key={t.id} active={tab === t.id} onClick={() => setTab(t.id)} icon={t.icon}>{t.label}</TabButton>
          ))}
        </div>

        <div style={{ padding: 12, borderTop: `1px solid ${COLORS.border}` }}>
          <div style={{ padding: 12, background: COLORS.bg, borderRadius: 8, fontSize: 11, color: COLORS.textDim, lineHeight: 1.5, textAlign: "center" }}>
            Built by <span style={{ color: COLORS.accent, fontWeight: 600 }}>nexprove.com</span>
            <br />Nigerian Tax Filing MVP
          </div>
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, overflowY: "auto", padding: "28px 32px" }}>
        <Page />
      </div>
    </div>
  );
}
