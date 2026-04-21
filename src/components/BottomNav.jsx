import React from 'react';
import { Home, Refrigerator, Plus, Users, Settings } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { useLanguage } from '@/components/LanguageProvider';

export default function BottomNav() {
  const location = useLocation();
  const { t } = useLanguage();

  const navItems = [
    { icon: Home, labelKey: 'home', page: 'Home' },
    { icon: Refrigerator, labelKey: 'your_fridge', label: 'Fridge', page: 'Fridge' },
    { icon: Plus, label: 'Add', page: 'AddItemsMenu', isCenter: true },
    { icon: Users, labelKey: 'family', page: 'Family' },
    { icon: Settings, labelKey: 'settings_nav', page: 'Settings' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200/50 dark:border-slate-800 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 px-4 z-50">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {navItems.map((item) => {
          const isActive = location.pathname === createPageUrl(item.page)
            || (item.page === 'Home' && location.pathname === '/')
            || (item.page === 'Fridge' && location.pathname === '/fridge');

          if (item.isCenter) {
            return (
              <Link key="add" to={createPageUrl(item.page)} className="flex flex-col items-center gap-0.5 -mt-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/25 active:scale-95 transition-transform">
                  <Plus className="w-6 h-6 text-white" strokeWidth={2.5} />
                </div>
              </Link>
            );
          }

          return (
            <Link
              key={item.page}
              to={createPageUrl(item.page)}
              className="flex flex-col items-center gap-0.5 min-w-[3.5rem] py-1"
            >
              <item.icon
                className={`w-[21px] h-[21px] transition-colors ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
                strokeWidth={isActive ? 2.25 : 1.75}
              />
              <span
                className={`text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {item.label || t(item.labelKey)}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
