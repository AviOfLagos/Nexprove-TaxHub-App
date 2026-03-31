import React from 'react';
import { COLORS } from '@/styles/theme';

interface ResultRowProps {
  label: string;
  value: string | number;
  highlight?: boolean;
  sub?: boolean;
}

export const ResultRow = ({ label, value, highlight, sub }: ResultRowProps) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${COLORS.border}22` }}>
    <div>
      <span style={{ color: sub ? COLORS.textDim : COLORS.textMuted, fontSize: sub ? 12 : 14 }}>{label}</span>
    </div>
    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: highlight ? 18 : 14, fontWeight: highlight ? 700 : 400, color: highlight ? COLORS.accent : COLORS.text }}>{value}</span>
  </div>
);
