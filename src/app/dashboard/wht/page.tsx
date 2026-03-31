'use client';

import React, { useState, useMemo } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ResultRow } from '@/components/ui/ResultRow';
import { computeWHT, WHTPaymentType } from '@/lib/tax/wht';
import { fmt } from '@/lib/currency';
import { COLORS } from '@/styles/theme';

export default function WHTPage() {
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<WHTPaymentType>("professional");
  const [resident, setResident] = useState("yes");
  const result = useMemo(() => amount ? computeWHT(Number(amount), type, resident === "yes") : null, [amount, type, resident]);

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: COLORS.text, margin: "0 0 4px" }}>Withholding Tax</h2>
      <p style={{ color: COLORS.textMuted, fontSize: 13, margin: "0 0 24px" }}>2025 WHT rates per Deduction of Tax at Source Regulations</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div style={{ padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
          <Input label="Payment Amount" value={amount} onChange={setAmount} />
          <Select label="Payment Type" value={type} onChange={(v) => setType(v as WHTPaymentType)} options={[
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
