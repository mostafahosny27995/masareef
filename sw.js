/* =========================================================
   مصاريف الشهر — service worker
   يخلي التطبيق يفتح من الشاشة الرئيسية حتى من غير نت.
   ========================================================= */

var VERSION = 'masareef-v36';
var SHELL = [
    './',
    './index.html',
    './styles.css',
    './fonts.css',
    './parser.js',
    './app.js',
    './manifest.json',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon-180.png',
    './icons/favicon-64.png',
    './fonts/plex-400-arabic.woff2',
    './fonts/plex-400-latin.woff2',
    './fonts/plex-500-arabic.woff2',
    './fonts/plex-500-latin.woff2',
    './fonts/plex-600-arabic.woff2',
    './fonts/plex-600-latin.woff2',
    './fonts/plex-700-arabic.woff2',
    './fonts/plex-700-latin.woff2'
];

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(VERSION).then(function (cache) {
            /* cache: 'reload' عشان نتخطى كاش المتصفح وناخد أحدث نسخة من الملفات */
            return Promise.all(SHELL.map(function (path) {
                return fetch(new Request(path, { cache: 'reload' })).then(function (response) {
                    if (!response || !response.ok) return null;
                    return cache.put(path, response);
                }).catch(function () {
                    return null;
                });
            }));
        }).then(function () {
            return self.skipWaiting();
        })
    );
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (key) {
                if (key !== VERSION) return caches.delete(key);
                return null;
            }));
        }).then(function () {
            return self.clients.claim();
        })
    );
});

self.addEventListener('fetch', function (event) {
    var request = event.request;
    if (request.method !== 'GET') return;

    var url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    /* صفحات: نجرب الشبكة الأول عشان التحديثات توصل، ولو مفيش نت نرجع للكاش */
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).then(function (response) {
                var copy = response.clone();
                caches.open(VERSION).then(function (cache) {
                    cache.put('./index.html', copy);
                });
                return response;
            }).catch(function () {
                return caches.match('./index.html').then(function (cached) {
                    return cached || caches.match('./');
                });
            })
        );
        return;
    }

    /* ملفات: الكاش الأول، ولو مش موجود نجيب من الشبكة ونحفظه */
    event.respondWith(
        caches.match(request).then(function (cached) {
            if (cached) return cached;
            return fetch(request).then(function (response) {
                if (response && response.status === 200 && response.type === 'basic') {
                    var copy = response.clone();
                    caches.open(VERSION).then(function (cache) {
                        cache.put(request, copy);
                    });
                }
                return response;
            }).catch(function () {
                return caches.match('./index.html');
            });
        })
    );
});
