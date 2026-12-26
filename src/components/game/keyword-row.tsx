import { KEYWORDS, shownKeywordsOf, type KeywordId } from "@/lib/keywords";

/** Hàng icon keyword ở cạnh trên bên trái lá quái (chủ game 09/11); không có keyword thì không vẽ gì. */
export function KeywordRow({ cardId, extra = [] }: { cardId: string | undefined | null; extra?: KeywordId[] }) {
  // `extra`: keyword chỉ có trong lúc này (buff, dạng biến hình), mất hiệu lực thì icon mất.
  const list = [...new Set([...shownKeywordsOf(cardId), ...extra])];
  if (list.length === 0) return null;
  return (
    <span className="kw-row" data-n={Math.min(3, list.length)} aria-hidden="true">
      {list.map((id) => (
        <span key={id} className="kw-icon" data-kw={id} data-card={cardId ?? undefined}>
          <img src={KEYWORDS[id].src} alt="" draggable={false} />
        </span>
      ))}
    </span>
  );
}
