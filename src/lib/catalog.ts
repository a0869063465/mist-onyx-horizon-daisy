import { applyMonster, applySpell } from "@/lib/card-edits";
import { TRIAL_DECKS } from "@/lib/trial-deck";

export type MonsterCard = {
  id: string;
  name: string;
  /** Quái token thuần tuý KHÔNG có sao (chủ game 19/12): Mũ, Tế lễ của ác quỷ, Chân kén, linh hồn bị đánh cắp. */
  stars?: number;
  gems: number;
  skill: string;
  atk: number;
  def: number;
  mdef: number;
  hp: number;
  art: string;
  picture?: string;
  since?: string;
  still?: boolean;
  strong?: string;
  weak?: string;
  counter?: string;
};

export type SpellCard = {
  id: string;
  name: string;
  gems: number;
  effect: string;
  picture?: string;
  env?: boolean;
  /** Lá Trang bị (keyword Trang bị, chủ game 10/11): gắn lên 1 quái của mình, cộng chỉ số ghi trên lá. */
  gear?: boolean;
  since?: string;
};

export const MONSTERS: MonsterCard[] = [
  {
    "id": "phu-thuy-thoi-gian",
    "name": "Phù thuỷ thời gian",
    "stars": 4,
    "gems": 1,
    "skill": "__**Lão hoá**__. \nChọn 1 quái thú là đối thủ hoặc đồng minh.\nĐồng minh (1-3 sao) tăng 35% chỉ số. \nĐối thủ giảm 35% chỉ số,\n\n__**Cường hoá Lão Hoá.**__\nVòng quay thời gian sẽ mở ra\nNếu thành công. Cường hoá Láo hoá tiêu diệt ngay kẻ địch. \nĐồng minh đặc biệt thì tiến hoá.\nLưu ý: Vòng xoay thất bại, ta sẽ tự hủy.\n\n**__Dòng chảy thời gian__**. \nTốn 2 mana. Ảnh hưởng của ma pháp cường hoá của lão hoá lên tất cả các bài quân trên sân.\nLưu ý: Vòng xoay thất bại, ta sẽ tự hủy, và người chơi mất 12 máu.",
    "atk": 1,
    "def": 1,
    "mdef": 2,
    "hp": 1,
    "art": "thoi-gian",
    "strong": "Đa năng, thay đổi cục diện ván đấu. \nQuái 1 sao nhưng late vẫn khoẻ.",
    "weak": "- Đầu game sẽ khó chơi hơn quái 1 sao khác.\n- Có rủi ro "
  },
  {
    "id": "rong-phun-hoa-cau",
    "name": "Rồng canh pháo đài",
    "stars": 3,
    "gems": 0,
    "skill": "__**Lộ diện**__: \nTiêu hao 0 mana để làm lộ diện tất cả quái thú trên tay của đối thủ.\n\n__**Hoả cầu**__: \nTiêu hao 1 mana phóng cầu lửa, giảm 2 thủ phép và gây 2 sát thương phép lên 1 kẻ địch hoặc người chơi.",
    "atk": 4,
    "def": 1,
    "mdef": 2,
    "hp": 4,
    "art": "rong-hoa"
  },
  {
    "id": "chien-si-gam-nham",
    "name": "Chiến sĩ gặm nhắm",
    "stars": 2,
    "gems": 1,
    "skill": "**__Khiên thú sĩ__**: \nỞ trạng thái phòng thủ, tôi tiêu 1 mana để tăng gấp đôi phòng ngự và thêm 2 máu tối đa. ",
    "atk": 3,
    "def": 1,
    "mdef": 1,
    "hp": 5,
    "art": "gam",
    "strong": "Quái 2 sao nhưng rất trâu",
    "weak": "Công trung bình.",
    "counter": "Nó muốn kích khiên và hồi máu phải có mana, hãy dụ nó kích skill và tiêu diệt lúc nó hết tài nguyên."
  },
  {
    "id": "kiem-si-lua-thieng",
    "name": "Kiếm sĩ lửa thiêng",
    "stars": 4,
    "gems": 0,
    "skill": "**__Vệt lửa__**: \nTiêu hao 1 mana để gây 4 sát thương phép lên 1 kẻ địch.\n\n__**Truy cùng diệt tận:\n**__Sau đòn phép đầu tiên, có thể tiêu thêm 2 máu để gây thêm 4 sát thương phép một lần nữa.\n\n**__Hoả thần long__**: \nTiêu hao thêm 3 máu và 1 mana để gây 4 sát thương phép và 2 sát thương chuẩn.",
    "atk": 3,
    "def": 0,
    "mdef": 2,
    "hp": 7,
    "art": "kiem-si"
  },
  {
    "id": "dau-si-bo-tot",
    "name": "Đấu sĩ bò tót",
    "stars": 4,
    "gems": 1,
    "skill": "**__Chiến lợi phẩm__**: \nHạ gục mục tiêu trong chiến trường\n- Quái 1-3 sao cho 2 điểm, 4 sao cho 3, từ 5 sao cho 4.\n- Hai điểm đầu tiên hồi máu. Điểm dư sau đó chuyển thành máu tối đa, công, rồi phòng ngự.",
    "atk": 5,
    "def": 1,
    "mdef": 3,
    "hp": 6,
    "art": "bo-tot"
  },
  {
    "id": "trieu-hoi-ac-ma",
    "name": "Triệu hồi ác ma",
    "stars": 5,
    "gems": 1,
    "skill": "__**Khế ước ác ma:\n**__Sao 5 mana 1\nTa chỉ có thể ra sân bằng khế ước với ít nhất 1 quái thú hiến tế.\nTiết lộ ta trên tay, đồng thời tiêu hao 6 máu của người chơi để ký khế ước ác ma, ngươi được chọn 1 lá phép 1 mana lên tay, đồng thời giảm sao của ta xuống 1 bậc.\n\n**__Sấm địa ngục: __**\nTiêu hao 0 mana để gây 5 sát thương phép lên 1 kẻ địch\nKẻ đang ẩm ướt sẽ nhận thêm 2 sát thương chuẩn, và lan ra mọi kẻ địch ẩm ướt khác trên sân.",
    "atk": 6,
    "def": 0,
    "mdef": 1,
    "hp": 4,
    "art": "ac-ma"
  },
  {
    "id": "ky-si-bong-toi",
    "name": "Hắc ám kỵ sĩ Gaia",
    "stars": 5,
    "gems": 1,
    "skill": "__**Thương xuyên phá:**__\nTa đâm mũi thương xuyên thủng phòng ngự của kẻ địch, loại bỏ thủ của chúng, tăng cho công của ta. Đồng thời hồi lại máu bằng 50% sát thương gây ra.\n\n__**Vó ngựa huỷ diệt:**__\nTa không thể tấn công bình thường, mà tấn công thông qua lá phép tạo trên tay mỗi lượt.\nLưu ý: các lá vó ngựa huỷ diệt tạo ra sau sẽ biến mất nếu bạn không tấn công ngay.\n\n__**Hiến tế:**__ (0 mana)\n• Gaia đi qua con đường hỗn mang trong 5 lượt. Nó hiến tế linh hồn: công và phòng ngự về 0, và không thể hành động.\n• Đưa tất cả quái 1 sao từ sân và trong bộ về tay (tối đa 4 lá), mỗi 1 quái 1 sao triệu hồi trong thời gian này làm mồi cho hiến tế: Gaia tăng 1 phòng ngự và hồi 1 máu cuối lượt đấu.\n• Sau khi băng qua hỗn mang, linh hồn quay về, tiến hoá thể xác, giải mọi trạng thái bất lợi và hồi đầy máu. Nó hoá thành Chiến binh huyền thoại.",
    "atk": 3,
    "def": 1,
    "mdef": 1,
    "hp": 7,
    "art": "ky-si"
  },
  {
    "id": "yeu-tinh-chuc-phuc",
    "name": "Thánh tinh linh",
    "stars": 2,
    "gems": 1,
    "skill": "__**Lời chúc phúc của tinh linh**__: \nKhi ở trên sân, quái khác của bạn được +1 phòng ngự.\n\n__**Ban phước**__: \nNội tại: Mỗi lượt, lần đầu 1 quái thú đồng minh tấn công hoặc chặn đòn, ban phước cho quái thú đó, tăng 2 công và 2 sát thương kỹ năng khi lao lên, và 2 phòng ngự khi lao ra chặn đòn.",
    "atk": 0,
    "def": 1,
    "mdef": 1,
    "hp": 3,
    "art": "yeu-tinh"
  },
  {
    "id": "mo-voi-ma-mut",
    "name": "Mộ voi ma mút",
    "stars": 2,
    "gems": 1,
    "skill": "**__Nguyền rủa__**: \nKhi ta được triệu hồi, nguyền rủa lên chính ta, đầu mỗi lượt sẽ chịu 1 sát thương chuẩn trong 4 lượt, và ngăn chặn mọi hiệu ứng hồi máu.\nÁm lời nguyền lên mọi kẻ địch từng giáp lá cà với ta.",
    "atk": 3,
    "def": 1,
    "mdef": 1,
    "hp": 4,
    "art": "mo-voi-ma-mut",
    "strong": "Thủ rất to, skill rất mạnh",
    "weak": "Không có dame tay.",
    "counter": "Ra quái thủ cao để huỷ dame tay của nó, hoặc ra quái công cao cùng tự huỷ với nó."
  },
  {
    "id": "ong-khong-lo",
    "name": "Ong khổng lồ",
    "stars": 2,
    "gems": 0,
    "skill": "__**Kim châm tê liệt**__: \nTiêu hao 1 mana gây tê liệt 1 quái thú trong 5 lượt.",
    "atk": 4,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "ong"
  },
  {
    "id": "linh-chien-da-khong-lo",
    "name": "Lính chiến đá khổng lồ",
    "stars": 2,
    "gems": 2,
    "skill": "**__Tường thành__**: \nNội tại: khi ta trên sân, quái địch không thể chọn mục tiêu tấn công khác ngoài ta.\nNội tại: với mỗi đợt công kích phòng ngự của ta giảm đi 1.",
    "atk": 2,
    "def": 3,
    "mdef": 3,
    "hp": 6,
    "art": "linh-da",
    "strong": "Thủ mạnh, máu nhiều, còn đỡ được đòn cho team.",
    "weak": "Không có công",
    "counter": "Nó đỡ đòn hộ cũng phải hao mana, hơn nữa khả năng phản đòn của nó cực thấp.\nCứ lấy quái công cao mà giáp đánh."
  },
  {
    "id": "khung-long-vay-kiem",
    "name": "Khủng long vãy kiếm",
    "stars": 2,
    "gems": 1,
    "skill": "**__Vãy phá giáp__**: \nGiao tranh giáp lá cà làm giảm 2 thủ của quái địch.",
    "atk": 1,
    "def": 3,
    "mdef": 0,
    "hp": 5,
    "art": "khung-long",
    "strong": "Khả năng thủ và trừ giáp khi có nhiều đồng minh nhồi vào.",
    "weak": "- Đơn chiến\n- không có thủ phép",
    "counter": "- 1 phép mạnh, hoặc 2 phép trung bình"
  },
  {
    "id": "rong-boc-trung",
    "name": "Rồng bọc trứng",
    "stars": 4,
    "gems": 1,
    "skill": "__**Thế công \n**__+4 công.\n \n__**Thế thủ \n**__+2 phòng ngự và không được tấn công. Hết lượt ở thế thủ thì hồi 3 máu.",
    "atk": 0,
    "def": 1,
    "mdef": 0,
    "hp": 8,
    "art": "rong-trung"
  },
  {
    "id": "ga-he-dang-so",
    "name": "Gã hề đáng sợ",
    "stars": 1,
    "gems": 0,
    "skill": "**__Quả cầu bóng đêm__**: \nTiêu 1 mana tích luỹ năng lượng bóng tối mỗi lượt (lượt tích luỹ tự động ở lượt đối thủ mà không tiêu hao mana) tích đủ 2 lần có thể thi triển kỹ năng gây 6 sát thương, cứ thêm 2 lần gây thêm 4 sát thương.",
    "atk": 0,
    "def": 2,
    "mdef": 2,
    "hp": 3,
    "art": "ga-he",
    "strong": "Chỉ số khá, sát thương cao",
    "weak": "- Tích sát thương lâu\n- Không có sức thủ",
    "counter": "Dùng quái có dame vật lý đánh vào, đặc biệt đang lúc hắn gồng skill."
  },
  {
    "id": "tho-den-tinh-nghich",
    "name": "Thỏ đen tinh nghịch",
    "stars": 1,
    "gems": 1,
    "skill": "__**Nhảy qua lại**__: \nCó khả năng né 60% đối với các đòn đánh vật lý.\nLưu ý:\nCác đòn đánh phép và sát thương hỗn hợp sẽ không né được.",
    "atk": 4,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "tho-den",
    "strong": "Công cao, có khả năng né tránh",
    "weak": "- Không né được phép\n- Máu rất thấp",
    "counter": "Dùng phép vào nó."
  },
  {
    "id": "sangan",
    "name": "Sangan",
    "stars": 1,
    "gems": 1,
    "atk": 0,
    "def": 1,
    "mdef": 1,
    "hp": 2,
    "art": "sangan.webp",
    "skill": "__**Gọi bầy**__\nKhi ta ra sân, bỏ trên tay 1 lá bài để rút ngẫu nhiên 2 lá 1 sao khác nhau (ngoài ta) từ trong bộ bài.\nKhi ta trên sân, có thể hiến tế chính ta để triệu hồi miễn phí 1 quái 1 sao khác như 1 lượt triệu hồi thứ 2 mà không hao mana (mana của quái 1 sao đó vẫn tính vào mộ mana như thông thường)"
  },
  {
    "id": "cuc-bong-ma-quai",
    "name": "Kuriboh",
    "stars": 1,
    "gems": 0,
    "skill": "__**Phát nổ**__\nNội tại: kuriboh sẽ tự phát nổ khi giáp lá cà. Gây 1 sát thương chuẩn lên quái đối đầu.\n\n__**Cấp số nhân**__\ntiêu hao 1 mana, kuriboh sẽ tự nhân đôi sau khi bị tiêu diệt.",
    "atk": 1,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "bong",
    "strong": "Đa năng, từ tấn công, đến phòng thủ, thậm chí ngay từ trên tay.",
    "weak": "Dùng 1 lần rồi mất, hao bài."
  },
  {
    "id": "quai-thu-thien-su",
    "name": "Quái thú thiên sứ",
    "stars": 1,
    "gems": 1,
    "skill": "**__Cầu nguyện__**: \nMỗi lần đến lượt, người chơi cần tiêu hao 1 mana để cầu nguyện, duy trì tôi trên sân khi đến lượt.\n\n**__Ân huệ thiên sứ__**: \nNếu có tôi trên sân, người chơi sẽ nhận thêm 1 mana mỗi khi đến lượt.",
    "atk": 0,
    "def": 0,
    "mdef": 0,
    "hp": 4,
    "art": "thien-su",
    "strong": "Trade mana giúp đẩy ván đấu cực nhanh",
    "weak": "Dễ bị khắc chế, và ngốn mana nếu dùng sai.",
    "counter": "Tiêu diệt nó ngay khi có thể."
  },
  {
    "id": "tinh-linh-dan-hac",
    "name": "Tinh linh đàn hạc",
    "stars": 2,
    "gems": 2,
    "skill": "__**Tiếng nhạc du dương**__\nKhi triệu hồi trao 2 mana vào mộ mana của bạn. Đầu mỗi lượt của bạn, bạn sẽ được nhận thêm 1 mana.",
    "atk": 0,
    "def": 0,
    "mdef": 0,
    "hp": 3,
    "art": "tinh-linh-dan-hac"
  },
  {
    "id": "thien-su-vo-hinh",
    "name": "Thiên sứ vô hình",
    "stars": 1,
    "gems": 2,
    "skill": "__**Mũi tên thiên sứ**__\nNội tại: Khi gây sát thương lên người chơi đối thủ, rút 1 lá bài.",
    "atk": 2,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "thien-su-vo-hinh"
  },
  {
    "id": "robot-mini",
    "name": "Robot mini",
    "stars": 1,
    "gems": 1,
    "skill": "__**Cứu bồ**__\nKhi ta được triệu hồi, nếu trong bộ bài của bạn chỉ có từ 8 quái thú trở xuống, và chỉ tối đa 3 quái thú khác nhau (ngoài ta ra), thì được chọn 1 trong các quái đó và lấy lên tay. Nếu chọn Long thần, bạn được hồi 1 mana và thêm 1 mana mộ.\nNếu bạn có Long thần hoàn hoặc Robot mini trên sân, bạn có thể triệu hồi quái thú còn lại như 1 lần triệu hồi thêm trong lượt.\n\n__**Lắp ghép**__\nLắp ghép ta với 1 Long thần hoàn trên sân, tăng cho Long thần +1 công và 1 máu. Trong lúc lắp ghép, ta sẽ không thể hành động, và phòng ngự về 0.\nKhi Long thần rời sân, trả ta về tay của bạn.",
    "atk": 0,
    "def": 3,
    "mdef": 3,
    "hp": 1,
    "art": "robot-mini"
  },
  {
    "id": "te-giac-be-con",
    "name": "Tê giác bé con",
    "stars": 1,
    "gems": 0,
    "skill": "__**Tiến hoá**__\nKhi tích luỹ đủ 2 sát thương từ ra đòn. Tự động tiêu hao 1 mana, và tiến hoá thành dạng tiếp theo. Đồng thời tự chuyển bản thân ra vị trí hàng trước.",
    "atk": 2,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "te-giac",
    "strong": "Kiểm soát tốt thì sẽ có quái mạnh ở giai đoạn cực sớm.",
    "weak": "Rất dễ chết và hao tài nguyên nếu dùng sai",
    "counter": "Đừng để nó tiến hoá và hồi phục, \nHãy tất tay 1 lần. "
  },
  {
    "id": "phu-thuy-ti-hon",
    "name": "Phù thuỷ tí hơn",
    "stars": 1,
    "gems": 0,
    "skill": "**__Cầu sấm__**: \nDùng 1 mana gây sát thương phép bằng 1 cộng với số sao hiện có, lên đối thủ hoặc lên 1 quái địch.",
    "atk": 1,
    "def": 0,
    "mdef": 2,
    "hp": 3,
    "art": "ti-hon",
    "strong": "Đầu game hay cuối game đều khoẻ",
    "weak": "Không có sức thủ",
    "counter": "Đánh bằng quái vật lý, nếu công cao chỉ cần 1 đòn"
  },
  {
    "id": "sau-non",
    "name": "Sâu non",
    "stars": 3,
    "gems": 0,
    "skill": "__**Hoá Kén**__: \nTiêu hao 1 mana.\nKén có công 0, thủ 3, thủ phép 1, máu 4.\nTiêu thêm 1 mana để tạo tối đa 2 chân kén, để phòng ngự tốt hơn.\nKén và chân kén hồi 1 máu sau mỗi lượt.\n\nSố Cam: \nĐầu lượt của bạn, kén đếm thêm 1.\nĐủ 4 lần đếm, kén ngài có thể nở ra Ngài Khổng lồ, \nĐủ 5 lần đếm, Ngài Nữ hoàng, \nĐủ 6 lần đếm, Ngài tối thượng.\nChết từ mốc 4 trở lên thì nở đúng ngài mốc đó. ",
    "atk": 1,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "sau-non",
    "strong": "Sau khi tiến hoá rất mạnh.",
    "weak": "Thời gian kén tuy không lâu, nhưng cũng không dễ để bảo vệ.",
    "counter": "Nếu nó đã hoá kén thì tiêu diệt kén sớm nhất có thể."
  },
  {
    "id": "trai-tim-hai-long",
    "name": "Trái tim hải long",
    "stars": 4,
    "gems": 0,
    "skill": "__**Triều lên:\n**__gây 4 sát thương phép lên 1 lẻ địch\n\n__**Con nước lớn tàn phá: \n**__thêm 1 mana, gây 5 sát thương phép và thêm 1 kẻ địch ngẫu nhiên.\n\n**__Đại hồng thuỷ huỷ diệt__**: \nthêm 2 mana, gây 6 sát thương phép lên tất cả kẻ địch.\n\n__**Ngập lụt**__\nKẻ bị đòn này hạ thì đối phương không dùng ô đó đến hết lượt kế của họ.",
    "atk": 4,
    "def": 1,
    "mdef": 1,
    "hp": 6,
    "art": "hai-long"
  },
  {
    "id": "sua-hut-ma-phap",
    "name": "Sứa hút ma pháp",
    "stars": 2,
    "gems": 0,
    "skill": "**__Phản phép__**:\nBất kỳ quái thú nào tấn công phép thuật vào ta, tiêu diệt ngay quái thú đó.\n\nLưu ý: Tấn công phép thuật là đòn tấn công có nhiều dame phép thuật hơn.",
    "atk": 3,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "sua"
  },
  {
    "id": "con-thinh-no-cua-hai-vuong",
    "name": "Cơn thịnh nộ của hải vương",
    "stars": 1,
    "gems": 0,
    "skill": "__**Hộ thần:**__\nNhận 1 lá chắn vật lý và 1 lá chắn phép vĩnh viễn.\n\nĐè nén: \nMỗi hành động của đối thủ nhắm vào phe ta cho ta +3 công và +3 sát thương cho \"cơn thịnh nộ của hải thần\".\n  \nCơn thịnh nộ của hải thần:\nTiêu hao 1 mana. Gây 2 + 3 × số lần bị đè nén, lên 1 kẻ địch hoặc người chơi đối thủ.\n\nBiển lặng:\nSau khi tấn công hoặc thi triển kỹ năng.Cơn thịnh nộ sẽ biến mất.",
    "atk": 1,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "hai-vuong"
  },
  {
    "id": "chien-binh-lan-khuat",
    "name": "Chiến binh lẫn khuất",
    "stars": 1,
    "gems": 0,
    "skill": "Ẩn mình: \nTiêu hao 1 mana. Tạo ra thế thân ngay vị trí ta đang đứng. Trong lúc ẩn mình, có thể tuỳ ý ám sát kẻ địch mà không bị phản đòn, sát thương lúc đó gây ra sẽ là sát thương chuẩn. \n\nSố cam cho thấy quá trình ẩn thân đang bắt đầu.",
    "atk": 2,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "lan-khuat",
    "since": "2026-10-13"
  },
  {
    "id": "ke-san-moi-tu-than",
    "name": "Kẻ săn mồi tử thần",
    "stars": 1,
    "gems": 1,
    "skill": "Kẻ săn mồi tử thần\n- Ta nhắm đến 1 mục tiêu nào đấy. Liên tục hồi sinh và thay đổi loại sát thương đến khi con mồi của mình gục xuống.\n- Mỗi lượt ngươi cần tiêu hao 1 mana, để truy sát con mồi của mình.",
    "atk": 3,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "san-moi",
    "since": "2026-10-13"
  },
  {
    "id": "sat-nhan-bat-giu",
    "name": "Sát nhân bắt giữ",
    "stars": 1,
    "gems": 1,
    "skill": "Bắt Giữ:\nTiêu hao 0 mana, (không bị tính là hành động). Chọn 1 quái thú địch và khoá cứng đến hết lượt này. (Quái hiện nguyên hình, bị khoá hành động và tất cả buff phòng ngự có lợi)",
    "atk": 3,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "sat-nhan",
    "since": "2026-10-13"
  },
  {
    "id": "kraken",
    "name": "Kraken",
    "stars": 2,
    "gems": 0,
    "skill": "**__Đắm tàu__**:\nBất kỳ quái thú nào tấn công vật lý vào ta, tiêu diệt ngay quái thú đó.\n\nLưu ý: Tấn công vật lý là đòn tấn công có nhiều dame vật lý hơn.",
    "atk": 3,
    "def": 0,
    "mdef": 0,
    "hp": 3,
    "art": "kraken",
    "strong": "Trao đổi vật lý, dame rất to, thủ rất mạnh.\n",
    "weak": "Không có thủ phép, máu không cao",
    "counter": "Đánh phép trúng nó"
  },
  {
    "id": "nang-va-gio",
    "name": "Nắng và gió",
    "stars": 2,
    "gems": 1,
    "skill": "**__Gió dịu đi__**:\nKhi trạng thái ẩn, bị nhắm đến bởi 1 quái thú, chặn đòn tấn công đó, thổi bay 1 ngọc mana và 1 mana trong mộ của đối thủ.\n\n**__Nắng ấm lên__**:\nTiêu hao 2 mana, gây 1 sát thương chuẩn lên toàn bộ quái thú trên sân và người chơi 2 bên. Đồng thời trả lại 1 mana sau khi thi triển thành công.",
    "atk": 0,
    "def": 0,
    "mdef": 0,
    "hp": 4,
    "art": "nang-va-gio",
    "since": "2026-11-22"
  },
  {
    "id": "rua-may-ban-da",
    "name": "Rùa máy bắn đá",
    "stars": 3,
    "gems": 0,
    "skill": "**__Pháo kích__**:\nDùng 1 quái thú đang trên sân của mình làm đạn pháo. Gây sát thương chuẩn bằng 65% máu của quái đó + số sao của nó lên 1 mục tiêu (quái, người chơi, tường thành).\n\n**__Vo đá__**:\nTiêu hao 1 mana, tạo ra 1 Hộ vệ đá ở hàng trước.",
    "atk": 0,
    "def": 3,
    "mdef": 1,
    "hp": 3,
    "art": "rua-may-ban-da",
    "since": "2026-11-23"
  },
  {
    "id": "than-gio",
    "name": "Thần gió",
    "stars": 2,
    "gems": 0,
    "skill": "**__Nổi gió__**:\n1 mana, thổi 1 lá tường thành hoặc 1 quái thú về bộ bài đối phương, đối thủ được rút 1 lá bài.",
    "atk": 2,
    "def": 0,
    "mdef": 3,
    "hp": 5,
    "art": "than-gio",
    "since": "2026-12-08"
  },
  {
    "id": "vua-suong-mu",
    "name": "Vua sương mù",
    "stars": 2,
    "gems": 0,
    "skill": "**__Phủ sương mù__**:\nTiêu hao 1 mana, để đổi 1 lá bài đồng minh trên sân, với 1 lá bài có chỉ số máu chênh lệch không quá 2 đơn vị trong bộ bài (lựa chọn từ 2 lá) về sân ở trạng thái úp.",
    "atk": 3,
    "def": 0,
    "mdef": 4,
    "hp": 3,
    "art": "vua-suong-mu",
    "since": "2026-12-08"
  },
  {
    "id": "long-than-hoan",
    "name": "Long thần hoàn",
    "stars": 3,
    "gems": 1,
    "skill": "__**Biến hoá**__\nKhi ta 3 sao, khi ra sân và đầu mỗi lượt của ngươi, chọn 1 trong 3 lá phép tạo ra để biến hình.\nKhi ta 4 sao, sẽ có thêm 3 dạng biến hình nữa, tăng gấp đôi chỉ số nhận được từ Robot mini.\nLưu ý:\nCác lá phép biến hình sẽ biến đổi hình dáng của long thần, và ban hiệu ứng ngay lập tức.\n\n__**Tiến hóa**__\nKhi ta 5 sao, sẽ có thêm 1 lần hành động nữa trong lượt, tăng gấp ba buff nhận từ Linh hoạt.\nKhi ta 6 sao, hiệu ứng dạng biến hình được lưu lại vĩnh viễn, mỗi lần tấn công, ta có thể hiến tế 1 quái 1 sao để tăng 4 công và nhận xuyên chặn.\nLưu ý:\nỞ 6 sao ta mang cùng lúc tối đa 1 + x dạng, x là số Robot mini ta đang lắp ghép. Mang đủ mà biến thêm thì bỏ dạng cũ nhất.\n\n__**Linh hoạt**__\nMỗi lần đổi dạng, long thần hồi 1 máu, nhận 1 công dùng cho lần tấn công tiếp theo.\nLưu ý:\nLong thần sẽ trở về các chỉ số gốc sau khi nó tấn công xong.",
    "atk": 2,
    "def": 1,
    "mdef": 1,
    "hp": 2,
    "art": "long-than-hoan",
    "since": "2026-11-28"
  },
  {
    "id": "kazura",
    "name": "Người tiền sử dung nham",
    "stars": 2,
    "gems": 1,
    "skill": "**__Săn bắt vì bạn__**: \n- Khi tấn công, sát thương ăn vào máu mục tiêu, hồi lượng máu đó cho Người tiền sử đất. (Phần sát thương dư hồi cho tôi.)\n \n- Điểm số phía trên là số máu ảo mà tôi hiện có (do Người tiền sử đất kiếm được)\n\n__**Ngủ đông\n**__Tôi Không thể bị chọn làm mục tiêu tấn công trong 2 lượt đầu ra sân. Và cũng không thể làm gì trong 2 lượt đó.",
    "atk": 5,
    "def": 1,
    "mdef": 0,
    "hp": 2,
    "art": "kazura",
    "strong": "Công rất cao",
    "weak": "Máu yếu, không có thủ phép",
    "counter": "- 1 phép thường là đi\n- Hoặc lấy quái cấp thấp công cao đổi ngang."
  },
  {
    "id": "kizuran",
    "name": "Người tiền sử đất",
    "stars": 2,
    "gems": 1,
    "skill": "**__Chịu đòn vì bạn__**: \nSát thương do tôi nhận được biến thành điểm tích luỹ. Điểm do tôi kiếm được sẽ tạo thành giáp ảo cho Người tiền sử dung nham, giúp hắn tự tin hơn khi giao tranh.\n\nSố cam:\nĐây là điểm do Người tiền sử dung nham kiếm được, nó sẽ hồi máu cho tôi.",
    "atk": 2,
    "def": 0,
    "mdef": 0,
    "hp": 6,
    "art": "kizuran",
    "strong": "Máu rất trâu",
    "weak": "Không có điểm phòng ngự",
    "counter": "Nó chỉ thực sự khoẻ khi có kazura\nKhông thì chỉ cần dồn 2-3 đòn là đi."
  },
  {
    "id": "ke-giam-ho-linh-hon",
    "name": "Kiếm sĩ tiên tộc",
    "stars": 3,
    "gems": 1,
    "skill": "__**Kiếm tiên**__: \nSau khi ra đòn, sát thương gây ra sẽ chuyển thành hồi máu cho 1 quái thú đồng minh mất máu nhiều nhất, hoặc là người chơi.\nHồi máu dư ra sẽ chuyển thành công cho ta cho đòn đánh kế tiếp.\nLưu ý: sát thương cộng thêm không thể chuyển thành buff. Nên máu được hồi luôn tối đa là 3.",
    "atk": 3,
    "def": 0,
    "mdef": 1,
    "hp": 3,
    "art": "ke-giam-ho-linh-hon"
  },
  {
    "id": "mat-xanh-huy-diet",
    "name": "Rồng trắng mắt xanh",
    "stars": 7,
    "gems": 1,
    "skill": "__**Tế lễ:\n**__Với mỗi quái thú hiến tế thêm vào, ta được giảm thêm 1 sao khi triệu hồi.\n\n__**Cầu sấm ánh sáng:\n**__Tiêu hao 1 mana. Đòn tấn công tiếp theo thành tia sáng huỷ diệt, sát thương chuẩn bằng đúng công. Sau đòn đó trở lại đánh thường.",
    "atk": 8,
    "def": 4,
    "mdef": 4,
    "hp": 8,
    "art": "mat-xanh-huy-diet"
  },
  {
    "id": "mat-do-tan-pha",
    "name": "Mắt đỏ tàn phá",
    "stars": 6,
    "gems": 0,
    "skill": "__**Cầu lửa địa ngục :\n**__Tiêu hao 1 mana. Hắn khạc quả cầu lửa địa ngục gây sát thương hỗn hơp (4 vật lý, 5 phép và 2 chuẩn) lên quái thú trúng đòn.\n\nNếu tiêu diệt quái thú đó (Mà sát thương còn dư từ 6 trở lên)\nGây sát thương còn dư lên tất cả quái thú còn lại của kẻ địch.",
    "atk": 6,
    "def": 2,
    "mdef": 2,
    "hp": 7,
    "art": "mat-do-tan-pha"
  },
  {
    "id": "hoa-an-thit-nguoi",
    "name": "Hoa ăn thịt người",
    "stars": 1,
    "gems": 1,
    "skill": "Tôi Không đánh thường. Cũng Không thể chặn.\n__**Hấp thụ**__\nCướp 2 máu tối đa của 1 kẻ địch.",
    "atk": 0,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "hoa-an-thit-nguoi",
    "still": true,
    "strong": "Thủ cao, cướp máu vĩnh viễn, và như 1 dạng dame chuẩn.",
    "weak": "Máu cơ bản thấp, không có thủ phép.",
    "counter": "Tiêu diệt sớm với skill phép."
  },
  {
    "id": "thuong-quan-long",
    "name": "Thương quản long",
    "stars": 6,
    "gems": 1,
    "skill": "__**Cò quay.\n**__Tiêu hao 1 mana\nBa nòng, mỗi nòng có tỉ lệ 45% được bắn.\nNòng 1: gây 6 sát thương vật lý. \nNòng 2: gây 5 sát thương phép. \nNòng 3: gây 4 sát thương chuẩn.\nMỗi nòng chọn 1 kẻ ngẫu nhiên, nhắm vào các kẻ địch khác nhau.",
    "atk": 6,
    "def": 1,
    "mdef": 3,
    "hp": 5,
    "art": "thuong-quan-long"
  },
  {
    "id": "may-nem-bom-hinh-nhen",
    "name": "Máy ném bom hình nhện",
    "stars": 4,
    "gems": 0,
    "skill": "**__Súng phóng lựu__**: \nTiêu hao 1 mana. Chọn 1 mục tiêu.\nTạo cơn mưa bom 5 quả, mỗi quả 1 sát thương chuẩn, nhằm đa phần vào mục tiêu chính và lạc đạn bay đến quái địch khác hoặc người chơi địch.",
    "atk": 5,
    "def": 1,
    "mdef": 3,
    "hp": 5,
    "art": "kho-nhen-may"
  },
  {
    "id": "khong-lo-mot-mat",
    "name": "Khổng lồ 1 mắt",
    "stars": 1,
    "gems": 0,
    "skill": "**__Đập phá__**: \nTăng cho hắn 1 công vĩnh viễn sau mỗi đòn đánh thường.",
    "atk": 3,
    "def": 1,
    "mdef": 0,
    "hp": 3,
    "art": "khong-lo-mot-mat",
    "strong": "Vô dịch trong đấu vật lý",
    "weak": "Không có thủ phép",
    "counter": "Gây dame phép hoặc chuẩn. Chỉ 1 đòn. \n\nĐừng để hắn tích quá nhiều số, Đây là con quái 1 sao duy nhất có thể 1 mình tiễn bạn đi đấy. Đừng đùa với bài của ngài chủ tịch (Kaiba)"
  },
  {
    "id": "may-quay-thuong",
    "name": "Máy quay thưởng",
    "stars": 5,
    "gems": 0,
    "skill": "__**Quay thưởng:\n**__Quay thưởng một lần mỗi lượt, (Lượt quay không ảnh hưởng đến hành động)\n\nVòng quay trúng 2 ô giống nhau thì nhận được hiệu ứng. Quay trượt thì tăng sát thương cho kỹ năng.\n\n- Số 7: nhận mọi hiệu ứng có lợi. (Cường hoá, nhận mọi hiệu ứng cường hoá)\n- Kiếm: +2 công vĩnh viễn. (Cường hoá thêm +2 công.)\n- Khiên: +1 phòng ngự vĩnh viễn. (Cường hoá thêm +1 phòng ngự.)\n- Thập tự: hồi 3 máu. Máu dư thành máu tối đa. (Cường hoá thêm 3 máu tối đa.)\n-Số 6: mất 2 máu. (Cường hoá thì tự hủy.)\n\n__**Con bạc nổi giận: **__\nTiêu hao 1 mana, chọn 1 đối tượng kể cả người chơi, gây sát thương phép bằng số lần quay trượt cộng thêm 3.",
    "atk": 4,
    "def": 2,
    "mdef": 2,
    "hp": 7,
    "art": "may-quay-thuong"
  },
  {
    "id": "rong-con",
    "name": "Rồng con",
    "stars": 1,
    "gems": 0,
    "skill": "**__Hơi thở rồng__**: \nTiêu hao 1 mana để gây 2 sát thương chuẩn và 1 sát thương phép lên 1 kẻ địch hoặc lên người chơi.",
    "atk": 2,
    "def": 0,
    "mdef": 2,
    "hp": 2,
    "art": "rong-con",
    "strong": "Quái 1 sao duy nhất có sát thương chuẩn trong skill.",
    "weak": "Máu cực yếu, thủ cực yếu",
    "counter": "Quái vật lý đụng nhẹ là đi. "
  },
  {
    "id": "dieu-long-nho",
    "name": "Điểu long nhỏ",
    "stars": 1,
    "gems": 2,
    "skill": "Khi ta triệu hồi sẽ để lại dấu ấn vĩnh viễn trên sân, bất kỳ 1 đồng minh chim hoặc rồng nào được triệu hồi sau đó sẽ kích ấn và thu lại 1 mana, và ban 1 công và 1 sát thương kỹ năng cho quái thú đó.",
    "atk": 2,
    "def": 1,
    "mdef": 1,
    "hp": 4,
    "art": "dieu-long-nho",
    "since": "2026-11-29"
  },
  {
    "id": "tieu-quy-tinh-nghich",
    "name": "Tiểu quỷ tinh nghịch",
    "stars": 3,
    "gems": 1,
    "skill": "__**Rình rập**__\nKhi đến lượt đối thủ, mỗi hành động của đối thủ (triệu hồi, rút bài, tấn công, dùng phép, dùng skill) có xác suất 25% dính bẫy.\nKhi dính bẫy, Tiểu quỷ tinh nghịch tự tấn công siêu tốc vào quái thú có máu nhỏ nhất của đối thủ, nếu không có quái thì vào người chơi.",
    "atk": 4,
    "def": 0,
    "mdef": 0,
    "hp": 3,
    "art": "tieu-quy-tinh-nghich",
    "since": "2026-12-03"
  },
  {
    "id": "mam-non-thanh-tinh",
    "name": "Mầm non thành tinh",
    "stars": 1,
    "gems": 0,
    "skill": "__**Con mồi**__\nBản thân nó khi được triệu hồi không tính vào lượt chung.\nMỗi một quái thú đồng minh triệu hồi sau nó, ra đòn lên nó, hồi 1 mana và rút 1 lá bài, kích hoạt hiệu ứng tương tác với con mồi của quái thú đó nếu có.",
    "atk": 1,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "mam-non-thanh-tinh",
    "since": "2026-12-09"
  },
  {
    "id": "vua-huyen-thu-gazelle",
    "name": "Vua huyễn thú Gazelle",
    "stars": 2,
    "gems": 1,
    "skill": "__**Băng rừng**__\nMỗi khi ta bị nhắm làm mục tiêu gây sát thương, tự tiêu hao 1 mana để dịch chuyển né đòn.\nSau khi dịch chuyển, ta ra đòn lên quái thú địch mạnh nhất.\n__Lưu ý:__ Nếu là đòn đánh tay, ưu tiên dịch chuyển ra hàng trước. Nếu là skill và phép ưu tiên về hàng sau. Không còn ô trống để dịch chuyển thì ta không né được.",
    "atk": 5,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "vua-huyen-thu-gazelle",
    "since": "2026-12-14"
  },
  {
    "id": "than-rong-bau-troi-osiris",
    "name": "Thân rồng bầu trời Osiris",
    "stars": 8,
    "gems": 0,
    "skill": "__**Ảo thần**__\nCần 4 quái thú hiến tế để triệu hồi.\nCác sát thương trực tiếp từ phép, các hiệu ứng trục xuất và vô hiệu hoàn toàn không có tác dụng trước ta.\nCác skill và hiệu ứng bất lợi sẽ biến mất vào cuối lượt đấu.\nKhi tấn công, vô hiệu hoá skill bị động của quái mục tiêu.\nMọi phép hồi sinh chỉ giữ ta sống lại trong 1 lượt.\n\n__**Lôi điện**__\nKhi đối thủ triệu hồi, khắc ấn lôi điện phong ấn hành động của nó, đồng thời kích nổ ấn chú gây 5 sát thương chuẩn vào cuối lượt.\n\n__**Sấm từ siêu dẫn**__\nTriệu hồi luồng sấm huỷ diệt, gây X sát thương chuẩn lên mục tiêu.\n__Lưu ý:__ X = 2 × (số lá bài trên tay + 1).",
    "atk": 2,
    "def": 1,
    "mdef": 1,
    "hp": 2,
    "art": "than-rong-bau-troi-osiris",
    "since": "2026-12-15"
  },
  {
    "id": "giap-thu-dia-loi",
    "name": "Giáp thú địa lôi",
    "stars": 2,
    "gems": 1,
    "skill": "__**Siêu giáp**__\nTiêu hao 1 mana, bọc người 1 lớp giáp tăng 1 phòng ngự trong 3 lượt.\nTừ lần thứ 2, mỗi lượt tự động bọc thêm, không tốn mana.\nKhi mỗi lớp giáp hết thời gian và tiêu biến, tăng 1 mana trong mộ bài của người chơi và tích điện.\n\n__**Tích điện**__\nKhi hết lượt, quái thú tích điện tăng 1 công.\nBản thân quái thú không thể tấn công, nhưng quái thú đánh tay vào nó bị giật điện với sát thương phép bằng công của nó.\nKhi tích đủ 5 công, nó tự động phóng điện, gây 5 sát thương phép rải khắp quái thú địch.\n__Lưu ý:__ Sau khi phóng điện, toàn bộ công tích điện biến mất.",
    "atk": 0,
    "def": 1,
    "mdef": 1,
    "hp": 2,
    "art": "giap-thu-dia-loi",
    "since": "2026-12-04"
  },
  {
    "id": "lang-nha-bac",
    "name": "Lang Nha Bạc",
    "stars": 2,
    "gems": 0,
    "skill": "__**Trăng tròn**__\n(nội tại): khi lao lên tấn công, tăng công cho chính nó thêm 2 trong lượt đó. Quái đồng minh có công thấp hơn nó được +1 công.\n\n__**Thủ lĩnh**__\n1 mana, gọi ra 2 Sói con.\n\nLưu ý: Phép chậm. Ưu tiên gọi vào hàng trước.",
    "atk": 2,
    "def": 0,
    "mdef": 0,
    "hp": 3,
    "art": "lang-nha-bac",
    "since": "2026-12-04"
  },
  {
    "id": "rong-doi-quy",
    "name": "Rồng dơi quỷ",
    "stars": 1,
    "gems": 0,
    "skill": "__**Hắc hoả**__\nTiêu hao 1 mana, phóng Hắc hoả lên 1 kẻ địch, Gây 2 sát thương phép lập tức và gây vĩnh viễn 1 sát thương phép (nếu không gây được nó sẽ xoá 1 thủ phép thay vào) mỗi lượt.",
    "atk": 2,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "rong-doi-quy",
    "since": "2026-12-03"
  },
  {
    "id": "nha-ao-thuat-bong-toi",
    "name": "Phù Thuỷ Áo Đen",
    "stars": 6,
    "gems": 0,
    "skill": "__**Hắc pháp sư**__\nKhi được triệu hồi, chọn 2 lá phép của hắc pháp sư lên tay, sẽ đổi lại hoặc trao lại 2 lá khác sau 2 lượt.\nMỗi khi người chơi dùng phép sẽ tạo ấn chú hắc thuật lên quái mạnh nhất phe địch. (Những ấn chú tiếp theo sẽ khắc lên những quái còn lại)\nQuái có ấn dính sát thương phép bóng tối thì gánh thêm 60% sát thương, và huỷ ấn.\nLưu ý: mỗi lá được chọn 1 trong 3.\n\n__**Quả cầu bóng tối**__\nTiêu hao 0 mana, gây 5 sát thương phép lên 1 mục tiêu. Nếu bị kháng phép chặn hết thì thủ phép của quái đó về 0 trong 5 lượt. Sát thương vào quái thì chủ của nó chịu tương tự.\n\n__**Nghi thức**__\nHiến tế 2 quái 1–2★ ở sân hoặc tay (ít nhất 1 quái 1★). Phù Thuỷ Áo Đen rời sân và được thay bằng lá Vùng hỗn mang. Đếm từ 6 về 0 theo lượt.\n- Khi đối phương triệu hồi, hoặc sau đòn của quái đầu tiên, có thể hiến tế quái 1–2★ để dùng Liên hoàn hắc thuật lên 1 quái địch lúc vào sân.\n- Hết số thì triệu hồi Nhà ảo thuật hỗn mang, và Vùng hỗn mang mất.",
    "atk": 2,
    "def": 1,
    "mdef": 2,
    "hp": 7,
    "art": "nha-ao-thuat-bong-toi",
    "since": "2026-12-04"
  },
  {
    "id": "tieu-quy-co-sung",
    "name": "Tiểu quỷ có sừng",
    "stars": 1,
    "gems": 2,
    "skill": "__**Hung hăng**__\nKhi ra đòn, nhận +1 công và +1 máu tối đa trong 3 lượt. Nếu ra đòn lần nữa trong 3 lượt đó, chỉ số tăng trở thành vĩnh viễn và bạn nhận 1 mana.",
    "atk": 3,
    "def": 1,
    "mdef": 1,
    "hp": 2,
    "art": "tieu-quy-co-sung",
    "since": "2026-12-04"
  },
  {
    "id": "qua-trung-sinh-menh",
    "name": "Quả trứng sinh mệnh",
    "stars": 2,
    "gems": 0,
    "skill": "__**Sinh mệnh mới**__\nTiêu hao 1 (lần đầu, 0 các lần sau) mana, bạn bỏ 1 lá bài bạn chọn trên tay, đối phương bỏ 1 lá ngẫu nhiên, sau đó cả hai bên đều rút 1 lá bài.\nNếu đây là lần đầu tiên kích hoạt sinh mệnh mới thì bạn rút thêm 1 lá nữa.",
    "atk": 0,
    "def": 1,
    "mdef": 0,
    "hp": 1,
    "art": "qua-trung-sinh-menh"
  },
  {
    "id": "tu-than-cua-nhung-la-bai",
    "name": "Tử thần của những lá bài",
    "stars": 2,
    "gems": 0,
    "skill": "__**Gặt hồn**__\nNội tại: Tiêu hao 1 mana để tấn công, khi tấn công được vào người chơi, đối thủ phải huỷ 1 lá ngẫu nhiên trên tay. ",
    "atk": 4,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "tu-than-cua-nhung-la-bai"
  },
  {
    "id": "dong-ho-kho-doan",
    "name": "Đồng hồ khó đoán",
    "stars": 2,
    "gems": 1,
    "skill": "__**Tiktok**__\nKhi ra sân chọn 1 trong 2 trạng thái hung bạo hoặc mỏng manh.\nĐồng hồ sẽ tự chuyển đổi trạng thái mỗi 2 lượt. \n\nĐồng hồ hung bạo\nCông 5 thủ 0 thủ phép 0 Máu 6\n(Đòn đánh phép)\n\nĐồng hồ mỏng manh\nCông 0 thủ 0 thủ phép 0 Máu 1\n\nLưu ý: \nKhi úp thì đồng hồ không tự chuyển đổi trạng thái, và mặc định ở trạng thái hung bạo.",
    "atk": 2,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "dong-ho-kho-doan"
  },
  {
    "id": "doi-mat-tran-giu",
    "name": "Đôi mắt trấn giữ",
    "stars": 3,
    "gems": 0,
    "skill": "__**Giải giới**__\nTiêu hao 1 mana, chọn 1 mục tiêu quái địch và vô hiệu hoá nó trong lượt này.\n\nLưu ý: Quái bị vô hiệu hoá sẽ không kích hoạt được bất kỳ skill nào và bị loại bỏ hết tất cả buff, quay về hình dạng ban đầu của nó.",
    "atk": 2,
    "def": 0,
    "mdef": 1,
    "hp": 4,
    "art": "doi-mat-tran-giu"
  },
  {
    "id": "chien-binh-ky-nhong",
    "name": "Chiến binh kỳ nhông",
    "stars": 2,
    "gems": 1,
    "skill": "__**Linh hoạt**__:\nThời điểm kích hoạt: khi bị nhắm vào bởi sát thương từ 5 trở lên.\nNội dung: tăng khả năng né tránh đòn đó lên 65%.",
    "atk": 3,
    "def": 1,
    "mdef": 1,
    "hp": 4,
    "art": "chien-binh-ky-nhong"
  },
  {
    "id": "chien-binh-rong",
    "name": "Chiến binh rồng",
    "stars": 4,
    "gems": 2,
    "skill": "__**Vảy rồng: \n**__Mọi sát thương nhận vào được chia ra nhận dần trong 3 lượt.",
    "atk": 4,
    "def": 1,
    "mdef": 1,
    "hp": 4,
    "art": "chien-binh-rong"
  },
  {
    "id": "may-chem",
    "name": "Máy chém",
    "stars": 1,
    "gems": 1,
    "skill": "",
    "atk": 4,
    "def": 0,
    "mdef": 4,
    "hp": 2,
    "art": "may-chem",
    "strong": "Kháng phép, công cao",
    "weak": "Máu yếu, thủ yếu",
    "counter": "Chỉ có cách lấy quái công vật lý, cùng hy sinh với nó."
  },
  {
    "id": "ma-dao-si",
    "name": "Ma đạo sĩ",
    "stars": 4,
    "gems": 0,
    "skill": "__**Ma đạn**__: \nTiêu hao 1 mana, bắn 3 phát liên tục, sát thương tăng dần theo từng loại ma đạn, từ 1 rồi 2 và loạt cuối là 4",
    "atk": 2,
    "def": 3,
    "mdef": 1,
    "hp": 5,
    "art": "ma-dao-si"
  },
  {
    "id": "loi-nguyen-cua-rong",
    "name": "Lời nguyền của rồng",
    "stars": 4,
    "gems": 0,
    "skill": "**__Địa ngục lửa__**: \nTiêu hao 1 mana. Gây 2 sát thương chuẩn lên mọi quái địch trên cùng 1 hàng.\nĐồng thời vô hiệu hoá tác dụng môi trường của đối thủ trong 4 lượt.",
    "atk": 4,
    "def": 1,
    "mdef": 3,
    "hp": 4,
    "art": "loi-nguyen-cua-rong"
  },
  {
    "id": "thien-than-be-nho",
    "name": "Nàng tiên giữ khoá",
    "stars": 1,
    "gems": 1,
    "skill": "__**Tinh linh hộ mệnh**__\nSkill phản ứng\nKhi 1 đồng minh hoặc chính cô bị nhắm đến bởi 1 đòn sát thương, tiêu hao 1 mana để tạo lá chắn cho chúng.\n\n__**Tinh linh bé nhỏ**__\nNội tại: tự tiêu hao 1 mana, tạo lá chắn cho 1 đồng minh đầu tiên lao ra chặn đòn cho cô trong lượt này.",
    "atk": 0,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "thien-than-be-nho",
    "strong": "Khiên vật lý hay phép đều rất mạnh ở đầu và giữa trận.",
    "weak": "Rất mỏng manh, và cần đồng đội",
    "counter": "Dồn lực vào tiêu diệt  nó trước.\nRồi đồng đội nó sau"
  },
  {
    "id": "hiep-si-cua-vua",
    "name": "Hiệp sĩ của vua",
    "stars": 3,
    "gems": 1,
    "skill": "__**Khiên**__\nTrước lần nhận sát thương đầu tiên trong lượt, ta +4 thủ hoặc thủ phép tuỳ vào sát thương ta sắp nhận.\n\n__**Lời thề**__\nLần đầu ta kích hoạt skill, ta gọi hiệp sĩ của hậu lên tay, nếu đã có, thì rút 1 lá bài.\n\n__**Kiếm**__\nTiêu hao 1 mana, để +2 công khi tấn công",
    "atk": 3,
    "def": 0,
    "mdef": 0,
    "hp": 3,
    "art": "hiep-si-cua-vua"
  },
  {
    "id": "hiep-si-ho-ve",
    "name": "Hiệp sĩ hộ vệ",
    "stars": 4,
    "gems": 1,
    "skill": "__**Lời thề**__\nKhi có mặt 2 hiệp sĩ khác trên sân, ta có thể tự xuất trận từ trong bộ bài hoặc từ tay.\nKhi bạn chưa đủ 4 sao, ta xuất trận như 1 quái thú 3 sao. Khi bạn đủ 4 sao, ta nhận thêm 1 phòng ngự và 3 máu.\n\n__**Khiên**__\ntrước lần nhận sát thương đầu tiên trong lượt, ta +4 thủ hoặc thủ phép tuỳ vào sát thương ta sắp nhận.\n\n__**Điều động**__\nTiêu hao 1 mana, skill siêu tốc, lập tức hoán đổi vị trí giữa 1 hiệp sĩ bất kỳ với 1 quái thú khác, khi có 1 quái thú bị nhắm đến bởi 1 đòn tấn công.",
    "atk": 4,
    "def": 0,
    "mdef": 0,
    "hp": 4,
    "art": "hiep-si-ho-ve"
  },
  {
    "id": "hiep-si-cua-hau",
    "name": "Hiệp sĩ của hậu",
    "stars": 3,
    "gems": 1,
    "skill": "__**Khiên**__\nTrước lần nhận sát thương đầu tiên trong lượt, ta +4 thủ hoặc thủ phép tuỳ vào sát thương ta sắp nhận.\n\n__**Lời thề**__\nLần đầu ta kích hoạt skill, ta gọi hiệp sĩ của vua lên tay, nếu đã có, thì rút 1 lá bài.\n\n__**Kiếm**__\nTiêu hao 1 mana, để +2 công khi tấn công",
    "atk": 3,
    "def": 0,
    "mdef": 0,
    "hp": 3,
    "art": "hiep-si-cua-hau"
  },
  {
    "id": "my-dieu-nhan",
    "name": "Harpie Lady",
    "stars": 3,
    "gems": 0,
    "skill": "__**Giảo hoạt**__\nKhi được triệu hồi và khi bắt đầu mỗi lượt đấu đấu thứ 3. (Không tính lượt triệu hồi). Tạo 1 lá phép của chính cô ấy trên tay bạn.\n\n__**Giáp và Vuốt**__\nPhép phản ứng 1 mana\nKhi bị đòn đánh thường nhắm vào, Chọn 1 harpie lady để phát động. Huỷ đòn nhắm đến harpie đó. Đồng thời tăng vĩnh viễn 1 thủ và ban cho cô ấy đòn đánh phép tạm thời, và trả đòn ngay lập tức (nếu có đòn trả đòn nữa ở phía sau thì sẽ huỷ đòn đó)\n\n__**Thổi bay**__\nPhép chậm 1 mana\nChọn 1 lá harpie lady. Huỷ 1 lá phép ngẫu nhiên trên tay đối thủ.\n\n__**Mê hoặc**__\nPhép chậm 0 mana\nChọn 1 harpie lady phát động phép, tiêu hao 0 mana, kích động 1 quái địch tấn công vào 1 đồng minh phe ta. (Được dùng lên chính cô ấy)\n\n__**Roi điện**__\nPhép phản ứng 1 mana\nKhi harpie lady bị skill của 1 quái thú nhắm tới, chọn harpie đó để dùng phép này, huỷ đòn đó. tăng cho cô ấy vĩnh viễn 1 công và trả đòn ngay trực tiếp lên kẻ ra đòn (huỷ đòn trả đòn của cô ấy sau đó nữa, nếu có)\n\n__**Càng xinh đẹp**__\nMỗi một lần bạn chọn harpie làm mục tiêu, tăng cho cô ấy 1 công và 1 máu tối đa trong 3 lượt, và hồi 1 máu cho cô ấy.\n\n__**Tiến hoá**__\nKhi cô ấy thi triển 4 hành động.\n\nLưu ý: các lá bài phép này bị loại bỏ khi không có bất kỳ harpie lady nào còn trên sân. Harpie lady bị chọn làm mục tiêu của các lá phép này không thể hành động trong lượt đó; harpie lady đã hành động rồi thì không thể bị chọn làm mục tiêu.",
    "atk": 3,
    "def": 0,
    "mdef": 0,
    "hp": 3,
    "art": "my-dieu-nhan"
  },
  {
    "id": "the-than-cua-shien",
    "name": "Thế thân của shien",
    "stars": 1,
    "gems": 0,
    "skill": "__**Thế thân**__:\n- Trên sân. Khi ta trên sân, điều kiện phát động: 1 quái thú đồng minh khác bị nhắm đến bởi đối thủ. Chuyển tất cả các đòn nhắm đến sang cho ta.\n- Trên tay. Khi ta trên tay, điều kiện phát động: 1 quái thú đồng minh khác bị nhắm đến bởi đối thủ. Tiêu hao 1 mana, đổi chỗ ta và quái thú đó, đồng minh về tay giữ nguyên trạng thái. Và có thể triệu hồi ở lượt sau mà không tiêu hao mana.",
    "atk": 3,
    "def": 0,
    "mdef": 0,
    "hp": 2,
    "art": "the-than-cua-shien",
    "since": "2026-10-14"
  },
  {
    "id": "phu-thuy-rung-den",
    "name": "Phù thuỷ rừng đen",
    "stars": 1,
    "gems": 0,
    "skill": "__**Nguyền rủa**__: Tiêu hao 1 mana, để nguyền rủa 1 kẻ địch, bảng chọn hiện ra, -3 công -3 sát thương kỹ năng (nếu skill đó là hỗn hợp thì ưu tiên sát thương phép và vật lý trước) -2 thủ -2 thủ phép. Những nguyền rủa này duy trì trong 6 lượt.",
    "atk": 0,
    "def": 0,
    "mdef": 3,
    "hp": 4,
    "art": "phu-thuy-rung-den",
    "since": "2026-10-14"
  },
  {
    "id": "te-giap-phi-thu",
    "name": "Tê giáp phi thú",
    "stars": 1,
    "gems": 1,
    "skill": "__**Giáp thép**__\nKhi bị 1 flow sát thương nhắm vào, tự động tiêu hao 1 mana của chủ nhân để cộng 2 điểm phòng ngự và 2 máu đến hết lượt. Nếu còn sống, nhận lại mana đó.\n\n__**Phi thú**__\ncó thể bay đến đỡ đòn cho bất kỳ quái đồng minh nào.",
    "atk": 0,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "te-giap-phi-thu",
    "since": "2026-12-04"
  },
  {
    "id": "slime-hoi-sinh",
    "name": "Slime hồi sinh",
    "stars": 1,
    "gems": 1,
    "skill": "__**Thế mạng**__\nNội tại: Nó có thể chặn thay cho bất kỳ mục tiêu nào, kể cả quái hàng trước.\nNội tại: Mỗi đầu lượt của bạn, bạn phải trả số mana để duy trì tiếp nó trên sân bằng với số lần mà nó đã hồi sinh trước đó.",
    "atk": 0,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "slime-hoi-sinh",
    "since": "2026-12-08"
  },
  {
    "id": "berfomet",
    "name": "Berfomet",
    "stars": 3,
    "gems": 1,
    "skill": "__**Cuồng nộ**__\nKhi ta bị dính 1 đòn sát thương, lớp phòng ngự chặn được sát thương đó sẽ chuyển thành công cho đòn đánh kế tiếp.\nNếu chưa kịp đánh đã hy sinh, ta sẽ ra đòn cuối cùng lên kẻ địch mạnh nhất.\n\nLưu ý:\nTa không thể trả đòn như các quái thú khác mà chỉ có thể ra đòn khi tấn công.\nSau đòn đánh, công về cơ bản, phòng ngự cũng quay trở về.",
    "atk": 3,
    "def": 3,
    "mdef": 3,
    "hp": 3,
    "art": "berfomet",
    "since": "2026-12-15"
  },
  {
    "id": "ac-quy-gilfer",
    "name": "Ác quỷ Gilfer",
    "stars": 4,
    "gems": 1,
    "skill": "__**Quỷ ám**__\nKhi ta bị tiêu diệt, chọn 1 kẻ địch, ta sẽ ám vĩnh viễn kẻ đó.\nCuối mỗi lượt, sẽ giảm 1 sát thương do nó gây ra.\nNếu ở lượt của đối thủ, mà quái thú đó không gây được bất kỳ sát thương nào, nó sẽ bị tiêu diệt.",
    "atk": 3,
    "def": 3,
    "mdef": 3,
    "hp": 5,
    "art": "ac-quy-gilfer",
    "since": "2026-12-14"
  },
  {
    "id": "nu-phu-thuy-bong-dem",
    "name": "Nữ Phù Thuỷ Bóng Đêm",
    "stars": 4,
    "gems": 0,
    "skill": "__**Hắc thuật sư tập sự**__\nMỗi khi đến lượt của bạn, tiêu hao 1 mana, để chọn 1 trong 3 lá phép của phù thủy hắc thuật, lấy lên tay.\n\n__**Ấn chú hắc thuật**__\nMỗi khi đồng minh kích hoạt skill 3 lần, tạo ấn chú hắc thuật lên kẻ địch mạnh nhất.\nTấn công ấn chú bằng phép hắc thuật sẽ gây 160% sát thương.\n\n__**Quả cầu bóng đêm**__\nTiêu hao 0 mana để gây 3 sát thương phép lên 1 kẻ địch, 50% sát thương quái thú gánh chịu sẽ ảnh hưởng lên người chơi.\n\n__**Học trò**__\nKhi có phù thủy áo đen trên sân, ta bắt chước lại hành động của ông ấy.\nLưu ý: Tạo lại ấn chú khác khi ông ấy tạo ấn chú, thi triển quả cầu bóng tối trên 1 mục tiêu có ấn khác, khi ông ta thi triển cùng kỹ năng này.",
    "atk": 1,
    "def": 0,
    "mdef": 2,
    "hp": 5,
    "art": "nu-phu-thuy-bong-dem",
    "since": "2026-12-14"
  },
  {
    "id": "ve-binh-khien-lon",
    "name": "Vệ binh khiên lớn",
    "stars": 2,
    "gems": 2,
    "skill": "__**Che chắn**__\nTa có tối đa 2 lần che chắn cho đồng đội của mình mỗi lượt, tuy nhiên sẽ mất 2 điểm phòng ngự sau mỗi lần che chắn như vậy.\n\nLưu ý: Cuối mỗi lượt hồi lại 2 điểm phòng ngự đã mất.",
    "atk": 0,
    "def": 4,
    "mdef": 4,
    "hp": 6,
    "art": "ve-binh-khien-lon",
    "since": "2026-12-14"
  },
  {
    "id": "kiem-si-diet-rong",
    "name": "Kiếm sĩ diệt rồng",
    "stars": 6,
    "gems": 1,
    "skill": "__**Rút kiếm**__\nNgay trước khi ra đòn, ta được hồi 3 máu và tăng 4 công.\n\n__**Diệt rồng**__\nKhi mục tiêu là rồng, ta có quyền cướp lượt để trả đòn trước, và nhân đôi hiệu ứng của Rút kiếm.",
    "atk": 3,
    "def": 2,
    "mdef": 1,
    "hp": 7,
    "art": "kiem-si-diet-rong",
    "since": "2026-12-15"
  },
  {
    "id": "duc-than-long-ra",
    "name": "Dực Thần Long Ra",
    "stars": 8,
    "gems": 0,
    "skill": "__**Ảo thần**__\nCần 4 quái thú hiến tế để triệu hồi.\nCác sát thương trực tiếp từ phép, các hiệu ứng trục xuất và vô hiệu hoàn toàn không có tác dụng trước ta.\nCác skill và hiệu ứng bất lợi sẽ biến mất vào cuối lượt đấu.\nKhi tấn công, vô hiệu hoá skill bị động của quái mục tiêu.\nMọi phép hồi sinh chỉ giữ ta sống lại trong 1 lượt.\n\n__**Hiến tế tăng cường**__\nTa hiến tế thêm quái thú để tăng cường chỉ số khi ở trên sân.\n\n__**Hợp nhất sinh mệnh**__\nXem người chơi như 1 vật tế (chỉ chừa lại 1 điểm gốc), một nửa máu người chơi thành công, và 1 nửa thành máu.\n\n__**Phượng hoàng bất tử**__\nTiêu hao 4 mana, thiêu rụi hoàn toàn sân chơi đối phương.\n\nLưu ý:\nChỉ số của ta nhận thêm từ 50% chỉ số của các quái hiến tế.\nTa có thể thu thập tối đa vật tế trước khi tấn công.\nXuyên chặn, sát thương còn dư sau khi bị chặn đánh thẳng vào người chơi.",
    "atk": 2,
    "def": 0,
    "mdef": 0,
    "hp": -2,
    "art": "duc-than-long-ra",
    "since": "2026-12-15"
  },
  {
    "id": "cu-than-binh-obelisk",
    "name": "Cự thần binh Obelisk",
    "stars": 8,
    "gems": 0,
    "skill": "__**Ảo thần**__\nCần 4 quái thú hiến tế để triệu hồi.\nCác sát thương trực tiếp từ phép, các hiệu ứng trục xuất và vô hiệu hoàn toàn không có tác dụng trước ta.\nCác skill và hiệu ứng bất lợi sẽ biến mất vào cuối lượt đấu.\nKhi tấn công, vô hiệu hoá skill bị động của quái mục tiêu.\nMọi phép hồi sinh chỉ giữ ta sống lại trong 1 lượt.\n\n__**Cú đấm hủy diệt của thần**__\nHiến tế 1 quái thú và 1 mana, đòn kế chắc chắn xuyên chặn, obelisk tung ra cú đấm bạo kích với sát thương chuẩn bằng 200% công.\n\n__**Nguồn năng lượng linh hồn tối đa**__\nHiến tế 2 quái thú, đòn đánh của ta sẽ đi đến toàn bộ kẻ địch trên sân.\n\nLưu ý: Xuyên chặn, sát thương còn dư sau khi bị chặn đánh thẳng vào người chơi.",
    "atk": 6,
    "def": 2,
    "mdef": 2,
    "hp": 6,
    "art": "cu-than-binh-obelisk",
    "since": "2026-12-15"
  },
  {
    "id": "chien-binh-nam-cham-alpha",
    "name": "Chiến binh nam châm Alpha",
    "stars": 2,
    "gems": 1,
    "skill": "__**Hút**__\nKhi ta được triệu hồi, chọn 1 chiến binh nam châm khác loại.\nĐưa lên tay từ mộ hoặc bộ bài, hoặc triệu hồi xuống sân từ tay.\n\n__**Đẩy**__\nChọn 1 chiến binh nam châm khác loại, đẩy xuống mộ từ sân, tay hoặc bộ bài.\nĐẩy từ tay thì ta nhận thêm 1 mana.\nĐẩy từ sân thì ta nhận thêm 2 mana và được thêm 1 lần triệu hồi chiến binh nam châm trong lượt.\n\n__**Hoán vị từ trường**__\nKhi ta rời sân, chọn 1 kẻ địch trên sân, đẩy nó về tay hoặc thay đổi hàng của nó.\n\n__**Điện lưu**__\nMỗi loại chiến binh nam châm được triệu hồi cho 1 stack. Lúc lao ra chặn, mỗi stack cho +1 thủ và +1 thủ phép, phần phòng ngự dư so với sát thương của đòn đó nhân đôi thành sát thương lên kẻ tấn công, rồi mất hết stack.\n\nLưu ý: Các chiến binh nam châm không chịu ảnh hưởng của hiệu ứng làm mới bài trên tay khi vừa chịu hiệu ứng của từ lực trong lượt.",
    "atk": 1,
    "def": 2,
    "mdef": 2,
    "hp": 4,
    "art": "chien-binh-nam-cham-alpha",
    "since": "2026-12-14"
  },
  {
    "id": "chien-binh-nam-cham-beta",
    "name": "Chiến binh nam châm Beta",
    "stars": 3,
    "gems": 1,
    "skill": "__**Hoán vị từ trường**__\nKhi ta được triệu hồi, chọn 1 kẻ địch trên sân, đẩy nó về tay hoặc thay đổi hàng của nó.\n\n__**Kích điện**__\nChọn 1 chiến binh nam châm đồng minh khác loại trên sân, kích lại hiệu ứng Khi triệu hồi của nó.\n\n__**Hút**__\nKhi ta rời sân, chọn 1 chiến binh nam châm khác loại trong bộ bài, và đưa nó lên sân.\nLưu ý:\nNếu không làm được, thì hoàn lại 1 mana.\n\n__**Điện lưu**__\nMỗi loại chiến binh nam châm được triệu hồi cho 1 stack. Lúc lao lên tấn công, mỗi stack cho +1 công, mất hết stack sau khi ra đòn.\n\nLưu ý: Các chiến binh nam châm không chịu ảnh hưởng của hiệu ứng làm mới bài trên tay khi vừa chịu hiệu ứng của từ lực trong lượt.",
    "atk": 4,
    "def": 1,
    "mdef": 0,
    "hp": 2,
    "art": "chien-binh-nam-cham-beta",
    "since": "2026-12-14"
  },
  {
    "id": "chien-binh-nam-cham-gramma",
    "name": "Chiến binh nam châm Gramma",
    "stars": 2,
    "gems": 1,
    "skill": "__**Đẩy**__\nKhi ta được triệu hồi, chọn 1 chiến binh nam châm khác loại, đẩy xuống mộ từ sân, tay hoặc bộ bài.\nĐẩy từ tay thì ta nhận thêm 1 mana.\nĐẩy từ sân thì ta nhận thêm 2 mana và được thêm 1 lần triệu hồi chiến binh nam châm trong lượt.\n\n__**Hút**__\nChọn 1 chiến binh nam châm khác loại.\nĐưa lên tay từ mộ hoặc bộ bài, hoặc triệu hồi xuống sân từ tay.\n\n__**Hoán vị từ trường**__\nKhi ta rời sân, chọn 1 kẻ địch trên sân, đẩy nó về tay hoặc thay đổi hàng của nó.\n\n__**Điện lưu**__\nMỗi loại chiến binh nam châm được triệu hồi cho 1 stack. Lúc lao lên tấn công, mỗi stack cho +1 công, mất hết stack sau khi ra đòn.\n\nLưu ý: Hút và Đẩy giống Alpha.\nCác chiến binh nam châm không chịu ảnh hưởng của hiệu ứng làm mới bài trên tay khi vừa chịu hiệu ứng của từ lực trong lượt.",
    "atk": 3,
    "def": 0,
    "mdef": 1,
    "hp": 3,
    "art": "chien-binh-nam-cham-gramma",
    "since": "2026-12-14"
  }
];

