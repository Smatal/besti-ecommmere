import type { Product } from '@/shared/types/product';

/** What the shop grid is narrowed to: everything, one category, or one concern. */
export type ShopFilter = { kind: 'all' } | { kind: 'category'; id: string } | { kind: 'concern'; id: string };

export const ALL_PRODUCTS: ShopFilter = { kind: 'all' };

/** Old links used a few category spellings that the catalog no longer does. */
const CATEGORY_ALIASES: Record<string, string> = {
  serum: 'serums',
  facewash: 'cleansers',
  lotion: 'moisturizer',
};

export function normaliseCategory(id: string): string {
  return CATEGORY_ALIASES[id] ?? id;
}

export function matchesFilter(product: Product, filter: ShopFilter): boolean {
  if (filter.kind === 'all') return true;
  if (filter.kind === 'category') return normaliseCategory(product.category) === filter.id;
  return product.concern === filter.id;
}

export function sameFilter(a: ShopFilter, b: ShopFilter): boolean {
  if (a.kind !== b.kind) return false;
  return a.kind === 'all' || (b.kind !== 'all' && a.id === b.id);
}

/** Reads ?category= or ?concern= from a page URL. */
export function filterFromSearch(params: URLSearchParams): ShopFilter {
  const category = params.get('category');
  if (category && category !== 'all') return { kind: 'category', id: normaliseCategory(category) };
  const concern = params.get('concern');
  if (concern) return { kind: 'concern', id: concern };
  return ALL_PRODUCTS;
}

/** The query string that reopens the home page with this filter, e.g. "?category=serums". */
export function filterToSearch(filter: ShopFilter): string {
  if (filter.kind === 'all') return '';
  return `?${filter.kind}=${encodeURIComponent(filter.id)}`;
}
