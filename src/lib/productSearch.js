import { enrichFoodItem, searchFoods } from '@/lib/foodCatalog';
import { searchRetailerCatalog } from '@/lib/retailerCatalog';

const USDA_API_KEY = import.meta.env.VITE_USDA_API_KEY || 'DEMO_KEY';
const KNOWN_RETAILERS = ['all', 'costco', 'walmart', 'harris teeter', 'target', 'whole foods'];
const TRUSTED_SOURCE_LABELS = ['USDA FoodData Central', 'Open Food Facts', 'Built-in catalog', 'Costco catalog'];

function sanitize(value) {
  return String(value || '').trim();
}

function normalizeText(value) {
  return sanitize(value).toLowerCase();
}

function toTitleCase(value) {
  return sanitize(value)
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function asFiniteNumber(value) {
  const nextValue = Number(value);
  return Number.isFinite(nextValue) ? nextValue : null;
}

function formatNutrientValue(value) {
  const nextValue = asFiniteNumber(value);
  if (nextValue === null) return '';
  return Number.isInteger(nextValue) ? String(nextValue) : nextValue.toFixed(1).replace(/\.0$/, '');
}

export function getProductLabel(product) {
  const label = sanitize(product?.display_name || product?.canonical_name || product?.name);
  const brand = sanitize(product?.brand);

  if (!label) return brand || 'Unknown item';
  if (!brand) return label;
  if (label.toLowerCase().startsWith(brand.toLowerCase())) return label;
  return `${brand} ${label}`;
}

function isFilled(value) {
  if (value === 0) return true;
  if (Array.isArray(value)) return value.length > 0;
  return sanitize(value).length > 0;
}

function pickValue(primary, secondary) {
  return isFilled(primary) ? primary : secondary;
}

function uniqueStrings(values) {
  return Array.from(new Set((values || []).map((value) => sanitize(value)).filter(Boolean)));
}

function buildServingSizeText(size, unit) {
  const nextSize = asFiniteNumber(size);
  const nextUnit = sanitize(unit);
  if (nextSize === null) return '';
  return `${formatNutrientValue(nextSize)}${nextUnit ? ` ${nextUnit}` : ''}`;
}

function sourceIncludes(itemOrSource, sourceLabel) {
  const sourceText = typeof itemOrSource === 'string' ? itemOrSource : itemOrSource?.source;
  return normalizeText(sourceText).includes(normalizeText(sourceLabel));
}

function getSourceLabels(item) {
  const source = sanitize(item?.source);
  const labels = TRUSTED_SOURCE_LABELS.filter((label) => sourceIncludes(source, label));
  if (labels.length > 0) return labels;
  return source ? [source] : [];
}

function combineSources(...items) {
  return uniqueStrings(items.flatMap(getSourceLabels)).join(' + ') || null;
}

function getSourcePriority(item) {
  if (sourceIncludes(item, 'catalog') && !sourceIncludes(item, 'Built-in catalog')) return 7;
  if (sourceIncludes(item, 'USDA FoodData Central')) return 5;
  if (sourceIncludes(item, 'Open Food Facts')) return 4;
  if (sourceIncludes(item, 'Built-in catalog')) return 1;
  return 2;
}

function getMergePriority(item) {
  let score = getSourcePriority(item) * 10;
  if (item.image_url) score += 2;
  if (item.nutrition_facts || item.nutrition_hint?.primary) score += 2;
  if (item.barcode) score += 1;
  return score;
}

function buildNutritionFacts(values) {
  const nutritionFacts = {
    serving_size: sanitize(values.serving_size),
    calories: asFiniteNumber(values.calories),
    protein_g: asFiniteNumber(values.protein_g),
    carbs_g: asFiniteNumber(values.carbs_g),
    fat_g: asFiniteNumber(values.fat_g),
    fiber_g: asFiniteNumber(values.fiber_g),
    sugar_g: asFiniteNumber(values.sugar_g),
    sodium_mg: asFiniteNumber(values.sodium_mg),
    source: sanitize(values.source),
  };

  const hasData = [
    nutritionFacts.serving_size,
    nutritionFacts.calories,
    nutritionFacts.protein_g,
    nutritionFacts.carbs_g,
    nutritionFacts.fat_g,
    nutritionFacts.fiber_g,
    nutritionFacts.sugar_g,
    nutritionFacts.sodium_mg,
  ].some(isFilled);

  return hasData ? nutritionFacts : null;
}

function mergeNutritionFacts(primary, secondary) {
  if (!primary && !secondary) return null;
  if (!primary) return secondary;
  if (!secondary) return primary;

  return buildNutritionFacts({
    serving_size: pickValue(primary.serving_size, secondary.serving_size),
    calories: pickValue(primary.calories, secondary.calories),
    protein_g: pickValue(primary.protein_g, secondary.protein_g),
    carbs_g: pickValue(primary.carbs_g, secondary.carbs_g),
    fat_g: pickValue(primary.fat_g, secondary.fat_g),
    fiber_g: pickValue(primary.fiber_g, secondary.fiber_g),
    sugar_g: pickValue(primary.sugar_g, secondary.sugar_g),
    sodium_mg: pickValue(primary.sodium_mg, secondary.sodium_mg),
    source: combineSources({ source: primary.source }, { source: secondary.source }) || primary.source || secondary.source,
  });
}

function buildNutritionHintFromFacts(nutritionFacts, fallbackHint = null) {
  if (!nutritionFacts) return fallbackHint;

  const servingSize = sanitize(nutritionFacts.serving_size);
  const caloriesLine = nutritionFacts.calories !== null
    ? `${Math.round(nutritionFacts.calories)} kcal${servingSize ? ` / ${servingSize}` : ''}`
    : '';

  const macroSummary = [
    nutritionFacts.protein_g !== null ? `${formatNutrientValue(nutritionFacts.protein_g)}g protein` : '',
    nutritionFacts.carbs_g !== null ? `${formatNutrientValue(nutritionFacts.carbs_g)}g carbs` : '',
    nutritionFacts.fat_g !== null ? `${formatNutrientValue(nutritionFacts.fat_g)}g fat` : '',
  ].filter(Boolean);

  return {
    primary: caloriesLine || fallbackHint?.primary || (servingSize ? `Serving ${servingSize}` : 'Nutrition available'),
    secondary: macroSummary[0] || fallbackHint?.secondary || (servingSize ? `Serving ${servingSize}` : 'Branded food match'),
    source: nutritionFacts.source || fallbackHint?.source || null,
  };
}

function buildOpenFoodFactsNutritionFacts(product) {
  const nutrients = product.nutriments || {};

  return buildNutritionFacts({
    serving_size: sanitize(product.serving_size),
    calories: asFiniteNumber(nutrients['energy-kcal_serving']) ?? asFiniteNumber(nutrients['energy-kcal_100g']),
    protein_g: asFiniteNumber(nutrients.proteins_serving) ?? asFiniteNumber(nutrients.proteins_100g),
    carbs_g: asFiniteNumber(nutrients.carbohydrates_serving) ?? asFiniteNumber(nutrients.carbohydrates_100g),
    fat_g: asFiniteNumber(nutrients.fat_serving) ?? asFiniteNumber(nutrients.fat_100g),
    fiber_g: asFiniteNumber(nutrients.fiber_serving) ?? asFiniteNumber(nutrients.fiber_100g),
    sugar_g: asFiniteNumber(nutrients.sugars_serving) ?? asFiniteNumber(nutrients.sugars_100g),
    source: 'Open Food Facts',
  });
}

function normalizeOpenFoodFactsProduct(product) {
  const name = sanitize(product.product_name || product.product_name_en || product.generic_name);
  const genericName = sanitize(product.generic_name);
  const brand = sanitize(product.brands);
  const serving = sanitize(product.serving_size);
  const quantity = sanitize(product.quantity);
  const stores = sanitize(product.stores)
    .split(',')
    .map((store) => store.trim())
    .filter(Boolean);
  const nutritionFacts = buildOpenFoodFactsNutritionFacts(product);

  return enrichFoodItem({
    id: `off-${product.code || name}`,
    name,
    display_name: name,
    canonical_name: name,
    generic_name: genericName,
    brand,
    barcode: sanitize(product.code),
    source: 'Open Food Facts',
    stores,
    image_url: sanitize(product.image_front_thumb_url || product.image_url),
    quantity: 1,
    unit: quantity || serving || 'pieces',
    nutrition_facts: nutritionFacts,
    nutrition_hint: buildNutritionHintFromFacts(nutritionFacts),
  });
}

function findUsdaNutrientValue(food, nutrientNames) {
  const nutrients = food.foodNutrients || [];
  for (const nutrientName of nutrientNames) {
    const nutrient = nutrients.find((entry) => entry.nutrientName === nutrientName);
    if (nutrient?.value !== undefined && nutrient?.value !== null) {
      return asFiniteNumber(nutrient.value);
    }
  }
  return null;
}

function buildUsdaNutritionFacts(food) {
  return buildNutritionFacts({
    serving_size: sanitize(food.householdServingFullText || buildServingSizeText(food.servingSize, food.servingSizeUnit)),
    calories: findUsdaNutrientValue(food, ['Energy']),
    protein_g: findUsdaNutrientValue(food, ['Protein']),
    carbs_g: findUsdaNutrientValue(food, ['Carbohydrate, by difference']),
    fat_g: findUsdaNutrientValue(food, ['Total lipid (fat)']),
    fiber_g: findUsdaNutrientValue(food, ['Fiber, total dietary']),
    sugar_g: findUsdaNutrientValue(food, ['Sugars, total including NLEA', 'Total Sugars']),
    sodium_mg: findUsdaNutrientValue(food, ['Sodium, Na']),
    source: 'USDA FoodData Central',
  });
}

function normalizeUsdaFood(food) {
  const displayName = toTitleCase(food.description);
  const nutritionFacts = buildUsdaNutritionFacts(food);

  return enrichFoodItem({
    id: `usda-${food.fdcId}`,
    name: displayName,
    display_name: displayName,
    canonical_name: displayName,
    brand: sanitize(food.brandOwner || food.brandName),
    barcode: sanitize(food.gtinUpc),
    source: 'USDA FoodData Central',
    quantity: 1,
    unit: 'pieces',
    nutrition_facts: nutritionFacts,
    nutrition_hint: buildNutritionHintFromFacts(nutritionFacts, {
      secondary: food.foodCategory || 'Branded food match',
      source: 'USDA FoodData Central',
    }),
  });
}

function normalizeSearchOptions(retailerOrOptions) {
  if (typeof retailerOrOptions === 'string') {
    return { retailer: retailerOrOptions || 'all' };
  }

  return {
    retailer: retailerOrOptions?.retailer || 'all',
  };
}

function getSearchResultText(item) {
  return normalizeText([
    item.display_name,
    item.canonical_name,
    item.name,
    item.brand,
    item.generic_name,
    ...(item.stores || []),
  ].filter(Boolean).join(' '));
}

function getRetailerAffinityScore(item, retailer) {
  if (retailer === 'all') return 0;

  const normalizedRetailer = normalizeText(retailer);
  const stores = (item.stores || []).map((store) => normalizeText(store));
  const searchText = getSearchResultText(item);
  let score = 0;

  if (stores.some((store) => store.includes(normalizedRetailer))) score += 6;
  if (normalizedRetailer === 'costco' && (searchText.includes('kirkland') || searchText.includes('costco'))) score += 4;

  return score;
}

function getSearchResultScore(item, retailer) {
  let score = getRetailerAffinityScore(item, retailer);

  // Retailer catalog items rank highest
  if (sourceIncludes(item, 'catalog') && !sourceIncludes(item, 'Built-in catalog')) score += 8;

  if (item.image_url) score += 2;
  if (item.nutrition_facts?.calories !== null || item.nutrition_hint?.primary) score += 2;
  if (item.barcode) score += 0.75;
  if (sourceIncludes(item, 'USDA FoodData Central')) score += 3;
  if (sourceIncludes(item, 'Open Food Facts')) score += 1;
  if (sourceIncludes(item, 'Built-in catalog') && !sourceIncludes(item, 'USDA FoodData Central') && !sourceIncludes(item, 'Open Food Facts')) score -= 2;

  return score;
}

function getProductMergeKey(item) {
  const barcode = sanitize(item.barcode);
  if (barcode) return `barcode:${barcode}`;

  const retailerItemId = sanitize(item.retailer_item_id);
  if (retailerItemId) return `item:${retailerItemId}:${normalizeText(item.brand)}`;

  return `name:${normalizeText(item.brand)}:${normalizeText(item.display_name || item.canonical_name || item.name)}`;
}

function mergeProductCandidates(existing, incoming) {
  const preferred = getMergePriority(existing) >= getMergePriority(incoming) ? existing : incoming;
  const secondary = preferred === existing ? incoming : existing;
  const nutritionFacts = mergeNutritionFacts(preferred.nutrition_facts, secondary.nutrition_facts);
  const nutritionHint = buildNutritionHintFromFacts(
    nutritionFacts,
    preferred.nutrition_hint || secondary.nutrition_hint || null
  );

  return enrichFoodItem({
    ...secondary,
    ...preferred,
    id: preferred.id,
    name: pickValue(preferred.name, secondary.name),
    display_name: pickValue(preferred.display_name, secondary.display_name),
    canonical_name: pickValue(preferred.canonical_name, secondary.canonical_name),
    generic_name: pickValue(preferred.generic_name, secondary.generic_name),
    matched_food_name: pickValue(preferred.matched_food_name, secondary.matched_food_name),
    brand: pickValue(preferred.brand, secondary.brand),
    barcode: pickValue(preferred.barcode, secondary.barcode),
    retailer_item_id: pickValue(preferred.retailer_item_id, secondary.retailer_item_id),
    image_url: pickValue(preferred.image_url, secondary.image_url),
    quantity: pickValue(preferred.quantity, secondary.quantity),
    unit: pickValue(preferred.unit, secondary.unit),
    category: pickValue(preferred.category, secondary.category),
    expiry_date: pickValue(preferred.expiry_date, secondary.expiry_date),
    stores: uniqueStrings([...(preferred.stores || []), ...(secondary.stores || [])]),
    source: combineSources(preferred, secondary) || preferred.source || secondary.source,
    nutrition_facts: nutritionFacts,
    nutrition_hint: nutritionHint,
  });
}

async function searchOpenFoodFactsByBarcode(barcode) {
  const normalizedBarcode = sanitize(barcode);
  if (!normalizedBarcode || normalizedBarcode.length < 8) return null;

  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v0/product/${encodeURIComponent(normalizedBarcode)}.json`
    );
    const data = await response.json();
    if (data.status === 1 && data.product) {
      return normalizeOpenFoodFactsProduct(data.product);
    }
  } catch {
    // Barcode lookup failed; fall through to text search.
  }
  return null;
}

export async function searchProductDatabase(query, retailerOrOptions = 'all') {
  const trimmedQuery = sanitize(query);
  const { retailer } = normalizeSearchOptions(retailerOrOptions);
  if (trimmedQuery.length < 2) return [];

  // ── Retailer catalog results (highest priority) ───────────────────
  const catalogMatches = retailer !== 'all'
    ? searchRetailerCatalog(retailer, trimmedQuery, 5)
    : [];

  // Look up barcodes for catalog matches to pull in images and richer nutrition
  const barcodeResults = (
    await Promise.all(
      catalogMatches
        .filter((match) => match.barcode)
        .map((match) => searchOpenFoodFactsByBarcode(match.barcode))
    )
  ).filter(Boolean);

  // ── Built-in catalog (generic food types) ─────────────────────────
  const localMatches = searchFoods(trimmedQuery).map((food) =>
    enrichFoodItem({
      id: `local-${food.id}`,
      name: food.name,
      display_name: food.name,
      canonical_name: food.name,
      matched_food_name: food.name,
      search_aliases: food.aliases || [],
      source: 'Built-in catalog',
      quantity: food.defaultQuantity,
      unit: food.defaultUnit,
      category: food.category,
    })
  );

  // ── Remote API results ────────────────────────────────────────────
  const remoteResults = [];

  try {
    const offResponse = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(trimmedQuery)}&search_simple=1&action=process&json=1&page_size=12&fields=code,product_name,product_name_en,generic_name,brands,quantity,serving_size,stores,stores_tags,image_front_thumb_url,image_url,nutriments`
    );
    const offData = await offResponse.json();
    remoteResults.push(
      ...(offData.products || [])
        .filter((product) => product.product_name || product.product_name_en)
        .map(normalizeOpenFoodFactsProduct)
    );
  } catch {
    // Ignore remote errors and keep fallback suggestions usable.
  }

  try {
    const usdaResponse = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(USDA_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmedQuery,
          dataType: ['Branded', 'Foundation', 'SR Legacy'],
          pageSize: 8,
        }),
      }
    );
    const usdaData = await usdaResponse.json();
    // Prefer Branded results by sorting them first
    const foods = (usdaData.foods || []).sort((a, b) => {
      const aIsBranded = a.dataType === 'Branded' ? 1 : 0;
      const bIsBranded = b.dataType === 'Branded' ? 1 : 0;
      return bIsBranded - aIsBranded;
    });
    remoteResults.push(...foods.map(normalizeUsdaFood));
  } catch {
    // Ignore USDA errors and keep other sources usable.
  }

  // ── Merge all sources ─────────────────────────────────────────────
  const deduped = new Map();
  // Catalog matches first (highest priority), then barcode hit, then remote, then local
  const allItems = [
    ...catalogMatches,
    ...barcodeResults,
    ...remoteResults,
    ...localMatches,
  ];

  allItems.forEach((item) => {
    const key = getProductMergeKey(item);
    const existing = deduped.get(key);
    deduped.set(key, existing ? mergeProductCandidates(existing, item) : item);
  });

  return Array.from(deduped.values())
    .sort((a, b) => {
      const scoreDelta = getSearchResultScore(b, retailer) - getSearchResultScore(a, retailer);
      if (scoreDelta !== 0) return scoreDelta;

      const aHasImage = a.image_url ? 1 : 0;
      const bHasImage = b.image_url ? 1 : 0;
      return bHasImage - aHasImage;
    })
    .slice(0, 10);
}

// ── Product image fallback ────────────────────────────────────────
// Fetches a product image from the server-side image search proxy
// when no image was found from primary sources (catalog, Open Food Facts).
const _imageUrlCache = new Map();

export async function fetchProductImageUrl(query, retailer = 'all') {
  const trimmed = sanitize(query);
  if (trimmed.length < 2) return null;

  const cacheKey = `${retailer}:${trimmed}`.toLowerCase();
  if (_imageUrlCache.has(cacheKey)) return _imageUrlCache.get(cacheKey);

  try {
    const response = await fetch(
      `/api/kernel/product-image?q=${encodeURIComponent(trimmed)}&retailer=${encodeURIComponent(retailer)}`
    );
    if (!response.ok) return null;

    const data = await response.json();
    const imageUrl = data.image_url || null;
    _imageUrlCache.set(cacheKey, imageUrl);
    return imageUrl;
  } catch {
    return null;
  }
}

export { KNOWN_RETAILERS };
