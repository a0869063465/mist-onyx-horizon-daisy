import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const s = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const C = await s.ssrLoadModule("/src/lib/catalog.ts");
for (const id of process.argv.slice(2)) { const c = C.monsterCard(id) ?? C.spellCard(id); console.log("##", id, c ? `${c.name}\n${(c.skill ?? c.effect).replace(/\n+/g, " / ")}` : "THIẾU"); }
await s.close();
