import React from 'react';

export function Separator({ className = '' }) {
  return <div className={`h-px w-full bg-slate-100 dark:bg-slate-700 ${className}`} />;
}
