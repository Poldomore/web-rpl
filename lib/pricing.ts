// Shared by client (live preview) and server (source of truth, PRD §6.1).
export type Scheme = 'ONE_TIME' | 'CONTRACT';
export type PaymentOption = 'DP_50' | 'FULL';

export type PricedItem = { pricePerPortion: number; contractPricePerPortion: number | null; qty: number };

export function unitPrice(item: PricedItem, scheme: Scheme) {
  return scheme === 'CONTRACT' ? (item.contractPricePerPortion ?? item.pricePerPortion) : item.pricePerPortion;
}

export function computeTotals(items: PricedItem[], scheme: Scheme, paymentOption: PaymentOption, contractDays: number) {
  const dailyTotal = items.reduce((sum, i) => sum + unitPrice(i, scheme) * i.qty, 0);
  const grandTotal = scheme === 'CONTRACT' ? dailyTotal * contractDays : dailyTotal;
  const amountDue = paymentOption === 'DP_50' ? Math.ceil(grandTotal * 0.5) : grandTotal;
  return { dailyTotal, grandTotal, amountDue, remaining: grandTotal - amountDue };
}
