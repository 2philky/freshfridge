import { enrichFoodItem, searchFoods } from '@/lib/foodCatalog';
import { KNOWN_RETAILERS, searchProductDatabase, fetchProductImageUrl } from '@/lib/productSearch';
import { lookupByItemNumber, searchRetailerCatalog, lookupByItemNumberAllCatalogs, searchAllCatalogs } from '@/lib/retailerCatalog';
import { callOpenAI } from '@/lib/receiptOcr';

// ── Retailer detection ───────────────────────────────────────────────

const RETAILER_DETECTION_RULES = {
  costco: [
    { pattern: /\bcostco wholesale\b/i, score: 8, headerScore: 6 },
    { pattern: /\bcostco\b/i, score: 5, headerScore: 4 },
    { pattern: /\bkirkland signature\b/i, score: 6, headerScore: 3 },
    { pattern: /\bkirkland\b/i, score: 3, headerScore: 2 },
    { pattern: /\bKS\b/, score: 2, headerScore: 1, countable: true },
  ],
  walmart: [
    { pattern: /\bwalmart\b/i, score: 7, headerScore: 5 },
    { pattern: /\bwal[-\s]?mart\b/i, score: 7, headerScore: 5 },
    { pattern: /\bwm supercenter\b/i, score: 5, headerScore: 4 },
  ],
  'harris teeter': [
    { pattern: /\bharris teeter\b/i, score: 8, headerScore: 6 },
    { pattern: /\bteeter\b/i, score: 3, headerScore: 2 },
  ],
  target: [
    { pattern: /\btarget\b/i, score: 7, headerScore: 5 },
    { pattern: /\btarget store\b/i, score: 5, headerScore: 4 },
  ],
  'whole foods': [
    { pattern: /\bwhole foods market\b/i, score: 8, headerScore: 6 },
    { pattern: /\bwhole foods\b/i, score: 7, headerScore: 5 },
  ],
};

export function detectReceiptRetailer(receiptText) {
  const normalizedText = String(receiptText || '').trim();
  if (!normalizedText) return null;

  const lowerText = normalizedText.toLowerCase();
  const headerRaw = normalizedText.split('\n').slice(0, 6).join('\n');
  const headerText = headerRaw.toLowerCase();

  const scoredRetailers = KNOWN_RETAILERS
    .filter((retailer) => retailer !== 'all')
    .map((retailer) => {
      const rules = RETAILER_DETECTION_RULES[retailer] || [];
      const score = rules.reduce((sum, rule) => {
        let nextScore = sum;
        if (rule.countable) {
          const flags = rule.pattern.flags.includes('g') ? rule.pattern.flags : rule.pattern.flags + 'g';
          const matches = normalizedText.match(new RegExp(rule.pattern.source, flags));
          if (matches) nextScore += Math.min(matches.length, 4) * rule.score;
          const headerMatches = headerRaw.match(new RegExp(rule.pattern.source, flags));
          if (headerMatches) nextScore += Math.min(headerMatches.length, 4) * (rule.headerScore || 0);
        } else {
          if (rule.pattern.test(lowerText)) nextScore += rule.score;
          if (rule.pattern.test(headerText)) nextScore += rule.headerScore || 0;
        }
        return nextScore;
      }, 0);
      return { retailer, score };
    })
    .sort((a, b) => b.score - a.score);

  const bestMatch = scoredRetailers[0];
  const runnerUpScore = scoredRetailers[1]?.score || 0;

  if (!bestMatch || bestMatch.score < 4) return null;

  const confidence = bestMatch.score >= 10 || bestMatch.score - runnerUpScore >= 5
    ? 'high'
    : bestMatch.score >= 6
      ? 'medium'
      : 'low';

  if (confidence === 'low') return null;

  return {
    retailer: bestMatch.retailer,
    confidence,
    score: bestMatch.score,
  };
}

// ── AI receipt decode ────────────────────────────────────────────────

