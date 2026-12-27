import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ReviewText } from "@/components/game/review-panel";
import { copyOut } from "@/lib/copy-out";
import { ACCOUNT_EVENT } from "@/lib/account-store";
import { isOwner, loadMarks, markOf, openReview, PASSED_KEPT, reviewText, shownCases, type ReviewMark } from "@/lib/review-store";

export const Route = createFileRoute("/duyet")({ component: ReviewPage });

const STATE: Record<ReviewMark["st"] | "new", string> = { new: "Chưa thử", fail: "Chưa đạt", pass: "Đạt" };

function ReviewPage() {
  const navigate = useNavigate();
  const [marks, setMarks] = useState<Record<string, ReviewMark> | null>(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    const read = () => {
      if (isOwner()) setMarks(loadMarks());
      else void navigate({ to: "/", replace: true });
    };
    read();
    window.addEventListener(ACCOUNT_EVENT, read);
    return () => window.removeEventListener(ACCOUNT_EVENT, read);
  }, [navigate]);

  if (!marks) return <main className="tuner menu-page" />;
  const rows = shownCases(marks);
  return (
    <main className="tuner menu-page review-page">
      <Link to="/" className="tuner-back">Quay lại</Link>
      <h1>Duyệt</h1>
      <p className="tuner-note">Bấm Thử để vào trận đúng thế cờ của mục đó, chơi lại bao nhiêu lần cũng được. Trận ở đây không ghi vào lịch sử. Chỉ giữ {PASSED_KEPT} mục Đạt mới nhất.</p>
      <button
        type="button"
        className="tuner-save alt"
        onClick={async () => {
          setCopied((await copyOut(reviewText(marks))) ? "Đã chép" : "Không chép được");
          window.setTimeout(() => setCopied(""), 2500);
        }}
      >
        {copied || "Chép kết quả gửi Claude"}
      </button>
      {rows.length === 0 ? <p className="tuner-note">Chưa có mục nào để thử.</p> : null}
      {rows.map((row) => {
        const mark = markOf(row, marks);
        return (
          <section key={row.id} className="review-card" data-review={row.id}>
            <header>
              <h2>{row.title}</h2>
              <span className={`review-state is-${mark?.st ?? "new"}`}>{STATE[mark?.st ?? "new"]}</span>
            </header>
            <ReviewText row={row} />
            {mark?.note ? <p><b className="is-fail">Ghi chú của bạn:</b> {mark.note}</p> : null}
            <button
              type="button"
              className="act"
              onClick={() => {
                openReview(row.id);
                void navigate({ to: "/play" });
              }}
            >
              {mark ? "Thử lại" : "Thử"}
            </button>
          </section>
        );
      })}
    </main>
  );
}
