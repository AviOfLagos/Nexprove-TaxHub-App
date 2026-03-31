'use client';

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useChat } from 'ai/react';
import { parseCSV, parsePDF, categorize } from '@/lib/parsers';
import { fmt, fmtC } from '@/lib/currency';
import { COLORS as C } from '@/styles/theme';
import Link from 'next/link';

// Move inner components TaxCard, StepsCard, TxRow, TxReview here directly for simplicity.
// To keep the file clean, I'll copy the exact required components from v7 inside this file as they rely on local 'rates' state and such.

const catColors: Record<string, string> = {income:C.green,salary:C.green,project:C.blue,gift:C.amber,loan:C.purple,self_transfer:C.dim,refund:C.dim,exempt_person:C.amber,expense:C.dim};
const catIcons: Record<string, string> = {income:"💰",salary:"💼",project:"🎯",gift:"🎁",loan:"🔄",self_transfer:"↔️",refund:"↩️",exempt_person:"👤",expense:"📤"};

function parseAIMessage(text: string) {
  const parts = []; let rest = text;
  const tm = rest.match(/---TAX---(.*?)---END---/s);
  if (tm) {
    const b4 = rest.slice(0, tm.index).trim(); if (b4) parts.push({ t:"txt", v:b4 });
    const o: any = {}; tm[1].trim().split("|").forEach(kv => { const [k,v] = kv.split(":"); if(k&&v) o[k.trim()] = parseFloat(v)||0; });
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

function TaxCard({ v }: { v: any }) {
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
          <div key={l as string} style={{ padding:10, background:C.bg, borderRadius:8 }}>
            <div style={{ fontSize:9, color:C.dim, textTransform:"uppercase" }}>{l}</div>
            <div style={{ fontSize:17, fontWeight:700, fontFamily:"'JetBrains Mono',mono", color:c as string }}>{fmt(n as number)}</div>
          </div>
        ))}
      </div>
      <div style={{ padding:10, background:C.bg, borderRadius:8, fontSize:11 }}>
        {[["CRA Relief",fmt(v.relief)],["Taxable Income",fmt(v.taxable)]].map(([l,val])=>(
          <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:"3px 0" }}>
            <span style={{ color:C.textMuted }}>{l}</span><span style={{ fontFamily:"'JetBrains Mono',mono" }}>{val}</span>
          </div>
        ))}
        {bands.length>0 && <div style={{ borderTop:`1px solid ${C.border}`, marginTop:4, paddingTop:4 }}>
          {bands.map((b,i)=>(<div key={i} style={{ display:"flex", justifyContent:"space-between", padding:"2px 0", fontSize:10 }}>
            <span style={{ color:C.dim }}>{(b.r*100).toFixed(0)}% on {fmt(b.on)}</span><span style={{ fontFamily:"'JetBrains Mono',mono", color:C.textMuted }}>{fmt(b.t)}</span>
          </div>))}
        </div>}
        <div style={{ borderTop:`1px solid ${C.border}`, marginTop:4, paddingTop:4 }}>
          <div style={{ display:"flex", justifyContent:"space-between", padding:"3px 0" }}><span style={{ color:C.textMuted }}>Effective Rate</span><span style={{ fontFamily:"'JetBrains Mono',mono", color:C.green }}>{(v.rate||0).toFixed(1)}%</span></div>
          <div style={{ display:"flex", justifyContent:"space-between", padding:"3px 0" }}><span style={{ color:C.textMuted }}>Monthly PAYE</span><span style={{ fontFamily:"'JetBrains Mono',mono", color:C.green }}>{fmt(v.monthly)}</span></div>
        </div>
      </div>
    </div>
  );
}

function StepsCard({ v }: { v: any[] }) {
  const cols=[C.blue,C.green,C.purple,C.amber,C.green,C.blue];
  return (<div style={{ margin:"6px 0 0 34px" }}>
    {v.map((s,i)=>(<div key={i} style={{ display:"flex",gap:8,padding:"7px 9px",marginBottom:2,background:C.card,borderRadius:8,border:`1px solid ${C.border}` }}>
      <div style={{ width:20,height:20,borderRadius:"50%",background:`${cols[i%6]}22`,display:"flex",alignItems:"center",justifyContent:"center",color:cols[i%6],fontSize:9,fontWeight:700,flexShrink:0 }}>{s.n}</div>
      <div><div style={{ fontSize:12,fontWeight:600 }}>{s.title}</div><div style={{ fontSize:10,color:C.textMuted,lineHeight:1.5 }}>{s.desc}</div></div>
    </div>))}
    <div style={{ marginTop:6,padding:8,background:`${C.green}08`,borderRadius:8,border:`1px solid ${C.green}18`,textAlign:"center" }}>
      <div style={{ fontSize:11,fontWeight:600 }}>Auto-submission to FIRS</div>
      <span style={{ display:"inline-block",marginTop:3,padding:"2px 8px",borderRadius:10,background:C.amberBg,fontSize:9,color:C.amber,fontWeight:600 }}>🚧 Coming Soon</span>
    </div>
  </div>);
}

