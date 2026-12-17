import { KEYWORDS, shownKeywordsOf } from "@/lib/keywords";

/** Hàng icon keyword ở cạnh trên bên trái lá quái (chủ game 09/11); không có keyword thì không vẽ gì. */
export function KeywordRow({ cardId }: { cardId: string | undefined | null }) {
  const list = shownKeywordsOf(cardId);
  if (list.length === 0) return null;
  return (
    <span className="kw-row" data-n={Math.min(3, list.length)} aria-hidden="true">
      {list.map((id) => (
        <span key={id} className="kw-icon" data-kw={id}>
          <img src={KEYWORDS[id].src} alt="" draggable={false} />
        </span>
      ))}
    </span>
  );
}
