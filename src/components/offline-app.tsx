import { useEffect } from "react";
import { whenSafeToSync } from "@/lib/offline-start";

/** True once a whole version of the game is kept on the phone (the worker writes its number only then). */
async function installed(): Promise<boolean> {
  const meta = await caches.match("/__offline-meta.json", { cacheName: "clash-files" });
  return Boolean(meta && ((await meta.json()) as { version?: string }).version);
}

/**
 * The installed app (owner, 19/10): registers public/sw.js, which keeps every file of the game on the phone so it
 * installs from Chrome like an app and plays without the network. Each start asks it to fetch what changed.
 * Not in the dev server, whose files change on every save.
 */
export function OfflineApp() {
  useEffect(() => {
    if (import.meta.env.DEV || !("serviceWorker" in navigator)) return;
    void whenSafeToSync(installed)
      .then(() => navigator.serviceWorker.register("/sw.js"))
      .then((reg) => (reg.active ?? reg.waiting ?? reg.installing)?.postMessage("sync"))
      .catch(() => undefined);
  }, []);
  return null;
}
