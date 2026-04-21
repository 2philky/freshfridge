import React, { useState, useEffect } from 'react';
import { Bell, AlertTriangle, Moon, Globe, Trash2 } from 'lucide-react';
import BottomNav from '@/components/home/BottomNav';
import { useDarkMode } from '@/components/DarkModeProvider';
import { useLanguage } from '@/components/LanguageProvider';
import { store } from '@/api/store';
import { getNotificationPermission, requestNotificationPermission } from '@/lib/notifications';
import { toast } from 'sonner';

const alertOptions = [
  { value: '1', label: '1 day before' },
  { value: '2', label: '2 days before' },
  { value: '3', label: '3 days before' },
  { value: '5', label: '5 days before' },
  { value: '7', label: '7 days before' },
];

function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  });

  const updateValue = (nextValue) => {
    setValue(nextValue);
    localStorage.setItem(key, JSON.stringify(nextValue));
  };

  return [value, updateValue];
}

function SectionTitle({ children }) {
  return (
    <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
      {children}
    </h2>
  );
}

function SettingCard({ children }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/60 bg-white shadow-sm dark:bg-slate-800 dark:border-slate-700/50">
      {children}
    </div>
  );
}

function IconWrap({ children, tone = 'blue' }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-500 dark:bg-blue-500/10 dark:text-blue-400',
    slate: 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400',
    red: 'bg-red-50 text-red-400 dark:bg-red-500/10 dark:text-red-400',
    green: 'bg-green-50 text-green-500 dark:bg-green-500/10 dark:text-green-400',
  };

  return (
    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange, disabled }) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      className={`relative h-7 w-11 rounded-full transition ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${checked ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-600'}`}
    >
      <span
        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition ${checked ? 'left-5' : 'left-1'}`}
      />
    </button>
  );
}

function Row({ icon, title, subtitle, control, tone = 'blue', isLast = false }) {
  return (
    <div className={`flex items-center gap-4 px-4 py-3.5 ${isLast ? '' : 'border-b border-slate-100 dark:border-slate-700/50'}`}>
      <IconWrap tone={tone}>{icon}</IconWrap>
      <div className="min-w-0 flex-1">
        <div className="text-[0.95rem] font-semibold text-slate-800 dark:text-white">{title}</div>
        {subtitle && <div className="text-sm leading-snug text-slate-400 dark:text-slate-500">{subtitle}</div>}
      </div>
      <div>{control}</div>
    </div>
  );
}

export default function Settings() {
  const { isDarkMode, toggleDarkMode } = useDarkMode();
  const { language, setLanguage } = useLanguage();
  const [pushNotifications, setPushNotifications] = useStoredState('notif_enabled', true);
  const [expiryAlerts, setExpiryAlerts] = useStoredState('notif_expiry', true);
  const [expiryDays, setExpiryDays] = useStoredState('notif_expiry_days', '3');
  const [isClearing, setIsClearing] = useState(false);
  const [notifPermission, setNotifPermission] = useState('default');

  useEffect(() => {
    setNotifPermission(getNotificationPermission());
  }, []);

  async function handlePushToggle(enabled) {
    if (enabled && notifPermission !== 'granted') {
      const result = await requestNotificationPermission();
      setNotifPermission(result);
      if (result === 'denied') {
        toast.error('Notifications blocked — enable in browser settings');
        return;
      }
      if (result === 'granted') {
        toast.success('Notifications enabled!');
      }
    }
    setPushNotifications(enabled);
  }

  const clearFridge = async () => {
    setIsClearing(true);
    await store.entities.FridgeItem.clear();
    setTimeout(() => setIsClearing(false), 300);
  };

  const selectClasses = 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-slate-200';
  const notifBlocked = notifPermission === 'denied';
  const notifUnsupported = notifPermission === 'unsupported';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="mx-auto max-w-md px-5 pb-28 pt-8 space-y-7">
        <div>
          <SectionTitle>Notifications</SectionTitle>
          <SettingCard>
            <Row
              icon={<Bell className="h-5 w-5" />}
              title="Push Notifications"
              subtitle={
                notifUnsupported
                  ? 'Not supported in this browser'
                  : notifBlocked
                    ? 'Blocked — enable in browser settings'
                    : notifPermission === 'granted'
                      ? 'Enabled'
                      : 'Tap to enable'
              }
              control={
                <Toggle
                  checked={pushNotifications && notifPermission === 'granted'}
                  onChange={handlePushToggle}
                  disabled={notifBlocked || notifUnsupported}
                />
              }
            />
            <Row
              icon={<AlertTriangle className="h-5 w-5" />}
              title="Expiry Alerts"
              subtitle="Remind before items expire"
              control={<Toggle checked={expiryAlerts} onChange={setExpiryAlerts} />}
            />
            <Row
              icon={<Bell className="h-5 w-5" />}
              tone="slate"
              title="Alert Timing"
              subtitle="How early to notify you"
              isLast
              control={
                <select
                  value={expiryDays}
                  onChange={(event) => setExpiryDays(event.target.value)}
                  className={selectClasses}
                >
                  {alertOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              }
            />
          </SettingCard>
        </div>

        <div>
          <SectionTitle>Appearance</SectionTitle>
          <SettingCard>
            <Row
              icon={<Moon className="h-5 w-5" />}
              tone="slate"
              title="Dark Mode"
              subtitle="Switch to dark theme"
              control={<Toggle checked={isDarkMode} onChange={toggleDarkMode} />}
            />
            <Row
              icon={<Globe className="h-5 w-5" />}
              title="Language"
              isLast
              control={
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                  className={selectClasses}
                >
                  <option value="en">English</option>
                  <option value="es">Espanol</option>
                  <option value="fr">Francais</option>
                  <option value="de">Deutsch</option>
                  <option value="it">Italiano</option>
                  <option value="pt">Portugues</option>
                  <option value="ar">Arabic</option>
                  <option value="zh">Chinese</option>
                </select>
              }
            />
          </SettingCard>
        </div>

        <div>
          <SectionTitle>Data &amp; Storage</SectionTitle>
          <SettingCard>
            <Row
              icon={<Trash2 className="h-5 w-5" />}
              tone="red"
              title="Clear Fridge Data"
              subtitle="Remove all items from your fridge"
              isLast
              control={
                <button
                  type="button"
                  onClick={clearFridge}
                  className="rounded-xl border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-500 transition hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10"
                >
                  {isClearing ? 'Clearing...' : 'Clear'}
                </button>
              }
            />
          </SettingCard>
        </div>

      </div>
      <BottomNav />
    </div>
  );
}
