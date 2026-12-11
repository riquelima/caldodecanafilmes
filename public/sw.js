// Só assets estáticos ficam em cache. Páginas e dados vão sempre à rede:
// HTML velho em cache pode ser capturado na hora de "Adicionar à Tela de
// Início" e o iPhone acaba criando um atalho que abre com a barra do Safari.
const CACHE = "caldo-v5";
const ESTATICOS = [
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
  // sem skipWaiting: a versão nova só assume quando a pessoa tocar em
  // "Recarregar" no aviso (evita misturar HTML novo com JS antigo)
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ESTATICOS)));
});

self.addEventListener("message", (evento) => {
  if (evento.data && evento.data.type === "SKIP_WAITING") self.skipWaiting();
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

  // navegação, RSC e API: rede pura, sem cache
  if (
    pedido.mode === "navigate" ||
    url.pathname.startsWith("/api/") ||
    url.searchParams.has("_rsc")
  ) {
    return;
  }

  if (
    url.pathname.startsWith("/_next/static") ||
    url.pathname.startsWith("/fonts/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icones/") ||
    url.pathname.startsWith("/screenshots/") ||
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
  }
});

/* ---------- notificações push ---------- */

self.addEventListener("push", (evento) => {
  let dados = {};
  try {
    dados = evento.data ? evento.data.json() : {};
  } catch {
    dados = { corpo: evento.data ? evento.data.text() : "" };
  }
  const titulo = dados.titulo || "Caldo de Cana Filmes";
  evento.waitUntil(
    self.registration.showNotification(titulo, {
      body: dados.corpo || "Tem novidade no sistema de propostas.",
      icon: "/icones/icon-192.png",
      badge: "/icones/icon-192.png",
      data: { url: dados.url || "/" },
      vibrate: [80, 40, 80],
    }),
  );
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const url = (evento.notification.data && evento.notification.data.url) || "/";
  evento.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((janelas) => {
      for (const janela of janelas) {
        if (janela.url.startsWith(self.location.origin)) {
          janela.navigate(url);
          return janela.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
