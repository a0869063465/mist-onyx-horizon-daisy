/**
 * Thư (chủ game 31/10): letters and news from the game to every player, written by hand by the owner. To send one,
 * add it at the BOTTOM of MAILS: the player gets it the next time the game opens (and its days of life count from then).
 * Four tabs as in LoR: Thư, Báo vi phạm, Thư quà, Tin tức. Gifts are the owner's to set; none is made up here.
 */
/**
 * `deck` (chủ game 02/12): một bộ dựng sẵn của GIFT_DECKS, có hạn `days` ngày tính từ lúc bấm nhận thư. Nhận thì lá còn
 * thiếu thành bản mượn (rentals.ts) hết hạn cùng lúc, và bộ bài đó được thêm sẵn vào mục Deck.
 */
export type Gift = { kind: "stars"; n: number } | { kind: "card"; id: string } | { kind: "deck"; id: string; days: number };

export type MailKind = "mail" | "warn" | "gift" | "news";

/**
 * News: một khối giới thiệu lá trong bài (ảnh lá, tên in màu, 1 câu mở, rồi chữ chi tiết mức 3 của đúng các skill nêu).
 * `card` = id lá (ảnh), `name` = tên lá như trong game (khớp `card-tags`), `skills` = tên skill lấy chữ mức 3.
 */
export type NewsBlock = {
  card: string;
  name: string;
  type: "monster" | "spell";
  tagline: string;
  /** Không ghi `skills` và `lines` thì bài tự lấy chữ chi tiết của lá (mức 3, thiếu thì chữ lá). */
  skills?: string[];
  lines?: string[];
  notes?: string[];
  noArt?: boolean;
  /** Nhãn nhỏ cạnh tên lá ("DUNG HỢP", "THẦN 8★"). */
  badge?: string;
  /** Khối này mở đầu một nhóm: băng tiêu đề màu `hue`, kèm ảnh các lá trong nhóm; các khối sau lấy màu này tới nhóm kế. */
  section?: { title: string; sub: string; hue: string; cards?: string[] };
};

export type Mail = {
  /** Never changes or repeats: it tells the phone the letter was got already. */
  id: string;
  from: string;
  title: string;
  body: string;
  /** The tab it belongs to; left out, a letter with a gift is a gift letter and the rest are plain letters. */
  kind?: MailKind;
  gifts?: Gift[];
  /** Days the letter stays after the player got it; 30 if left out. News never goes. */
  days?: number;
  /** News: the card whose picture heads the post (khong-lo-mot-mat if left out). */
  cover?: string;
  /** News: the day of the post, "2026-10-31"; shown instead of the day it was got. */
  date?: string;
  /** News: "new" (MỚI ĐÂY) or "update" (THÔNG TIN BẢN CẬP NHẬT), for the News page. */
  tag?: "new" | "update";
  /** News: đoạn mở đầu đứng trên các khối lá. Có `blocks` thì trang đọc bài dùng `intro` + khối thay cho `body`. */
  intro?: string;
  blocks?: NewsBlock[];
  /** News: dòng nhỏ trên tiêu đề ("BẢN B.0.1 · BATTLE CITY · PHẦN 1/4"). */
  kicker?: string;
  /** News: đoạn cuối (các thay đổi nhỏ, quà). */
  outro?: string;
};

export const MAIL_DAYS = 30;
export const MAIL_FROM = "Clash of the Beasts";