const DECODE_PROMPT = `Parse this grocery store receipt into a JSON array of FOOD AND DRINK items only.
For each food/drink product line, return an object with:
- "raw_line": the original receipt line exactly as shown
- "item_number": the store item/SKU number if present (string), or null
- "product_name": the full product name with ALL abbreviations expanded into normal readable English (e.g. "KS WHEAT BRD" → "Kirkland Signature Wheat Bread", "ORG CHKN BRST" → "Organic Chicken Breast", "VAR. MUFFIN" → "Variety Muffins", "SKINNYPOP 14" → "SkinnyPop Popcorn")
- "search_name": a simpler generic name for searching product databases (e.g. "wheat bread", "chicken breast", "variety muffins", "popcorn", "pork egg rolls", "trail mix", "yakisoba noodles")
- "brand": the brand name if identifiable (e.g. "Kirkland Signature", "SkinnyPop"), or null
- "price": the price as a number, or null
- "quantity": number purchased (default 1)

Rules:
- ONLY include food, drinks, and edible items. EXCLUDE all non-food products: paper towels, toilet paper, trash bags, detergent, soap, shampoo, cleaning supplies, batteries, clothing, vitamins, medicine, pet supplies, gift cards, etc.
- Skip store name, address, subtotals, tax, totals, payment info, member numbers, dates, and other non-product lines.
- "KS" on Costco receipts means "Kirkland Signature".
- Expand ALL abbreviations into readable product names.
- "search_name" should be a short, generic food term that would work well in a product search engine (no brand, no size, no item number).
- Return ONLY a valid JSON array. No markdown fences, no explanation.`;

async function decodeReceiptItems(receiptText) {
  const trimmed = String(receiptText || '').trim();
  if (!trimmed) return [];

  const raw = await callOpenAI([
    { role: 'user', content: `${DECODE_PROMPT}\n\nReceipt:\n${trimmed}` },
  ]);

  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();

  try {
    const items = JSON.parse(cleaned);
    if (!Array.isArray(items)) return [];
    return items.map((item, index) => ({
      id: `ai-${index + 1}`,
      raw_line: String(item.raw_line || ''),
      item_number: item.item_number ? String(item.item_number) : '',
      product_name: String(item.product_name || item.raw_line || ''),
      search_name: String(item.search_name || item.product_name || ''),
      brand: item.brand || null,
      price: typeof item.price === 'number' ? item.price : null,
      quantity: Math.max(1, Number(item.quantity) || 1),
    }));
  } catch {
    return [];
  }
}

// ── Candidate scoring ────────────────────────────────────────────────

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function scoreCandidate(decodedItem, candidate, retailer) {
  const queryTokens = tokenize(`${decodedItem.product_name} ${decodedItem.search_name || ''}`);
  const uniqueQueryTokens = [...new Set(queryTokens)];
  const candidateText = [
    candidate.display_name,
    candidate.canonical_name,
    candidate.name,
    candidate.brand,
    candidate.matched_food_name,
    candidate.generic_name,
    ...(candidate.search_aliases || []),
  ].filter(Boolean).join(' ');
  const candidateTokens = new Set(tokenize(candidateText));

  const matching = uniqueQueryTokens.filter((t) => candidateTokens.has(t));
  const overlap = uniqueQueryTokens.length ? matching.length / uniqueQueryTokens.length : 0;

  let score = overlap * 0.55;

  // Item number match — strongest signal
  if (
    decodedItem.item_number &&
    (candidate.retailer_item_id === decodedItem.item_number || candidate.barcode === decodedItem.item_number)
  ) {
    score += 0.35;
  }

  // Brand match
  if (
    decodedItem.brand &&
    candidate.brand &&
    candidate.brand.toLowerCase().includes(decodedItem.brand.toLowerCase())
  ) {
    score += 0.10;
  }

  // Source quality
  const source = (candidate.source || '').toLowerCase();
  if (source.includes('catalog') && !source.includes('built-in')) score += 0.15;
  if (source.includes('receipt ai')) score -= 0.30;
  if (source === 'built-in catalog') score -= 0.05;

  // Richness signals — prefer candidates with images
  if (candidate.image_url) score += 0.12;
  if (candidate.barcode) score += 0.03;
  if (candidate.nutrition_facts) score += 0.05;

  // Store match
  if (
    retailer !== 'all' &&
    (candidate.stores || []).some((s) => s.toLowerCase().includes(retailer.toLowerCase()))
  ) {
    score += 0.08;
  }

  return Math.max(0.05, Math.min(score, 0.99));
}

function toConfidenceLabel(score) {
  if (score >= 0.78) return 'high';
  if (score >= 0.50) return 'medium';
  return 'low';
}

