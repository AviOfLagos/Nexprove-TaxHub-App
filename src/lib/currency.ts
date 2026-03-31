export const fmt = (n: number) =>
  "₦" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export const fmtC = (n: number, cur: string) => {
  const symbol = { NGN: "₦", USD: "$", GBP: "£", EUR: "€" }[cur] || "";
  return symbol + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};

export function detectCurrency(text: string) {
  if (/USD|\$/i.test(text)) return "USD";
  if (/GBP|£/i.test(text)) return "GBP";
  if (/EUR|€/i.test(text)) return "EUR";
  return "NGN";
}
