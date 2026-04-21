import React, { useEffect, useState } from 'react';
import { ArrowLeft, Search, Calendar, Plus, Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { store } from '@/api/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import BottomNav from '@/components/home/BottomNav';
import { searchFoods } from '@/lib/foodCatalog';
import { KNOWN_RETAILERS, getProductLabel, searchProductDatabase } from '@/lib/productSearch';
import { toast } from 'sonner';

const categoryOptions = [
  'dairy', 'meat', 'vegetables', 'fruits', 'beverages',
  'grains', 'snacks', 'condiments', 'frozen', 'other',
];

const unitOptions = ['pieces', 'kg', 'g', 'L', 'ml', 'packs'];

const selectClasses = 'h-12 w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 text-[0.95rem] text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition';

export default function ManualEntry() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    quantity: '',
    unit: '',
    category: '',
    expiry_date: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState([]);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);
  const [retailerFilter, setRetailerFilter] = useState('all');
  const [selectedProduct, setSelectedProduct] = useState(null);

  const localSuggestions = searchFoods(formData.name);
  const suggestions = remoteSuggestions.length > 0 ? remoteSuggestions : localSuggestions;

  const updateField = (key, value) => {
    setFormData((current) => ({ ...current, [key]: value }));
  };

  const applySuggestion = (food) => {
    const suggestedExpiry = new Date();
    suggestedExpiry.setDate(suggestedExpiry.getDate() + (food.freshness_days || food.shelfLifeDays || 7));
    const productLabel = getProductLabel(food);

    setFormData((current) => ({
      ...current,
      name: productLabel,
      quantity: current.quantity || String(food.defaultQuantity || food.quantity || 1),
      unit: current.unit || food.defaultUnit || food.unit || 'pieces',
      category: current.category || food.category || 'other',
      expiry_date: current.expiry_date || suggestedExpiry.toISOString().slice(0, 10),
    }));
    setSelectedProduct(food);
    setShowSuggestions(false);
  };

  useEffect(() => {
    if (formData.name.trim().length < 2) {
      setRemoteSuggestions([]);
      setIsSearchingProducts(false);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setIsSearchingProducts(true);
      const results = await searchProductDatabase(formData.name, retailerFilter);
      setRemoteSuggestions(results);
      setIsSearchingProducts(false);
    }, 250);

    return () => clearTimeout(timeoutId);
  }, [formData.name, retailerFilter]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);

    await store.entities.FridgeItem.create({
      ...formData,
      display_name: selectedProduct?.display_name || selectedProduct?.canonical_name || selectedProduct?.name || formData.name,
      canonical_name: selectedProduct?.canonical_name || selectedProduct?.display_name || selectedProduct?.name || formData.name,
      matched_food_name: selectedProduct?.matched_food_name || null,
      brand: selectedProduct?.brand || null,
      stores: selectedProduct?.stores || [],
      source: selectedProduct?.source || 'Manual entry',
      image_url: selectedProduct?.image_url || null,
      nutrition_hint: selectedProduct?.nutrition_hint || null,
      nutrition_facts: selectedProduct?.nutrition_facts || null,
      barcode: selectedProduct?.barcode || null,
      retailer_item_id: selectedProduct?.retailer_item_id || null,
      quantity: Number(formData.quantity || 1),
      added_date: new Date().toISOString().slice(0, 10),
    });

    toast.success('Added to fridge');
    setIsSaving(false);
    navigate(createPageUrl('Fridge'));
  };

  const isValid = formData.name && formData.quantity && formData.unit && formData.category && formData.expiry_date;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="mx-auto max-w-md px-5 pb-28 pt-6">
        <div className="mb-6 flex items-center gap-4">
          <Link to={createPageUrl('AddItemsMenu')}>
            <Button variant="ghost" size="icon" className="rounded-xl">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Add Item
          </h1>
        </div>

        {/* Search bar */}
        <div className="relative mb-4">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search for an item..."
            value={formData.name}
            onFocus={() => setShowSuggestions(true)}
            onChange={(event) => {
              updateField('name', event.target.value);
              setShowSuggestions(true);
            }}
            className="h-14 rounded-2xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-12 text-[0.95rem] shadow-sm"
          />
        </div>

        {/* Retailer filter chips */}
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
          {KNOWN_RETAILERS.map((retailer) => (
            <button
              key={retailer}
              type="button"
              onClick={() => setRetailerFilter(retailer)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                retailerFilter === retailer
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {retailer === 'all' ? 'All stores' : retailer}
            </button>
          ))}
        </div>

        {/* Suggestions dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="mb-5 rounded-2xl border border-slate-200/60 dark:border-slate-700/50 bg-white dark:bg-slate-800 shadow-sm overflow-hidden">
            <div className="px-4 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {isSearchingProducts ? 'Searching...' : 'Suggestions'}
            </div>
            <div className="max-h-64 overflow-y-auto">
              {suggestions.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => applySuggestion(food)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-700/50 border-t border-slate-100 dark:border-slate-700/50 first:border-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {food.image_url ? (
                      <img
                        src={food.image_url}
                        alt={food.canonical_name || food.name}
                        className="h-10 w-10 rounded-xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-700 object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg flex-shrink-0 ${food.color || 'bg-slate-100 dark:bg-slate-700'}`}>
                        {food.icon || '?'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 dark:text-white text-sm truncate">
                        {getProductLabel(food)}
                      </div>
                      <div className="text-xs text-slate-400 dark:text-slate-500 truncate">
                        {food.source || 'Built-in catalog'}
                        {food.nutrition_hint?.primary ? ` · ${food.nutrition_hint.primary}` : ''}
                      </div>
                    </div>
                  </div>
                  <Check className="w-4 h-4 text-blue-500 flex-shrink-0 ml-2" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="rounded-2xl border border-slate-200/60 dark:border-slate-700/50 bg-white dark:bg-slate-800 p-5 shadow-sm space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-500 dark:text-slate-400">Quantity</label>
                <Input
                  type="number"
                  placeholder="1"
                  value={formData.quantity}
                  onChange={(event) => updateField('quantity', event.target.value)}
                  className="h-12 rounded-xl"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-500 dark:text-slate-400">Unit</label>
                <select
                  value={formData.unit}
                  onChange={(event) => updateField('unit', event.target.value)}
                  className={selectClasses}
                >
                  <option value="">Select</option>
                  {unitOptions.map((unit) => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-500 dark:text-slate-400">Category</label>
              <select
                value={formData.category}
                onChange={(event) => updateField('category', event.target.value)}
                className={selectClasses}
              >
                <option value="">Select category</option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-500 dark:text-slate-400">Expiry Date</label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="date"
                  value={formData.expiry_date}
                  onChange={(event) => updateField('expiry_date', event.target.value)}
                  className="h-12 rounded-xl pl-11 dark:text-slate-200"
                />
              </div>
            </div>

            {/* Selected product info */}
            {selectedProduct?.brand && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="rounded-full bg-slate-100 dark:bg-slate-700 px-3 py-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                  {selectedProduct.brand}
                </span>
                {selectedProduct.source && (
                  <span className="rounded-full bg-slate-100 dark:bg-slate-700 px-3 py-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {selectedProduct.source}
                  </span>
                )}
              </div>
            )}
          </div>

          <Button
            type="submit"
            className={`mt-5 h-14 w-full rounded-2xl text-base font-semibold transition-all ${
              isValid
                ? 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/20'
                : 'bg-slate-300 dark:bg-slate-700 cursor-not-allowed'
            }`}
            disabled={isSaving || !isValid}
          >
            <Plus className="mr-2 h-5 w-5" />
            {isSaving ? 'Adding...' : 'Add to Fridge'}
          </Button>
        </form>
      </div>
      <BottomNav />
    </div>
  );
}
