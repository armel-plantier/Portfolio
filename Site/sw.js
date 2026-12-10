/**
 * Service Worker — Armel Plantier Portfolio
 * Stratégies :
 *   - Network-first pour le HTML et les fichiers régénérés à chaque déploiement
 *     (config.js, doc-dates.js)
 *   - Cache-first pour les autres fichiers du site (CSS, JS, images)
 *   - Stale-while-revalidate pour Google Fonts
 *   - Rien pour les PDF ni les autres domaines : le navigateur s'en charge
 * Incrémenter VERSION à chaque modification de style.css ou des scripts.
 */

const VERSION = 'v1.21.0';
const STATIC_CACHE = `portfolio-static-${VERSION}`;
const RUNTIME_CACHE = `portfolio-runtime-${VERSION}`;

// Ressources pré-cachées à l'installation
const PRECACHE_URLS = [
    '/',
    '/index.html',
    '/style.css',
    '/app.js',
    '/manifest.json',
    '/assets/avatar.png',
    '/404.html'
];

const NETWORK_FIRST_FILES = ['/config.js', '/doc-dates.js'];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then(cache => cache.addAll(PRECACHE_URLS).catch(err => {
                console.warn('[SW] Precache partiel:', err);
            }))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then(names => Promise.all(
                names
                    .filter(n => n !== STATIC_CACHE && n !== RUNTIME_CACHE)
                    .map(n => caches.delete(n))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);

    if (url.origin === self.location.origin) {
        if (url.pathname.endsWith('.pdf')) return;
        if (
            request.mode === 'navigate' ||
            url.pathname === '/' ||
            url.pathname.endsWith('.html') ||
            NETWORK_FIRST_FILES.some(f => url.pathname.endsWith(f))
        ) {
            event.respondWith(networkFirst(request));
        } else {
            event.respondWith(cacheFirst(request));
        }
        return;
    }

    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
        event.respondWith(staleWhileRevalidate(request));
    }
});

async function cacheFirst(request) {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
        const response = await fetch(request);
        if (response && response.status === 200 && response.type !== 'opaque') {
            const cache = await caches.open(STATIC_CACHE);
            cache.put(request, response.clone());
        }
        return response;
    } catch (err) {
        return caches.match('/404.html');
    }
}

async function networkFirst(request) {
    try {
        const response = await fetch(request);
        if (response && response.status === 200) {
            const cache = await caches.open(RUNTIME_CACHE);
            cache.put(request, response.clone());
        }
        return response;
    } catch (err) {
        const cached = await caches.match(request);
        if (cached) return cached;
        // Dernier recours : page d'accueil en cache
        return (await caches.match('/')) || caches.match('/index.html');
    }
}

async function staleWhileRevalidate(request) {
    const cached = await caches.match(request);
    const networkPromise = fetch(request).then(response => {
        if (response && response.status === 200) {
            caches.open(RUNTIME_CACHE).then(cache => cache.put(request, response.clone()));
        }
        return response;
    }).catch(() => cached);
    return cached || networkPromise;
}
