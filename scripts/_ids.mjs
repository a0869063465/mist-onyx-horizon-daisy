import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const s = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const C = await s.ssrLoadModule("/src/lib/catalog.ts");
const T = await s.ssrLoadModule("/src/lib/card-tags.ts");
const K = await s.ssrLoadModule("/src/lib/skill-book.ts");
const mon = (id) => C.monsterCard(id), sp = (id) => C.spellCard(id);
const want = process.argv.slice(2);
if (want.length) {
  for (const id of want) {
    const m = mon(id), p = sp(id);
    const c = m ?? p;
    if (!c) { console.log("THIẾU", id); continue; }
    const names = m ? K.skillsOf(id, m.skill).map((r) => r.name) : [];
    const tagged = m ? names.map((n) => (T.taggedFor(c.name, n) ? n : `(${n}:KHÔNG)`)) : [T.taggedSpell(c.name) ? "spell:có" : "spell:KHÔNG"];
    console.log(m ? "M" : "S", id, "|", c.name, "|", m ? `${m.stars}★ ${m.gems}m ${m.atk}/${m.def}/${m.mdef}/${m.hp}` : `${p.gems}m`, "|", tagged.join(", "));
  }
} else {
  console.log("QUÁI:", C.MONSTERS.map((m) => m.id + "=" + m.name).join("; "));
  console.log("PHÉP:", C.SPELLS.map((m) => m.id + "=" + m.name).join("; "));
}
await s.close();
