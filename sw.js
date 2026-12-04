const PREFIX = 'fairway-shell:' + self.registration.scope + ':';
const CACHE = PREFIX + '4.4.0-copperleaf-test-1';
const scope = new URL(self.registration.scope);
const url = path => new URL(path, scope).href;
const INDEX = 'course-packs/index.json';
const SHELL = [
  './', 'index.html', 'APPROVED_COURSES.json', INDEX, 'course-packs/context.json', 'course-packs/scorecards.json',
  'golf-core.js?v=4.2.6-dev', 'hole-view.js?v=4.2.6-dev', 'play.css?v=4.2.6-dev',
  'assets/turf-grain.png', 'assets/fairway-detail.png', 'assets/sand-grain.png', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css',
  'copperleaf-import.js?v=4.4.0-copperleaf', 'manifest.webmanifest', 'icon.svg', 'recaps.js?v=4.4.0'
];
const packPath = file => /^(?:kloof|(?:node|way|relation)-\d+|layout-[a-z0-9]+(?:-[a-z0-9]+)*)\.json$/.test(file);

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  try {
    await cache.addAll(SHELL.map(path => new Request(url(path), { cache: 'reload' })));
    const index = await (await cache.match(url(INDEX))).json();
    const approved = await (await cache.match(url('APPROVED_COURSES.json'))).json();
    const ids = new Set(approved.regions.flatMap(region => region.layouts.map(layout => layout.id)));
    const layouts = Object.entries(index.layouts || {});
    if (index.version !== 1 || !layouts.some(([id]) => id === 'kloof') ||
        layouts.some(([id, entry]) => !ids.has(id) || !packPath(entry.file))) {
      throw Error('Invalid bundled course catalogue');
    }
    const files = new Set(layouts.map(([, entry]) => entry.file));
    await cache.addAll([...files].map(file => new Request(url('course-packs/' + file), { cache: 'reload' })));
    await self.skipWaiting();
  } catch (error) {
    await caches.delete(CACHE);
    throw error;
  }
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  const requestURL = new URL(request.url);
  if (request.method !== 'GET' || requestURL.origin !== scope.origin ||
      !requestURL.pathname.startsWith(scope.pathname)) return;
  const relative = requestURL.pathname.slice(scope.pathname.length);
  const rootNavigation = request.mode === 'navigate' && (relative === '' || relative === 'index.html');
  const managed = SHELL.some(path => new URL(path, scope).pathname === requestURL.pathname) ||
    (relative.startsWith('course-packs/') && packPath(relative.slice('course-packs/'.length)));
  if (!rootNavigation && !managed) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (rootNavigation) return await cache.match(url('index.html')) || fetch(request);
    return await cache.match(request) || fetch(request);
  })());
});