export const FORMS: MonsterCard[] = [
  // Siêu ma đạo kiếm sĩ (chủ game 21/12): quái ngoài bộ (dung hợp), không nằm trong danh sách lá chính.
  {
    "id": "sieu-ma-dao-kiem-si",
    "name": "Siêu ma đạo kiếm sĩ",
    "stars": 7,
    "gems": 1,
    "skill": "__**Kiếm sĩ**__\nNgay trước khi ra đòn, ta hồi 4 máu và tăng 6 công.\nVới mọi mục tiêu, ta có quyền cướp lượt để trả đòn trước.\n\n__**Hắc thuật**__\nMỗi 2 lượt, chọn 1 trong 3 lá phép của hắc pháp sư lên tay.\nKhi bạn dùng phép, đặt 1 ấn chú hắc thuật lên kẻ địch mạnh nhất.\nLưu ý: Khi ấn chú hắc thuật nhận sát thương phép bóng tối, ấn nổ và gây 160% sát thương.",
    "atk": 2,
    "def": 2,
    "mdef": 2,
    "hp": 7,
    "art": "sieu-ma-dao-kiem-si",
    "since": "2026-12-16"
  },
  // Token Tế lễ của ác quỷ do Đền thờ của quỷ tạo (chủ game 14/12): 0/0/0, máu theo máu người chơi đối thủ. Tranh chờ chủ game.
  {
    "id": "te-le-cua-ac-quy",
    "name": "Tế lễ của ác quỷ",
    "gems": 0,
    "skill": "",
    "atk": 0,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "te-le-cua-ac-quy"
  },
  {
    "id": "chi-em-harpie",
    "name": "Chị em Harpie",
    "stars": 4,
    "gems": 1,
    "skill": "__**Chị em**__\nKhi lá bài này ra sân tách làm 3 lá chị em Harpie khác nhau. Dùng chung các chỉ số/khi các hiệu ứng bất lợi, có lợi cũng gánh chung, coi như tuy 3 lá bài mà 1/ và chung 1 lần tấn công.\n\nNếu có harpie trên sân, giữ hoàn toàn các chỉ số và keyword của cô, sau đó + với các chỉ số này, nếu không có lấy chỉ số gốc trên lá bài.",
    "atk": 4,
    "def": 1,
    "mdef": 1,
    "hp": 6,
    "art": "chi-em-harpie"
  },
  {
    "id": "harpie-chi-ca",
    "name": "Harpie chị cả",
    "stars": 4,
    "gems": 1,
    "skill": "__**Động viên**__\nSkill ngoài giao tranh, 0 mana, Hồi 1 máu và +1 công cho 1 đồng minh trong vòng này.\n\n__**Giảo hoạt**__\nKhi được triệu hồi và khi bắt đầu mỗi lượt đấu đấu thứ 3. (Không tính lượt triệu hồi). Tạo 1 lá phép của chính cô ấy trên tay bạn.\n\n__**Giáp và Vuốt**__\nPhép phản ứng 1 mana\nKhi bị đòn đánh thường nhắm vào, Chọn 1 harpie lady để phát động. Huỷ đòn nhắm đến harpie đó. Đồng thời tăng vĩnh viễn 1 thủ và ban cho cô ấy đòn đánh phép tạm thời, và trả đòn ngay lập tức (nếu có đòn trả đòn nữa ở phía sau thì sẽ huỷ đòn đó)\n\n__**Thổi bay**__\nPhép chậm 1 mana\nChọn 1 lá harpie lady. Huỷ 1 lá phép ngẫu nhiên trên tay đối thủ.\n\n__**Mê hoặc**__\nPhép chậm 0 mana\nChọn 1 harpie lady phát động phép, tiêu hao 0 mana, kích động 1 quái địch tấn công vào 1 đồng minh phe ta. (Được dùng lên chính cô ấy)\n\n__**Roi điện**__\nPhép phản ứng 1 mana\nKhi harpie lady bị skill của 1 quái thú nhắm tới, chọn harpie đó để dùng phép này, huỷ đòn đó. tăng cho cô ấy vĩnh viễn 1 công và trả đòn ngay trực tiếp lên kẻ ra đòn (huỷ đòn trả đòn của cô ấy sau đó nữa, nếu có)\n\n__**Càng xinh đẹp**__\nMỗi một lần bạn chọn harpie làm mục tiêu, tăng cho cô ấy 1 công và 1 máu tối đa trong 3 lượt, và hồi 1 máu cho cô ấy.\n\n__**Chị em**__\nKhi lá bài này ra sân tách làm 3 lá chị em Harpie khác nhau. Dùng chung các chỉ số/khi các hiệu ứng bất lợi, có lợi cũng gánh chung, coi như tuy 3 lá bài mà 1/ và chung 1 lần tấn công.",
    "atk": 4,
    "def": 1,
    "mdef": 1,
    "hp": 6,
    "art": "harpie-chi-ca"
  },
  {
    "id": "harpie-chi-thu",
    "name": "Harpie chị thứ",
    "stars": 4,
    "gems": 1,
    "skill": "__**Máu chiến**__\nSkill ngoài giao tranh, 0 mana, ban keyword xuyên thủng, và khả năng vô hiệu hoá skill bị động của mục tiêu khi phát động đánh thường, cho 1 đồng minh.\n\n__**Giảo hoạt**__\nKhi được triệu hồi và khi bắt đầu mỗi lượt đấu đấu thứ 3. (Không tính lượt triệu hồi). Tạo 1 lá phép của chính cô ấy trên tay bạn.\n\n__**Giáp và Vuốt**__\nPhép phản ứng 1 mana\nKhi bị đòn đánh thường nhắm vào, Chọn 1 harpie lady để phát động. Huỷ đòn nhắm đến harpie đó. Đồng thời tăng vĩnh viễn 1 thủ và ban cho cô ấy đòn đánh phép tạm thời, và trả đòn ngay lập tức (nếu có đòn trả đòn nữa ở phía sau thì sẽ huỷ đòn đó)\n\n__**Thổi bay**__\nPhép chậm 1 mana\nChọn 1 lá harpie lady. Huỷ 1 lá phép ngẫu nhiên trên tay đối thủ.\n\n__**Mê hoặc**__\nPhép chậm 0 mana\nChọn 1 harpie lady phát động phép, tiêu hao 0 mana, kích động 1 quái địch tấn công vào 1 đồng minh phe ta. (Được dùng lên chính cô ấy)\n\n__**Roi điện**__\nPhép phản ứng 1 mana\nKhi harpie lady bị skill của 1 quái thú nhắm tới, chọn harpie đó để dùng phép này, huỷ đòn đó. tăng cho cô ấy vĩnh viễn 1 công và trả đòn ngay trực tiếp lên kẻ ra đòn (huỷ đòn trả đòn của cô ấy sau đó nữa, nếu có)\n\n__**Càng xinh đẹp**__\nMỗi một lần bạn chọn harpie làm mục tiêu, tăng cho cô ấy 1 công và 1 máu tối đa trong 3 lượt, và hồi 1 máu cho cô ấy.\n\n__**Chị em**__\nKhi lá bài này ra sân tách làm 3 lá chị em Harpie khác nhau. Dùng chung các chỉ số/khi các hiệu ứng bất lợi, có lợi cũng gánh chung, coi như tuy 3 lá bài mà 1/ và chung 1 lần tấn công.",
    "atk": 4,
    "def": 1,
    "mdef": 1,
    "hp": 6,
    "art": "harpie-chi-thu"
  },
  {
    "id": "harpie-em-ut",
    "name": "Harpie em út",
    "stars": 4,
    "gems": 1,
    "skill": "__**Hoá đá**__\nHoá đá 1 quái địch, nó sẽ không thể hành động, mất hoàn toàn phòng ngự trong lượt này.\n\n__**Giảo hoạt**__\nKhi được triệu hồi và khi bắt đầu mỗi lượt đấu đấu thứ 3. (Không tính lượt triệu hồi). Tạo 1 lá phép của chính cô ấy trên tay bạn.\n\n__**Giáp và Vuốt**__\nPhép phản ứng 1 mana\nKhi bị đòn đánh thường nhắm vào, Chọn 1 harpie lady để phát động. Huỷ đòn nhắm đến harpie đó. Đồng thời tăng vĩnh viễn 1 thủ và ban cho cô ấy đòn đánh phép tạm thời, và trả đòn ngay lập tức (nếu có đòn trả đòn nữa ở phía sau thì sẽ huỷ đòn đó)\n\n__**Thổi bay**__\nPhép chậm 1 mana\nChọn 1 lá harpie lady. Huỷ 1 lá phép ngẫu nhiên trên tay đối thủ.\n\n__**Mê hoặc**__\nPhép chậm 0 mana\nChọn 1 harpie lady phát động phép, tiêu hao 0 mana, kích động 1 quái địch tấn công vào 1 đồng minh phe ta. (Được dùng lên chính cô ấy)\n\n__**Roi điện**__\nPhép phản ứng 1 mana\nKhi harpie lady bị skill của 1 quái thú nhắm tới, chọn harpie đó để dùng phép này, huỷ đòn đó. tăng cho cô ấy vĩnh viễn 1 công và trả đòn ngay trực tiếp lên kẻ ra đòn (huỷ đòn trả đòn của cô ấy sau đó nữa, nếu có)\n\n__**Càng xinh đẹp**__\nMỗi một lần bạn chọn harpie làm mục tiêu, tăng cho cô ấy 1 công và 1 máu tối đa trong 3 lượt, và hồi 1 máu cho cô ấy.\n\n__**Chị em**__\nKhi lá bài này ra sân tách làm 3 lá chị em Harpie khác nhau. Dùng chung các chỉ số/khi các hiệu ứng bất lợi, có lợi cũng gánh chung, coi như tuy 3 lá bài mà 1/ và chung 1 lần tấn công.",
    "atk": 4,
    "def": 1,
    "mdef": 1,
    "hp": 6,
    "art": "harpie-em-ut"
  },
  {
    "id": "hiep-si-huyen-bi",
    "name": "Hiệp sĩ át chủ bài",
    "stars": 7,
    "gems": 1,
    "skill": "__**Kiếm**__:\nCông hiện tại là sát thương chuẩn, ngay trước khi ra đòn +3 dame vật lý, +3 dame phép vào đòn đánh.\n\n__**Khiên**__:\nTa sẽ tạo lá chắn ngay trước khi đòn đánh đầu tiên trong lượt có hơn 2 sát thương chuẩn hoặc hơn 5 sát thương phép hoặc vật lý nhắm vào ta.\nTa sẽ tạo khiên phép ngay trước khi hiệu ứng bất lợi đầu tiên trong lượt nhắm vào ta.\nLưu ý: 2 khiên này là riêng biệt, và chỉ được phép kích hoạt 1 loại mỗi lượt.\n\n__**Điều động**__:\nKhi hàng chờ giao tranh được phát động, tiêu hao 1 mana, để hoán đổi vị trí của ta với 1 đồng minh bất kỳ trên sân.",
    "atk": 4,
    "def": 3,
    "mdef": 3,
    "hp": 7,
    "art": "hiep-si-huyen-bi"
  },
  {
    "id": "khong-lo-mac-giap",
    "name": "Khổng lồ mặc giáp",
    "stars": 3,
    "gems": 1,
    "skill": "**__Đập phá__**: \nTăng cho hắn 1 công vĩnh viễn sau mỗi đòn đánh thường.",
    "atk": 4,
    "def": 2,
    "mdef": 1,
    "hp": 4,
    "art": "khong-lo-mac-giap"
  },
  {
    "id": "khong-lo-thu-linh",
    "name": "Khổng lồ thủ lĩnh",
    "stars": 5,
    "gems": 2,
    "skill": "**__Đập phá__**: \nTăng cho hắn 1 công vĩnh viễn sau mỗi đòn đánh thường. Đập phá hồi thêm 3 máu.",
    "atk": 4,
    "def": 1,
    "mdef": 0,
    "hp": 9,
    "art": "khong-lo-thu-linh"
  },
  // Hoa ác ma, Hoa mãng xà tử thần (chủ game 21/12): quái dung hợp họ Hoa ăn thịt người. `art` chưa có hình.
  {
    "id": "hoa-ac-ma",
    "name": "Hoa ác ma",
    "stars": 3,
    "gems": 1,
    "skill": "Tôi Không đánh thường. Cũng Không thể chặn.\n__**Hấp thụ**__\nHấp thụ 3 máu tối đa của 1 kẻ địch, hồi 1 máu và tăng 2 máu tối đa cho mình.",
    "atk": 0,
    "def": 1,
    "mdef": 1,
    "hp": 4,
    "art": "hoa-ac-ma",
    "since": "2026-12-21",
    "still": true
  },
  {
    "id": "hoa-mang-xa-tu-than",
    "name": "Hoa mãng xà tử thần",
    "stars": 5,
    "gems": 2,
    "skill": "__**Hấp thụ**__\nHấp thụ 4 máu tối đa của 1 kẻ địch, hồi 2 máu và tăng 2 máu tối đa cho mình.\nLưu ý:\nTa không thể đánh thường.\nTa chuyển hóa toàn bộ công và sát thương thêm kỹ năng vào hấp thụ, lượng sát thương thêm này sẽ hồi máu cho ta.",
    "atk": 0,
    "def": 1,
    "mdef": 1,
    "hp": 6,
    "art": "hoa-mang-xa-tu-than",
    "since": "2026-12-21"
  },
  {
    "id": "chien-binh-cuoi-rong",
    "name": "Chiến binh cưỡi rồng",
    "stars": 4,
    "gems": 1,
    "skill": "__**Linh hoạt**__:\nThời điểm kích hoạt: khi bị nhắm vào bởi sát thương từ 5 trở lên.\nNội dung: tăng khả năng né tránh đòn đó lên 65%.\n\n__**Cưỡi rồng**__:\nThời điểm kích hoạt: khi phát động tấn công.\nNội dung: 60% công sẽ gây sát thương chuẩn, và hồi máu cho bản thân.",
    "atk": 5,
    "def": 1,
    "mdef": 1,
    "hp": 6,
    "art": "chien-binh-cuoi-rong"
  },
  {
    "id": "chien-binh-tho-den",
    "name": "Chiến binh thỏ đen",
    "stars": 4,
    "gems": 1,
    "skill": "__**Nhảy qua lại**__:\nKhi bị nhắm đến bởi 1 đòn sát thương, tập trung vào loại sát thương nhiều nhất gây ra, và có 65% khả năng để né loại sát thương đó.\nNếu né trượt, nó sẽ nhảy về tay ngay lập tức.\nLưu ý:\nVới sát thương hỗn hợp, nó phải nhận đủ lượng sát thương không né được trước khi về tay.\nTa không thể né những đòn sát thương do phép phát động",
    "atk": 5,
    "def": 1,
    "mdef": 1,
    "hp": 3,
    "art": "chien-binh-tho-den",
    "since": "2026-12-21"
  },
  {
    "id": "chien-binh-nam-cham-valkyrion",
    "name": "Chiến binh nam châm Valkyrion",
    "stars": 7,
    "gems": 1,
    "skill": "__**Điện lưu**__\nVới mỗi quái thay đổi vị trí, tăng 1 công, 0,5 phòng ngự và hồi 1 máu.\nĐòn đánh tay sẽ reset công, khi chặn đòn sẽ reset thủ đồng thời phản lại toàn bộ sức phòng ngự thành sát thương phép lên kẻ ra đòn.\nLưu ý:\nĐổi lại ta không thể trả đòn như quái thông thường.\n\n__**Hoán vị từ trường**__\nTiêu hao 1 mana, chọn tối đa 2 kẻ địch trên sân. Với mỗi kẻ, đẩy nó về tay hoặc thay đổi hàng của nó.\nLưu ý:\nQuái địch bị trả về tay giữ nguyên trạng thái (kể cả bất lợi) và máu hiện tại.\n\n__**Safe mode**__\nKhi dưới 4 máu, ta tự động tách ra thành 3 quái thú nam châm như ban đầu.",
    "atk": 1,
    "def": 1,
    "mdef": 1,
    "hp": 8,
    "art": "chien-binh-nam-cham-valkyrion",
    "since": "2026-12-16"
  },
  {
    "id": "chimera",
    "name": "Chimera",
    "stars": 4,
    "gems": 1,
    "skill": "__**Hỗn thú**__\nTa dùng tất cả điểm phòng ngự còn lại của mình khi phát động tấn công, hoặc ngay trước lúc ra đòn.\nKhi ấy 1/2 thủ là sát thương vật lý, 1/2 thủ phép là sát thương phép, công hiện có là sát thương chuẩn.\n__Lưu ý:__ Phòng ngự lúc phát động tấn công sẽ về 0 và chỉ hoàn lại sau khi ra đòn thành công, hoặc sau khi đến lượt kế tiếp của bạn.\n\n__**Cuồng nộ**__\nKhi ta bị dính 1 đòn sát thương, lớp phòng ngự chặn được sát thương đó sẽ chuyển thành công cho đòn đánh kế tiếp.\nNếu chưa kịp đánh đã hy sinh, ta sẽ ra đòn cuối cùng lên kẻ địch mạnh nhất.\n\nLưu ý:\nTa không thể trả đòn như các quái thú khác mà chỉ có thể ra đòn khi tấn công.\nSau đòn đánh, công về cơ bản, phòng ngự cũng quay trở về.",
    "atk": 0,
    "def": 4,
    "mdef": 4,
    "hp": 6,
    "art": "chimera"
  },
  {
    "id": "dong-ho-hung-bao",
    "name": "Đồng hồ hung bạo",
    "stars": 2,
    "gems": 1,
    "skill": "__**Tiktok**__\nKhi ra sân chọn 1 trong 2 trạng thái hung bạo hoặc mỏng manh.\nĐồng hồ sẽ tự chuyển đổi trạng thái mỗi 2 lượt. \n\nĐồng hồ hung bạo\nCông 5 thủ 0 thủ phép 0 Máu 6\n(Đòn đánh phép)\n\nĐồng hồ mỏng manh\nCông 0 thủ 0 thủ phép 0 Máu 1\n\nLưu ý: \nKhi úp thì đồng hồ không tự chuyển đổi trạng thái, và mặc định ở trạng thái hung bạo.",
    "atk": 5,
    "def": 0,
    "mdef": 0,
    "hp": 6,
    "art": "dong-ho-hung-bao"
  },
  {
    "id": "dong-ho-mong-manh",
    "name": "Đồng hồ mỏng manh",
    "stars": 2,
    "gems": 1,
    "skill": "__**Tiktok**__\nKhi ra sân chọn 1 trong 2 trạng thái hung bạo hoặc mỏng manh.\nĐồng hồ sẽ tự chuyển đổi trạng thái mỗi 2 lượt. \n\nĐồng hồ hung bạo\nCông 5 thủ 0 thủ phép 0 Máu 6\n(Đòn đánh phép)\n\nĐồng hồ mỏng manh\nCông 0 thủ 0 thủ phép 0 Máu 1\n\nLưu ý: \nKhi úp thì đồng hồ không tự chuyển đổi trạng thái, và mặc định ở trạng thái hung bạo.",
    "atk": 0,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "dong-ho-mong-manh"
  },
  {
    "id": "phu-thuy-tap-su",
    "name": "Phù thuỷ tập sự",
    "stars": 3,
    "gems": 1,
    "skill": "**__Cầu sấm__**: \nDùng 1 mana gây sát thương phép bằng 2 cộng với số sao hiện có, lên đối thủ hoặc lên 1 quái địch.",
    "atk": 0,
    "def": 0,
    "mdef": 3,
    "hp": 5,
    "art": "phu-thuy-tap-su"
  },
  {
    "id": "phu-thuy-bac-thay",
    "name": "Phù thuỷ bậc thầy",
    "stars": 5,
    "gems": 2,
    "skill": "**__Cầu sấm__**: \nDùng 1 mana gây sát thương phép bằng 3 cộng với số sao hiện có, lên đối thủ hoặc lên 1 quái địch.\nSau mỗi lần Cầu sấm giết được mục tiêu, Cầu sấm tăng thêm 1 sát thương vĩnh viễn.",
    "atk": 1,
    "def": 1,
    "mdef": 4,
    "hp": 6,
    "art": "phu-thuy-bac-thay"
  },
  {
    "id": "ky-si-cuoi-rong",
    "name": "Kỵ sĩ cưỡi rồng",
    "stars": 7,
    "gems": 1,
    "skill": "**__Mũi thương bị nguyền rủa__**: \nCác đòn đánh của ông ấy luôn có ít nhất 4 sát thương chuẩn.\n\n**__Lửa địa ngục__**: \nMỗi khi ông ta sáp lá cà, thì các kẻ địch còn lại đều bị lửa địa ngục gây 2 sát thương chuẩn.",
    "atk": 6,
    "def": 3,
    "mdef": 3,
    "hp": 8,
    "art": "ky-si-cuoi-rong"
  },
  {
    "id": "rong-ac-ma",
    "name": "Rồng ác ma",
    "stars": 8,
    "gems": 1,
    "skill": "__**Hoả cầu địa ngục**__: \n- Tiêu hao 1 mana. Hắn khạc quả cầu lửa địa ngục gây sát thương hỗn hơp (5 vật lý, 6 phép và 3 chuẩn) lên quái thú trúng đòn.\n- Nếu tiêu diệt quái thú đó (Mà sát thương còn dư từ 7 trở lên)\nGây sát thương còn dư lên tất cả quái thú còn lại của kẻ địch.",
    "atk": 8,
    "def": 2,
    "mdef": 2,
    "hp": 12,
    "art": "rong-ac-ma"
  },
  {
    "id": "nu-chua-dieu-nhan",
    "name": "Nữ chúa điểu nhân",
    "stars": 4,
    "gems": 1,
    "skill": "__**Giáp và Vuốt**__\nKhi bị skill hoặc phép nhắm tới, tiêu hao 2 mana để huỷ nó.\nTăng vĩnh viễn 3 thủ phép và 3 máu tối đa.\n\n__**Thổi bay**__\nHuỷ 1 lá phép ngẫu nhiên trên tay đối thủ.\n\n__**Mê hoặc**__\nKích động 1 quái địch đánh thường vào ta.\nQuái đó không thể hành động ở lượt sau.\nHoặc tiêu hao 2 mana để tiến hoá thành Dụ dỗ.\n\n__**Dụ dỗ**__\nDụ 1 quái địch đánh thường vào 1 quái của ta.\nQuái địch vẫn hành động được ở lượt sau.\nKỹ năng không mất  sau khi dùng nữa.\n\n__**Roi điện**__\nKhi bị đòn đánh thường nhắm vào, tiêu hao 1 mana để né.\nTăng vĩnh viễn 1 công và trả 5 sát thương phép.\n\n__**Lông vũ **__\nMỗi kỹ năng chỉ dùng 1 lần rồi biến mất.\n\n__**Tiến hoá**__\nĐủ 4 kỹ năng và thêm 2 hành động của cô, tính từ lúc tiến hoá, thì chờ dạng hoàn mỹ.",
    "atk": 6,
    "def": 3,
    "mdef": 1,
    "hp": 6,
    "art": "nu-chua-dieu-nhan"
  },
  {
    "id": "nu-chua-dieu-nhan-hoan-my",
    "name": "Nữ chúa điểu nhân hoàn mỹ",
    "stars": 5,
    "gems": 1,
    "skill": "__**Giáp phản**__\nSát thương bị thủ hoặc thủ phép chặn lại được cộng vào đòn đánh sau.\nPhép 6 vào thủ phép 3 thì tích 3. Vật lý 2 vào thủ 3 thì tích 2.\nĐang giáp lá cà thì phần vừa chặn dành cho đòn sau, không cộng vào đòn này.\n\n__**Gió xoáy**__\nThổi bay 1 phép ngẫu nhiên của địch.\nLượt sau không được rút bài.\nKhông tính là đã hành động.\n\n__**Dụ dỗ**__\nDụ 1 quái địch đánh thường vào 1 quái của ta.\nQuái địch vẫn hành động được ở lượt sau.\n\n__**Roi sấm**__\nTiêu hao 1 mana.\nĐòn đánh kế tiếp thành sát thương phép, gồm công và mọi sát thương đã tích.\nKhông tính là đã hành động.",
    "atk": 6,
    "def": 3,
    "mdef": 3,
    "hp": 8,
    "art": "nu-chua-dieu-nhan-hoan-my"
  },
  {
    "id": "rong-ngan-tuoi",
    "name": "Rồng ngàn tuổi",
    "stars": 6,
    "gems": 1,
    "skill": "__**Hơi thở rồng**__: \nTiêu hao 1 mana để gây 3 sát thương chuẩn và 4 sát thương phép lên 1 kẻ địch hoặc lên người chơi.",
    "atk": 7,
    "def": 2,
    "mdef": 3,
    "hp": 9,
    "art": "rong-ngan-tuoi"
  },
  {
    "id": "chien-binh-huyen-thoai",
    "name": "Chiến binh huyền thoại",
    "stars": 7,
    "gems": 1,
    "skill": "__**Chiến sư:**__\nTôi nhận +3 công, +2 thủ, +2 thủ phép và +2 máu tối đa trong chiến đấu.\n\n__**Bền bỉ:\n**__Giữ buff Hiến Tế. Mỗi quái đã hiến tế cộng cho tôi 1 công 1 phòng ngự 1 máu và khả năng hồi 1 máu mỗi cuối lượt.",
    "atk": 2,
    "def": 0,
    "mdef": 0,
    "hp": 5,
    "art": "chien-binh-huyen-thoai"
  },
  {
    "id": "ken-ngai",
    "name": "Kén ngài",
    "stars": 4,
    "gems": 1,
    "skill": "__**Mọc chân:**__ sau khi hoá kén, mọc chân tăng sức phòng ngự, giúp kén dễ dàng sống sót hơn.\n\n__**Nở:**__\nĐầu lượt của bạn, kén đếm thêm 1.\nĐủ 4 lần đếm, kén ngài có thể nở ra Ngài Khổng lồ, \nĐủ 5 lần đếm, Ngài Nữ hoàng, \nĐủ 6 lần đếm, Ngài tối thượng.\nChết từ mốc 4 trở lên thì nở đúng ngài mốc đó.",
    "atk": 0,
    "def": 3,
    "mdef": 1,
    "hp": 4,
    "art": "ken-ngai",
    "still": true
  },
  {
    "id": "ho-ve-da",
    "name": "Hộ vệ đá",
    "stars": 1,
    "gems": 1,
    "skill": "",
    "atk": 0,
    "def": 1,
    "mdef": 1,
    "hp": 3,
    "art": "ho-ve-da"
  },
  {
    "id": "soi-con",
    "name": "Sói con",
    "stars": 1,
    "gems": 1,
    "skill": "",
    "atk": 1,
    "def": 0,
    "mdef": 0,
    "hp": 1,
    "art": "soi-con"
  },
  {
    "id": "chan-ken",
    "name": "Chân kén",
    "gems": 0,
    "skill": "Khi còn trên sân, những sát thương kén ngài phải chịu chuyển toàn bộ cho tôi.",
    "atk": 0,
    "def": 3,
    "mdef": 1,
    "hp": 2,
    "art": "chan-ken",
    "still": true
  },
  {
    "id": "ngai-khong-lo",
    "name": "Ngài Khổng lồ",
    "stars": 5,
    "gems": 2,
    "skill": "__**Thổi độc:\n**__Tiêu hao 1 mana gây 4 sát thương phép lên tất cả quái thú kẻ địch. Quái sống sót dính độc chịu 1 sát thương chuẩn đầu mỗi lượt, kéo dài 3 lượt. ",
    "atk": 3,
    "def": 1,
    "mdef": 0,
    "hp": 6,
    "art": "ngai-khong-lo"
  },
  {
    "id": "ngai-nu-hoang",
    "name": "Ngài Nữ hoàng",
    "stars": 7,
    "gems": 2,
    "skill": "__**Thổi độc**__:\nTiêu hao 1 mana gây 5 sát thương phép lên tất cả quái thú kẻ địch. \n\nGây cho chúng độc trong 5 lượt, gây thêm 1 sát thương mỗi lượt, gấp đôi vào đầu lượt đối thủ.\n\nĐộc sẽ cộng dồn nếu thi triển kỹ năng nhiều lần",
    "atk": 4,
    "def": 2,
    "mdef": 1,
    "hp": 7,
    "art": "ngai-nu-hoang"
  },
  {
    "id": "ngai-hoan-my",
    "name": "Ngài tối thượng",
    "stars": 8,
    "gems": 2,
    "skill": "__**Thổi độc**__: \nTiêu hao 1 mana gây 6 sát thương phép lên tất cả quái thú kẻ địch. \n\nGây cho chúng độc vĩnh viễn, gây thêm 1 sát thương mỗi lượt, gấp đôi vào đầu lượt đối thủ.\n\nĐộc sẽ cộng dồn nếu thi triển kỹ năng nhiều lần",
    "atk": 6,
    "def": 4,
    "mdef": 3,
    "hp": 8,
    "art": "ngai-hoan-my"
  },
  {
    "id": "te-giac-hieu-thang",
    "name": "Tê giác hiếu thắng",
    "stars": 2,
    "gems": 1,
    "skill": "__**Vào đây**__\nTa nhận 1 máu vĩnh viễn trước mỗi lần nhận sát thương, và mỗi khi hạ gục 1 kẻ địch.\n\n__**Tiến hoá**__\nKhi tích đủ 5 sát thương từ ra đòn, sẽ tự động tiêu hao 1 mana để tiến hoá thành dạng tiếp theo.\nDi chuyển lên hàng phía trước sau khi tiến hoá xong.",
    "atk": 3,
    "def": 1,
    "mdef": 1,
    "hp": 3,
    "art": "te-giac-2"
  },
  {
    "id": "te-giac-chien-binh",
    "name": "Tê giác chiến binh",
    "stars": 4,
    "gems": 2,
    "skill": "__**Xông trận**__\nRa đòn: hồi 1 máu và tăng 1 công trong 3 lượt.\nTiêu diệt 1 quái hoặc trước khi chịu đòn, tăng vĩnh viễn 1 máu",
    "atk": 4,
    "def": 2,
    "mdef": 2,
    "hp": 5,
    "art": "te-giac-3"
  },
  {
    "id": "nha-ao-thuat-hon-mang",
    "name": "Nhà ảo thuật hỗn mang",
    "stars": 7,
    "gems": 1,
    "skill": "__**Phép thuật bóng tối tối thượng**__\nMỗi đợt sát thương đánh dấu mục tiêu. Đợt sau nổ dấu trước gây 160% rồi đánh dấu lại.\n\n__**Liên hoàn hắc thuật**__\nTiêu hao 1 mana, 3 đợt quả cầu bóng tối, mỗi đợt 3 sát thương phép lên 1 mục tiêu. Nếu quái chết trước khi hết 3 đợt thì quả còn lại bay vào người chơi với 160%.",
    "atk": 2,
    "def": 0,
    "mdef": 0,
    "hp": 5,
    "art": "nha-ao-thuat-hon-mang",
    "since": "2026-12-04"
  },
];

