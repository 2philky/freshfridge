import React, { useEffect, useState } from 'react';
import { store } from '@/api/store';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Trash2, Apple, Milk, Beef, Carrot, Coffee, Wheat, Cookie, Droplets, Snowflake, Package, Plus, Hand, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { differenceInDays, isPast } from 'date-fns';
import BottomNav from '@/components/home/BottomNav';
import { useLanguage } from '@/components/LanguageProvider';
import { useAuth } from '@/components/AuthProvider';
import { getFoodPresentation } from '@/lib/foodCatalog';
import { getProductLabel, fetchProductImageUrl } from '@/lib/productSearch';
import NutritionPanel from '@/components/NutritionPanel';
import { toast } from 'sonner';

const categoryIcons = {
  dairy: Milk, meat: Beef, vegetables: Carrot, fruits: Apple,
  beverages: Coffee, grains: Wheat, snacks: Cookie, condiments: Droplets,
  frozen: Snowflake, other: Package,
};

const categoryColors = {
  dairy: 'bg-blue-50 text-blue-700', meat: 'bg-red-50 text-red-700',
  vegetables: 'bg-green-50 text-green-700', fruits: 'bg-orange-50 text-orange-700',
  beverages: 'bg-amber-50 text-amber-700', grains: 'bg-yellow-50 text-yellow-700',
  snacks: 'bg-pink-50 text-pink-700', condiments: 'bg-purple-50 text-purple-700',
  frozen: 'bg-cyan-50 text-cyan-700', other: 'bg-gray-50 text-gray-700',
};

