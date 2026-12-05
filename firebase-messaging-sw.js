function showPushNotification(data) {
  const notice = self.registration.showNotification(data.title || "シフト・希望休", {
    body: data.body || "",
    icon: "./icon-192.png",
    data: { url: data.url === "./kanri.html" ? "./kanri.html" : "./" }
  });
  const count = Number(data.badge);
  const nav = self.navigator;
  const badge = Promise.resolve().then(() => {
    if (count === 0 && nav.clearAppBadge) return nav.clearAppBadge();
    if (Number.isInteger(count) && count > 0 && nav.setAppBadge) return nav.setAppBadge(count);
  }).catch(() => {});
  return Promise.all([notice, badge]);
}

self.addEventListener("notificationclick", (event) => {
  const data = event.notification.data;
  if (!data || !["./", "./kanri.html"].includes(data.url)) return;
  event.stopImmediatePropagation();
  event.notification.close();
  event.waitUntil((async () => {
    const base = self.registration.scope;
    const url = new URL(data.url, base).href;
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => {
      const current = new URL(client.url);
      current.search = "";
      current.hash = "";
      return current.href === url || (data.url === "./" && current.href === new URL("index.html", base).href);
    });
    return existing ? existing.focus() : self.clients.openWindow(url);
  })());
});

self.window = self;
try { importScripts("./firebase-config.js"); } finally { delete self.window; }

if (self.FIREBASE_VAPID_KEY && Object.values(self.FIREBASE_CONFIG).every(Boolean)) {
  // 画面が開いていても、push イベントの中で通知を表示する。
  self.addEventListener("push", (event) => {
    let payload;
    try { payload = event.data.json(); } catch (_) { return; }
    if (!payload?.data?.title) return;
    event.stopImmediatePropagation();
    event.waitUntil(showPushNotification(payload.data));
  });
  importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js");
  firebase.initializeApp(self.FIREBASE_CONFIG);
  firebase.messaging().onBackgroundMessage((payload) => showPushNotification(payload.data || {}));
}