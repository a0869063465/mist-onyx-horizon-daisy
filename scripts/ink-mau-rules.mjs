// Bài thử màu chữ tự tô của dòng tóm tắt mức 1/2 (bảng màu chủ game chốt). Chạy: node scripts/ink-mau-rules.mjs
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "silent", optimizeDeps: { noDiscovery: true } });
const P = await server.ssrLoadModule("/src/components/game/painted.tsx");
const S = await server.ssrLoadModule("/src/components/game/sheet-ink.ts");
const R = await server.ssrLoadModule("/src/components/game/role-ink.ts");
const paint = (line) => R.addRoleInk(S.addSheetInk(P.noticeParts(line, false, true)));

// [câu, cụm, màu mong đợi (null = không được tô)]
const cases = [
  ["Bay ra đỡ đòn cho bất kỳ quái đồng minh nào", "đỡ đòn", "act"],
  ["Cháy đến khi gục", "gục", "blood"],
  ["Đòn đó hạ gục nó", "hạ gục", "act"],
  ["Phần đã chặn được chuyển thành công cho đòn đánh kế", "công", "sheet-atk"],
  ["Một nửa thành công cho ta", "công", "sheet-atk"],
  ["Thi triển thành công thì rút 1 lá", "công", null],
  ["Lên quái địch cùng hàng", "cùng hàng", "place"],
  ["Hoặc thay đổi hàng của nó", "thay đổi hàng", "act"],
  ["Đẩy 1 nam châm giữa bộ, mộ, tay và sân", "tay", "place"],
  ["Đẩy 1 nam châm giữa bộ, mộ, tay và sân", "sân", "place"],
  ["Ấn phát nổ rồi nổ lần nữa", "nổ", "act"],
  ["Tới hết vòng", "Tới hết vòng", "turn"],
  ["Ám vĩnh viễn kẻ đó", "Ám", "act"],
  ["Kích lại hiệu ứng", "Kích lại", "act"],
];
let fail = 0;
for (const [line, word, ink] of cases) {
  // Gom các phần liền nhau cùng màu rồi soi đúng chỗ cụm xuất hiện lần cuối.
  const parts = paint(line);
  const inks = parts.flatMap((part) => [...part.text].map(() => part.ink ?? null));
  const at = line.lastIndexOf(word);
  const got = [...new Set(inks.slice(at, at + word.length))];
  const ok = got.length === 1 && got[0] === ink;
  if (!ok) fail += 1;
  console.log(`${ok ? "ok " : "SAI"} ${line} | ${word} -> ${got.join(",")} (mong ${ink})`);
}
await server.close();
console.log(`ink-mau-rules: ${cases.length - fail}/${cases.length}`);
process.exit(fail ? 1 : 0);
