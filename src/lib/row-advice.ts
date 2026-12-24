/**
 * Hàng khuyên dùng cho từng quái (chủ game chọn 18/11, xếp lại cho 90 quái theo thang sao mới 06/12; nguồn `docs/thang-sao-moi-xep.md`): mũi tên hàng khuyên dùng toả sáng khi chọn hàng triệu hồi.
 * Quái không có trong hai danh sách thì không toả sáng (chủ game chưa chọn). Thêm quái mới: thêm id vào danh sách.
 */
import { monsterCard, starsOf } from "./catalog";
import { FUSIONS, SET_FUSIONS } from "./fusion";

export type AdvisedRow = "front" | "back";

const FRONT = new Set([
  "ga-he-dang-so",
  "tho-den-tinh-nghich",
  "cuc-bong-ma-quai",
  "thien-su-vo-hinh",
  "con-thinh-no-cua-hai-vuong",
  "chien-binh-lan-khuat",
  "ke-san-moi-tu-than",
  "hoa-an-thit-nguoi",
  "khong-lo-mot-mat",
  "dieu-long-nho",
  "may-chem",
  "chien-si-gam-nham",
  "mo-voi-ma-mut",
  "linh-chien-da-khong-lo",
  "khung-long-vay-kiem",
  "kizuran",
  "giap-thu-dia-loi",
  "dong-ho-kho-doan",
  "chien-binh-ky-nhong",
  "te-giac-hieu-thang",
  "rong-phun-hoa-cau",
  "long-than-hoan",
  "dau-si-bo-tot",
  "rong-boc-trung",
  "trai-tim-hai-long",
  "chien-binh-rong",
  "khong-lo-thu-linh",
  "khong-lo-mac-giap",
  "chien-binh-cuoi-rong",
  "ken-ngai",
  "te-giac-chien-binh",
  "ky-si-bong-toi",
  "may-quay-thuong",
  "mat-do-tan-pha",
  "rong-ngan-tuoi",
  "mat-xanh-huy-diet",
  "ky-si-cuoi-rong",
  "chien-binh-huyen-thoai",
  "hiep-si-huyen-bi",
  "rong-ac-ma",
  "ngai-hoan-my",
  // Lá mới (chủ game 17/12).
  "berfomet",
  "slime-hoi-sinh",
  "ve-binh-khien-lon",
  "chien-binh-nam-cham-alpha",
  "ac-quy-gilfer",
  "kiem-si-diet-rong",
  "cu-than-binh-obelisk",
  "chimera",
  "chien-binh-nam-cham-valkyrion",
  "sieu-ma-dao-kiem-si",
]);

const BACK = new Set([
  "sangan",
  "quai-thu-thien-su",
  "robot-mini",
  "te-giac-be-con",
  "phu-thuy-ti-hon",
  "sat-nhan-bat-giu",
  "rong-con",
  "rong-doi-quy",
  "thien-than-be-nho",
  "the-than-cua-shien",
  "phu-thuy-rung-den",
  "te-giap-phi-thu",
  "yeu-tinh-chuc-phuc",
  "ong-khong-lo",
  "tinh-linh-dan-hac",
  "sua-hut-ma-phap",
  "kraken",
  "nang-va-gio",
  "rua-may-ban-da",
  "kazura",
  "ke-giam-ho-linh-hon",
  "lang-nha-bac",
  "qua-trung-sinh-menh",
  "tu-than-cua-nhung-la-bai",
  "dong-ho-hung-bao",
  "dong-ho-mong-manh",
  "sau-non",
  "tieu-quy-tinh-nghich",
  "doi-mat-tran-giu",
  "my-dieu-nhan",
  "phu-thuy-tap-su",
  "phu-thuy-thoi-gian",
  "kiem-si-lua-thieng",
  "may-nem-bom-hinh-nhen",
  "ma-dao-si",
  "loi-nguyen-cua-rong",
  "trieu-hoi-ac-ma",
  "phu-thuy-bac-thay",
  "ngai-khong-lo",
  "thuong-quan-long",
  "nha-ao-thuat-bong-toi",
  "ngai-nu-hoang",
  "nha-ao-thuat-hon-mang",
  // Lá mới (chủ game 17/12).
  "than-gio",
  "vua-suong-mu",
  "mam-non-thanh-tinh",
  "vua-huyen-thu-gazelle",
  "chien-binh-nam-cham-beta",
  "chien-binh-nam-cham-gramma",
  "nu-phu-thuy-bong-dem",
  "duc-than-long-ra",
]);

/** Quái đề xuất sáng CẢ HAI hàng (chủ game 17/12: không toả thì không biết được). */
const BOTH = new Set(["hiep-si-cua-vua", "hiep-si-cua-hau", "hiep-si-ho-ve", "tieu-quy-co-sung", "than-rong-bau-troi-osiris"]);

/** Quái dung hợp chưa được xếp thì dùng hàng khuyên dùng của nguyên liệu mạnh nhất (chủ game 18/11): nhiều sao nhất, hoà thì công + máu cao hơn. */
function fromMaterials(cardId: string, seen: Set<string>): AdvisedRow | null {
  const recipes = [...FUSIONS.filter((row) => row.result === cardId).map((row) => row.materials as string[]), ...SET_FUSIONS.filter((row) => row.result === cardId).map((row) => row.materials)];
  const power = (id: string) => {
    const card = monsterCard(id);
    return card ? starsOf(card) * 1000 + card.atk + card.hp : 0;
  };
  const mats = [...new Set(recipes.flat())].sort((a, b) => power(b) - power(a));
  for (const id of mats) {
    const row = advice(id, seen);
    if (row) return row;
  }
  return null;
}

function advice(cardId: string, seen: Set<string>): AdvisedRow | null {
  if (BOTH.has(cardId)) return "front";
  if (FRONT.has(cardId)) return "front";
  if (BACK.has(cardId)) return "back";
  if (seen.has(cardId)) return null;
  seen.add(cardId);
  return fromMaterials(cardId, seen);
}

export function advisedRow(cardId: string | null | undefined): AdvisedRow | null {
  return cardId ? advice(cardId, new Set()) : null;
}

/** Hàng toả sáng của quái: "both" khi đề xuất cả hai hàng (hàng mặc định vẫn là `advisedRow`, tức hàng trước). */
export function advisedMark(cardId: string | null | undefined): AdvisedRow | "both" | null {
  return cardId && BOTH.has(cardId) ? "both" : advisedRow(cardId);
}

export const advisedAt = (cardId: string | null | undefined, row: AdvisedRow): boolean => {
  const mark = advisedMark(cardId);
  return mark === "both" || mark === row;
};
