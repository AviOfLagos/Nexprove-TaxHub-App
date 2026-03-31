import React from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { COLORS } from '@/styles/theme';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", height: "100vh", background: COLORS.bg, color: COLORS.text, overflow: "hidden" }}>
      {/* Sidebar Navigation */}
      <Sidebar />
      
      {/* Main Content Area */}
      <div style={{ flex: 1, overflowY: "auto", padding: "28px 32px" }}>
        {children}
      </div>
    </div>
  );
}
