import { useState, useRef, useEffect, useCallback } from "react";

const C = {
  bg: "#0A0F1C", surface: "#111827", card: "#1A2332",
  border: "#2A3548", text: "#F1F5F9", muted: "#8B9BB4", dim: "#5A6A80",
  green: "#10B981", greenGlow: "rgba(16,185,129,0.12)",
  blue: "#3B82F6", amber: "#F59E0B", amberBg: "rgba(245,158,11,0.08)",
  purple: "#A78BFA", red: "#EF4444",
  gradient: "linear-gradient(135deg, #10B981, #059669)",
};
const fmt = (n) => "₦" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const fmtC = (n, cur) => ({ NGN:"₦",USD:"$",GBP:"£",EUR:"€" }[cur]||"") + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/* ── AI (short prompt, fast response) ──────────────────────── */
const SYS = `You are Nexprove TaxHub — a friendly Nigerian PIT filing assistant. Be brief (2-3 sentences). Use ₦.
The app handles bank statements separately. You handle conversation and tax computation only.
When user gives total income, compute PIT:
- CRA = max(200000, gross*0.01) + gross*0.2
- Taxable = gross - CRA
- Bands: 300k@7%, 300k@11%, 500k@15%, 500k@19%, 1.6M@21%, rest@24%
- Min tax = 1% gross
Output:
---TAX---
gross:[num]|relief:[num]|taxable:[num]|tax:[num]|rate:[num]|monthly:[num]
---END---
Then:
---STEPS---
1|Get TIN|apps.firs.gov.ng/tinverification or tin.jtb.gov.ng
2|State IRS|File where you reside. Lagos→etax.lirs.net
3|Form A|Self-assessment declaring total income
4|Documents|Payslips, Form H1, TIN cert, bank statements, ID
5|Submit by Mar 31 2026|File online or at tax office
6|Get TCC|Apply after payment confirmation
---END---`;

async function askAI(history) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514", max_tokens: 600, system: SYS,
        messages: history.slice(-10), // only last 10 messages to keep it fast
      }),
    });
    clearTimeout(timer);
    const d = await r.json();
    return d?.content?.[0]?.text || "Could you rephrase that?";
  } catch {
    clearTimeout(timer);
    return null; // null = failed
  }
}

function parseAI(text) {
  const parts = []; let rest = text;
  const tm = rest.match(/---TAX---(.*?)---END---/s);
  if (tm) {
    const b4 = rest.slice(0, tm.index).trim(); if (b4) parts.push({ t:"txt", v:b4 });
    const o = {}; tm[1].trim().split("|").forEach(kv => { const [k,v] = kv.split(":"); if(k&&v) o[k.trim()] = parseFloat(v)||0; });
    if (o.gross) parts.push({ t:"tax", v:o });
    rest = rest.slice(tm.index + tm[0].length).trim();
  }
  const sm = rest.match(/---STEPS---(.*?)---END---/s);
  if (sm) {
    const b4 = rest.slice(0, sm.index).trim(); if (b4) parts.push({ t:"txt", v:b4 });
    parts.push({ t:"steps", v: sm[1].trim().split("\n").filter(Boolean).map(l => { const [n,t,...d]=l.split("|"); return {n:n.trim(),title:t?.trim(),desc:d.join("|").trim()}; }) });
    rest = rest.slice(sm.index + sm[0].length).trim();
  }
  if (rest) parts.push({ t:"txt", v:rest });
  if (!parts.length) parts.push({ t:"txt", v:text });
  return parts;
}

/* ── File Parsing — extracts ALL columns as metadata ───────── */
function detectCurrency(text) {
  if (/USD|\$/i.test(text)) return "USD";
  if (/GBP|£/i.test(text)) return "GBP";
  if (/EUR|€/i.test(text)) return "EUR";
  return "NGN";
}

