import { CARD_CLOCK } from "@/lib/card-clock";
import { FORMS, MONSTERS, SPELLS, starsOf } from "@/lib/catalog";
import { BALANCE_BASE, type Snap } from "@/lib/power-balance-base";

export type { Snap };

export type StatKey = "hp" | "atk" | "def" | "mdef" | "stars" | "mana";
export type Tone = "up" | "down" | "shift";

export type BalanceEntry = {
  id: string;
  at: string;
  wave: number;
  tone?: Tone;
  stats?: Partial<Record<StatKey, { from: number; to: number }>>;
  notes?: string[];
};

/**
 * Cũ ở trên, mới ở dưới. Không sửa BALANCE_BASE.
 * Sửa chỉ số trong code thì thêm một mục vào cuối: ngày, id, từ và tới.
 * Cùng một lần sửa thì cùng wave. Wave lớn hơn là đợt mới hơn.
 * Tăng chỉ số, tăng sát thương, giảm mana hoặc giảm sao là Tăng. Ngược lại là Giảm.
 * Cùng lúc có cả hai hướng thì là Thay đổi lối chơi.
 * Đổi skill của quái hoặc phép cũ thì hỏi trước, rồi mới ghi tone và notes.
 * Quên ghi thì phần lệch so với lần cuối vẫn tự hiện thành một lần mới.
 */
