// Service worker do Gézi (SPEC-09). integrations/service-worker.mjs acrescenta antes deste código
// as constantes CACHE_NAME, CACHE_PREFIX, STROKES_CACHE, STROKES_PATH, PRECACHE e FALLBACK.

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) =>
                name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME && name !== STROKES_CACHE,
            )
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Os arquivos do cache não mudam sem mudar de nome; Vary (Origin no preview, Accept-Encoding no
// GitHub Pages) faria os scripts de módulo, que levam Origin, nunca acharem o que foi pré-carregado.
const MATCH = { ignoreVary: true };

function cacheFor(request) {
  return new URL(request.url).pathname.startsWith(STROKES_PATH) ? STROKES_CACHE : CACHE_NAME;
}

function remember(request, response) {
  if (response.ok && response.type === 'basic') {
    const copy = response.clone();
    caches.open(cacheFor(request)).then((cache) => cache.put(request, copy));
  }
  return response;
}

// Páginas: rede primeiro, para quem está online ver sempre a versão publicada.
function navigate(request) {
  return fetch(request)
    .then((response) => remember(request, response))
    .catch(() =>
      caches
        .match(request, { ...MATCH, ignoreSearch: true })
        .then((cached) => cached ?? caches.match(FALLBACK, MATCH)),
    );
}

// Arquivos com hash, fontes e PDFs: cache primeiro.
function asset(request) {
  return caches
    .match(request, MATCH)
    .then((cached) => cached ?? fetch(request).then((response) => remember(request, response)));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(request.mode === 'navigate' ? navigate(request) : asset(request));
});