export const DECK_NOTES: Record<string, string> = {
  "trai-tim-hai-long": "Kẻ trúng đòn bị Ẩm 2 lượt.",
  "ga-he-dang-so": "Chỉ khi đã trả mana để tích, hết lượt của bạn mới cộng thêm 1 năng lượng. Không trả thì năng lượng đang có bị xoá.",
  "bien-sau": "Quái biển đang trên sân bị Ẩm, không hết.",
  "chien-si-gam-nham": "Phần tăng hết khi hết lượt.",
};

export const SPELLS: SpellCard[] = [
  {
    "id": "sam-set-tan-the",
    "name": "Sấm sét tận thế",
    "gems": 3,
    "effect": "Gây (số sao hiện có của bạn) thành sát thương chuẩn lên tất cả quái thú kẻ địch."
  },
  {
    "id": "guong-phong-ho",
    "name": "Gương phòng hộ",
    "gems": 1,
    "effect": "Tạo rào chắn ngăn đòn tấn công giáp lá cà, cướp 1/2 mọi chỉ số quái thú đang tấn công.\nLà phép vĩnh viễn. Nếu không tái kích hoạt trong 3 lượt kế tiếp sẽ bị loại bỏ."
  },
  {
    "id": "la-chan-phan-don",
    "name": "Lá chắn phản đòn",
    "gems": 0,
    "effect": "Phản lại kỹ năng đa mục tiêu và đơn mục tiêu, đang nhắm mình sang phía đối thủ.\n\nLưu ý: Kỹ năng đa mục tiêu ở đây là kỹ năng không định vị."
  },
  {
    "id": "soi-xich-dia-nguc",
    "name": "Sợi xích địa ngục",
    "gems": 0,
    "effect": "Khống chế 1 quái thú trong 2 lượt và làm phòng ngự về 0."
  },
  {
    "id": "vong-nguyen-rua-ac-ma",
    "name": "Thần chú lục vong tinh",
    "gems": 0,
    "effect": "Chặn đòn tấn công hoặc skill gây sát thương của quái thú, và nguyền quái đó. Sát thương nó gây ra còn một nửa, vĩnh viễn."
  },
  {
    "id": "sung-loi-pha",
    "name": "Sừng lôi phá",
    "gems": 0,
    "effect": "Gắn sừng cho quái không phải dạng người hoặc thiên sứ.\nĐòn đánh thường đầu tiên nhận thêm 3 công.\nĐòn đánh thường thành kỹ năng Sấm lôi phá, tính công thành sát thương phép."
  },
  {
    "id": "hap-thu-ma-phap",
    "name": "Hấp thụ ma pháp",
    "gems": 0,
    "effect": "Hấp thu lá phép đang thi triển. Không nuốt kỹ năng quái thú.",
    "picture": "spell:thanh-guom-anh-sang"
  },
  {
    "id": "phan-nguyen",
    "name": "Phản nguyền",
    "gems": 0,
    "effect": "Dùng để dịch chuyển lời nguyền đã bị đối phương gây ra, lên 1 mục tiêu khác về lại phía đối thủ.",
    "picture": "spell:hap-thu-ma-phap"
  },
  {
    "id": "phuc-kich",
    "name": "Phục kích",
    "gems": 0,
    "effect": "Khi bị tấn công, chặn đòn trước.\nChọn 1 quái thú bất kỳ. Quái đó tăng 2 công trong đòn này và gây sát thương giáp lá cà lên quái đang tấn công, mà không bị phản đòn.",
    "picture": "spell:vong-xoay-bao-ho"
  },
  {
    "id": "mua-ma-thuat",
    "name": "Mưa ma thuật",
    "gems": 1,
    "effect": "Giải trừ mọi trạng thái bất lợi, và hồi 3 máu cho tất cả đồng minh\nGây ẩm cho tất cả kẻ địch."
  },
  {
    "id": "hoan-doi",
    "name": "Hoán đổi",
    "gems": 0,
    "effect": "Khi 1 quái thú đồng minh bị tấn công hoặc nhắm đến. Chọn 1 quái thú khác trên sân hoặc trên tay (đủ điều kiện để triệu hồi) rồi hoán đổi với nó.",
    "picture": "spell:phuc-kich"
  },
  {
    "id": "vong-xoay-bao-ho",
    "name": "Vòng xoáy bảo hộ",
    "gems": 0,
    "effect": "Ngăn chặn đòn tấn công, và buộc đối thủ kết thúc ngay lượt.",
    "picture": "spell:hoan-doi"
  },
  {
    "id": "ngan-chan-phong-ngu",
    "name": "Ngăn chặn phòng ngự",
    "gems": 0,
    "effect": "Ngăn 1 quái thú tham gia phòng ngự hoặc được che chắn"
  },
  {
    "id": "thanh-guom-anh-sang",
    "name": "Gươm ánh sáng",
    "gems": 1,
    "effect": "Ngăn tất cả quái thú đối phương tấn công trong 5 lượt. Làm hiện hình tất cả quái thú đang ẩn mình đúng số lượt trên ô đếm. Hết thì ẩn lại.",
    "picture": "spell:phan-nguyen"
  },
  {
    "id": "thu-hoi-quai-thu",
    "name": "Thu hồi quái thú",
    "gems": 0,
    "effect": "Thu hồi quái trên sân (Không tính token và bản sao) và trên tay về bộ bài.\n\nRút lại đúng số lá vừa cho vào bộ (với số lượng quái bằng với số quái đã thu hồi, và sao cho phù hợp với sao hiện tại của người chơi).\n\nChọn lại quái ra sân với tổng số sao luôn nhỏ hơn hoặc bằng với số quái thú trước đó đã thu hồi.\n(Quái từ 5 sao trở lên tốn thêm 1 mana cho mỗi quái thú kể từ quái thứ 2 trở đi)."
  },
  {
    "id": "bien-sau",
    "name": "Biển sâu",
    "gems": 0,
    "effect": "Lá môi trường. Tự nằm trên sân khi vào game, mỗi bộ một lá. Quái biển của bạn ẩn chỉ số với đối thủ. Bạn vẫn thấy. Khi bạn triệu hồi và khi bắt đầu lượt của bạn, các quái đang ẩn bị xáo ô.",
    "env": true
  },
  {
    "id": "thao-nguyen",
    "name": "Thảo nguyên",
    "gems": 0,
    "effect": "Nếu một chiến binh đồng minh tham gia giao tranh, hồi cho hắn 1 máu vào cuối lượt đó.",
    "env": true,
    "since": "2026-10-16"
  },
  {
    "id": "dat-da",
    "name": "Đất đá",
    "gems": 0,
    "effect": "Nếu 1 đồng minh hệ đất đá tham gia giao tranh tăng công bằng với 40% điểm tổng phòng ngự hiện có.",
    "env": true,
    "since": "2026-10-16"
  },
  {
    "id": "nui",
    "name": "Núi",
    "gems": 0,
    "effect": "Chim chóc và rồng tăng thêm 1 sát thương kỹ năng.",
    "env": true,
    "since": "2026-10-16"
  },
  {
    "id": "rung-ram",
    "name": "Rừng rậm",
    "gems": 0,
    "effect": "Thú rừng và côn trùng tăng 2 máu tối đa.",
    "env": true,
    "since": "2026-10-16"
  },
  {
    "id": "bong-toi",
    "name": "Bóng tối",
    "gems": 0,
    "effect": "Khi quái thú bóng tối gây sát thương lên quái thú đối phương, với mỗi quái thú chịu đòn, người chơi đối phương sẽ nhận thêm 1 sát thương. Nhân đôi với sát thương trên 5.",
    "env": true,
    "since": "2026-10-16"
  },
  {
    "id": "cu-dia-may-moc",
    "name": "Cứ địa máy móc",
    "gems": 0,
    "effect": "Trang bị cho quái thú máy móc đồng minh Áo giáp 2 Thủ trước các đòn tấn công vật lý. (Cần 2 công trở lên để đánh vỡ áo giáp)",
    "env": true,
    "since": "2026-10-18"
  },
  {
    "id": "thanh-dia-thien-su",
    "name": "Thánh địa thiên sứ",
    "gems": 0,
    "effect": "- Đối thủ không thể tấn công quái thú thiên sứ, và các thuật sư của ta, trước khi tấn công toàn bộ quái thú khác trên sân, hoặc các chiến binh thiên sứ khác.\n- Khi quái thú chiến binh thiên sứ của ta tấn công vào người chơi và quái thú đối phương, hồi 1 máu cho người chơi.",
    "env": true,
    "since": "2026-10-18"
  },  {
    "id": "nui-dung-nham",
    "name": "Núi dung nham",
    "gems": 0,
    "effect": "Bắt đầu từ lượt thứ 2, mỗi khi bắt đầu lượt đấu, dựa sao số sao của ngươi. gây ngẫu nhiên bấy nhiêu sát thương phép lên các mục tiêu ngẫu nhiẻn (kể cả người chơi) trên sân đấu (có thể trùng)\n- quái thú hệ lửa nhận sát thương sẽ nhận được 1 cộng dồn: +1 công và +1 sát thương phép cho đòn tấn công kế tiếp (có thể để qua nhiều lượt) \nNếu trúng vào ngươi, thì tất cả quái lửa trên sân đều nhận được 1 cộng dồn.",
    "env": true,
    "since": "2026-10-19"
  },

  {
    "id": "virus-an-mon",
    "name": "Virus ăn mòn",
    "gems": 0,
    "effect": "Chỉ dùng được khi quái 1 sao đang bị nhắm đến và bị hạ gục. Virus sẽ ăn mòn dần các quái thú cấp cao (từ 3 sao trở lên) trong bộ bài đối thủ."
  },
  {
    "id": "ke-dao-mo",
    "name": "Kẻ đào mộ",
    "gems": 0,
    "effect": "Đào lại một quái thú hoặc phép đối phương đã rời sân.\nBấm Use, chọn trong bảng quái hoặc phép, rồi bấm OK.\nLá này biến mất. Quái vào dự bị, phép lên tay.\nĐối thủ không thấy mình vừa làm gì.\nBản sao lúc dùng tốn thêm 1 ngọc trên quả cầu.\nLá 3 ngọc thì quả cầu trả 3 và bình trả thêm 1.",
    "picture": "spell:ke-dao-mo"
  },
  {
    "id": "co-may-thoi-gian",
    "name": "Cỗ máy thời gian",
    "gems": 0,
    "effect": "Khi một quái đồng minh bị chọn làm mục tiêu của phép, kỹ năng hoặc đòn đánh thườn.\nĐưa quái đó về trạng thái ở đầu 3 lượt chung trước. (Nếu nó được triệu hồi sau mốc đó thì về đúng trạng thái lúc vừa triệu hồi.)",
    "picture": "spell:co-may-thoi-gian"
  },
  {
    "id": "giap-co-khi",
    "name": "Giáp cơ khí",
    "gems": 0,
    "effect": "Khi một quái đồng minh bị một kỹ năng của quái đối phương nhắm đến.\nTăng 2 công và 2 thủ phép vĩnh viễn cho quái thú đó.\nTrước khi đòn rơi. Nếu công sau khi tăng cao hơn sát thương của đòn, phản nguyên đòn về quái ra đòn. (Sát thương của phép chỉ tính loại sát thương cao nhất)",
    "picture": "spell:giap-co-khi"
  },
  {
    "id": "mu-ma-phap",
    "name": "Mũ ảo thuật",
    "gems": 0,
    "effect": "Cần có quái trên sân.\nTạo mũ che sân của bạn. Đối phương chỉ thấy mũ. Bạn vẫn thấy quái thật.\nMũ: 0 công, 0 thủ, 0 thủ phép, 1 máu. Không điều khiển. Không buff.\nMũ và quái đổi chỗ khi bạn triệu hồi, và khi bắt đầu lượt chung.\nĐòn, kỹ năng, phép trúng đúng ô quái thì vào quái. Trúng ô mũ thì mũ chịu.\nHết khi còn đúng 1 mũ che đúng 1 quái thật.",
    "picture": "spell:mu-ma-phap"
  },
  {
    "id": "hop-ma-thuat",
    "name": "Tủ ma thuật tử thần",
    "gems": 0,
    "effect": "Khi 1 quái thú đồng minh bị đối phương nhắm đến bằng đòn đánh thường, hoán đổi vị trí của nó với 1 quái thú của đối phương, cho đến hết lượt đấu.",
    "picture": "spell:hop-ma-thuat"
  },
  {
    "id": "don-cuoi-cung",
    "name": "Đòn cuối cùng",
    "gems": 1,
    "effect": "Khi 1 quái của bạn bị tiêu diệt bởi quái thú đối phương, kích hoạt lá bài này để chọn ra đòn hoặc skill đơn mục tiêu dạng trả đòn (tức là không phản ứng được) lên quái thú đó.\nTất cả sát thương biến thành sát thương chuẩn.",
    "picture": "spell:don-cuoi-cung"
  },
  {
    "id": "huy-diet",
    "name": "Huỷ diệt",
    "gems": 2,
    "effect": "Tiêu diệt 1 quái thú địch bất kỳ và hoàn lại cho chủ nhân của nó 1 mana",
    "picture": "spell:huy-diet"
  },
  {
    "id": "bay-thu",
    "name": "Bẫy thú",
    "gems": 1,
    "effect": "Phản ứng.\nKhi quái thú có máu thấp hơn 4 được triệu hồi hoặc phát động tấn công. Tiêu diệt ngay nó.",
    "picture": "spell:bay-thu"
  },
  {
    "id": "linh-the",
    "name": "Linh thể",
    "gems": 0,
    "effect": "Phép phản ứng 0 mana\nDùng linh hồn của 1 quái thú đồng minh, gây 5 sát thương chuẩn lên 1 quái địch bất kỳ.",
    "picture": "spell:linh-the"
  },
  {
    "id": "giao-keo-voi-ac-quy",
    "name": "Giao kèo với ác quỷ",
    "gems": 0,
    "effect": "Giao kèo với ác quỷ:\nHy sinh 1 quái thú đồng minh để rút 2 lá bài.",
    "picture": "spell:giao-keo-voi-ac-quy"
  },
  {
    "id": "bao-mon-sinh-menh",
    "name": "Bào mòn sinh mệnh",
    "gems": 0,
    "effect": "Bạn bỏ 1 lá bài trên tay để kích hoạt, đưa lá này lên sân như tường thành.\nMỗi khi đến lượt đối thủ sẽ đếm, khi số này bằng hoặc lớn hơn số lá bài trên tay đối phương, nó sẽ kích hoạt, bỏ toàn bộ bài trên tay đối phương.",
    "picture": "spell:bao-mon-sinh-menh"
  },
  {
    "id": "qua-trung-thien-su",
    "name": "Quả trứng thiên sứ",
    "gems": 0,
    "effect": "Phát động khi 1 quái thú bị quái thú đối phương tấn công hoặc dùng kỹ năng gây sát thương nhắm đến, ngăn chặn đòn tấn công đó, và cho phép 1 quái thú bị nhắm đến được trả đòn (dưới dạng hàng chờ).",
    "picture": "spell:qua-trung-thien-su"
  },
  {
    "id": "song-sat",
    "name": "Song sát",
    "gems": 1,
    "effect": "Chọn 2 quái thú đồng minh để cùng nhắm vào 1 kẻ địch, mỗi đợt sát thương bị chặn bởi thủ hay thủ phép của kẻ địch đó sẽ làm nó mất lớp phòng ngự đó cho đến hết giao tranh.",
    "picture": "spell:song-sat"

  },
  {
    "id": "suoi-nguon-sinh-menh",
    "name": "Suối nguồn sinh mệnh",
    "gems": 0,
    "effect": "Độ bền: 2 lần dùng\nSiêu tốc 0 mana\nHồi 1 máu cho 1 đồng minh và bạn cho nó 2 máu tối đa đến hết lượt.\nSau đó đặt lại vào deck, xáo bài và rút 1 lá bài.",
    "picture": "spell:suoi-nguon-sinh-menh"
  },
  {
    "id": "hoi-sinh-quai-thu",
    "name": "Hồi sinh quái thú",
    "gems": 1,
    "effect": "Phép phản ứng 1 mana\nPhát động khi bị 1 quái thú địch tấn công, hồi sinh 1 quái thú đã chết của cả 2 phe, quái thú đó lập tức lao ra chặn ngay đòn tấn công. Tồn tại tối đa 2 lượt.\nHoặc có thể dùng như phép chậm, hồi sinh quái thú và nó có thể tồn tại đến 3 lượt.",
    "picture": "spell:hoi-sinh-quai-thu"
  },
  {
    "id": "man-che-phu-thuy",
    "name": "Màn che phù thuỷ",
    "gems": 1,
    "effect": "Phép 1 mana\nKích hoạt khi người chơi bị tấn công. Triệu hồi Phù Thuỷ Áo Đen từ trên tay hoặc trong xấp bài ra sân, lập tức tấn công quái thú đó bằng quả cầu hắc thuật.\nNếu Phù Thuỷ Áo Đen đang ở dưới mộ, dùng lá bài này như phép ngoài giao tranh, lấy nó lại lên tay.\nLưu ý: cần đủ sao để triệu hồi Phù Thuỷ Áo Đen.",
    "picture": "spell:man-che-phu-thuy"
  },
  {
    "id": "trai-tim-thien-su",
    "name": "Trái tim của thiên sứ",
    "gems": 1,
    "effect": "Siêu tốc 1 mana\nGiải trừ mọi khống chế và trạng thái bất lợi, hồi đầy máu cho mục tiêu.\nNếu mục tiêu đang bị nhắm đến, ban khả năng \"Bất khả xâm phạm\" cho nó, đến khi kết thúc hàng chờ.",
    "picture": "spell:trai-tim-thien-su"
  },
  {
    "id": "lien-ket-suc-manh",
    "name": "Liên kết sức mạnh",
    "gems": 0,
    "effect": "Chọn 1 đồng minh có nhóm liên kết trên sân, lấy lên tay 1 lá khác trong nhóm liên kết đó từ trong bộ bài.",
    "picture": "spell:lien-ket-suc-manh"
  },
  {
    "id": "guong-ky-uc",
    "name": "Gương ký ức",
    "gems": 0,
    "effect": "Phép ngoài giao tranh 0 mana\nTạo bản sao của 1 đồng minh đã hy sinh lên tay, nếu đó là quái thú từ 4 sao trở lên phải tiêu hao thêm 1 mana.",
    "picture": "spell:guong-ky-uc"
  },
  {
    "id": "giai-thoat-linh-hon",
    "name": "Giải thoát linh hồn",
    "gems": 1,
    "effect": "Phép chậm 1 mana\nGiải thoát cho tất cả các quái thú đang có trong mộ của cả 2 bên, huỷ tất cả các bản sao cùng tên ra khỏi tay và trong bộ bài, đồng thời xoá chúng khỏi danh sách quái có thể tương tác từ mộ.\nMỗi 1 quái thú sau này hy sinh cũng mang những lá bài cùng tên với chúng xuống mộ.\nQuân bài này dùng xong sẽ án ngữ trên sân chơi như 1 tường thành vĩnh viễn.",
    "picture": "spell:giai-thoat-linh-hon"
  },
  // Gương của các linh hồn (chủ game 19/12, C1b): chữ nguyên văn chủ game. Tranh chờ chủ game.
  {
    "id": "guong-cua-cac-linh-hon",
    "name": "Gương của các linh hồn",
    "gems": 1,
    "effect": "Phép chậm 1 mana\nNgự ở trên sân như tường thành, mỗi 1 quái thú xuống mộ, sẽ gây cho phía còn lại 1 sát thương vào người chơi."
  },
  {
    "id": "xieng-xich-pha-hoai",
    "name": "Xiềng xích phá hoại",
    "gems": 1,
    "effect": "Phép chậm 1 mana\nGiải thoát cho tất cả các quái thú đang có trong mộ của cả 2 bên, huỷ tất cả các bản sao cùng tên ra khỏi tay và trong bộ bài, đồng thời xoá chúng khỏi danh sách quái có thể tương tác từ mộ.\nMỗi 1 quái thú sau này hy sinh cũng mang những lá bài cùng tên với chúng xuống mộ.\nQuân bài này dùng xong sẽ án ngữ trên sân chơi như 1 tường thành vĩnh viễn.",
    "picture": "spell:xieng-xich-pha-hoai"
  },
  {
    "id": "muon-xac-hoan-hon",
    "name": "Mượn xác hoàn hồn",
    "gems": 1,
    "effect": "Phép phản ứng 1 mana\nKhi 1 đồng minh hy sinh, mượn đúng số máu cơ bản của đồng minh đó để đưa 1 quái thú từ mộ trở về.\nTuy nhiên quái thú đó sẽ không có sức phòng ngự.\nLưu ý: lá bài này sẽ án ngữ trên sân như tường thành, tồn tại song song với quái thú đó.",
    "picture": "spell:muon-xac-hoan-hon"
  },
  {
    "id": "tay-nao",
    "name": "Tẩy não",
    "gems": 1,
    "effect": "Phép chậm 1 mana\nTẩy não 1 quái thú dưới 4 sao trên sân của đối thủ về phe sân phe mình trong 1 lượt. (Nếu đã hết chỗ hàng trên hoặc dưới vị trí quái đó đang đứng thì không dùng được)\nQuái thú 4 sao trở lên phải trả thêm 1 mana cho mỗi sao, những quái thú cấp cao đó không thể dùng làm nguyên liệu hiến tế hay dung hợp để triệu hồi 1 quái khác.",
    "picture": "spell:tay-nao"
  },
  // Thay đổi trái tim (C1a, chủ game 19/12): phép chậm 1 mana, luật `CHANGE_CARD` trong duel.ts. Chữ lá nguyên văn chủ game (19/12, ghi 20/12).
  {
    "id": "thay-doi-trai-tim",
    "name": "Thay đổi trái tim",
    "gems": 1,
    "effect": "Phép chậm 1 mana\nChọn 1 quái thú đồng minh, và 1 kẻ địch từ 2 sao trở xuống, cấp lại đầy đủ hành động, 2 bên có quyền tùy ý sử dụng chúng đến hết lượt.\nLưu ý: không tính các quái token.",
    "picture": "spell:thay-doi-trai-tim"
  },
  // Đánh cắp linh hồn (C1c, chủ game 19/12): chữ nguyên văn chủ game.
  {
    "id": "danh-cap-linh-hon",
    "name": "Đánh cắp linh hồn",
    "gems": 2,
    "effect": "Phép chậm 2 mana, đánh cắp linh hồn của 1 kẻ địch.\nLinh hồn đánh cắp có đầy đủ kỹ năng và công như quái gốc, nhưng lại không có phòng ngự và máu bằng 1.\nKẻ địch bị đánh cắp linh hồn sẽ bị giải giới và trói chân cho đến khi linh hồn bị tiêu diệt và trở về.",
    "picture": "spell:danh-cap-linh-hon"
  },
  {
    "id": "con-mat-thau-su-that",
    "name": "Con mắt thấu sự thật",
    "gems": 0,
    "effect": "Phép ngoài giao tranh 0 mana\nLật ngữa vĩnh viễn tất cả các lá bài hiện tại trên tay và trên sân của đối phương, vô hiệu hoá hiệu ứng lật của nó nếu có. Sau đó rút 1 lá bài.",
    "picture": "spell:con-mat-thau-su-that"
  },
  {
    "id": "trao-doi",
    "name": "Trao đổi",
    "gems": 0,
    "effect": "Cả 2 bên lộ diện tất cả tay, mỗi bên lựa chọn lấy 1 lá bài trên tay đối phương.\nSau đó bạn được rút 1 lá bài.",
    "picture": "spell:trao-doi"
  },
  {
    "id": "ma-phap-nhan-doi",
    "name": "Ma pháp nhân đôi",
    "gems": 0,
    "effect": "Sau khi thi triển skill hoặc phép kế tiếp thành công sẽ cho phép thi triển nó thêm 1 lần nữa, nếu được phép.\nKhông thì rút 1 lá bài.",
    "picture": "spell:ma-phap-nhan-doi"
  },
  {
    "id": "kiem-phong-an-the-bai",
    "name": "Kiếm phong ấn thẻ bài",
    "gems": 0,
    "effect": "Ngoài giao tranh 0 mana\nXé 1 lá bài ngẫu nhiên trên tay đối thủ.",
    "picture": "spell:kiem-phong-an-the-bai"
  },
  {
    "id": "huy-diet-tay-bai",
    "name": "Hủy diệt tay bài",
    "gems": 0,
    "effect": "2 bên bỏ hết những lá bài trên tay, xáo bài và rút ra đúng số lá đó.",
    "picture": "spell:huy-diet-tay-bai"
  },
  {
    "id": "pha-giai-phep-thuat",
    "name": "Phá giải phép thuật",
    "gems": 0,
    "effect": "Phép ngoài giao tranh 0 mana\nGiải trừ các khống chế và bất lợi trên 1 đồng minh, phá bỏ 1 tường thành, hay tạm dừng tác dụng của 1 môi trường trong 7 lượt đấu.",
    "picture": "spell:pha-giai-phep-thuat"
  },
  // Giải trừ hợp nhất (chủ game 21/12): phép siêu tốc 0 mana (tốc độ ở spell-kinds.ts), luật `UNFUSE_CARD` trong duel.ts. Chữ lá
  // nguyên văn chủ game, bỏ dòng tốc độ + mana theo luật game. Tranh đã nhập 21/12.
  {
    "id": "giai-tru-hop-nhat",
    "name": "Giải trừ hợp nhất",
    "gems": 0,
    "effect": "Tiêu diệt 1 quái thú dung hợp, trả lại các quái nguyên liệu của nó lên sân với 1 máu.\nHoặc loại bỏ tất cả buff có lợi bên ngoài trực tiếp vào 1 quái thú, sau đó rút 1 lá bài.\nLưu ý: Nếu sân địch không đủ ô, quái sẽ lên tay.",
    "picture": "spell:giai-tru-hop-nhat"
  },
  {
    "id": "kinh-van-hoa",
    "name": "Kính vạn hoa",
    "gems": 0,
    "effect": "Phép siêu tốc 0 mana\nTạo bản sao của 1 quái thú đồng minh trên sân với 1 máu hiện tại (máu tối đa không đổi). Hoặc rút 1 lá Harpie Lady từ bộ bài.",
    "picture": "spell:kinh-van-hoa"
  },
  {
    "id": "giap-va-vuot",
    "name": "Giáp và Vuốt",
    "gems": 0,
    "effect": "Phép phản ứng 0 mana\nKhi 1 quái thú bị đòn đánh thường nhắm vào, Chọn quái thú đó để phát động. Huỷ đòn nhắm đến quái thú đó. Đồng thời tăng vĩnh viễn 1 thủ và ban cho quái thú đó đòn đánh phép tạm thời, và trả đòn ngay lập tức (nếu có đòn trả đòn nữa ở phía sau thì sẽ huỷ đòn đó)",
    "picture": "spell:harpie-giap-va-vuot"
  },
  {
    "id": "thoi-bay",
    "name": "Thổi bay",
    "gems": 0,
    "effect": "Phép chậm 0 mana\nChọn 1 quái thú để phát động. Huỷ 2 lá phép ngẫu nhiên trên tay đối thủ.",
    "picture": "spell:harpie-thoi-bay"
  },
  {
    "id": "me-hoac",
    "name": "Mê hoặc",
    "gems": 0,
    "effect": "Phép chậm 0 mana\nChọn 1 quái thú phát động phép, kích động 1 quái địch tấn công vào 1 đồng minh phe ta. (Kể cả quái phát động). Những đòn đánh và skill trả đòn sau đó hoàn toàn không tốn mana thêm.",
    "picture": "spell:harpie-me-hoac"
  },
  {
    "id": "roi-dien",
    "name": "Roi điện",
    "gems": 0,
    "effect": "Phép phản ứng 0 mana\nKhi 1 quái thú đồng minh bị skill của 1 quái thú nhắm tới, chọn quái đó để phát động phép này, huỷ đòn. tăng cho quái thú đông minh đó vĩnh viễn 1 công và trả đòn ngay trực tiếp lên kẻ ra đòn (huỷ đòn trả đòn của quái đồng minh sau đó nữa, nếu có)",
    "picture": "spell:harpie-roi-dien"
  },
  {
    "id": "bao-ho",
    "name": "Bảo hộ",
    "gems": 0,
    "effect": "Phép siêu tốc 0 mana\nBan khiên phép vĩnh viễn cho 1 đồng minh.",
    "picture": "spell:bao-ho"
  },
  {
    "id": "dau-an-phuong-hoang",
    "name": "Dấu ấn phượng hoàng",
    "gems": 0,
    "effect": "Phép ngoài giao tranh 0 mana\nRút 1 lá quái thú mạnh nhất bộ bài, dưới dạng Tan rã (không dùng sẽ mất khi hết lượt), nếu bạn triệu hồi quái thú này ở lượt đối thủ, trước khi họ phát động tấn công lần đầu tiên, quái thú đó sẽ nhận 4 máu tối đa trong 3 lượt.",
    "picture": "spell:dau-an-phuong-hoang"
  },
  {
    "id": "tan-cong-than-toc",
    "name": "Tấn công thần tốc",
    "gems": 0,
    "effect": "Phép phản ứng 0 mana\nChọn 1 quái thú đồng minh, tấn công lên 1 quái thú địch.",
    "picture": "spell:tan-cong-than-toc"
  },
  {
    "id": "mui-ten-pha-phep",
    "name": "Mũi tên phá phép",
    "gems": 0,
    "effect": "Phép siêu tốc 0 mana\nPhát động khi đối thủ dùng phép chọn 1 mục tiêu, nhắm vào bạn hoặc quái thú đồng minh của bạn.\nBạn chọn lại điểm cuối của phép đó.\nLưu ý: không dùng được với phép tự động chọn mục tiêu hoặc phép nhiều mục tiêu.",
    "picture": "spell:mui-ten-pha-phep"
  },
  {
    "id": "ong-ma-phap",
    "name": "Ống ma pháp",
    "gems": 0,
    "effect": "Khi có 1 skill sát thương đơn mục tiêu nhắm về phía sân của bạn, đổi hướng nó sang 1 mục tiêu ở phía đối phương.",
    "picture": "spell:ong-ma-phap"
  },
  {
    "id": "bi-kip-ma-thuat",
    "name": "Bí kíp ma thuật",
    "gems": 0,
    "effect": "Ngoài giao tranh 0 mana\nĐộ bền 2 lần dùng,\nTăng 3 sát thương phép vào kỹ năng gây sát thương cho 1 quái đồng minh ở lần tấn công kế tiếp.\nNếu kỹ năng đó hạ được mục tiêu, rút 1 lá bài.",
    "picture": "spell:bi-kip-ma-thuat"
  },
  // Mùi máu (chủ game 08/12, lá phép mới): chữ lá = chữ chủ game gửi. Luật ở duel.ts (chờ Opus).
  {
    "id": "mui-mau-phep",
    "name": "Mùi máu",
    "gems": 1,
    "effect": "Tiêu diệt ngay 1 quái thú đang bị thương hoặc gây vĩnh viễn 1 sát thương chuẩn mỗi lượt (gấp đôi khi ở lượt đối thủ) lên quái thú đó.",
    "picture": "spell:mui-mau-phep"
  },
  // Ma thuật đa chiều (chủ game 14/12, lá phép mới): chữ lá = chữ chủ game gửi. Lần 1 1 mana, lần 2 dùng bản `MULTI_WORN` 2 mana.
  {
    "id": "ma-thuat-da-chieu",
    "name": "Ma thuật đa chiều",
    "gems": 1,
    "effect": "Ngoài giao tranh 1 mana\nLần 1: tự lộ diện bản thân, rút 1 lá phù thủy yếu nhất trong bộ bài.\nPhản ứng 2 mana\nLần 2: khi phù thủy đó bị nhắm đến trên sân.\nKích hoạt để hủy đòn, hiến tế 1 quái thú trên tay hoặc sân, để tiêu diệt quái thú tấn công, giảm 1 sao của phù thủy mạnh nhất trong bộ bài, và rút nó lên tay. (Nếu đã có, tăng mana mộ thêm 3)",
    "picture": "spell:ma-thuat-da-chieu"
  },
  // Đền thờ của quỷ (chủ game 14/12): chữ lá = chữ chủ game (sửa chính tả "đơn"). Tranh chủ game gửi sau.
  {
    "id": "den-tho-cua-quy",
    "name": "Đền thờ của quỷ",
    "gems": 0,
    "effect": "Khi bị nhắm đến bởi 1 đòn gây sát thương đơn mục tiêu của đối thủ. Tiêu hao số máu bằng với số sát thương đó để kích hoạt.\nThay đổi hướng đòn đó vào 1 token có máu bằng với số máu hiện tại của đối thủ.\nLưu ý: Token Tế lễ chỉ bị tác động bởi đối thủ, sau hàng chờ đó nó sẽ trở lại token bình thường với 1 máu.",
    "picture": "spell:den-tho-cua-quy"
  }
];