export default function Fridge() {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { user, userDoc, isAuthenticated, hasFirebase } = useAuth();
  const isInFamily = isAuthenticated && !!userDoc?.familyId;

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['fridgeItems'],
    queryFn: () => store.entities.FridgeItem.list(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => store.entities.FridgeItem.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['fridgeItems']),
  });

  const claimMutation = useMutation({
    mutationFn: (id) => store.entities.FridgeItem.claim(id),
    onSuccess: () => queryClient.invalidateQueries(['fridgeItems']),
  });

  const unclaimMutation = useMutation({
    mutationFn: (id) => store.entities.FridgeItem.unclaim(id),
    onSuccess: () => queryClient.invalidateQueries(['fridgeItems']),
  });

  function handleClaim(item) {
    if (item.claimedBy?.uid === user?.uid) {
      unclaimMutation.mutate(item.id);
      toast('Unclaimed item');
    } else if (!item.claimedBy) {
      claimMutation.mutate(item.id);
      toast.success('Claimed!');
    }
  }

  // Fetch missing product images in the background
  const [fetchedImages, setFetchedImages] = useState({});
  useEffect(() => {
    if (!items.length) return;
    let cancelled = false;

    const missing = items.filter((item) => !item.image_url && (item.display_name || item.name));
    if (!missing.length) return;

    Promise.all(
      missing.map(async (item) => {
        const query = item.display_name || item.canonical_name || item.name;
        const retailer = (item.stores?.[0] || 'all').toLowerCase();
        const url = await fetchProductImageUrl(query, retailer);
        return { id: item.id, url };
      })
    ).then((results) => {
      if (cancelled) return;
      const map = {};
      results.forEach(({ id, url }) => { if (url) map[id] = url; });
      if (Object.keys(map).length) setFetchedImages(map);
    });

    return () => { cancelled = true; };
  }, [items]);

  const getExpiryStatus = (expiryDate) => {
    if (!expiryDate) return null;
    const days = differenceInDays(new Date(expiryDate), new Date());
    if (isPast(new Date(expiryDate))) return { label: t('expired'), color: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400' };
    if (days <= 2) return { label: `${days}${t('days_left')}`, color: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400' };
    if (days <= 7) return { label: `${days}${t('days_left')}`, color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-400' };
    return { label: `${days}${t('days_left')}`, color: 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400' };
  };

  const sortedItems = [...items].sort((a, b) => {
    const aDays = a.expiry_date ? differenceInDays(new Date(a.expiry_date), new Date()) : 9999;
    const bDays = b.expiry_date ? differenceInDays(new Date(b.expiry_date), new Date()) : 9999;
    return aDays - bDays;
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="max-w-md mx-auto px-5 pt-6 pb-28">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link to={createPageUrl('Home')}>
              <Button variant="ghost" size="icon" className="rounded-xl">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">{t('your_fridge')}</h1>
              {isInFamily && (
                <p className="text-xs text-slate-500 dark:text-slate-400">Shared with your family</p>
              )}
            </div>
          </div>
          <Link to={createPageUrl('AddItemsMenu')}>
            <Button className="rounded-xl bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              {t('add')}
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-5 animate-pulse shadow-sm">
                <div className="h-6 bg-gray-200 rounded w-1/2 mb-3"></div>
                <div className="h-4 bg-gray-100 rounded w-1/4"></div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-blue-500" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">{t('fridge_empty')}</h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm">{t('add_items_start')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedItems.map((item) => {
              const Icon = categoryIcons[item.category] || Package;
              const expiryStatus = getExpiryStatus(item.expiry_date);
              const presentation = getFoodPresentation(item);
              const resolvedImageUrl = presentation.imageUrl || fetchedImages[item.id] || null;
              const isMyClaim = item.claimedBy?.uid === user?.uid;
              const isClaimedByOther = item.claimedBy && !isMyClaim;

              return (
                <div
                  key={item.id}
                  className={`bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border transition-all ${
                    isMyClaim
                      ? 'border-blue-200 dark:border-blue-500/30 ring-1 ring-blue-100 dark:ring-blue-500/10'
                      : isClaimedByOther
                        ? 'border-slate-200/60 dark:border-slate-700 opacity-60'
                        : 'border-gray-100 dark:border-gray-700'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      {resolvedImageUrl ? (
                        <img
                          src={resolvedImageUrl}
                          alt={presentation.label}
                          className="h-20 w-20 rounded-2xl border border-slate-100 bg-white object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0 ${presentation.color || categoryColors[item.category] || 'bg-gray-50'}`}>
                          {presentation.icon ? <span>{presentation.icon}</span> : <Icon className="w-6 h-6" />}
                        </div>
                      )}
                      <div className="min-w-0">
                        {presentation.brand && (
                          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                            {presentation.brand}
                          </p>
                        )}
                        <h3 className="text-[1.05rem] font-bold text-gray-900 dark:text-gray-100 leading-tight">
                          {presentation.label || getProductLabel(item)}
                        </h3>
                        <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                          {item.quantity} {item.unit}
                          {item.size ? ` · ${item.size}` : ''}
                        </p>

                        <NutritionPanel
                          nutritionFacts={item.nutrition_facts}
                          nutritionHint={presentation.nutrition}
                        />

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {expiryStatus && (
                            <Badge className={`rounded-xl px-2.5 py-0.5 text-xs ${expiryStatus.color} border-0 shadow-sm`}>{expiryStatus.label}</Badge>
                          )}
                          {item.claimedBy && (
                            <Badge className={`rounded-xl px-2.5 py-0.5 text-xs border-0 shadow-sm ${
                              isMyClaim
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-violet-100 text-violet-700'
                            }`}>
                              <Hand className="w-3 h-3 mr-1" />
                              {isMyClaim ? 'Yours' : item.claimedBy.name}
                            </Badge>
                          )}
                          {item.addedBy && isInFamily && (
                            <Badge className="rounded-xl px-2.5 py-0.5 text-xs bg-slate-100 text-slate-500 border-0">
                              Added by {item.addedBy.uid === user?.uid ? 'you' : item.addedBy.name}
                            </Badge>
                          )}
                          {item.source && !item.addedBy && (
                            <Badge className="rounded-xl px-2.5 py-0.5 text-xs bg-slate-100 text-slate-500 border-0">
                              {item.source.replace(' (receipt import)', '')}
                            </Badge>
                          )}
                          {presentation.stores?.length > 0 && (
                            <Badge className="rounded-xl px-2.5 py-0.5 text-xs bg-slate-100 text-slate-500 border-0">
                              {presentation.stores[0]}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 flex-shrink-0">
                      {isInFamily && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className={`rounded-xl ${
                            isMyClaim
                              ? 'text-blue-500 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-500/10'
                              : isClaimedByOther
                                ? 'text-slate-300 cursor-not-allowed'
                                : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10'
                          }`}
                          onClick={() => !isClaimedByOther && handleClaim(item)}
                          disabled={isClaimedByOther}
                          title={isMyClaim ? 'Unclaim' : isClaimedByOther ? `Claimed by ${item.claimedBy.name}` : 'Claim this item'}
                        >
                          {isMyClaim ? <X className="w-4 h-4" /> : <Hand className="w-4 h-4" />}
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="rounded-xl text-gray-300 hover:text-red-500 hover:bg-red-50"
                        onClick={() => deleteMutation.mutate(item.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
