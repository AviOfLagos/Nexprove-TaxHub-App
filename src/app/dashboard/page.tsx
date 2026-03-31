'use client';

import React from 'react';
import Link from 'next/link';
import { COLORS } from '@/styles/theme';

export default function DashboardPage() {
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
          <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.text, fontFamily: 'var(--font-mono), monospace' }}>March 31, 2026</div>
          <div style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 2 }}>Individual PIT returns</div>
        </div>
        <div style={{ flex: 1, minWidth: 200, padding: 16, borderRadius: 10, background: `linear-gradient(135deg, ${COLORS.warning}15, ${COLORS.warning}05)`, border: `1px solid ${COLORS.warning}33` }}>
          <div style={{ fontSize: 11, color: COLORS.warning, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>New Regime</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.text, fontFamily: 'var(--font-mono), monospace' }}>NTA 2025</div>
          <div style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 2 }}>Effective Jan 1, 2026</div>
        </div>
        <div style={{ flex: 1, minWidth: 200, padding: 16, borderRadius: 10, background: `linear-gradient(135deg, ${COLORS.info}15, ${COLORS.info}05)`, border: `1px solid ${COLORS.info}33` }}>
          <div style={{ fontSize: 11, color: COLORS.info, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>Late Filing Penalty</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.text, fontFamily: 'var(--font-mono), monospace' }}>₦100,000</div>
          <div style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 2 }}>First month (NTA 2025)</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
        {cards.map((c) => (
          <Link href={`/dashboard/${c.tab}`} key={c.tab} style={{ textDecoration: 'none' }}>
            <div style={{
              textAlign: "left", padding: 20, borderRadius: 12, background: COLORS.card, border: `1px solid ${COLORS.border}`,
              cursor: "pointer", transition: "all 0.2s", position: "relative", overflow: "hidden", height: '100%'
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = c.color + "66"; e.currentTarget.style.background = COLORS.cardHover; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = COLORS.border; e.currentTarget.style.background = COLORS.card; }}
            >
              <div style={{ position: "absolute", top: 0, right: 0, width: 80, height: 80, background: `radial-gradient(circle at top right, ${c.color}11, transparent)` }} />
              <div style={{ fontSize: 28, marginBottom: 10 }}>{c.icon}</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: COLORS.text, marginBottom: 4 }}>{c.title}</div>
              <div style={{ fontSize: 12, color: COLORS.textDim, lineHeight: 1.5 }}>{c.desc}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