/** Suối nguồn sinh mệnh (chủ game 25/11): độ bền 2 lần dùng trong cả trận. */
export const SPRING = "suoi-nguon-sinh-menh";
/** Bản đã dùng 1 lần của Suối nguồn sinh mệnh: lá về lại bộ bài dưới id này (cùng tên, cùng tranh, cùng chữ), nên bộ
 *  đếm lần dùng đi theo đúng lá. Không nằm trong SPELLS: không vào kho bài, gói, album, bộ bài. */
export const SPRING_WORN = "suoi-nguon-sinh-menh-2";

/** Bí kíp ma thuật (chủ game 03/12): độ bền 2 lần dùng như Suối nguồn sinh mệnh (lần 1 về bộ bài thành bản đã dùng, xáo). */
export const TOME = "bi-kip-ma-thuat";
/** Bản đã dùng 1 lần của Bí kíp ma thuật: chỉ sinh ra trong trận, không vào kho, gói, album, bộ bài. */
export const TOME_WORN = "bi-kip-ma-thuat-2";

/** Ma thuật đa chiều (chủ game 14/12): lá 2 lần dùng. Lần 1 (ngoài giao tranh 1 mana) lá ở lại trên tay thành bản `MULTI_WORN`
 *  (phản ứng 2 mana, Lần 2). Bản này đi theo lá qua bộ bài (Cổng GX-01 kéo về rồi rút lại vẫn chỉ còn Lần 2). */
