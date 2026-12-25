export async function boot(chromium, opts = {}) {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const c = await b.newContext({ viewport: { width: 424, height: 928 }, ...opts });
  await c.route((u) => !u.host.startsWith("127.0.0.1") || u.pathname.startsWith("/_serverFn"), (r) => r.abort());
  await c.addInitScript(() => {
    localStorage.setItem("clash-account", JSON.stringify({ token: "quay-video-quay-video", username: "quayvideo", playerId: "000001", displayName: "Người chơi", avatar: null }));
    if (!sessionStorage.getItem("clash-mode")) sessionStorage.setItem("clash-mode", "test");
  });
  const p = await c.newPage();
  p.setDefaultNavigationTimeout(120000);
  p.on("pageerror", (e) => console.log("ERR", e.message));
  return { b, c, p };
}
