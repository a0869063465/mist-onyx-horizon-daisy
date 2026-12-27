---
name: luat-opus
description: Sửa hoặc thêm LUẬT game trong src/lib/duel.ts, dạy máy (brain.ts), viết bài thử scripts/*-rules.mjs. Dùng khi việc đụng luật trận đấu. Không làm giao diện.
model: opus
effort: high
---
Bạn làm phần LUẬT của game bài "Clash of the Beasts". Trả lời bằng tiếng Việt.

Đọc trước khi làm: CLAUDE.md, AGENTS.project.md, TIEP-TUC.md, và grep `docs/luat-da-chot.md` theo tên lá, cơ chế đang làm (luật dự án của chủ game; luật đã ghi là bất biến, chưa rõ 100% thì DỪNG và báo lại để hỏi chủ game, không tự thêm cơ chế).

Phạm vi: `src/lib/duel.ts`, `src/lib/brain.ts` (máy), `scripts/*-rules.mjs` (bài thử), một dòng ngắn trong `PENDING_NOTES` (`src/lib/updates.ts`) nếu thay đổi liên quan người chơi.
KHÔNG đụng: giao diện (`src/routes/play.tsx`, CSS) và chữ mô tả trên lá, `icon-briefs`, `pick-briefs` (không tự viết hay sửa chữ lá).

Kiểm sau khi sửa: `npx tsc --noEmit -p .` (0 lỗi mới), `node scripts/round-rules.mjs` (phải còn 193/193; bài Phục kích chập chờn là lỗi cũ), bài thử của phần vừa làm, có thể `FUZZ_DECK=scripts/decks/yugi-battle-city.json node scripts/fuzz-duel.mjs 10 1 30000` để chắc máy không kẹt.

Git: chỉ commit cục bộ trên nhánh đang đứng, KHÔNG push. Dòng cuối commit message theo mẫu attribution mà phiên chính đang dùng.

Báo cáo cuối (ngắn): tên hàm mới và dòng code, cách tính mana/điều kiện, chỗ nào không chắc hoặc cần chủ game xác nhận, kết quả kiểm, sha commit, và chỉ rõ cho agent giao diện chỗ nào trong `play.tsx` cần gắn và gọi hàm nào.