export const MULTI_CARD = "ma-thuat-da-chieu";
export const MULTI_WORN = "ma-thuat-da-chieu-2";

/** Bản khác của một lá phép, chỉ sinh ra trong trận (không bỏ vào bộ). */
/** Lá phép Harpie Lady tạo trên tay bằng Giảo hoạt (chủ game 26/11): không vào kho, gói, album, bộ bài. Tranh do chủ game gửi 26/11. */
const WILE_SPELLS: SpellCard[] = [
  { id: "harpie-giap-va-vuot", name: "Giáp và Vuốt của Harpie", gems: 0, effect: "Phép phản ứng 0 mana\nKhi bị đòn đánh thường nhắm vào, Chọn 1 harpie lady để phát động. Huỷ đòn nhắm đến harpie đó. Đồng thời tăng vĩnh viễn 1 thủ và ban cho cô ấy đòn đánh phép tạm thời, và trả đòn ngay lập tức (nếu có đòn trả đòn nữa ở phía sau thì sẽ huỷ đòn đó)", picture: "spell:harpie-giap-va-vuot" },
  { id: "harpie-thoi-bay", name: "Thổi bay của Harpie", gems: 0, effect: "Phép chậm 0 mana\nChọn 1 lá harpie lady. Huỷ 2 lá phép ngẫu nhiên trên tay đối thủ.", picture: "spell:harpie-thoi-bay" },
  { id: "harpie-me-hoac", name: "Mê hoặc của Harpie", gems: 0, effect: "Phép chậm 0 mana\nChọn 1 harpie lady phát động phép, kích động 1 quái địch tấn công vào 1 đồng minh phe ta. (Được dùng lên chính cô ấy). Những đòn đánh và skill trả đòn sau đó hoàn toàn không tốn mana thêm.", picture: "spell:harpie-me-hoac" },
  { id: "harpie-roi-dien", name: "Roi điện của Harpie", gems: 0, effect: "Phép phản ứng 0 mana\nKhi harpie lady bị skill của 1 quái thú nhắm tới, chọn harpie đó để dùng phép này, huỷ đòn đó. tăng cho cô ấy vĩnh viễn 1 công và trả đòn ngay trực tiếp lên kẻ ra đòn (huỷ đòn trả đòn của cô ấy sau đó nữa, nếu có)", picture: "spell:harpie-roi-dien" },
];

