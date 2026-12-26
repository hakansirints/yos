const SURUM = 'yos-pages-faz-6-v1';
const sayfalar = ['/yos/', '/yos/konular/', '/yos/soru-coz/', '/yos/yol-haritasi/', '/yos/cikmis-sorular/',
  '/yos/denemeler/', '/yos/tekrar/', '/yos/sozlu/', '/yos/ilerleme/', '/yos/defterim/', '/yos/yedekleme/'];
const temel = ['/yos/manifest.webmanifest','/yos/isaret.svg','/yos/veri/ozet.json','/yos/veri/arsiv.json','/yos/veri/tekrar.json',
  ...['ozgun-1','ozgun-2','ozgun-3','2020','2021','2022','2023','2024','2025-1000','2025-1400'].map(id => '/yos/veri/' + id + '.json'),
  '/yos/soru-gorselleri/2023/56.png',
  ...['sourceserif4','schibstedgrotesk'].flatMap(aile => ['latin','latin-ext'].map(kume => '/yos/fontlar/' + aile + '-' + kume + '.woff2')),
];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SURUM);
    const dosyalar = new Set(temel);
    const ozet = await fetch('/yos/veri/ozet.json');
    if (!ozet.ok) throw new Error('Ders dizini yüklenemedi.');
    const { dersYollari } = await ozet.json();
    for (const yol of [...sayfalar, ...dersYollari]) {
      const yanit = await fetch(yol);
      if (!yanit.ok) throw new Error('Eksik çevrimdışı ekran ' + yol);
      await cache.put(yol,yanit.clone());
      const html = await yanit.text();
      for (const eslesme of html.matchAll(/(?:src|href)="(\/yos\/_astro\/[^"]+)"/g)) dosyalar.add(eslesme[1]);
    }
    for (const yol of dosyalar) {
      const yanit = await fetch(yol);
      if (!yanit.ok) throw new Error('Eksik çevrimdışı kaynak ' + yol);
      await cache.put(yol,yanit.clone());
      if (yol.startsWith('/yos/_astro/') && yol.endsWith('.js')) {
        const kod = await yanit.text();
        for (const eslesme of kod.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["'](\.\/[^"']+\.js)["']/g)) {
          dosyalar.add(new URL(eslesme[1], self.location.origin + yol).pathname);
        }
      }
      if (yol.startsWith('/yos/veri/') && yol !== '/yos/veri/ozet.json' && yol !== '/yos/veri/tekrar.json') {
        for (const soru of await yanit.json()) if (soru.görselGerekli) dosyalar.add('/yos/' + soru.görsel.replace('soru-gorselleri/', 'kitapcik/'));
      }
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const eski = (await caches.keys()).filter(id => id.startsWith('yos-pages-') && id !== SURUM);
    await Promise.all(eski.map(id => caches.delete(id)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.method !== 'GET' || url.pathname === '/yos/cevrimdisi.js') return;
  event.respondWith((async () => {
    const cache = await caches.open(SURUM);
    const anahtar = request.mode === 'navigate' ? url.pathname : url.href;
    if (url.pathname.startsWith('/yos/_astro/')) {
      const kayit = await cache.match(anahtar,{ ignoreVary: true });
      if (kayit) return kayit;
    }
    try {
      const yanit = await fetch(request);
      if (yanit.ok) await cache.put(anahtar,yanit.clone());
      return yanit;
    } catch {
      return await cache.match(anahtar,{ ignoreVary: true }) ?? new Response('Bu içerik henüz çevrimdışı saklanmadı.',{status:503});
    }
  })());
});
