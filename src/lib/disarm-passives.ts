/**
 * Bảng đăng ký skill bị động / phản ứng với Giải giới (vô hiệu hoá), chủ game 22/11.
 *
 * Mỗi lá có skill bị động ("passive") hoặc skill dùng như phép ("spell") trong SKILL_BOOK phải có một dòng ở đây.
 * Thêm lá mới có skill bị động mà quên dòng này thì `scripts/round-rules.mjs` báo lỗi, ghi rõ tên lá.
 *
 * - "chan": đã chặn khi quái bị giải giới (có `!disarmed(...)` ở chỗ skill chạy trong duel.ts).
 * - "tay":  skill chỉ dùng từ trên tay, quái chưa ở sân nên không bị giải giới.
 * - "giu":  cố ý giữ: là điều kiện phải trả (cầu nguyện), không phải lợi; bỏ đi thì quái được lợi.
 * - "chua": chưa rà; skill bị động này có thể vẫn chạy khi quái bị giải giới.
 *
 * Lá mới có skill bị động: chặn bằng `numb(mon)` (tắt khi bị giải giới, trừ lúc đòn đã phóng đang nổ) ở chỗ skill chạy
 * trong duel.ts, hoặc thêm trường trạng thái của nó vào `DISARM_KEEP` (+ `DISARM_KIT` nếu là đồ của đòn) để giải giới gỡ đi.
 */
export type DisarmStatus = "chan" | "tay" | "giu" | "chua";

