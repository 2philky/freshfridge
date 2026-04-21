import costcoCatalog from '@/data/catalogs/costco.json';
import { enrichFoodItem } from '@/lib/foodCatalog';

// ── Catalog registry ────────────────────────────────────────────────
// Each retailer maps to its raw JSON array. Add new retailers here.
const CATALOGS = {
  costco: costcoCatalog,
};

// ── Indexes (built once at module load) ─────────────────────────────
// itemNumberIndex:  Map<retailer, Map<itemNumber, product>>
// aliasIndex:       Map<retailer, Array<{ tokens: string[], product }>>
const itemNumberIndex = new Map();
const aliasIndex = new Map();

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function buildIndexes() {
  for (const [retailer, products] of Object.entries(CATALOGS)) {
    const byItemNumber = new Map();
    const aliases = [];

    for (const product of products) {
      // Item number index
      if (product.item_number) {
        byItemNumber.set(String(product.item_number), product);
      }

      // Build searchable token sets from name + aliases + brand
      const searchableTexts = [
        product.name,
        product.brand,
        ...(product.receipt_aliases || []),
      ];
      const allTokens = new Set(searchableTexts.flatMap(tokenize));
      aliases.push({ tokens: Array.from(allTokens), product });
    }

    itemNumberIndex.set(retailer, byItemNumber);
    aliasIndex.set(retailer, aliases);
  }
}

buildIndexes();

// ── Public API ──────────────────────────────────────────────────────

/**
 * O(1) lookup by Costco/retailer item number.
 * Returns a normalized FridgeItem-shaped object or null.
 */
export function lookupByItemNumber(retailer, itemNumber) {
  const normalizedRetailer = String(retailer || '').toLowerCase();
  const normalizedId = String(itemNumber || '').trim();
  if (!normalizedId) return null;

  const index = itemNumberIndex.get(normalizedRetailer);
  if (!index) return null;

  const product = index.get(normalizedId);
  if (!product) return null;

  return catalogProductToFridgeItem(product, normalizedRetailer);
}

/**
 * Search ALL catalogs for an item number (used when retailer is unknown).
 * Returns { retailer, item } or null.
 */
export function lookupByItemNumberAllCatalogs(itemNumber) {
  const normalizedId = String(itemNumber || '').trim();
  if (!normalizedId) return null;

  for (const [retailer, index] of itemNumberIndex.entries()) {
    const product = index.get(normalizedId);
    if (product) {
      return { retailer, item: catalogProductToFridgeItem(product, retailer) };
    }
  }
  return null;
}

/**
 * Search ALL catalogs by text query (used when retailer is unknown).
 * Returns results from the best-matching catalog.
 */
export function searchAllCatalogs(query, maxResults = 10) {
  const allResults = [];
  for (const retailer of Object.keys(CATALOGS)) {
    const results = searchRetailerCatalog(retailer, query, maxResults);
    allResults.push(...results);
  }
  return allResults.sort((a, b) => b.catalog_match_score - a.catalog_match_score).slice(0, maxResults);
}

/**
 * Fuzzy text search against retailer catalog.
 * Returns scored results sorted by relevance (best first).
 */
export function searchRetailerCatalog(retailer, query, maxResults = 10) {
  const normalizedRetailer = String(retailer || '').toLowerCase();
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const entries = aliasIndex.get(normalizedRetailer);
  if (!entries) return [];

  const queryLower = String(query || '').toLowerCase().trim();

  const scored = entries
    .map(({ tokens, product }) => {
      // Token overlap scoring
      const matchCount = queryTokens.filter((qt) =>
        tokens.some((ct) => ct === qt || ct.includes(qt) || qt.includes(ct))
      ).length;
      const overlap = matchCount / queryTokens.length;
      const coverage = matchCount / Math.max(tokens.length, 1);

      // Exact alias match bonus
      const aliasTexts = (product.receipt_aliases || []).map((a) => a.toLowerCase().trim());
      const exactAliasMatch = aliasTexts.some((a) => a === queryLower);
      const partialAliasMatch = !exactAliasMatch && aliasTexts.some(
        (a) => a.includes(queryLower) || queryLower.includes(a)
      );

      let score = (overlap * 0.55) + (coverage * 0.20);
      if (exactAliasMatch) score += 0.25;
      else if (partialAliasMatch) score += 0.12;

      // Brand match bonus
      if (product.brand && queryLower.includes(product.brand.toLowerCase())) score += 0.08;

      return { product, score };
    })
    .filter(({ score }) => score >= 0.25)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);

  return scored.map(({ product, score }) => ({
    ...catalogProductToFridgeItem(product, normalizedRetailer),
    catalog_match_score: score,
  }));
}

/**
 * Returns list of retailers that have catalogs loaded.
 */
export function getAvailableRetailers() {
  return Object.keys(CATALOGS);
}

/**
 * Returns the number of products in a retailer's catalog.
 */
export function getRetailerCatalogSize(retailer) {
  const normalizedRetailer = String(retailer || '').toLowerCase();
  return CATALOGS[normalizedRetailer]?.length || 0;
}

// ── Internal helpers ────────────────────────────────────────────────

function catalogProductToFridgeItem(product, retailer) {
  const retailerTitle = retailer.charAt(0).toUpperCase() + retailer.slice(1);

  return enrichFoodItem({
    id: `catalog-${retailer}-${product.item_number || product.name}`,
    name: product.name,
    display_name: product.name,
    canonical_name: product.name,
    brand: product.brand || null,
    barcode: product.upc || null,
    retailer_item_id: product.item_number || null,
    source: `${retailerTitle} catalog`,
    stores: [retailerTitle],
    image_url: product.image_url || null,
    quantity: 1,
    unit: 'pieces',
    category: product.category || 'other',
    search_aliases: product.receipt_aliases || [],
    nutrition_facts: product.nutrition ? {
      serving_size: product.nutrition.serving_size || '',
      calories: product.nutrition.calories ?? null,
      protein_g: product.nutrition.protein_g ?? null,
      carbs_g: product.nutrition.carbs_g ?? null,
      fat_g: product.nutrition.fat_g ?? null,
      fiber_g: product.nutrition.fiber_g ?? null,
      sugar_g: product.nutrition.sugar_g ?? null,
      sodium_mg: product.nutrition.sodium_mg ?? null,
      source: `${retailerTitle} catalog`,
    } : null,
    nutrition_hint: product.nutrition ? {
      primary: `${product.nutrition.calories} kcal${product.nutrition.serving_size ? ` / ${product.nutrition.serving_size}` : ''}`,
      secondary: `${product.nutrition.protein_g}g protein`,
      source: `${retailerTitle} catalog`,
    } : null,
    shelf_life_days: product.shelf_life_days || null,
    size: product.size || null,
    storage: product.storage || null,
  });
}