export const BALANCE_LOG: BalanceEntry[] = [
  {
    id: "khong-lo-mot-mat",
    at: "2026-10-08",
    wave: 1,
    tone: "shift",
    stats: { mana: { from: 1, to: 0 } },
    notes: ["Thêm kỹ năng Đập phá"],
  },
  {
    id: "yeu-tinh-chuc-phuc",
    at: "2026-10-08",
    wave: 2,
    stats: { mana: { from: 1, to: 2 } },
  },
  {
    id: "kazura",
    at: "2026-10-08",
    wave: 3,
    stats: { mana: { from: 0, to: 1 } },
  },
  {
    id: "kizuran",
    at: "2026-10-08",
    wave: 3,
    stats: { mana: { from: 0, to: 1 } },
  },
  {
    id: "dau-si-bo-tot",
    at: "2026-10-08",
    wave: 3,
    stats: { mana: { from: 0, to: 1 } },
  },
  {
    id: "sua-hut-ma-phap",
    at: "2026-10-08",
    wave: 3,
    stats: { mana: { from: 0, to: 1 } },
  },
  {
    id: "ky-si-bong-toi",
    at: "2026-10-08",
    wave: 3,
    stats: { mana: { from: 0, to: 1 } },
  },
  {
    id: "chien-binh-rong",
    at: "2026-10-08",
    wave: 3,
    stats: { mana: { from: 0, to: 2 } },
  },
  {
    id: "kizuran",
    at: "2026-10-09",
    wave: 4,
    stats: { mana: { from: 1, to: 2 } },
  },
  {
    id: "quai-thu-thien-su",
    at: "2026-10-09",
    wave: 5,
    tone: "shift",
    stats: { mana: { from: 1, to: 0 } },
    notes: ["Thêm kỹ năng Cầu nguyện"],
  },
  {
    id: "rong-con",
    at: "2026-10-09",
    wave: 6,
    tone: "down",
    notes: ["Sát thương phép của Hơi thở rồng giảm xuống 1 (2)", "Hơi thở rồng đánh được vào người chơi"],
  },
  {
    id: "rong-phun-hoa-cau",
    at: "2026-10-09",
    wave: 7,
    stats: { hp: { from: 4, to: 5 } },
  },
  {
    id: "quai-thu-thien-su",
    at: "2026-10-09",
    wave: 8,
    tone: "shift",
    stats: { mana: { from: 0, to: 2 }, hp: { from: 4, to: 6 } },
  },
  {
    id: "yeu-tinh-chuc-phuc",
    at: "2026-10-09",
    wave: 9,
    tone: "down",
    notes: [
      "Hỗ công tốn 1 mana. Đòn kế tiếp tăng 3 công, 1 thủ và 3 sát thương phép",
      "Hộ thủ tốn 1 mana",
    ],
  },
  {
    id: "yeu-tinh-chuc-phuc",
    at: "2026-10-09",
    wave: 10,
    tone: "down",
    stats: { def: { from: 2, to: 1 }, mdef: { from: 3, to: 1 } },
  },
  {
    id: "sau-non",
    at: "2026-10-09",
    wave: 11,
    tone: "down",
    notes: ["Hoá kén chỉ tạo được 1 chân kén"],
  },
  {
    id: "chien-binh-rong",
    at: "2026-10-09",
    wave: 12,
    tone: "down",
    stats: { hp: { from: 6, to: 4 } },
  },
  {
    id: "chien-binh-rong",
    at: "2026-10-10",
    wave: 13,
    tone: "shift",
    stats: { atk: { from: 5, to: 4 }, hp: { from: 4, to: 5 }, mdef: { from: 2, to: 1 } },
  },
  {
    id: "yeu-tinh-chuc-phuc",
    at: "2026-10-10",
    wave: 14,
    tone: "down",
    stats: { mana: { from: 2, to: 1 } },
  },
  {
    id: "kizuran",
    at: "2026-10-11",
    wave: 15,
    stats: { mana: { from: 2, to: 1 } },
  },
  {
    id: "my-dieu-nhan",
    at: "2026-10-11",
    wave: 15,
    tone: "up",
    notes: ["Mê hoặc tiêu hao 0 mana"],
  },
  {
    id: "hiep-si-ho-ve",
    at: "2026-10-11",
    wave: 16,
    tone: "up",
    notes: ["Kiếm phòng ngự không khoá lượt sau"],
  },
  {
    id: "hiep-si-cua-hau",
    at: "2026-10-12",
    wave: 17,
    tone: "up",
    notes: ["Thêm kỹ năng Kiếm phép"],
  },
  {
    id: "hiep-si-ho-ve",
    at: "2026-10-12",
    wave: 17,
    tone: "shift",
    stats: { stars: { from: 2, to: 3 }, atk: { from: 2, to: 1 }, hp: { from: 2, to: 1 } },
    notes: ["Thêm lời chúc của kỵ sĩ", "Thêm kỹ năng Học tập và trưởng thành"],
  },
  {
    id: "mat-xanh-huy-diet",
    at: "2026-10-12",
    wave: 18,
    tone: "shift",
    stats: { atk: { from: 8, to: 6 }, hp: { from: 5, to: 6 } },
    notes: ["Tia sáng huỷ diệt gây sát thương chuẩn"],
  },
  {
    id: "hiep-si-cua-vua",
    at: "2026-10-14",
    wave: 19,
    tone: "shift",
    stats: { hp: { from: 1, to: 3 } },
    notes: ["Bỏ 2 máu ảo của lời chúc kỵ sĩ cũ"],
  },
  {
    id: "hiep-si-cua-hau",
    at: "2026-10-14",
    wave: 19,
    tone: "shift",
    stats: { hp: { from: 2, to: 3 } },
    notes: ["Bỏ 2 máu ảo của lời chúc kỵ sĩ cũ"],
  },
  {
    id: "con-thinh-no-cua-hai-vuong",
    at: "2026-10-14",
    wave: 20,
    tone: "up",
    stats: { atk: { from: 0, to: 1 } },
  },
  {
    id: "khong-lo-mot-mat",
    at: "2026-10-14",
    wave: 20,
    tone: "down",
    stats: { def: { from: 4, to: 3 } },
  },
  {
    id: "quai-thu-thien-su",
    at: "2026-10-14",
    wave: 20,
    tone: "up",
    stats: { mana: { from: 2, to: 1 } },
    notes: ["Bảng chọn ghi Cầu nguyện"],
  },
  {
    id: "kizuran",
    at: "2026-10-14",
    wave: 20,
    tone: "up",
    stats: { atk: { from: 2, to: 3 } },
  },
  {
    id: "chien-binh-rong",
    at: "2026-10-14",
    wave: 20,
    tone: "down",
    stats: { hp: { from: 5, to: 4 }, def: { from: 2, to: 1 } },
  },
  {
    id: "hiep-si-ho-ve",
    at: "2026-10-14",
    wave: 20,
    tone: "up",
    stats: { atk: { from: 1, to: 2 }, hp: { from: 1, to: 2 } },
  },
  {
    id: "ma-dao-si",
    at: "2026-10-14",
    wave: 20,
    tone: "down",
    notes: ["Ma đạn bắn 1, rồi 2, loạt cuối 4"],
  },
  {
    id: "kiem-si-lua-thieng",
    at: "2026-10-14",
    wave: 21,
    tone: "shift",
    notes: ["Sau Truy cùng diệt tận có Hoả thần long, tốn thêm 3 máu và 1 mana, gây 4 sát thương phép và 3 sát thương chuẩn"],
  },
  {
    id: "phu-thuy-ti-hon",
    at: "2026-10-14",
    wave: 22,
    tone: "down",
    stats: { hp: { from: 4, to: 3 } },
  },
  {
    id: "ke-giam-ho-linh-hon",
    at: "2026-10-15",
    wave: 23,
    tone: "up",
    stats: { def: { from: 0, to: 1 } },
  },
  {
    id: "chien-binh-lan-khuat",
    at: "2026-10-16",
    wave: 24,
    tone: "shift",
    stats: { atk: { from: 4, to: 2 } },
    notes: ["Sát thương gây ra khi ẩn mình là sát thương chuẩn"],
  },
  {
    id: "ga-he-dang-so",
    at: "2026-10-16",
    wave: 25,
    tone: "shift",
    stats: { atk: { from: 2, to: 0 }, def: { from: 0, to: 2 }, hp: { from: 5, to: 3 } },
  },
  {
    id: "khung-long-vay-kiem",
    at: "2026-10-16",
    wave: 26,
    tone: "shift",
    notes: ["Vãy phá giáp giảm 2 thủ phép, thay vì 1 thủ và 1 thủ phép"],
  },
  {
    id: "kiem-si-lua-thieng",
    at: "2026-10-16",
    wave: 27,
    tone: "down",
    notes: ["Sát thương chuẩn của Hoả thần long giảm xuống 2 (3)"],
  },
  {
    id: "dau-si-bo-tot",
    at: "2026-10-16",
    wave: 28,
    tone: "up",
    stats: { mdef: { from: 2, to: 3 } },
  },
  {
    id: "chien-si-gam-nham",
    at: "2026-10-17",
    wave: 29,
    tone: "down",
    notes: ["Khiên thú sĩ chỉ thêm 2 máu tối đa (3)"],
  },
  {
    id: "ga-he-dang-so",
    at: "2026-10-17",
    wave: 29,
    tone: "up",
    notes: ["Quả cầu bóng đêm lần đầu gây 6 sát thương (5)"],
  },
  {
    id: "rong-ac-ma",
    at: "2026-10-17",
    wave: 29,
    tone: "shift",
    notes: ["Hoả cầu địa ngục tiêu hao 1 mana, gây sát thương hỗn hợp 5 vật lý, 6 phép, 3 chuẩn lên quái trúng đòn, sát thương dư từ 7 lan sang các quái còn lại, thay vì 6 sát thương chuẩn"],
  },
  {
    id: "khung-long-vay-kiem",
    at: "2026-10-17",
    wave: 29,
    tone: "shift",
    notes: ["Vãy phá giáp giảm 2 thủ, thay vì 2 thủ phép"],
  },
  {
    id: "my-dieu-nhan",
    at: "2026-10-17",
    wave: 29,
    tone: "up",
    notes: ["Dùng kỹ năng không còn bị khoá rút bài ở lượt sau"],
  },
  {
    id: "nu-chua-dieu-nhan",
    at: "2026-10-17",
    wave: 29,
    tone: "up",
    notes: ["Dùng kỹ năng không còn bị khoá rút bài ở lượt sau"],
  },
  {
    id: "cuc-bong-ma-quai",
    at: "2026-10-17",
    wave: 29,
    tone: "shift",
    notes: ["Đổi sang Phát nổ, Pháo kích và Bông mềm. Bản sao dùng được mọi kỹ năng, mỗi loại kỹ năng chỉ dùng 1 lần"],
  },
  {
    id: "nui",
    at: "2026-10-17",
    wave: 30,
    tone: "down",
    notes: ["Chim chóc và rồng chỉ tăng 1 sát thương kỹ năng (2)"],
  },
  {
    id: "phu-thuy-ti-hon",
    at: "2026-11-01",
    wave: 31,
    tone: "down",
    notes: ["Sát thương gốc của Cầu sấm từ 3 xuống 2"],
  },
  {
    id: "kizuran",
    at: "2026-11-01",
    wave: 31,
    stats: { atk: { from: 3, to: 2 } },
  },
  {
    id: "kizuran",
    at: "2026-11-09",
    wave: 32,
    stats: { hp: { from: 8, to: 6 } },
  },
  {
    id: "kazura",
    at: "2026-11-01",
    wave: 31,
    stats: { atk: { from: 6, to: 5 }, hp: { from: 3, to: 2 } },
  },
  {
    id: "ong-khong-lo",
    at: "2026-11-01",
    wave: 31,
    tone: "shift",
    stats: { atk: { from: 6, to: 4 }, hp: { from: 3, to: 1 } },
    notes: ["Kim châm tê liệt còn gây thêm 2 sát thương phép"],
  },
  {
    id: "hoa-an-thit-nguoi",
    at: "2026-11-11",
    wave: 33,
    stats: { def: { from: 3, to: 2 } },
  },
  {
    id: "may-chem",
    at: "2026-11-11",
    wave: 33,
    stats: { hp: { from: 3, to: 2 } },
  },
  {
    id: "quai-thu-thien-su",
    at: "2026-11-11",
    wave: 33,
    stats: { hp: { from: 6, to: 4 } },
  },
  {
    id: "sung-loi-pha",
    at: "2026-11-16",
    wave: 34,
    tone: "shift",
    notes: ["Gắn sừng là +3 công ngay", "Bỏ đánh Lan và bảng chọn Lan / +3"],
  },
  {
    id: "khong-lo-mot-mat",
    at: "2026-11-18",
    wave: 35,
    stats: { def: { from: 3, to: 1 }, hp: { from: 1, to: 3 } },
  },  {
    id: "hoa-an-thit-nguoi",
    at: "2026-11-18",
    wave: 36,
    stats: { hp: { from: 3, to: 2 } },
  },
  {
    id: "cuc-bong-ma-quai",
    at: "2026-11-21",
    wave: 37,
    tone: "shift",
    stats: { atk: { from: 2, to: 1 } },
    notes: ["Đổi tên Kuriboh", "Phát nổ thành nội tại: giáp lá cà thì tự nổ, gây sát thương chuẩn bằng công", "Cấp số nhân: 1 mana, bị tiêu diệt thì nhân đôi", "Bỏ Pháo kích và Bông mềm"],
  },
  {
    id: "linh-chien-da-khong-lo",
    at: "2026-11-21",
    wave: 38,
    tone: "shift",
    stats: { atk: { from: 1, to: 2 }, def: { from: 2, to: 3 }, mdef: { from: 2, to: 3 }, hp: { from: 8, to: 6 }, mana: { from: 1, to: 2 } },
    notes: ["Tường thành thành nội tại: quái địch chỉ được chọn Lính đá làm mục tiêu tấn công", "Mỗi đợt công kích trúng Lính đá thì thủ và thủ phép giảm 1, vĩnh viễn", "Bỏ đỡ đòn cho đồng minh"],
  },  {
    id: "my-dieu-nhan",
    at: "2026-11-21",
    wave: 39,
    tone: "shift",
    stats: { hp: { from: 4, to: 2 } },
    notes: ["Đổi tên Harpie Lady", "Giảo hoạt: lúc triệu hồi và mỗi 3 lượt chung, chọn 1 trong 2 kỹ năng ngẫu nhiên chưa nhận, dùng 1 lần", "Tiến hoá khi thi triển 3 hành động khác nhau, thay Lông vũ"],
  },
  {
    id: "kraken",
    at: "2026-11-21",
    wave: 40,
    tone: "shift",
    stats: { mana: { from: 1, to: 0 }, def: { from: 3, to: 0 }, hp: { from: 4, to: 3 } },
    notes: ["Đắm tàu mới: quái nào tấn công vật lý vào Kraken bị tiêu diệt ngay"],
  },
  {
    id: "sua-hut-ma-phap",
    at: "2026-11-21",
    wave: 41,
    tone: "shift",
    stats: { mana: { from: 1, to: 0 }, atk: { from: 1, to: 3 }, mdef: { from: 4, to: 0 }, hp: { from: 5, to: 2 } },
    notes: ["Phản phép mới: quái nào tấn công phép thuật vào Sứa bị tiêu diệt ngay", "Có keyword Đòn đánh phép"],
  },  {
    id: "my-dieu-nhan",
    at: "2026-11-25",
    wave: 42,
    tone: "shift",
    stats: { def: { from: 1, to: 0 }, mdef: { from: 1, to: 0 }, hp: { from: 2, to: 3 } },
    notes: ["Giáp và Vuốt né đòn đánh thường, Roi điện né skill hoặc phép nhắm vào (đổi chỗ cho nhau)", "Mê hoặc kích động quái địch đánh thường vào 1 quái đồng minh, bỏ cấm hành động lượt sau"],
  },
  {
    id: "hiep-si-cua-vua",
    at: "2026-11-25",
    wave: 43,
    tone: "shift",
    stats: { atk: { from: 2, to: 3 }, def: { from: 3, to: 0 } },
    notes: ["Khiên: trước lần nhận sát thương đầu tiên trong lượt, +4 thủ hoặc thủ phép", "Kiếm: tiêu hao 1 mana, +3 công khi tấn công", "Bỏ Khiên Ân Huệ và Kiếm tấn công cũ"],
  },
  {
    id: "hiep-si-cua-hau",
    at: "2026-11-25",
    wave: 43,
    tone: "shift",
    stats: { atk: { from: 1, to: 3 }, mdef: { from: 3, to: 0 } },
    notes: ["Khiên: trước lần nhận sát thương đầu tiên trong lượt, +4 thủ hoặc thủ phép", "Kiếm: tiêu hao 1 mana, +3 công khi tấn công, có keyword Đòn đánh phép", "Bỏ Khiên Ân Huệ, Đàm phán và Kiếm phép cũ"],
  },  {
    id: "hiep-si-ho-ve",
    at: "2026-11-27",
    wave: 44,
    tone: "shift",
    stats: { atk: { from: 2, to: 4 }, hp: { from: 2, to: 4 } },
    notes: ["Lời thề: có hiệp sĩ khác trên sân thì xuất trận như quái 2 sao; đủ 3 sao thì +1 phòng ngự và +3 máu", "Khiên: trước lần nhận sát thương đầu tiên trong lượt, +4 thủ hoặc thủ phép", "Điều động: tiêu hao 1 mana, siêu tốc, hoán đổi 1 hiệp sĩ với 1 quái thú khác khi 1 quái thú bị nhắm bởi đòn tấn công", "Bỏ Khiên Ân Huệ, Kiếm hộ vệ, Học tập và trưởng thành"],
  },
  {
    id: "te-giac-be-con",
    at: "2026-11-27",
    wave: 44,
    tone: "shift",
    stats: { hp: { from: 3, to: 2 } },
    notes: ["Tiến hoá tự động khi gây đủ 4 sát thương từ ra đòn, tốn 1 mana; bỏ nút Thăng cấp"],
  },
  {
    id: "te-giac-hieu-thang",
    at: "2026-11-27",
    wave: 44,
    tone: "shift",
    stats: { hp: { from: 4, to: 3 } },
    notes: ["Vào đây: +1 máu vĩnh viễn trước mỗi lần nhận sát thương và mỗi khi hạ gục 1 kẻ địch", "Tiến hoá tự động khi gây đủ 8 sát thương, tốn 1 mana"],
  },
  {
    id: "te-giac-chien-binh",
    at: "2026-11-27",
    wave: 44,
    tone: "shift",
    stats: { atk: { from: 5, to: 4 } },
    notes: ["Đổi tên Tê giác chiến binh", "Xông trận: ra đòn hồi 1 máu và +1 công trong 3 lượt, cộng dồn; tiêu diệt 1 quái hoặc trước khi chịu đòn, +1 máu vĩnh viễn"],
  },
  {
    id: "harpie-chi-ca",
    at: "2026-11-27",
    wave: 44,
    tone: "down",
    stats: {},
    notes: ["Động viên hồi 1 máu, thay 2"],
  },
  { id: "harpie-giap-va-vuot", at: "2026-11-27", wave: 44, tone: "up", stats: { mana: { from: 1, to: 0 } }, notes: ["Đổi tên Giáp và Vuốt của Harpie, 0 mana"] },
  { id: "harpie-thoi-bay", at: "2026-11-27", wave: 44, tone: "up", stats: { mana: { from: 1, to: 0 } }, notes: ["Đổi tên Thổi bay của Harpie, 0 mana, huỷ 2 lá phép"] },
  { id: "harpie-me-hoac", at: "2026-11-27", wave: 44, tone: "shift", stats: {}, notes: ["Đổi tên Mê hoặc của Harpie"] },
  { id: "harpie-roi-dien", at: "2026-11-27", wave: 44, tone: "up", stats: { mana: { from: 1, to: 0 } }, notes: ["Đổi tên Roi điện của Harpie, 0 mana"] },
  { id: "my-dieu-nhan", at: "2026-11-27", wave: 44, tone: "shift", stats: {}, notes: ["Càng xinh đẹp tối đa 3 lớp; đủ 3 lớp thì chỉ hồi 1 máu và làm mới lớp cũ nhất"] },
  { id: "kinh-van-hoa", at: "2026-11-29", wave: 45, tone: "up", stats: { mana: { from: 1, to: 0 } }, notes: ["Bản sao giữ máu tối đa của lá gốc, máu hiện tại 1"] },
  { id: "dieu-long-nho", at: "2026-12-01", wave: 46, tone: "shift", stats: { atk: { from: 3, to: 2 }, hp: { from: 3, to: 4 } } },
  { id: "song-sat", at: "2026-12-01", wave: 46, tone: "up", stats: { mana: { from: 2, to: 1 } }, notes: [] },
  { id: "robot-mini", at: "2026-12-01", wave: 46, tone: "shift", stats: { atk: { from: 2, to: 0 }, def: { from: 0, to: 2 }, mdef: { from: 0, to: 2 }, hp: { from: 1, to: 3 } }, notes: ["Cứu bồ: triệu hồi thêm Long thần hoàn hoặc Robot mini khi lá kia trên sân", "Thêm skill Lắp ghép"] },
  { id: "long-than-hoan", at: "2026-12-01", wave: 46, tone: "up", stats: { atk: { from: 2, to: 3 } } },
  { id: "long-than-hoan", at: "2026-12-01", wave: 46, tone: "down", stats: { hp: { from: 4, to: 3 } } },
  { id: "long-than-hoan", at: "2026-12-02", wave: 46, tone: "down", stats: { atk: { from: 3, to: 2 } } },
  { id: "robot-mini", at: "2026-12-02", wave: 46, tone: "down", stats: { hp: { from: 3, to: 2 } } },
  { id: "robot-mini", at: "2026-12-13", wave: 46, tone: "shift", stats: { def: { from: 2, to: 3 }, mdef: { from: 2, to: 3 }, hp: { from: 2, to: 1 } }, notes: ["Cứu bồ chọn Long thần hoàn thì hồi 1 mana và thêm 1 mana mộ", "Lắp ghép: phòng ngự của Robot mini về 0 trong lúc lắp"] },
  { id: "mua-ma-thuat", at: "2026-12-01", wave: 46, tone: "shift", stats: {}, notes: ["Thành phép ngoài giao tranh"] },
  { id: "mua-ma-thuat", at: "2026-12-08", wave: 46, tone: "shift", stats: { mana: { from: 0, to: 1 } }, notes: ["Hồi 3 máu cho tất cả đồng minh, thay vì 1"] },
  { id: "te-giac-be-con", at: "2026-12-05", wave: 46, tone: "up", stats: {}, notes: ["Tiến hoá khi gây đủ 2 sát thương, thay vì 4"] },
  { id: "te-giac-hieu-thang", at: "2026-12-05", wave: 46, tone: "up", stats: {}, notes: ["Tiến hoá khi gây đủ 5 sát thương, thay vì 8"] },
  { id: "mo-voi-ma-mut", at: "2026-12-05", wave: 46, tone: "shift", stats: { mana: { from: 0, to: 1 }, def: { from: 3, to: 1 }, mdef: { from: 4, to: 1 }, hp: { from: 2, to: 4 } }, notes: ["Đổi skill: Nguyền rủa lên chính nó và kẻ địch từng giao chiến"] },
  { id: "rua-may-ban-da", at: "2026-12-06", wave: 46, tone: "down", stats: { stars: { from: 2, to: 3 } } },
  { id: "tieu-quy-co-sung", at: "2026-12-07", wave: 46, tone: "up", stats: { atk: { from: 2, to: 3 } } },
  { id: "giap-thu-dia-loi", at: "2026-12-07", wave: 46, tone: "up", stats: { mana: { from: 2, to: 1 } } },
  { id: "ke-giam-ho-linh-hon", at: "2026-12-07", wave: 46, tone: "shift", stats: { stars: { from: 2, to: 3 }, mana: { from: 2, to: 1 }, atk: { from: 2, to: 3 }, def: { from: 1, to: 0 }, mdef: { from: 0, to: 1 }, hp: { from: 4, to: 3 } }, notes: ["Đổi skill: Kiếm tiên thay Phẫn nộ và Kiếm hấp thụ linh hồn"] },
  { id: "rua-may-ban-da", at: "2026-12-07", wave: 46, tone: "up", stats: {}, notes: ["Pháo kích không còn tốn mana", "Thêm skill Vo đá"] },
  { id: "con-mat-thau-su-that", at: "2026-12-07", wave: 46, tone: "up", stats: { mana: { from: 1, to: 0 } } },
  { id: "rong-doi-quy", at: "2026-12-07", wave: 46, tone: "up", stats: { mana: { from: 1, to: 0 } } },
  { id: "rong-phun-hoa-cau", at: "2026-12-07", wave: 46, tone: "shift", stats: { hp: { from: 5, to: 4 } }, notes: ["Hoả cầu giảm 2 thủ phép và gây 2 sát thương phép (trước là 1 và 3)", "Lộ diện lật ngửa vĩnh viễn quái thú trên tay đối thủ"] },
  { id: "hoa-an-thit-nguoi", at: "2026-12-09", wave: 46, tone: "down", stats: { def: { from: 2, to: 0 } } },
  { id: "trieu-hoi-ac-ma", at: "2026-12-10", wave: 46, tone: "down", stats: { mdef: { from: 2, to: 1 }, hp: { from: 5, to: 4 } } },
  { id: "hiep-si-huyen-bi", at: "2026-12-17", wave: 46, tone: "shift", stats: { stars: { from: 8, to: 7 }, atk: { from: 2, to: 4 }, hp: { from: 3, to: 7 } }, notes: ["Đổi tên thành Hiệp sĩ át chủ bài", "Đổi skill: Kiếm, Khiên, Điều động"] },
  { id: "vua-huyen-thu-gazelle", at: "2026-12-18", wave: 47, tone: "down", stats: { hp: { from: 3, to: 1 } } },
  { id: "berfomet", at: "2026-12-18", wave: 47, tone: "down", stats: { stars: { from: 2, to: 3 } } },
  { id: "hiep-si-cua-vua", at: "2026-12-18", wave: 47, tone: "down", stats: { stars: { from: 2, to: 3 } } },
  { id: "hiep-si-cua-hau", at: "2026-12-18", wave: 47, tone: "down", stats: { stars: { from: 2, to: 3 } } },
  { id: "chien-binh-nam-cham-beta", at: "2026-12-18", wave: 47, tone: "shift", stats: { stars: { from: 2, to: 3 }, mana: { from: 2, to: 1 } } },
  { id: "long-than-hoan", at: "2026-12-18", wave: 48, tone: "shift", stats: { hp: { from: 3, to: 2 } }, notes: ["Biến hoá mời 3 dạng; 4 sao: Robot mini gấp đôi thay cho +1 công 2 máu", "Thêm Tiến hóa: 5 sao thêm 1 lần hành động, Linh hoạt gấp ba; 6 sao giữ hiệu ứng dạng, hiến tế quái 1 sao"] },
  { id: "hoa-ac-ma", at: "2026-12-25", wave: 49, tone: "up", stats: { hp: { from: 3, to: 4 } } },
  { id: "hoa-mang-xa-tu-than", at: "2026-12-25", wave: 49, tone: "up", stats: { hp: { from: 4, to: 6 } } },
  { id: "mat-xanh-huy-diet", at: "2026-12-26", wave: 50, tone: "shift", stats: { mana: { from: 2, to: 1 }, atk: { from: 6, to: 8 }, hp: { from: 6, to: 8 } }, notes: ["Phải hiến tế ít nhất 1 quái thú để ra sân", "Thêm Tế lễ: mỗi quái thú hiến tế thêm vào giảm 1 sao khi triệu hồi"] },
  { id: "trieu-hoi-ac-ma", at: "2026-12-26", wave: 50, tone: "shift", notes: ["Phải ký khế ước và hiến tế ít nhất 1 quái thú để ra sân", "Khế ước ác ma tiêu hao 6 máu, bỏ 1 mana và bỏ ký lại mỗi 2 lượt"] },
];

