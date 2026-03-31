# Nigeria's 2025 tax filing system: a complete technical reference for software builders

Nigeria's tax landscape is undergoing its most radical transformation in decades. **Four landmark Tax Reform Acts signed on June 26, 2025** — the Nigeria Tax Act (NTA), Nigeria Tax Administration Act (NTAA), Nigeria Revenue Service Establishment Act (NRSA), and Joint Revenue Board Establishment Act (JRBA) — consolidate over a dozen fragmented tax laws into a unified framework effective January 1, 2026. The 2025 tax year is therefore a transitional period: returns filed in 2025 follow existing FIRS rules, while 2026 filings must comply with the new regime. For any software solution targeting Nigerian tax filing, this dual-regime reality is the defining architectural challenge. The market opportunity is enormous — only **1.2 million active taxpayers** exist among **69 million economically active Nigerians** — but the technical landscape is constrained by the absence of public filing APIs, fragmented state-level systems, and a government portal with significant usability limitations.

---

## The federal tax framework and what changed in 2025

Nigeria's federal tax system administered by FIRS (transitioning to the Nigeria Revenue Service from July 2026) encompasses multiple tax types, each with distinct rates, filing schedules, and document requirements.

**Company Income Tax (CIT)** applies at graduated rates based on turnover: **0% for small companies** (turnover ≤₦25 million under the old regime, rising to ₦50–100 million under NTA 2025), **20% for medium companies** (₦25M–₦100M), and **30% for large companies** (above ₦100M). The NTA 2025 eliminates the medium category entirely, reducing the rate to 27.5% for the 2025 year of assessment and **25% from 2026 onward**. CIT returns are due within six months of the accounting year-end. New companies get 18 months from incorporation or six months from first year-end, whichever comes first. Late filing triggers a penalty of ₦25,000 for the first month plus ₦5,000 each subsequent month under the current regime, jumping to **₦100,000 plus ₦50,000 per month** under the NTAA 2025.

**Personal Income Tax (PIT)** currently uses six graduated bands from **7% to 24%**, with a Consolidated Relief Allowance (CRA) of ₦200,000 or 1% of gross income (whichever is higher) plus 20% of gross income. The NTA 2025 replaces this with new bands starting at **0% on the first ₦800,000** (covering roughly 95% of minimum-wage earners), scaling to **25% above ₦50 million**. The CRA is abolished and replaced by a **Rent Relief** of 20% of annual rent, capped at ₦500,000. Individual returns are due by **March 31** (90 days after fiscal year-end). The minimum tax of 1% of total income is abolished under the new regime.

**Value Added Tax** remains at **7.5%** with monthly filing due by the **21st of the following month**. From 2026, essential goods (food, medical equipment, educational materials, electricity) become zero-rated, full input VAT recovery extends to both services and capital assets, and **mandatory e-invoicing** rolls out — large companies first (already live since August 2025), medium companies from July 2026, and small enterprises from July 2027.

**Withholding Tax** underwent a major overhaul via the Deduction of Tax at Source (Withholding) Regulations 2024, effective January 1, 2025. Key rate changes include: professional/management/consultancy services reduced from **10% to 5%** for residents; a new **2% WHT on sales of goods**; directors' fees increased to **15% resident, 20% non-resident**; and small companies (turnover ≤₦25M) exempted from deducting WHT on transactions ≤₦2M when the supplier holds a valid TIN. Recipients without a TIN face **double the WHT rate**. WHT remittance is due by the 21st of the following month.

**Capital Gains Tax** currently applies at a flat **10%** but aligns with CIT rates (30%) for companies and PIT progressive rates (up to 25%) for individuals from 2026. The exemption threshold rises to **₦50 million**, and digital assets are now explicitly included as chargeable assets.

A unified **4% Development Levy** on assessable profits replaces four separate levies (Tertiary Education Tax at 3%, IT Levy at 1%, NASENI Levy at 0.25%, and Police Trust Fund Levy at 0.005%). A new **5% Fossil Fuel Surcharge** applies to chargeable fossil fuel products, with exemptions for renewables, cooking gas, kerosene, and CNG.

| Tax type | Rate | Filing frequency | Deadline |
|---|---|---|---|
| CIT (large) | 30% → 25% (2026) | Annual | 6 months after year-end |
| CIT (small, ≤₦25M/₦50M) | 0% | Annual | 6 months after year-end |
| PIT | 7–24% → 0–25% (2026) | Annual | March 31 |
| VAT | 7.5% | Monthly | 21st of following month |
| WHT (services, resident) | 5% | Monthly | 21st of following month |
| WHT (non-resident) | 10% | Monthly | 21st of following month |
| PAYE remittance | Graduated PIT rates | Monthly | 10th of following month |
| Employer annual returns | — | Annual | January 31 |
| Development Levy | 4% (from 2026) | Annual | With CIT return |
| Stamp Duty | Fixed ₦1,000 (from 2026) | Per transaction | 30–40 days from execution |

