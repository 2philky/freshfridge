import React from 'react';
import { ArrowLeft, Search, Camera, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import BottomNav from '@/components/home/BottomNav';

function MenuOption({ icon: Icon, iconBg, title, subtitle, to }) {
  return (
    <Link to={to}>
      <div className="rounded-2xl border border-slate-200/50 bg-white p-5 shadow-sm transition hover:shadow-md active:scale-[0.98] dark:bg-slate-800 dark:border-slate-700/50">
        <div className="flex items-center gap-4">
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconBg}`}>
            <Icon className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h2 className="text-[0.95rem] font-bold text-slate-900 dark:text-white">{title}</h2>
            <p className="text-sm text-slate-400 dark:text-slate-500">{subtitle}</p>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />
        </div>
      </div>
    </Link>
  );
}

export default function AddItemsMenu() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="mx-auto max-w-md px-5 pb-28 pt-6">
        <div className="mb-6 flex items-center gap-4">
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" size="icon" className="rounded-xl">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Add Items
          </h1>
        </div>

        <div className="space-y-3">
          <MenuOption
            icon={Search}
            iconBg="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
            title="Manual Entry"
            subtitle="Search or type item details"
            to={createPageUrl('ManualEntry')}
          />
          <MenuOption
            icon={Camera}
            iconBg="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
            title="Import Receipt"
            subtitle="Scan or upload a receipt"
            to={createPageUrl('ReceiptImport')}
          />
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
