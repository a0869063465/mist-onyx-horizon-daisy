/**
 * Hệ hiệu ứng của từng lá, chọn theo bản chất và kỹ năng của lá.
 * kind: màu, hạt và kiểu nổ. strike: kiểu đòn khi lao vào đánh.
 * Lá không có trong bảng dùng "beast" + "claw" (quái) hoặc "arcane" (phép).
 */
export type FxKind = "fire" | "water" | "storm" | "shadow" | "holy" | "nature" | "earth" | "arcane" | "steel" | "blood" | "beast";
export type FxStrike = "claw" | "blade" | "smash" | "pierce" | "magic" | "shot";

export const CARD_FX_KIND: Record<string, [FxKind, FxStrike]> = {
  "phu-thuy-thoi-gian": ["arcane", "magic"],
  "rong-phun-hoa-cau": ["fire", "claw"],
  "chien-si-gam-nham": ["beast", "claw"],
  "kiem-si-lua-thieng": ["fire", "blade"],
  "dau-si-bo-tot": ["beast", "smash"],
  "trieu-hoi-ac-ma": ["blood", "claw"],
  "ky-si-bong-toi": ["shadow", "blade"],
  "yeu-tinh-chuc-phuc": ["holy", "magic"],
  "mo-voi-ma-mut": ["shadow", "smash"],
  "ong-khong-lo": ["nature", "pierce"],
  "linh-chien-da-khong-lo": ["earth", "smash"],
  "khung-long-vay-kiem": ["beast", "claw"],
  "rong-boc-trung": ["earth", "claw"],
  "ga-he-dang-so": ["shadow", "magic"],
  "tho-den-tinh-nghich": ["nature", "claw"],
  "cuc-bong-ma-quai": ["shadow", "magic"],
  "quai-thu-thien-su": ["holy", "magic"],
  "tinh-linh-dan-hac": ["holy", "magic"],
  "robot-mini": ["earth", "smash"],
  "rong-doi-quy": ["fire", "magic"],
  "nha-ao-thuat-bong-toi": ["shadow", "magic"],
  "nha-ao-thuat-hon-mang": ["shadow", "magic"],
  "thien-su-vo-hinh": ["holy", "magic"],
  "te-giac-be-con": ["earth", "smash"],
  "te-giap-phi-thu": ["earth", "smash"],
  "duc-than-long-ra": ["storm", "magic"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  "cu-than-binh-obelisk": ["holy", "magic"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  chimera: ["fire", "magic"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  berfomet: ["storm", "magic"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  "kiem-si-diet-rong": ["steel", "blade"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  "sieu-ma-dao-kiem-si": ["storm", "blade"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  "ve-binh-khien-lon": ["holy", "magic"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  "chien-binh-nam-cham-alpha": ["storm", "magic"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  "chien-binh-nam-cham-beta": ["storm", "magic"], // TẠM
  "chien-binh-nam-cham-gramma": ["storm", "magic"], // TẠM
  "chien-binh-nam-cham-valkyrion": ["storm", "magic"], // TẠM
  "slime-hoi-sinh": ["holy", "magic"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  "ac-quy-gilfer": ["shadow", "magic"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  "nu-phu-thuy-bong-dem": ["shadow", "magic"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  "vua-huyen-thu-gazelle": ["storm", "magic"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  "than-rong-bau-troi-osiris": ["storm", "magic"], // TẠM, chờ chủ game chọn hiệu ứng riêng
  "te-giac-hieu-thang": ["earth", "smash"],
  "te-giac-chien-binh": ["earth", "smash"],
  "phu-thuy-ti-hon": ["storm", "magic"],
  "phu-thuy-tap-su": ["storm", "magic"],
  "phu-thuy-bac-thay": ["storm", "magic"],
  "sau-non": ["nature", "pierce"],
  "ken-ngai": ["nature", "smash"],
  "chan-ken": ["nature", "smash"],
  "ngai-khong-lo": ["nature", "magic"],
  "ngai-nu-hoang": ["nature", "magic"],
  "ngai-hoan-my": ["nature", "magic"],
  "trai-tim-hai-long": ["water", "magic"],
  "sua-hut-ma-phap": ["storm", "magic"],
  "con-thinh-no-cua-hai-vuong": ["water", "pierce"],
  kraken: ["water", "smash"],
  "nang-va-gio": ["fire", "magic"],
  "rua-may-ban-da": ["fire", "smash"],
  "than-gio": ["storm", "magic"],
  "vua-suong-mu": ["water", "magic"],
  "long-than-hoan": ["storm", "smash"],
  "chien-binh-lan-khuat": ["shadow", "blade"],
  "ke-san-moi-tu-than": ["blood", "claw"],
  "sat-nhan-bat-giu": ["shadow", "blade"],
  kazura: ["blood", "claw"],
  kizuran: ["earth", "smash"],
  "ke-giam-ho-linh-hon": ["shadow", "blade"],
  "mat-xanh-huy-diet": ["holy", "claw"],
  "mat-do-tan-pha": ["fire", "claw"],
  "hoa-an-thit-nguoi": ["nature", "claw"],
  "hoa-ac-ma": ["nature", "claw"],
  "hoa-mang-xa-tu-than": ["nature", "claw"],
  "thuong-quan-long": ["steel", "shot"],
  "may-nem-bom-hinh-nhen": ["steel", "shot"],
  "khong-lo-mot-mat": ["earth", "smash"],
  "khong-lo-mac-giap": ["earth", "smash"],
  "khong-lo-thu-linh": ["earth", "smash"],
  "may-quay-thuong": ["steel", "smash"],
  "rong-con": ["fire", "claw"],
  "chien-binh-rong": ["fire", "blade"],
  "chien-binh-ky-nhong": ["nature", "blade"],
  // Chiến binh thỏ đen (21/12): giống Chiến binh kỳ nhông (nguyên liệu, lưỡi liềm).
  "chien-binh-tho-den": ["nature", "blade"],
  "qua-trung-sinh-menh": ["holy", "magic"],
  "tu-than-cua-nhung-la-bai": ["shadow", "blade"],
  // TẠM (03/12): chờ hiệu ứng riêng của Tiểu quỷ tinh nghịch.
  "tieu-quy-tinh-nghich": ["shadow", "claw"],
  // TẠM (04/12): chờ hiệu ứng riêng của Giáp thú địa lôi.
  "giap-thu-dia-loi": ["storm", "magic"],
  "lang-nha-bac": ["nature", "claw"],
  "soi-con": ["nature", "claw"],
  "ho-ve-da": ["arcane", "smash"],
  "dong-ho-kho-doan": ["holy", "magic"],
  "dong-ho-hung-bao": ["storm", "magic"],
  "dong-ho-mong-manh": ["holy", "magic"],
  "chien-binh-cuoi-rong": ["fire", "blade"],
  "may-chem": ["steel", "blade"],
  "ma-dao-si": ["arcane", "magic"],
  "loi-nguyen-cua-rong": ["fire", "magic"],
  "thien-than-be-nho": ["holy", "magic"],
  "hiep-si-cua-vua": ["holy", "blade"],
  "hiep-si-ho-ve": ["holy", "blade"],
  "hiep-si-cua-hau": ["storm", "blade"],
  "my-dieu-nhan": ["storm", "claw"],
  "chi-em-harpie": ["storm", "claw"],
  "harpie-chi-ca": ["storm", "claw"],
  "harpie-chi-thu": ["storm", "claw"],
  "harpie-em-ut": ["storm", "claw"],
  "nu-chua-dieu-nhan": ["storm", "claw"],
  "nu-chua-dieu-nhan-hoan-my": ["storm", "claw"],
  "the-than-cua-shien": ["arcane", "magic"],
  "phu-thuy-rung-den": ["shadow", "magic"],
  "hiep-si-huyen-bi": ["arcane", "blade"],
  "ky-si-cuoi-rong": ["fire", "pierce"],
  "rong-ac-ma": ["blood", "claw"],
  "rong-ngan-tuoi": ["fire", "claw"],
  "chien-binh-huyen-thoai": ["holy", "blade"],
  mu: ["arcane", "magic"],
  // phép
  "sam-set-tan-the": ["storm", "magic"],
  "guong-phong-ho": ["arcane", "magic"],
  "la-chan-phan-don": ["arcane", "magic"],
  "ong-ma-phap": ["arcane", "magic"],
  "den-tho-cua-quy": ["shadow", "magic"], // TẠM
  "soi-xich-dia-nguc": ["blood", "magic"],
  "vong-nguyen-rua-ac-ma": ["blood", "magic"],
  "sung-loi-pha": ["storm", "magic"],
  "hap-thu-ma-phap": ["arcane", "magic"],
  "phan-nguyen": ["shadow", "magic"],
  "phuc-kich": ["steel", "blade"],
  "mua-ma-thuat": ["holy", "magic"],
  "hoan-doi": ["arcane", "magic"],
  "vong-xoay-bao-ho": ["water", "magic"],
  "ngan-chan-phong-ngu": ["shadow", "magic"],
  "thanh-guom-anh-sang": ["holy", "blade"],
  "thu-hoi-quai-thu": ["arcane", "magic"],
  "virus-an-mon": ["nature", "magic"],
  "ke-dao-mo": ["shadow", "magic"],
  "co-may-thoi-gian": ["arcane", "magic"],
  "giap-co-khi": ["steel", "magic"],
  "mu-ma-phap": ["arcane", "magic"],
  "hop-ma-thuat": ["arcane", "magic"],
  "don-cuoi-cung": ["shadow", "magic"],
  "trai-tim-thien-su": ["holy", "magic"],
  "lien-ket-suc-manh": ["arcane", "magic"], // TẠM
  "linh-hon-bat-diet": ["holy", "magic"], // TẠM (như Trái tim của thiên sứ)
  "pha-giai-phep-thuat": ["holy", "magic"], // TẠM (như Linh hồn bất diệt)
  "giai-tru-hop-nhat": ["holy", "magic"], // TẠM (như Phá giải phép thuật, 21/12)
  "guong-ky-uc": ["arcane", "magic"],
  "cong-khong-gian-gx-01": ["arcane", "magic"],
  "cong-dung-hop": ["arcane", "magic"], // TẠM (như Cổng không gian GX-01)
  "bi-kip-ma-thuat": ["arcane", "magic"],
  "bi-kip-ma-thuat-2": ["arcane", "magic"],
  "giai-thoat-linh-hon": ["holy", "magic"],
  "xieng-xich-pha-hoai": ["holy", "magic"],
  "tay-nao": ["shadow", "magic"],
  "danh-cap-linh-hon": ["shadow", "magic"], // TẠM (C1c 19/12)
  "con-mat-thau-su-that": ["arcane", "magic"],
  "trao-doi": ["arcane", "magic"],
  "ma-phap-nhan-doi": ["arcane", "magic"], // TẠM, chờ hiệu ứng riêng
  "man-che-phu-thuy": ["shadow", "magic"],
  "kinh-van-hoa": ["arcane", "magic"],
  "bao-ho": ["arcane", "magic"],
  "dau-an-phuong-hoang": ["arcane", "magic"],
  "huy-diet": ["shadow", "magic"],
  "ngan-dao": ["shadow", "magic"], // TẠM
  "hac-thuat-cong-kich": ["shadow", "magic"], // TẠM
  "song-ma-phap-lan-toa": ["shadow", "magic"], // TẠM
  "mui-mau-phep": ["blood", "magic"], // TẠM
  "hac-thuat-ma-tran": ["shadow", "magic"], // TẠM
  "ma-thuat-da-chieu": ["shadow", "magic"], // TẠM
  "ma-thuat-da-chieu-2": ["shadow", "magic"], // TẠM
  "huy-diet-tay-bai": ["shadow", "magic"], // TẠM
  "kiem-phong-an-the-bai": ["shadow", "magic"], // TẠM
  "vo-ngua-huy-diet": ["shadow", "blade"], // TẠM
  "vo-ngua-huy-diet-phan-ung": ["shadow", "blade"], // TẠM
  "bay-thu": ["steel", "magic"],
  "linh-the": ["shadow", "magic"], // TẠM
  "giao-keo-voi-ac-quy": ["shadow", "magic"], // TẠM
  "muon-xac-hoan-hon": ["shadow", "magic"], // TẠM
  "bao-mon-sinh-menh": ["shadow", "magic"], // TẠM
  "tan-cong-than-toc": ["steel", "magic"],
  "mui-ten-pha-phep": ["arcane", "magic"],
  "song-sat": ["steel", "magic"],
  "qua-trung-thien-su": ["holy", "magic"],
  "suoi-nguon-sinh-menh": ["nature", "magic"],
  "suoi-nguon-sinh-menh-2": ["nature", "magic"],
};

export function fxKindOf(cardId: string | null | undefined): [FxKind, FxStrike] {
  if (!cardId) return ["beast", "claw"];
  return CARD_FX_KIND[cardId] ?? ["beast", "claw"];
}

export type FxStyle = "new" | "old";
const STYLE_KEY = "clash-fx-style";

/** Which effect system plays in matches. "new" is the default; "old" brings back the previous effects. */
export function fxStyle(): FxStyle {
  try {
    return localStorage.getItem(STYLE_KEY) === "old" ? "old" : "new";
  } catch {
    return "new";
  }
}

export function setFxStyle(style: FxStyle) {
  try {
    localStorage.setItem(STYLE_KEY, style);
  } catch {
    /* storage blocked */
  }
}