const STATS: StatKey[] = ["hp", "atk", "def", "mdef", "stars", "mana"];
const LABEL: Record<StatKey, string> = {
  hp: "Máu",
  atk: "Công",
  def: "Thủ",
  mdef: "Thủ phép",
  stars: "Sao",
  mana: "Mana",
};

const TONE_WORD: Record<Tone, string> = {
  up: "Tăng",
  down: "Giảm",
  shift: "Thay đổi lối chơi",
};

export type LineBit = {
  text: string;
  mark?: "up" | "down";
};

export type InfoBlock = {
  at: string;
  when: string;
  tone: Tone;
  toneText: string;
  lines: LineBit[][];
};

export type FootRow = {
  id: string;
  name: string;
  stars: number;
  mana: number;
  tone: Tone;
  wave: number;
};

export function toneWord(tone: Tone): string {
  return TONE_WORD[tone];
}

export function whenLabel(chrono: number, count: number): string {
  return count > 1 && chrono === count ? "Lần cuối" : `Lần ${chrono}`;
}

export function isRecent(at: string, now = new Date()): boolean {
  const days = ageDays(at, now);
  return days !== null && days <= 14;
}

function ageDays(at: string, now: Date): number | null {
  if (at === "live") return 0;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(at);
  if (!match) return null;
  const then = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today.getTime() - then.getTime()) / 86400000);
}

