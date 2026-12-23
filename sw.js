// Zorgt dat Haas ook zonder internet opent. Met internet krijg je altijd de nieuwste versie.
const KAST = 'haas-6';
const LIJST = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/anybody.woff2', 'fonts/onest.woff2', 'icons/icoon.svg', 'icons/icoon-180.png', 'icons/icoon-192.png', 'icons/icoon-512.png', 'icons/icoon-512-rand.png',
  ...['advies', 'aiplan', 'app', 'bijsturen', 'datum', 'delen', 'figuur', 'formaat', 'horloge', 'html', 'kern', 'klassement', 'kracht', 'looptimer', 'mannetje', 'naam', 'oefeningen', 'opslag', 'plan', 'reeks', 'schema', 'tempo', 'training', 'voorbeeld', 'wedstrijd', 'weten'].map((x) => `js/${x}.js`),
  'lib/three.js', ...['bewegen', 'model', 'podium', 'pop', 'popmodel', 'stof', 'studio', 'wezen'].map((x) => `js/drie/${x}.js`),
  ...['drempels', 'fit', 'lees', 'ruw', 'xml', 'zip'].map((x) => `js/lezen/${x}.js`),
  ...['cijfers', 'jij', 'lopen', 'meer', 'plan', 'schema', 'vandaag', 'vrienden', 'wedstrijd', 'welkom'].map((x) => `js/schermen/${x}.js`)];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(KAST).then((k) => k.addAll(LIJST.map((x) => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((x) => x.startsWith('haas-') && x !== KAST).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const { request: v } = e;
  if (v.method !== 'GET' || new URL(v.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const kast = await caches.open(KAST);
    try {
      const a = await fetch(v);
      if (a.ok) e.waitUntil(kast.put(v, a.clone()).catch(() => {}));
      return a;
    } catch (fout) {
      const oud = await kast.match(v, { ignoreSearch: true }) ?? (v.mode === 'navigate' ? await kast.match('index.html') : null);
      if (oud) return oud;
      throw fout;
    }
  })());
});
