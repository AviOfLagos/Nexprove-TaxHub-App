'use client';

import React, { useState, useMemo } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ResultRow } from '@/components/ui/ResultRow';
import { Badge } from '@/components/ui/Badge';
import { computeCIT } from '@/lib/tax/cit';
import { fmt } from '@/lib/currency';
import { COLORS } from '@/styles/theme';

export default function CITPage() {
  const [turnover, setTurnover] = useState("");
  const [profit, setProfit] = useState("");
  const [regime, setRegime] = useState<'old'|'new'>("old");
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
          <Select label="Tax Regime" value={regime} onChange={(v) => setRegime(v as 'old'|'new')} options={[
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
