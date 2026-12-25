// Sinh bởi docs/so-duyet/gen_tags.py từ sổ duyệt chữ lá. KHÔNG sửa tay.
import type { TaggedSkill } from "./card-tags.ts";

export const TAGGED_MONSTERS: Record<string, Record<string, TaggedSkill>> = {
 "Sangan": {
  "Gọi bầy": {
   "lines": [
    "Khi {mon|Sangan} {act|ra sân}, bạn {blood|bỏ} {ally|1 lá bài} {place|trên tay} để {act|rút ngẫu nhiên} {star1|2 lá quái thú 1 sao} khác nhau (khác {mon|Sangan}) từ {place|bộ bài}.",
    "Khi {mon|Sangan} đang {place|trên sân}, bạn có thể {act|hiến tế} nó để {act|triệu hồi} miễn phí {star1|1 quái thú 1 sao} khác, như một lượt {act|triệu hồi} thứ 2."
   ],
   "notes": [
    "Lượt {act|triệu hồi} này không tốn {mana|mana}, nhưng {mana|mana} của {foe|quái thú đó} vẫn tính vào mộ {mana|mana} như bình thường."
   ]
  }
 },
 "Robot mini": {
  "Cứu bồ": {
   "lines": [
    "Khi {mon|Robot mini} {act|được triệu hồi}, nếu {place|bộ bài} của bạn chỉ còn {ally|từ 8 quái thú trở xuống} và chỉ có {ally|tối đa 3 loại quái thú} khác nhau (không kể {mon|Robot mini}), bạn {act|chọn} {ally|1 trong số đó} rồi {act|lấy lên tay}.",
    "Nếu bạn có {mon|Long thần hoàn} hoặc {mon|Robot mini} {place|trên sân}, bạn có thể {act|triệu hồi} {mon|con còn lại} như {turn|1 lần} {act|triệu hồi} thêm {turn|trong lượt}."
   ]
  },
  "Lắp ghép": {
   "lines": [
    "{mon|Robot mini} {act|lắp ghép} với {mon|1 Long thần hoàn} {place|trên sân}, và {mon|Long thần hoàn} được tăng thêm {sheet-atk|1 công} và {hp|1 máu}."
   ],
   "notes": [
    "Lượt {act|triệu hồi} thêm này {turn|mỗi lượt} chỉ dùng được {turn|1 lần}, vẫn tốn {mana|mana} và cần đủ sao.",
    "Trong lúc lắp ghép, {mon|Robot mini} {mute|không hành động được}.",
    "Khi {mon|Long thần hoàn} {act|rời sân}, {mon|Robot mini} {act|trở về} tay bạn."
   ]
  }
 },
 "Thiên sứ vô hình": {
  "Mũi tên thiên sứ": {
   "lines": [
    "{spell|Nội tại}: khi {mon|Thiên sứ vô hình} {act|gây sát thương} lên {foe|người chơi đối thủ}, bạn {act|rút} {ally|1 lá bài}."
   ],
   "notes": [
    "Mang {spell|keyword Khoá 1}: {turn|trước khi} đánh hoặc dùng skill, {act|chọn} {foe|1 quái thú địch} để {mute|khoá hành động} của nó trong {place|hàng chờ} đó."
   ]
  }
 },
 "Kén ngài": {
  "Mọc chân": {
   "lines": [
    "{turn|Sau khi} {act|hoá kén}, kén mọc chân để tăng sức phòng ngự, giúp dễ sống sót hơn."
   ],
   "notes": [
    "{turn|Đầu lượt của bạn}, kén đếm thêm 1.",
    "Đủ {turn|4 lần} đếm, {mon|Kén ngài} có thể {evo|nở thành} {mon|Ngài Khổng lồ}. Đủ {turn|5 lần} đếm thì {evo|nở thành} {mon|Ngài Nữ hoàng}. Đủ {turn|6 lần} đếm thì {evo|nở thành} {mon|Ngài tối thượng}.",
    "Nếu kén {blood|chết} khi đã đếm từ mốc 4 trở lên, nó nở đúng thành con ngài của mốc đó."
   ]
  }
 },
 "Phù thuỷ rừng đen": {
  "Nguyền rủa": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {act|nguyền rủa} {foe|1 kẻ địch}: giảm {sheet-atk|3 công}, {mag|3 sát thương kỹ năng}, {def|2 thủ} và {mdef|2 thủ phép} của nó.",
    "{ally|Những nguyền rủa này} kéo dài {turn|6 lượt}."
   ],
   "notes": [
    "Nếu skill của {foe|kẻ địch} là {act|sát thương hỗn hợp}, thì giảm {mag|sát thương phép} và {phys|sát thương vật lý} trước."
   ]
  }
 },
 "Thế thân của shien": {
  "Thế thân": {
   "lines": [
    "Khi {mon|Thế thân của shien} đang {place|trên sân} và {ally|1 quái thú đồng minh} khác {foe|bị đối thủ nhắm đến}, nó nhận thay tất cả {atk|các đòn nhắm vào} {ally|quái thú đó}.",
    "{act|Khi đang} {place|trên tay} và {ally|1 quái thú đồng minh} khác {foe|bị đối thủ nhắm đến}, bạn {act|tiêu hao} {mana|1 mana} để {act|đổi chỗ} {mon|Thế thân của shien} với {ally|quái thú đó}."
   ],
   "notes": [
    "{ally|Quái thú đồng minh} về tay giữ nguyên trạng thái, và có thể {act|được triệu hồi} {turn|ở lượt sau} mà không {act|tiêu hao} {mana|mana}."
   ]
  }
 },
 "Nàng tiên giữ khoá": {
  "Tinh linh hộ mệnh": {
   "lines": [
    "Khi {ally|1 đồng minh} hoặc chính {mon|Nàng tiên giữ khoá} {foe|bị nhắm đến bởi 1 đòn sát thương}, bạn {act|tiêu hao} {mana|1 mana} để {act|tạo} {def|lá chắn} cho chúng."
   ]
  },
  "Tinh linh bé nhỏ": {
   "lines": [
    "{spell|Nội tại}: khi có {ally|đồng minh đầu tiên} {act|lao ra chặn đòn} thay cô {turn|trong lượt này}, bạn tự động {act|tiêu hao} {mana|1 mana} để {act|tạo} {def|lá chắn} cho {ally|đồng minh đó}."
   ]
  }
 },
 "Máy chém": {
  "": {
   "lines": [
    "{mon|Máy chém} không có skill, chỉ {act|tấn công} bằng {atk|đòn đánh thường}."
   ]
  }
 },
 "Rồng con": {
  "Hơi thở rồng": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {tru|gây 2 sát thương chuẩn} và {mag|1 sát thương phép} lên {foe|1 kẻ địch} hoặc lên {foe|người chơi}."
   ]
  }
 },
 "Khổng lồ 1 mắt": {
  "Đập phá": {
   "lines": [
    "{turn|Sau mỗi đòn đánh thường}, nó tăng {sheet-atk|vĩnh viễn 1 công}."
   ]
  }
 },
 "Sát nhân bắt giữ": {
  "Bắt Giữ": {
   "lines": [
    "{act|Tiêu hao} {mana|0 mana}, và không tính là hành động: {act|chọn} {foe|1 quái thú địch} rồi {mute|khoá cứng} nó {turn|đến hết lượt này}.",
    "{foe|Quái đó} hiện nguyên hình, {mute|bị khoá hành động}, và {mute|bị khoá} cả các buff phòng ngự {turn|có lợi}."
   ],
   "notes": [
    "{spell|Bắt Giữ} chỉ dùng được {turn|một lần mỗi lượt}."
   ]
  }
 },
 "Kẻ săn mồi tử thần": {
  "": {
   "lines": [
    "{mon|Kẻ săn mồi tử thần} {act|nhắm đến} {foe|1 mục tiêu nào đó}, gọi là {foe|con mồi}.",
    "Khi {blood|bị hạ}, nó liên tục {act|hồi sinh} và thay đổi loại sát thương cho đến khi {foe|con mồi} gục xuống.",
    "{turn|Mỗi lượt} bạn {act|tiêu hao} {mana|1 mana} để tiếp tục {act|truy sát} {foe|con mồi}."
   ],
   "notes": [
    "{turn|Sau khi} đã nhắm, nó chỉ {act|tấn công} được đúng con mồi đó."
   ]
  }
 },
 "Chiến binh lẫn khuất": {
  "Ẩn mình": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {act|tạo ra thế thân} ngay vị trí {mon|Chiến binh lẫn khuất} đang đứng.",
    "{act|Trong lúc ẩn mình}, nó có thể tuỳ ý {atk|ám sát} {foe|kẻ địch} mà không bị phản đòn, và {mag|sát thương} lúc đó là {tru|sát thương chuẩn}."
   ],
   "notes": [
    "{turn|Số cam} cho thấy quá trình ẩn thân đang bắt đầu."
   ]
  }
 },
 "Cơn thịnh nộ của hải vương": {
  "Hộ thần": {
   "lines": [
    "Nhận {def|1 lá chắn vật lý} và {ward|1 lá chắn phép vĩnh viễn}."
   ]
  },
  "Đè nén": {
   "lines": [
    "{turn|Mỗi lần} {foe|đối thủ có hành động nhắm vào phe bạn}, nó nhận thêm {sheet-atk|3 công}, và {spell|Cơn thịnh nộ của hải thần} được cộng thêm {mag|3 sát thương}."
   ]
  },
  "Cơn thịnh nộ của hải thần": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {mag|gây 2 + 3} × {turn|số lần bị đè nén} lên {foe|1 kẻ địch} hoặc {foe|người chơi đối thủ}."
   ]
  },
  "Biển lặng": {
   "lines": [
    "{turn|Sau khi} {act|tấn công} hoặc {act|thi triển} kỹ năng, {spell|Cơn thịnh nộ của hải thần} biến mất."
   ]
  }
 },
 "Sâu non": {
  "Hoá Kén": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {act|hoá kén}: kén có {sheet-atk|0 công}, {def|3 thủ}, {mdef|1 thủ phép} và {hp|4 máu}.",
    "Tiêu thêm {mana|1 mana} để {act|tạo} tối đa {hide|2 Chân kén}, giúp phòng ngự tốt hơn.",
    "Kén và {hide|Chân kén} {hp|hồi 1 máu} {turn|sau mỗi lượt}."
   ],
   "notes": [
    "{turn|Đầu lượt của bạn}, kén đếm thêm 1.",
    "Đủ {turn|4 lần} đếm, {mon|Kén ngài} có thể {evo|nở thành} {mon|Ngài Khổng lồ}. Đủ {turn|5 lần} đếm thì {evo|nở thành} {mon|Ngài Nữ hoàng}. Đủ {turn|6 lần} đếm thì {evo|nở thành} {mon|Ngài tối thượng}.",
    "Nếu kén chết khi đã đếm từ mốc 4 trở lên, nó nở đúng thành con ngài của mốc đó."
   ]
  }
 },
 "Phù thuỷ tí hơn": {
  "Cầu sấm": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {mag|gây sát thương phép} bằng 1 cộng với {ally|số sao hiện có của bạn}, lên {foe|đối thủ} hoặc lên {foe|1 quái thú địch}."
   ]
  }
 },
 "Tê giác bé con": {
  "Tiến hoá": {
   "lines": [
    "{act|Khi đã} {act|tích luỹ đủ} {mag|2 sát thương} từ các lần {atk|ra đòn}, {mon|Tê giác bé con} tự động {act|tiêu hao} {mana|1 mana} và {evo|tiến hoá} thành {ally|dạng tiếp theo}.",
    "Đồng thời nó {act|tự chuyển} ra vị trí {place|hàng trước}."
   ],
   "notes": [
    "{turn|Lúc} {evo|tiến hoá}, bạn xác nhận ô đặt {ally|quái thú dạng mới} trên màn {evo|Tiến hoá}, để lâu thì tự chọn."
   ]
  }
 },
 "Quái thú thiên sứ": {
  "Cầu nguyện": {
   "lines": [
    "{turn|Mỗi lần đến lượt}, bạn cần {act|tiêu hao} {mana|1 mana} để {spell|cầu nguyện}, {act|duy trì} {mon|Quái thú thiên sứ} {place|trên sân}."
   ]
  },
  "Ân huệ thiên sứ": {
   "lines": [
    "{act|Khi có} {mon|Quái thú thiên sứ} {place|trên sân}, bạn nhận thêm {mana|1 mana} {turn|mỗi khi đến lượt}."
   ]
  }
 },
 "Kuriboh": {
  "Phát nổ": {
   "lines": [
    "{spell|Nội tại}: {mon|Kuriboh} {act|tự phát nổ} khi {atk|giáp lá cà}, {tru|gây 1 sát thương chuẩn} lên {foe|quái thú đối đầu}."
   ]
  },
  "Cấp số nhân": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {mon|Kuriboh} {act|tự nhân đôi} {turn|sau khi} {blood|bị tiêu diệt}."
   ]
  }
 },
 "Thỏ đen tinh nghịch": {
  "Nhảy qua lại": {
   "lines": [
    "{mon|Thỏ đen tinh nghịch} có {act|khả năng né} {turn|60%} đối với các {atk|đòn đánh} vật lý."
   ],
   "notes": [
    "Các {mag|đòn đánh phép} và {act|sát thương hỗn hợp} sẽ không né được."
   ]
  }
 },
 "Chiến binh thỏ đen": {
  "Nhảy qua lại": {
   "lines": [
    "Khi {act|bị nhắm đến} bởi 1 đòn sát thương, {mon|Chiến binh thỏ đen} {act|tập trung} vào loại sát thương nhiều nhất gây ra, và có {turn|65%} {act|khả năng né} loại sát thương đó.",
    "Nếu né trượt, nó sẽ {act|nhảy về tay} ngay lập tức."
   ],
   "notes": [
    "Với {act|sát thương hỗn hợp}, nó phải {act|nhận} đủ lượng sát thương không né được trước khi về tay.",
    "Ta không thể {act|né} những đòn {act|sát thương} do {spell|phép} {act|phát động}"
   ]
  }
 },
 "Gã hề đáng sợ": {
  "Quả cầu bóng đêm": {
   "lines": [
    "{turn|Mỗi lượt}, bạn {act|tiêu hao} {mana|1 mana} để {mon|Gã hề đáng sợ} {act|tích luỹ} {spell|năng lượng bóng tối}.",
    "Tích đủ {turn|2 lần} thì {act|thi triển} được kỹ năng {mag|gây 6 sát thương phép}. Cứ thêm {turn|2 lần} {act|tích luỹ} thì {mag|gây thêm 4 sát thương phép}."
   ],
   "notes": [
    "{turn|Ở lượt của đối thủ}, năng lượng tự động tích luỹ mà không tốn {mana|mana}."
   ]
  }
 },
 "Phù thuỷ thời gian": {
  "Lão hoá": {
   "lines": [
    "{act|Chọn} {mon|1 quái thú} là {foe|đối thủ} hoặc {ally|đồng minh}.",
    "{ally|Đồng minh} ({star2|1 đến 3 sao}) tăng {turn|35% chỉ số}. {foe|Đối thủ} giảm {turn|35% chỉ số}."
   ]
  },
  "Cường hoá Lão hoá": {
   "lines": [
    "Vòng quay thời gian sẽ mở ra.",
    "Nếu thành công, {spell|Cường hoá Lão hoá} {act|tiêu diệt} ngay {foe|kẻ địch}. {ally|Đồng minh} đặc biệt thì {evo|tiến hoá}."
   ]
  },
  "Dòng chảy thời gian": {
   "lines": [
    "{act|Tiêu hao} {mana|2 mana} để ảnh hưởng của {spell|Cường hoá Lão hoá} lên tất cả các quân bài {place|trên sân}."
   ],
   "notes": [
    "Mọi buff và debuff đều làm tròn."
   ]
  }
 },
 "Long thần hoàn": {
  "Biến hoá": {
   "lines": [
    "{act|Khi bạn đạt} {star3|3 sao}, {turn|khi} {act|ra sân} và {turn|đầu mỗi lượt} của bạn, {act|chọn} 1 trong {spell|3 lá phép} {act|tạo ra} để {evo|biến hình}.",
    "{act|Khi bạn đạt} {star4|4 sao}, có thêm {spell|3 dạng biến hình} nữa, và chỉ số nhận từ {mon|Robot mini} {act|tăng gấp đôi}."
   ],
   "notes": [
    "{spell|Lá phép biến hình} đổi hình dáng của {mon|Long thần}, và có {act|hiệu ứng} ngay lập tức."
   ]
  },
  "Tiến hóa": {
   "lines": [
    "{act|Khi bạn đạt} {star4|5 sao}, {mon|Long thần hoàn} có thêm {turn|1 lần} {act|hành động} trong lượt, và buff nhận từ {skname|Linh hoạt} {act|tăng gấp ba}.",
    "{act|Khi bạn đạt} {star4|6 sao}, {act|hiệu ứng} dạng biến hình được lưu lại vĩnh viễn.",
    "{turn|Mỗi lần} {act|tấn công}, {mon|Long thần hoàn} có thể {act|hiến tế} {ally|1 quái 1 sao} để {sheet-atk|tăng 4 công} và nhận {atk|xuyên chặn}."
   ],
   "notes": [
    "Ở {star4|6 sao}, {mon|Long thần hoàn} mang cùng lúc tối đa 1 + x dạng, x là số {mon|Robot mini} đang {act|lắp ghép}. Mang đủ mà {evo|biến} thêm thì bỏ dạng cũ nhất."
   ]
  },
  "Linh hoạt": {
   "lines": [
    "{turn|Mỗi lần} {evo|đổi dạng}, {mon|Long thần} {hp|hồi 1 máu} và {sheet-atk|nhận 1 công} cho lần {act|tấn công} kế tiếp."
   ],
   "notes": [
    "{turn|Sau khi} {act|tấn công} xong, {mon|Long thần} {act|trở về} chỉ số gốc."
   ]
  }
 },
 "Điểu long nhỏ": {
  "Điểu long ấn": {
   "lines": [
    "Khi {act|được triệu hồi}, {mon|Điểu long nhỏ} để lại {ally|1 dấu ấn vĩnh viễn} {place|trên sân} của bạn.",
    "{turn|Mỗi khi} {ally|1 đồng minh} là {mon|chim} hoặc {mon|rồng} {act|được triệu hồi} sau đó, nó {act|kích ấn} và bạn thu lại {mana|1 mana}.",
    "Và {ally|quái thú} {act|kích ấn} nhận thêm {sheet-atk|1 công vĩnh viễn} và {mag|1 sát thương kỹ năng vĩnh viễn}."
   ],
   "notes": [
    "{ally|Mỗi ấn} chỉ kích được {turn|1 lần}.",
    "{hide|Quái ẩn mình} úp xuống thì tính là {act|triệu hồi} vào lúc {act|được lật} lên."
   ]
  }
 },
 "Hoa ăn thịt người": {
  "": {
   "lines": [
    "{mon|Hoa ăn thịt người} {mute|không đánh thường được}, và cũng {mute|không thể chặn} đòn."
   ]
  },
  "Hấp thụ": {
   "lines": [
    "Không tốn {mana|mana}: {act|chọn} {foe|1 quái thú của đối thủ} để {hp|cướp 2 máu tối đa} của nó.",
    "{mon|Hoa ăn thịt người} nhận đúng số {hp|máu} đã cướp vào cả {hp|máu tối đa} lẫn {hp|máu hiện tại}."
   ],
   "notes": [
    "Nếu {foe|quái thú đó} còn ít hơn {hp|2 máu} thì chỉ cướp được bằng số máu còn lại, và hết máu thì {blood|bị hạ gục}."
   ]
  }
 },
 "Rồng canh pháo đài": {
  "Lộ diện": {
   "lines": [
    "{act|Tiêu hao} {mana|0 mana} để {act|làm lộ diện} {foe|tất cả quái thú trên tay của đối thủ}."
   ]
  },
  "Hoả cầu": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {act|phóng} {spell|cầu lửa}: giảm {mdef|2 thủ phép} và {mag|gây 2 sát thương phép} lên {foe|1 kẻ địch} hoặc lên {foe|người chơi}."
   ]
  }
 },
 "Chiến sĩ gặm nhắm": {
  "Khiên thú sĩ": {
   "lines": [
    "{act|Khi đang ở} {act|trạng thái phòng thủ}, bạn {act|tiêu hao} {mana|1 mana} để {mon|Chiến sĩ gặm nhắm} tăng {turn|gấp đôi} {def|thủ} và {mdef|thủ phép}, đồng thời tăng thêm {hp|2 máu tối đa}."
   ]
  }
 },
 "Thánh tinh linh": {
  "Lời chúc phúc của tinh linh": {
   "lines": [
    "Khi {mon|Thánh tinh linh} đang {place|trên sân}, các {ally|quái thú khác của bạn} được tăng {def|1 thủ} và {mdef|1 thủ phép}."
   ]
  },
  "Ban phước": {
   "lines": [
    "Nội tại: {turn|Mỗi lượt}, {turn|lần đầu} 1 {ally|quái thú đồng minh} {act|tấn công} hoặc {act|chặn đòn}, {act|ban phước} cho {ally|quái thú đó}, tăng {sheet-atk|2 công} và {mag|2 sát thương kỹ năng} khi {act|lao lên}, và {def|2 phòng ngự} khi {act|lao ra chặn đòn}."
   ]
  }
 },
 "Mộ voi ma mút": {
  "Nguyền rủa": {
   "lines": [
    "{turn|Khi} {mon|ta} được {act|triệu hồi}, {act|nguyền rủa} lên {mon|chính ta}, {turn|đầu mỗi lượt} sẽ chịu {tru|1 sát thương chuẩn} {turn|trong 4 lượt}, và {mute|ngăn chặn} mọi hiệu ứng {hp|hồi máu}.",
    "{act|Ám lời nguyền} lên mọi {foe|kẻ địch} từng {atk|giáp lá cà} với {mon|ta}."
   ]
  }
 },
 "Ong khổng lồ": {
  "Kim châm tê liệt": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {mute|gây tê liệt} 1 quái thú {turn|trong 5 lượt}."
   ]
  }
 },
 "Lính chiến đá khổng lồ": {
  "Tường thành": {
   "lines": [
    "{spell|Nội tại}: khi {mon|Lính chiến đá khổng lồ} đang {place|trên sân}, {foe|quái thú địch} {mute|không thể chọn mục tiêu tấn công} nào khác ngoài nó.",
    "{spell|Nội tại}: với {atk|mỗi đợt công kích}, {def|thủ} và {mdef|thủ phép} của nó giảm đi 1."
   ]
  }
 },
 "Khủng long vãy kiếm": {
  "Vãy phá giáp": {
   "lines": [
    "Khi {atk|giáp lá cà} với {foe|quái thú địch}, {mon|Khủng long vãy kiếm} làm giảm {def|2 thủ} của nó."
   ]
  }
 },
 "Tinh linh đàn hạc": {
  "Tiếng nhạc du dương": {
   "lines": [
    "Khi {act|được triệu hồi}, {mon|Tinh linh đàn hạc} {act|trao} {mana|2 mana} vào {place|mộ mana} của bạn.",
    "{turn|Đầu mỗi lượt của bạn}, bạn nhận thêm {mana|1 mana}."
   ]
  }
 },
 "Sứa hút ma pháp": {
  "Phản phép": {
   "lines": [
    "Khi {foe|bất kỳ quái thú nào tấn công phép thuật} vào nó, {mon|Sứa hút ma pháp} {act|tiêu diệt} ngay {foe|quái thú đó}."
   ],
   "notes": [
    "{mag|Tấn công phép thuật} là {atk|đòn tấn công} có {mag|nhiều sát thương phép hơn}."
   ]
  }
 },
 "Kraken": {
  "Đắm tàu": {
   "lines": [
    "Khi {foe|bất kỳ quái thú nào tấn công vật lý} vào nó, {mon|Kraken} {act|tiêu diệt} ngay {foe|quái thú đó}."
   ],
   "notes": [
    "{phys|Tấn công vật lý} là {atk|đòn tấn công} có {phys|nhiều sát thương vật lý hơn}."
   ]
  }
 },
 "Nắng và gió": {
  "Gió dịu đi": {
   "lines": [
    "Khi {act|đang ẩn mình} và {foe|bị nhắm đến bởi 1 quái thú}, {mon|Nắng và gió} {act|chặn} {atk|đòn tấn công đó}, {act|thổi bay} {mana|1 ngọc mana} và {mana|1 mana} trong {place|mộ} của {foe|đối thủ}."
   ]
  },
  "Nắng ấm lên": {
   "lines": [
    "{act|Tiêu hao} {mana|2 mana} để {tru|gây 1 sát thương chuẩn} lên toàn bộ quái thú {place|trên sân} và {ally|người chơi hai bên}. Đồng thời {act|trả lại} {mana|1 mana} {turn|sau khi} {act|thi triển} thành công."
   ]
  }
 },
 "Rùa máy bắn đá": {
  "Pháo kích": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}: {act|dùng} {ally|1 quái thú} đang {place|trên sân} của mình làm {ally|đạn pháo}.",
    "{tru|Gây sát thương chuẩn} bằng {turn|65%} {hp|máu} của {ally|quái thú đó} cộng với {ally|số sao của nó}, lên {foe|1 mục tiêu} (quái thú, người chơi hoặc tường thành)."
   ]
  }
 },
 "Người tiền sử dung nham": {
  "Săn bắt vì bạn": {
   "lines": [
    "Khi {act|tấn công}, {mag|sát thương} ăn vào {hp|máu} của {foe|mục tiêu} sẽ được hồi cho {mon|Người tiền sử đất}. Phần {ally|sát thương dư} thì hồi cho {mon|Người tiền sử dung nham}."
   ]
  },
  "Ngủ đông": {
   "lines": [
    "{mon|Người tiền sử dung nham} {mute|không thể bị chọn làm mục tiêu tấn công} và cũng {mute|không thể làm gì} {turn|trong 2 lượt đầu} {act|ra sân}."
   ],
   "notes": [
    "Điểm số phía trên là số {hp|máu ảo} mà {mon|Người tiền sử dung nham} hiện có (do {mon|Người tiền sử đất} kiếm được)."
   ]
  }
 },
 "Người tiền sử đất": {
  "Chịu đòn vì bạn": {
   "lines": [
    "{ally|Sát thương Người tiền sử đất nhận được} biến thành {act|điểm tích luỹ}. Điểm này tạo thành {ally|giáp ảo} cho {mon|Người tiền sử dung nham}, giúp hắn tự tin hơn khi giao tranh."
   ],
   "notes": [
    "Điểm số hiện trên lá là điểm do {mon|Người tiền sử dung nham} kiếm được, nó sẽ {hp|hồi máu} cho {mon|Người tiền sử đất}."
   ]
  }
 },
 "Kiếm sĩ tiên tộc": {
  "Kiếm tiên": {
   "lines": [
    "Sau khi {foe|ra đòn}, {mag|sát thương gây ra} sẽ chuyển thành {hp|hồi máu} cho 1 {ally|quái thú đồng minh} mất máu nhiều nhất, hoặc là {ally|người chơi}.",
    "{hp|Hồi máu dư} ra sẽ chuyển thành {sheet-atk|công} cho {mon|ta} cho đòn đánh kế tiếp."
   ],
   "notes": [
    "{mag|Sát thương cộng thêm} không thể chuyển thành buff. Nên máu được hồi luôn tối đa là {hp|3}."
   ]
  }
 },
 "Quả trứng sinh mệnh": {
  "Sinh mệnh mới": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} ({turn|lần đầu}; {turn|các lần sau} {mana|0 mana}), bạn {blood|bỏ} {ally|1 lá bài} bạn {act|chọn} {place|trên tay}, {foe|đối phương} {blood|bỏ} {foe|1 lá ngẫu nhiên}, sau đó {ally|cả hai bên} đều {act|rút} 1 lá bài.",
    "Nếu đây là {turn|lần đầu} kích hoạt {spell|Sinh mệnh mới} thì bạn {act|rút} thêm {ally|1 lá}."
   ]
  }
 },
 "Tử thần của những lá bài": {
  "Gặt hồn": {
   "lines": [
    "{spell|Nội tại}: {act|tiêu hao} {mana|1 mana} để {act|tấn công}. Khi {act|tấn công} trúng {foe|người chơi đối thủ}, {foe|đối thủ} phải {blood|huỷ} {foe|1 lá ngẫu nhiên} {place|trên tay}."
   ]
  }
 },
 "Đồng hồ khó đoán": {
  "Tiktok": {
   "lines": [
    "Khi {act|ra sân}, bạn {act|chọn} 1 trong 2 trạng thái: {mon|Đồng hồ hung bạo} hoặc {mon|Đồng hồ mỏng manh}.",
    "Đồng hồ {act|tự chuyển đổi} trạng thái {turn|mỗi 2 lượt}.",
    "{mon|Đồng hồ hung bạo}: {sheet-atk|5 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|6 máu}, {atk|ra đòn} bằng {mag|đòn đánh phép}.",
    "{mon|Đồng hồ mỏng manh}: {sheet-atk|0 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|1 máu}."
   ],
   "notes": [
    "Khi {hide|bị úp}, đồng hồ không tự chuyển đổi trạng thái và mặc định ở trạng thái {mon|hung bạo}."
   ]
  }
 },
 "Đồng hồ hung bạo": {
  "Tiktok": {
   "lines": [
    "Khi {act|ra sân}, bạn {act|chọn} 1 trong 2 trạng thái: {mon|Đồng hồ hung bạo} hoặc {mon|Đồng hồ mỏng manh}.",
    "Đồng hồ {act|tự chuyển đổi} trạng thái {turn|mỗi 2 lượt}.",
    "{mon|Đồng hồ hung bạo}: {sheet-atk|5 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|6 máu}, {atk|ra đòn} bằng {mag|đòn đánh phép}.",
    "{mon|Đồng hồ mỏng manh}: {sheet-atk|0 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|1 máu}."
   ],
   "notes": [
    "Khi {hide|bị úp}, đồng hồ không tự chuyển đổi trạng thái và mặc định ở trạng thái {mon|hung bạo}."
   ]
  }
 },
 "Đồng hồ mỏng manh": {
  "Tiktok": {
   "lines": [
    "Khi {act|ra sân}, bạn {act|chọn} 1 trong 2 trạng thái: {mon|Đồng hồ hung bạo} hoặc {mon|Đồng hồ mỏng manh}.",
    "Đồng hồ {act|tự chuyển đổi} trạng thái {turn|mỗi 2 lượt}.",
    "{mon|Đồng hồ hung bạo}: {sheet-atk|5 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|6 máu}, {atk|ra đòn} bằng {mag|đòn đánh phép}.",
    "{mon|Đồng hồ mỏng manh}: {sheet-atk|0 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|1 máu}."
   ],
   "notes": [
    "Khi {hide|bị úp}, đồng hồ không tự chuyển đổi trạng thái và mặc định ở trạng thái {mon|hung bạo}."
   ]
  }
 },
 "Đôi mắt trấn giữ": {
  "Giải giới": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}, {act|chọn} {foe|1 quái thú địch} và {mute|vô hiệu hoá} nó {turn|trong lượt này}."
   ],
   "notes": [
    "{foe|Quái thú} {mute|bị vô hiệu hoá} không kích hoạt được bất kỳ skill nào, bị loại bỏ hết tất cả buff và quay về hình dạng ban đầu."
   ]
  }
 },
 "Chiến binh kỳ nhông": {
  "Linh hoạt": {
   "lines": [
    "Khi {foe|bị nhắm đến bởi} {mag|sát thương từ 5 trở lên}, {mon|Chiến binh kỳ nhông} tăng {act|khả năng né} {atk|đòn đó} lên 65%."
   ]
  }
 },
 "Hiệp sĩ của vua": {
  "Khiên": {
   "lines": [
    "{turn|Trước lần nhận sát thương đầu tiên trong lượt}, nó tăng {def|4 thủ} hoặc {mdef|4 thủ phép} tuỳ loại sát thương sắp nhận."
   ]
  },
  "Lời thề": {
   "lines": [
    "{turn|Lần đầu} nó {act|kích hoạt skill}, nó {act|gọi} {mon|Hiệp sĩ của hậu} từ {place|bộ bài} {place|lên tay}."
   ],
   "notes": [
    "Nếu {mon|Hiệp sĩ của hậu} đã có {place|trên tay} hoặc {place|trên sân} thì {act|rút} {ally|1 lá bài}. Lần đầu được tính lại mỗi khi nó vào sân."
   ]
  },
  "Kiếm": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để tăng {sheet-atk|3 công} khi {act|tấn công}."
   ]
  }
 },
 "Hiệp sĩ của hậu": {
  "Khiên": {
   "lines": [
    "{turn|Trước lần nhận sát thương đầu tiên trong lượt}, nó tăng {def|4 thủ} hoặc {mdef|4 thủ phép} tuỳ loại sát thương sắp nhận."
   ]
  },
  "Lời thề": {
   "lines": [
    "{turn|Lần đầu} nó {act|kích hoạt skill}, nó {act|gọi} {mon|Hiệp sĩ của vua} từ {place|bộ bài} {place|lên tay}."
   ],
   "notes": [
    "Nếu {mon|Hiệp sĩ của vua} đã có {place|trên tay} hoặc {place|trên sân} thì {act|rút} {ally|1 lá bài}. Lần đầu được tính lại mỗi khi nó vào sân."
   ]
  },
  "Kiếm": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để tăng {sheet-atk|3 công} khi {act|tấn công}."
   ]
  }
 },
 "Harpie Lady": {
  "Giảo hoạt": {
   "lines": [
    "Khi {act|được triệu hồi} và {turn|khi bắt đầu mỗi lượt đấu thứ 3} (không tính lượt {act|triệu hồi}), bạn {act|tạo} 1 {spell|lá phép của chính cô ấy} {place|trên tay}."
   ]
  },
  "Càng xinh đẹp": {
   "lines": [
    "{turn|Mỗi lần} bạn {act|chọn} {mon|Harpie Lady} làm mục tiêu, cô ấy được tăng {sheet-atk|1 công} và {hp|1 máu tối đa} {turn|trong 3 lượt}, và {hp|hồi 1 máu}."
   ]
  },
  "Tiến hoá": {
   "lines": [
    "{act|Khi cô ấy} {act|thi triển} {turn|4 hành động}, cô ấy {evo|tiến hoá}."
   ],
   "notes": [
    "Các {spell|lá phép của Harpie Lady} bị {blood|loại bỏ} khi không còn {mon|Harpie Lady} nào {place|trên sân}. {mon|Harpie Lady} bị chọn làm mục tiêu của các lá phép đó {mute|không thể hành động} {turn|trong lượt đó}; {mon|Harpie Lady} đã hành động rồi thì {mute|không thể bị chọn} làm mục tiêu."
   ]
  }
 },
 "Khổng lồ mặc giáp": {
  "Đập phá": {
   "lines": [
    "{turn|Sau mỗi đòn đánh thường}, nó tăng {sheet-atk|vĩnh viễn 1 công}."
   ]
  }
 },
 "Phù thuỷ tập sự": {
  "Cầu sấm": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {mag|gây sát thương phép} bằng 2 cộng với {ally|số sao hiện có của bạn}, lên {foe|đối thủ} hoặc lên {foe|1 quái thú địch}."
   ]
  }
 },
 "Tê giác hiếu thắng": {
  "Vào đây": {
   "lines": [
    "{mon|Tê giác hiếu thắng} nhận {hp|1 máu vĩnh viễn} {turn|trước mỗi lần nhận sát thương}, và {turn|mỗi khi} {act|hạ gục} {foe|1 kẻ địch}."
   ]
  },
  "Tiến hoá": {
   "lines": [
    "Khi {act|tích luỹ đủ} {mag|5 sát thương} từ các lần {atk|ra đòn}, {mon|Tê giác hiếu thắng} tự động {act|tiêu hao} {mana|1 mana} và {evo|tiến hoá} thành {ally|dạng tiếp theo}. {turn|Sau khi} {evo|tiến hoá} xong, nó {act|di chuyển} lên {place|hàng phía trước}."
   ]
  }
 },
 "Kiếm sĩ lửa thiêng": {
  "Vệt lửa": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {mag|gây 4 sát thương phép} lên {foe|1 kẻ địch}."
   ]
  },
  "Truy cùng diệt tận": {
   "lines": [
    "{turn|Sau đòn phép đầu tiên}, có thể {act|tiêu thêm} {hp|2 máu} để {mag|gây thêm 4 sát thương phép} một lần nữa."
   ]
  },
  "Hoả thần long": {
   "lines": [
    "{act|Tiêu hao thêm} {hp|3 máu} và {mana|1 mana} để {mag|gây 4 sát thương phép} và {tru|2 sát thương chuẩn}."
   ]
  }
 },
 "Đấu sĩ bò tót": {
  "Chiến lợi phẩm": {
   "lines": [
    "Khi {act|hạ gục} {foe|mục tiêu} trong chiến trường, {mon|Đấu sĩ bò tót} nhận điểm: {star2|quái 1 đến 3 sao} cho 2 điểm, {star3|quái 4 sao} cho 3 điểm, {star4|quái từ 5 sao} cho 4 điểm.",
    "2 điểm đầu tiên dùng để {hp|hồi máu}. Điểm dư sau đó chuyển thành {hp|máu tối đa}, {sheet-atk|công}, rồi {def|thủ} và {mdef|thủ phép}."
   ]
  }
 },
 "Rồng bọc trứng": {
  "Thế công": {
   "lines": [
    "Tăng {sheet-atk|4 công}."
   ]
  },
  "Thế thủ": {
   "lines": [
    "Tăng {def|2 thủ} và {mdef|2 thủ phép}, và {mute|không được tấn công}. {turn|Hết lượt} ở thế thủ thì {hp|hồi 3 máu}."
   ]
  }
 },
 "Trái tim hải long": {
  "Triều lên": {
   "lines": [
    "{mag|Gây 4 sát thương phép} lên {foe|1 kẻ địch}."
   ]
  },
  "Con nước lớn tàn phá": {
   "lines": [
    "{act|Tiêu hao thêm} {mana|1 mana}: {mag|gây 5 sát thương phép} và thêm {foe|1 kẻ địch ngẫu nhiên}."
   ]
  },
  "Đại hồng thuỷ huỷ diệt": {
   "lines": [
    "{act|Tiêu hao thêm} {mana|2 mana}: {mag|gây 6 sát thương phép} lên {foe|tất cả kẻ địch}."
   ]
  },
  "Ngập lụt": {
   "lines": [
    "{foe|Kẻ bị đòn này hạ} thì {foe|đối phương} {mute|không dùng được ô đó} {turn|đến hết lượt kế của họ}."
   ]
  }
 },
 "Máy ném bom hình nhện": {
  "Súng phóng lựu": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. {act|Chọn} {foe|1 mục tiêu}.",
    "{act|Tạo} cơn mưa bom {skname|5 quả}, mỗi quả {tru|1 sát thương chuẩn}, nhằm đa phần vào {foe|mục tiêu chính} và lạc đạn bay đến {foe|quái địch khác} hoặc {foe|người chơi địch}."
   ]
  }
 },
 "Triệu hồi ác ma": {
  "Khế ước ác ma": {
   "lines": [
    "{act|Khi bạn có ít nhất} {star3|4 sao}, có thể {act|hiến dâng} linh hồn cho {mon|ác ma} để {act|triệu hồi} {mon|Triệu hồi ác ma}.",
    "Khế ước cần {mana|1 mana} khi {act|triệu hồi}, và mỗi {mana|mana} {act|duy trì} thời gian của {mon|ác ma} thêm {turn|2 lượt}."
   ]
  },
  "Sấm địa ngục": {
   "lines": [
    "Tốn {mana|0 mana}. {mag|Gây 5 sát thương phép} lên {foe|1 kẻ địch}.",
    "{foe|Kẻ địch} {mute|đang ẩm ướt} nhận thêm {mag|2 sát thương}; {atk|đòn lan} sang {foe|kẻ địch khác} cũng {mute|đang ẩm ướt} thì cũng nhận thêm {mag|2 sát thương}."
   ]
  }
 },
 "Hắc ám kỵ sĩ Gaia": {
  "Kỵ pháp": {
   "lines": [
    "Khi {atk|giáp lá cà}, nó được nhận {sheet-atk|3 công}, {def|2 thủ} hoặc {hp|2 máu tối đa}.",
    "Nếu {foe|đối thủ} có {sheet-atk|công cao hơn} hoặc là {star4|quái 5 sao trở lên}, chiến ý cho phép nó thêm 1 lựa chọn."
   ]
  },
  "Hiến tế": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. {mon|Hắc ám kỵ sĩ Gaia} đi qua con đường hỗn mang {turn|trong 5 lượt}, {act|hiến tế} linh hồn: {sheet-atk|công}, {def|thủ} và {mdef|thủ phép} về 0, và {mute|không thể hành động}.",
    "{turn|Mỗi} {star1|quái thú 1 sao} {act|triệu hồi} {turn|trong khoảng thời gian này} sẽ làm {ally|mồi} cho {act|hiến tế}: {mon|Hắc ám kỵ sĩ Gaia} tăng {def|1 thủ} và {mdef|1 thủ phép}, và {hp|hồi 1 máu} {turn|cuối lượt đấu}.",
    "{turn|Sau khi} băng qua hỗn mang, linh hồn kỵ sĩ quay về, {evo|tiến hoá} thể xác, {act|giải} mọi {mute|trạng thái bất lợi} và {hp|hồi đầy máu}. {evo|Hoá thành} {mon|Chiến binh huyền thoại}."
   ]
  }
 },
 "Rồng trắng mắt xanh": {
  "Cầu sấm ánh sáng": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. {atk|Đòn tấn công tiếp theo} thành {spell|tia sáng huỷ diệt}, {tru|gây sát thương chuẩn} bằng đúng {sheet-atk|công} của nó. {turn|Sau đòn đó}, nó trở lại {atk|đánh thường}."
   ]
  }
 },
 "Mắt đỏ tàn phá": {
  "Cầu lửa địa ngục": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. Nó {act|khạc} {spell|quả cầu lửa địa ngục}, {act|gây sát thương hỗn hợp} ({phys|4 vật lý}, {mag|5 phép} và {tru|2 chuẩn}) lên {foe|quái thú trúng đòn}.",
    "Nếu {act|tiêu diệt} {foe|quái thú đó} mà {ally|sát thương còn dư} từ 6 trở lên, nó {act|gây} {ally|sát thương còn dư} lên {foe|tất cả quái thú còn lại của kẻ địch}."
   ]
  }
 },
 "Thương quản long": {
  "Cò quay": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. {ally|Ba nòng}, {ally|mỗi nòng} có tỉ lệ {turn|45%} được {act|bắn}.",
    "{ally|Nòng 1}: {phys|gây 6 sát thương vật lý}.",
    "{ally|Nòng 2}: {mag|gây 5 sát thương phép}.",
    "{ally|Nòng 3}: {tru|gây 4 sát thương chuẩn}.",
    "{ally|Mỗi nòng} {act|chọn} {foe|1 kẻ địch ngẫu nhiên}, và {ally|các nòng} {act|nhắm vào} {foe|những kẻ địch khác nhau}."
   ]
  }
 },
 "Máy quay thưởng": {
  "Quay thưởng": {
   "lines": [
    "{turn|Mỗi lượt} {act|quay thưởng} {turn|1 lần}; {turn|lượt quay} không ảnh hưởng đến hành động.",
    "Nếu vòng quay {act|trúng} 2 ô giống nhau thì nhận được {act|hiệu ứng}. {act|Quay trượt} thì {mag|tăng sát thương} cho {spell|Con bạc nổi giận}.",
    "{spell|Số 7}: nhận mọi {turn|hiệu ứng có lợi}. ({evo|Cường hoá}: nhận mọi {act|hiệu ứng} {evo|cường hoá}.)",
    "{spell|Kiếm}: tăng {sheet-atk|vĩnh viễn 2 công}. ({evo|Cường hoá}: thêm {sheet-atk|2 công}.)",
    "{spell|Khiên}: tăng {def|vĩnh viễn 1 thủ} và {mdef|1 thủ phép}. ({evo|Cường hoá}: thêm {def|1 thủ} và {mdef|1 thủ phép}.)",
    "{spell|Thập tự}: {hp|hồi 3 máu}; {hp|máu dư} thành {hp|máu tối đa}. ({evo|Cường hoá}: thêm {hp|3 máu tối đa}.)",
    "{spell|Số 6}: {blood|mất 2 máu}. ({evo|Cường hoá}: {blood|tự huỷ}.)"
   ]
  },
  "Con bạc nổi giận": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}, {act|chọn} 1 đối tượng kể cả người chơi, {mag|gây sát thương phép} bằng {turn|số lần quay trượt} cộng thêm {mag|3}."
   ],
   "notes": [
    "{evo|Cường hoá} là khi vòng quay ra {act|3 ô giống nhau}."
   ]
  }
 },
 "Nữ chúa điểu nhân": {
  "Lông vũ": {
   "lines": [
    "{spell|Mỗi kỹ năng} chỉ {act|dùng} {turn|1 lần} rồi {blood|biến mất}."
   ]
  },
  "Tiến hoá": {
   "lines": [
    "{act|Khi đã có đủ} {spell|4 kỹ năng} và thêm {turn|2 hành động} của cô ấy kể từ lúc {evo|tiến hoá}, cô ấy sẽ chờ {ally|dạng hoàn mỹ}."
   ]
  }
 },
 "Rồng ngàn tuổi": {
  "Hơi thở rồng": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {tru|gây 3 sát thương chuẩn} và {mag|4 sát thương phép} lên {foe|1 kẻ địch} hoặc lên {foe|người chơi địch}."
   ]
  }
 },
 "Ngài Nữ hoàng": {
  "Thổi độc": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}, {mag|gây 5 sát thương phép} lên {foe|tất cả quái thú địch}.",
    "{act|Gây} cho chúng {spell|độc} {turn|trong 5 lượt}, {mag|gây thêm 1 sát thương} {turn|mỗi lượt}, {turn|gấp đôi} vào {turn|đầu lượt đối thủ}.",
    "{spell|Độc} cộng dồn nếu {act|thi triển} kỹ năng {turn|nhiều lần}."
   ]
  }
 },
 "Kỵ sĩ cưỡi rồng": {
  "Mũi thương bị nguyền rủa": {
   "lines": [
    "Các {atk|đòn đánh} của ông ấy luôn có ít nhất {tru|4 sát thương chuẩn}."
   ]
  },
  "Lửa địa ngục": {
   "lines": [
    "{turn|Mỗi khi} ông ấy {atk|giáp lá cà}, {foe|các kẻ địch còn lại} đều bị {spell|lửa địa ngục} {tru|gây 2 sát thương chuẩn}."
   ]
  }
 },
 "Rồng ác ma": {
  "Hoả cầu địa ngục": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. Hắn {act|khạc} {spell|quả cầu lửa địa ngục}, {act|gây sát thương hỗn hợp} ({phys|5 vật lý}, {mag|6 phép} và {tru|3 chuẩn}) lên {foe|quái thú trúng đòn}.",
    "Nếu {act|tiêu diệt} {foe|quái thú đó} mà {ally|sát thương còn dư} từ 7 trở lên, nó {act|gây} {ally|sát thương còn dư} lên {foe|tất cả quái thú còn lại của kẻ địch}."
   ]
  }
 },
 "Nữ chúa điểu nhân hoàn mỹ": {
  "Giáp phản": {
   "lines": [
    "{mag|Sát thương} bị {def|thủ} hoặc {mdef|thủ phép} {act|chặn lại} được {act|cộng} vào {atk|đòn đánh sau}.",
    "{mag|Phép 6} vào {mdef|thủ phép 3} thì {act|tích} {mag|3}. {phys|Vật lý 2} vào {def|thủ 3} thì {act|tích} {mag|2}.",
    "{act|Đang giáp lá cà} thì phần {act|vừa chặn} dành cho {atk|đòn sau}, không {act|cộng} vào {atk|đòn này}."
   ]
  },
  "Gió xoáy": {
   "lines": [
    "{blood|Thổi bay} {foe|1 phép ngẫu nhiên của địch}.",
    "{turn|Lượt sau} {mute|không được rút bài}.",
    "Không tính là {act|đã hành động}."
   ]
  },
  "Dụ dỗ": {
   "lines": [
    "{act|Dụ} {foe|1 quái địch đánh thường} vào {ally|1 quái của ta}.",
    "{foe|Quái địch vẫn hành động được} {turn|ở lượt sau}."
   ]
  },
  "Roi sấm": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}.",
    "{atk|Đòn đánh kế tiếp} thành {mag|sát thương phép}, gồm {sheet-atk|công} và mọi {mag|sát thương đã tích}.",
    "Không tính là {act|đã hành động}."
   ]
  }
 },
 "Chiến binh huyền thoại": {
  "Chiến sư": {
   "lines": [
    "{mon|Chiến binh huyền thoại} nhận {sheet-atk|3 công}, {def|2 thủ} và {hp|2 máu tối đa} {turn|trong chiến đấu}."
   ]
  },
  "Bền bỉ": {
   "lines": [
    "{act|Giữ} buff {spell|Hiến Tế}. {ally|Mỗi quái} đã {act|hiến tế} {act|cộng} cho nó {sheet-atk|1 công}, {def|1 thủ}, {mdef|1 thủ phép}, {hp|1 máu} và {act|khả năng} {hp|hồi 1 máu} {turn|mỗi cuối lượt}."
   ]
  }
 },
 "Ngài tối thượng": {
  "Thổi độc": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}, {mag|gây 6 sát thương phép} lên {foe|tất cả quái thú địch}.",
    "{act|Gây} cho chúng {spell|độc} {turn|vĩnh viễn}, {mag|gây thêm 1 sát thương} {turn|mỗi lượt}, {turn|gấp đôi} vào {turn|đầu lượt đối thủ}.",
    "{spell|Độc} cộng dồn nếu {act|thi triển} kỹ năng {turn|nhiều lần}."
   ]
  }
 },
 "Chân kén": {
  "": {
   "lines": [
    "{act|Khi còn} {place|trên sân}, {ally|toàn bộ sát thương} {mon|Kén ngài} phải chịu được {act|chuyển} sang {mon|Chân kén}."
   ]
  }
 },
 "Chiến binh rồng": {
  "Vảy rồng": {
   "lines": [
    "{ally|Mọi sát thương nhận vào} được chia ra nhận dần {turn|trong 3 lượt}."
   ]
  }
 },
 "Ma đạo sĩ": {
  "Ma đạn": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}, {act|bắn} {turn|3 phát} liên tục, {mag|sát thương} tăng dần theo từng loại ma đạn, từ {mag|1} rồi {mag|2} và loạt cuối là {mag|4}."
   ]
  }
 },
 "Lời nguyền của rồng": {
  "Địa ngục lửa": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. {tru|Gây 2 sát thương chuẩn} lên {foe|mọi quái địch} {place|trên cùng 1 hàng}.",
    "Đồng thời {mute|vô hiệu hoá} tác dụng {place|môi trường} của {foe|đối thủ} trong {turn|4 lượt}."
   ]
  }
 },
 "Hiệp sĩ hộ vệ": {
  "Lời thề": {
   "lines": [
    "{act|Khi có} {mon|2 hiệp sĩ khác} {place|trên sân}, {mon|Hiệp sĩ hộ vệ} có thể {act|tự xuất trận} từ {place|bộ bài} hoặc {place|trên tay}.",
    "{act|Khi bạn chưa đủ} {star4|4 sao}, nó xuất trận như {ally|1 quái thú 3 sao}. {act|Khi bạn đủ} {star4|4 sao}, nó nhận thêm {def|1 thủ}, {mdef|1 thủ phép} và {hp|3 máu}."
   ],
   "notes": [
    "Hai hiệp sĩ khác phải khác tên. Tự xuất trận không tốn mana và không tính lượt triệu hồi."
   ]
  },
  "Khiên": {
   "lines": [
    "{turn|Trước lần nhận sát thương đầu tiên trong lượt}, nó tăng {def|4 thủ} hoặc {mdef|4 thủ phép} tuỳ loại sát thương sắp nhận."
   ]
  },
  "Điều động": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}: lập tức {act|hoán đổi} vị trí giữa {mon|1 hiệp sĩ bất kỳ} với {ally|1 quái thú khác}, khi có {ally|1 quái thú} {foe|bị nhắm đến bởi 1 đòn tấn công}."
   ]
  }
 },
 "Chị em Harpie": {
  "Chị em": {
   "lines": [
    "{turn|Khi lá bài này ra sân}, nó {act|tách} làm {mon|3 lá chị em Harpie} khác nhau. Họ dùng chung các chỉ số; {mute|hiệu ứng bất lợi} và {turn|có lợi} cũng gánh chung, coi như tuy là 3 lá bài mà chỉ là 1, và chung {turn|1 lần} {act|tấn công}.",
    "Nếu có {mon|Harpie} {place|trên sân}, nó giữ hoàn toàn các chỉ số và keyword của cô ấy, sau đó cộng thêm với các chỉ số này; nếu không có thì lấy chỉ số gốc trên lá bài."
   ]
  }
 },
 "Harpie chị cả": {
  "Động viên": {
   "lines": [
    "{mana|0 mana}: {hp|hồi 1 máu} và tăng {sheet-atk|1 công} cho {ally|1 đồng minh} {turn|trong vòng này}."
   ]
  },
  "Giảo hoạt": {
   "lines": [
    "Khi {act|được triệu hồi} và khi bắt đầu {turn|mỗi lượt đấu thứ 3} (không tính lượt {act|triệu hồi}), bạn {act|tạo} 1 {spell|lá phép của chính cô ấy} {place|trên tay}."
   ]
  },
  "Càng xinh đẹp": {
   "lines": [
    "{turn|Mỗi lần} bạn {act|chọn} {mon|Harpie} làm mục tiêu, cô ấy được tăng {sheet-atk|1 công} và {hp|1 máu tối đa} {turn|trong 3 lượt}, và {hp|hồi 1 máu}."
   ]
  },
  "Chị em": {
   "lines": [
    "{turn|Khi lá bài này ra sân}, nó {act|tách} làm {mon|3 lá chị em Harpie} khác nhau. Họ dùng chung các chỉ số; {mute|hiệu ứng bất lợi} và {turn|có lợi} cũng gánh chung, coi như tuy là 3 lá bài mà chỉ là 1, và chung {turn|1 lần} {act|tấn công}.",
    "Nếu có {mon|Harpie} {place|trên sân}, nó giữ hoàn toàn các chỉ số và keyword của cô ấy, sau đó cộng thêm với các chỉ số này; nếu không có thì lấy chỉ số gốc trên lá bài."
   ]
  }
 },
 "Harpie chị thứ": {
  "Máu chiến": {
   "lines": [
    "{mana|0 mana}: ban cho {ally|1 đồng minh} keyword {spell|xuyên thủng} và khả năng {mute|vô hiệu hoá} skill bị động của {foe|mục tiêu} khi phát động đánh thường."
   ]
  },
  "Giảo hoạt": {
   "lines": [
    "Khi {act|được triệu hồi} và khi bắt đầu {turn|mỗi lượt đấu thứ 3} (không tính lượt {act|triệu hồi}), bạn {act|tạo} 1 {spell|lá phép của chính cô ấy} {place|trên tay}."
   ]
  },
  "Càng xinh đẹp": {
   "lines": [
    "{turn|Mỗi lần} bạn {act|chọn} {mon|Harpie} làm mục tiêu, cô ấy được tăng {sheet-atk|1 công} và {hp|1 máu tối đa} {turn|trong 3 lượt}, và {hp|hồi 1 máu}."
   ]
  },
  "Chị em": {
   "lines": [
    "{turn|Khi lá bài này ra sân}, nó {act|tách} làm {mon|3 lá chị em Harpie} khác nhau. Họ dùng chung các chỉ số; {mute|hiệu ứng bất lợi} và {turn|có lợi} cũng gánh chung, coi như tuy là 3 lá bài mà chỉ là 1, và chung {turn|1 lần} {act|tấn công}.",
    "Nếu có {mon|Harpie} {place|trên sân}, nó giữ hoàn toàn các chỉ số và keyword của cô ấy, sau đó cộng thêm với các chỉ số này; nếu không có thì lấy chỉ số gốc trên lá bài."
   ]
  }
 },
 "Harpie em út": {
  "Hoá đá": {
   "lines": [
    "{act|Hoá đá} {foe|1 quái thú địch}: nó {mute|không thể hành động} và {mute|mất hoàn toàn} {def|thủ} và {mdef|thủ phép} {turn|trong lượt này}."
   ]
  },
  "Giảo hoạt": {
   "lines": [
    "Khi {act|được triệu hồi} và khi bắt đầu {turn|mỗi lượt đấu thứ 3} (không tính lượt {act|triệu hồi}), bạn {act|tạo} 1 {spell|lá phép của chính cô ấy} {place|trên tay}."
   ]
  },
  "Càng xinh đẹp": {
   "lines": [
    "{turn|Mỗi lần} bạn {act|chọn} {mon|Harpie} làm mục tiêu, cô ấy được tăng {sheet-atk|1 công} và {hp|1 máu tối đa} {turn|trong 3 lượt}, và {hp|hồi 1 máu}."
   ]
  },
  "Chị em": {
   "lines": [
    "{turn|Khi lá bài này ra sân}, nó {act|tách} làm {mon|3 lá chị em Harpie} khác nhau. Họ dùng chung các chỉ số; {mute|hiệu ứng bất lợi} và {turn|có lợi} cũng gánh chung, coi như tuy là 3 lá bài mà chỉ là 1, và chung {turn|1 lần} {act|tấn công}.",
    "Nếu có {mon|Harpie} {place|trên sân}, nó giữ hoàn toàn các chỉ số và keyword của cô ấy, sau đó cộng thêm với các chỉ số này; nếu không có thì lấy chỉ số gốc trên lá bài."
   ]
  }
 },
 "Khổng lồ thủ lĩnh": {
  "Đập phá": {
   "lines": [
    "{turn|Sau mỗi đòn đánh thường}, nó tăng {sheet-atk|vĩnh viễn 1 công}. {spell|Đập phá} {hp|hồi thêm 3 máu}."
   ]
  }
 },
 "Chiến binh cưỡi rồng": {
  "Linh hoạt": {
   "lines": [
    "Khi {foe|bị nhắm đến bởi} {mag|sát thương từ 5 trở lên}, {mon|Chiến binh cưỡi rồng} tăng {act|khả năng né} {atk|đòn đó} lên 65%."
   ]
  },
  "Cưỡi rồng": {
   "lines": [
    "{turn|Khi phát động tấn công}, {sheet-atk|60% công} sẽ {tru|gây sát thương chuẩn}, và {hp|hồi máu} cho bản thân."
   ]
  }
 },
 "Phù thuỷ bậc thầy": {
  "Cầu sấm": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {mag|gây sát thương phép} bằng 3 cộng với {ally|số sao hiện có của bạn}, lên {foe|đối thủ} hoặc lên {foe|1 quái thú địch}.",
    "{turn|Sau mỗi lần} {spell|Cầu sấm} {act|giết được} {foe|mục tiêu}, {spell|Cầu sấm} tăng thêm {mag|1 sát thương vĩnh viễn}."
   ]
  }
 },
 "Ngài Khổng lồ": {
  "Thổi độc": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {mag|gây 4 sát thương phép} lên {foe|tất cả quái thú kẻ địch}. {foe|Quái sống sót} {spell|dính độc}, chịu {tru|1 sát thương chuẩn} {turn|đầu mỗi lượt}, {turn|kéo dài 3 lượt}."
   ]
  }
 },
 "Tê giác chiến binh": {
  "Xông trận": {
   "lines": [
    "{atk|Ra đòn}: {hp|hồi 1 máu} và tăng {sheet-atk|1 công} {turn|trong 3 lượt}.",
    "{act|Tiêu diệt} {foe|1 quái} hoặc {turn|trước khi chịu đòn}, tăng {hp|vĩnh viễn 1 máu}."
   ]
  }
 },
 // Claude viết 15/12, CHỜ chủ game duyệt (chữ lá chủ game).
 "Kiếm sĩ diệt rồng": {
  "Rút kiếm": {
   "lines": [
    "Ngay trước khi {atk|ra đòn}, ta được {hp|hồi 3 máu} và {sheet-atk|tăng 4 công}."
   ]
  },
  "Diệt rồng": {
   "lines": [
    "Khi {foe|mục tiêu} là {mon|rồng}, ta có quyền {act|cướp lượt} để {atk|trả đòn} trước, và {act|nhân đôi} hiệu ứng của Rút kiếm."
   ]
  }
 },
 // Chữ chủ game (15/12), gắn màu: Claude, CHỜ duyệt.
 "Cự thần binh Obelisk": {
  "Ảo thần": {
   "lines": [
    "Cần {act|hiến tế} {ally|4 quái thú} để {act|triệu hồi}.",
    "Các {spell|lá phép} {mag|sát thương} và các đòn {act|tiêu diệt} {mute|vô hiệu} trước ta.",
    "Các {skname|skill} và hiệu ứng {foe|bất lợi} sẽ {clean|biến mất} vào {turn|cuối lượt} đấu.",
    "Khi {act|tấn công}, {mute|vô hiệu hoá} {skname|skill bị động} của {mon|quái mục tiêu}."
   ]
  },
  "Cú đấm hủy diệt của thần": {
   "lines": [
    "{act|Hiến tế} {ally|1 quái thú} và {mana|1 mana}, đòn kế chắc chắn {act|xuyên chặn}, {god-obelisk|OBELISK} tung ra cú đấm {atk|bạo kích} với {tru|sát thương chuẩn} bằng {sheet-atk|200% công}."
   ]
  },
  "Nguồn năng lượng linh hồn tối đa": {
   "lines": [
    "{act|Hiến tế} {ally|2 quái thú}, đòn đánh của ta sẽ đi đến {foe|toàn bộ kẻ địch} trên sân."
   ]
  }
 }
};

