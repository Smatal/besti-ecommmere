/**
 * Concern-wise recommendation chart, from the client document
 * BestieCares_Skin_and_Hair_Recommendation_Table.pdf.
 *
 * Each step names a catalog product id, or (when the product is not sold yet) only a label.
 * `note` carries the chart's own usage qualifier, shown beside the product.
 */

export type RoutineSkinType = 'dry-sensitive' | 'oily' | 'combination' | 'all';

export interface RoutineStep {
  /** Catalog product id; absent when the chart names a product that is not in the store. */
  productId?: string;
  /** Shown when the product is not in the store. */
  label?: string;
  note?: string;
}

export interface RoutineConcern {
  id: string;
  label: string;
  area: 'face' | 'eye' | 'hair';
  /** Routines by skin type. A concern with only `all` ignores the skin type choice. */
  routines: Partial<Record<RoutineSkinType, RoutineStep[]>>;
}

export const ROUTINE_SKIN_TYPES: { id: Exclude<RoutineSkinType, 'all'>; label: string }[] = [
  { id: 'dry-sensitive', label: 'Dry / Sensitive' },
  { id: 'oily', label: 'Oily' },
  { id: 'combination', label: 'Combination' },
];

const GW = { productId: 'facewash' };
const GWGentle = { productId: 'facewash', note: 'if gentle' };
const GA = { productId: 'glycolic' };
const KOJIC = { productId: 'kojic' };
const NIA = { productId: 'niacinamide' };
const VITC = { productId: 'vitaminc' };
const COLL = { productId: 'collagen' };
const LOTION = { productId: 'lotion' };
const AQUA = { productId: 'sunscreen' };
const TINT = { productId: 'tinted' };
const SA = { productId: 'antiacne' };
const CREAM: RoutineStep = { label: 'Moisturizing Cream' };
const EYE: RoutineStep = { label: 'Under-Eye Gel' };

/** Builds the three skin-type routines of a face concern. */
const face = (
  dry: RoutineStep[],
  oily: RoutineStep[],
  combination: RoutineStep[]
): RoutineConcern['routines'] => ({ 'dry-sensitive': dry, oily, combination });

