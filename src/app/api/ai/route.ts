import { anthropic } from '@ai-sdk/anthropic';
import { streamText } from 'ai';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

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

export async function POST(req: Request) {
  const { messages } = await req.json();

  const result = await streamText({
    model: anthropic('claude-3-5-sonnet-20240620'),
    system: SYS,
    messages,
  });

  return result.toDataStreamResponse();
}
