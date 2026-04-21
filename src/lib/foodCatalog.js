const FOOD_CATALOG = [
  {
    id: 'steak',
    name: 'Steak',
    aliases: ['beef steak', 'ribeye', 'sirloin', 'strip steak', 't-bone'],
    category: 'meat',
    defaultUnit: 'pieces',
    defaultQuantity: 1,
    shelfLifeDays: 4,
    icon: '🥩',
    color: 'bg-rose-50 text-rose-600',
    nutrition: { primary: '23g protein', secondary: '271 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'chicken-breast',
    name: 'Chicken Breast',
    aliases: ['chicken', 'raw chicken', 'chicken thighs', 'boneless chicken', 'ground chicken', 'rotisserie chicken'],
    category: 'meat',
    defaultUnit: 'packs',
    defaultQuantity: 1,
    shelfLifeDays: 2,
    icon: '🍗',
    color: 'bg-amber-50 text-amber-600',
    nutrition: { primary: '31g protein', secondary: '165 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'ground-beef',
    name: 'Ground Beef',
    aliases: ['beef', 'ground chuck', 'minced beef', 'meatballs', 'beef meatballs', 'italian meatballs'],
    category: 'meat',
    defaultUnit: 'packs',
    defaultQuantity: 1,
    shelfLifeDays: 2,
    icon: '🥩',
    color: 'bg-rose-50 text-rose-600',
    nutrition: { primary: '17g protein', secondary: '250 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'meatballs',
    name: 'Meatballs',
    aliases: ['beef meatballs', 'italian meatballs', 'kirkland meatballs', 'kirkland signature meatballs'],
    category: 'meat',
    defaultUnit: 'packs',
    defaultQuantity: 1,
    shelfLifeDays: 4,
    icon: '🍝',
    color: 'bg-rose-50 text-rose-600',
    nutrition: { primary: '14g protein', secondary: '230 kcal', source: 'Branded estimate' },
  },
  {
    id: 'salmon',
    name: 'Salmon',
    aliases: ['atlantic salmon', 'fresh salmon', 'salmon fillet'],
    category: 'meat',
    defaultUnit: 'pieces',
    defaultQuantity: 1,
    shelfLifeDays: 2,
    icon: '🐟',
    color: 'bg-orange-50 text-orange-600',
    nutrition: { primary: '22g protein', secondary: '208 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'rotisserie-chicken',
    name: 'Rotisserie Chicken',
    aliases: ['rotisserie', 'rotisserie chicken', 'costco rotisserie', 'kirkland rotisserie chicken', 'whole roasted chicken'],
    category: 'meat',
    defaultUnit: 'pieces',
    defaultQuantity: 1,
    shelfLifeDays: 4,
    icon: '🍗',
    color: 'bg-amber-50 text-amber-600',
    nutrition: { primary: '23g protein', secondary: '170 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'milk',
    name: 'Milk',
    aliases: ['whole milk', '2% milk', 'skim milk', 'oat milk', 'almond milk'],
    category: 'dairy',
    defaultUnit: 'L',
    defaultQuantity: 1,
    shelfLifeDays: 7,
    icon: '🥛',
    color: 'bg-blue-50 text-blue-600',
    nutrition: { primary: '8g protein', secondary: '122 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'cheese',
    name: 'Cheese',
    aliases: ['cheddar', 'mozzarella', 'shredded cheese', 'swiss cheese', 'parmesan'],
    category: 'dairy',
    defaultUnit: 'pieces',
    defaultQuantity: 1,
    shelfLifeDays: 14,
    icon: '🧀',
    color: 'bg-yellow-50 text-yellow-700',
    nutrition: { primary: '7g protein', secondary: '113 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'eggs',
    name: 'Eggs',
    aliases: ['egg', 'large eggs', 'brown eggs', 'cage free eggs'],
    category: 'dairy',
    defaultUnit: 'packs',
    defaultQuantity: 1,
    shelfLifeDays: 21,
    icon: '🥚',
    color: 'bg-amber-50 text-amber-700',
    nutrition: { primary: '6g protein', secondary: '72 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'yogurt',
    name: 'Yogurt',
    aliases: ['greek yogurt', 'vanilla yogurt', 'plain yogurt'],
    category: 'dairy',
    defaultUnit: 'packs',
    defaultQuantity: 1,
    shelfLifeDays: 10,
    icon: '🥣',
    color: 'bg-indigo-50 text-indigo-600',
    nutrition: { primary: '10g protein', secondary: '97 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'apples',
    name: 'Apples',
    aliases: ['apple', 'gala apples', 'fuji apples'],
    category: 'fruits',
    defaultUnit: 'pieces',
    defaultQuantity: 6,
    shelfLifeDays: 21,
    icon: '🍎',
    color: 'bg-red-50 text-red-600',
    nutrition: { primary: '4g fiber', secondary: '95 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'bananas',
    name: 'Bananas',
    aliases: ['banana'],
    category: 'fruits',
    defaultUnit: 'pieces',
    defaultQuantity: 6,
    shelfLifeDays: 6,
    icon: '🍌',
    color: 'bg-yellow-50 text-yellow-600',
    nutrition: { primary: '422mg potassium', secondary: '105 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'berries',
    name: 'Berries',
    aliases: ['strawberries', 'blueberries', 'raspberries', 'blackberries'],
    category: 'fruits',
    defaultUnit: 'packs',
    defaultQuantity: 1,
    shelfLifeDays: 5,
    icon: '🫐',
    color: 'bg-fuchsia-50 text-fuchsia-600',
    nutrition: { primary: 'Vitamin C', secondary: '53 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'broccoli',
    name: 'Broccoli',
    aliases: ['broccoli florets'],
    category: 'vegetables',
    defaultUnit: 'pieces',
    defaultQuantity: 1,
    shelfLifeDays: 6,
    icon: '🥦',
    color: 'bg-green-50 text-green-600',
    nutrition: { primary: '2.4g fiber', secondary: '35 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'spinach',
    name: 'Spinach',
    aliases: ['baby spinach'],
    category: 'vegetables',
    defaultUnit: 'packs',
    defaultQuantity: 1,
    shelfLifeDays: 5,
    icon: '🥬',
    color: 'bg-emerald-50 text-emerald-600',
    nutrition: { primary: 'Iron-rich', secondary: '23 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'lettuce',
    name: 'Lettuce',
    aliases: ['romaine', 'iceberg lettuce', 'salad mix'],
    category: 'vegetables',
    defaultUnit: 'pieces',
    defaultQuantity: 1,
    shelfLifeDays: 5,
    icon: '🥗',
    color: 'bg-lime-50 text-lime-700',
    nutrition: { primary: 'Vitamin K', secondary: '15 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'tomatoes',
    name: 'Tomatoes',
    aliases: ['tomato', 'roma tomatoes', 'cherry tomatoes'],
    category: 'vegetables',
    defaultUnit: 'pieces',
    defaultQuantity: 4,
    shelfLifeDays: 7,
    icon: '🍅',
    color: 'bg-red-50 text-red-500',
    nutrition: { primary: 'Vitamin C', secondary: '22 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'orange-juice',
    name: 'Orange Juice',
    aliases: ['juice', 'oj', 'apple juice'],
    category: 'beverages',
    defaultUnit: 'L',
    defaultQuantity: 1,
    shelfLifeDays: 10,
    icon: '🧃',
    color: 'bg-orange-50 text-orange-600',
    nutrition: { primary: 'Vitamin C', secondary: '112 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'chips',
    name: 'Chips',
    aliases: ['potato chips', 'crisps', 'tortilla chips'],
    category: 'snacks',
    defaultUnit: 'packs',
    defaultQuantity: 1,
    shelfLifeDays: 28,
    icon: '🍟',
    color: 'bg-pink-50 text-pink-600',
    nutrition: { primary: '170mg sodium', secondary: '152 kcal', source: 'Branded estimate' },
  },
  {
    id: 'trail-mix',
    name: 'Trail Mix',
    aliases: ['kirkland trail mix', 'trail mix nuts', 'nut mix', 'mixed nuts'],
    category: 'snacks',
    defaultUnit: 'packs',
    defaultQuantity: 1,
    shelfLifeDays: 45,
    icon: '🥜',
    color: 'bg-yellow-50 text-yellow-700',
    nutrition: { primary: '5g protein', secondary: '170 kcal', source: 'Branded estimate' },
  },
  {
    id: 'bread',
    name: 'Bread',
    aliases: ['sourdough', 'white bread', 'whole wheat bread'],
    category: 'grains',
    defaultUnit: 'pieces',
    defaultQuantity: 1,
    shelfLifeDays: 7,
    icon: '🍞',
    color: 'bg-amber-50 text-amber-700',
    nutrition: { primary: '13g carbs', secondary: '80 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'rice',
    name: 'Rice',
    aliases: ['white rice', 'brown rice', 'jasmine rice'],
    category: 'grains',
    defaultUnit: 'kg',
    defaultQuantity: 1,
    shelfLifeDays: 180,
    icon: '🍚',
    color: 'bg-stone-50 text-stone-600',
    nutrition: { primary: '45g carbs', secondary: '206 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'pasta',
    name: 'Pasta',
    aliases: ['spaghetti', 'penne', 'macaroni', 'noodles'],
    category: 'grains',
    defaultUnit: 'packs',
    defaultQuantity: 1,
    shelfLifeDays: 180,
    icon: '🍝',
    color: 'bg-yellow-50 text-yellow-700',
    nutrition: { primary: '43g carbs', secondary: '200 kcal', source: 'USDA-ready profile' },
  },
  {
    id: 'ketchup',
    name: 'Ketchup',
    aliases: ['mustard', 'hot sauce', 'sauce'],
    category: 'condiments',
    defaultUnit: 'ml',
    defaultQuantity: 500,
    shelfLifeDays: 90,
    icon: '🍅',
    color: 'bg-rose-50 text-rose-500',
    nutrition: { primary: '4g sugar', secondary: '20 kcal', source: 'Branded estimate' },
  },
  {
    id: 'frozen-pizza',
    name: 'Frozen Pizza',
    aliases: ['pizza', 'pepperoni pizza'],
    category: 'frozen',
    defaultUnit: 'pieces',
    defaultQuantity: 1,
    shelfLifeDays: 60,
    icon: '🍕',
    color: 'bg-cyan-50 text-cyan-700',
    nutrition: { primary: '12g protein', secondary: '285 kcal', source: 'Branded estimate' },
  },
];

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9%\s]/g, ' ')
    .replace(/\s+/g, ' ');
}

function tokenizeForSearch(text) {
  return normalize(text)
    .split(' ')
    .filter(Boolean);
}

function findFoodMatch(candidates) {
  for (const candidate of candidates) {
    const normalizedCandidate = normalize(candidate);
    if (!normalizedCandidate) continue;

    const exact = FOOD_CATALOG.find((food) =>
      [food.name, ...(food.aliases || [])].map(normalize).includes(normalizedCandidate)
    );

    if (exact) return exact;

    const partial = FOOD_CATALOG.find((food) => {
      const haystack = [food.name, ...(food.aliases || [])].map(normalize).join(' ');
      return haystack.includes(normalizedCandidate) || normalizedCandidate.includes(normalize(food.name));
    });

    if (partial) return partial;
  }

  return null;
}

export function searchFoods(query) {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return FOOD_CATALOG.slice(0, 8);
  const queryTokens = tokenizeForSearch(query);

  return FOOD_CATALOG
    .map((food) => {
      const searchableValues = [food.name, ...(food.aliases || [])];
      const haystack = searchableValues.map(normalize).join(' ');
      const haystackTokens = new Set(searchableValues.flatMap(tokenizeForSearch));
      const matchingTokens = queryTokens.filter((token) =>
        haystackTokens.has(token)
        || Array.from(haystackTokens).some((candidateToken) => candidateToken.includes(token) || token.includes(candidateToken))
      );

      let score = 0;
      if (haystack.includes(normalizedQuery)) score += 3;
      if (queryTokens.length > 0) score += (matchingTokens.length / queryTokens.length) * 2;
      if (normalize(food.name) === normalizedQuery) score += 1.5;

      return {
        food,
        score,
      };
    })
    .filter((entry) => entry.score >= 1.2)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.food)
    .slice(0, 8);
}

export function getFoodMatch(name) {
  return findFoodMatch([name]);
}

export function enrichFoodItem(item) {
  const displayName = item.display_name || item.canonical_name || item.name || '';
  const canonicalName = item.canonical_name || item.display_name || item.name || '';
  const match = findFoodMatch([
    item.matched_food_name,
    item.generic_name,
    item.canonical_name,
    item.display_name,
    item.name,
  ]);

  if (!match) {
    return {
      ...item,
      display_name: displayName || canonicalName,
      canonical_name: canonicalName || displayName,
      quantity: item.quantity || 1,
      unit: item.unit || 'pieces',
    };
  }

  const expiryDate = item.expiry_date || (() => {
    const base = new Date();
    base.setDate(base.getDate() + match.shelfLifeDays);
    return base.toISOString().slice(0, 10);
  })();

  return {
    ...item,
    display_name: displayName || match.name,
    canonical_name: canonicalName || displayName || match.name,
    matched_food_name: item.matched_food_name || match.name,
    search_aliases: item.search_aliases || match.aliases || [],
    category: item.category || match.category,
    unit: item.unit || match.defaultUnit,
    quantity: item.quantity || match.defaultQuantity,
    expiry_date: expiryDate,
    food_icon: item.food_icon || match.icon,
    food_color: item.food_color || match.color,
    nutrition_hint: item.nutrition_hint || match.nutrition,
    freshness_days: item.freshness_days || match.shelfLifeDays,
  };
}

export function getFoodPresentation(item) {
  const match = findFoodMatch([
    item.matched_food_name,
    item.generic_name,
    item.canonical_name,
    item.display_name,
    item.name,
  ]);

  return {
    imageUrl: item.image_url || null,
    icon: item.food_icon || match?.icon || '🍽️',
    color: item.food_color || match?.color || 'bg-slate-50 text-slate-600',
    label: item.display_name || item.canonical_name || item.name || match?.name,
    brand: item.brand || null,
    foodType: item.matched_food_name || match?.name || null,
    source: item.source || null,
    stores: item.stores || [],
    nutritionFacts: item.nutrition_facts || null,
    nutrition: item.nutrition_hint || match?.nutrition || null,
  };
}
