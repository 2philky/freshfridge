import React from 'react';

export function Avatar({ children, className = '' }) {
  return <div className={`overflow-hidden rounded-full ${className}`}>{children}</div>;
}

export function AvatarFallback({ children, className = '' }) {
  return <div className={`flex h-full w-full items-center justify-center ${className}`}>{children}</div>;
}
