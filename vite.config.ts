import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import type { Plugin } from "vite";
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
// @ts-expect-error JS plugin alongside the TS vite config
import { grokPwaPlugin } from "./scripts/grok-pwa-plugin.mjs";
// @ts-expect-error JS plugin alongside the TS vite config
import { appEnvPlugin } from "./scripts/app-env-plugin.mjs";
import { isMigrationFile } from "./scripts/migration-plan.mjs";
// @ts-expect-error JS plugin alongside the TS vite config
import { webPlayPlugin } from "./scripts/apk/web-play-plugin.mjs";

/** The files `src/lib/db.ts` globs — same directory, same non-recursive scope. */
function hasGlobbedMigrations(root: string): boolean {
  try {
    return readdirSync(join(root, "migrations")).some(isMigrationFile);
  } catch {
    return false;
  }
}

/**
 * Finish PGLite bootstrap during dev-server setup (before traffic). Vite awaits
 * async `configureServer` hooks. Production: `src/lib/db` kicks `ensureDbReady`
 * on import.
 *
 * Vite awaiting the hook puts this on time-to-first-render, so an app with no
 * migrations — no schema to apply — skips it entirely rather than paying for a
 * PGLite instance it never queries.
 */
function fieldChipPlugin(): Plugin {
  return {
    name: "field-chips",
    buildStart() {
      const result = spawnSync(process.execPath, ["--test", "scripts/check-field-chips.test.mjs"], {
        cwd: process.cwd(),
        stdio: "inherit",
      });
      if (result.status !== 0) throw new Error("Thiếu nút skill trên sân");
    },
  };
}

function stampCardsPlugin(): Plugin {
  let running = false;
  const run = () => {
    if (running) return;
    running = true;
    const result = spawnSync(process.execPath, ["--experimental-strip-types", "--import", "/tmp/alias-register.mjs", "scripts/stamp-cards.ts"], {
      cwd: process.cwd(),
      stdio: "inherit",
    });
    running = false;
    if (result.status !== 0) console.error("stamp-cards failed");
  };
  return {
    name: "stamp-cards",
    buildStart: run,
    watchChange(file) {
      if (file.replaceAll("\\", "/").endsWith("src/lib/catalog.ts")) run();
    },
  };
}

/** Public files the installed app does not keep on the phone: the old light-pack zip and the platform's own files. */
const OFFLINE_SKIP = [/^clash-lite\.zip$/, /^__grok\//, /^sw\.js$/, /^offline-files\.json$/, /^og\.jpg$/, /^x-banner\.jpg$/];

function publicFiles(dir: string, root = dir): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return publicFiles(path, root);
    return [relative(root, path).replaceAll("\\", "/")];
  });
}

/**
 * The installed app (owner, 19/10: download the game once with all its files, like a Play Store app): on a build,
 * writes offline-files.json, every file the game needs (the public folder and the built scripts and styles) with a
 * short content hash, so public/sw.js can keep them all on the phone and fetch only what changed in a new version.
 */
function offlineFilesPlugin(): Plugin {
  return {
    name: "clash:offline-files",
    apply: "build",
    generateBundle(_options, bundle) {
      if (this.environment?.name && this.environment.name !== "client") return;
      const hash = (data: Uint8Array | string) => createHash("sha1").update(data).digest("hex").slice(0, 12);
      const files: Record<string, string> = {};
      const root = join(process.cwd(), "public");
      for (const file of publicFiles(root)) {
        if (OFFLINE_SKIP.some((skip) => skip.test(file))) continue;
        files[`/${file}`] = hash(readFileSync(join(root, file)));
      }
      for (const item of Object.values(bundle)) {
        if (!item.fileName.startsWith("assets/")) continue;
        files[`/${item.fileName}`] = hash(item.type === "chunk" ? item.code : item.source);
      }
      const version = hash(JSON.stringify(files));
      this.emitFile({ type: "asset", fileName: "offline-files.json", source: JSON.stringify({ version, files }) });
    },
  };
}

function pgliteBootstrapPlugin(): Plugin {
  return {
    name: "app-builder:pglite-bootstrap",
    apply: "serve",
    async configureServer(server) {
      if (!hasGlobbedMigrations(server.config.root)) return;
      try {
        const mod = (await server.ssrLoadModule("/src/lib/db.ts")) as {
          ensureDbReady?: () => Promise<void>;
        };
        if (typeof mod.ensureDbReady === "function") {
          await mod.ensureDbReady();
        }
      } catch (err) {
        console.error("[app-builder] DB bootstrap failed:", err);
        throw err;
      }
    },
  };
}

