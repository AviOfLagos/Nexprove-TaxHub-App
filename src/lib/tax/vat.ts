export function computeVAT(sales: number, purchases: number) {
  const outputVAT = sales * 0.075;
  const inputVAT = purchases * 0.075;
  const netVAT = Math.max(0, outputVAT - inputVAT);
  return { sales, purchases, outputVAT, inputVAT, netVAT };
}
