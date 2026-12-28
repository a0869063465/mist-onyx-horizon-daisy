import { useState } from "react";
import { downloadIncident } from "@/lib/incident-log";
import { tr } from "@/lib/i18n";

/** Ô ghi và nút tải tệp báo sự cố, dùng ở Cài đặt, menu trận và màn hình sập. */
export function IncidentReport({ className }: { className: string }) {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%" }}>
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={2}
        placeholder={tr("Ghi ngắn chuyện gì xảy ra, ví dụ: bấm Tấn công không được")}
        style={{ width: "100%", borderRadius: 8, padding: 8, background: "#fff", color: "#111", font: "500 14px sans-serif" }}
      />
      <button
        type="button"
        className={className}
        onClick={() => {
          try {
            downloadIncident(text.trim());
            setNote(tr("Đã tải tệp, hãy gửi cho nhà phát triển."));
          } catch {
            setNote(tr("Không tải được."));
          }
        }}
      >
        {tr("Tải tệp báo sự cố")}
      </button>
      {note ? <p style={{ margin: 0, fontSize: 13 }}>{note}</p> : null}
    </div>
  );
}