function parseCSV(rawText, fileName) {
  const cur = detectCurrency(rawText);
  const lines = rawText.split("\n").filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g,"").toLowerCase());
  const txs = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map(c => c.trim().replace(/^"|"$/g,""));
    if (cols.length < 2) continue;
    const meta = {};
    headers.forEach((h, ci) => { if (cols[ci] !== undefined && cols[ci] !== "") meta[h] = cols[ci]; });
    // Extract key fields
    let date="", desc="", amount=0, type="credit";
    for (let ci = 0; ci < cols.length; ci++) {
      const h = headers[ci] || `col${ci}`;
      const v = cols[ci];
      if (/date/i.test(h) || (!date && /^\d{1,4}[\/-]\d{1,2}[\/-]\d{1,4}$/.test(v))) { date = v; continue; }
      if (/credit|deposit|inflow|cr\b/i.test(h) && /^[\d,.]+$/.test(v.replace(/,/g,""))) { const n=parseFloat(v.replace(/,/g,"")); if(n>0){amount=n;type="credit";} continue; }
      if (/debit|withdraw|outflow|dr\b/i.test(h) && /^[\d,.]+$/.test(v.replace(/,/g,""))) { const n=parseFloat(v.replace(/,/g,"")); if(n>0){amount=n;type="debit";} continue; }
      if (/amount|value/i.test(h) && /^-?[\d,.]+$/.test(v.replace(/,/g,""))) { const n=parseFloat(v.replace(/,/g,"")); if(n!==0){amount=Math.abs(n);type=n<0?"debit":"credit";} continue; }
      if (/narr|desc|particular|detail|remark|memo/i.test(h)) { desc = desc ? desc+" — "+v : v; continue; }
      if (/sender|from|originator|payer|beneficiary|recip/i.test(h)) { meta._sender = v; continue; }
      if (/channel|method|type|mode|platform/i.test(h)) { meta._channel = v; continue; }
      if (/ref|reference|tran/i.test(h)) { meta._ref = v; continue; }
      if (/balance/i.test(h)) { meta._balance = v; continue; }
      if (!amount && /^-?[\d,]+\.?\d*$/.test(v.replace(/,/g,"")) && v.replace(/[,.\s]/g,"").length > 0) {
        const n = parseFloat(v.replace(/,/g,"")); if(n!==0&&!isNaN(n)){amount=Math.abs(n);if(n<0)type="debit";}
      }
      if (!desc && v.length > 3) desc = v;
    }
    if (amount <= 0) continue;
    // Try to extract sender/channel from description
    if (!meta._sender) {
      const m = desc.match(/(?:from|frm|by|sender)[:\s]*([A-Za-z\s.]+?)(?:\s*[-\/|]|\s*$)/i);
      if (m) meta._sender = m[1].trim();
    }
    if (!meta._channel) {
      if (/opay|palmpay|kuda|moniepoint|paystack|flutterwave|chipper/i.test(desc)) meta._channel = desc.match(/opay|palmpay|kuda|moniepoint|paystack|flutterwave|chipper/i)[0];
      else if (/nip|nibss|ussd|pos|atm|mobile|web|bank\s*transfer/i.test(desc)) meta._channel = desc.match(/nip|nibss|ussd|pos|atm|mobile|web|bank\s*transfer/i)[0];
    }
    txs.push({ date, desc: desc||`Row ${i}`, amount, type, bank: fileName, currency: cur, meta, id:`c${i}${Date.now()}${Math.random().toString(36).slice(2,6)}` });
  }
  return txs;
}

async function parsePDF(file) {
  if (!window.pdfjsLib) {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    document.head.appendChild(s);
    await new Promise(r => { s.onload=r; s.onerror=r; });
    if (window.pdfjsLib) window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  }
  if (!window.pdfjsLib) return [];
  const buf = await file.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument({data:buf}).promise;
  let fullText = ""; const txs = [];
  for (let p=1; p<=Math.min(pdf.numPages,30); p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const lines=[]; let cur="",lastY=null;
    for (const item of tc.items) {
      if (lastY!==null && Math.abs(item.transform[5]-lastY)>3) { if(cur.trim()) lines.push(cur.trim()); cur=""; }
      cur += item.str+" "; lastY=item.transform[5];
    }
    if (cur.trim()) lines.push(cur.trim());
    fullText += lines.join("\n")+"\n";
    for (const line of lines) {
      const nums = line.match(/[\d,]+\.\d{2}/g);
      if (!nums) continue;
      const amount = Math.max(...nums.map(n=>parseFloat(n.replace(/,/g,""))));
      if (amount<50||amount>9e9) continue;
      const desc = line.replace(/[\d,]+\.\d{2}/g,"").replace(/\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}/g,"").trim();
      if (desc.length<2) continue;
      const type = /\bCR\b|credit|deposit|salary|inflow/i.test(line)?"credit":/\bDR\b|debit|withdraw|charge|fee/i.test(line)?"debit":"credit";
      const dateM = line.match(/\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}/);
      const meta = { _rawLine: line };
      const senderM = desc.match(/(?:from|frm|by)[:\s]*([A-Za-z\s.]+?)(?:\s*[-\/|]|\s*$)/i);
      if (senderM) meta._sender = senderM[1].trim();
      if (/opay|palmpay|kuda|moniepoint|paystack|flutterwave/i.test(line)) meta._channel = line.match(/opay|palmpay|kuda|moniepoint|paystack|flutterwave/i)[0];
      txs.push({ date:dateM?.[0]||"", desc:desc.slice(0,120), amount, type, bank:file.name, currency:"NGN", meta, id:`p${p}${txs.length}${Date.now()}` });
    }
  }
  const cur = detectCurrency(fullText);
  txs.forEach(t => t.currency=cur);
  return txs;
}