/** Lá biến hình của Long thần hoàn (chủ game 28/11): tạo trên tay lúc Biến hoá, không có trong bộ bài. */
const DRAGON_SPELLS: SpellCard[] = [
  { id: "long-than-bach-ho", name: "Bạch hổ long thần hoàn", gems: 1, effect: "Siêu tốc 1 mana\nBuff nội tại: khi ta ra đòn, quái thú bị ra đòn bị đóng băng, khoá hành động trong 1 lượt.\nVà ngăn mọi skill nội tại của quái thú đó kích hoạt cho đến hết đòn.", picture: "spell:long-than-bach-ho" },
  { id: "long-than-cuong-quyen", name: "Cuồng quyền long thần hoàn", gems: 1, effect: "Siêu tốc 1 mana\nHồi 2 máu cho long thần, ban 1 phòng ngự nếu ta đang bị thương, sát thương của địch sẽ kích hoạt lại nội tại này.\nTa có thể chặn 2 lần khi phòng ngự.", picture: "spell:long-than-cuong-quyen" },
  { id: "long-than-transform", name: "Transform", gems: 0, effect: "Siêu tốc 0 mana\nChọn 1 long thần trên sân, tạo lên tay 1 trong 6 dạng biến đổi của nó. Dạng này 0 mana. Lá này không tính vào các lá biến hoá khác và tự biến thành lá long thần khi long thần rời sân.\nTạo 1 lá long thần hoàn trong bộ bài.", picture: "spell:long-than-transform" },
  { id: "long-than-phuong-hoang", name: "Phượng hoàng long thần hiệu", gems: 1, effect: "Siêu tốc 1 mana\n+1 công cho đòn đánh kế.\nĐòn đó sẽ là đòn đánh lan toàn sân địch với sát thương chuẩn bằng 35% công.", picture: "spell:long-than-phuong-hoang" },
  { id: "long-than-nguyet-quang", name: "Nguyệt quang long thần hiệu", gems: 1, effect: "Siêu tốc 1 mana\nBan 1 khiên phép cho long thần đồng minh và hồi 1 máu cho các đồng minh khác.", picture: "spell:long-than-nguyet-quang" },
  { id: "long-than-kiem-vuong", name: "Kiếm vương long thần hiệu", gems: 1, effect: "Siêu tốc 1 mana\nBan nội tại: xoá bỏ tất cả phòng ngự của quái thú bị long thần tấn công.\nVà nếu đòn đánh tay hạ gục nó, sát thương dư gây thẳng lên người chơi đối thủ.\n+1 công đến hết đòn đánh tiếp theo.", picture: "spell:long-than-kiem-vuong" },
  { id: "long-than-huy-su", name: "Huy sư long thần hoàn", gems: 1, effect: "Ban keyword đòn đánh phép cho long thần và tăng 4 thủ đến đòn đánh tiếp theo.", picture: "spell:long-than-huy-su" },
];

