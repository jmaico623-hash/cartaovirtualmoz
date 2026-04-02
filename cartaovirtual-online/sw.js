// ═══════════════════════════════════════════════════
// CARTAMOZ - SERVICE WORKER (PWA)
// ═══════════════════════════════════════════════════

const CACHE_NAME = 'cartamoz-v1';
const STATIC_ASSETS = [
  '/CartaMoz.html',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap'
];

// ═══════════════ INSTALL ═══════════════
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[CartaMoz] Cache instalado');
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

// ═══════════════ ACTIVATE ═══════════════
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[CartaMoz] Cache antigo eliminado:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// ═══════════════ FETCH ═══════════════
self.addEventListener('fetch', (event) => {
  // Ignorar requisições de outros origens
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  // Estratégia: Network First para API, Cache First para estáticos
  if (event.request.url.includes('supabase.co')) {
    // API requests - network first
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Clonar resposta para cache
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
          return response;
        })
        .catch(() => {
          // Fallback para cache se offline
          return caches.match(event.request);
        })
    );
  } else if (event.request.mode === 'navigate') {
    // Navegação HTML
    event.respondWith(
      caches.match('/CartaMoz.html').then((cachedResponse) => {
        return cachedResponse || fetch(event.request);
      })
    );
  } else {
    // Recursos estáticos - cache first
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        return cachedResponse || fetch(event.request);
      })
    );
  }
});

// ═══════════════ PUSH NOTIFICATIONS ═══════════════
self.addEventListener('push', (event) => {
  const data = event.data?.json() || {};
  
  const options = {
    body: data.body || 'Nova notificação do CartaMoz',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [100, 50, 100],
    data: {
      url: data.url || '/CartaMoz.html'
    },
    actions: [
      { action: 'open', title: 'Abrir' },
      { action: 'dismiss', title: 'Fechar' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'CartaMoz', options)
  );
});

// ═══════════════ NOTIFICATION CLICK ═══════════════
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'open' || !event.action) {
    event.waitUntil(
      clients.matchAll({ type: 'window' }).then((clientList) => {
        for (const client of clientList) {
          if (client.url === event.notification.data.url && 'focus' in client) {
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(event.notification.data.url);
        }
      })
    );
  }
});

// ═══════════════ BACKGROUND SYNC ═══════════════
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-transactions') {
    event.waitUntil(syncTransactions());
  }
});

async function syncTransactions() {
  // Sincronizar transacções pendentes quando online
  console.log('[CartaMoz] Sincronizando transacções...');
  // Implementação futura
}

// ═══════════════ MENSAGENS DO CLIENT ═══════════════
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'REQUEST_NOTIFICATION_PERMISSION') {
    // Solicitar permissão para notificações
    self.registration.showNotification('CartaMoz', {
      body: 'Activa as notificações para receberes actualizações das tuas transacções!',
      icon: '/icon-192.png'
    });
  }
});

console.log('[CartaMoz] Service Worker inicializado');
