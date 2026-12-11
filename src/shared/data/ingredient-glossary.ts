/**
 * Plain-language meaning of the ingredients our products use, so the store can lead
 * with what an ingredient does for the customer and keep its real name alongside.
 * Wording stays cosmetic ("helps", "the look of"): no medical claims.
 */
export interface IngredientInfo {
  /** Stable key, also used to de-duplicate. */
  key: string;
  /** Name as customers see it. */
  name: string;
  /** 2–4 word benefit for pills, e.g. "Fades dark spots". */
  benefit: string;
  /** One friendly sentence. */
  why: string;
}

interface Entry extends IngredientInfo {
  match: RegExp;
}

// Order matters only where names overlap: longer / more specific names come first.
const ENTRIES: Entry[] = [
  { key: 'kojic', match: /kojic acid/i, name: 'Kojic Acid', benefit: 'Fades dark spots', why: 'Helps fade the look of dark spots and pigmentation.' },
  { key: 'arbutin', match: /alpha arbutin/i, name: 'Alpha Arbutin', benefit: 'Evens skin tone', why: 'Helps even out patchy, uneven skin tone.' },
  { key: 'ethylascorbic', match: /3-o-ethyl ascorbic acid/i, name: 'Vitamin C (Ethyl Ascorbic Acid)', benefit: 'Boosts glow', why: 'A stable form of Vitamin C for brighter-looking skin.' },
  { key: 'glycerylascorbate', match: /glyceryl ascorbate/i, name: 'Glyceryl Ascorbate', benefit: 'Gentle brightening', why: 'A gentle Vitamin C that supports an even, bright look.' },
  { key: 'vitaminc', match: /vitamin c\b/i, name: 'Vitamin C', benefit: 'Boosts glow', why: 'Brightens dull skin for a fresh, radiant look.' },
  { key: 'niacinamide', match: /niacinamide/i, name: 'Niacinamide', benefit: 'Refines pores', why: 'Helps refine the look of pores and balance oil.' },
  { key: 'licorice', match: /licorice/i, name: 'Licorice Extract', benefit: 'Soothes & brightens', why: 'Calms skin while supporting a brighter tone.' },
  { key: 'glutathione', match: /glutathione/i, name: 'Glutathione', benefit: 'Brightens dull skin', why: 'Supports a clearer, more luminous complexion.' },
  { key: 'glycolic', match: /glycolic acid/i, name: 'Glycolic Acid', benefit: 'Smooths texture', why: 'Gently clears away dull surface cells for smoother skin.' },
  { key: 'salicylic', match: /salicylic acid/i, name: 'Salicylic Acid', benefit: 'Unclogs pores', why: 'Gets into pores to help clear oil and buildup.' },
  { key: 'mandelic', match: /mandelic acid/i, name: 'Mandelic Acid', benefit: 'Gentle exfoliation', why: 'A mild exfoliant suited to sensitive, acne-prone skin.' },
  { key: 'zinc', match: /zinc pca/i, name: 'Zinc PCA', benefit: 'Controls oil', why: 'Helps keep shine and excess oil in check.' },
  { key: 'aczero', match: /ac zero/i, name: 'AC Zero', benefit: 'Targets breakouts', why: 'A blend aimed at the look of blemishes.' },
  { key: 'centella', match: /centella/i, name: 'Centella Asiatica', benefit: 'Calms redness', why: 'A soothing plant extract for stressed, red-looking skin.' },
  { key: 'teatree', match: /tea tree/i, name: 'Tea Tree', benefit: 'Purifies', why: 'A naturally purifying extract that keeps skin and scalp fresh.' },
  { key: 'coq10', match: /coenzyme q10/i, name: 'Coenzyme Q10', benefit: 'Antioxidant care', why: 'An antioxidant that helps defend skin from daily stress.' },
  { key: 'greentea', match: /green tea/i, name: 'Green Tea', benefit: 'Antioxidant care', why: 'Antioxidant-rich and calming.' },
  { key: 'mulberry', match: /mulberry/i, name: 'Mulberry Extract', benefit: 'Brightens', why: 'A botanical that supports an even, bright look.' },
  { key: 'copper', match: /copper tripeptide/i, name: 'Copper Peptide', benefit: 'Supports firmness', why: 'Helps skin look firmer and more resilient.' },
  { key: 'peptides', match: /palmitoyl (tri|tetra)peptide/i, name: 'Peptides', benefit: 'Smooths fine lines', why: 'Help soften the look of fine lines.' },
  { key: 'collagen', match: /hydrolyzed collagen/i, name: 'Hydrolyzed Collagen', benefit: 'Plumps & hydrates', why: 'Adds moisture for a plumper, bouncier look.' },
  { key: 'ceramides', match: /ceramide/i, name: 'Ceramides', benefit: 'Strengthens barrier', why: 'Rebuild the skin barrier so moisture stays in.' },
  { key: 'hyaluronic', match: /(multi-molecular )?hyaluronic acid|sodium hyaluronate/i, name: 'Hyaluronic Acid', benefit: 'Deep hydration', why: 'Draws in water for soft, hydrated skin.' },
  { key: 'squalane', match: /squalane/i, name: 'Squalane', benefit: 'Non-greasy softness', why: 'Softens skin without a heavy or greasy feel.' },
  { key: 'shea', match: /shea butter/i, name: 'Shea Butter', benefit: 'Rich nourishment', why: 'Cushions and nourishes very dry skin.' },
  { key: 'vitamine', match: /vitamin e/i, name: 'Vitamin E', benefit: 'Nourishes', why: 'Nourishes and helps protect skin.' },
  { key: 'aloe', match: /aloe vera/i, name: 'Aloe Vera', benefit: 'Calms & cools', why: 'Cooling and soothing for everyday comfort.' },
  { key: 'panthenol', match: /panthenol/i, name: 'Panthenol (Vitamin B5)', benefit: 'Soothes & repairs', why: 'Soothes and supports skin repair.' },
  { key: 'glycerin', match: /glycerin/i, name: 'Glycerin', benefit: 'Locks in moisture', why: 'Holds moisture in the skin through the day.' },
  { key: 'allantoin', match: /allantoin/i, name: 'Allantoin', benefit: 'Comforts skin', why: 'Keeps skin calm and comfortable.' },
  { key: 'spf', match: /spf\s*50/i, name: 'SPF 50+ PA++++', benefit: 'High sun protection', why: 'High protection from both UVA and UVB rays.' },
  { key: 'uvfilters', match: /uv filters/i, name: 'UV Filters', benefit: 'UVA + UVB shield', why: 'A mix of filters that protects from sun damage.' },
  { key: 'ironoxides', match: /iron oxides/i, name: 'Iron Oxides', benefit: 'Natural-looking tint', why: 'Give a light tint that blends with your skin.' },
  { key: 'chemicalfilters', match: /avobenzone|octinoxate|oxybenzone/i, name: 'Avobenzone, Octinoxate & Oxybenzone', benefit: 'Broad UV protection', why: 'Light, invisible filters that absorb UVA and UVB rays.' },
  { key: 'minerals', match: /zinc oxide|titanium dioxide/i, name: 'Zinc Oxide & Titanium Dioxide', benefit: 'Mineral UV shield', why: 'Mineral filters that reflect UV rays.' },
  { key: 'ciclopirox', match: /ciclopirox/i, name: 'Ciclopirox Olamine', benefit: 'Fights dandruff', why: 'Targets the flakes and itch of dandruff.' },
  { key: 'willowherb', match: /willow herb/i, name: 'Canadian Willow Herb', benefit: 'Soothes itchy scalp', why: 'Calms an irritated, itchy scalp.' },
  { key: 'rosemary', match: /rosemary/i, name: 'Rosemary', benefit: 'Refreshes scalp', why: 'Leaves the scalp feeling fresh and clean.' },
  { key: 'argan', match: /argan oil/i, name: 'Argan Oil', benefit: 'Shine & softness', why: 'Adds shine and smooths frizz.' },
  { key: 'keratin', match: /keratin|wheat protein/i, name: 'Keratin & Wheat Protein', benefit: 'Strengthens hair', why: 'Help strengthen hair and reduce breakage.' },
];