/** Ngày lá được thêm. Cũ ở trên. Lá ghi `since` thì lấy ngày đó, không cần thêm dòng ở đây. */
const ADDED: { id: string; at: string }[] = [
  { id: "my-dieu-nhan", at: "2026-10-05" },
  { id: "nu-chua-dieu-nhan", at: "2026-10-05" },
  { id: "nu-chua-dieu-nhan-hoan-my", at: "2026-10-05" },
  { id: "ky-si-cuoi-rong", at: "2026-10-05" },
  { id: "rong-ac-ma", at: "2026-10-05" },
  { id: "khong-lo-mot-mat", at: "2026-10-05" },
  { id: "chien-binh-rong", at: "2026-10-05" },
  { id: "giap-co-khi", at: "2026-10-05" },
  { id: "quai-thu-thien-su", at: "2026-10-05" },
  { id: "thien-than-be-nho", at: "2026-10-05" },
  { id: "co-may-thoi-gian", at: "2026-10-05" },
  { id: "ke-dao-mo", at: "2026-10-05" },
  { id: "hiep-si-cua-vua", at: "2026-10-11" },
  { id: "hiep-si-ho-ve", at: "2026-10-11" },
  { id: "hiep-si-cua-hau", at: "2026-10-11" },
  { id: "hiep-si-huyen-bi", at: "2026-10-11" },
];

