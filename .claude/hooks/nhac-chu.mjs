// Chốt 1 (chủ game 26/12): đụng vào file chữ hay màu chữ thì chèn lời nhắc gọi `chu-mo-ta`. Chỉ nhắc, không chặn.
import { readFileSync } from "node:fs";

const FILES = /src\/(?:lib\/(?:catalog|icon-briefs|pick-briefs|card-tags(?:-data)?|updates|mails)\.ts|components\/game\/(?:role-ink|sheet-ink|painted)\.tsx?)$/;
const input = JSON.parse(readFileSync(0, "utf8"));
if (FILES.test(input.tool_input?.file_path ?? "")) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        additionalContext:
          "Chốt chữ: file này chứa chữ hoặc màu chữ người chơi đọc. Nếu việc này đụng tới chữ hay màu mà chưa gọi skill chu-mo-ta trong phiên thì gọi trước. KHÔNG tự viết hay tự sửa chữ trên lá.",
      },
    }),
  );
}
