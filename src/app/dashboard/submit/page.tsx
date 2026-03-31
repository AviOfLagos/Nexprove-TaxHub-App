'use client';

import React from 'react';
import { COLORS } from '@/styles/theme';

export default function SubmitPage() {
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