export type FaceMark = "new" | "up" | "down";

export function recordedAdded(id: string): string | null {
  return sinceOf(id) ?? ADDED.find((row) => row.id === id)?.at ?? null;
}

export function markFace(id: string, now = new Date()): FaceMark | null {
  const row = CARD_CLOCK[id];
  if (!row) return null;
  if (row.kind === "monster" && row.powerAt && row.powerTone) {
    const days = ageDays(row.powerAt, now);
    if (days !== null && days >= 0 && days < 5) return row.powerTone;
  }
  if (row.added && within(row.added, 9, now)) return "new";
  if (row.shiftAt && within(row.shiftAt, 6, now)) return "new";
  return null;
}

export function markNew(id: string, now = new Date()): boolean {
  return markFace(id, now) !== null;
}

function sinceOf(id: string): string | null {
  const card = [...MONSTERS, ...FORMS, ...SPELLS].find((item) => item.id === id) as { since?: string } | undefined;
  return card?.since || null;
}

function within(at: string, limit: number, now: Date): boolean {
  const days = ageDays(at, now);
  return days !== null && days >= 0 && days <= limit;
}

function powerSign(key: StatKey, from: number, to: number): number {
  if (to === from) return 0;
  const bigger = to > from;
  if (key === "stars" || key === "mana") return bigger ? -1 : 1;
  return bigger ? 1 : -1;
}

