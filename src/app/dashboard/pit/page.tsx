'use client';

import React, { useState, useMemo } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ResultRow } from '@/components/ui/ResultRow';
import { Badge } from '@/components/ui/Badge';
import { computePIT } from '@/lib/tax/pit';
import { fmt } from '@/lib/currency';
import { COLORS } from '@/styles/theme';

export default function PITPage() {
  const [gross, setGross] = useState("");
  const [rent, setRent] = useState("");
  const [regime, setRegime] = useState<'old' | 'new'>("old");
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
          <Select label="Tax Regime" value={regime} onChange={(v) => setRegime(v as 'old' | 'new')} options={[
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
              {result.reliefDetails?.type === "CRA" ? (
                <>
                  <ResultRow label="CRA (higher of ₦200k/1%)" value={fmt(result.reliefDetails.cra1)} sub />
                  <ResultRow label="CRA (20% of gross)" value={fmt(result.reliefDetails.cra2)} sub />
                  <ResultRow label="Total Relief" value={fmt(result.reliefDetails.totalRelief)} />
                </>
              ) : (
                <ResultRow label="Rent Relief" value={fmt(result.reliefDetails?.rentRelief || 0)} />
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
