import type { Product } from '@/shared/types/product';

/**
 * Display names for the `concern` values a product can carry (see the Sanity
 * product schema). The products themselves decide which concerns are shown.
 */
export const CONCERN_LABELS: Record<string, string> = {
  sun: 'Sun protection',
  pigmentation: 'Pigmentation & dark spots',
  dullness: 'Dullness & glow',
  aging: 'Fine lines & firmness',
  acne: 'Acne & clogged pores',
  hairfall: 'Hair fall & scalp',
  dryness: 'Dryness & barrier care',
  dandruff: 'Dandruff & scalp',
  frizz: 'Frizz & dry hair',
};

export function concernLabel(id: string): string {
  return CONCERN_LABELS[id] ?? id.charAt(0).toUpperCase() + id.slice(1);
}

export interface ConcernGroup {
  id: string;
  label: string;
  products: Product[];
}

/** Products grouped by concern, in the order of CONCERN_LABELS, then any others. */
export function groupByConcern(products: Product[]): ConcernGroup[] {
  const map = new Map<string, Product[]>();
  for (const p of products) {
    if (!p.concern) continue;
    const list = map.get(p.concern) ?? [];
    list.push(p);
    map.set(p.concern, list);
  }
  const ordered = [...Object.keys(CONCERN_LABELS).filter((id) => map.has(id)), ...[...map.keys()].filter((id) => !(id in CONCERN_LABELS))];
  return ordered.map((id) => ({ id, label: concernLabel(id), products: map.get(id)! }));
}
