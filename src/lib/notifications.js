let swRegistration = null;

export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;

  try {
    swRegistration = await navigator.serviceWorker.register('/sw.js');
    return swRegistration;
  } catch (err) {
    console.error('SW registration failed:', err);
    return null;
  }
}

export function getNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission; // 'default' | 'granted' | 'denied'
}

export async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  const result = await Notification.requestPermission();
  return result;
}

export function sendExpiryNotifications(items) {
  if (getNotificationPermission() !== 'granted') return;

  // If we have a service worker, use it (works even when tab isn't focused)
  if (swRegistration?.active) {
    swRegistration.active.postMessage({
      type: 'CHECK_EXPIRY',
      items: items.map((item) => ({
        name: item.name,
        display_name: item.display_name,
        expiry_date: item.expiry_date,
      })),
    });
    return;
  }

  // Fallback: direct Notification API
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiring = [];
  for (const item of items) {
    if (!item.expiry_date) continue;
    const expiryDate = new Date(item.expiry_date);
    expiryDate.setHours(0, 0, 0, 0);
    const diffDays = Math.round((expiryDate - today) / (1000 * 60 * 60 * 24));

    if (diffDays <= 3) {
      const name = item.display_name || item.name;
      if (diffDays < 0) expiring.push(`${name} has expired`);
      else if (diffDays === 0) expiring.push(`${name} expires today`);
      else if (diffDays === 1) expiring.push(`${name} expires tomorrow`);
      else expiring.push(`${name} expires in ${diffDays} days`);
    }
  }

  if (expiring.length === 0) return;

  new Notification('FreshFridge', {
    body: expiring.length === 1 ? expiring[0] : `${expiring[0]} and ${expiring.length - 1} more`,
    icon: '/icon-192.png',
  });
}

// Throttle: only send once per session
let hasSentThisSession = false;

export function sendExpiryNotificationsOnce(items) {
  if (hasSentThisSession) return;
  hasSentThisSession = true;
  sendExpiryNotifications(items);
}
