// Prices and limits. The same numbers are enforced in supabase/migrations/0002_app.sql: change both together.

export const FREE = { swipesPerDay: 25, visibleProfiles: 10, messagesPerMatch: 3 } as const;
export const COIN_COST = { superLike: 5, boost: 30, unlockChat: 20 } as const;
export const MAX_PHOTOS = 6;

export type ProductId = "premium_1m" | "premium_3m" | "coins_50" | "coins_120" | "coins_300";

export const products: Record<ProductId, { name: string; price: number; note: string }> = {
  premium_1m: { name: "Premium · 1 month", price: 499, note: "Rs 499 / month" },
  premium_3m: { name: "Premium · 3 months", price: 1199, note: "Rs 400 / month, save 20%" },
  coins_50: { name: "50 coins", price: 199, note: "10 Super Likes" },
  coins_120: { name: "120 coins", price: 399, note: "Best for Boosts" },
  coins_300: { name: "300 coins", price: 899, note: "Best value" },
};

export function isProductId(v: string): v is ProductId {
  return v in products;
}
