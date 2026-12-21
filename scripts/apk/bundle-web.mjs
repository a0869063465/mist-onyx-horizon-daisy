// The game's files for the Android app (chủ game 21/12): copies the SPA build (vite.apk.config.ts → .output/public)
// into the app's assets, straight from this repository, so the APK plays with no download of its own.
//
// Usage: node scripts/apk/bundle-web.mjs <build folder> <assets folder> [--skip-fonts]
//   e.g. node scripts/apk/bundle-web.mjs .output/public android/app/src/main/assets
//
// - Left out: clash-lite.zip, the platform's own files (__grok, sw.js, offline-files.json, og/x-banner), and the old
//   .jpg/.png originals that sit beside a .webp and that no code names (the code asks for the .webp).
// - _shell.html (the page every route starts from) loses the platform's grok.com script and manifest links.
// - The Google fonts the game asks for are downloaded once here and kept in assets/web/fonts-gf, so the app needs
//   no network for text. WebStore answers fonts.googleapis.com with fonts-gf/fonts.css.
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const skipFonts = process.argv.includes("--skip-fonts");
const [buildDir, outDir] = args;
if (!buildDir || !outDir) {
  console.error("Usage: node scripts/apk/bundle-web.mjs <build folder> <assets folder> [--skip-fonts]");
  process.exit(1);
}
const ORIGIN = "https://clashofthebeasts.vercel.app";
const SKIP = [/^clash-lite\.zip$/, /^__grok\//, /^sw\.js$/, /^offline-files\.json$/, /^og\.jpg$/, /^x-banner\.jpg$/, /^_shell\.html$/];

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else out.push(path);
  }
  return out;
}

// Everything the code can name: source text, to tell an unused .jpg/.png original from one still asked for.
const sourceText = (await Promise.all((await walk("src")).filter((f) => /\.(ts|tsx|css|json)$/.test(f)).map((f) => readFile(f, "utf8")))).join("\n");
// `/ui/spell-frame-${speed}.png` style names: turned into patterns, so a file they can build is kept.
const dynamic = [...sourceText.matchAll(/`([^`\n]*\$\{[^`\n]*\.(?:png|jpe?g)[^`\n]*)`/g)].map(
  (m) => new RegExp("^" + m[1].replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\\?\$\{[^}]*\}/g, ".*").replace(/^\//, "\\/?") + "$"),
);

const names = new Set((await walk(buildDir)).map((f) => relative(buildDir, f).replaceAll("\\", "/")));
const keep = [];
let dropped = 0;
let droppedBytes = 0;
for (const rel of names) {
  const size = (await stat(join(buildDir, rel))).size;
  if (SKIP.some((re) => re.test(rel))) continue;
  const m = rel.match(/^(.*)\.(jpe?g|png)$/i);
  if (m && names.has(`${m[1]}.webp`)) {
    const base = rel.split("/").pop();
    const named = sourceText.includes(`/${rel}`) || sourceText.includes(base) || dynamic.some((re) => re.test(`/${rel}`));
    if (!named) {
      dropped++;
      droppedBytes += size;
      continue;
    }
  }
  keep.push(rel);
}

await rm(outDir, { recursive: true, force: true });
let bytes = 0;
for (const rel of keep) {
  const to = join(outDir, "web", rel);
  await mkdir(dirname(to), { recursive: true });
  await cp(join(buildDir, rel), to);
  bytes += (await stat(to)).size;
}

// The page every route starts from, without the platform's extras.
let shell = await readFile(join(buildDir, "_shell.html"), "utf8");
shell = shell
  .replace(/<script[^>]*src="https:\/\/grok\.com\/[^"]*"[^>]*><\/script>/g, "")
  .replace(/<link[^>]*href="\/__grok\/[^"]*"[^>]*>/g, "");
if (/grok\.com|\/__grok\//.test(shell)) throw new Error("_shell.html still names grok.com or /__grok/");
await writeFile(join(outDir, "web", "_shell.html"), shell);

// Fonts.
let fonts = 0;
if (!skipFonts) {
  const link = shell.match(/href="(https:\/\/fonts\.googleapis\.com\/css2[^"]*)"/);
  if (!link) throw new Error("no Google fonts link in _shell.html");
  const cssUrl = link[1].replaceAll("&amp;", "&");
  // A current browser name, or Google answers with old font formats.
  const headers = { "user-agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36" };
  const get = async (url) => {
    for (let tries = 1; ; tries++) {
      try {
        const res = await fetch(url, { headers });
        if (!res.ok) throw new Error(`${res.status} ${url}`);
        return res;
      } catch (error) {
        if (tries >= 4) throw error;
        await new Promise((done) => setTimeout(done, 1000 * tries));
      }
    }
  };
  let css = await (await get(cssUrl)).text();
  const urls = [...new Set([...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((m) => m[1]))];
  if (!urls.length) throw new Error("the fonts stylesheet names no font files");
  for (const url of urls) {
    const name = `${createHash("sha1").update(url).digest("hex").slice(0, 12)}.woff2`;
    const file = join(outDir, "web", "fonts-gf", name);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, new Uint8Array(await (await get(url)).arrayBuffer()));
    css = css.replaceAll(url, `${ORIGIN}/fonts-gf/${name}`);
    fonts++;
  }
  await writeFile(join(outDir, "web", "fonts-gf", "fonts.css"), css);
}

console.log(
  `${keep.length + 1} files, ${(bytes / 1e6).toFixed(1)} MB; left out ${dropped} duplicate originals (${(droppedBytes / 1e6).toFixed(1)} MB); ${fonts} font files`,
);