export function toneFromStats(stats: Partial<Record<StatKey, { from: number; to: number }>> | undefined): Tone | null {
  let up = false;
  let down = false;
  for (const key of STATS) {
    const step = stats?.[key];
    if (!step) continue;
    const sign = powerSign(key, step.from, step.to);
    if (sign > 0) up = true;
    if (sign < 0) down = true;
  }
  if (up && down) return "shift";
  if (up) return "up";
  if (down) return "down";
  return null;
}

export function statLine(key: StatKey, from: number, to: number): LineBit[] {
  const raised = to > from;
  const mark = powerSign(key, from, to) > 0 ? "up" : "down";
  return [
    { text: `${LABEL[key]} ` },
    { text: raised ? "tăng" : "giảm", mark },
    { text: ` ${raised ? "lên" : "xuống"} ${to} (${from})` },
  ];
}

function liveSnaps(): Map<string, Snap> {
  const map = new Map<string, Snap>();
  for (const card of [...MONSTERS, ...FORMS]) {
    map.set(card.id, { kind: "monster", name: card.name, stars: starsOf(card), mana: card.gems, atk: card.atk, def: card.def, mdef: card.mdef, hp: card.hp });
  }
  for (const card of SPELLS) {
    map.set(card.id, { kind: "spell", name: card.name, stars: 0, mana: card.gems, atk: 0, def: 0, mdef: 0, hp: 0 });
  }
  return map;
}

