import { PIT_BANDS_OLD, PIT_BANDS_NEW } from './constants';

export function computePIT(grossIncome: number, regime: 'old' | 'new' = 'old', annualRent = 0) {
  let taxableIncome, reliefDetails;
  if (regime === "old") {
    const cra1 = Math.max(200000, grossIncome * 0.01);
    const cra2 = grossIncome * 0.2;
    const totalRelief = cra1 + cra2;
    taxableIncome = Math.max(0, grossIncome - totalRelief);
    reliefDetails = { type: "CRA", cra1, cra2, totalRelief };
  } else {
    const rentRelief = Math.min(annualRent * 0.2, 500000);
    taxableIncome = Math.max(0, grossIncome - rentRelief);
    reliefDetails = { type: "Rent Relief", rentRelief };
  }
  const bands = regime === "old" ? PIT_BANDS_OLD : PIT_BANDS_NEW;
  let tax = 0, remaining = taxableIncome, breakdown = [];
  for (const band of bands) {
    if (remaining <= 0) break;
    const width = band.max === Infinity ? remaining : band.max - band.min;
    const taxable = Math.min(remaining, width);
    const t = taxable * band.rate;
    breakdown.push({ ...band, taxable, tax: t });
    tax += t;
    remaining -= taxable;
  }
  const effectiveRate = grossIncome > 0 ? (tax / grossIncome) * 100 : 0;
  const minimumTax = regime === "old" ? grossIncome * 0.01 : 0;
  const finalTax = regime === "old" ? Math.max(tax, minimumTax) : tax;
  
  return { 
    grossIncome, 
    taxableIncome, 
    tax: finalTax, 
    effectiveRate: grossIncome > 0 ? (finalTax / grossIncome) * 100 : 0, 
    breakdown, 
    reliefDetails, 
    minimumTax, 
    regime 
  };
}