/**
 * Live-preview OAuth popup — handled HERE so the agent never has to create a
 * `/auth/popup` route (and cannot break it by scaffolding a React page that
 * paints the full app shell in the popup).
 *
 * `signIn` (client.ts) opens `/auth/popup?providerId=…` in a top-level window.
 * This middleware runs before TanStack Start, calls `handleAuthPopupRequest`,
 * and returns the 302 / completion HTML. Deployed apps do not use the popup
 * (full-page OAuth redirect), so `apply: "serve"` is enough.
 */
function authPopupPlugin(): Plugin {
  return {
    name: "app-builder:auth-popup",
    apply: "serve",
    configureServer(server) {
      // Register immediately (not in a returned post-hook) so we run BEFORE
      // TanStack Start / the SPA HTML fallback. A model-authored
      // `src/routes/auth/popup.tsx` React page must never win this path.
      server.middlewares.use(async (req, res, next) => {
        try {
          const rawUrl = req.url ?? "";
          const pathOnly = rawUrl.split("?", 1)[0] ?? "";
          if (pathOnly !== "/auth/popup") {
            next();
            return;
          }
          if ((req.method ?? "GET").toUpperCase() !== "GET") {
            res.statusCode = 405;
            res.setHeader("content-type", "text/plain; charset=utf-8");
            res.end("Method Not Allowed");
            return;
          }

          const host = String(
            req.headers["x-forwarded-host"] ?? req.headers.host ?? "localhost:8080",
          );
          const proto = String(
            req.headers["x-forwarded-proto"] ??
              ((req.socket as { encrypted?: boolean } | undefined)?.encrypted ? "https" : "http"),
          );
          const requestHeaders = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (value === undefined) continue;
            if (Array.isArray(value)) {
              for (const v of value) requestHeaders.append(key, v);
            } else {
              requestHeaders.set(key, value);
            }
          }
          // Ensure Host is the public preview host so Better Auth's dynamic
          // baseURL / redirect_uri match the popup origin.
          if (!requestHeaders.has("host")) requestHeaders.set("host", host);

          const request = new Request(`${proto}://${host}${rawUrl}`, {
            method: "GET",
            headers: requestHeaders,
          });

          const mod = (await server.ssrLoadModule("/src/lib/auth/popup.server.ts")) as {
            handleAuthPopupRequest: (req: Request) => Promise<Response>;
          };
          const response = await mod.handleAuthPopupRequest(request);

          res.statusCode = response.status;
          // Preserve multiple Set-Cookie headers (OAuth state + session).
          const setCookies =
            typeof response.headers.getSetCookie === "function"
              ? response.headers.getSetCookie()
              : [];
          response.headers.forEach((value, key) => {
            if (key.toLowerCase() === "set-cookie") return;
            res.setHeader(key, value);
          });
          for (const cookie of setCookies) {
            res.appendHeader("set-cookie", cookie);
          }
          const body = Buffer.from(await response.arrayBuffer());
          res.end(body);
        } catch (err) {
          console.error("[app-builder] /auth/popup handler failed:", err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader("content-type", "text/plain; charset=utf-8");
            res.end("auth popup failed");
          }
        }
      });
    },
  };
}

// `0.0.0.0:8080` is the live-preview contract — don't change host/port.
// The dev server starts once `src/router.tsx` and `src/routes/` exist — see
// AGENTS.md § "First scaffold".
export default defineConfig(({ command, isPreview }) => ({
  // Mã bản đang chạy, ghi vào tệp báo sự cố (chủ game 28/12).
  define: { __BUILD_ID__: JSON.stringify(process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? "dev") },
  server: {
    host: "0.0.0.0",
    port: 8080,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 8081,
    strictPort: true,
  },
  resolve: { tsconfigPaths: true },
  plugins: [
    fieldChipPlugin(),
    stampCardsPlugin(),
    // Cửa /api/apk mượn hàm của play.tsx (module "web:play"); web không dùng.
    webPlayPlugin(),
    pgliteBootstrapPlugin(),
    // Before tanstackStart so /auth/popup never falls through to the SPA.
    authPopupPlugin(),
    // Dev-only /__app-env, read by scripts/check-auth-invariant.mjs.
    appEnvPlugin(),
    // PWA head + ?install=1 tutorial page; runs before Start/Nitro.
    grokPwaPlugin(),
    tailwindcss(),
    offlineFilesPlugin(),
    tanstackStart(),
    ...(command === "build" || isPreview
      ? [
          nitro({
            preset: "vercel",
            // Lag online (chủ game 16/11): Neon sits in Singapore, so the function runs there too (default is US iad1).
            vercel: { functions: { regions: ["sin1"] } },
            // Auto-registers server/middleware/* (the PWA install page +
            // manifest + head-tag middleware). Nitro v3 defaults serverDir to
            // false, so removing this silently unwires /?install=1 on deploys.
            serverDir: "./server",
          }),
        ]
      : []),
    viteReact(),
  ],
}));