export const MAILS: Mail[] = [
  {
    id: "chao-mung",
    from: MAIL_FROM,
    title: "Chào mừng đến Clash of the Beasts",
    body: "Chào mừng bạn đến với Clash of the Beasts! Hãy chọn một bộ bài, bước vào sân đấu và cho mọi người thấy quái thú của bạn mạnh đến đâu. Hộp thư này sẽ báo cho bạn mọi tin mới và quà từ chúng tôi.",
  },
  {
    id: "ban-dau-moi",
    from: MAIL_FROM,
    title: "Bàn đấu mới và menu mới",
    body: "Bàn đấu đã được làm mới, nút OK có icon mới và menu chính có thêm Hộp thư, Cửa hàng, Bộ sưu tập. Chúc bạn chơi vui!",
  },
  {
    id: "tin-ban-dau-moi",
    from: MAIL_FROM,
    kind: "news",
    tag: "update",
    date: "2026-10-31",
    cover: "rong-con",
    title: "Bàn đấu mới và nút OK mới",
    body: "Bàn đấu được làm mới hoàn toàn với sân đỏ và xanh, giữa sân là nền đá có vạch vàng. Nút OK có ba mặt mới: dấu tick khi xác nhận, mũi tên khi chuyển quyền và đồng hồ cát khi hết vòng.",
  },
  {
    id: "tin-hop-thu",
    from: MAIL_FROM,
    kind: "news",
    tag: "new",
    date: "2026-10-31",
    cover: "khong-lo-mot-mat",
    title: "Hộp thư đã mở cửa",
    body: "Hộp thư có bốn tab: Thư, Báo vi phạm, Thư quà và Tin tức. Quà trong thư được nhận một lần, thư hết hạn sau 30 ngày kể từ lúc bạn nhận được.",
  },
  {
    id: "qua-fusion-200-sao",
    from: MAIL_FROM,
    title: "Quà tặng 200 sao",
    body: "Cảm ơn bạn đã cùng Clash of the Beasts đi đến hôm nay! Tuần này game có thêm dung hợp Khổng lồ, Phù thuỷ và Chiến binh cưỡi rồng, cùng bộ bài Fusion cho thuê để bạn thử ngay. Chúng tôi gửi bạn 200 sao để mở thêm gói bài. Hãy nhận quà và chúc bạn chiến thắng!",
    gifts: [{ kind: "stars", n: 200 }],
  },
  {
    id: "qua-bo-long-than-fusion",
    from: MAIL_FROM,
    title: "Quà tặng bộ Long thần và bộ Fusion",
    body: "Wataru và Panik đã có mặt trên sân đấu với bộ Long thần và bộ Fusion. Chúng tôi tặng bạn cả hai bộ bài này trong 30 ngày, tính từ lúc bạn nhận quà. Nhận xong, hai bộ bài có sẵn trong mục Deck để bạn vào trận ngay. Chúc bạn chiến thắng!",
    gifts: [
      { kind: "deck", id: "long-than", days: 30 },
      { kind: "deck", id: "fusion", days: 30 },
    ],
  },
  {
    id: "qua-bo-yami-yugi-1",
    from: MAIL_FROM,
    title: "Quà tặng bộ Yami Yugi 1",
    body: "Chúng tôi tặng bạn bộ bài Yami Yugi 1 trong 30 ngày, tính từ lúc bạn nhận quà. Nhận xong, bộ bài có sẵn trong mục Deck để bạn vào trận ngay. Chúc bạn chiến thắng!",
    gifts: [{ kind: "deck", id: "yami-yugi-1", days: 30 }],
  },
  {
    id: "tin-ban-b-0-1",
    from: MAIL_FROM,
    kind: "news",
    tag: "update",
    date: "2026-12-15",
    cover: "duc-than-long-ra",
    intro: "Battle City là giải đấu mà Yami Yugi bước vào với bộ bài đổi qua từng vòng. Ở vòng loại và tứ kết, cậu dùng các Chiến binh nam châm cùng dàn phù thuỷ. Sang bán kết và chung kết, bộ bài xoay quanh ba thần Ai Cập là Slifer, Obelisk và Winged Dragon of Ra. Bản B.0.1 đưa tinh thần đó vào Clash of the Beasts: game có quái thần 8 sao đầu tiên, và dàn phù thuỷ có thêm một học trò mới.",
    blocks: [
      {
        card: "duc-than-long-ra",
        name: "Dực Thần Long Ra",
        type: "monster",
        tagline: "Quái 8 sao đầu tiên của game. Muốn gọi thần ra sân, bạn phải hiến tế đúng 4 quái thú.",
        skills: ["Ảo thần", "Hiến tế tăng cường", "Hợp nhất sinh mệnh", "Phượng hoàng bất tử"],
      },
      {
        card: "nu-phu-thuy-bong-dem",
        name: "Nữ Phù Thuỷ Bóng Đêm",
        type: "monster",
        tagline: "Học trò của Phù Thuỷ Áo Đen, bắt chước từng đòn của thầy.",
        skills: ["Hắc thuật sư tập sự", "Ấn chú hắc thuật", "Quả cầu bóng đêm", "Học trò"],
      },
      {
        card: "vua-huyen-thu-gazelle",
        name: "Vua huyễn thú Gazelle",
        type: "monster",
        tagline: "Né đòn bằng 1 mana, rồi đánh trả quái thú địch mạnh nhất.",
        skills: ["Băng rừng"],
      },
      {
        card: "ac-quy-gilfer",
        name: "Ác quỷ Gilfer",
        type: "monster",
        tagline: "Chết đi vẫn để lại lời nguyền ám một kẻ địch.",
        lines: [
          "{skname|Quỷ ám}: Khi ta {blood|bị tiêu diệt}, {act|chọn} {foe|1 kẻ địch}, ta sẽ {act|ám} {foe|kẻ đó} {turn|vĩnh viễn}.",
          "{turn|Cuối mỗi lượt}, {act|giảm} {skill|1 sát thương} do nó gây ra.",
          "Nếu ở {foe|lượt của đối thủ}, mà {mon|quái thú} đó {mute|không gây được bất kỳ sát thương nào}, nó sẽ {blood|bị tiêu diệt}.",
        ],
      },
      {
        card: "kiem-si-diet-rong",
        name: "Kiếm sĩ diệt rồng",
        type: "monster",
        tagline: "Mỗi đòn đều rút kiếm, gặp rồng thì mạnh gấp đôi.",
        skills: ["Rút kiếm", "Diệt rồng"],
      },
      {
        card: "ma-phap-nhan-doi",
        name: "Ma pháp nhân đôi",
        type: "spell",
        tagline: "Skill hoặc phép kế tiếp được chạy thêm một lần nữa.",
        lines: [
          "Sau khi {act|thi triển} {skill|skill} hoặc {spell|phép} kế tiếp thành công sẽ cho phép {act|thi triển} nó {turn|thêm 1 lần nữa}, nếu được phép.",
          "Không thì {act|rút} 1 lá bài.",
        ],
      },
      {
        card: "trao-doi",
        name: "Trao đổi",
        type: "spell",
        tagline: "Hai bên lộ bài trên tay và lấy của nhau mỗi người một lá.",
        lines: [
          "Cả 2 bên {act|lộ diện} {place|tất cả lá trên tay}.",
          "Mỗi bên {act|chọn lấy} 1 lá bài {place|trên tay} đối phương.",
          "Sau đó {ally|bạn} {act|rút} 1 lá bài.",
        ],
      },
      {
        card: "ma-thuat-da-chieu",
        name: "Ma thuật đa chiều",
        type: "spell",
        tagline: "Gọi phù thuỷ từ bộ bài, rồi đảo ngược cả đòn đánh nhắm vào nó.",
        lines: [
          "{place|Ngoài giao tranh} {mana|1 mana}",
          "Lần 1: tự {act|lộ diện} bản thân, {act|rút} 1 lá {mon|phù thủy} yếu nhất {place|trong bộ bài}.",
          "{act|Phản ứng} {mana|2 mana}",
          "Lần 2: khi {mon|phù thủy} đó {act|bị nhắm đến} {place|trên sân}.",
          "{act|Kích hoạt} để {act|huỷ đòn}, {act|hiến tế} 1 quái thú {place|trên tay hoặc sân}, để {blood|tiêu diệt} {foe|quái thú tấn công}, {act|giảm} 1 sao của {mon|phù thủy} mạnh nhất {place|trong bộ bài}, và {act|rút} nó {place|lên tay}.",
        ],
        notes: ["Nếu đã có, {act|tăng} {mana|mana mộ} thêm 3."],
      },
    ],
    outro: "Ngoài ra, Hắc pháp sư của Phù Thuỷ Áo Đen không còn ngẫu nhiên: bạn chọn từng lá trong 3 lá phép hắc thuật. Quả cầu bóng tối bắt chủ của quái trúng đòn chịu đúng số sát thương quái gánh sau khi trừ thủ phép. Lá trên tay hiện đúng số sao triệu hồi đã giảm, và hồ sơ của bạn có nút sao chép 3 ván Vs Máy gần nhất. Quà tri ân: bộ bài Yami Yugi 2: Battle City sẽ được tặng sau trong thư riêng.",
    title: "Bản B.0.1: Dực Thần Long Ra và học trò của Phù Thuỷ Áo Đen",
    body: "Bản B.0.1 mang tới năm quái thú mới. Nổi bật nhất là Dực Thần Long Ra, quái 8 sao đầu tiên: bạn hiến tế đúng 4 quái thú trên sân để gọi nó ra, và nó nhận 50% chỉ số của các vật tế. Nhờ nội tại Ảo thần, phép sát thương và mọi đòn tiêu diệt đều vô dụng với Ra, đối thủ cũng không đẩy được nó khỏi sân. Phượng hoàng bất tử của Ra tốn 4 mana và thiêu sạch quái thú bên địch. Từ bản này, quái 7 sao và 8 sao chỉ lên sân bằng cách triệu hồi riêng của nó hoặc dung hợp.\n\nPhù Thuỷ Áo Đen có học trò là Nữ Phù Thuỷ Bóng Đêm. Cô dùng Hắc thuật sư tập sự để chọn 1 trong 3 lá phép hắc thuật mỗi lượt, khắc ấn bằng Ấn chú hắc thuật, bắn Quả cầu bóng đêm không tốn mana, và nhờ Học trò mà làm theo từng đòn của thầy. Hắc pháp sư của Phù Thuỷ Áo Đen cũng hết ngẫu nhiên: bạn chọn từng lá trong 3 lá phép hắc thuật. Quả cầu bóng tối giờ bắt chủ của quái trúng đòn chịu đúng số sát thương quái gánh sau khi trừ thủ phép.\n\nBa quái còn lại: Vua huyễn thú Gazelle tiêu hao 1 mana để né đòn rồi đánh quái thú địch mạnh nhất. Ác quỷ Gilfer khi bị tiêu diệt ám vĩnh viễn 1 kẻ địch bằng Quỷ ám. Kiếm sĩ diệt rồng hồi máu và tăng công mỗi lần ra đòn, gặp rồng thì Rút kiếm mạnh gấp đôi.\n\nVề phép có Ma pháp nhân đôi cho skill hoặc phép kế tiếp chạy thêm 1 lần, Trao đổi cho hai bên lấy bài trên tay nhau, và Ma thuật đa chiều để gọi phù thủy từ bộ bài. Lá trên tay giờ hiện đúng số sao triệu hồi đã giảm. Hồ sơ của bạn có thêm nút sao chép 3 ván Vs Máy gần nhất.",
  },
];