function categorize(txs) {
  return txs.map(tx => {
    const d = tx.desc.toLowerCase();
    if (tx.type==="debit") return {...tx,cat:"expense",excluded:true,reason:"Outgoing payment"};
    if (/gift|birthday|xmas|naming|wedding|celebrat|congrat/i.test(d)) return {...tx,cat:"gift",excluded:true,reason:"Gift / celebration"};
    if (/loan|repay|borrow|payback|return.*money/i.test(d)) return {...tx,cat:"loan",excluded:true,reason:"Loan / repayment"};
    if (/self|own\s*acc|saving|between\s*acc/i.test(d)) return {...tx,cat:"self_transfer",excluded:true,reason:"Own account transfer"};
    if (/refund|reversal|chargeback/i.test(d)) return {...tx,cat:"refund",excluded:true,reason:"Refund"};
    if (/salary|payroll|wage|stipend/i.test(d)) return {...tx,cat:"salary",excluded:false,reason:"Salary"};
    if (/payment|invoice|project|freelance|commission|consult/i.test(d)) return {...tx,cat:"project",excluded:false,reason:"Project income"};
    return {...tx,cat:"income",excluded:false,reason:""};
  });
}

/* ── Components ────────────────────────────────────────────── */
const catColors = {income:C.green,salary:C.green,project:C.blue,gift:C.amber,loan:C.purple,self_transfer:C.dim,refund:C.dim,exempt_person:C.amber,expense:C.dim};
const catIcons = {income:"💰",salary:"💼",project:"🎯",gift:"🎁",loan:"🔄",self_transfer:"↔️",refund:"↩️",exempt_person:"👤",expense:"📤"};

