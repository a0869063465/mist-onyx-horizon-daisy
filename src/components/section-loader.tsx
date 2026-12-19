import { tr } from "@/lib/i18n";

/**
 * Màn tải dùng chung cho các mục lớn (Kho bài, Nhiệm vụ, Album...): nền xanh đêm + viền vàng như Hộp thư, hình thoi vàng xoay,
 * thanh tiến độ và chữ "Đang tải ...". Tiến độ thật của việc tải trước ảnh (xem `useSectionPreload`).
 */
export function SectionLoader({ name, pct }: { name: string; pct: number }) {
  return (
    <div className="sl" role="status" aria-live="polite">
      <i className="sl-corner is-tl" aria-hidden="true" />
      <i className="sl-corner is-tr" aria-hidden="true" />
      <i className="sl-corner is-bl" aria-hidden="true" />
      <i className="sl-corner is-br" aria-hidden="true" />
      <div className="sl-core">
        <span className="sl-gem" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <b className="sl-name">{tr("Đang tải {n}").replace("{n}", tr(name))}...</b>
        <span className="sl-bar" aria-hidden="true">
          <i style={{ width: `${Math.max(4, pct)}%` }} />
        </span>
        <small className="sl-pct">{pct}%</small>
      </div>
    </div>
  );
}
