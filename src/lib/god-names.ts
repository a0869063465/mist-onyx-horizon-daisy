/** Ba Ảo thần (chủ game 16/12): tên hiển thị riêng, in hoa chữ cuối, mỗi vị một màu chủ đề. Tên trong catalog giữ nguyên. */
export type GodInk = "god-ra" | "god-obelisk" | "god-osiris";

export const GOD_NAMES: Record<string, { show: string; ink: GodInk }> = {
  "Dực Thần Long Ra": { show: "Dực Thần Long RA", ink: "god-ra" },
  "Cự thần binh Obelisk": { show: "Cự Thần Binh OBELISK", ink: "god-obelisk" },
  "Thân rồng bầu trời Osiris": { show: "Thân Rồng Bầu Trời OSIRIS", ink: "god-osiris" },
};
