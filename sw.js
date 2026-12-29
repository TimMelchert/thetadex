// Thetadex Service Worker
// VERSION muss exakt gleich sein wie in js/config.js (bei jeder Änderung beide hochzählen).
const VERSION = '1.14.11';
const CACHE_NAME = 'thetadex-' + VERSION;

// App-Hülle: alle Dateien, die die App zum Starten braucht. Neue Dateien hier eintragen.
const HUELLE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './js/app.js',
  './js/config.js',
  './js/api.js',
  './js/store.js',
  './js/ui/dom.js',
  './js/views/start.js',
  './js/views/einstellungen.js',
  './js/views/info.js',
  './js/views/nichtgefunden.js',
  './js/views/doener.js',
  './js/views/tracking.js',
  './js/views/tracking-fazit.js',
  './js/views/tracking-zyklus.js',
  './js/views/finanzen.js',
  './js/views/finanzen-auswertung.js',
  './js/views/finanzen-fazit.js',
  './js/views/finanzen-abos.js',
  './js/views/finanzen-preise.js',
  './js/views/finanzen-sms.js',
  './js/views/finanzen-einstellungen.js',
  './js/views/besitz.js',
  './js/views/einkauf.js',
  './js/views/uni.js',
  './js/views/uni-kalender.js',
  './js/views/dsa.js',
  './js/views/karte.js',
  './js/views/visitenkarte.js',
  './js/views/herbarium.js',
  './js/views/bucketlist.js',
  './js/views/packlisten.js',
  './js/views/traumtagebuch.js',
  './js/views/urlaube.js',
  './js/views/amrum.js',
  './js/views/amrum-familie.js',
  './icons/karten/amrum.json',
  './js/ui/laender.js',
  './js/views/projekte.js',
  './js/views/bingo.js',
  './js/views/aktivismus.js',
  './icons/social/instagram.svg',
  './icons/social/linkedin.svg',
  './icons/social/signal.svg',
  './js/views/dsa-abenteuer.js',
  './js/ui/kalender.js',
  './js/ui/wischen.js',
  './js/ui/auswahl.js',
  './js/ui/overlay.js',
  './js/ui/farben.js',
  './js/ui/aussehen.js',
  './js/ui/bild.js',
  './js/ui/wuerfel.js',
  './js/ui/modell3d.js',
  './vendor/chart.umd.js',
  './vendor/qrcode.js',
  './icons/thetadex-icon.svg',
  './icons/thetadex-karte.svg',
  './icons/w20.svg',
  './icons/rucksack.svg',
  './icons/thetadex-icon-180.png',
  './icons/thetadex-icon-192.png',
  './icons/thetadex-icon-512.png',
  './icons/thetadex-icon-maskable-512.png',
  './icons/einstellungen.svg',
  './icons/reiter/tracking.svg',
  './icons/reiter/finanzen.svg',
  './icons/reiter/dsa.svg',
  './icons/reiter/einkauf.svg',
  './icons/reiter/besitz.svg',
  './icons/reiter/uni.svg',
  './icons/reiter/doener.svg',
  './icons/reiter/visitenkarte.svg',
  './icons/reiter/herbarium.svg',
  './icons/reiter/karteikarten.svg',
  './icons/reiter/bucketlist.svg',
  './icons/reiter/packlisten.svg',
  './icons/reiter/traumtagebuch.svg',
  './icons/reiter/urlaube.svg',
  './icons/kontinente/eu.svg',
  './icons/kontinente/as.svg',
  './icons/kontinente/af.svg',
  './icons/kontinente/na.svg',
  './icons/kontinente/sa.svg',
  './icons/kontinente/oz.svg',
  './icons/kontinente/an.svg',
  // Die Flaggen (icons/flaggen/) und die Karten (icons/karten/) stehen bewusst nicht hier: Der Browser lädt nur die gezeigten.
  './icons/reiter/projekte.svg',
  './icons/reiter/aktivismus.svg',
  './icons/werkzeug.svg',
  './icons/symbole/stift.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(HUELLE.map((u) => new Request(u, { cache: 'reload' })))));
  // cache: 'reload' holt jede Datei frisch vom Server, nicht aus dem Browser-Speicher (sonst alte Dateien bei zwei Versionen kurz hintereinander)
  // Kein skipWaiting hier: Die Seite fragt erst („Jetzt neu laden“).
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('thetadex-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Die Seite schickt diese Nachricht, wenn die Person „Jetzt neu laden“ tippt.
self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

// Nur eigene Dateien aus dem Zwischenspeicher. Anfragen an die Google-Skripte gehen immer ins Netz.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((res) => res || fetch(e.request))
  );
});