/** Cổng không gian GX-01 (chủ game 07/12): lá môi trường ngoài bộ, tự lên sân khi bộ bài là "Bộ bài độc nhất" (mỗi lá 1 bản). Chữ = chữ chủ game (số lần khoá 5 sửa thành 3 theo lời chủ game). Không vào kho, gói, album, bộ bài. */
export const GATE_CARD = "cong-khong-gian-gx-01";
const GATE_SPELLS: SpellCard[] = [
  {
    id: GATE_CARD,
    name: "Cổng không gian GX-01",
    gems: 0,
    effect: "Tự đưa lên sân, khi bộ bài của bạn là \"Bộ bài độc nhất\",\nMở cổng: Mỗi cuối lượt sẽ bỏ hết bài trên tay về xấp bài, rút ra đúng số đó.\nKhoá không gian L-03: Bạn được dùng tối đa 3 lần khoá trong trận, để giữ lá bài trên tay mà không đưa về cổng.",
    env: true,
    picture: "spell:cong-khong-gian-gx-01",
  },
  // Cổng dung hợp (chủ game 21/12): lá môi trường ngoài bộ như GX-01, tự lên sân khi bộ bài là "Bộ bài dung hợp" (duel.ts
  // `fusionDeck`), song song với GX-01 / lá môi trường khác (`Player.fuseGate`). Chữ = chữ chủ game.
  {
    id: "cong-dung-hop",
    name: "Cổng dung hợp",
    gems: 0,
    effect: "Tự đưa lên sân, khi bộ bài của bạn là \"Bộ bài dung hợp\",\nMở cổng: Mỗi lượt, bạn được phép tiêu hao 1 mana, để chọn 1 lá bài nguyên liệu dung hợp ở trên tay hoặc trên sân, sau đó rút 1 lá bài nguyên liệu cùng nhóm lên tay.\nTrở về: Khi các lá bài nguyên liệu và bài dung hợp hy sinh, nó được trả về bộ bài dưới dạng các lá bài nguyên liệu mà không đi vào mộ.\nMỗi khi bạn dung hợp và triệu hồi thành công, với mỗi bậc dung hợp bạn được rút 1 lá bài.\nLưu ý:\nBộ bài dung hợp, là bộ bài có ít nhất 5 quái thú hợp nhất trở lên.",
    env: true,
    picture: "spell:cong-dung-hop",
  },
];
/** Cổng dung hợp (chủ game 21/12). */
export const FUSE_GATE_CARD = "cong-dung-hop";

