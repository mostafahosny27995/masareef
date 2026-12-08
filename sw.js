/* =========================================================
   مصاريف الشهر — service worker
   يخلي التطبيق يفتح من الشاشة الرئيسية حتى من غير نت.
   ========================================================= */

var VERSION = 'masareef-v59';
var SHELL = [
    './',
    './index.html',
    './styles.css',
    './parser.js',
    './app.js',
    './manifest.json',
    './fonts/cairo-arabic.woff2'
];

self.addEventListener('install', function (event) {
    /* أول تثبيت: الملفات دي لسه محمّلة للصفحة، فبناخدها من كاش المتصفح بدل ما ننزّلها تاني.
       تحديث: بنتخطى الكاش عشان نضمن النسخة الجديدة. */
    var firstInstall = !self.registration.active;
    event.waitUntil(
        caches.open(VERSION).then(function (cache) {
            return Promise.all(SHELL.map(function (path) {
                return fetch(new Request(path, { cache: firstInstall ? 'default' : 'reload' })).then(function (response) {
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
            /* no-store: جيت هاب بيحط max-age=600 على الصفحة، فلو جبناها من كاش المتصفح
               ممكن نفضل على نسخة قديمة عشر دقايق بعد كل تحديث */
            fetch(new Request(request, { cache: 'no-store' })).then(function (response) {
                /* بنحفظ في كاش الصفحة الرئيسية لو الصفحة HTML بس،
                   عشان أي تحميل (زي ملف الـ APK) ما يلوّثش نسخة الأوفلاين. */
                var type = (response.headers.get('content-type') || '').toLowerCase();
                if (response.ok && type.indexOf('text/html') !== -1) {
                    var copy = response.clone();
                    caches.open(VERSION).then(function (cache) {
                        cache.put('./index.html', copy);
                    });
                }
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
