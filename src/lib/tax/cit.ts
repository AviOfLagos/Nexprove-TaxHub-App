export function computeCIT(turnover: number, profit: number, regime: 'old' | 'new' = 'old') {
  let rate, category;
  if (regime === "old") {
    if (turnover <= 25000000) { rate = 0; category = "Small"; }
    else if (turnover <= 100000000) { rate = 0.2; category = "Medium"; }
    else { rate = 0.3; category = "Large"; }
  } else {
    if (turnover <= 50000000) { rate = 0; category = "Small (Exempt)"; }
    else { rate = 0.25; category = "Large"; }
  }
  const cit = profit * rate;
  const tet = regime === "old" ? profit * 0.025 : 0;
  const devLevy = regime === "new" ? profit * 0.04 : 0;
  const itLevy = regime === "old" ? profit * 0.01 : 0;
  const total = cit + tet + devLevy + itLevy;
  
  return { 
    turnover, 
    profit, 
    rate, 
    category, 
    cit, 
    tet, 
    devLevy, 
    itLevy, 
    total, 
    regime 
  };
}
