const CACHE_NAME = 'rick-morty-cache-v1';
const urlsToCache = [
    '/',
    '/index.html',
    '/register.html',
    '/password-recovery.html',
    '/characters.html',
    '/episodes.html',
    '/css/styles.css',
    '/js/api.js',
    '/js/auth.js',
    '/js/characters.js',
    '/js/episodes.js',
    '/js/theme.js'
];

// Instalación del SW y almacenamiento en caché
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(urlsToCache))
    );
});

// Interceptar peticiones para servir desde caché si no hay red
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Devuelve la respuesta en caché si existe, sino hace la petición a la red
                return response || fetch(event.request);
            })
    );
});