// Cửa APK: lấy NGUYÊN VĂN các hàm / hằng cấp ngoài cùng của src/routes/play.tsx (bản web không export) thành module
// "web:play", để điều kiện, chữ, thứ tự của bảng hỏi đúng bằng web. Không chép tay, không sửa play.tsx.
// Tương tự "web:menu" từ src/components/game/match-menu.tsx (Lịch sử trong trận).
// Thiếu một tên (web đổi tên hàm) thì web VẪN build được: cửa APK lỗi ở chỗ dùng nó, `scripts/apk-hoi-rules.mjs` báo trước.
import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

/** Những gì lấy từ play.tsx. */
export const PLAY_NAMES = [
  "unitRows", "attackTerms", "boardActor", "heldGems", "reserveLive", "spellDragLive", "tollOk", "springPicks",
  "isSpring", "isTome", "wileOf", "SLOW_AIM", "ambushReady", "twoStep", "allySkill", "faceSkill", "shotSkill", "chronoImmortal",
  "chronoSpecial", "tideCost", "tired", "twinSkillOpen", "offerText", "ROW_SLOTS",
  "SKILL_GLOW", "glowKind", "formOf",
];

const ROUTES = join(dirname(fileURLToPath(import.meta.url)), "../../src/routes");
const GAME = join(ROUTES, "../components/game");
/** Module ảo: lấy từ file nào, những tên nào. File ảo nằm cạnh file gốc để đường import tương đối vẫn đúng; tên bắt đầu bằng "-" nên router bỏ qua. */
export const SOURCES = {
  "web:play": { from: join(ROUTES, "play.tsx"), virtual: join(ROUTES, "-web-play.virtual.tsx"), names: PLAY_NAMES },
  "web:menu": { from: join(GAME, "match-menu.tsx"), virtual: join(GAME, "-web-menu.virtual.tsx"), names: ["headOf", "skillOf", "aimsOf", "cardName", "ACT_ICON", "ACT_NAME", "ACT_TONE", "SKILL_TONE"] },
};

export function webPlayPlugin() {
  return {
    name: "apk:web-play",
    enforce: "pre",
    resolveId(id) {
      return SOURCES[id]?.virtual ?? null;
    },
    load(id) {
      const source = Object.values(SOURCES).find((one) => one.virtual === id);
      if (!source) return null;
      this.addWatchFile(source.from);
      const { code, missing } = extractPlay(readFileSync(source.from, "utf8"), source.names);
      if (missing.length) this.warn(`CỬA APK HỎNG: ${basename(source.from)} không còn ${missing.join(", ")} (xem docs/godot-may-chu.md)`);
      return code;
    },
  };
}

export function extractPlay(source, names) {
  const tree = ts.createSourceFile("play.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const own = new Map();
  const imported = new Map();
  for (const node of tree.statements) {
    if (ts.isImportDeclaration(node)) {
      const from = node.moduleSpecifier.getText(tree);
      const clause = node.importClause;
      if (!clause || clause.isTypeOnly) continue;
      if (clause.name) imported.set(clause.name.text, `import ${clause.name.text} from ${from};`);
      const named = clause.namedBindings;
      if (named && ts.isNamedImports(named)) {
        for (const one of named.elements) {
          if (one.isTypeOnly) continue;
          imported.set(one.name.text, `import { ${one.getText(tree)} } from ${from};`);
        }
      }
    } else if (ts.isFunctionDeclaration(node) && node.name) own.set(node.name.text, node);
    else if (ts.isVariableStatement(node)) {
      for (const one of node.declarationList.declarations) if (ts.isIdentifier(one.name)) own.set(one.name.text, node);
    }
  }
  const taken = new Set();
  const imports = new Set();
  const visit = (node) => {
    if (ts.isIdentifier(node)) need(node.text);
    ts.forEachChild(node, visit);
  };
  function need(name) {
    const node = own.get(name);
    if (node) {
      if (taken.has(node)) return;
      taken.add(node);
      visit(node);
    } else if (imported.has(name)) imports.add(imported.get(name));
  }
  const missing = names.filter((name) => !own.has(name) && !imported.has(name));
  for (const name of names) need(name);
  const body = tree.statements.filter((node) => taken.has(node)).map((node) => node.getText(tree));
  const gone = missing.map((name) => `const ${name} = undefined;`);
  return { code: [...imports, ...body, ...gone, `export { ${names.join(", ")} };`].join("\n"), missing };
}
