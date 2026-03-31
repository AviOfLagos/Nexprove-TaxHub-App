import { detectCurrency } from '../currency';

export function parseCSV(rawText: string, fileName: string) {
  const cur = detectCurrency(rawText);
  const lines = rawText.split("\n").filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g,"").toLowerCase());
  const txs = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map(c => c.trim().replace(/^"|"$/g,""));
    if (cols.length < 2) continue;
    const meta: any = {};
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
      if (/opay|palmpay|kuda|moniepoint|paystack|flutterwave|chipper/i.test(desc)) meta._channel = desc.match(/opay|palmpay|kuda|moniepoint|paystack|flutterwave|chipper/i)![0];
      else if (/nip|nibss|ussd|pos|atm|mobile|web|bank\s*transfer/i.test(desc)) meta._channel = desc.match(/nip|nibss|ussd|pos|atm|mobile|web|bank\s*transfer/i)![0];
    }
    txs.push({ date, desc: desc||`Row ${i}`, amount, type, bank: fileName, currency: cur, meta, id:`c${i}${Date.now()}${Math.random().toString(36).slice(2,6)}` });
  }
  return txs;
}

export async function parsePDF(file: File) {
  if (!(window as any).pdfjsLib) {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    document.head.appendChild(s);
    await new Promise(r => { s.onload=r; s.onerror=r; });
    if ((window as any).pdfjsLib) (window as any).pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  }
  if (!(window as any).pdfjsLib) return [];
  const buf = await file.arrayBuffer();
  const pdf = await (window as any).pdfjsLib.getDocument({data:buf}).promise;
  let fullText = ""; const txs = [];
  for (let p=1; p<=Math.min(pdf.numPages,30); p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const lines: string[] = []; let cur="",lastY: number | null=null;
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
      const meta: any = { _rawLine: line };
      const senderM = desc.match(/(?:from|frm|by)[:\s]*([A-Za-z\s.]+?)(?:\s*[-\/|]|\s*$)/i);
      if (senderM) meta._sender = senderM[1].trim();
      if (/opay|palmpay|kuda|moniepoint|paystack|flutterwave/i.test(line)) meta._channel = line.match(/opay|palmpay|kuda|moniepoint|paystack|flutterwave/i)![0];
      txs.push({ date:dateM?.[0]||"", desc:desc.slice(0,120), amount, type, bank:file.name, currency:"NGN", meta, id:`p${p}${txs.length}${Date.now()}` });
    }
  }
  const cur = detectCurrency(fullText);
  txs.forEach(t => t.currency=cur);
  return txs;
}

export function categorize(txs: any[]) {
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
