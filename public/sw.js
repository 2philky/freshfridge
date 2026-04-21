const CACHE_NAME = 'freshfridge-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// Listen for notification check messages from the app
self.addEventListener('message', (event) => {
  if (event.data?.type === 'CHECK_EXPIRY') {
    const items = event.data.items || [];
    showExpiryNotifications(items);
  }
});

function showExpiryNotifications(items) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const alertDays = 3;
  const expiring = [];

  for (const item of items) {
    if (!item.expiry_date) continue;
    const expiryDate = new Date(item.expiry_date);
    expiryDate.setHours(0, 0, 0, 0);
    const diffMs = expiryDate - today;
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      expiring.push({ name: item.display_name || item.name, msg: 'has expired', urgent: true });
    } else if (diffDays === 0) {
      expiring.push({ name: item.display_name || item.name, msg: 'expires today', urgent: true });
    } else if (diffDays === 1) {
      expiring.push({ name: item.display_name || item.name, msg: 'expires tomorrow', urgent: true });
    } else if (diffDays <= alertDays) {
      expiring.push({ name: item.display_name || item.name, msg: `expires in ${diffDays} days`, urgent: false });
    }
  }

  if (expiring.length === 0) return;

  if (expiring.length === 1) {
    self.registration.showNotification('FreshFridge', {
      body: `${expiring[0].name} ${expiring[0].msg}`,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'expiry-alert',
      renotify: true,
      data: { url: '/fridge' },
    });
  } else {
    const urgent = expiring.filter((e) => e.urgent);
    const body = urgent.length > 0
      ? `${urgent[0].name} ${urgent[0].msg} and ${expiring.length - 1} more`
      : `${expiring.length} items expiring soon`;

    self.registration.showNotification('FreshFridge', {
      body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'expiry-alert',
      renotify: true,
      data: { url: '/fridge' },
    });
  }
}

// Handle notification click — open the app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes(self.location.origin)) {
          client.focus();
          client.navigate(url);
          return;
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