export const TAGGED_SPELLS: Record<string, TaggedSkill> = {
 "Tấn công thần tốc": {
  "lines": [
   "{act|Chọn} {ally|1 quái thú đồng minh} để {act|tấn công} {foe|1 quái thú địch}."
  ]
 },
 "Trái tim của thiên sứ": {
  "lines": [
   "{act|Giải trừ} mọi {mute|khống chế} và {mute|trạng thái bất lợi}, {hp|hồi đầy máu} cho {ally|mục tiêu}.",
   "Nếu {ally|mục tiêu} {foe|đang bị nhắm đến}, {act|ban} cho nó khả năng {spell|Bất khả xâm phạm} {turn|đến khi kết thúc hàng chờ}."
  ]
 },
 "Dấu ấn phượng hoàng": {
  "lines": [
   "{act|Rút} {ally|1 lá quái thú mạnh nhất trong bộ bài} dưới {act|dạng Tan rã} (không dùng sẽ {blood|mất} {turn|khi hết lượt}).",
   "Nếu bạn {act|triệu hồi} {ally|quái thú này} {turn|ở lượt đối thủ}, {turn|trước khi} {foe|họ phát động tấn công} {turn|lần đầu tiên}, {ally|quái thú đó} nhận {hp|4 máu tối đa} {turn|trong 3 lượt}."
  ]
 },
 "Gương ký ức": {
  "lines": [
   "{act|Tạo bản sao} của {ally|1 đồng minh} đã {blood|hy sinh} {place|lên tay}.",
   "Nếu đó là {star3|quái thú từ 4 sao trở lên}, phải {act|tiêu hao thêm} {mana|1 mana}."
  ]
 },
 "Roi điện": {
  "lines": [
   "Khi {ally|1 quái thú đồng minh} {foe|bị skill của 1 quái thú nhắm tới}, {act|chọn} {foe|quái đó} để {act|phát động} phép này và {act|huỷ} {atk|đòn}.",
   "Tăng cho {ally|quái thú đồng minh đó} {sheet-atk|vĩnh viễn 1 công} và {act|trả đòn} ngay trực tiếp lên {foe|kẻ ra đòn}.",
   "({act|Huỷ} {atk|đòn trả đòn} của {ally|quái đồng minh} {turn|sau đó nữa}, nếu có.)"
  ]
 },
 "Mê hoặc": {
  "lines": [
   "{act|Chọn} {ally|1 quái thú} {act|phát động} phép, {act|kích động} {foe|1 quái địch tấn công} vào {ally|1 đồng minh phe ta} (kể cả {ally|quái phát động}).",
   "Các {atk|đòn đánh} và {atk|skill trả đòn} {turn|sau đó} hoàn toàn không tốn thêm {mana|mana}."
  ]
 },
 "Thổi bay": {
  "lines": [
   "{act|Chọn} {ally|1 quái thú} để {act|phát động}.",
   "{blood|Huỷ} {foe|2 lá phép ngẫu nhiên} {place|trên tay} {foe|đối thủ}."
  ]
 },
 "Giáp và Vuốt": {
  "lines": [
   "Khi {ally|1 quái thú} {foe|bị đòn đánh thường nhắm vào}, {act|chọn} {ally|quái thú đó} để {act|phát động} phép.",
   "{act|Huỷ} {atk|đòn} {act|nhắm đến} {ally|quái thú đó}. Đồng thời tăng {def|vĩnh viễn 1 thủ}, {act|ban} cho nó {mag|đòn đánh phép} tạm thời, và {act|trả đòn} ngay lập tức.",
   "(Nếu có {atk|đòn trả đòn} nữa ở phía sau thì sẽ {act|huỷ} {atk|đòn đó}.)"
  ]
 },
 "Kiếm vương long thần hiệu": {
  "lines": [
   "{act|Ban} {spell|nội tại}: {mute|xoá bỏ} {def|toàn bộ thủ} và {mdef|thủ phép} của {foe|quái thú bị long thần tấn công}.",
   "Và nếu {atk|đòn đánh tay} {act|hạ gục} {foe|nó}, {ally|sát thương dư} gây thẳng lên {foe|người chơi đối thủ}.",
   "Tăng {sheet-atk|1 công} {turn|đến hết} {atk|đòn đánh tiếp theo}."
  ]
 },
 "Nguyệt quang long thần hiệu": {
  "lines": [
   "{act|Ban} {ward|1 khiên phép} cho {mon|long thần đồng minh} và {hp|hồi 1 máu} cho {ally|các đồng minh khác}."
  ]
 },
 "Phượng hoàng long thần hiệu": {
  "lines": [
   "{act|Ban} {mag|keyword đòn đánh phép} cho {mon|long thần}, và tăng {def|4 thủ} {turn|đến hết} {atk|đòn đánh tiếp theo}."
  ]
 },
 "Transform": {
  "lines": [
   "{act|Chọn} {mon|1 long thần} {place|trên sân}, {act|tạo} {place|lên tay} {spell|1 trong 6 dạng biến đổi} của nó. Dạng này tốn {mana|0 mana}.",
   "Lá này không tính vào các {spell|lá biến hoá} khác và {act|tự biến} thành {mon|lá long thần} khi {mon|long thần} {place|rời sân}."
  ]
 },
 "Bảo hộ": {
  "lines": [
   "{act|Ban} {ward|khiên phép} {turn|vĩnh viễn} cho {ally|1 đồng minh}."
  ]
 },
 "Huy sư long thần hoàn": {
  "lines": [
   "{blood|Phá huỷ} {foe|1 quái thú} {act|đang ẩn} của {foe|đối thủ}.",
   "{turn|Sau đó}, {mon|long thần} {evo|trở về dạng cơ bản}."
  ]
 },
 "Cuồng quyền long thần hoàn": {
  "lines": [
   "{hp|Hồi 2 máu} cho {mon|long thần}, {act|ban} {def|1 thủ} và {mdef|1 thủ phép}."
  ]
 },
 "Bạch hổ long thần hoàn": {
  "lines": [
   "{act|Ban} {spell|nội tại}: khi {mon|long thần} {atk|ra đòn}, {foe|quái thú bị ra đòn} bị {mute|đóng băng}, {mute|khoá hành động} {turn|trong 1 lượt}.",
   "Và {mute|ngăn} mọi {spell|skill nội tại} của {foe|quái thú đó} {act|kích hoạt} {turn|cho đến hết} {atk|đòn}."
  ]
 },
 "Kính vạn hoa": {
  "lines": [
   "{act|Tạo bản sao} của {ally|1 quái thú đồng minh} {place|trên sân} với {hp|1 máu hiện tại} ({hp|máu tối đa} không đổi).",
   "Hoặc {act|rút} {mon|1 lá Harpie Lady} từ {place|bộ bài}."
  ]
 },
 "Roi điện của Harpie": {
  "lines": [
   "Khi {mon|Harpie Lady} {foe|bị skill của 1 quái thú nhắm tới}, {act|chọn} cô ấy để {act|dùng} phép này và {act|huỷ} {atk|đòn đó}.",
   "Tăng cho cô ấy {sheet-atk|vĩnh viễn 1 công} và {act|trả đòn} ngay trực tiếp lên {foe|kẻ ra đòn}.",
   "({act|Huỷ} {atk|đòn trả đòn} của cô ấy sau đó nữa, nếu có.)"
  ]
 },
 "Mê hoặc của Harpie": {
  "lines": [
   "{act|Chọn} {mon|1 Harpie Lady} {act|phát động} phép, {act|kích động} {foe|1 quái địch tấn công} vào {ally|1 đồng minh phe ta} (được {act|dùng} lên chính cô ấy).",
   "Các {atk|đòn đánh} và {atk|skill trả đòn} {turn|sau đó} hoàn toàn không tốn thêm {mana|mana}."
  ]
 },
 "Thổi bay của Harpie": {
  "lines": [
   "{act|Chọn} {mon|1 lá Harpie Lady}.",
   "{blood|Huỷ} {foe|2 lá phép ngẫu nhiên} {place|trên tay} {foe|đối thủ}."
  ]
 },
 "Giáp và Vuốt của Harpie": {
  "lines": [
   "Khi {foe|bị đòn đánh thường nhắm vào}, {act|chọn} {mon|1 Harpie Lady} để {act|phát động} phép.",
   "{act|Huỷ} {atk|đòn} {act|nhắm đến} {mon|Harpie Lady} đó. Đồng thời tăng {def|vĩnh viễn 1 thủ}, {act|ban} cho cô ấy {mag|đòn đánh phép} tạm thời, và {act|trả đòn} ngay lập tức.",
   "(Nếu có {atk|đòn trả đòn} nữa ở phía sau thì sẽ {act|huỷ} {atk|đòn đó}.)"
  ]
 },
 "Hồi sinh quái thú": {
  "lines": [
   "{act|Phát động} khi {foe|bị 1 quái thú địch tấn công}: {act|hồi sinh} {ally|1 quái thú đã chết của cả 2 phe}, {ally|quái thú đó} lập tức {act|lao ra chặn} ngay {atk|đòn tấn công}. {turn|Tồn tại tối đa 2 lượt}.",
   "Hoặc {act|dùng} như phép chậm: {act|hồi sinh} quái thú, nó {turn|tồn tại đến 3 lượt}."
  ]
 },
 "Song sát": {
  "lines": [
   "{act|Chọn} {ally|2 quái thú đồng minh} để cùng {act|nhắm} vào {foe|1 kẻ địch}.",
   "{ally|Mỗi đợt sát thương} bị chặn bởi {def|thủ} hay {mdef|thủ phép} của {foe|kẻ địch đó} sẽ làm nó {blood|mất lớp phòng ngự đó} {turn|cho đến hết giao tranh}."
  ]
 },
 "Suối nguồn sinh mệnh": {
  "lines": [
   "Độ bền: {turn|2 lần dùng}.",
   "{hp|Hồi 1 máu} cho {ally|1 đồng minh}, và {act|ban} cho nó {hp|2 máu tối đa} {turn|đến hết lượt}.",
   "Sau đó {act|đặt lại} vào {place|deck}, {act|xáo bài} và {act|rút} {ally|1 lá bài}."
  ]
 },
 "Bẫy thú": {
  "lines": [
   "Khi {foe|quái thú} {hp|có máu thấp hơn 4} {foe|được triệu hồi hoặc phát động tấn công}, {act|tiêu diệt} ngay {foe|nó}."
  ]
 },
 "Huỷ diệt": {
  "lines": [
   "{act|Tiêu diệt} {foe|1 quái thú địch bất kỳ}."
  ]
 },
 "Đòn cuối cùng": {
  "lines": [
   "Khi {ally|1 quái của bạn} {blood|bị tiêu diệt} bởi {foe|quái thú đối phương}, {act|kích hoạt} lá bài này để {act|chọn ra} {atk|đòn} hoặc {atk|skill đơn mục tiêu} dạng {atk|trả đòn} (tức là không phản ứng được) lên {foe|quái thú đó}.",
   "Tất cả {mag|sát thương} biến thành {tru|sát thương chuẩn}."
  ]
 },
 "Quả trứng thiên sứ": {
  "lines": [
   "{act|Phát động} khi {ally|1 quái thú} {foe|bị quái thú đối phương tấn công hoặc dùng kỹ năng gây sát thương nhắm đến}: {mute|ngăn chặn} {atk|đòn tấn công} đó, và cho phép {ally|1 quái thú bị nhắm đến} được {act|trả đòn} (dưới dạng hàng chờ)."
  ]
 },
 "Tủ ma thuật tử thần": {
  "lines": [
   "Khi {ally|1 quái thú đồng minh} {foe|bị nhắm đến bởi kỹ năng của đối phương}, {act|hoán đổi} vị trí của nó với {foe|1 quái thú của đối phương}, {turn|cho đến hết lượt đấu}."
  ]
 },
 "Mũ ảo thuật": {
  "lines": [
   "Cần có {ally|quái} {place|trên sân}.",
   "{act|Tạo} {spell|mũ} che {place|sân} của bạn. {foe|Đối phương} chỉ thấy mũ. Bạn vẫn thấy {ally|quái thật}.",
   "Mũ: {sheet-atk|0 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|1 máu}. {mute|Không điều khiển}. {mute|Không buff}.",
   "Mũ và quái {act|đổi chỗ} khi bạn {act|triệu hồi}, và {turn|khi bắt đầu lượt chung}.",
   "{atk|Đòn}, kỹ năng, phép trúng đúng ô quái thì vào quái; trúng ô mũ thì mũ chịu.",
   "Hết tác dụng khi còn đúng 1 mũ che đúng 1 quái thật."
  ]
 },
 "Giáp cơ khí": {
  "lines": [
   "Khi {ally|1 quái đồng minh} {foe|bị 1 kỹ năng của quái đối phương nhắm đến}: tăng {sheet-atk|vĩnh viễn 2 công} và {mdef|2 thủ phép} cho {ally|quái thú đó}.",
   "{turn|Trước khi đòn rơi}, nếu {sheet-atk|công} {turn|sau khi} tăng cao hơn {mag|sát thương} của {atk|đòn}, {act|phản nguyên đòn} về {foe|quái ra đòn}. ({mag|Sát thương} của phép chỉ tính loại sát thương cao nhất.)"
  ]
 },
 "Cỗ máy thời gian": {
  "lines": [
   "Khi {ally|1 quái đồng minh} {foe|bị chọn làm mục tiêu của phép, kỹ năng hoặc đòn đánh thường}: đưa {ally|quái đó} về trạng thái ở {turn|đầu 3 lượt chung trước}.",
   "(Nếu nó được {act|triệu hồi} {turn|sau mốc đó} thì về đúng trạng thái lúc vừa {act|triệu hồi}.)"
  ]
 },
 "Kẻ đào mộ": {
  "lines": [
   "{act|Đào lại} {foe|1 quái thú hoặc phép của đối phương} đã rời sân.",
   "Bấm Use, {act|chọn} trong bảng quái hoặc phép, rồi bấm OK.",
   "Lá này {blood|biến mất}. Quái vào {place|dự bị}, phép {place|lên tay}.",
   "{foe|Đối thủ} không thấy mình vừa làm gì.",
   "Bản sao lúc {act|dùng} tốn thêm {mana|1 ngọc} trên quả cầu.",
   "Lá {mana|3 ngọc} thì quả cầu trả 3 và bình trả thêm 1."
  ]
 },
 "Virus ăn mòn": {
  "lines": [
   "Chỉ {act|dùng} được khi {star1|quái 1 sao} {foe|đang bị nhắm đến} và {blood|bị hạ gục}. {spell|Virus} sẽ {act|ăn mòn} dần các {foe|quái thú cấp cao} ({star3|từ 3 sao trở lên}) trong {place|bộ bài} {foe|đối thủ}."
  ]
 },
 "Thu hồi quái thú": {
  "lines": [
   "{act|Thu hồi} {ally|quái trên sân} (Không tính token và bản sao) và {ally|trên tay} về {place|bộ bài}.",
   "{act|Rút} lại đúng số lá vừa cho vào bộ (với số lượng quái bằng với số quái đã thu hồi, và sao cho phù hợp với {star4|sao hiện tại} của người chơi).",
   "{act|Chọn} lại quái {act|ra sân} với tổng số sao luôn nhỏ hơn hoặc bằng với số quái thú trước đó đã thu hồi.",
   "({star4|Quái từ 5 sao trở lên} tốn thêm {mana|1 mana} cho mỗi quái thú kể từ quái thứ 2 trở đi.)"
  ]
 },
 "Gươm ánh sáng": {
  "lines": [
   "{mute|Ngăn} {foe|tất cả quái thú đối phương tấn công} {turn|trong 5 lượt}.",
   "Làm {act|hiện hình} {foe|tất cả quái thú} {act|đang ẩn mình} {turn|đúng số lượt trên ô đếm}. {turn|Hết} thì {act|ẩn lại}."
  ]
 },
 "Ngăn chặn phòng ngự": {
  "lines": [
   "{mute|Ngăn} {foe|1 quái thú tham gia phòng ngự} hoặc {act|được che chắn}."
  ]
 },
 "Vòng xoáy bảo hộ": {
  "lines": [
   "{mute|Ngăn chặn} {atk|đòn tấn công}, và buộc {foe|đối thủ} {act|kết thúc ngay lượt}."
  ]
 },
 "Hoán đổi": {
  "lines": [
   "Khi {ally|1 quái thú đồng minh} {foe|bị tấn công hoặc nhắm đến}, {act|chọn} {ally|1 quái thú khác} {place|trên sân} hoặc {place|trên tay} (đủ điều kiện để {act|triệu hồi}) rồi {act|hoán đổi} với nó."
  ]
 },
 "Mưa ma thuật": {
  "lines": [
   "{act|Giải trừ} mọi {mute|trạng thái bất lợi}, và {hp|hồi 3 máu} cho {ally|tất cả đồng minh}",
   "{act|Gây} {mute|ẩm} cho {foe|tất cả kẻ địch}."
  ]
 },
 "Phục kích": {
  "lines": [
   "Khi {foe|bị tấn công}, {act|chặn} {atk|đòn} trước.",
   "{act|Chọn} {ally|1 quái thú bất kỳ}. {ally|Quái đó} tăng {sheet-atk|2 công} {turn|trong đòn này} và {mag|gây sát thương giáp lá cà} lên {foe|quái đang tấn công}, mà không bị {atk|phản đòn}."
  ]
 },
 "Phản nguyền": {
  "lines": [
   "{act|Dùng} để {act|dịch chuyển} {mute|lời nguyền} đã bị {foe|đối phương} gây ra, lên {foe|1 mục tiêu khác} về lại phía {foe|đối thủ}."
  ]
 },
 "Hấp thụ ma pháp": {
  "lines": [
   "{act|Hấp thu} {foe|lá phép đang thi triển}. {mute|Không nuốt} kỹ năng quái thú."
  ]
 },
 "Sừng lôi phá": {
  "lines": [
   "{act|Gắn} {spell|sừng} cho {ally|quái} không phải {mon|dạng người} hoặc {mon|thiên sứ}.",
   "{atk|Đòn đánh thường đầu tiên} nhận thêm {sheet-atk|3 công}.",
   "{atk|Đòn đánh thường} thành kỹ năng {spell|Sấm lôi phá}, tính công thành {mag|sát thương phép}."
  ]
 },
 "Thần chú lục vong tinh": {
  "lines": [
   "{act|Chặn} {atk|đòn tấn công} hoặc {atk|skill gây sát thương} của {foe|quái thú}, và {act|nguyền} {foe|quái đó}. {mag|Sát thương} nó gây ra còn {turn|một nửa}, {turn|vĩnh viễn}."
  ]
 },
 "Sợi xích địa ngục": {
  "lines": [
   "{mute|Khống chế} {foe|1 quái thú} {turn|trong 2 lượt} và làm {def|thủ} cùng {mdef|thủ phép} về 0."
  ]
 },
 "Lá chắn phản đòn": {
  "lines": [
   "{act|Phản lại} {foe|kỹ năng đa mục tiêu và đơn mục tiêu}, đang nhắm mình sang {foe|phía đối thủ}.",
   "Lưu ý: Kỹ năng đa mục tiêu ở đây là kỹ năng không định vị."
  ]
 },
 "Gương phòng hộ": {
  "lines": [
   "{act|Tạo} {ward|rào chắn} {mute|ngăn} {atk|đòn tấn công giáp lá cà}, {act|cướp} {turn|1/2 mọi chỉ số} của {foe|quái thú đang tấn công}.",
   "Là phép {turn|vĩnh viễn}. Nếu không {act|tái kích hoạt} {turn|trong 3 lượt kế tiếp} sẽ bị {blood|loại bỏ}."
  ]
 },
 "Sấm sét tận thế": {
  "lines": [
   "{tru|Gây sát thương chuẩn} bằng {ally|số sao hiện có của bạn}, lên {foe|tất cả quái thú địch}."
  ]
 },
 // Claude viết 15/12, chủ game ĐÃ DUYỆT (bỏ Lưu ý).
 "Trao đổi": {
  "lines": [
   "{ally|Cả 2 bên} {act|lộ diện} {place|tất cả lá trên tay}.",
   "{place|Mỗi bên} {act|chọn lấy} 1 lá bài {place|trên tay} đối phương.",
   "Sau đó {ally|bạn} {act|rút} 1 lá bài."
 ]
 },
 // Claude gắn màu lên chữ chủ game 17/12, CHỜ duyệt.
 "Liên kết sức mạnh": {
  "lines": [
   "{act|Chọn} {ally|1 đồng minh} có nhóm liên kết {place|trên sân}, {act|lấy} {place|lên tay} 1 lá khác trong nhóm liên kết đó {place|từ trong bộ bài}."
  ]
 }
};