function toTitleCase(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

// ── Main resolve pipeline ────────────────────────────────────────────

export async function resolveReceiptItems(receiptText, retailer = 'all') {
  const decodedItems = await decodeReceiptItems(receiptText);
  if (decodedItems.length === 0) return [];

  const resolvedLines = [];

  for (const item of decodedItems) {
    const allCandidates = [];
    let fastMatched = false;

    // Step 1: Local catalog lookup by item number
    if (item.item_number) {
      if (retailer !== 'all') {
        const catalogHit = lookupByItemNumber(retailer, item.item_number);
        if (catalogHit) {
          allCandidates.push(catalogHit);
          fastMatched = true;
        }
      } else {
        const globalHit = lookupByItemNumberAllCatalogs(item.item_number);
        if (globalHit) {
          allCandidates.push(globalHit.item);
          fastMatched = true;
        }
      }
    }

    // Step 2: Local catalog search by decoded name
    if (!fastMatched) {
      const aliasResults = retailer !== 'all'
        ? searchRetailerCatalog(retailer, item.product_name, 5)
        : searchAllCatalogs(item.product_name, 5);
      if (aliasResults.length > 0 && aliasResults[0].catalog_match_score >= 0.50) {
        allCandidates.push(...aliasResults);
        if (aliasResults[0].catalog_match_score >= 0.75) {
          fastMatched = true;
        }
      }
    }

    // Step 3: Remote API search (Open Food Facts + USDA)
    // Always search remote APIs — even with catalog matches — to find images
    {
      const queries = new Set();
      queries.add(item.search_name || item.product_name);
      queries.add(item.product_name);
      if (item.brand && item.search_name) {
        queries.add(`${item.brand} ${item.search_name}`);
      }

      for (const query of queries) {
        const results = await searchProductDatabase(query, { retailer });
        allCandidates.push(...results);
        if (allCandidates.length >= 8) break;
      }
    }

    // Step 4: AI fallback candidate (use decoded name directly)
    const retailerLabel = retailer !== 'all' ? toTitleCase(retailer) : '';
    allCandidates.push(
      enrichFoodItem({
        id: `receipt-${item.id}`,
        name: item.product_name,
        display_name: item.product_name,
        canonical_name: item.product_name,
        brand: item.brand,
        stores: retailerLabel ? [retailerLabel] : [],
        source: 'Receipt AI',
        retailer_item_id: item.item_number || null,
        quantity: item.quantity || 1,
        unit: 'pieces',
      })
    );

    // Step 5: Built-in food catalog fallback
    const foodMatches = searchFoods(item.product_name);
    for (const food of foodMatches) {
      allCandidates.push(
        enrichFoodItem({
          id: `food-${item.id}-${food.id}`,
          name: food.name,
          display_name: food.name,
          canonical_name: food.name,
          matched_food_name: food.name,
          brand: item.brand,
          source: 'Built-in catalog',
          category: food.category,
          stores: retailerLabel ? [retailerLabel] : [],
          quantity: food.defaultQuantity,
          unit: food.defaultUnit,
        })
      );
    }

    // Dedup, score, rank
    const dedupedCandidates = new Map();
    allCandidates.forEach((candidate) => {
      const key = `${candidate.retailer_item_id || ''}-${candidate.barcode || ''}-${candidate.brand || ''}-${candidate.display_name || candidate.canonical_name || candidate.name}`.toLowerCase();
      if (!dedupedCandidates.has(key)) {
        dedupedCandidates.set(key, candidate);
      }
    });

    const scoredCandidates = Array.from(dedupedCandidates.values())
      .map((candidate) => {
        const matchConfidence = scoreCandidate(item, candidate, retailer);
        return {
          ...candidate,
          match_confidence: matchConfidence,
          match_confidence_label: toConfidenceLabel(matchConfidence),
        };
      })
      .sort((a, b) => b.match_confidence - a.match_confidence)
      .slice(0, 5);

    const topCandidate = scoredCandidates[0] || null;
    const isFallbackOnly = topCandidate
      ? (topCandidate.source || '').toLowerCase().includes('receipt ai')
      : false;

    resolvedLines.push({
      id: item.id,
      raw_line: item.raw_line,
      query: item.product_name,
      expanded_query: item.product_name,
      retailer_item_id: item.item_number,
      quantity: item.quantity,
      amount: item.price,
      candidates: scoredCandidates,
      status: topCandidate
        ? isFallbackOnly
          ? 'unmatched'
          : topCandidate.match_confidence >= 0.78
            ? 'matched'
            : 'needs_review'
        : 'unmatched',
      confidence: isFallbackOnly ? 0 : (topCandidate?.match_confidence || 0),
      confidence_label: isFallbackOnly ? 'low' : (topCandidate?.match_confidence_label || 'low'),
    });
  }

  // ── Enrich items that have no image ──────────────────────────────
  await Promise.all(
    resolvedLines
      .filter((line) => line.candidates[0] && !line.candidates[0].image_url)
      .map(async (line) => {
        const candidate = line.candidates[0];
        const query = candidate.display_name || candidate.canonical_name || candidate.name;
        const imageUrl = await fetchProductImageUrl(query, retailer);
        if (imageUrl) {
          candidate.image_url = imageUrl;
        }
      })
  );

  return resolvedLines;
}
