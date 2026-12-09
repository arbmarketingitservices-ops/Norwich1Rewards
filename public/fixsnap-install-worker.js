self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    "OneARBTech needs an internet connection. Reconnect and reopen the app.",
    { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } },
  )));
});
