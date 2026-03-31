import React from 'react';
import { TabButton } from '@/components/ui/TabButton';
import { COLORS } from '@/styles/theme';

const TABS = [
  { href: "/dashboard", label: "Dashboard", icon: "⊞" },
  { href: "/dashboard/pit", label: "Personal Tax", icon: "👤" },
  { href: "/dashboard/cit", label: "Company Tax", icon: "🏢" },
  { href: "/dashboard/vat", label: "VAT", icon: "📊" },
  { href: "/dashboard/wht", label: "Withholding Tax", icon: "✂️" },
  { href: "/dashboard/docs", label: "Doc Prep", icon: "📋" },
  { href: "/dashboard/guide", label: "Filing Guide", icon: "🗺️" },
  { href: "/dashboard/submit", label: "Submit", icon: "🚀" },
  { href: "/chat", label: "AI Assistant", icon: "💬" },
];

export const Sidebar = () => {
  return (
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
        {TABS.map((t) => (
          <TabButton key={t.href} href={t.href} icon={t.icon}>{t.label}</TabButton>
        ))}
      </div>

      <div style={{ padding: 12, borderTop: `1px solid ${COLORS.border}` }}>
        <div style={{ padding: 12, background: COLORS.bg, borderRadius: 8, fontSize: 11, color: COLORS.textDim, lineHeight: 1.5, textAlign: "center" }}>
          Built by <span style={{ color: COLORS.accent, fontWeight: 600 }}>nexprove.com</span>
          <br />Nigerian Tax Filing MVP
        </div>
      </div>
    </div>
  );
};
