const CACHE = "caldo-v3";
const ESTATICOS = [
  "/",
  "/assets/marca-caldo.png",
  "/fonts/barlow-condensed-400.woff2",
  "/fonts/barlow-condensed-500.woff2",
  "/fonts/barlow-condensed-600.woff2",
  "/fonts/barlow-condensed-700.woff2",
  "/fonts/source-serif-400.woff2",
  "/fonts/source-serif-400-italic.woff2",
  "/icones/icon-192.png",
  "/icones/icon-512.png",
];

self.addEventListener("install", (evento) => {
  self.skipWaiting();
  evento.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ESTATICOS)),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((chaves) => Promise.all(chaves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET") return;

  const url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return;

  // assets imutáveis: cache primeiro
  if (
    url.pathname.startsWith("/_next/static") ||
    url.pathname.startsWith("/fonts/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icones/") ||
    url.pathname.startsWith("/animacao/")
  ) {
    evento.respondWith(
      caches.match(pedido).then(
        (salvo) =>
          salvo ||
          fetch(pedido).then((resposta) => {
            const copia = resposta.clone();
            caches.open(CACHE).then((cache) => cache.put(pedido, copia));
            return resposta;
          }),
      ),
    );
    return;
  }

  // páginas e dados: rede primeiro, cache de socorro
  evento.respondWith(
    fetch(pedido)
      .then((resposta) => {
        if (resposta.ok) {
          const copia = resposta.clone();
          caches.open(CACHE).then((cache) => cache.put(pedido, copia));
        }
        return resposta;
      })
      .catch(() => caches.match(pedido).then((salvo) => salvo || caches.match("/"))),
  );
});