export const ROUTINE_CONCERNS: RoutineConcern[] = [
  { id: 'maintenance', label: 'General skin maintenance', area: 'face', routines: face([GW, CREAM, AQUA], [GA, LOTION, TINT], [GW, LOTION, TINT]) },
  { id: 'tanning', label: 'Sun damage / Tanning', area: 'face', routines: face([GW, AQUA], [GA, TINT], [GW, TINT]) },
  { id: 'melasma', label: 'Melasma', area: 'face', routines: face([GW, KOJIC, NIA, AQUA], [GA, KOJIC, NIA, TINT], [GW, KOJIC, NIA, TINT]) },
  { id: 'dark-spots', label: 'Dark spots', area: 'face', routines: face([GW, KOJIC, VITC, AQUA], [GA, KOJIC, VITC, TINT], [GW, KOJIC, VITC, TINT]) },
  { id: 'post-acne', label: 'Post-acne marks', area: 'face', routines: face([GW, NIA, KOJIC, AQUA], [GA, NIA, KOJIC, TINT], [GW, NIA, KOJIC, TINT]) },
  { id: 'uneven-tone', label: 'Uneven skin tone', area: 'face', routines: face([GW, NIA, AQUA], [GA, VITC, NIA, TINT], [GW, VITC, NIA, TINT]) },
  { id: 'dull', label: 'Dull skin', area: 'face', routines: face([GW, VITC, CREAM, AQUA], [GA, VITC, TINT], [GW, VITC, TINT]) },
  {
    id: 'acne',
    label: 'Acne / Pimples',
    area: 'face',
    routines: face(
      [GW, { productId: 'antiacne', note: '10–30 min short-contact use, if suitable' }, CREAM, AQUA],
      [GA, SA, TINT],
      [GA, SA, TINT]
    ),
  },
  {
    id: 'blackheads',
    label: 'Blackheads / Whiteheads',
    area: 'face',
    routines: face([GW, { productId: 'antiacne', note: 'if tolerated' }, AQUA], [GA, SA, TINT], [GA, SA, TINT]),
  },
  { id: 'pores', label: 'Enlarged-looking pores', area: 'face', routines: face([GW, NIA, AQUA], [GA, NIA, TINT], [GW, NIA, TINT]) },
  { id: 'texture', label: 'Rough skin texture', area: 'face', routines: face([GW, CREAM, AQUA], [GA, TINT], [GA, TINT]) },
  { id: 'fine-lines', label: 'Fine lines', area: 'face', routines: face([GW, COLL, VITC, CREAM, AQUA], [GA, COLL, VITC, TINT], [GW, COLL, VITC, TINT]) },
  { id: 'wrinkles', label: 'Wrinkles', area: 'face', routines: face([GW, COLL, VITC, CREAM, AQUA], [GA, COLL, VITC, TINT], [GW, COLL, VITC, TINT]) },
  { id: 'firmness', label: 'Loss of firmness', area: 'face', routines: face([GW, COLL, VITC, CREAM, AQUA], [GA, COLL, VITC, TINT], [GW, COLL, VITC, TINT]) },
  { id: 'dryness', label: 'Dryness / Dehydration', area: 'face', routines: face([GW, CREAM, AQUA], [GW, LOTION, TINT], [GW, LOTION, TINT]) },
  { id: 'barrier', label: 'Compromised skin barrier', area: 'face', routines: face([GWGentle, CREAM, AQUA], [GWGentle, LOTION, TINT], [GWGentle, LOTION, TINT]) },
  { id: 'dark-circles', label: 'Dark circles', area: 'eye', routines: { all: [EYE, { label: 'Suitable Sunscreen' }] } },
  { id: 'puffiness', label: 'Under-eye puffiness', area: 'eye', routines: { all: [EYE, { label: 'Suitable Sunscreen' }] } },
  { id: 'eye-lines', label: 'Under-eye fine lines', area: 'eye', routines: { all: [EYE, { label: 'Suitable Sunscreen' }] } },
  {
    id: 'hair-fall',
    label: 'Hair fall / Reduced hair density',
    area: 'hair',
    routines: { all: [{ productId: 'shampoo' }, { label: 'Anti-Hairfall Serum (5% Redensyl)' }, { label: 'Redensyl Combo Serum' }] },
  },
  { id: 'frizzy', label: 'Frizzy hair', area: 'hair', routines: { all: [{ productId: 'shampoo' }, { productId: 'conditioner' }] } },
  { id: 'dry-hair', label: 'Dry hair', area: 'hair', routines: { all: [{ productId: 'shampoo' }, { productId: 'conditioner' }] } },
  { id: 'tangled', label: 'Tangled hair', area: 'hair', routines: { all: [{ productId: 'shampoo' }, { productId: 'conditioner' }] } },
  { id: 'rough-hair', label: 'Rough hair texture', area: 'hair', routines: { all: [{ productId: 'shampoo' }, { productId: 'conditioner' }] } },
];

/** Returns the chart's routine for a concern and skin type. */
export function getRoutine(concernId: string, skinType: Exclude<RoutineSkinType, 'all'>): RoutineStep[] {
  const concern = ROUTINE_CONCERNS.find((c) => c.id === concernId);
  if (!concern) return [];
  return concern.routines.all ?? concern.routines[skinType] ?? [];
}

/** The chart's closing guidance, shown with every recommendation. */
export const ROUTINE_GUIDANCE =
  'These are suggested combinations, not a requirement to layer every product at once. Introduce active serums gradually, especially on sensitive skin, and avoid over-exfoliation when combining glycolic and salicylic products. Use sunscreen in the morning and reapply as directed.';
