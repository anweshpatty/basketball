const CACHE_NAME = 'hoops-swipe-26-v1';
const LOCAL_ASSETS = [
'./',
'./index.html',
'./styles.css',
'./manifest.json',
'./icon.svg',
'./js/main.js',
'./js/scene.js',
'./js/audio.js'
];
const EXTERNAL_ASSETS = [
'https://cdn.tailwindcss.com',
'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
'https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js'
];
// Install event: pre-cache local shell and core CDN libraries
self.addEventListener('install', (event) => {
event.waitUntil(
caches.open(CACHE_NAME).then(async (cache) => {
await cache.addAll(LOCAL_ASSETS);
for (const url of EXTERNAL_ASSETS) {
try {
await cache.add(url);
} catch (err) {
console.warn('Skipped external asset pre-cache:', url);
}
}
})
);
self.skipWaiting();
});
// Activate event: clean up old caches
self.addEventListener('activate', (event) => {
event.waitUntil(
caches.keys().then((keys) =>
Promise.all(
keys.map((key) => {
if (key !== CACHE_NAME) {
return caches.delete(key);
}
})
)
)
);
self.clients.claim();
});
// Fetch event: Cache-first with network fallback and dynamic caching
self.addEventListener('fetch', (event) => {
if (event.request.method !== 'GET') return;
event.respondWith(
caches.match(event.request).then((cachedResponse) => {
if (cachedResponse) {
return cachedResponse;
}
return fetch(event.request)
.then((networkResponse) => {
if (!networkResponse || networkResponse.status !== 200) {
return networkResponse;
}
const responseToCache = networkResponse.clone();
caches.open(CACHE_NAME).then((cache) => {
cache.put(event.request, responseToCache);
});
return networkResponse;
})
.catch(() => caches.match('./index.html'));
})
);
});
