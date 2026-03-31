'use client';

import React from 'react';
import { Badge } from '@/components/ui/Badge';
import { ComingSoonBadge } from '@/components/ui/ComingSoonBadge';
import { COLORS } from '@/styles/theme';

export default function GuidePage() {
  const steps = [
    {
      phase: "Pre-Filing",
      color: COLORS.info,
      items: [
        { step: "1", title: "Obtain your TIN", detail: "Visit apps.firs.gov.ng/tinverification to verify. If unregistered: corporates auto-get TIN from CAC at incorporation. Individuals: register at tin.jtb.gov.ng with BVN or NIN." },
        { step: "2", title: "Register on TaxProMax", detail: "Go to taxpromax.firs.gov.ng/search → Select registration source (CAC/State/Individual) → Provide RC number, directors' info, email, ID, proof of address → FIRS processes in 2–5 working days." },
        { step: "3", title: "Prepare documents", detail: "Use the Document Prep checklist. Compress all PDFs to under 200KB. For VAT: download the Excel template from TaxProMax for sales/purchase schedules." },
      ],
    },
    {
      phase: "CIT Filing on TaxProMax",
      color: COLORS.accent,
      items: [
        { step: "4", title: "Login & navigate to Assessment", detail: "Login at taxpromax.firs.gov.ng/taxpayer/login → Dashboard → Assessment → Select Company Income Tax → Insert period." },
        { step: "5", title: "Upload required documents", detail: "Upload: Audited Accounts (PDF ≤200KB), Tax Computation (PDF), Notes to Account (Excel), Memo & Articles (PDF). Numbers must be entered WITHOUT commas." },
        { step: "6", title: "Complete self-assessment", detail: "Fill in taxable profit, capital allowances, tax payable. System auto-computes based on your turnover bracket. Select payment installments (2, 3, or 4)." },
        { step: "7", title: "Submit & pay", detail: "Declaration checkbox → Submit → System generates Remita Payment Reference (RRR) → Pay online or at any bank branch using the RRR." },
      ],
    },
    {
      phase: "VAT Filing on TaxProMax",
      color: COLORS.purple,
      items: [
        { step: "8", title: "Navigate to VAT Assessment", detail: "Dashboard → Assessment → Select VAT → Insert period → Process → Confirm → Taxes Due → Process to commence filing." },
        { step: "9", title: "Complete three schedules", detail: "Schedule 1: Exempt goods/services. Schedule 2: Zero-rated items. Schedule 3: Sales adjustments. Upload sales schedule (max 1,000 transactions per batch)." },
        { step: "10", title: "Enter totals & submit", detail: "Enter total sales exclusive of VAT → System auto-computes output VAT, deducts input credits → Declaration → Submit → Pay via RRR." },
      ],
    },
    {
      phase: "PIT Filing (State Level)",
      color: COLORS.warning,
      items: [
        { step: "11", title: "Identify your state IRS", detail: "PIT is filed with the SIRS where you RESIDE (not work). Lagos: etax.lirs.net. FCT: fctirs.gov.ng. Other states may require in-person filing." },
        { step: "12", title: "Complete Form A", detail: "Declare all income: employment, rental, investments, freelance. Attach payslips, Form H1, TIN certificate. For NTA 2025: claim Rent Relief with receipts." },
        { step: "13", title: "Submit & obtain TCC", detail: "Submit Form A by March 31. After assessment is processed and tax paid, apply for Tax Clearance Certificate (TCC) — required for government contracts, loans, forex." },
      ],
    },
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: COLORS.text, margin: 0 }}>Step-by-Step Filing Guide</h2>
          <p style={{ color: COLORS.textMuted, fontSize: 13, margin: "4px 0 0" }}>Complete walkthrough for filing on TaxProMax and state portals</p>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {steps.map((phase, pi) => (
          <div key={pi} style={{ padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}`, borderLeft: `3px solid ${phase.color}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <Badge color={phase.color}>{phase.phase}</Badge>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {phase.items.map((item, i) => (
                <div key={i} style={{ display: "flex", gap: 14, padding: "12px 14px", background: COLORS.bg, borderRadius: 8 }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: `${phase.color}22`, display: "flex", alignItems: "center", justifyContent: "center", color: phase.color, fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{item.step}</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.text, marginBottom: 4 }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: COLORS.textMuted, lineHeight: 1.7 }}>{item.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 24, padding: 20, background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, color: COLORS.text, margin: 0 }}>Direct Submission to FIRS</h3>
          <ComingSoonBadge />
        </div>
        <p style={{ fontSize: 13, color: COLORS.textMuted, lineHeight: 1.7, margin: 0 }}>
          Automated filing directly from Nexprove TaxHub to TaxProMax and state portals is under development. For now, use the calculators above to compute your obligations and follow the step-by-step guide to file manually. We're pursuing FIRS e-Invoicing Access Point Provider licensing for direct integration.
        </p>
      </div>
    </div>
  );
}
