export type ItineraryMargin = {
  amount: number;
  percentage: number;
};

export function calculateItineraryMargin(
  price: number,
  costPrice: number,
): ItineraryMargin | null {
  if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(costPrice) || costPrice <= 0) {
    return null;
  }

  const amount = price - costPrice;
  return { amount, percentage: (amount / price) * 100 };
}
