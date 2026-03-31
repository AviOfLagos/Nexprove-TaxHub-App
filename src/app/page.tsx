'use client';

import React from 'react';
import Link from 'next/link';
import { COLORS } from '@/styles/theme';

export default function LandingPage() {
  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg, color: COLORS.text, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "12px 18px", display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ 
          width: 28, height: 28, borderRadius: 7, background: COLORS.gradient, 
          display: "flex", alignItems: "center", justifyContent: "center", 
          fontSize: 13, fontWeight: 700, color: "#fff" 
        }}>N</div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Nexprove</div>
          <div style={{ fontSize: 8, color: COLORS.green, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", marginTop: -2 }}>
            TaxHub
          </div>
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 20px", textAlign: "center" }}>
        <div style={{ animation: "float 3s ease-in-out infinite", marginBottom: 16 }}>
          <div style={{ 
            width: 60, height: 60, borderRadius: 18, background: COLORS.greenGlow, 
            display: "flex", alignItems: "center", justifyContent: "center", 
            fontSize: 28, border: `2px solid ${COLORS.green}25` 
          }}>🧾</div>
        </div>
        
        <h1 style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.2, margin: "0 0 10px", maxWidth: 360 }}>
          File your <span style={{ color: COLORS.green }}>Personal Income Tax</span> in minutes
        </h1>
        
        <p style={{ fontSize: 14, color: COLORS.textMuted, lineHeight: 1.7, margin: "0 0 22px", maxWidth: 360 }}>
          Upload bank statements. See every transaction detail — sender, channel, amount. Exclude non-income. AI computes your tax.
        </p>

        <div style={{ display: 'flex', gap: '16px', flexDirection: 'column' }}>
          <Link href="/chat" style={{ textDecoration: 'none' }}>
            <button style={{ 
              width: '100%', padding: "13px 30px", borderRadius: 12, border: "none", 
              background: COLORS.gradient, color: "#fff", fontSize: 15, fontWeight: 700, 
              cursor: "pointer", animation: "glow 3s ease-in-out infinite" 
            }}>
              Start Assistant →
            </button>
          </Link>
          <Link href="/dashboard" style={{ textDecoration: 'none' }}>
            <button style={{ 
              width: '100%', padding: "13px 30px", borderRadius: 12, border: `1px solid ${COLORS.border}`, 
              background: COLORS.card, color: COLORS.text, fontSize: 15, fontWeight: 700, 
              cursor: "pointer", transition: 'border-color 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.borderColor = COLORS.green}
            onMouseLeave={(e) => e.currentTarget.style.borderColor = COLORS.border}
            >
              Go to Dashboard
            </button>
          </Link>
        </div>

        <div style={{ display: "flex", gap: 16, marginTop: 24, flexWrap: "wrap", justifyContent: "center" }}>
          {[
            ["💬", "Chat naturally"], 
            ["📄", "CSV & PDF"], 
            ["💱", "Multi-currency"], 
            ["🔍", "Full tx details"], 
            ["📋", "Filing steps"]
          ].map(([i, t], j) => (
            <div key={j} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 18 }}>{i}</div>
              <div style={{ fontSize: 10, color: COLORS.textMuted, marginTop: 1 }}>{t}</div>
            </div>
          ))}
        </div>
      </div>
      
      <div style={{ padding: "10px", textAlign: "center", fontSize: 10, color: COLORS.textDim }}>
        Built by <span style={{ color: COLORS.green, fontWeight: 600 }}>nexprove.com</span>
      </div>
    </div>
  );
}
