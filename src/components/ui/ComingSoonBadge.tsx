import React from 'react';
import { COLORS } from '@/styles/theme';

export const ComingSoonBadge = () => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 20, background: COLORS.warningBg, border: `1px solid ${COLORS.warning}33` }}>
    <span style={{ fontSize: 12 }}>🚧</span>
    <span style={{ fontSize: 11, fontWeight: 600, color: COLORS.warning, letterSpacing: "0.06em", textTransform: "uppercase" }}>Coming Soon</span>
  </div>
);
