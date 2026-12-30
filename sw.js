// Tiene l'app apribile anche senza segnale: usa la copia salvata e la aggiorna quando c'è rete.
const CACHE = 'piste-madesimo-2';
const PAGINA = 'madesimo.html';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(PAGINA)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('piste-madesimo') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const salvata = await c.match(PAGINA);
    // con la rete prende subito l'ultima versione; se manca o tarda più di 4 secondi usa la copia
    const rete = fetch(e.request).then(r => {
      if (r.ok && e.request.url.includes(PAGINA)) c.put(PAGINA, r.clone());
      return r;
    });
    if (!salvata) return rete;
    e.waitUntil(rete.catch(() => {}));
    const attesa = new Promise(ok => setTimeout(() => ok(salvata.clone()), 4000));
    return Promise.race([rete.catch(() => salvata.clone()), attesa]);
  }));
});
