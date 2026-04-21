import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function MenuCard({ icon: Icon, iconBg, title, subtitle, to }) {
  return (
    <Link to={to}>
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}>
            <Icon className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-lg">{title}</h3>
            {subtitle && (
              <p className="text-gray-500 dark:text-gray-400 text-sm">{subtitle}</p>
            )}
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500" />
      </div>
    </Link>
  );
}
