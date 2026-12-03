// Sinh bởi docs/so-duyet/gen_tags.py từ sổ duyệt chữ lá. KHÔNG sửa tay.
import type { TaggedSkill } from "./card-tags.ts";

export const TAGGED_MONSTERS: Record<string, Record<string, TaggedSkill>> = {
 "Sangan": {
  "Gọi bầy": {
   "lines": [
    "Khi {mon|Sangan} {act|ra sân}, bạn {blood|bỏ} {ally|1 lá bài} {place|trên tay} để {act|rút ngẫu nhiên} {star1|2 lá quái thú 1 sao} khác nhau (khác {mon|Sangan}) từ {place|bộ bài}.",
    "Khi {mon|Sangan} đang {place|trên sân}, bạn có thể {blood|hiến tế} nó để {act|triệu hồi} miễn phí {star1|1 quái thú 1 sao} khác, như một lượt {act|triệu hồi} thứ 2."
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
    "{mon|Robot mini} {act|lắp ghép} với {mon|1 Long thần hoàn} {place|trên sân}, và {mon|Long thần hoàn} được tăng thêm {turn|1 công} và {hp|1 máu}."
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
    "Nếu kén {act|chết} khi đã đếm từ mốc 4 trở lên, nó nở đúng thành con ngài của mốc đó."
   ]
  }
 },
 "Phù thuỷ rừng đen": {
  "Nguyền rủa": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {act|nguyền rủa} {foe|1 kẻ địch}: giảm {turn|3 công}, {skill|3 sát thương kỹ năng}, {def|2 thủ} và {mdef|2 thủ phép} của nó.",
    "{ally|Những nguyền rủa này} kéo dài {turn|6 lượt}."
   ],
   "notes": [
    "Nếu skill của {foe|kẻ địch} là sát thương hỗn hợp, thì giảm {skill|sát thương phép} và {skill|sát thương vật lý} trước."
   ]
  }
 },
 "Thế thân của shien": {
  "Thế thân": {
   "lines": [
    "Khi {mon|Thế thân của shien} đang {place|trên sân} và {ally|1 quái thú đồng minh} khác {foe|bị đối thủ nhắm đến}, nó nhận thay tất cả {atk|các đòn nhắm vào} {ally|quái thú đó}.",
    "Khi đang {place|trên tay} và {ally|1 quái thú đồng minh} khác {foe|bị đối thủ nhắm đến}, bạn {act|tiêu hao} {mana|1 mana} để {act|đổi chỗ} {mon|Thế thân của shien} với {ally|quái thú đó}."
   ],
   "notes": [
    "{ally|Quái thú đồng minh} về tay giữ nguyên trạng thái, và có thể {act|được triệu hồi} {turn|ở lượt sau} mà không {act|tiêu hao} {mana|mana}."
   ]
  }
 },
 "Nàng tiên giữ khoá": {
  "Tinh linh hộ mệnh": {
   "lines": [
    "Khi {ally|1 đồng minh} hoặc chính {mon|Nàng tiên giữ khoá} {foe|bị nhắm đến bởi 1 đòn sát thương}, bạn {act|tiêu hao} {mana|1 mana} để {act|tạo} {phys|lá chắn} cho chúng."
   ]
  },
  "Tinh linh bé nhỏ": {
   "lines": [
    "{spell|Nội tại}: khi có {ally|đồng minh đầu tiên} {act|lao ra chặn đòn} thay cô {turn|trong lượt này}, bạn tự động {act|tiêu hao} {mana|1 mana} để {act|tạo} {phys|lá chắn} cho {ally|đồng minh đó}."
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
    "{act|Tiêu hao} {mana|1 mana} để {tru|gây 2 sát thương chuẩn} và {skill|1 sát thương phép} lên {foe|1 kẻ địch} hoặc lên {foe|người chơi}."
   ]
  }
 },
 "Khổng lồ 1 mắt": {
  "Đập phá": {
   "lines": [
    "{atk|Đòn đánh thường} chủ động của {mon|Khổng lồ 1 mắt} {act|tiêu hao} {mana|1 mana}. Những lần đánh bị động thì không tốn {mana|mana}.",
    "{turn|Sau mỗi đòn đánh thường}, nó tăng {turn|vĩnh viễn 1 công}."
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
    "{act|Trong lúc ẩn mình}, nó có thể tuỳ ý {atk|ám sát} {foe|kẻ địch} mà không bị phản đòn, và {skill|sát thương} lúc đó là {tru|sát thương chuẩn}."
   ],
   "notes": [
    "{turn|Số cam} cho thấy quá trình ẩn thân đang bắt đầu."
   ]
  }
 },
 "Cơn thịnh nộ của hải vương": {
  "Hộ thần": {
   "lines": [
    "Nhận {phys|1 lá chắn vật lý} và {ward|1 lá chắn phép vĩnh viễn}."
   ]
  },
  "Đè nén": {
   "lines": [
    "{turn|Mỗi lần} {foe|đối thủ có hành động nhắm vào phe bạn}, nó nhận thêm {turn|3 công}, và {spell|Cơn thịnh nộ của hải thần} được cộng thêm {skill|3 sát thương}."
   ]
  },
  "Cơn thịnh nộ của hải thần": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {skill|gây 2 + 3} × {turn|số lần bị đè nén} lên {foe|1 kẻ địch} hoặc {foe|người chơi đối thủ}."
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
    "{act|Tiêu hao} {mana|1 mana} để {act|hoá kén}: kén có {turn|0 công}, {def|3 thủ}, {mdef|1 thủ phép} và {hp|4 máu}.",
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
    "{act|Tiêu hao} {mana|1 mana} để {skill|gây sát thương phép} bằng 2 cộng với {ally|số sao hiện có của bạn}, lên {foe|đối thủ} hoặc lên {foe|1 quái thú địch}."
   ]
  }
 },
 "Tê giác bé con": {
  "Tiến hoá": {
   "lines": [
    "Khi đã {act|tích luỹ đủ} {skill|4 sát thương} từ các lần {atk|ra đòn}, {mon|Tê giác bé con} tự động {act|tiêu hao} {mana|1 mana} và {evo|tiến hoá} thành {ally|dạng tiếp theo}.",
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
    "Khi có {mon|Quái thú thiên sứ} {place|trên sân}, bạn nhận thêm {mana|1 mana} {turn|mỗi khi đến lượt}."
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
    "{mon|Thỏ đen tinh nghịch} có {act|khả năng né} 40% các {atk|đòn đánh} vật lý, lên đến 75% khi {foe|đối thủ} là {star3|quái thú từ 3 sao trở lên}."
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
    "{act|Tiêu hao} {mana|0 mana} để {act|làm lộ diện} {foe|tất cả quái thú dự bị của đối thủ}."
   ]
  },
  "Hoả cầu": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {act|phóng} {spell|cầu lửa}: giảm {mdef|1 thủ phép} và {skill|gây 3 sát thương phép} lên {foe|1 kẻ địch} hoặc lên {foe|người chơi}."
   ]
  }
 },
 "Chiến sĩ gặm nhắm": {
  "Khiên thú sĩ": {
   "lines": [
    "Khi đang ở {act|trạng thái phòng thủ}, bạn {act|tiêu hao} {mana|1 mana} để {mon|Chiến sĩ gặm nhắm} tăng {turn|gấp đôi} {def|thủ} và {mdef|thủ phép}, đồng thời tăng thêm {hp|2 máu tối đa}."
   ]
  }
 },
 "Yêu tinh chúc phúc": {
  "Lời chúc phúc của tinh linh": {
   "lines": [
    "Khi {mon|Yêu tinh chúc phúc} đang {place|trên sân}, các {ally|quái thú khác của bạn} được tăng {def|1 thủ} và {mdef|1 thủ phép}."
   ]
  },
  "Hỗ công": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {act|hỗ trợ} {ally|1 đồng minh}: {atk|đòn kế tiếp} của {ally|đồng minh đó} được tăng {turn|3 công}, {def|1 thủ} và {skill|3 sát thương phép}.",
    "Hiệu ứng hết khi {atk|đòn đó} xong, hoặc {turn|hết lượt}."
   ]
  },
  "Hộ thủ": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. Khi {foe|đối thủ tấn công người chơi hoặc 1 quái thú của bạn}, bạn có thể {hp|hồi 3 máu} và tăng {def|1 thủ}, {mdef|1 thủ phép} cho {ally|quái thú} đang {act|lao ra đỡ đòn} hoặc {foe|đang bị nhắm đến}."
   ]
  }
 },
 "Mộ voi ma mút": {
  "Nguyền rủa": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}: {mon|Mộ voi ma mút} {blood|hy sinh} và {act|dùng} lượng {hp|máu hiện tại} của mình để {act|tấn công} {foe|1 quái thú của đối phương}.",
    "Sau đó nó {act|bào mòn} {foe|quái thú đó} {turn|qua từng lượt} bằng {tru|1 sát thương chuẩn} ({turn|gấp đôi} khi đến {turn|lượt của đối phương}), cho đến khi {foe|nó} {blood|gục ngã}."
   ]
  },
  "Ác linh": {
   "lines": [
    "Khi {blood|hy sinh} trong chiến đấu, {mon|Mộ voi ma mút} cũng tự kích hoạt {act|bào mòn}, nhưng chỉ {act|duy trì} {turn|2 lượt}."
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
    "{atk|Tấn công phép thuật} là {atk|đòn tấn công} có {skill|nhiều sát thương phép hơn}."
   ]
  }
 },
 "Kraken": {
  "Đắm tàu": {
   "lines": [
    "Khi {foe|bất kỳ quái thú nào tấn công vật lý} vào nó, {mon|Kraken} {act|tiêu diệt} ngay {foe|quái thú đó}."
   ],
   "notes": [
    "{atk|Tấn công vật lý} là {atk|đòn tấn công} có {skill|nhiều sát thương vật lý hơn}."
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
    "{act|Tiêu hao} {mana|2 mana} để {tru|gây 1 sát thương chuẩn} lên toàn bộ quái thú {place|trên sân} và người chơi hai bên. Đồng thời {act|trả lại} {mana|1 mana} {turn|sau khi} {act|thi triển} thành công."
   ]
  }
 },
 "Người tiền sử dung nham": {
  "Săn bắt vì bạn": {
   "lines": [
    "Khi {act|tấn công}, {skill|sát thương} ăn vào {hp|máu} của {foe|mục tiêu} sẽ được hồi cho {mon|Người tiền sử đất}. Phần {skill|sát thương dư} thì hồi cho {mon|Người tiền sử dung nham}."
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
 "Kẻ giám hộ linh hồn": {
  "Phẫn nộ": {
   "lines": [
    "{hp|Mỗi 3 máu} {ally|người chơi} đã {blood|mất}, {mon|Kẻ giám hộ linh hồn} tăng {hp|vĩnh viễn 1 máu tối đa}. Chỉ số đã tăng thì không mất."
   ]
  },
  "Kiếm hấp thụ linh hồn": {
   "lines": [
    "Khi {act|tấn công}, có thể {blood|hiến tế} {hp|2 máu} của {ally|người chơi} để tăng {turn|1 công}, {def|1 thủ}, {mdef|1 thủ phép} và {hp|1 máu tối đa} {turn|trong giao tranh}.",
    "{turn|Mỗi lần} về sau, {blood|hiến tế} thêm {hp|1 máu}; bù lại, cứ mỗi máu {blood|hiến tế} thêm thì nhận thêm {turn|1 công} và {hp|1 máu tối đa}, ngoài các buff đã nhận.",
    "{skill|Mỗi sát thương} gây được vào {foe|mục tiêu} sẽ {hp|hồi 1 máu} cho {ally|người chơi}."
   ]
  }
 },
 "Quả trứng sinh mệnh": {
  "Sinh mệnh mới": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} ({turn|lần đầu}; {turn|các lần sau} {mana|0 mana}), bạn {blood|bỏ} {ally|1 lá bài} bạn {act|chọn} {place|trên tay}, {foe|đối phương} {blood|bỏ} {foe|1 lá ngẫu nhiên}, sau đó cả hai bên đều {act|rút} 1 lá bài.",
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
 "Đồng hồ hung bạo": {
  "Tiktok": {
   "lines": [
    "Khi {act|ra sân}, bạn {act|chọn} 1 trong 2 trạng thái: {mon|Đồng hồ hung bạo} hoặc {mon|Đồng hồ mỏng manh}.",
    "Đồng hồ {act|tự chuyển đổi} trạng thái {turn|mỗi 2 lượt}.",
    "{mon|Đồng hồ hung bạo}: {turn|5 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|6 máu}, {atk|ra đòn} bằng {atk|đòn đánh phép}.",
    "{mon|Đồng hồ mỏng manh}: {turn|0 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|1 máu}."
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
    "{mon|Đồng hồ hung bạo}: {turn|5 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|6 máu}, {atk|ra đòn} bằng {atk|đòn đánh phép}.",
    "{mon|Đồng hồ mỏng manh}: {turn|0 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|1 máu}."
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
    "{foe|Quái thú bị vô hiệu hoá} không kích hoạt được bất kỳ skill nào, bị loại bỏ hết tất cả buff và quay về hình dạng ban đầu."
   ]
  }
 },
 "Chiến binh kỳ nhông": {
  "Linh hoạt": {
   "lines": [
    "Khi {foe|bị nhắm đến bởi} {skill|sát thương từ 5 trở lên}, {mon|Chiến binh kỳ nhông} tăng {act|khả năng né} {atk|đòn đó} lên 65%."
   ]
  }
 },
 "Hiệp sĩ của vua": {
  "Khiên": {
   "lines": [
    "{turn|Trước lần nhận sát thương đầu tiên trong lượt}, nó tăng {def|4 thủ} hoặc {mdef|4 thủ phép} tuỳ loại sát thương sắp nhận."
   ]
  },
  "Kiếm": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để tăng {turn|3 công} khi {act|tấn công}."
   ]
  }
 },
 "Hiệp sĩ của hậu": {
  "Khiên": {
   "lines": [
    "{turn|Trước lần nhận sát thương đầu tiên trong lượt}, nó tăng {def|4 thủ} hoặc {mdef|4 thủ phép} tuỳ loại sát thương sắp nhận."
   ]
  },
  "Kiếm": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để tăng {turn|3 công} khi {act|tấn công}."
   ]
  }
 },
 "Khổng lồ mặc giáp": {
  "Đập phá": {
   "lines": [
    "{atk|Đòn đánh thường} chủ động của {mon|Khổng lồ mặc giáp} {act|tiêu hao} {mana|1 mana}. Những lần đánh bị động thì không tốn {mana|mana}.",
    "{turn|Sau mỗi đòn đánh thường}, nó tăng {turn|vĩnh viễn 1 công}."
   ]
  }
 },
 "Phù thuỷ tập sự": {
  "Cầu sấm": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {skill|gây sát thương phép} bằng 3 cộng với {ally|số sao hiện có của bạn}, lên {foe|đối thủ} hoặc lên {foe|1 quái thú địch}."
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
    "Khi {act|tích luỹ đủ} {skill|8 sát thương} từ các lần {atk|ra đòn}, {mon|Tê giác hiếu thắng} tự động {act|tiêu hao} {mana|1 mana} và {evo|tiến hoá} thành {ally|dạng tiếp theo}. {turn|Sau khi} {evo|tiến hoá} xong, nó {act|di chuyển} lên {place|hàng phía trước}."
   ]
  }
 },
 "Rồng bọc trứng": {
  "Thế công": {
   "lines": [
    "Tăng {turn|4 công}."
   ]
  },
  "Thế thủ": {
   "lines": [
    "Tăng {def|2 thủ} và {mdef|2 thủ phép}, và {mute|không được tấn công}. {turn|Hết lượt} ở thế thủ thì {hp|hồi 3 máu}."
   ]
  }
 },
 "Máy ném bom hình nhện": {
  "Súng phóng lựu": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. {act|Chọn} {foe|1 mục tiêu}.",
    "{act|Tạo} cơn mưa bom {skill|5 quả}, mỗi quả {tru|1 sát thương chuẩn}, nhằm đa phần vào {foe|mục tiêu chính} và lạc đạn bay đến {foe|quái địch khác} hoặc {foe|người chơi địch}."
   ]
  }
 },
 "Mắt xanh huỷ diệt": {
  "Cầu sấm ánh sáng": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. {atk|Đòn tấn công tiếp theo} thành {spell|tia sáng huỷ diệt}, {tru|gây sát thương chuẩn} bằng đúng {turn|công} của nó. {turn|Sau đòn đó}, nó trở lại {atk|đánh thường}."
   ]
  }
 },
 "Mắt đỏ tàn phá": {
  "Cầu lửa địa ngục": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. Nó {act|khạc} {spell|quả cầu lửa địa ngục}, {skill|gây sát thương hỗn hợp} ({skill|4 vật lý}, {skill|5 phép} và {tru|2 chuẩn}) lên {foe|quái thú trúng đòn}.",
    "Nếu {act|tiêu diệt} {foe|quái thú đó} mà {skill|sát thương còn dư từ 6 trở lên}, nó {skill|gây sát thương còn dư} lên {foe|tất cả quái thú còn lại của kẻ địch}."
   ]
  }
 },
 "Thương quản long": {
  "Cò quay": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. {ally|Ba nòng}, {ally|mỗi nòng} có tỉ lệ {turn|45%} được {act|bắn}.",
    "{ally|Nòng 1}: {skill|gây 6 sát thương vật lý}.",
    "{ally|Nòng 2}: {skill|gây 5 sát thương phép}.",
    "{ally|Nòng 3}: {tru|gây 4 sát thương chuẩn}.",
    "{ally|Mỗi nòng} {act|chọn} {foe|1 kẻ địch ngẫu nhiên}, và {ally|các nòng} {act|nhắm vào} {foe|những kẻ địch khác nhau}."
   ]
  }
 },
 "Rồng ngàn tuổi": {
  "Hơi thở rồng": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {tru|gây 3 sát thương chuẩn} và {skill|4 sát thương phép} lên {foe|1 kẻ địch} hoặc lên {foe|người chơi địch}."
   ]
  }
 },
 "Ngài Nữ hoàng": {
  "Thổi độc": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}, {skill|gây 5 sát thương phép} lên {foe|tất cả quái thú địch}.",
    "{act|Gây} cho chúng {spell|độc} {turn|trong 5 lượt}, {skill|gây thêm 1 sát thương} {turn|mỗi lượt}, {turn|gấp đôi} vào {turn|đầu lượt đối thủ}.",
    "{spell|Độc} cộng dồn nếu {act|thi triển} kỹ năng {turn|nhiều lần}."
   ]
  }
 },
 "Rồng ác ma": {
  "Hoả cầu địa ngục": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. Hắn {act|khạc} {spell|quả cầu lửa địa ngục}, {skill|gây sát thương hỗn hợp} ({skill|5 vật lý}, {skill|6 phép} và {tru|3 chuẩn}) lên {foe|quái thú trúng đòn}.",
    "Nếu {act|tiêu diệt} {foe|quái thú đó} mà {skill|sát thương còn dư từ 7 trở lên}, nó {skill|gây sát thương còn dư} lên {foe|tất cả quái thú còn lại của kẻ địch}."
   ]
  }
 },
 "Chiến binh huyền thoại": {
  "Chiến sư": {
   "lines": [
    "{mon|Chiến binh huyền thoại} nhận {turn|3 công}, {def|2 thủ} và {hp|2 máu tối đa} {turn|trong chiến đấu}."
   ]
  },
  "Bền bỉ": {
   "lines": [
    "{act|Giữ} buff {spell|Hiến Tế}. {ally|Mỗi quái} đã {blood|hiến tế} {act|cộng} cho nó {turn|1 công}, {def|1 thủ}, {mdef|1 thủ phép}, {hp|1 máu} và {act|khả năng} {hp|hồi 1 máu} {turn|mỗi cuối lượt}."
   ]
  }
 },
 "Ngài tối thượng": {
  "Thổi độc": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}, {skill|gây 6 sát thương phép} lên {foe|tất cả quái thú địch}.",
    "{act|Gây} cho chúng {spell|độc} {turn|vĩnh viễn}, {skill|gây thêm 1 sát thương} {turn|mỗi lượt}, {turn|gấp đôi} vào {turn|đầu lượt đối thủ}.",
    "{spell|Độc} cộng dồn nếu {act|thi triển} kỹ năng {turn|nhiều lần}."
   ]
  }
 },
 "Chân kén": {
  "": {
   "lines": [
    "Khi còn {place|trên sân}, {ally|toàn bộ sát thương} {mon|Kén ngài} phải chịu được {act|chuyển} sang {mon|Chân kén}."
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
    "{act|Tiêu hao} {mana|1 mana}, {act|bắn} {turn|3 phát} liên tục, {skill|sát thương} tăng dần theo từng loại ma đạn, từ {skill|1} rồi {skill|2} và loạt cuối là {skill|4}."
   ]
  }
 },
 "Lời nguyền của rồng": {
  "Địa ngục lửa": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana}. {tru|Gây 2 sát thương chuẩn} lên {foe|mọi quái địch}. {mute|Không trúng} {foe|người chơi}."
   ]
  }
 },
 "Hiệp sĩ hộ vệ": {
  "Lời thề": {
   "lines": [
    "Khi có {mon|1 hiệp sĩ khác} {place|trên sân}, {mon|Hiệp sĩ hộ vệ} có thể xuất trận như {star2|1 quái thú 2 sao}.",
    "Khi bạn đạt đủ {star3|3 sao}, nó nhận thêm {def|1 thủ}, {mdef|1 thủ phép} và {hp|3 máu}."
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
 "Khổng lồ thủ lĩnh": {
  "Đập phá": {
   "lines": [
    "{atk|Đòn đánh thường} chủ động của {mon|Khổng lồ thủ lĩnh} {act|tiêu hao} {mana|1 mana}. Những lần bị động thì không tốn.",
    "{turn|Sau mỗi đòn đánh thường}, nó tăng {turn|vĩnh viễn 1 công}. {spell|Đập phá} {hp|hồi thêm 1 máu}."
   ]
  }
 },
 "Chiến binh cưỡi rồng": {
  "Linh hoạt": {
   "lines": [
    "Khi {foe|bị nhắm đến bởi} {skill|sát thương từ 5 trở lên}, {mon|Chiến binh cưỡi rồng} tăng {act|khả năng né} {atk|đòn đó} lên 65%."
   ]
  },
  "Cưỡi rồng": {
   "lines": [
    "Khi phát động {act|tấn công}, {turn|50% công} sẽ {tru|gây sát thương chuẩn}, và {hp|hồi máu} cho bản thân."
   ]
  }
 },
 "Phù thuỷ bậc thầy": {
  "Cầu sấm": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {skill|gây sát thương phép} bằng 3 cộng với {ally|số sao hiện có của bạn}, lên {foe|đối thủ} hoặc lên {foe|1 quái thú địch}.",
    "{turn|Sau mỗi lần} {spell|Cầu sấm} {act|giết được} {foe|mục tiêu}, {spell|Cầu sấm} tăng thêm {skill|1 sát thương vĩnh viễn}."
   ]
  }
 },
 "Ngài Khổng lồ": {
  "Thổi độc": {
   "lines": [
    "{act|Tiêu hao} {mana|1 mana} để {skill|gây 4 sát thương phép} lên {foe|tất cả quái thú kẻ địch}. {foe|Quái sống sót} {spell|dính độc}, chịu {tru|1 sát thương chuẩn} {turn|đầu mỗi lượt}, {turn|kéo dài 3 lượt}."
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
 "Gương ký ức": {
  "lines": [
   "{act|Tạo bản sao} của {ally|1 đồng minh} đã {blood|hy sinh} {place|lên tay}.",
   "Nếu đó là {star3|quái thú từ 3 sao trở lên}, phải {act|tiêu hao thêm} {mana|1 mana}."
  ]
 },
 "Mê hoặc": {
  "lines": [
   "{act|Chọn} {ally|1 quái thú} {act|phát động} phép, {act|tiêu hao} {mana|0 mana}, {act|kích động} {foe|1 quái địch tấn công} vào {ally|1 đồng minh phe ta} (kể cả {ally|quái phát động}).",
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
   "{act|Huỷ} {atk|đòn} {act|nhắm đến} {ally|quái thú đó}. Đồng thời tăng {def|vĩnh viễn 1 thủ}, {act|ban} cho nó {atk|đòn đánh phép} tạm thời, và {act|trả đòn} ngay lập tức.",
   "(Nếu có {atk|đòn trả đòn} nữa ở phía sau thì sẽ {act|huỷ} {atk|đòn đó}.)"
  ]
 },
 "Nguyệt quang long thần hiệu": {
  "lines": [
   "{act|Ban} {ward|1 khiên phép} cho {mon|long thần đồng minh} và {hp|hồi 1 máu} cho {ally|các đồng minh khác}."
  ]
 },
 "Phượng hoàng long thần hiệu": {
  "lines": [
   "{act|Ban} keyword {atk|đòn đánh phép} cho {mon|long thần}, và tăng {def|4 thủ} {turn|đến hết} {atk|đòn đánh tiếp theo}."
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
 "Cuồng quyền long thần hoàn": {
  "lines": [
   "{hp|Hồi 2 máu} cho {mon|long thần}, {act|ban} {def|1 thủ} và {mdef|1 thủ phép}."
  ]
 },
 "Bạch hổ long thần hoàn": {
  "lines": [
   "{act|Ban} {spell|nội tại}: khi {mon|long thần} {atk|ra đòn}, {mute|đóng băng} {foe|quái thú địch}, {mute|khoá hành động} của chúng {turn|trong 2 lượt}."
  ]
 },
 "Kính vạn hoa": {
  "lines": [
   "{act|Tạo bản sao} của {ally|1 quái thú đồng minh} {place|trên sân} với {hp|1 máu hiện tại} ({hp|máu tối đa} không đổi).",
   "Hoặc {act|rút} {mon|1 lá Harpie Lady} từ {place|bộ bài}."
  ]
 },
 "Mê hoặc của Harpie": {
  "lines": [
   "{act|Chọn} {mon|1 Harpie Lady} {act|phát động} phép, {act|tiêu hao} {mana|0 mana}, {act|kích động} {foe|1 quái địch tấn công} vào {ally|1 đồng minh phe ta} (được {act|dùng} lên chính cô ấy).",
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
   "{act|Huỷ} {atk|đòn} {act|nhắm đến} {mon|Harpie Lady} đó. Đồng thời tăng {def|vĩnh viễn 1 thủ}, {act|ban} cho cô ấy {atk|đòn đánh phép} tạm thời, và {act|trả đòn} ngay lập tức.",
   "(Nếu có {atk|đòn trả đòn} nữa ở phía sau thì sẽ {act|huỷ} {atk|đòn đó}.)"
  ]
 },
 "Hồi sinh quái thú": {
  "lines": [
   "{act|Phát động} khi {foe|bị 1 quái thú địch tấn công}: {act|hồi sinh} 1 quái thú đã chết của cả 2 phe, quái thú đó lập tức {act|lao ra chặn} ngay {atk|đòn tấn công}. {turn|Tồn tại tối đa 2 lượt}.",
   "Hoặc {act|dùng} như phép chậm: {act|hồi sinh} quái thú, nó {turn|tồn tại đến 3 lượt}."
  ]
 },
 "Song sát": {
  "lines": [
   "{act|Chọn} {ally|2 quái thú đồng minh} để cùng {act|nhắm} vào {foe|1 kẻ địch}.",
   "{skill|Mỗi đợt sát thương} bị chặn bởi {def|thủ} hay {mdef|thủ phép} của {foe|kẻ địch đó} sẽ làm nó {blood|mất lớp phòng ngự đó} {turn|cho đến hết giao tranh}."
  ]
 },
 "Huỷ diệt": {
  "lines": [
   "{act|Tiêu diệt} {foe|1 quái thú địch bất kỳ}."
  ]
 },
 "Đòn cuối cùng": {
  "lines": [
   "Khi {ally|1 quái của bạn} bị {blood|tiêu diệt} bởi {foe|quái thú đối phương}, {act|kích hoạt} lá bài này để {act|chọn ra} {atk|đòn} hoặc {atk|skill đơn mục tiêu} dạng {atk|trả đòn} (tức là không phản ứng được) lên {foe|quái thú đó}.",
   "Tất cả {skill|sát thương} biến thành {tru|sát thương chuẩn}."
  ]
 },
 "Quả trứng thiên sứ": {
  "lines": [
   "{act|Phát động} khi {ally|1 quái thú} {foe|bị quái thú đối phương tấn công hoặc dùng kỹ năng gây sát thương nhắm đến}: {mute|ngăn chặn} {atk|đòn tấn công} đó, và cho phép {ally|1 quái thú bị nhắm đến} được {act|trả đòn} (dưới dạng hàng chờ)."
  ]
 },
 "Hộp ma thuật": {
  "lines": [
   "Khi {ally|1 quái thú đồng minh} {foe|bị nhắm đến bởi kỹ năng của đối phương}, {act|hoán đổi} vị trí của nó với {foe|1 quái thú của đối phương}, {turn|cho đến hết lượt đấu}."
  ]
 },
 "Mũ ma pháp": {
  "lines": [
   "Cần có {ally|quái} {place|trên sân}.",
   "{act|Tạo} {spell|mũ} che {place|sân} của bạn. {foe|Đối phương} chỉ thấy mũ. Bạn vẫn thấy {ally|quái thật}.",
   "Mũ: {turn|0 công}, {def|0 thủ}, {mdef|0 thủ phép}, {hp|1 máu}. {mute|Không điều khiển}. {mute|Không buff}.",
   "Mũ và quái {act|đổi chỗ} khi bạn {act|triệu hồi}, và {turn|khi bắt đầu lượt chung}.",
   "{atk|Đòn}, kỹ năng, phép trúng đúng ô quái thì vào quái; trúng ô mũ thì mũ chịu.",
   "Hết tác dụng khi còn đúng 1 mũ che đúng 1 quái thật."
  ]
 },
 "Giáp cơ khí": {
  "lines": [
   "Khi {ally|1 quái đồng minh} {foe|bị 1 kỹ năng của quái đối phương nhắm đến}: tăng {turn|vĩnh viễn 2 công} và {mdef|2 thủ phép} cho {ally|quái thú đó}.",
   "{turn|Trước khi đòn rơi}, nếu {turn|công} {turn|sau khi} tăng cao hơn {skill|sát thương} của {atk|đòn}, {act|phản nguyên đòn} về {foe|quái ra đòn}. ({skill|Sát thương} của phép chỉ tính loại sát thương cao nhất.)"
  ]
 },
 "Cỗ máy thời gian": {
  "lines": [
   "Khi {ally|1 quái đồng minh} {foe|bị chọn làm mục tiêu của phép, kỹ năng hoặc đòn đánh thường}: đưa {ally|quái đó} về trạng thái ở {turn|đầu 3 lượt chung trước}.",
   "(Nếu nó được {act|triệu hồi} {turn|sau mốc đó} thì về đúng trạng thái lúc vừa {act|triệu hồi}.)"
  ]
 },
 "Virus ăn mòn": {
  "lines": [
   "Chỉ {act|dùng} được khi {star1|quái 1 sao} {foe|đang bị nhắm đến} và {blood|bị hạ gục}. {spell|Virus} sẽ {act|ăn mòn} dần các {foe|quái thú cấp cao} ({star3|từ 3 sao trở lên}) trong {place|bộ bài} {foe|đối thủ}."
  ]
 },
 "Thu hồi quái thú": {
  "lines": [
   "{act|Thu} {ally|quái trên sân} và {ally|quái dự bị} về {place|bộ quái}. (Không tính token và bản sao.)",
   "{ally|Phép đang cầm} về {place|bộ phép}.",
   "{act|Rút} phép đúng số lá vừa thu. {act|Rút} quái dự bị đúng tổng số quái vừa thu.",
   "{act|Chọn} quái {act|ra sân} đúng số quái đã thu {place|trên sân}. Mỗi con không vượt sao của một quái đã thu.",
   "({star4|Quái 4 sao} tốn thêm {mana|1 mana}.)"
  ]
 },
 "Thanh gươm ánh sáng": {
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
   "{hp|Hồi phục 2 máu} cho {ally|tất cả đồng minh}. {act|Giải trừ} tất cả {mute|trạng thái bất lợi}."
  ]
 },
 "Phục kích": {
  "lines": [
   "Khi {foe|bị tấn công}, {act|chặn} {atk|đòn} trước.",
   "{act|Chọn} {ally|1 quái thú bất kỳ}. {ally|Quái đó} tăng {turn|2 công} {turn|trong đòn này} và {skill|gây sát thương giáp lá cà} lên {foe|quái đang tấn công}, mà không bị {atk|phản đòn}."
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
 "Vòng nguyền rủa ác ma": {
  "lines": [
   "{act|Chặn} {atk|đòn tấn công} hoặc {atk|skill gây sát thương} của {foe|quái thú}, và {act|nguyền} {foe|quái đó}. {skill|Sát thương} nó gây ra còn {turn|một nửa}, {turn|vĩnh viễn}."
  ]
 },
 "Sợi xích địa ngục": {
  "lines": [
   "{mute|Khống chế} {foe|1 quái thú} {turn|trong 2 lượt} và làm {def|thủ} cùng {mdef|thủ phép} về 0."
  ]
 },
 "Lá chắn phản đòn": {
  "lines": [
   "{act|Phản đòn} {foe|kỹ năng đang nhắm mình} sang {foe|1 kẻ địch bất kỳ}."
  ]
 },
 "Gương phòng hộ": {
  "lines": [
   "{act|Tạo} {ward|rào chắn} {mute|ngăn} {atk|đòn tấn công giáp lá cà}, {act|cướp} {turn|1/2 mọi chỉ số} của {foe|quái thú đang tấn công}.",
   "Là phép {turn|vĩnh viễn}. Nếu không {act|tái kích hoạt} {turn|trong 3 lượt kế tiếp} sẽ bị {blood|loại bỏ}."
  ]
 }
};
