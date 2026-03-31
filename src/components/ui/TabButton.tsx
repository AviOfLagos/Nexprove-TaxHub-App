'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { COLORS } from '@/styles/theme';

interface TabButtonProps {
  href: string;
  icon: string;
  children: React.ReactNode;
}

export const TabButton = ({ href, icon, children }: TabButtonProps) => {
  const pathname = usePathname();
  // Exact match for dashboard home, prefix match for others
  const active = href === '/dashboard' ? pathname === href : pathname?.startsWith(href);

  return (
    <Link href={href} style={{ textDecoration: 'none' }}>
      <div style={{
        display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 8, 
        background: active ? COLORS.accentGlow : "transparent", color: active ? COLORS.accent : COLORS.textMuted,
        fontSize: 13, fontWeight: active ? 600 : 400, cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap",
        borderLeft: active ? `2px solid ${COLORS.accent}` : "2px solid transparent",
      }}>
        <span style={{ fontSize: 16 }}>{icon}</span>{children}
      </div>
    </Link>
  );
};
