'use client';

import React from 'react';
import { Badge } from '@/components/ui/Badge';
import { ComingSoonBadge } from '@/components/ui/ComingSoonBadge';
import { COLORS } from '@/styles/theme';

export default function DocsPage() {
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
