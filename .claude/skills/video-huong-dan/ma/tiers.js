// ĐOẠN CẤP SAO chèn vào giữa v1 (đơn vị: giây). Sửa ở đây là đổi được thời lượng, giờ lá hiện, chữ.
// dur: cảnh dài bao lâu · voice: [tệp, từ, đến, đặt tại giây mấy của cảnh] · caps: [từ, đến (giây trong tệp giọng), chữ]
// cards: [mã lá, giây hiện trong cảnh, tên hiện, nhãn phụ]
window.BLOCK = {
  at: 47.5, // chèn vào giây này của v1: sau "gọi được quái mạnh hơn", trước "Gọi quái không làm mất sao"
  scenes: [
    { id: "s1", dur: 2.7, tiers: [1], title: "QUÁI KHỞI ĐẦU", voice: [["p2", 7.4, 8.98, 0.15]], caps: [[7.53, 8.74, "Quái {t1|1 sao} là {t1|quái khởi đầu}."]], cards: [["rong-con", 0.3, "Rồng con"]] },
    { id: "s2", dur: 3.6, tiers: [2], title: "QUÁI CHÍNH", voice: [["p2", 9.05, 11.73, 0.1]], caps: [[9.22, 10.24, "Quái {t2|2 sao} là {t2|quái chính},"], [10.54, 11.53, "{act|điều tiết} cả trận đấu."]], cards: [["yeu-tinh-chuc-phuc", 0.3, "Thánh tinh linh"], ["linh-chien-da-khong-lo", 1.0, "Lính chiến đá khổng lồ"]] },
    { id: "s3", dur: 3.3, tiers: [3], title: "QUÁI NÂNG CẤP", voice: [["p2", 11.8, 14.4, 0.1]], caps: [[11.93, 13.0, "Quái {t3|3 sao} là {t3|quái nâng cấp},"], [13.55, 14.0, "{t3|mạnh hơn}."]], cards: [["rong-phun-hoa-cau", 0.3, "Rồng canh pháo đài"]] },
    { id: "s4", dur: 4.4, tiers: [4], title: "QUÁI CẤP CAO", voice: [["p2", 14.7, 16.69, 0.1]], caps: [[14.86, 16.55, "Từ {t4|4 sao} trở lên là {t4|quái cấp cao}."]], cards: [["loi-nguyen-cua-rong", 0.3, "Lời nguyền của rồng"], ["nu-phu-thuy-bong-dem", 0.85, "Nữ Phù Thuỷ Bóng Đêm"], ["chien-binh-tho-den", 1.4, "Chiến binh thỏ đen", "Quái dung hợp"]] },
    { id: "s5", dur: 4.4, tiers: [5, 6], title: "QUÁI CHỦ LỰC", voice: [["p2", 16.69, 19.0, 0.15]], caps: [[16.83, 18.65, "Trong đó, quái {t5|5} và {t6|6 sao} là {t6|quái chủ lực}."]], cards: [["trieu-hoi-ac-ma", 0.3, "Triệu hồi ác ma"], ["ky-si-bong-toi", 0.85, "Hắc ám kỵ sĩ Gaia"], ["nha-ao-thuat-bong-toi", 1.4, "Phù Thuỷ Áo Đen"]] },
    { id: "s6", dur: 5.6, tiers: [7, 8], title: "QUÁI CẤP THẦN", god: true, voice: [["p2", 19.2, 22.83, 0.15]], caps: [[19.35, 20.71, "{t7|7} và {t8|8 sao} là {sao|quái cấp thần},"], [20.95, 22.57, "như {mana|Rồng trắng mắt xanh} hay {sao|3 vị thần}."]], cards: [["mat-xanh-huy-diet", 0.35, "Rồng trắng mắt xanh"], ["than-rong-bau-troi-osiris", 2.6, "Thân Rồng Bầu Trời OSIRIS"], ["cu-than-binh-obelisk", 2.95, "Cự Thần Binh OBELISK"], ["duc-than-long-ra", 3.3, "Dực Thần Long RA"]] },
    { id: "s7", dur: 7.4, growth: true, voice: [["p2", 22.95, 24.73, 0.15], ["p2", 24.75, 26.27, 2.55], ["p2", 26.3, 28.3, 4.6]], caps: [[23.09, 24.59, "{act|Muốn gọi} chúng thường phải {bad|hiến tế},"], [24.87, 26.13, "hoặc đi qua các giai đoạn {ok|phát triển},"], [26.42, 27.99, "như {mana|Ngài tối thượng} và {mana|Chiến binh huyền thoại}."]],
      evo: [["ken-ngai", "Kén ngài", "ngai-hoan-my", "Ngài tối thượng", 4.55], ["ky-si-bong-toi", "Hắc ám kỵ sĩ Gaia", "chien-binh-huyen-thoai", "Chiến binh huyền thoại", 5.2]] },
    { id: "s8", dur: 11.3, tiers: [7], title: "QUÁI DUNG HỢP TỐI THƯỢNG", fuse: true, voice: [["sup", 0, 9.44, 0.25]],
      caps: [[0.05, 1.5, "Riêng {mag|quái dung hợp tối thượng}"], [1.6, 2.92, "được {act|ghép} từ nhiều quái thú {ok|cùng bộ nhóm},"], [3.44, 4.6, "hoặc từ các {t6|quái thú chủ lực} lại,"], [5.09, 6.13, "như {mana|Hiệp sĩ át chủ bài},"], [6.41, 7.82, "{mana|Chiến binh nam châm Valkyrion}"], [8.01, 9.08, "và {mana|Siêu ma đạo kiếm sĩ}."]],
      // nguyên liệu: [mã lá, giây hiện, tên, x, y, rộng]; tới giây "merge" thì xoáy vào giữa
      mats: [["hiep-si-cua-vua", 1.75, "Hiệp sĩ của vua", 200, 628, 262], ["hiep-si-ho-ve", 1.95, "Hiệp sĩ hộ vệ", 540, 628, 262], ["hiep-si-cua-hau", 2.15, "Hiệp sĩ của hậu", 880, 628, 262], ["nha-ao-thuat-bong-toi", 3.6, "Phù Thuỷ Áo Đen", 330, 1198, 262], ["kiem-si-diet-rong", 3.85, "Kiếm sĩ diệt rồng", 750, 1198, 262]], matLabels: [[1.85, "CÙNG BỘ NHÓM", 358, "#4dff9a"], [3.7, "QUÁI CHỦ LỰC", 946, "#c77dff"]], merge: 4.85,
      cards: [["hiep-si-huyen-bi", 5.3, "Hiệp sĩ át chủ bài"], ["chien-binh-nam-cham-valkyrion", 6.6, "Chiến binh nam châm Valkyrion"], ["sieu-ma-dao-kiem-si", 8.2, "Siêu ma đạo kiếm sĩ"]] },
  ],
};
window.FILES = { p2: "/tmp/claude-0/s/916570603297/scratchpad/giong2-p2.mp3", sup: "/tmp/claude-0/s/916570603297/scratchpad/giong3-fusion.mp3" };
{ let a = 0; for (const s of window.BLOCK.scenes) { s.t0 = a; a += s.dur; } window.BLOCK.dur = a; }