/** Ingredients mentioned in `text`, in the order they appear, each once. */
export function findIngredients(text: string): (IngredientInfo & { strength?: string })[] {
  if (!text) return [];
  const hits: { at: number; info: IngredientInfo; strength?: string }[] = [];
  const seen = new Set<string>();
  for (const e of ENTRIES) {
    const m = e.match.exec(text);
    if (!m || seen.has(e.key)) continue;
    seen.add(e.key);
    // Strength written right after ("Kojic Acid 2%") or right before ("2% Kojic Acid") this name only.
    const end = m.index + m[0].length;
    const strength =
      /^\s*(\d+(?:\.\d+)?%)/.exec(text.slice(end, end + 8))?.[1] ??
      /(\d+(?:\.\d+)?%)\s*$/.exec(text.slice(Math.max(0, m.index - 8), m.index))?.[1];
    hits.push({ at: m.index, info: e, strength });
  }
  return hits
    .sort((a, b) => a.at - b.at)
    .map(({ info, strength }) => ({ key: info.key, name: info.name, benefit: info.benefit, why: info.why, strength }));
}

/**
 * Product highlights such as "✓ 2% Kojic Acid" as benefit-first pills:
 * { benefit: "Fades dark spots", detail: "2% Kojic Acid" }. Only highlights that start
 * with an ingredient are converted; plain ones ("Lightweight Gel Texture",
 * "Pairs with …") come back unchanged. A benefit already used falls to the
 * highlight's next ingredient, so pills don't repeat.
 */
export function friendlyHighlights(highlights: string[]): { benefit: string; detail?: string }[] {
  const used = new Set<string>();
  return highlights.map((h) => {
    const clean = h.replace(/^\s*✓\s*/, '').trim();
    const found = findIngredients(clean);
    const startsWithIngredient = found.length > 0 && /^\s*(\d+(\.\d+)?%\s*)?$/.test(clean.slice(0, indexOfName(clean, found[0]!.key)));
    if (!startsWithIngredient) return { benefit: clean };
    const pick = found.find((f) => !used.has(f.benefit)) ?? found[0]!;
    used.add(pick.benefit);
    return { benefit: pick.benefit, detail: clean };
  });
}

function indexOfName(text: string, key: string): number {
  const e = ENTRIES.find((x) => x.key === key);
  return e ? Math.max(0, text.search(e.match)) : 0;
}

/** Splits our ingredient text ("Key ingredients: … Supporting ingredients: … See the pack …"). */
export function splitIngredientText(inci: string): { key: string; supporting: string } {
  const text = (inci || '').replace(/see the pack[^.]*\.?/i, '').trim();
  const sup = /supporting ingredients:\s*/i.exec(text);
  const keyPart = sup ? text.slice(0, sup.index) : text;
  const supPart = sup ? text.slice(sup.index + sup[0].length) : '';
  return {
    key: keyPart.replace(/^(key ingredients|uv filters):\s*/i, '').replace(/\.\s*$/, '').trim(),
    supporting: supPart.replace(/\.\s*$/, '').trim(),
  };
}