export const DISARM_PASSIVES: Record<string, { status: DisarmStatus; note?: string }> = {
  // Đã chặn (kỹ năng chủ động: cửa chung castSkillBody; bị động: numb()/disarmed() hoặc DISARM_KEEP gỡ trạng thái)
  "quai-thu-thien-su": { status: "chan", note: "Ân huệ thiên sứ (mana)" },
  "tinh-linh-dan-hac": { status: "chan", note: "Tiếng nhạc du dương (mana đầu lượt; lúc triệu hồi thì chưa thể bị giải giới)" },
  "dieu-long-nho": { status: "chan", note: "Điểu long ấn: ấn đặt lúc vào sân (lúc đó chưa thể bị giải giới), ấn đã đặt là vĩnh viễn" },
  "giap-thu-dia-loi": { status: "chan", note: "Siêu giáp/Tích điện: skill qua cửa chung; plateTick bỏ cộng mana mộ và tích điện khi numb (lớp giáp vẫn hết hạn)" },
  "than-rong-bau-troi-osiris": { status: "chan", note: "Ảo thần/Lôi điện: godLive + settleThunder bỏ qua khi numb; thưởng hiến tế (vowMend, vowPierce) gỡ trong DISARM_KEEP; Sấm từ siêu dẫn qua cửa chung" },
  "lang-nha-bac": { status: "chan", note: "Trăng tròn (nội tại, giải giới thì tắt); Thủ lĩnh là skill chủ động" },
  "tieu-quy-co-sung": { status: "chan", note: "Hung hăng: hornStrike bỏ qua quái bị giải giới (numb)" },
  "tieu-quy-tinh-nghich": { status: "chan", note: "Rình rập: impAwake bỏ qua quái bị giải giới (passiveOff); choáng vẫn chạy" },
  "vua-huyen-thu-gazelle": { status: "chan", note: "Băng rừng: né đòn bỏ qua khi bị giải giới (gazelleReady có !passiveOff)" },
  "ac-quy-gilfer": { status: "chan", note: "Quỷ ám: giải giới lúc chết thì không ám; ám đã gắn vẫn chạy" },
  "ve-binh-khien-lon": { status: "chan", note: "Che chắn: giải giới (passiveOff) thì chặn như quái thường (tốn hành động, không mất phòng ngự); hồi 2 phòng ngự cuối lượt vẫn chạy nếu còn phần đã mất" },
  "duc-than-long-ra": { status: "chan", note: "Ảo thần: giải giới (numb) thì mất miễn nhiễm phép sát thương, tiêu diệt, rời sân và tắt skill bị động của mục tiêu; bất lợi vẫn hết cuối lượt chung" },
  "cu-than-binh-obelisk": { status: "chan", note: "Ảo thần (miễn nhiễm phép, dọn bất lợi, tắt bị động mục tiêu) và Xuyên chặn tắt khi giải giới (godOn dùng numb); Cú đấm và Nguồn năng lượng bị chặn như skill bấm" },
  "chien-binh-nam-cham-alpha": { status: "chan", note: "Điện lưu: giải giới tắt +thủ và phản đòn; Hút chạy lúc triệu hồi, Đẩy chạy khi bấm, Hoán vị từ trường chạy lúc rời sân" },
  "chien-binh-nam-cham-beta": { status: "chan", note: "Điện lưu là nội tại: giải giới tắt stack và +công; Hoán vị từ trường chạy lúc triệu hồi, Hút (bộ bài xuống sân) chạy lúc rời sân, Kích điện chạy khi bấm" },
  "sieu-ma-dao-kiem-si": { status: "chan", note: "Kiếm sĩ (gồm cướp lượt) và Hắc thuật đều là nội tại: giải giới (numb) thì không hồi máu, không +công, không khắc ấn, không cướp lượt" },
  "kiem-si-diet-rong": { status: "chan", note: "Rút kiếm + Diệt rồng: giải giới (numb) thì không hồi máu, không +công, không cướp lượt (cả khi rồng dùng skill nhắm nó); rồng được Trả đòn như thường" },
  "chien-binh-nam-cham-gramma": { status: "chan", note: "Điện lưu là nội tại: giải giới tắt stack; Đẩy chạy lúc triệu hồi, Hút chạy khi bấm, Hoán vị từ trường chạy lúc rời sân" },
  "chien-binh-nam-cham-valkyrion": { status: "chan", note: "Điện lưu, phản phòng ngự, Safe mode là nội tại: giải giới (passiveOff) thì không tích công/thủ/hồi máu, không phản, không tách 3 nam châm; Hoán vị từ trường là skill dùng được." },
  "slime-hoi-sinh": { status: "chan", note: "Thế mạng: giải giới (passiveOff) chỉ tắt tự chặn thay; hồi sinh và duy trì mana vẫn chạy" },
  "chimera": { status: "chan", note: "Hỗn thú và Cuồng nộ đều là nội tại: bị giải giới (numb) thì không đổi phòng ngự thành công và không tích công/đòn cuối" },
  "berfomet": { status: "chan", note: "Cuồng nộ là nội tại: bị giải giới (numb) thì không tích công từ phần phòng ngự đã chặn và không ra đòn cuối khi chết" },
  "te-giap-phi-thu": { status: "chan", note: "Giáp thép và Phi thú là nội tại (passiveOff): giải giới thì không kích và không bay đỡ" },
  "robot-mini": { status: "chan", note: "Cứu bồ chạy lúc vào sân (settleRescue), lúc đó chưa thể bị giải giới" },
  "thien-su-vo-hinh": { status: "chan", note: "Khoá 1 (monKeywords), Mũi tên thiên sứ (rút lá)" },
  "nang-va-gio": { status: "chan", note: "Gió dịu đi (breezeRises); Nắng ấm lên là kỹ năng chủ động, chặn ở cửa chung" },
  "tu-than-cua-nhung-la-bai": { status: "chan", note: "Gặt hồn (reapPlain bỏ phí tấn công như Đập phá, reapHand không huỷ lá)" },
  "chi-em-harpie": { status: "chan", note: "Chị em: Giải giới 1 lá là cả nhóm (trạng thái chung, settleKin)" },
  "harpie-chi-ca": { status: "chan", note: "Chị em (chung trạng thái); Giáp và Vuốt, Roi điện là lá phép trên tay" },
  "harpie-chi-thu": { status: "chan", note: "Chị em (chung trạng thái); Giáp và Vuốt, Roi điện là lá phép trên tay" },
  "harpie-em-ut": { status: "chan", note: "Chị em (chung trạng thái); Giáp và Vuốt, Roi điện là lá phép trên tay" },
  "chien-si-gam-nham": { status: "chan", note: "Khiên thú sĩ" },
  "yeu-tinh-chuc-phuc": { status: "chan", note: "hào quang, Ban phước" },
  "linh-chien-da-khong-lo": { status: "chan", note: "Tường thành" },
  "tho-den-tinh-nghich": { status: "chan", note: "né đòn" },
  "sua-hut-ma-phap": { status: "chan", note: "Phản phép" },
  kraken: { status: "chan", note: "Đắm tàu" },
  kizuran: { status: "chan", note: "Chịu đòn vì bạn" },
  "long-than-hoan": { status: "chan", note: "Biến hoá (settleDragon không mời khi disarmed), Linh hoạt (castDragon), nội tại Bạch hổ/Kiếm vương (numb, furyRun); dạng + chỉ số tạm gỡ trong DISARM_KEEP" },
  "chien-binh-ky-nhong": { status: "chan", note: "Linh hoạt (né đòn)" },
  "chien-binh-cuoi-rong": { status: "chan", note: "Linh hoạt, Cưỡi rồng" },
  "chien-binh-tho-den": { status: "chan", note: "Nhảy qua lại (né theo loại sát thương, về tay)" },
  "dong-ho-kho-doan": { status: "chan", note: "Tiktok" },
  "dong-ho-hung-bao": { status: "chan", note: "Tiktok" },
  "dong-ho-mong-manh": { status: "chan", note: "Tiktok" },
  "thien-than-be-nho": { status: "chan", note: "Tinh linh bé nhỏ" },
  "hiep-si-ho-ve": { status: "chan", note: "Kiếm hộ vệ, Lời chúc (gỡ oath), Học tập (vua/hậu bị giải giới thì không dạy)" },
  "hiep-si-huyen-bi": { status: "chan", note: "Kiếm (đòn ba phần), Khiên (tự tạo lá chắn/khiên phép); Điều động vẫn dùng (numb chặn)" },
  "my-dieu-nhan": { status: "chan", note: "Giáp và Vuốt, Roi điện" },
  "nu-chua-dieu-nhan": { status: "chan", note: "Giáp và Vuốt, Roi điện" },
  "the-than-cua-shien": { status: "chan", note: "Thế thân trên sân" },
  "phu-thuy-thoi-gian": { status: "chan", note: "Cường hoá Lão Hoá (nằm trong kỹ năng)" },
  "dau-si-bo-tot": { status: "chan", note: "Chiến lợi phẩm (bullAward)" },
  "ky-si-bong-toi": { status: "chan", note: "Thương xuyên phá (numb trong duoStrikeBody), Hiến tế (offerVow)" },
  "nha-ao-thuat-bong-toi": { status: "chan", note: "Phép thuật bóng đêm chỉ đánh dấu qua Quả cầu bóng tối (castOrb); Nghi thức (chaosRiteReady)" },
  "nu-phu-thuy-bong-dem": { status: "chan", note: "Ấn chú hắc thuật và Học trò tắt khi giải giới (nightActive dùng passiveOff); Hắc thuật sư tập sự và Quả cầu bóng đêm bị chặn như skill bấm" },
  "nha-ao-thuat-hon-mang": { status: "chan", note: "Phép thuật bóng tối tối thượng chỉ đánh dấu qua Liên hoàn hắc thuật (castChain)" },
  "mo-voi-ma-mut": { status: "chan", note: "Nguyền rủa: ám kẻ giao chiến (combatErode, settleGrave); lớp tự nguyền lúc triệu hồi vẫn dính" },
  "khung-long-vay-kiem": { status: "chan", note: "Vãy phá giáp (strikePair)" },
  "te-giac-be-con": { status: "chan", note: "Tiến hoá (đếm sát thương rhinoGuarded, settleRhino)" },
  "te-giac-hieu-thang": { status: "chan", note: "Vào đây (rhinoBrace, rhinoGrit), Tiến hoá" },
  "te-giac-chien-binh": { status: "chan", note: "Xông trận (rhinoGuarded), Vào đây" },
  "sau-non": { status: "chan", note: "Nở (kén ngừng đếm, không nở)" },
  "trai-tim-hai-long": { status: "chan", note: "Con nước lớn, Đại hồng thuỷ (nằm trong kỹ năng)" },
  "con-thinh-no-cua-hai-vuong": { status: "chan", note: "Hộ thần (gỡ oath), Đè nén (pressTide), Biển lặng" },
  "ke-san-moi-tu-than": { status: "chan", note: "Kẻ săn mồi tử thần (markPrey, preyKind)" },
  kazura: { status: "chan", note: "Săn bắt vì bạn (leechKazura), được che (kazuraSafe)" },
  "ke-giam-ho-linh-hon": { status: "chan", note: "Kiếm tiên (swordStrike, settleSword)" },
  "khong-lo-mot-mat": { status: "chan", note: "Đập phá (smashPlain, growSmash)" },
  "khong-lo-mac-giap": { status: "chan", note: "Đập phá" },
  "khong-lo-thu-linh": { status: "chan", note: "Đập phá" },
  "may-quay-thuong": { status: "chan", note: "các ô quay (nằm trong Quay thưởng, spinReel)" },
  "chien-binh-rong": { status: "chan", note: "Vảy rồng (scaly); nợ cũ vẫn trả" },
  "hiep-si-cua-vua": { status: "chan", note: "Lời chúc (gỡ ward), Kiếm tấn công (swordDue, swordSwing)" },
  "hiep-si-cua-hau": { status: "chan", note: "Lời chúc (gỡ oath), Đàm phán (startParley)" },
  "nu-chua-dieu-nhan-hoan-my": { status: "chan", note: "Giáp phản (plateBank, bankPlate)" },
  "ky-si-cuoi-rong": { status: "chan", note: "Mũi thương bị nguyền rủa, Lửa địa ngục (riding)" },
  "chien-binh-huyen-thoai": { status: "chan", note: "Chiến sư (withLegend), Bền bỉ" },
  "chan-ken": { status: "chan", note: "Chân kén (không đỡ hộ kén, không hồi máu)" },
  // Chỉ dùng từ tay
  "cuc-bong-ma-quai": { status: "tay", note: "Bông mềm" },
  "trieu-hoi-ac-ma": { status: "tay", note: "Khế ước ác ma: ký trên tay, hiến tế lúc triệu hồi" },
  "mat-xanh-huy-diet": { status: "tay", note: "Tế lễ: chỉ tính lúc triệu hồi" },
};