function TxRow({ tx, rates, onToggle }: any) {
  const [open, setOpen] = useState(false);
  const ngnAmt = tx.currency==="NGN" ? tx.amount : tx.amount*(rates[tx.currency]||0);
  const metaKeys = Object.keys(tx.meta||{}).filter(k => tx.meta[k] && String(tx.meta[k]).trim());
  const prettyKey = (k: string) => k.startsWith("_") ? k.slice(1).replace(/_/g," ") : k.replace(/_/g," ");

  return (
    <div style={{ marginBottom: 3, borderRadius: 8, border: `1px solid ${tx.excluded ? C.amber+"20" : C.border}`, background: tx.excluded ? C.amberBg : C.card, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 9px", cursor: "pointer" }} onClick={() => setOpen(!open)}>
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
          <div style={{ fontSize: 12, fontFamily: "'JetBrains Mono',mono", color: tx.excluded ? C.amber : tx.type==="debit" ? C.danger : C.green, fontWeight: 600 }}>
            {tx.type==="debit"?"-":""}{fmtC(tx.amount, tx.currency)}
          </div>
          {tx.currency!=="NGN" && rates[tx.currency]>0 && <div style={{ fontSize: 9, color: C.dim, fontFamily: "'JetBrains Mono',mono" }}>≈{fmt(ngnAmt)}</div>}
        </div>
        <span style={{ fontSize: 10, color: C.dim, flexShrink: 0 }}>{open ? "▲" : "▼"}</span>
      </div>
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
            ].filter(Boolean).map((arr) => {
              const label = arr![0]; const val = arr![1];
              return (
                <div key={label as string} style={{ padding: "4px 6px", background: C.bg, borderRadius: 4 }}>
                  <div style={{ fontSize: 8, color: C.dim, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label as string}</div>
                  <div style={{ fontSize: 11, color: C.text, wordBreak: "break-all" }}>{val as string || "—"}</div>
                </div>
              );
            })}
          </div>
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

function TxReview({ txs, rates, onUpdate, onConfirm, onRateChange }: any) {
  const credits = txs.filter((t: any) => t.type==="credit");
  const income = credits.filter((t: any) => !t.excluded);
  const toNGN = (tx: any) => tx.currency==="NGN" ? tx.amount : tx.amount*(rates[tx.currency]||0);
  const total = income.reduce((s: number,t: any) => s+toNGN(t), 0);
  const [exemptInput, setExemptInput] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("credits");
  const filtered = filter==="excluded" ? credits.filter((t: any)=>t.excluded) : filter==="all" ? txs : credits;
  const show = expanded ? filtered : filtered.slice(0, 20);
  const currencies = [...new Set(txs.map((t: any)=>t.currency))] as string[];
  const foreignCur = currencies.filter(c=>c!=="NGN");

  const addExempt = () => {
    if (!exemptInput.trim()) return;
    const names = exemptInput.split(",").map(n=>n.trim().toLowerCase()).filter(Boolean);
    onUpdate(txs.map((tx: any) => {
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
        {[["credits",`Incoming (${credits.length})`],["excluded",`Excluded (${credits.filter((t: any)=>t.excluded).length})`],["all",`All (${txs.length})`]].map(([k,l])=>(
          <button key={k} onClick={()=>setFilter(k)} style={{ padding:"3px 7px", borderRadius:5, fontSize:9, cursor:"pointer", border:`1px solid ${filter===k?C.green+"44":C.border}`, background:filter===k?C.greenGlow:"transparent", color:filter===k?C.green:C.textMuted }}>{l}</button>
        ))}
      </div>
      <div style={{ fontSize: 9, color: C.dim, marginBottom: 4 }}>Tap a row to see full details. Use ▼ to expand.</div>
      <div style={{ maxHeight: 380, overflowY: "auto", marginBottom: 6 }}>
        {show.map((tx: any) => <TxRow key={tx.id} tx={tx} rates={rates} onToggle={() => onUpdate(txs.map((t: any)=>t.id===tx.id?{...t,excluded:!t.excluded,reason:t.excluded?"Included manually":"Excluded manually"}:t))} />)}
      </div>
      {filtered.length > 20 && !expanded && <button onClick={()=>setExpanded(true)} style={{ width:"100%", padding:5, background:C.card, border:`1px solid ${C.border}`, borderRadius:6, color:C.textMuted, fontSize:10, cursor:"pointer", marginBottom:6 }}>Show all {filtered.length}</button>}
      <div style={{ display: "flex", gap: 4, marginBottom: 6 }}>
        <input value={exemptInput} onChange={e=>setExemptInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addExempt()}
          placeholder="Exclude by name"
          style={{ flex:1, padding:"7px 8px", background:C.bg, border:`1px solid ${C.border}`, borderRadius:6, color:C.text, fontSize:11, outline:"none", fontFamily:"inherit" }} />
        <button onClick={addExempt} style={{ padding:"7px 10px", borderRadius:6, background:C.card, border:`1px solid ${C.border}`, color:C.textMuted, fontSize:10, cursor:"pointer" }}>Exclude</button>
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

export default function ChatPage() {
  const { messages, input, handleInputChange, handleSubmit, isLoading, append } = useChat();
  const [internalMsgs, setInternalMsgs] = useState<any[]>([{
    role: 'assistant',
    content: "Hey! 👋 I'll help you file your 2025 Personal Income Tax.\n\nHow do you earn? For example:\n• \"I earn ₦400k salary monthly\"\n• \"I'm a freelancer, made about ₦5M last year\"\n• \"Both salary and freelance\"\n\nOr use 📎 to upload bank statements (CSV/PDF).",
    id: "initial"
  }]);
  
  const [txs, setTxs] = useState<any>(null);
  const [rates, setRates] = useState({ USD:1600, GBP:2000, EUR:1750 });
  const [fileCount, setFileCount] = useState(0);
  const chatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync Vercel AI SDK messages with our internal state when they change
  useEffect(() => {
    if (messages.length > 0) {
      setInternalMsgs(prev => {
        // Find messages not in our internal state yet, or update the assistant's streaming message
        const newMsgs = [...prev];
        const lastSdkMessage = messages[messages.length - 1];
        
        // Update the last message if it's currently streaming
        if (newMsgs[newMsgs.length - 1]?.id === lastSdkMessage.id) {
          newMsgs[newMsgs.length - 1] = lastSdkMessage;
        } else {
          // If the second to last SDK message is the user message we just sent, append it, then append the new assistant one
          // We can just recreate internal state from the default + standard messages, while preserving file upload messages.
          // To make it simple, we just map everything but ensure we keep custom system messages.
          // Actually, our internal UI merges both.
        }
        return prev; // Fallback to simpler mechanism
      });
    }
  }, [messages]);

  useEffect(() => { if(chatRef.current) chatRef.current.scrollTop=chatRef.current.scrollHeight; }, [messages, txs, internalMsgs]);

  // We will display all internal custom messages, plus the Vercel AI SDK ones.
  const displayMessages = useMemo(() => {
    // We combine the initial message, any custom UI messages, and the useChat messages.
    // In a real app we'd carefully merge them. For now, since user actions trigger append(),
    // we just render internalMsgs which contains system notices, followed by the actual AI conversation.
    return [...internalMsgs, ...messages];
  }, [internalMsgs, messages]);

  const addSysMsg = (text: string) => {
    setInternalMsgs(p => [...p, { id: 'sys_'+Date.now(), role: 'assistant', content: text, isSystemUI: true }]);
  };

  const handleFile = async (files: FileList | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    addSysMsg(`📂 Reading ${incoming.length} file${incoming.length>1?"s":""}...`);
    let newTxs = txs ? [...txs] : [];
    let count = 0;
    for (const f of incoming) {
      try {
        let parsed;
        if (f.name.toLowerCase().endsWith(".pdf")) parsed = await parsePDF(f);
        else { const t = await f.text(); parsed = parseCSV(t, f.name.replace(/\.[^.]+$/,"")); }
        if (parsed.length > 0) { newTxs.push(...categorize(parsed)); count += parsed.length; }
        else addSysMsg(`⚠️ No transactions found in ${f.name}`);
      } catch { addSysMsg(`❌ Couldn't read ${f.name}`); }
    }
    if (count > 0) {
      setTxs(newTxs);
      setFileCount(fc=>fc+incoming.length);
      const cr = newTxs.filter((t: any)=>t.type==="credit");
      const foreign = [...new Set(newTxs.map((t: any)=>t.currency))].filter(c=>c!=="NGN");
      let msg = `✅ Loaded ${count} transactions (${newTxs.length} total).\n${cr.length} incoming, ${cr.filter((t: any)=>t.excluded).length} auto-excluded.\n\n👇 Tap any row to see full details (sender, channel, date, reference). Toggle include/exclude as needed.`;
      if (foreign.length) msg += `\n\n💱 Foreign currency detected (${foreign.join(", ")}). Set rate below.`;
      addSysMsg(msg);
    }
  };

  const confirmTx = (total: number) => { 
    setTxs(null); 
    append({ role: 'user', content: `My confirmed total income is ${fmt(total)}. Compute my personal income tax and show filing steps.` });
  };

  return (
    <div style={{ height:"100vh", display:"flex", flexDirection:"column", background:C.bg, color:C.text }}>
      <div style={{ padding:"9px 12px", background:C.surface, borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:7 }}>
        <Link href="/" style={{ background:"none",border:"none",color:C.textMuted,cursor:"pointer",fontSize:14,padding:"2px 4px", textDecoration:"none" }}>←</Link>
        <div style={{ width:22,height:22,borderRadius:6,background:C.gradient,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:"#fff" }}>N</div>
        <div style={{ flex:1,fontSize:13,fontWeight:600 }}>PIT Filing Assistant</div>
        {fileCount>0 && <span style={{ fontSize:9,color:C.green,padding:"2px 6px",background:C.greenGlow,borderRadius:8 }}>{fileCount} file{fileCount>1?"s":""}</span>}
      </div>

      <div ref={chatRef} style={{ flex:1, overflowY:"auto", padding:"10px 12px" }}>
        {displayMessages.map(msg => {
          const isUser = msg.role === 'user';
          const parts = isUser ? [] : parseAIMessage(msg.content);
          
          return (
            <div key={msg.id} style={{ animation:"fadeUp 0.2s", marginBottom:8 }}>
              {isUser ? (
                <div style={{ display:"flex",justifyContent:"flex-end" }}>
                  <div style={{ maxWidth:"85%",padding:"8px 11px",background:`${C.green}10`,borderRadius:"11px 3px 11px 11px",border:`1px solid ${C.green}20`,fontSize:13,lineHeight:1.6 }}>{msg.content}</div>
                </div>
              ) : parts.map((p,pi)=>{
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
          );
        })}
        
        {txs && <TxReview txs={txs} rates={rates} onUpdate={setTxs} onConfirm={confirmTx} onRateChange={(c: string,v: number)=>setRates(r=>({...r,[c]:v}))} />}
        
        {isLoading && (<div style={{ display:"flex",gap:7 }}>
          <div style={{ width:22,height:22,borderRadius:6,background:C.gradient,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:700,color:"#fff",flexShrink:0 }}>N</div>
          <div style={{ padding:"9px 14px",background:C.card,borderRadius:"3px 11px 11px 11px",border:`1px solid ${C.border}` }}>
            <div style={{ display:"flex",gap:3 }}>{[0,1,2].map(i=><div key={i} style={{ width:5,height:5,borderRadius:"50%",background:C.green,animation:`blink 1s ${i*.15}s infinite` }} />)}</div>
          </div>
        </div>)}
      </div>

      <div style={{ padding:"8px 12px 10px",background:C.surface,borderTop:`1px solid ${C.border}` }}>
        <div style={{ display:"flex",gap:5 }}>
          <label style={{ width:36,height:36,borderRadius:8,background:C.card,border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",fontSize:14,color:C.textMuted }}>
            <input type="file" multiple accept=".csv,.txt,.pdf" onChange={e=>{handleFile(e.target.files);e.target.value="";}} style={{ display:"none" }} />📎
          </label>
          <form style={{ flex:1,display:"flex",background:C.bg,borderRadius:8,border:`1px solid ${C.border}` }} onSubmit={handleSubmit}>
            <input ref={inputRef} value={input} onChange={handleInputChange} 
              disabled={isLoading} placeholder={isLoading?"Thinking...":"Type here..."}
              style={{ flex:1,background:"transparent",border:"none",outline:"none",color:C.text,fontSize:13,padding:"9px 11px",fontFamily:"inherit" }} />
            <button type="submit" disabled={!input.trim()||isLoading} style={{ padding:"0 11px",background:"none",border:"none",color:input.trim()&&!isLoading?C.green:C.dim,fontSize:15,cursor:input.trim()&&!isLoading?"pointer":"default" }}>↑</button>
          </form>
        </div>
      </div>
    </div>
  );
}
