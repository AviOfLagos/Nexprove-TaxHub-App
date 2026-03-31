import React from 'react';
import { COLORS } from '@/styles/theme';

export const Badge = ({ children, color = COLORS.accent, bg }: { children: React.ReactNode, color?: string, bg?: string }) => (
  <span style={{ 
    display: "inline-block", 
    padding: "3px 10px", 
    borderRadius: 20, 
    fontSize: 11, 
    fontWeight: 600, 
    background: bg || `${color}22`, 
    color, 
    letterSpacing: "0.04em", 
    textTransform: "uppercase" 
  }}>
    {children}
  </span>
);
