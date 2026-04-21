import React from 'react';

function joinClasses(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function Button({
  children,
  className = '',
  variant = 'default',
  size = 'default',
  type = 'button',
  ...props
}) {
  const variantClasses = {
    default: 'bg-blue-600 text-white hover:bg-blue-700 border-transparent',
    ghost: 'bg-transparent text-slate-700 hover:bg-slate-100 border-transparent dark:text-slate-100 dark:hover:bg-slate-700',
    outline: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700',
  };

  const sizeClasses = {
    default: 'h-10 px-4 py-2',
    icon: 'h-10 w-10 p-0 inline-flex items-center justify-center',
  };

  return (
    <button
      type={type}
      className={joinClasses(
        'inline-flex items-center justify-center rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
