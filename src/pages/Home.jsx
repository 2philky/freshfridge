import React, { useState, useEffect, useMemo } from 'react';
import { store } from '@/api/store';
import { useQuery } from '@tanstack/react-query';
import { Refrigerator, Calendar, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import BottomNav from '@/components/home/BottomNav';
import { useLanguage } from '@/components/LanguageProvider';
import { useAuth } from '@/components/AuthProvider';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { differenceInDays } from 'date-fns';

export default function Home() {
  const { t } = useLanguage();
  const { user, userDoc, isAuthenticated } = useAuth();
  const [greeting, setGreeting] = useState('');
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('good_morning');
    else if (hour < 18) setGreeting('good_afternoon');
    else setGreeting('good_evening');

    if (isAuthenticated) {
      setUserName(user?.displayName?.split(' ')[0] || userDoc?.displayName?.split(' ')[0] || 'there');
    } else {
      const fetchUser = async () => {
        try {
          const u = await store.auth.me();
          setUserName(u?.full_name?.split(' ')[0] || 'there');
        } catch {
          setUserName('there');
        }
      };
      fetchUser();
    }
  }, [isAuthenticated, user, userDoc]);

  const { data: fridgeItems = [], isLoading } = useQuery({
    queryKey: ['fridgeItems'],
    queryFn: () => store.entities.FridgeItem.list(),
  });

  const expiringCount = useMemo(() => {
    return fridgeItems.filter((item) => {
      if (!item.expiry_date) return false;
      const days = differenceInDays(new Date(item.expiry_date), new Date());
      return days >= 0 && days <= 3;
    }).length;
  }, [fridgeItems]);

  const photoURL = user?.photoURL || null;
  const initials = (userName || 'U').charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="max-w-md mx-auto px-5 pt-12 pb-28">
        {/* Header with avatar */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-sm font-medium text-slate-400 dark:text-slate-500 mb-0.5">{t(greeting)}</p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {userName}
            </h1>
          </div>
          <Link to={createPageUrl('Account')}>
            <Avatar className="h-11 w-11 ring-2 ring-slate-200/50 dark:ring-slate-700">
              {photoURL ? (
                <img src={photoURL} alt={userName} className="h-11 w-11 rounded-full object-cover" />
              ) : (
                <AvatarFallback className="bg-blue-600 text-white font-semibold">
                  {initials}
                </AvatarFallback>
              )}
            </Avatar>
          </Link>
        </div>

        {/* Fridge card */}
        <Link to={createPageUrl('Fridge')}>
          <div className="relative overflow-hidden rounded-2xl bg-slate-900 dark:bg-slate-800 p-6 mb-4 group hover:shadow-lg transition-all active:scale-[0.98]">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                    <Refrigerator className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-[0.95rem] font-semibold text-white/70">{t('your_fridge')}</h2>
                </div>
                <ChevronRight className="w-5 h-5 text-white/30 group-hover:text-white/60 transition-colors" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-white tabular-nums">
                  {isLoading ? '\u2014' : fridgeItems.length}
                </span>
                <span className="text-sm text-white/40 font-medium">{t('items')}</span>
              </div>
              {expiringCount > 0 && (
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-xs font-medium text-amber-300">
                    {expiringCount} expiring soon
                  </span>
                </div>
              )}
            </div>
            <div className="absolute -right-8 -bottom-8 w-36 h-36 rounded-full bg-white/[0.03]" />
            <div className="absolute -right-2 -bottom-2 w-20 h-20 rounded-full bg-white/[0.04]" />
          </div>
        </Link>

        {/* Calendar card */}
        <Link to={createPageUrl('FoodCalendar')}>
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200/50 dark:border-slate-700/50 hover:shadow-md active:scale-[0.98] transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white text-[0.95rem]">{t('calendar')}</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500">Expiry schedule</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />
            </div>
          </div>
        </Link>
      </div>
      <BottomNav />
    </div>
  );
}