function TxRow({ tx, rates, onToggle }) {
  const [open, setOpen] = useState(false);
  const ngnAmt = tx.currency==="NGN" ? tx.amount : tx.amount*(rates[tx.currency]||0);
  const metaKeys = Object.keys(tx.meta||{}).filter(k => tx.meta[k] && String(tx.meta[k]).trim());
  const prettyKey = (k) => k.startsWith("_") ? k.slice(1).replace(/_/g," ") : k.replace(/_/g," ");

  return (
    <div style={{ marginBottom: 3, borderRadius: 8, border: `1px solid ${tx.excluded ? C.amber+"20" : C.border}`, background: tx.excluded ? C.amberBg : C.card, overflow: "hidden" }}>
      {/* Main row */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 9px", cursor: "pointer" }}
        onClick={() => setOpen(!open)}>
        <span style={{ fontSize: 14, flexShrink: 0 }}>{catIcons[tx.cat]||"💰"}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12, color: C.text, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tx.desc}</div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 2 }}>
            {tx.date && <span style={{ fontSize: 9, color: C.dim, padding: "1px 4px", background: C.bg, borderRadius: 3 }}>{tx.date}</span>}
            {tx.meta?._sender && <span style={{ fontSize: 9, color: C.blue, padding: "1px 4px", background: `${C.blue}10`, borderRadius: 3 }}>👤 {tx.meta._sender}</span>}
            {tx.meta?._channel && <span style={{ fontSize: 9, color: C.purple, padding: "1px 4px", background: `${C.purple}10`, borderRadius: 3 }}>📡 {tx.meta._channel}</span>}
            <span style={{ fontSize: 9, color: catColors[tx.cat]||C.dim, padding: "1px 4px", background: C.bg, borderRadius: 3 }}>{tx.cat?.replace(/_/g," ")}</span>
          </div>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontSize: 12, fontFamily: "'JetBrains Mono',mono", color: tx.excluded ? C.amber : tx.type==="debit" ? C.red : C.green, fontWeight: 600 }}>
            {tx.type==="debit"?"-":""}{fmtC(tx.amount, tx.currency)}
          </div>
          {tx.currency!=="NGN" && rates[tx.currency]>0 && <div style={{ fontSize: 9, color: C.dim, fontFamily: "'JetBrains Mono',mono" }}>≈{fmt(ngnAmt)}</div>}
        </div>
        <span style={{ fontSize: 10, color: C.dim, flexShrink: 0 }}>{open ? "▲" : "▼"}</span>
      </div>

      {/* Expanded detail */}
      {open && (
        <div style={{ padding: "0 9px 9px", borderTop: `1px solid ${C.border}33` }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, marginTop: 6 }}>
            {[
              ["Date", tx.date],
              ["Bank / Source", tx.bank],
              ["Type", tx.type === "credit" ? "Incoming" : "Outgoing"],
              ["Currency", tx.currency],
              ["Amount", fmtC(tx.amount, tx.currency)],
              tx.currency !== "NGN" && rates[tx.currency] > 0 ? ["NGN Equivalent", fmt(ngnAmt)] : null,
              tx.meta?._sender ? ["Sender / From", tx.meta._sender] : null,
              tx.meta?._channel ? ["Channel / Platform", tx.meta._channel] : null,
              tx.meta?._ref ? ["Reference", tx.meta._ref] : null,
              tx.meta?._balance ? ["Balance After", tx.meta._balance] : null,
            ].filter(Boolean).map(([label, val]) => (
              <div key={label} style={{ padding: "4px 6px", background: C.bg, borderRadius: 4 }}>
                <div style={{ fontSize: 8, color: C.dim, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</div>
                <div style={{ fontSize: 11, color: C.text, wordBreak: "break-all" }}>{val || "—"}</div>
              </div>
            ))}
            {/* Show ALL other meta fields */}
            {metaKeys.filter(k => !["_sender","_channel","_ref","_balance","_rawLine"].includes(k)).map(k => (
              <div key={k} style={{ padding: "4px 6px", background: C.bg, borderRadius: 4 }}>
                <div style={{ fontSize: 8, color: C.dim, textTransform: "uppercase" }}>{prettyKey(k)}</div>
                <div style={{ fontSize: 11, color: C.text, wordBreak: "break-all" }}>{String(tx.meta[k])}</div>
              </div>
            ))}
          </div>
          {tx.meta?._rawLine && (
            <div style={{ marginTop: 4, padding: "4px 6px", background: C.bg, borderRadius: 4 }}>
              <div style={{ fontSize: 8, color: C.dim, textTransform: "uppercase" }}>Raw line</div>
              <div style={{ fontSize: 10, color: C.muted, wordBreak: "break-all", fontFamily: "'JetBrains Mono',mono" }}>{tx.meta._rawLine}</div>
            </div>
          )}
          <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
            <button onClick={(e) => { e.stopPropagation(); onToggle(); }} style={{
              flex: 1, padding: "6px", borderRadius: 6, border: `1px solid ${tx.excluded ? C.green+"44" : C.amber+"44"}`,
              background: tx.excluded ? C.greenGlow : C.amberBg, color: tx.excluded ? C.green : C.amber,
              fontSize: 11, fontWeight: 600, cursor: "pointer",
            }}>{tx.excluded ? "✓ Include as income" : "✗ Exclude from income"}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function TxReview({ txs, rates, onUpdate, onConfirm, onRateChange }) {
  const credits = txs.filter(t => t.type==="credit");
  const income = credits.filter(t => !t.excluded);
  const toNGN = (tx) => tx.currency==="NGN" ? tx.amount : tx.amount*(rates[tx.currency]||0);
  const total = income.reduce((s,t) => s+toNGN(t), 0);
  const [exemptInput, setExemptInput] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("credits");
  const filtered = filter==="excluded" ? credits.filter(t=>t.excluded) : filter==="all" ? txs : credits;
  const show = expanded ? filtered : filtered.slice(0, 20);
  const currencies = [...new Set(txs.map(t=>t.currency))];
  const foreignCur = currencies.filter(c=>c!=="NGN");

  const addExempt = () => {
    if (!exemptInput.trim()) return;
    const names = exemptInput.split(",").map(n=>n.trim().toLowerCase()).filter(Boolean);
    onUpdate(txs.map(tx => {
      if (tx.type!=="credit" || tx.excluded) return tx;
      const fullText = [tx.desc, tx.meta?._sender||""].join(" ").toLowerCase();
      if (names.some(n => fullText.includes(n))) return {...tx, excluded:true, cat:"exempt_person", reason:`Matches: ${names.find(n=>fullText.includes(n))}`};
      return tx;
    }));
    setExemptInput("");
  };

  return (
    <div style={{ margin: "8px 0 0 34px" }}>
      {foreignCur.length > 0 && (
        <div style={{ padding: 8, background: C.card, borderRadius: 8, border: `1px solid ${C.amber}22`, marginBottom: 8 }}>
          <div style={{ fontSize: 10, color: C.amber, fontWeight: 600, marginBottom: 4 }}>💱 Foreign currency — set rates:</div>
          {foreignCur.map(cur => (
            <div key={cur} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
              <span style={{ fontSize: 11, fontWeight: 600, width: 32 }}>{cur}</span>
              <span style={{ fontSize: 10, color: C.dim }}>=₦</span>
              <input type="number" value={rates[cur]||""} onChange={e=>onRateChange(cur,parseFloat(e.target.value)||0)}
                placeholder="rate" style={{ width: 80, padding: "4px 6px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 4, color: C.text, fontSize: 11, outline: "none", fontFamily: "'JetBrains Mono',mono" }} />
            </div>
          ))}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 4 }}>
        <span style={{ color: C.green }}>✓ Income: {income.length} · {fmt(total)}</span>
        <span style={{ color: C.amber }}>✗ Excluded: {credits.length-income.length}</span>
      </div>
      <div style={{ display: "flex", gap: 3, marginBottom: 6 }}>
        {[["credits",`Incoming (${credits.length})`],["excluded",`Excluded (${credits.filter(t=>t.excluded).length})`],["all",`All (${txs.length})`]].map(([k,l])=>(
          <button key={k} onClick={()=>setFilter(k)} style={{ padding:"3px 7px", borderRadius:5, fontSize:9, cursor:"pointer", border:`1px solid ${filter===k?C.green+"44":C.border}`, background:filter===k?C.greenGlow:"transparent", color:filter===k?C.green:C.muted }}>{l}</button>
        ))}
      </div>
      <div style={{ fontSize: 9, color: C.dim, marginBottom: 4 }}>Tap a row to see full details. Use ▼ to expand.</div>
      <div style={{ maxHeight: 380, overflowY: "auto", marginBottom: 6 }}>
        {show.map(tx => <TxRow key={tx.id} tx={tx} rates={rates} onToggle={() => onUpdate(txs.map(t=>t.id===tx.id?{...t,excluded:!t.excluded,reason:t.excluded?"Included manually":"Excluded manually"}:t))} />)}
      </div>
      {filtered.length > 20 && !expanded && <button onClick={()=>setExpanded(true)} style={{ width:"100%", padding:5, background:C.card, border:`1px solid ${C.border}`, borderRadius:6, color:C.muted, fontSize:10, cursor:"pointer", marginBottom:6 }}>Show all {filtered.length}</button>}
      <div style={{ display: "flex", gap: 4, marginBottom: 6 }}>
        <input value={exemptInput} onChange={e=>setExemptInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addExempt()}
          placeholder="Exclude by name (searches description + sender)"
          style={{ flex:1, padding:"7px 8px", background:C.bg, border:`1px solid ${C.border}`, borderRadius:6, color:C.text, fontSize:11, outline:"none", fontFamily:"'DM Sans',sans-serif" }} />
        <button onClick={addExempt} style={{ padding:"7px 10px", borderRadius:6, background:C.card, border:`1px solid ${C.border}`, color:C.muted, fontSize:10, cursor:"pointer" }}>Exclude</button>
      </div>
      <button onClick={()=>onConfirm(total)} disabled={foreignCur.some(c=>!rates[c])} style={{
        width:"100%", padding:10, borderRadius:8, border:"none",
        background: foreignCur.some(c=>!rates[c]) ? C.dim : C.gradient,
        color:"#fff", fontSize:12, fontWeight:600,
        cursor: foreignCur.some(c=>!rates[c]) ? "default" : "pointer",
        opacity: foreignCur.some(c=>!rates[c]) ? 0.5 : 1,
      }}>{foreignCur.some(c=>!rates[c]) ? "Set exchange rates first" : `Confirm income: ${fmt(total)} →`}</button>
    </div>
  );
}

function TaxCard({ v }) {
  // Compute bands locally for display
  const bands = [];
  let rem = v.taxable || 0;
  for (const [w,r] of [[300000,.07],[300000,.11],[500000,.15],[500000,.19],[1600000,.21],[Infinity,.24]]) {
    if (rem<=0) break;
    const on = Math.min(rem, w); const t = on*r;
    if (t>0) bands.push({r,on,t});
    rem -= on;
  }
  return (
    <div style={{ padding:14, background:C.card, borderRadius:12, border:`1px solid ${C.green}33`, margin:"6px 0 0 34px" }}>
      <div style={{ fontSize:9, color:C.green, fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:10 }}>2025 PIT Result</div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
        {[["Gross Income",v.gross,C.text],["Tax Payable",v.tax,C.green]].map(([l,n,c])=>(
          <div key={l} style={{ padding:10, background:C.bg, borderRadius:8 }}>
            <div style={{ fontSize:9, color:C.dim, textTransform:"uppercase" }}>{l}</div>
            <div style={{ fontSize:17, fontWeight:700, fontFamily:"'JetBrains Mono',mono", color:c }}>{fmt(n)}</div>
          </div>
        ))}
      </div>
      <div style={{ padding:10, background:C.bg, borderRadius:8, fontSize:11 }}>
        {[["CRA Relief",fmt(v.relief)],["Taxable Income",fmt(v.taxable)]].map(([l,val])=>(
          <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:"3px 0" }}>
            <span style={{ color:C.muted }}>{l}</span><span style={{ fontFamily:"'JetBrains Mono',mono" }}>{val}</span>
          </div>
        ))}
        {bands.length>0 && <div style={{ borderTop:`1px solid ${C.border}`, marginTop:4, paddingTop:4 }}>
          {bands.map((b,i)=>(<div key={i} style={{ display:"flex", justifyContent:"space-between", padding:"2px 0", fontSize:10 }}>
            <span style={{ color:C.dim }}>{(b.r*100).toFixed(0)}% on {fmt(b.on)}</span><span style={{ fontFamily:"'JetBrains Mono',mono", color:C.muted }}>{fmt(b.t)}</span>
          </div>))}
        </div>}
        <div style={{ borderTop:`1px solid ${C.border}`, marginTop:4, paddingTop:4 }}>
          <div style={{ display:"flex", justifyContent:"space-between", padding:"3px 0" }}><span style={{ color:C.muted }}>Effective Rate</span><span style={{ fontFamily:"'JetBrains Mono',mono", color:C.green }}>{(v.rate||0).toFixed(1)}%</span></div>
          <div style={{ display:"flex", justifyContent:"space-between", padding:"3px 0" }}><span style={{ color:C.muted }}>Monthly PAYE</span><span style={{ fontFamily:"'JetBrains Mono',mono", color:C.green }}>{fmt(v.monthly)}</span></div>
        </div>
      </div>
    </div>
  );
}

function StepsCard({ v }) {
  const cols=[C.blue,C.green,C.purple,C.amber,C.green,C.blue];
  return (<div style={{ margin:"6px 0 0 34px" }}>
    {v.map((s,i)=>(<div key={i} style={{ display:"flex",gap:8,padding:"7px 9px",marginBottom:2,background:C.card,borderRadius:8,border:`1px solid ${C.border}` }}>
      <div style={{ width:20,height:20,borderRadius:"50%",background:`${cols[i%6]}22`,display:"flex",alignItems:"center",justifyContent:"center",color:cols[i%6],fontSize:9,fontWeight:700,flexShrink:0 }}>{s.n}</div>
      <div><div style={{ fontSize:12,fontWeight:600 }}>{s.title}</div><div style={{ fontSize:10,color:C.muted,lineHeight:1.5 }}>{s.desc}</div></div>
    </div>))}
    <div style={{ marginTop:6,padding:8,background:`${C.green}08`,borderRadius:8,border:`1px solid ${C.green}18`,textAlign:"center" }}>
      <div style={{ fontSize:11,fontWeight:600 }}>Auto-submission to FIRS</div>
      <span style={{ display:"inline-block",marginTop:3,padding:"2px 8px",borderRadius:10,background:C.amberBg,fontSize:9,color:C.amber,fontWeight:600 }}>🚧 Coming Soon</span>
    </div>
  </div>);
}

/* ── Main App ──────────────────────────────────────────────── */
export default function App() {
  const [view, setView] = useState("home");
  const [msgs, setMsgs] = useState([]);
  const [hist, setHist] = useState([]);
  const [input, setInput] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [txs, setTxs] = useState(null);
  const [rates, setRates] = useState({ USD:1600, GBP:2000, EUR:1750 });
  const [fileCount, setFileCount] = useState(0);
  const chatRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { if(chatRef.current) chatRef.current.scrollTop=chatRef.current.scrollHeight; }, [msgs,txs]);

  const addAI = (parts) => setMsgs(p=>[...p,{from:"ai",parts,id:Date.now()+Math.random()}]);
  const addUser = (text) => setMsgs(p=>[...p,{from:"user",text,id:Date.now()+Math.random()}]);

  // AI chat — completely separate from file handling
  const chat = useCallback(async (userText) => {
    addUser(userText);
    const nh = [...hist, {role:"user",content:userText}];
    setHist(nh);
    setAiBusy(true);
    const raw = await askAI(nh);
    if (raw === null) {
      // Failed — add error and unlock
      addAI([{t:"txt",v:"⚠️ Couldn't reach the AI. Try sending again, or just tell me your total income number and I'll compute your tax."}]);
    } else {
      setHist(h=>[...nh,{role:"assistant",content:raw}]);
      addAI(parseAI(raw));
    }
    setAiBusy(false);
    setTimeout(()=>inputRef.current?.focus(),50);
  }, [hist]);

  const start = () => {
    setView("chat"); setMsgs([]); setHist([]); setTxs(null); setAiBusy(false); setFileCount(0);
    setTimeout(()=>addAI([{t:"txt",v:"Hey! 👋 I'll help you file your 2025 Personal Income Tax.\n\nHow do you earn? For example:\n• \"I earn ₦400k salary monthly\"\n• \"I'm a freelancer, made about ₦5M last year\"\n• \"Both salary and freelance\"\n\nOr use 📎 to upload bank statements (CSV/PDF)."}]),100);
  };

  const handleSend = () => {
    if (!input.trim()||aiBusy) return;
    const text = input.trim();
    setInput("");
    chat(text);
  };

  // File handling — NO AI involved, instant processing
  const handleFile = async (files) => {
    const incoming = Array.from(files);
    addAI([{t:"txt",v:`📂 Reading ${incoming.length} file${incoming.length>1?"s":""}...`}]);
    let newTxs = txs ? [...txs] : [];
    let count = 0;
    for (const f of incoming) {
      try {
        let parsed;
        if (f.name.toLowerCase().endsWith(".pdf")) parsed = await parsePDF(f);
        else { const t = await f.text(); parsed = parseCSV(t, f.name.replace(/\.[^.]+$/,"")); }
        if (parsed.length > 0) { newTxs.push(...categorize(parsed)); count += parsed.length; }
        else addAI([{t:"txt",v:`⚠️ No transactions found in ${f.name}`}]);
      } catch { addAI([{t:"txt",v:`❌ Couldn't read ${f.name}`}]); }
    }
    if (count > 0) {
      setTxs(newTxs);
      setFileCount(fc=>fc+incoming.length);
      const cr = newTxs.filter(t=>t.type==="credit");
      const foreign = [...new Set(newTxs.map(t=>t.currency))].filter(c=>c!=="NGN");
      let msg = `✅ Loaded ${count} transactions (${newTxs.length} total).\n${cr.length} incoming, ${cr.filter(t=>t.excluded).length} auto-excluded.\n\n👇 Tap any row to see full details (sender, channel, date, reference). Toggle include/exclude as needed.`;
      if (foreign.length) msg += `\n\n💱 Foreign currency detected (${foreign.join(", ")}). Set rate below.`;
      addAI([{t:"txt",v:msg}]);
    }
  };

  const confirmTx = (total) => { setTxs(null); chat(`My confirmed total income is ${fmt(total)}. Compute my personal income tax and show filing steps.`); };

  if (view==="home") return <HomePage onStart={start} />;

  return (
    <div style={{ height:"100vh", display:"flex", flexDirection:"column", background:C.bg, fontFamily:"'DM Sans',sans-serif", color:C.text }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet" />
      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}@keyframes blink{0%,100%{opacity:.3}50%{opacity:1}}input::placeholder{color:${C.dim}}*::-webkit-scrollbar{width:4px}*::-webkit-scrollbar-thumb{background:${C.border};border-radius:2px}`}</style>

      <div style={{ padding:"9px 12px", background:C.surface, borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:7 }}>
        <button onClick={()=>setView("home")} style={{ background:"none",border:"none",color:C.muted,cursor:"pointer",fontSize:14,padding:"2px 4px" }}>←</button>
        <div style={{ width:22,height:22,borderRadius:6,background:C.gradient,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:"#fff" }}>N</div>
        <div style={{ flex:1,fontSize:13,fontWeight:600 }}>PIT Filing Assistant</div>
        {fileCount>0 && <span style={{ fontSize:9,color:C.green,padding:"2px 6px",background:C.greenGlow,borderRadius:8 }}>{fileCount} file{fileCount>1?"s":""}</span>}
      </div>

      <div ref={chatRef} style={{ flex:1, overflowY:"auto", padding:"10px 12px" }}>
        {msgs.map(msg=>(
          <div key={msg.id} style={{ animation:"fadeUp 0.2s", marginBottom:8 }}>
            {msg.from==="user" ? (
              <div style={{ display:"flex",justifyContent:"flex-end" }}>
                <div style={{ maxWidth:"85%",padding:"8px 11px",background:`${C.green}10`,borderRadius:"11px 3px 11px 11px",border:`1px solid ${C.green}20`,fontSize:13,lineHeight:1.6 }}>{msg.text}</div>
              </div>
            ) : msg.parts.map((p,pi)=>{
              if (p.t==="txt") return (<div key={pi} style={{ display:"flex",gap:7,marginBottom:3 }}>
                {pi===0 && <div style={{ width:22,height:22,borderRadius:6,background:C.gradient,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:700,color:"#fff",flexShrink:0,marginTop:1 }}>N</div>}
                {pi>0 && <div style={{ width:22,flexShrink:0 }} />}
                <div style={{ padding:"8px 11px",background:C.card,borderRadius:pi===0?"3px 11px 11px 11px":11,border:`1px solid ${C.border}`,fontSize:13,lineHeight:1.65,whiteSpace:"pre-wrap" }}>{p.v}</div>
              </div>);
              if (p.t==="tax") return <TaxCard key={pi} v={p.v} />;
              if (p.t==="steps") return <StepsCard key={pi} v={p.v} />;
              return null;
            })}
          </div>
        ))}
        {txs && <TxReview txs={txs} rates={rates} onUpdate={setTxs} onConfirm={confirmTx} onRateChange={(c,v)=>setRates(r=>({...r,[c]:v}))} />}
        {aiBusy && (<div style={{ display:"flex",gap:7 }}>
          <div style={{ width:22,height:22,borderRadius:6,background:C.gradient,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:700,color:"#fff",flexShrink:0 }}>N</div>
          <div style={{ padding:"9px 14px",background:C.card,borderRadius:"3px 11px 11px 11px",border:`1px solid ${C.border}` }}>
            <div style={{ display:"flex",gap:3 }}>{[0,1,2].map(i=><div key={i} style={{ width:5,height:5,borderRadius:"50%",background:C.green,animation:`blink 1s ${i*.15}s infinite` }} />)}</div>
          </div>
        </div>)}
      </div>

      <div style={{ padding:"8px 12px 10px",background:C.surface,borderTop:`1px solid ${C.border}` }}>
        <div style={{ display:"flex",gap:5 }}>
          <label style={{ width:36,height:36,borderRadius:8,background:C.card,border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",fontSize:14,color:C.muted }}>
            <input type="file" multiple accept=".csv,.txt,.pdf" onChange={e=>{handleFile(e.target.files);e.target.value="";}} style={{ display:"none" }} />📎
          </label>
          <div style={{ flex:1,display:"flex",background:C.bg,borderRadius:8,border:`1px solid ${C.border}` }}>
            <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleSend()}
              disabled={aiBusy} placeholder={aiBusy?"Thinking...":"Type here..."}
              style={{ flex:1,background:"transparent",border:"none",outline:"none",color:C.text,fontSize:13,padding:"9px 11px",fontFamily:"'DM Sans',sans-serif" }} />
            <button onClick={handleSend} disabled={!input.trim()||aiBusy} style={{ padding:"0 11px",background:"none",border:"none",color:input.trim()&&!aiBusy?C.green:C.dim,fontSize:15,cursor:input.trim()&&!aiBusy?"pointer":"default" }}>↑</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function HomePage({ onStart }) {
  return (
    <div style={{ minHeight:"100vh",background:C.bg,fontFamily:"'DM Sans',sans-serif",color:C.text,display:"flex",flexDirection:"column" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet" />
      <style>{`@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}@keyframes glow{0%,100%{box-shadow:0 0 16px ${C.green}18}50%{box-shadow:0 0 28px ${C.green}25}}`}</style>
      <div style={{ padding:"12px 18px",display:"flex",alignItems:"center",gap:8 }}>
        <div style={{ width:28,height:28,borderRadius:7,background:C.gradient,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,color:"#fff" }}>N</div>
        <div><div style={{ fontSize:14,fontWeight:700 }}>Nexprove</div><div style={{ fontSize:8,color:C.green,fontWeight:600,letterSpacing:"0.1em",textTransform:"uppercase",marginTop:-2 }}>TaxHub</div></div>
      </div>
      <div style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"0 20px",textAlign:"center" }}>
        <div style={{ animation:"float 3s ease-in-out infinite",marginBottom:16 }}>
          <div style={{ width:60,height:60,borderRadius:18,background:C.greenGlow,display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,border:`2px solid ${C.green}25` }}>🧾</div>
        </div>
        <h1 style={{ fontSize:26,fontWeight:700,lineHeight:1.2,margin:"0 0 10px",maxWidth:360 }}>File your <span style={{ color:C.green }}>Personal Income Tax</span> in minutes</h1>
        <p style={{ fontSize:14,color:C.muted,lineHeight:1.7,margin:"0 0 22px",maxWidth:360 }}>Upload bank statements. See every transaction detail — sender, channel, amount. Exclude non-income. AI computes your tax.</p>
        <button onClick={onStart} style={{ padding:"13px 30px",borderRadius:12,border:"none",background:C.gradient,color:"#fff",fontSize:15,fontWeight:700,cursor:"pointer",animation:"glow 3s ease-in-out infinite" }}>Start Filing Now →</button>
        <div style={{ display:"flex",gap:16,marginTop:24,flexWrap:"wrap",justifyContent:"center" }}>
          {[["💬","Chat naturally"],["📄","CSV & PDF"],["💱","Multi-currency"],["🔍","Full tx details"],["📋","Filing steps"]].map(([i,t],j)=>(
            <div key={j} style={{ textAlign:"center" }}><div style={{ fontSize:18 }}>{i}</div><div style={{ fontSize:10,color:C.muted,marginTop:1 }}>{t}</div></div>
          ))}
        </div>
      </div>
      <div style={{ padding:"10px",textAlign:"center",fontSize:10,color:C.dim }}>Built by <span style={{ color:C.green,fontWeight:600 }}>nexprove.com</span></div>
    </div>
  );
}
