export type WHTPaymentType = 'professional' | 'contract' | 'management' | 'rent' | 'dividend' | 'interest' | 'royalty' | 'directors' | 'goods';

export function computeWHT(amount: number, type: WHTPaymentType, isResident = true) {
  const rates: Record<WHTPaymentType, { resident: number, nonResident: number }> = {
    professional: { resident: 0.05, nonResident: 0.10 },
    contract: { resident: 0.05, nonResident: 0.075 },
    management: { resident: 0.05, nonResident: 0.10 },
    rent: { resident: 0.10, nonResident: 0.10 },
    dividend: { resident: 0.10, nonResident: 0.10 },
    interest: { resident: 0.10, nonResident: 0.10 },
    royalty: { resident: 0.05, nonResident: 0.10 },
    directors: { resident: 0.15, nonResident: 0.20 },
    goods: { resident: 0.02, nonResident: 0.02 },
  };
  const r = rates[type] || rates.professional;
  const rate = isResident ? r.resident : r.nonResident;
  const wht = amount * rate;
  return { amount, type, isResident, rate, wht };
}
