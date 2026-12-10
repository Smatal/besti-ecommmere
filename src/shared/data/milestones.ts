/**
 * Cart milestone gifts. Shared by the cart UI (progress bar) and the server
 * (which records earned gifts on the order so fulfillment knows to pack them).
 */
export const MINI_CLEANSER_THRESHOLD = 999;
export const TOTE_BAG_THRESHOLD = 1499;

export function getEarnedGifts(subtotal: number): string[] {
  const gifts: string[] = [];
  if (subtotal >= MINI_CLEANSER_THRESHOLD) gifts.push("Free Deluxe Mini Cleanser");
  if (subtotal >= TOTE_BAG_THRESHOLD) gifts.push("Free Bestie Tote Bag");
  return gifts;
}
