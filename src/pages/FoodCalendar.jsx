import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  isSameDay,
  startOfMonth,
  subMonths,
  differenceInDays,
  isSameMonth,
} from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { store } from '@/api/store';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import BottomNav from '@/components/home/BottomNav';

const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function expiryTone(daysLeft) {
  if (daysLeft <= 2) return 'bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400';
  if (daysLeft <= 7) return 'bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400';
  return 'bg-green-100 text-green-600 dark:bg-green-500/15 dark:text-green-400';
}

export default function FoodCalendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const { data: items = [] } = useQuery({
    queryKey: ['fridgeItems'],
    queryFn: () => store.entities.FridgeItem.list(),
  });

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const leadingBlankDays = Array(monthStart.getDay()).fill(null);
  const today = new Date();

  useEffect(() => {
    if (!isSameMonth(selectedDate, currentMonth)) {
      setSelectedDate(startOfMonth(currentMonth));
    }
  }, [currentMonth, selectedDate]);

  const expiringItems = useMemo(() => {
    return items
      .filter((item) => item.expiry_date)
      .map((item) => ({
        ...item,
        daysLeft: differenceInDays(new Date(item.expiry_date), today),
      }))
      .filter((item) => item.daysLeft >= 0 && item.daysLeft <= 7)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [items]);

  const countForDate = (date) =>
    items.filter((item) => item.expiry_date && isSameDay(new Date(item.expiry_date), date)).length;

  const itemsForSelectedDate = useMemo(() => {
    return items
      .filter((item) => item.expiry_date && isSameDay(new Date(item.expiry_date), selectedDate))
      .map((item) => ({
        ...item,
        daysLeft: differenceInDays(new Date(item.expiry_date), today),
      }));
  }, [items, selectedDate]);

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
            Calendar
          </h1>
        </div>

        <div className="mb-4 rounded-2xl border border-slate-200/60 bg-white p-5 shadow-sm dark:bg-slate-800 dark:border-slate-700/50">
          <div className="mb-4 flex items-center justify-between">
            <button type="button" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700 transition">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{format(currentMonth, 'MMMM yyyy')}</h2>
            <button type="button" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700 transition">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="mb-3 grid grid-cols-7 gap-y-1 text-center text-[11px] font-semibold text-slate-400 dark:text-slate-500">
            {weekdayLabels.map((day) => (
              <div key={day}>{day}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1.5 text-center">
            {leadingBlankDays.map((_, index) => (
              <div key={`blank-${index}`} />
            ))}
            {calendarDays.map((day) => {
              const itemCount = countForDate(day);
              const isToday = isSameDay(day, today);
              const isSelected = isSameDay(day, selectedDate);
              const hasAlert = itemCount > 0;

              return (
                <div key={day.toISOString()} className="relative flex justify-center">
                  <button
                    type="button"
                    onClick={() => setSelectedDate(day)}
                    className={[
                      'flex h-9 w-9 items-center justify-center rounded-xl text-sm font-medium transition',
                      isSelected ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700',
                      hasAlert && !isSelected ? 'font-bold text-red-500 dark:text-red-400' : '',
                      isToday && !isSelected ? 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white' : '',
                    ].join(' ')}
                  >
                    {format(day, 'd')}
                  </button>
                  {hasAlert && (
                    <span className="absolute right-0.5 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                      {itemCount}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mb-4 rounded-2xl border border-slate-200/60 bg-white p-5 shadow-sm dark:bg-slate-800 dark:border-slate-700/50">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Selected Day</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500">{format(selectedDate, 'EEEE, MMMM d')}</p>
            </div>
            <div className="rounded-lg bg-blue-50 dark:bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
              {itemsForSelectedDate.length} item{itemsForSelectedDate.length === 1 ? '' : 's'}
            </div>
          </div>

          <div className="space-y-2">
            {itemsForSelectedDate.length === 0 ? (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-700/50 px-4 py-3 text-sm text-slate-500 dark:text-slate-400">No items expire on this day</div>
            ) : (
              itemsForSelectedDate.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-700/50 px-4 py-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-800 dark:text-white">{item.name}</div>
                    <div className="text-xs text-slate-400 dark:text-slate-500">
                      {item.quantity} {item.unit}
                    </div>
                  </div>
                  <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${expiryTone(item.daysLeft)}`}>
                    {item.daysLeft <= 0 ? 'Today' : `${item.daysLeft}d`}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/60 bg-white p-5 shadow-sm dark:bg-slate-800 dark:border-slate-700/50">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Expiring Soon</h3>
          </div>

          <div className="space-y-2">
            {expiringItems.length === 0 ? (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-700/50 px-4 py-3 text-sm text-slate-500 dark:text-slate-400">No items expiring soon</div>
            ) : (
              expiringItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-700/50 px-4 py-3">
                  <span className="text-sm font-semibold text-slate-800 dark:text-white">{item.name}</span>
                  <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${expiryTone(item.daysLeft)}`}>
                    {item.daysLeft}d
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
