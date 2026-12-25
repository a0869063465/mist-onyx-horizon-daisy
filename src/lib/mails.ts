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
  /** Thư hướng dẫn luật chơi: trang đọc thư dựng nội dung màu + hình (`guide-mail.tsx`) thay cho `body`. */
  guide?: "san" | "mana" | "giao-tranh" | "doc-nhat";
  /** Giữ vĩnh viễn: không hết hạn, không xoá được. */
  keep?: boolean;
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
    id: "tin-battle-city-4",
    from: MAIL_FROM,
    kind: "news",
    tag: "update",
    date: "2026-12-17",
    cover: "ky-si-bong-toi",
    kicker: "BẢN B.0.1 · BATTLE CITY · PHẦN 4/4",
    title: "Bản B.0.1, phần 4/4: Những lá cùng đợt",
    body: "Phần cuối gom những lá ra mắt cùng thời gian với bộ Battle City nhưng không thuộc nhóm nào ở ba phần trước: năm quái thú mới với Hắc ám kỵ sĩ Gaia dẫn đầu, và bảy lá phép như Màn che phù thuỷ, Ống ma pháp, Thay đổi trái tim, Mượn xác hoàn hồn.",
    intro: "Phần cuối gom những lá ra mắt cùng thời gian với bộ Battle City nhưng không thuộc nhóm nào ở ba phần trước: năm quái thú mới với Hắc ám kỵ sĩ Gaia dẫn đầu, và bảy lá phép như Màn che phù thuỷ, Ống ma pháp, Thay đổi trái tim, Mượn xác hoàn hồn.",
    blocks: [
      {
        "card": "ky-si-bong-toi",
        "name": "Hắc ám kỵ sĩ Gaia",
        "type": "monster",
        "tagline": "Không tấn công thường mà đánh bằng lá Vó ngựa huỷ diệt tạo ra mỗi lượt. Thương xuyên phá bỏ hết thủ của địch.",
        "section": {
          "title": "Quái thú cùng đợt",
          "sub": "Năm quái thú ra mắt cùng thời gian với bộ Battle City, mỗi con một cách chơi riêng.",
          "hue": "#e3c27a",
          "cards": [
            "ky-si-bong-toi",
            "than-gio",
            "vua-suong-mu",
            "mam-non-thanh-tinh",
            "slime-hoi-sinh"
          ]
        }
      },
      {
        "card": "than-gio",
        "name": "Thần gió",
        "type": "monster",
        "tagline": "Nổi gió: thổi một quái thú hoặc một tường thành về bộ bài của đối thủ."
      },
      {
        "card": "vua-suong-mu",
        "name": "Vua sương mù",
        "type": "monster",
        "tagline": "Phủ sương mù: đổi một đồng minh trên sân với một lá có máu gần bằng trong bộ bài, lá mới vào sân ở trạng thái úp."
      },
      {
        "card": "mam-non-thanh-tinh",
        "name": "Mầm non thành tinh",
        "type": "monster",
        "tagline": "Con mồi: mỗi quái thú đồng minh triệu hồi sau sẽ ra đòn lên nó để bạn hồi 1 mana và rút 1 lá bài."
      },
      {
        "card": "slime-hoi-sinh",
        "name": "Slime hồi sinh",
        "type": "monster",
        "tagline": "Thế mạng: chặn thay cho bất kỳ mục tiêu nào, hồi sinh sau khi chết nhưng bạn phải trả mana để duy trì."
      },
      {
        "card": "man-che-phu-thuy",
        "name": "Màn che phù thuỷ",
        "type": "spell",
        "tagline": "Khi người chơi bị tấn công, triệu hồi Phù Thuỷ Áo Đen ra sân và lập tức đáp trả bằng quả cầu hắc thuật.",
        "section": {
          "title": "Lá phép cùng đợt",
          "sub": "Bảy lá phép của đợt Battle City: che chắn, bẻ hướng, mượn xác, đảo vị trí.",
          "hue": "#ff4f93",
          "cards": [
            "man-che-phu-thuy",
            "ong-ma-phap",
            "guong-ky-uc",
            "thay-doi-trai-tim",
            "muon-xac-hoan-hon",
            "hop-ma-thuat",
            "bi-kip-ma-thuat"
          ]
        }
      },
      {
        "card": "ong-ma-phap",
        "name": "Ống ma pháp",
        "type": "spell",
        "tagline": "Đổi hướng skill sát thương đơn mục tiêu đang nhắm về sân bạn sang một mục tiêu phía đối phương."
      },
      {
        "card": "guong-ky-uc",
        "name": "Gương ký ức",
        "type": "spell",
        "tagline": "Tạo bản sao của một đồng minh đã hy sinh lên tay."
      },
      {
        "card": "thay-doi-trai-tim",
        "name": "Thay đổi trái tim",
        "type": "spell",
        "tagline": "Chọn 1 quái thú đồng minh và 1 kẻ địch từ 2 sao trở xuống, cấp lại đầy đủ hành động, 2 bên có quyền tùy ý sử dụng chúng đến hết lượt."
      },
      {
        "card": "muon-xac-hoan-hon",
        "name": "Mượn xác hoàn hồn",
        "type": "spell",
        "tagline": "Mượn máu của đồng minh vừa hy sinh để đưa một quái thú từ mộ trở về, nhưng quái đó không có phòng ngự."
      },
      {
        "card": "hop-ma-thuat",
        "name": "Tủ ma thuật tử thần",
        "type": "spell",
        "tagline": "Khi đồng minh bị đánh thường, hoán đổi vị trí của nó với một quái thú đối phương cho tới hết lượt."
      },
      {
        "card": "bi-kip-ma-thuat",
        "name": "Bí kíp ma thuật",
        "type": "spell",
        "tagline": "Tăng 3 sát thương phép cho skill kế tiếp của đồng minh, hạ được mục tiêu thì rút 1 lá."
      }
    ],
    outro: "Đó là toàn bộ bộ bài Yugi Battle City trong bản cập nhật này. Chúc bạn tìm ra những combo của riêng mình.",
  },
  {
    id: "tin-battle-city-3",
    from: MAIL_FROM,
    kind: "news",
    tag: "update",
    date: "2026-12-17",
    cover: "nha-ao-thuat-bong-toi",
    kicker: "BẢN B.0.1 · BATTLE CITY · PHẦN 3/4",
    title: "Bản B.0.1, phần 3/4: Dàn phù thuỷ và những thú huyền thoại",
    body: "Dàn phù thuỷ là gương mặt quen của Yami Yugi. Phần 3 gom nhóm Phù Thuỷ Áo Đen cùng Kiếm sĩ diệt rồng và quái dung hợp Siêu ma đạo kiếm sĩ, cô học trò Nữ Phù Thuỷ Bóng Đêm, nhóm thú huyền thoại Gazelle, Berfomet và Chimera, cùng các lá phép hắc thuật và lá Liên kết sức mạnh mới.",
    intro: "Dàn phù thuỷ là gương mặt quen của Yami Yugi. Phần 3 gom nhóm Phù Thuỷ Áo Đen cùng Kiếm sĩ diệt rồng và quái dung hợp Siêu ma đạo kiếm sĩ, cô học trò Nữ Phù Thuỷ Bóng Đêm, nhóm thú huyền thoại Gazelle, Berfomet và Chimera, cùng các lá phép hắc thuật và lá Liên kết sức mạnh mới.",
    blocks: [
      {
        "card": "nha-ao-thuat-bong-toi",
        "name": "Phù Thuỷ Áo Đen",
        "type": "monster",
        "tagline": "Mỗi lần bạn dùng phép, một ấn chú hắc thuật khắc lên quái mạnh nhất phe địch. Quái có ấn dính phép bóng tối sẽ gánh thêm sát thương.",
        "section": {
          "title": "Phù Thuỷ Áo Đen và kiếm sĩ",
          "sub": "Hắc thuật và thanh kiếm gặp nhau: Phù Thuỷ Áo Đen và Kiếm sĩ diệt rồng cùng dung hợp ra Siêu ma đạo kiếm sĩ.",
          "hue": "#9b5cff",
          "cards": [
            "nha-ao-thuat-bong-toi",
            "kiem-si-diet-rong",
            "sieu-ma-dao-kiem-si"
          ]
        }
      },
      {
        "card": "kiem-si-diet-rong",
        "name": "Kiếm sĩ diệt rồng",
        "type": "monster",
        "tagline": "Mỗi đòn đều rút kiếm hồi máu và tăng công, gặp rồng thì được gấp đôi."
      },
      {
        "card": "sieu-ma-dao-kiem-si",
        "name": "Siêu ma đạo kiếm sĩ",
        "type": "monster",
        "tagline": "Dung hợp Phù Thuỷ Áo Đen với Kiếm sĩ diệt rồng: vừa mang Kiếm sĩ, vừa mang Hắc thuật. Nó có quyền cướp lượt để trả đòn trước.",
        "badge": "DUNG HỢP"
      },
      {
        "card": "nu-phu-thuy-bong-dem",
        "name": "Nữ Phù Thuỷ Bóng Đêm",
        "type": "monster",
        "tagline": "Học trò của Phù Thuỷ Áo Đen, bắt chước từng đòn của thầy.",
        "badge": "NHÓM PHỤ",
        "section": {
          "title": "Nhóm phụ: học trò",
          "sub": "Một lá riêng thuộc nhóm Hắc pháp sư, cùng nhóm với Phù Thuỷ Áo Đen và Siêu ma đạo kiếm sĩ.",
          "hue": "#c084fc",
          "cards": [
            "nu-phu-thuy-bong-dem"
          ]
        }
      },
      {
        "card": "vua-huyen-thu-gazelle",
        "name": "Vua huyễn thú Gazelle",
        "type": "monster",
        "tagline": "Né đòn bằng 1 mana rồi đánh trả quái thú địch mạnh nhất.",
        "section": {
          "title": "Thú huyền thoại",
          "sub": "Gazelle và Berfomet dung hợp ra Chimera.",
          "hue": "#3ddc6a",
          "cards": [
            "vua-huyen-thu-gazelle",
            "berfomet",
            "chimera"
          ]
        }
      },
      {
        "card": "berfomet",
        "name": "Berfomet",
        "type": "monster",
        "tagline": "Cuồng nộ: phần phòng ngự bị trừ khi dính sát thương sẽ cộng thành công cho đòn kế tiếp."
      },
      {
        "card": "chimera",
        "name": "Chimera",
        "type": "monster",
        "tagline": "Dung hợp Gazelle với Berfomet. Hỗn thú dồn toàn bộ phòng ngự còn lại thành đòn đánh khi phát động tấn công.",
        "badge": "DUNG HỢP"
      },
      {
        "card": "linh-hon-bat-diet",
        "name": "Linh hồn bất diệt",
        "type": "spell",
        "tagline": "Giải trừ mọi trạng thái bất lợi và hồi đầy máu cho một quái thú đồng minh.",
        "section": {
          "title": "Phép hắc thuật",
          "sub": "Các lá do Hắc pháp sư tạo ra và những phép đi cùng nhóm phù thuỷ.",
          "hue": "#ff4f93",
          "cards": [
            "linh-hon-bat-diet",
            "hac-thuat-ma-tran",
            "song-ma-phap-lan-toa",
            "hac-thuat-cong-kich",
            "mu-ma-phap",
            "ma-thuat-da-chieu",
            "ma-phap-nhan-doi",
            "lien-ket-suc-manh"
          ]
        }
      },
      {
        "card": "hac-thuat-ma-tran",
        "name": "Hắc thuật ma trận",
        "type": "spell",
        "tagline": "Chọn 1 phép trong bộ bài lên tay, đồng thời xoá lá mạnh nhất trên tay đối thủ."
      },
      {
        "card": "song-ma-phap-lan-toa",
        "name": "Sóng ma pháp lan tỏa",
        "type": "spell",
        "tagline": "Phù Thuỷ Áo Đen thả thêm 2 ấn chú và gây sát thương phép lên toàn bộ quái thú địch."
      },
      {
        "card": "hac-thuat-cong-kich",
        "name": "Hắc thuật công kích",
        "type": "spell",
        "tagline": "Chọn Phù Thuỷ Áo Đen, khắc ấn lên một kẻ địch rồi dùng quả cầu bóng tối vào đúng mục tiêu đó."
      },
      {
        "card": "mu-ma-phap",
        "name": "Mũ ảo thuật",
        "type": "spell",
        "tagline": "Che sân của bạn bằng những chiếc mũ: đối phương chỉ thấy mũ, còn quái thật nằm bên dưới."
      },
      {
        "card": "ma-thuat-da-chieu",
        "name": "Ma thuật đa chiều",
        "type": "spell",
        "tagline": "Lần 1 rút phù thuỷ yếu nhất trong bộ bài. Lần 2 huỷ đòn tấn công vào phù thuỷ đó và tiêu diệt kẻ tấn công."
      },
      {
        "card": "ma-phap-nhan-doi",
        "name": "Ma pháp nhân đôi",
        "type": "spell",
        "tagline": "Skill hoặc phép kế tiếp của bạn được thi triển thêm một lần nữa."
      },
      {
        "card": "lien-ket-suc-manh",
        "name": "Liên kết sức mạnh",
        "type": "spell",
        "tagline": "Chọn 1 đồng minh có nhóm liên kết trên sân, rồi lấy lên tay 1 lá khác trong nhóm đó từ bộ bài."
      }
    ],
    outro: "Thay đổi đi kèm: Hắc pháp sư của Phù Thuỷ Áo Đen không còn tạo lá ngẫu nhiên, bạn chọn từng lá trong 3 lá phép hắc thuật. Lá Liên kết sức mạnh dùng được với mọi quái có nhóm liên kết trong kho: bấm icon 3 lá ở góc trên lá quái để xem nhóm của nó.",
  },
  {
    id: "tin-battle-city-2",
    from: MAIL_FROM,
    kind: "news",
    tag: "update",
    date: "2026-12-17",
    cover: "duc-than-long-ra",
    kicker: "BẢN B.0.1 · BATTLE CITY · PHẦN 2/4",
    title: "Bản B.0.1, phần 2/4: Ba vị thần Ai Cập",
    body: "Sang bán kết và chung kết, bộ bài của Battle City xoay quanh ba vị thần Ai Cập. Game có quái 8 sao đầu tiên: bạn hiến tế đúng 4 quái thú để gọi thần ra sân. Phần 2 giới thiệu Dực Thần Long Ra, Cự thần binh Obelisk, Thân rồng bầu trời Osiris, hai quái thú hỗ trợ và chín lá phép xoay quanh mộ, tay bài và những cái giá phải trả.",
    intro: "Sang bán kết và chung kết, bộ bài của Battle City xoay quanh ba vị thần Ai Cập. Game có quái 8 sao đầu tiên: bạn hiến tế đúng 4 quái thú để gọi thần ra sân. Phần 2 giới thiệu Dực Thần Long Ra, Cự thần binh Obelisk, Thân rồng bầu trời Osiris, hai quái thú hỗ trợ và chín lá phép xoay quanh mộ, tay bài và những cái giá phải trả.",
    blocks: [
      {
        "card": "duc-than-long-ra",
        "name": "Dực Thần Long Ra",
        "type": "monster",
        "tagline": "Muốn gọi thần ra sân, bạn phải hiến tế đúng 4 quái thú, và nó nhận một nửa chỉ số của các vật tế.",
        "badge": "THẦN 8★",
        "section": {
          "title": "Ba vị thần Ai Cập",
          "sub": "Ba quái 8 sao, ba cách gọi ra sân. Cả ba đều mang Ảo thần: phép sát thương và hiệu ứng trục xuất không có tác dụng với thần.",
          "hue": "#ffd43b",
          "cards": [
            "duc-than-long-ra",
            "cu-than-binh-obelisk",
            "than-rong-bau-troi-osiris"
          ]
        }
      },
      {
        "card": "cu-than-binh-obelisk",
        "name": "Cự thần binh Obelisk",
        "type": "monster",
        "tagline": "Hiến tế quái thú để tung cú đấm xuyên chặn, hoặc đánh lan ra toàn bộ kẻ địch trên sân.",
        "badge": "THẦN 8★"
      },
      {
        "card": "than-rong-bau-troi-osiris",
        "name": "Thân rồng bầu trời Osiris",
        "type": "monster",
        "tagline": "Công và máu của nó đổi theo số lá trên tay bạn. Khi đối thủ triệu hồi quái, nó khắc ấn lôi điện lên quái đó.",
        "badge": "THẦN 8★"
      },
      {
        "card": "ac-quy-gilfer",
        "name": "Ác quỷ Gilfer",
        "type": "monster",
        "tagline": "Chết đi vẫn để lại lời nguyền, ám vĩnh viễn một kẻ địch.",
        "section": {
          "title": "Quái thú hỗ trợ",
          "sub": "Hai quái thú giữ nhịp cho trận đấu trong lúc bạn chuẩn bị gọi thần.",
          "hue": "#b44dff",
          "cards": [
            "ac-quy-gilfer",
            "ve-binh-khien-lon"
          ]
        }
      },
      {
        "card": "ve-binh-khien-lon",
        "name": "Vệ binh khiên lớn",
        "type": "monster",
        "tagline": "Che chắn tối đa 2 lần mỗi lượt cho đồng đội, và cuối lượt hồi lại phòng ngự đã mất."
      },
      {
        "card": "den-tho-cua-quy",
        "name": "Đền thờ của quỷ",
        "type": "spell",
        "tagline": "Đổi hướng một đòn đơn mục tiêu vào một token Tế lễ, đổi lấy máu của chính bạn.",
        "section": {
          "title": "Phép của đợt này",
          "sub": "Chín lá phép xoay quanh mộ, tay bài và những cái giá phải trả.",
          "hue": "#ff4f93",
          "cards": [
            "den-tho-cua-quy",
            "giao-keo-voi-ac-quy",
            "xieng-xich-pha-hoai",
            "danh-cap-linh-hon",
            "huy-diet-tay-bai"
          ]
        }
      },
      {
        "card": "giao-keo-voi-ac-quy",
        "name": "Giao kèo với ác quỷ",
        "type": "spell",
        "tagline": "Hy sinh một quái thú đồng minh để rút 2 lá bài."
      },
      {
        "card": "xieng-xich-pha-hoai",
        "name": "Xiềng xích phá hoại",
        "type": "spell",
        "tagline": "Giải thoát cho tất cả các quái thú đang có trong mộ của cả 2 bên, rồi án ngữ trên sân chơi như 1 tường thành vĩnh viễn."
      },
      {
        "card": "danh-cap-linh-hon",
        "name": "Đánh cắp linh hồn",
        "type": "spell",
        "tagline": "Đánh cắp linh hồn của 1 kẻ địch, linh hồn có đầy đủ kỹ năng và công như quái gốc nhưng không có phòng ngự và máu bằng 1."
      },
      {
        "card": "huy-diet-tay-bai",
        "name": "Hủy diệt tay bài",
        "type": "spell",
        "tagline": "Hai bên cùng bỏ hết bài trên tay, xáo bài và rút lại đúng số lá đó."
      },
      {
        "card": "vong-nguyen-rua-ac-ma",
        "name": "Thần chú lục vong tinh",
        "type": "spell",
        "tagline": "Chặn đòn tấn công hoặc skill gây sát thương của một quái thú và nguyền nó, sát thương nó gây ra chỉ còn một nửa."
      },
      {
        "card": "trao-doi",
        "name": "Trao đổi",
        "type": "spell",
        "tagline": "Hai bên lộ bài trên tay và lấy của nhau mỗi người một lá."
      },
      {
        "card": "kiem-phong-an-the-bai",
        "name": "Kiếm phong ấn thẻ bài",
        "type": "spell",
        "tagline": "Xé 1 lá bài ngẫu nhiên trên tay đối thủ."
      },
      {
        "card": "bao-mon-sinh-menh",
        "name": "Bào mòn sinh mệnh",
        "type": "spell",
        "tagline": "Bỏ 1 lá bài để đưa lá này lên sân như tường thành, rồi đếm cho tới khi đối thủ phải bỏ hết bài trên tay."
      }
    ],
    outro: "Thay đổi đi kèm: nút mắt trên bàn đấu nay bấm để bật hoặc tắt. Khi bật, game chạy thử hàng chờ trên một bản sao của ván đấu với đủ hiệu ứng và âm thanh, rồi hiện bảng tóm tắt kết quả. Bấm lại nút mắt, ván đấu về nguyên trạng.",
  },
  {
    id: "tin-battle-city-1",
    from: MAIL_FROM,
    kind: "news",
    tag: "update",
    date: "2026-12-17",
    cover: "chien-binh-nam-cham-valkyrion",
    kicker: "BẢN B.0.1 · BATTLE CITY · PHẦN 1/4",
    title: "Bản B.0.1, phần 1/4: Chiến binh nam châm và các Hiệp sĩ",
    body: "Battle City là giải đấu mà Yami Yugi bước vào với bộ bài đổi qua từng vòng. Ở vòng loại và tứ kết, cậu dùng các Chiến binh nam châm cùng dàn phù thuỷ. Clash of the Beasts đưa cả bộ bài ấy vào game, chia làm 4 phần tin. Phần 1 mở đầu bằng hai nhóm lớn: Chiến binh nam châm và các Hiệp sĩ, mỗi nhóm có một quái dung hợp ngoài bộ, rồi tới những quái thú và phép đi cùng.",
    intro: "Battle City là giải đấu mà Yami Yugi bước vào với bộ bài đổi qua từng vòng. Ở vòng loại và tứ kết, cậu dùng các Chiến binh nam châm cùng dàn phù thuỷ. Clash of the Beasts đưa cả bộ bài ấy vào game, chia làm 4 phần tin. Phần 1 mở đầu bằng hai nhóm lớn: Chiến binh nam châm và các Hiệp sĩ, mỗi nhóm có một quái dung hợp ngoài bộ, rồi tới những quái thú và phép đi cùng.",
    blocks: [
      {
        "card": "chien-binh-nam-cham-alpha",
        "name": "Chiến binh nam châm Alpha",
        "type": "monster",
        "tagline": "Khi triệu hồi, Hút một chiến binh nam châm khác loại về tay hoặc xuống sân. Skill Đẩy đưa một lá khác xuống mộ và đổi lại mana.",
        "section": {
          "title": "Chiến binh nam châm",
          "sub": "Ba lá 2 sao cùng một bộ, mỗi lá đảm nhận một việc: Hút, Đẩy hoặc Hoán vị từ trường. Gom đủ ba để dung hợp ra Valkyrion.",
          "hue": "#3ec6ff",
          "cards": [
            "chien-binh-nam-cham-alpha",
            "chien-binh-nam-cham-beta",
            "chien-binh-nam-cham-gramma",
            "chien-binh-nam-cham-valkyrion"
          ]
        }
      },
      {
        "card": "chien-binh-nam-cham-beta",
        "name": "Chiến binh nam châm Beta",
        "type": "monster",
        "tagline": "Khi triệu hồi, đẩy một kẻ địch về tay hoặc đổi hàng của nó. Khi rời sân, Hút một nam châm từ bộ bài xuống thẳng sân."
      },
      {
        "card": "chien-binh-nam-cham-gramma",
        "name": "Chiến binh nam châm Gramma",
        "type": "monster",
        "tagline": "Khi triệu hồi, Đẩy một chiến binh nam châm khác loại xuống mộ và nhận thêm mana. Skill Hút đưa nam châm từ mộ hoặc bộ bài lên tay."
      },
      {
        "card": "chien-binh-nam-cham-valkyrion",
        "name": "Chiến binh nam châm Valkyrion",
        "type": "monster",
        "tagline": "Ba nam châm hợp thể. Mỗi quái đổi vị trí đều cho nó thêm công, phòng ngự và hồi máu, và nó phản lại phòng ngự thành sát thương phép. Dưới 4 máu, nó tách lại thành ba nam châm.",
        "badge": "DUNG HỢP"
      },
      {
        "card": "hiep-si-cua-vua",
        "name": "Hiệp sĩ của vua",
        "type": "monster",
        "tagline": "Khiên tự dựng trước lần nhận sát thương đầu tiên, Kiếm tăng công khi tấn công. Lời thề gọi Hiệp sĩ của hậu lên tay.",
        "section": {
          "title": "Các Hiệp sĩ",
          "sub": "Bộ ba hiệp sĩ cùng một lời thề: Hộ vệ, vua và hậu gọi nhau ra sân. Gom đủ ba để dung hợp ra Hiệp sĩ át chủ bài.",
          "hue": "#ffbe0b",
          "cards": [
            "hiep-si-cua-vua",
            "hiep-si-cua-hau",
            "hiep-si-ho-ve",
            "hiep-si-huyen-bi"
          ]
        }
      },
      {
        "card": "hiep-si-cua-hau",
        "name": "Hiệp sĩ của hậu",
        "type": "monster",
        "tagline": "Cũng có Khiên và Kiếm như vua. Lời thề của hậu gọi Hiệp sĩ của vua lên tay, nếu đã có thì bạn rút 1 lá bài."
      },
      {
        "card": "hiep-si-ho-ve",
        "name": "Hiệp sĩ hộ vệ",
        "type": "monster",
        "tagline": "Tự xuất trận khi có 2 hiệp sĩ khác tên trên sân, và đổi chỗ với một đồng minh khi có quái bị nhắm tới."
      },
      {
        "card": "hiep-si-huyen-bi",
        "name": "Hiệp sĩ át chủ bài",
        "type": "monster",
        "tagline": "Ba hiệp sĩ hợp thể. Kiếm áp cho mọi lần ra đòn, Khiên tự dựng thành lá chắn hoặc khiên phép, Điều động đưa đồng minh vào thế chỗ khi có đòn nhắm tới.",
        "badge": "DUNG HỢP"
      },
      {
        "card": "cuc-bong-ma-quai",
        "name": "Kuriboh",
        "type": "monster",
        "tagline": "Quái 1 sao tự phát nổ khi giáp lá cà, và có thể nhân đôi sau khi bị tiêu diệt.",
        "section": {
          "title": "Những quái thú khác",
          "sub": "Ba lá nhỏ nhưng mỗi lá một lối chơi riêng, hợp với mọi bộ bài.",
          "hue": "#d9a86c",
          "cards": [
            "cuc-bong-ma-quai",
            "linh-chien-da-khong-lo",
            "tieu-quy-tinh-nghich"
          ]
        }
      },
      {
        "card": "linh-chien-da-khong-lo",
        "name": "Lính chiến đá khổng lồ",
        "type": "monster",
        "tagline": "Là tường thành sống: khi nó ở trên sân, quái địch không thể chọn mục tiêu tấn công nào khác ngoài nó."
      },
      {
        "card": "tieu-quy-tinh-nghich",
        "name": "Tiểu quỷ tinh nghịch",
        "type": "monster",
        "tagline": "Mỗi hành động của đối thủ đều có 25% dính bẫy, và nó lập tức tấn công siêu tốc quái thú có máu thấp nhất."
      },
      {
        "card": "guong-cua-cac-linh-hon",
        "name": "Gương của các linh hồn",
        "type": "spell",
        "tagline": "Ngự ở trên sân như tường thành, mỗi 1 quái thú xuống mộ sẽ gây cho phía còn lại 1 sát thương vào người chơi.",
        "section": {
          "title": "Phép đi cùng",
          "sub": "Ba lá phép hợp với hai nhóm trên: gương linh hồn, phá giải phép và hồi sinh.",
          "hue": "#ff4f93",
          "cards": [
            "guong-cua-cac-linh-hon",
            "pha-giai-phep-thuat",
            "hoi-sinh-quai-thu"
          ]
        }
      },
      {
        "card": "pha-giai-phep-thuat",
        "name": "Phá giải phép thuật",
        "type": "spell",
        "tagline": "Giải trừ các khống chế và bất lợi trên 1 đồng minh, phá bỏ 1 tường thành, hay tạm dừng tác dụng của 1 môi trường trong 7 lượt đấu."
      },
      {
        "card": "hoi-sinh-quai-thu",
        "name": "Hồi sinh quái thú",
        "type": "spell",
        "tagline": "Hồi sinh một quái thú đã chết của cả hai phe, lập tức lao ra chặn đòn tấn công."
      }
    ],
    outro: "Thay đổi hệ thống đi kèm: game chỉ còn hiện các keyword có luật riêng, bấm vào icon keyword trên bảng quái để xem tên và mô tả. Siêu tốc đổi tên thành Đột kích, và Hiệp sĩ hộ vệ không còn bị giới hạn chỉ đứng hàng trước. Khi chơi bộ Chiến binh nam châm, các lá nên bấm kế tiếp sẽ sáng viền xanh ngọc để bạn dễ nhìn ra combo.",
  },
  {
    id: "huong-dan-doc-nhat",
    from: MAIL_FROM,
    keep: true,
    guide: "doc-nhat",
    cover: "nha-ao-thuat-bong-toi",
    title: "Luật chơi 4: Bộ bài độc nhất",
    body: "Cổng không gian GX-01, Khoá không gian L-03, cách chơi và bộ bài tiêu biểu.",
  },
  {
    id: "huong-dan-giao-tranh",
    from: MAIL_FROM,
    keep: true,
    guide: "giao-tranh",
    cover: "kiem-si-diet-rong",
    title: "Luật chơi 3: Giao tranh và hàng chờ",
    body: "Đánh, chặn đòn, Trả đòn, hàng chờ, tốc độ phép và skill.",
  },
  {
    id: "huong-dan-mana",
    from: MAIL_FROM,
    keep: true,
    guide: "mana",
    cover: "long-than-hoan",
    title: "Luật chơi 2: Mana và triệu hồi",
    body: "Mana, sao, một lượt, rút bài, triệu hồi, hiến tế, ẩn và dung hợp.",
  },
  {
    id: "huong-dan-san-dau",
    from: MAIL_FROM,
    keep: true,
    guide: "san",
    cover: "khong-lo-mot-mat",
    title: "Luật chơi 1: Sân đấu, lá bài và sát thương",
    body: "Cách thắng, sân đấu, cách đọc lá và tính sát thương.",
  },
];
