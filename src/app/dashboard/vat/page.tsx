'use client';

import React, { useState, useMemo } from 'react';
import { Input } from '@/components/ui/Input';
import { ResultRow } from '@/components/ui/ResultRow';
import { computeVAT } from '@/lib/tax/vat';
import { fmt } from '@/lib/currency';
import { COLORS } from '@/styles/theme';

export default function VATPage() {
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