function numbers(snap: Snap): Record<StatKey, number> {
  return { hp: snap.hp, atk: snap.atk, def: snap.def, mdef: snap.mdef, stars: snap.stars, mana: snap.mana };
}

function entryLines(entry: BalanceEntry): LineBit[][] {
  const lines: LineBit[][] = [];
  for (const key of STATS) {
    const step = entry.stats?.[key];
    if (!step || step.from === step.to) continue;
    lines.push(statLine(key, step.from, step.to));
  }
  for (const note of entry.notes ?? []) lines.push([{ text: note }]);
  return lines;
}

export function infoBlocks(id: string): InfoBlock[] {
  const live = liveSnaps().get(id);
  const base = BALANCE_BASE[id];
  if (!live || !base) return [];
  const cursor = numbers(base);
  const logged = BALANCE_LOG.filter((entry) => entry.id === id);
  const blocks: InfoBlock[] = [];
  for (const entry of logged) {
    const tone = entry.tone ?? toneFromStats(entry.stats);
    const lines = entryLines(entry);
    if (tone && lines.length) {
      blocks.push({ at: entry.at, when: "", tone, toneText: toneWord(tone), lines });
    }
    for (const key of STATS) {
      const step = entry.stats?.[key];
      if (step) cursor[key] = step.to;
    }
  }
  const drift: Partial<Record<StatKey, { from: number; to: number }>> = {};
  const now = numbers(live);
  for (const key of STATS) {
    if (live.kind === "spell" && key !== "mana") continue;
    if (cursor[key] !== now[key]) drift[key] = { from: cursor[key], to: now[key] };
  }
  const driftTone = toneFromStats(drift);
  const driftEntry: BalanceEntry = { id, at: "live", wave: 0, stats: drift };
  const driftLines = entryLines(driftEntry);
  if (driftTone && driftLines.length) {
    blocks.push({ at: "live", when: "", tone: driftTone, toneText: toneWord(driftTone), lines: driftLines });
  }
  const count = blocks.length;
  return blocks
    .map((block, index) => ({ ...block, when: whenLabel(index + 1, count) }))
    .reverse();
}

export function footRows(kind: Snap["kind"], now = new Date()): FootRow[] {
  const rows: FootRow[] = [];
  for (const [id, snap] of liveSnaps()) {
    if (snap.kind !== kind) continue;
    const recent = infoBlocks(id).filter((block) => isRecent(block.at, now));
    const newest = recent[0];
    if (!newest) continue;
    let wave = newest.at === "live" ? Number.MAX_SAFE_INTEGER : 0;
    if (newest.at !== "live") {
      for (let index = BALANCE_LOG.length - 1; index >= 0; index -= 1) {
        const entry = BALANCE_LOG[index];
        if (entry.id === id && entry.at === newest.at) {
          wave = entry.wave;
          break;
        }
      }
    }
    rows.push({ id, name: snap.name, stars: snap.stars, mana: snap.mana, tone: newest.tone, wave });
  }
  rows.sort((a, b) => b.wave - a.wave || (kind === "monster" ? a.stars - b.stars : a.mana - b.mana) || a.name.localeCompare(b.name, "vi"));
  return rows.slice(0, kind === "monster" ? 12 : 7);
}
