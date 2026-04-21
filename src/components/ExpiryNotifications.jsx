import React, { useState, useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { store } from '@/api/store';
import { differenceInDays } from 'date-fns';
import { X, Trash2, Clock } from 'lucide-react';
import { sendExpiryNotificationsOnce } from '@/lib/notifications';

const DISMISSED_KEY = 'notif_dismissed';

function getDismissed() {
  try {
    return JSON.parse(localStorage.getItem(DISMISSED_KEY) || '{}');
  } catch {
    return {};
  }
}

function setDismissed(map) {
  localStorage.setItem(DISMISSED_KEY, JSON.stringify(map));
}

export default function ExpiryNotifications() {
  const queryClient = useQueryClient();
  const [banners, setBanners] = useState([]);
  const [exiting, setExiting] = useState(new Set());

  const enabled = (() => {
    try {
      const push = localStorage.getItem('notif_enabled');
      const expiry = localStorage.getItem('notif_expiry');
      if (push !== null && !JSON.parse(push)) return false;
      if (expiry !== null && !JSON.parse(expiry)) return false;
    } catch {}
    return true;
  })();

  const alertDays = (() => {
    try {
      const val = localStorage.getItem('notif_expiry_days');
      return val ? Number(JSON.parse(val)) : 3;
    } catch { return 3; }
  })();

  const { data: items = [] } = useQuery({
    queryKey: ['fridgeItems'],
    queryFn: () => store.entities.FridgeItem.list(),
  });

  useEffect(() => {
    if (!enabled || items.length === 0) {
      setBanners([]);
      return;
    }

    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    const dismissed = getDismissed();

    const notifications = [];

    for (const item of items) {
      if (!item.expiry_date) continue;

      const days = differenceInDays(new Date(item.expiry_date), today);

      // Notify if within alert window or already expired
      if (days > alertDays) continue;

      // Check if already dismissed today for this item
      if (dismissed[item.id] === todayStr) continue;

      let message;
      let urgency;

      if (days < 0) {
        const overdue = Math.abs(days);
        message = `expired ${overdue} day${overdue === 1 ? '' : 's'} ago`;
        urgency = 'expired';
      } else if (days === 0) {
        message = 'expires today';
        urgency = 'today';
      } else if (days === 1) {
        message = 'expires tomorrow';
        urgency = 'soon';
      } else {
        message = `expires in ${days} days`;
        urgency = 'upcoming';
      }

      notifications.push({
        id: item.id,
        itemName: item.display_name || item.name,
        icon: item.food_icon || null,
        message,
        urgency,
        days,
      });
    }

    // Sort: expired first, then by days ascending
    notifications.sort((a, b) => a.days - b.days);

    setBanners(notifications);

    // Fire a real browser push notification (once per session)
    if (notifications.length > 0) {
      sendExpiryNotificationsOnce(items);
    }
  }, [items, enabled, alertDays]);

  const dismissBanner = useCallback((id) => {
    const today = new Date().toISOString().slice(0, 10);
    const dismissed = getDismissed();
    dismissed[id] = today;
    setDismissed(dismissed);

    setExiting((prev) => new Set(prev).add(id));
    setTimeout(() => {
      setBanners((prev) => prev.filter((b) => b.id !== id));
      setExiting((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 300);
  }, []);

  const removeItem = useCallback(async (id) => {
    setExiting((prev) => new Set(prev).add(id));
    await store.entities.FridgeItem.delete(id);
    queryClient.invalidateQueries(['fridgeItems']);
    setTimeout(() => {
      setBanners((prev) => prev.filter((b) => b.id !== id));
      setExiting((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 300);
  }, [queryClient]);

  if (banners.length === 0) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] pointer-events-none">
      <div className="mx-auto max-w-md px-4 pt-3 space-y-2">
        {banners.map((banner, index) => (
          <IOSBanner
            key={banner.id}
            banner={banner}
            isExiting={exiting.has(banner.id)}
            delay={index * 100}
            onDismiss={() => dismissBanner(banner.id)}
            onRemove={() => removeItem(banner.id)}
          />
        ))}
      </div>
    </div>
  );
}

function IOSBanner({ banner, isExiting, delay, onDismiss, onRemove }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay + 50);
    return () => clearTimeout(timer);
  }, [delay]);

  const urgencyStyles = {
    expired: 'border-red-200/80 dark:border-red-500/30',
    today: 'border-orange-200/80 dark:border-orange-500/30',
    soon: 'border-amber-200/80 dark:border-amber-500/30',
    upcoming: 'border-slate-200/80 dark:border-slate-600/50',
  };

  const dotColors = {
    expired: 'bg-red-500',
    today: 'bg-orange-500',
    soon: 'bg-amber-500',
    upcoming: 'bg-blue-500',
  };

  return (
    <div
      className={`
        pointer-events-auto
        transform transition-all duration-300 ease-out
        ${visible && !isExiting ? 'translate-y-0 opacity-100 scale-100' : '-translate-y-full opacity-0 scale-95'}
      `}
    >
      <div
        className={`
          relative overflow-hidden rounded-2xl border
          bg-white/95 dark:bg-slate-800/95
          backdrop-blur-xl shadow-lg shadow-black/8
          ${urgencyStyles[banner.urgency]}
        `}
      >
        {/* Main banner content */}
        <div className="flex items-center gap-3 px-4 py-3">
          {/* App icon */}
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-lg">
            {banner.icon || <Clock className="w-5 h-5 text-slate-400" />}
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[0.7rem] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                FreshTrack
              </span>
              <span className="text-[0.65rem] text-slate-300 dark:text-slate-600">now</span>
            </div>
            <p className="text-[0.9rem] font-semibold text-slate-900 dark:text-white leading-snug truncate">
              {banner.itemName}
            </p>
            <div className="flex items-center gap-1.5">
              <div className={`w-1.5 h-1.5 rounded-full ${dotColors[banner.urgency]}`} />
              <p className="text-[0.8rem] text-slate-500 dark:text-slate-400 capitalize">
                {banner.message}
              </p>
            </div>
          </div>

          {/* Dismiss X */}
          <button
            onClick={onDismiss}
            className="flex-shrink-0 w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
          >
            <X className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>

        {/* Action bar */}
        <div className="flex border-t border-slate-100 dark:border-slate-700/50">
          <button
            onClick={onDismiss}
            className="flex-1 py-2.5 text-[0.8rem] font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
          >
            Dismiss
          </button>
          <div className="w-px bg-slate-100 dark:bg-slate-700/50" />
          <button
            onClick={onRemove}
            className="flex-1 py-2.5 text-[0.8rem] font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove Item
          </button>
        </div>
      </div>
    </div>
  );
}
