/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
// Offline-Modus: die App-Dateien werden beim ersten Besuch gecacht. Danach startet die installierte App auch ohne Netz.
// Strategie: App-Dateien (build/static) aus dem Cache, Startseite und sonstige Dateien (Formularvorlage, Rechtliches)
// zuerst aus dem Netz (damit Updates ankommen) mit Cache als Rückfall. Fremde Server (Google) laufen nie über den Cache.
import { build, files, version } from '$service-worker';

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `mehrarbeit-${version}`;

// Basis der App, z. B. „/app“ oder „“ – aus dem Ort des Service Workers abgeleitet (die App läuft unter jedem Pfad)
const base = location.pathname.replace(/\/[^/]*$/, '');
const INDEX = `${base}/index.html`;
// config.json und info.json sollen sich ohne neuen Build ändern lassen: nie vorab cachen
const live = (f: string) => f.endsWith('config.json') || f.endsWith('info.json');
const precache = [...new Set([...build, ...files, INDEX])].filter((f) => !live(f));
const precached = new Set(precache);

sw.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(precache);
      await sw.skipWaiting();
    })()
  );
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await sw.clients.claim();
    })()
  );
});

async function networkFirst(request: Request, fallback?: string): Promise<Response> {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(fallback ?? request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(fallback ?? request);
    if (cached) return cached;
    throw error;
  }
}

sw.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Im Dev-Server gibt es nichts vorzuladen; fremde Server und Nicht-GET-Anfragen nie anfassen
  if (!build.length || request.method !== 'GET' || url.origin !== location.origin) return;

  if (precached.has(url.pathname)) {
    event.respondWith(caches.match(url.pathname).then((hit) => hit ?? fetch(request)));
  } else if (
    request.mode === 'navigate' &&
    (url.pathname === `${base}/` || url.pathname === INDEX)
  ) {
    event.respondWith(networkFirst(request, INDEX));
  } else {
    event.respondWith(networkFirst(request));
  }
});