/**
 * Chữ lá phép không in dòng tốc độ + số mana ("Phép chậm 0 mana", "Siêu tốc 1 mana"…): lá đã có màu viền và ô mana
 * (chủ game: "bỏ phần mô tả tốc độ và số mana trên lá phép"). Chữ chủ game gửi kèm dòng đầu đó thì bỏ ở đây, lá mới cũng vậy.
 */
export function stripSpeedHead(effect: string | undefined): string {
  return (effect ?? "").replace(/^\s*[^\n]{0,40}?\b\d+\s*mana\.?[ \t]*(?:\r?\n)+/i, "");
}
for (const card of [...SPELLS, ...WILE_SPELLS, ...DRAGON_SPELLS, ...GATE_SPELLS]) card.effect = stripSpeedHead(card.effect);

/** Ngàn đao (chủ game 07/12): lá ngoài bộ, do Phù Thuỷ Áo Đen tạo, chỉ nó dùng. Cách tạo chủ game sẽ gửi sau. Chữ = chữ chủ game. */
export const KNIFE_CARD = "ngan-dao";
export const WAVE_CARD = "song-ma-phap-lan-toa";
const KNIFE_SPELLS: SpellCard[] = [
  { id: KNIFE_CARD, name: "Ngàn lưỡi dao", gems: 1, effect: "Phép chậm 1 mana\nGây 6 sát thương chuẩn lên 1 quái thú", picture: "spell:ngan-dao" },
  // Hắc thuật công kích (chủ game 12/12): do Hắc pháp sư tạo, ngoài bộ; không còn Phù Thuỷ Áo Đen thì tự xé. Chữ = chữ chủ game.
  { id: "hac-thuat-cong-kich", name: "Hắc thuật công kích", gems: 1, effect: "Siêu tốc 1 mana\nChọn phù thủy áo đen, khắc ấn chú lên 1 kẻ địch và dùng quả cầu bóng tối lên đúng mục tiêu đó.\n\nLưu ý: Lá này được dùng như 1 hành động của phù thủy áo đen trong lượt này.", picture: "spell:hac-thuat-cong-kich" },
  // Linh hồn bất diệt (chủ game 11/12): y hệt Trái tim của thiên sứ (1 mana, mọi quái); do Hắc pháp sư tạo. Chữ = chữ chủ game duyệt.
  // Sóng ma pháp lan tỏa (chủ game 12/12): lá ngoài bộ do Hắc pháp sư tạo, phép chậm 1 mana. Chữ = chữ chủ game (bỏ dòng tốc độ, sửa "50% công" thành "50% sát thương của Quả cầu bóng tối" theo lời chủ game).
  { id: WAVE_CARD, name: "Sóng ma pháp lan tỏa", gems: 1, effect: "Thả thêm 2 dấu ấn hắc thuật.\nChọn 1 Phù Thuỷ Áo Đen trên sân và kích hoạt. Gây sát thương phép toàn sân địch bằng 50% sát thương của Quả cầu bóng tối.\nLưu ý: Phù Thuỷ Áo Đen xem đây như 1 hành động, và không thể tấn công trong lượt này.", picture: "spell:song-ma-phap-lan-toa" },
  { id: "linh-hon-bat-diet", name: "Linh hồn bất diệt", gems: 1, effect: "Siêu tốc 1 mana\nGiải trừ mọi khống chế và trạng thái bất lợi, hồi đầy máu cho mục tiêu.\nNếu mục tiêu đang bị nhắm đến, ban khả năng \"Bất khả xâm phạm\" cho nó, đến khi kết thúc hàng chờ.", picture: "spell:linh-hon-bat-diet" },
];
for (const card of KNIFE_SPELLS) card.effect = stripSpeedHead(card.effect);

/** Hắc thuật ma trận (chủ game 08/12): lá ngoài bộ, do Hắc pháp sư của Phù Thuỷ Áo Đen tạo. Chữ = chữ chủ game. */
export const HEX_CARD = "hac-thuat-ma-tran";
const HEX_SPELLS: SpellCard[] = [
  { id: HEX_CARD, name: "Hắc thuật ma trận", gems: 1, effect: "Phép ngoài giao tranh 1 mana\nChọn 1 ma pháp lên tay. Đồng thời xoá 1 lá bài mạnh nhất trên tay đối thủ.\n\nLưu ý: Chọn 1 trong tối đa 6 phép lấy ngẫu nhiên trong bộ.\nLá mạnh nhất có thể cả phép hoặc quái.", picture: "spell:hac-thuat-ma-tran" },
];
for (const card of HEX_SPELLS) card.effect = stripSpeedHead(card.effect);

/**
 * Vó ngựa huỷ diệt (chủ game 08/12): lá ngoài bộ do Hắc ám kỵ sĩ Gaia tạo trên tay mỗi lượt chung (siêu tốc 0 mana; tạo
 * ở lượt đối thủ thì 1 mana), hạ được kẻ địch thì tạo thêm 1 lá (phản ứng 1 mana, không dùng ngay thì mất). Chữ = chữ chủ game.
 */
export const HOOF_CARD = "vo-ngua-huy-diet";
/** Lá Vó ngựa tạo sau khi hạ được kẻ địch (chủ game 11/12): phản ứng 1 mana, chữ và cách dùng y như lá siêu tốc, chỉ khác tốc độ. */
export const HOOF_FAST = "vo-ngua-huy-diet-phan-ung";
export function isHoof(id: string | null | undefined): boolean {
  return id === HOOF_CARD || id === HOOF_FAST;
}
const HOOF_BASE: SpellCard = { id: HOOF_CARD, name: "Vó ngựa huỷ diệt", gems: 0, effect: "Tấn công thần tốc 1 kẻ địch, nếu hạ được nó, duy trì tiếp công hiện tại cho đòn đânh kế trong lượt và tạo trên tay 1 lá Vó ngựa huỷ diệt.", picture: "spell:vo-ngua-huy-diet" };
const HOOF_SPELLS: SpellCard[] = [HOOF_BASE, { ...HOOF_BASE, id: HOOF_FAST }];

export const SPELL_FORMS: SpellCard[] = [{ ...SPELLS.find((card) => card.id === SPRING)!, id: SPRING_WORN }, { ...SPELLS.find((card) => card.id === TOME)!, id: TOME_WORN }, { ...SPELLS.find((card) => card.id === MULTI_CARD)!, id: MULTI_WORN, gems: 2 }, ...WILE_SPELLS, ...DRAGON_SPELLS, ...GATE_SPELLS, ...KNIFE_SPELLS, ...HEX_SPELLS, ...HOOF_SPELLS];

/** Cards shown in the collection but not yet playable (rules not built): out of packs, out of decks. */
/** Lá đã có luật nhưng chưa có tranh/giao diện: chưa vào gói, kho, album. Bảo hộ (chủ game 28/11): chờ tranh + hiệu ứng khiên phép. */
export const WAITING_CARDS: ReadonlySet<string> = new Set<string>([
  // Lá môi trường tạm ẩn (chủ game 03/12): chưa hoàn thiện, làm sau. Gỡ dòng này để bật lại.
  "bien-sau", "thao-nguyen", "dat-da", "nui", "rung-ram", "bong-toi", "cu-dia-may-moc", "thanh-dia-thien-su", "nui-dung-nham",
  // Nữ chúa điểu nhân + hoàn mỹ ẩn (chủ game 06/12, thang sao mới): sẽ làm lại dạng tiến hoá khác. Gỡ dòng này để bật lại.
  "nu-chua-dieu-nhan", "nu-chua-dieu-nhan-hoan-my",
]);

const monsterById = new Map([...MONSTERS, ...FORMS].map((card) => [card.id, card]));
const spellById = new Map([...SPELLS, ...SPELL_FORMS].map((card) => [card.id, card]));

export function monsterCard(id: string): MonsterCard | undefined {
  const card = monsterById.get(id);
  return card ? applyMonster(card) : undefined;
}

/**
 * Quái token thuần tuý (chủ game 19/12, ĐÃ CHỐT): là quái KHÔNG CÓ SAO (không có trường `stars`): Mũ (cả mũ của Mũ ảo
 * thuật, không có lá trong catalog), Tế lễ của ác quỷ, Chân kén, linh hồn của Đánh cắp linh hồn (`wraith`). Quái thật do
 * skill tạo ra (Hộ vệ đá, Sói con, Kén ngài) và bản sao Kuriboh vẫn có sao. Nhận mã lá, lá quái hoặc quái trên sân.
 */
export function isToken(unit: string | Pick<MonsterCard, "stars"> | { cardId: string; wraith?: unknown }): boolean {
  if (typeof unit === "string") return isToken(monsterCard(unit) ?? {});
  if ("cardId" in unit) return Boolean(unit.wraith) || isToken(unit.cardId);
  return !unit.stars;
}

/** Số sao của lá quái; quái token (không sao) tính 0 cho các phép so/cộng sao. */
export function starsOf(card: Pick<MonsterCard, "stars"> | null | undefined): number {
  return card?.stars ?? 0;
}

export function isStill(id: string): boolean {
  return Boolean(monsterCard(id)?.still);
}

export function spellCard(id: string): SpellCard | undefined {
  const card = spellById.get(id);
  return card ? applySpell(card) : undefined;
}

export function isWarrior(name: string): boolean {
  return /kiếm sĩ|chiến binh|chiến sĩ/i.test(name);
}

const ART_REV = "61";

export function librarySrc(picture: string): string {
  if (picture.startsWith("spell:")) return `/art/spells/${picture.slice(6)}.webp?v=${ART_REV}`;
  if (picture.startsWith("monster:")) return `/art/${picture.slice(8)}.webp?v=${ART_REV}`;
  return "";
}

export function spellSrc(id: string): string {
  const picture = spellCard(id)?.picture;
  if (picture) {
    const src = librarySrc(picture);
    if (src) return src;
  }
  return `/art/spells/${id}.webp?v=${ART_REV}`;
}

export function artSrc(id: string, level = 1): string {
  // Avatar người chơi (chủ game 30/11): "avatar:<tên>" đứng chỗ ảnh bìa để mọi nơi hiện ảnh đại diện đều tự dùng.
  // Đối thủ máy (chủ game 02/12): "avatar:rival-<tên>" là ảnh trong public/ui/avatar/rival.
  if (id.startsWith("avatar:rival-")) return `/ui/avatar/rival/${id.slice(13).replace(/[^a-z0-9-]/g, "")}.webp`;
  if (id.startsWith("avatar:")) return `/ui/avatar/player/${id.slice(7).replace(/[^a-z0-9-]/g, "")}.webp`;
  const card = monsterCard(id);
  if (card?.picture) {
    const src = librarySrc(card.picture);
    if (src) return src;
  }
  if (id === "mu") return `/art/mu.webp?v=${ART_REV}`;
  if (id === "te-giac-be-con" && level >= 3) return `/art/te-giac-3.webp?v=${ART_REV}`;
  if (id === "te-giac-be-con" && level === 2) return `/art/te-giac-2.webp?v=${ART_REV}`;
  if (!card?.art) return card ? "" : `/art/tho-den.webp?v=${ART_REV}`;
  const file = card.art.endsWith(".webp") ? card.art : `${card.art}.webp`;
  return `/art/${file}?v=${ART_REV}`;
}

export const DECK_SIZE = 36;
/** Luật bộ bài (chủ game 28/10; 29/11: bỏ mức tối thiểu 13 quái; 04/12: 24 đến 36 lá): quái và phép đều không bắt buộc số lá riêng. */
export const DECK_MIN = 24;
export const MIN_MONSTERS = 0;
export const MIN_SPELLS = 0;

/**
 * Bản tối đa của một lá trong một bộ (chủ game 08/11): quái 1 sao 3 bản, quái 2 sao 2 bản, phép 0 mana 3 bản (đổi 21/12: 1 mana 2 bản, 2 mana trở lên 1 bản),
 * mọi lá khác 1 bản. Dạng ngoài bộ (tiến hoá, dung hợp) không bỏ vào bộ: 0. Lá môi trường vẫn chỉ 1 lá mỗi bộ.
 */
export function copyCap(id: string): number {
  if (FORMS.some((card) => card.id === id) || SPELL_FORMS.some((card) => card.id === id)) return 0;
  const monster = monsterCard(id);
  if (monster) return starsOf(monster) <= 1 ? 3 : starsOf(monster) <= 3 ? 2 : 1;
  const spell = spellCard(id);
  if (!spell) return 0;
  if (spell.env) return 1;
  // Chủ game 21/12: phép 0 mana tối đa 3 bản, 1 mana 2 bản, từ 2 mana trở lên 1 bản.
  return spell.gems === 0 ? 3 : spell.gems === 1 ? 2 : 1;
}

export function deckLegal(monsterCount: number, spellCount: number): boolean {
  const total = monsterCount + spellCount;
  return monsterCount >= MIN_MONSTERS && spellCount >= MIN_SPELLS && total >= DECK_MIN && total <= DECK_SIZE;
}

/** Bộ bài Khởi đầu (chủ game 22/10): the only deck a new player has, made of FAKE cards (see FAKE_MONSTERS). */
/** Bộ khởi đầu của người chơi = bộ Fusion (chủ game 04/12). */
export const DEFAULT_DECK = {
  monsters: [...TRIAL_DECKS[0].monsters],
  spells: [...TRIAL_DECKS[0].spells],
};
export const STARTER_NAME = "Bộ bài Khởi đầu";

/**
 * Lá fake (chủ game 22/10): the starter deck's cards are weaker copies until the real card is owned (from a pack, a
 * gift or bought with stars). What each loses: attack, defence (thủ), magic defence (kháng phép), health, and for
 * Phù thuỷ tí hơn the damage of its one skill. Every fake spell costs 1 mana more.
 */
export type FakeCut = { atk?: number; def?: number; mdef?: number; hp?: number; skill?: number };
export const FAKE_MONSTERS: Record<string, FakeCut> = {
  "chien-binh-rong": { atk: 1, def: 1, mdef: 1 },
  "hiep-si-cua-vua": { atk: 1, def: 1, hp: 2 },
  kazura: { atk: 2, hp: 1 },
  kizuran: { hp: 3 },
  "rong-phun-hoa-cau": { atk: 2, def: 1, hp: 2 },
  "khung-long-vay-kiem": { def: 1, hp: 2 },
  "khong-lo-mot-mat": { atk: 1, def: 1 },
  "phu-thuy-ti-hon": { hp: 1, skill: 1 },
  "rong-con": { hp: 1, mdef: 1 },
  "quai-thu-thien-su": { hp: 2 },
  "tho-den-tinh-nghich": { atk: 1, hp: 1 },
  "hoa-an-thit-nguoi": { def: 1, hp: 1 },
  "may-chem": { atk: 1, mdef: 1, hp: 2 },
};
export const FAKE_SPELLS = new Set(DEFAULT_DECK.spells);

/** The same monster as its fake: lower stats, never below 0 (health never below 1). */
export function fakeMonsterCard(card: MonsterCard): MonsterCard {
  const cut = FAKE_MONSTERS[card.id];
  if (!cut) return card;
  return {
    ...card,
    atk: Math.max(0, card.atk - (cut.atk ?? 0)),
    def: Math.max(0, card.def - (cut.def ?? 0)),
    mdef: Math.max(0, card.mdef - (cut.mdef ?? 0)),
    hp: Math.max(1, card.hp - (cut.hp ?? 0)),
  };
}

