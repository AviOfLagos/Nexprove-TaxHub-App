import React from 'react';
import { COLORS } from '@/styles/theme';

interface InputProps {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  prefix?: string;
  suffix?: string;
  type?: string;
  placeholder?: string;
}

export const Input = ({ label, value, onChange, prefix = "₦", suffix, type = "number", placeholder }: InputProps) => (
  <div style={{ marginBottom: 16 }}>
    <label style={{ display: "block", fontSize: 12, color: COLORS.textMuted, marginBottom: 6, fontWeight: 500, letterSpacing: "0.05em", textTransform: "uppercase" }}>
      {label}
    </label>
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