---

## TaxProMax: how FIRS's filing portal actually works

TaxProMax (https://taxpromax.firs.gov.ng) is FIRS's mandatory online tax administration platform, launched June 7, 2021. It handles CIT, VAT, WHT, PIT, transfer pricing returns, tax payments, WHT credit notes, and Tax Clearance Certificate (TCC) processing. The platform runs on a **Laravel/PHP backend** — confirmed by the existence of `api.taxpromax.firs.gov.ng` returning a Laravel default page — but **no public API documentation exists** for third-party integration.

**Registration** requires a Tax Identification Number (TIN), obtained either from FIRS or auto-generated by the Corporate Affairs Commission (CAC) at incorporation. Users visit https://taxpromax.firs.gov.ng/search, select their registration source (CAC, State Incorporations, or Individuals), provide company details, RC number, directors' information, email, identification, and proof of address. FIRS processes registration and sends credentials within **2–5 working days**, though delays are common. Non-residents use a separate form at https://taxpromax.firs.gov.ng/nrtpPreregistrationPage.

**The VAT filing workflow** proceeds as: Dashboard → Assessment → select VAT → insert period → Process → Confirm → Taxes Due → Process to commence filing → complete three schedules (exempt goods/services, zero-rated items, sales adjustments) → system auto-generates the VAT form → enter total sales exclusive of VAT → system auto-computes remaining lines → Declaration checkbox → Submit → system generates a Remita Payment Reference (RRR) → pay online or at bank.

**CIT filing** follows a similar flow but requires uploading four documents: Audited Accounts, Tax Computation, Notes to Account, and Memorandum & Articles of Association. Companies can select payment in **2, 3, or 4 installments**. WHT filing supports template upload in **Excel (.xls)** format, with multi-currency support (NGN, GBP, USD, CFA, EUR).

**Critical technical constraints** for any software builder include: document uploads limited to **200KB per file** (severely restrictive for audited accounts); numbers must be entered **without commas**; the VAT module caps sales schedules at **1,000 transactions per upload**, requiring batch processing for larger businesses; input VAT claims depend on counterparties having filed their sales schedules; the system **cannot process CGT filing** without backend intervention from a Tax Controller; and the platform experiences frequent **server downtimes** during peak filing periods.

| Portal | URL |
|---|---|
| TaxProMax main | https://taxpromax.firs.gov.ng |
| Taxpayer login | https://taxpromax.firs.gov.ng/taxpayer/login |
| Registration search | https://taxpromax.firs.gov.ng/search |
| Non-resident registration | https://taxpromax.firs.gov.ng/nrtpPreregistrationPage |
| TCC validation | https://tcc.firs.gov.ng/taxpayer/login |
| FIRS TIN verification | https://apps.firs.gov.ng/tinverification/ |
| JTB TIN verification | https://tinverification.jtb.gov.ng/ |
| JTB individual TIN registration | https://tin.jtb.gov.ng/TinIndividualRequestExternal |
| FIRS main website | https://www.firs.gov.ng |

---

## Document requirements and computation methodology

A software solution must handle document preparation, tax computation, and format conversion to meet FIRS specifications. The upload requirements are precise and restrictive.

**For CIT filing**, the required documents are: (1) **Audited Financial Statements** conforming to IFRS — including profit/loss, balance sheet, cash flow, equity changes, and notes; (2) **Tax Computation Schedule** — a reconciliation from net profit to taxable profit showing add-backs (depreciation, provisions, penalties, excess donations, entertainment), deductions (exempt income, capital gains), capital allowances, and the final tax payable; (3) **Capital Allowance Schedule** broken down by asset class with cost, allowance rate, tax written-down value, and balancing adjustments; (4) **Self-Assessment Form** (CIT 001); (5) **WHT Credit Notes**; (6) **Evidence of tax payments**; (7) **Memorandum and Articles of Association**; and (8) **Certificate of Incorporation** and TIN certificate.

**Capital allowance rates** were simplified by Finance Act 2023. For expenditure incurred after September 1, 2023, the old initial/annual allowance distinction was eliminated in favor of single annual rates: **10%** for buildings, agricultural expenditure, masts, and intangible assets; **20%** for plant, agricultural equipment, furniture, and mining; **25%** for motor vehicles, software, and other capital expenditure. A critical rule: maximum claimable capital allowance equals **two-thirds of assessable profits**, except for manufacturing and agro-allied companies which face no restriction. Companies must retain ₦1 (effectively ₦10) per asset in books until disposal.

**Upload format specifications** on TaxProMax are as follows:

| Document | Format | Max size |
|---|---|---|
| Audited accounts | PDF | 200KB |
| Tax computation | PDF | 200KB |
| Notes to account | Excel (.xls/.xlsx) | 200KB |
| Memorandum & Articles | PDF | 200KB |
| WHT schedule template | Excel (.xls only) | — |
| VAT sales/purchase schedules | Excel (TaxProMax template) | — |

The **200KB PDF limit** is the single most restrictive constraint — audited accounts for medium and large companies routinely exceed this. A software solution that compresses, optimizes, or intelligently splits PDF documents before upload would solve a genuine pain point.

**TIN requirements** differ by entity type. FIRS TINs use a **12-digit format** (NNNNNNNN-NNNN) for corporate entities; JTB TINs use a **10-digit purely numerical** format for individuals. From 2026, a new 13-digit system-generated Tax ID replaces both. Individual registration requires a Bank Verification Number (BVN) or National Identification Number (NIN), with processing typically instant to 48 hours online. Corporate TINs are now auto-generated by CAC at incorporation.

---

## State taxes, PAYE, and the multi-jurisdiction challenge

Personal Income Tax in Nigeria is primarily a **state-level responsibility**. Each of the 36 states plus the FCT operates its own State Internal Revenue Service (SIRS), creating a fragmented landscape that is one of the biggest challenges for any tax software solution. FIRS handles PIT only for FCT residents, military/police, foreign affairs officers, and non-residents.

**PAYE works as follows**: employers deduct PIT monthly from salaries, remit by the **10th of the following month** to the SIRS where each employee resides (not works), file annual employer returns (Form H1) by **January 31**, and file individual employee returns (Form A) by **March 31**. Employees must still file personal annual returns even if PAYE fully covers their liability — to capture non-employment income and reconcile records. The penalty for employer failure to deduct under the NTAA 2025 is **40% of the undeducted amount**.

**Lagos State (LIRS)** operates the most sophisticated state system, with its **eTax portal** at https://etax.lirs.net supporting full digital filing, payment, and TCC generation. Registration requires BVN, biodata, occupation details, and tax station assignment. Lagos also levies unique state-level taxes: **Land Use Charge** (0.076% of assessed property value for owner-occupied residential), **Business Premises Levy** (₦10,000 urban registration, ₦5,000 annual renewal), and hotel/restaurant consumption taxes. Other digitized state systems include Ogun (TABBACCI platform at https://portal.ogetax.ogunstate.gov.ng), Rivers (RIVTAMIS at https://rivtamis.riversbirs.gov.ng), and FCT-IRS.

Multi-state filing is required when employers have employees in different states — each state where employees reside demands separate PAYE registration, monthly remittance, and annual returns. This creates significant compliance overhead that a software solution could streamline by maintaining state-specific filing rules and automating multi-state calculations.

---

## How requirements differ by entity type

**Employed individuals** have PAYE deducted at source but must still file annual self-assessment returns (Form A) by March 31, declaring all income including rental, investment, and freelance earnings. Under NTA 2025, income up to ₦800,000 annually is fully exempt, and the new Rent Relief replaces the CRA.

**Self-employed individuals and freelancers** must register with their state SIRS, obtain a TIN, and file annual self-assessment returns. Allowable deductions include data/internet costs, software, rent, electricity, and professional development. If clients deduct WHT (typically 5–10%), freelancers claim this as credit when filing. VAT registration is mandatory when annual turnover exceeds **₦25 million**. Critically, Nigerian-resident freelancers are taxed on **worldwide income**, including foreign earnings, with a unilateral tax credit available for taxes paid abroad under NTA 2025.

**SMEs** benefit from graduated CIT rates. Under the new regime, companies with turnover below ₦50–100 million are fully exempt from CIT, CGT, and the Development Levy — **but professional services firms (lawyers, accountants, engineers, doctors) are excluded** from this exemption regardless of turnover. Small businesses are also exempt from deducting WHT on transactions ≤₦2 million/month when the supplier holds a valid TIN. Even exempt companies must file NIL returns to obtain Tax Clearance Certificates.

**Large corporations** face the full compliance burden: CIT at 30%, Development Levy at 4%, monthly VAT filing, WHT deduction obligations, and critically, **transfer pricing documentation** requirements including Master File, Local File, and Country-by-Country Reporting for MNE groups with consolidated revenue ≥€750 million. TP documentation must be produced within **21 days** of an FIRS written request. A **15% Minimum Effective Tax Rate** now applies to large MNEs.

**Non-resident companies** are taxable if they maintain a fixed base, operate through a dependent agent, or meet the **Significant Economic Presence (SEP)** threshold — gross turnover/income from Nigeria exceeding **₦25 million** via digital services, streaming, online marketplace intermediation, or data collection about Nigerian users. A turnover-based assessment of **6%** applies per ministerial guidance. Nigeria has DTTs with **15 countries** (Belgium, Canada, China, Czech Republic, France, Netherlands, Pakistan, Philippines, Romania, Singapore, Slovakia, South Africa, Spain, Sweden, UK) that may override SEP provisions.

---

## Where a tech solution adds the most value

The pain points in Nigerian tax filing are structural, systemic, and deeply embedded — representing a significant opportunity for the right software solution.

**TaxProMax usability** is the most immediate friction point. The 200KB file limit forces taxpayers to compress financial documents to near-illegibility. The platform caps VAT sales schedules at 1,000 transactions per upload. Input VAT credits depend entirely on counterparties having filed their own schedules — meaning a taxpayer's refund is hostage to third-party compliance. CGT filing requires manual intervention from a Tax Controller, undermining the platform's self-service premise. Server downtimes during peak periods create deadline anxiety. A solution that pre-processes documents (compression, splitting, format conversion), pre-validates data before submission, and provides offline-capable draft preparation would address these directly.

**Multi-authority confusion** ranks as perhaps the deepest structural challenge. Federal taxes flow through FIRS/NRS via TaxProMax; PAYE flows through 37 different state portals with varying levels of digitization; local government levies add a third layer. **No existing platform handles both federal and state filing in a single interface.** A unified multi-jurisdiction dashboard — computing obligations across federal and applicable state authorities, generating the correct forms for each, and tracking deadlines per jurisdiction — would be genuinely novel.

**The informal sector gap** is staggering: 97% of commercial activity is SME-driven, yet only 1.2 million taxpayers actively file from an economically active population of 69 million. **Tax-to-GDP stands at just 8.2%** against an African average of 16.1%. Only 17% of Nigerians believe non-payment of taxes is wrong and punishable. A software tool targeting the estimated 68 million non-filers — particularly via WhatsApp or USSD interfaces given Nigeria's digital literacy and connectivity constraints — could tap an enormous unmet need while aligning with the government's aggressive push to reach 18% tax-to-GDP by 2030.

The 2025 reform transition itself creates immediate demand. Businesses must understand which regime applies to their current filing, compute liabilities under both old and new rules for comparison, and prepare for monthly estimated CIT payments starting from month three of accounting years beginning in 2026. A transition calculator and compliance timeline tool would have immediate adoption.

---

## Existing Nigerian tax tech and the competitive landscape

The market features several players, each with distinct positioning and notable gaps. **Taxaide Technologies (TaxTech®)** at https://taxaide.com.ng is the most established, offering cloud-based payroll tax (TaxiTPayroll®), VAT management (TaxiTVAT®), withholding tax (TaxiTWithhold®), and a payment hub (TaxiTPay®). Critically, Taxaide is **FIRS-licensed as an e-Invoicing Access Point Provider** under the MBS platform — the closest any private company gets to direct FIRS system integration. However, it targets larger businesses and lacks self-service for individuals/SMEs.

**TaxStreem**, launched March 2025, takes the most modern approach: integrating with bank accounts, email, accounting software, and WhatsApp Business to auto-detect tax obligations from transaction data. Its AI assistant "Martina" provides real-time tax guidance. It covers VAT, WHT, CIT, PAYE, and state taxes, and files directly with federal and state authorities. As a startup, it lacks track record but represents the direction the market is moving.

**FileMyTax.ng** and **SimpleTax.ng** offer tax filing services for individuals and SMEs, with FileMyTax.ng incorporating AI-powered tools and a 2026 tax calculator reflecting NTA 2025 changes. **MyTax Nigeria** (https://mytax.com.ng) provides comprehensive calculators for PIT, CIT, VAT, and WHT, plus an AI chatbot and professional directory, but functions primarily as an informational resource rather than a filing platform.

**The critical gap across all platforms**: none offers comprehensive API access for developer integration, none handles all 37 state jurisdictions in a single interface, and individual/freelancer filing remains severely underserved. The e-invoicing mandate expanding to all businesses by 2027 creates a massive middleware opportunity — currently only **16 licensed Access Point Providers** exist.

---

## API and integration paths that actually exist

**There is no public API for TaxProMax filing.** This is the single most important technical constraint. The `api.taxpromax.firs.gov.ng` endpoint exists but serves only the portal's own frontend — no developer documentation, no third-party access, no programmatic filing capability. Any software solution must work around this through browser automation, guided manual filing workflows, or document/data preparation that feeds into manual TaxProMax submission.

The integration opportunities that do exist are:

- **FIRS ATRS API** (https://atrs.firs.gov.ng/docs/): The only documented public FIRS API, with Swagger documentation at https://api-dev.i-fis.com/doc. It covers automated tax remittance for the hospitality sector — authentication, bill generation, cryptographic signing, QR codes, offline handling, void receipts, and payment types. While sector-specific, it demonstrates FIRS's API architecture and could signal future expansion.

- **TIN verification via third parties**: Youverify (`POST /v2/api/verifications/ng/tin`) returns TIN status, company name, FIRS number, CAC number, JTB number, tax office, email, and phone. MetaMap (`POST https://api.prod.metamap.com/govchecks/v1/ng/tin`) validates TINs from FIRS or JTB. Commenda offers bulk TIN validation with CSV upload support.

- **Tax payments via Remita**: The primary payment gateway integrated with TaxProMax, supporting internet banking, card payments, bank transfers, USSD, and in-person bank payments. Remita's RRR (Remita Retrieval Reference) generation is programmable.

- **MBS e-Invoicing platform**: The most promising integration path for serious players. Operates on a four-corner PEPPOL model with UBL/XML structured invoices. Access requires FIRS licensing as an Access Point Provider — currently 16 firms are licensed including Taxaide, Interswitch, Remita, and Etranzact.

---

## Tax incentives and exemptions a software tool should model

The NTA 2025 replaces Nigeria's longstanding Pioneer Status Incentive with the **Economic Development Tax Incentive (EDTI)** — a 5% annual tax credit on qualifying capital expenditure across 36 sectors, available for up to five years with a further five-year carry-forward window. NIPC stopped accepting Pioneer Status applications after November 10, 2025, though existing beneficiaries retain their relief for the unexpired period.

Other incentives a comprehensive tool should incorporate: **agricultural enterprises** receive a five-year complete income tax exemption from commencement of operations; **Free Trade Zone** companies enjoy tax exemptions on export sales (though the 25% customs territory sales exemption expires January 2028); **small companies** below the turnover threshold are exempt from CIT, CGT, and Development Levy; **manufacturers** are explicitly exempt from WHT on locally manufactured goods and can deduct up to 5% of annual revenue for R&D; and the **Road Infrastructure Tax Credit Scheme** allows companies to construct roads in exchange for tax credits.

---

## The 2025–2026 regulatory transition and what it means for software

The implementation timeline for the four reform Acts is staggered: **PIT changes from January 1, 2026; CIT changes from April 1, 2026; NRS operational from July 1, 2026; digital tax systems from October 1, 2026.** This phased rollout means a software solution must maintain parallel rule engines for at least 12–18 months.

Key architectural implications: the **Taxpayer Bill of Rights** under NTAA 2025 creates new process requirements — taxpayers can object to assessments within 30 days, and the tax authority must respond within 90 days (otherwise the objection is automatically upheld). Monthly estimated CIT payments begin from month three of accounting years starting in 2026, requiring cash flow projection tools. The **Tax Ombud** office provides free dispute resolution services. The NRS gains enhanced enforcement powers including asset distraint, third-party agent appointment, debt recovery, and premises sealing.

Transfer pricing enforcement has intensified significantly. Documentation (Master File, Local File, CbCR) must be producible within 21 days. The TP Disclosure Form is filed annually with CIT returns via TaxProMax. Advance Pricing Agreements are now available — unilateral, bilateral, or multilateral — with guidelines published November 2024.

## Conclusion

Nigeria's tax filing ecosystem presents a paradox: enormous unmet demand against severely constrained integration infrastructure. The absence of a TaxProMax API means no software can fully automate the filing process today — but the e-invoicing mandate, expanded enforcement, and new penalty regime (₦100,000 first month for failure to file, ₦5 million for engaging unregistered vendors) are forcibly pulling millions of businesses into the formal tax system. The most defensible software strategy is to build a comprehensive computation, document preparation, and compliance management layer — handling the complex multi-regime calculations, multi-jurisdiction tracking, document optimization for the 200KB upload limit, and deadline management — while pursuing FIRS Access Point Provider licensing for e-invoicing integration as the beachhead for deeper system access. The transition to the new tax regime through 2026–2027 creates a narrow but powerful window where businesses urgently need guidance navigating dual rule sets, and the platform that captures them during this transition will own the relationship as Nigeria's tax infrastructure matures.