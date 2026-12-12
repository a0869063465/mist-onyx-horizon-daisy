import { EVOLUTIONS } from "./strategies.ts";

/**
 * Lá liên quan (owner, 19/10): the cards of one evolution or fusion family, shown together in the 3D fan when the
 * card on a sheet is tapped. Families come from EVOLUTIONS (what a form needs and what it becomes), the cards it
 * needs first, then the forms; Chân kén goes with Kén ngài, the form it grows legs from.
 */
const EXTRA_AFTER: Record<string, string[]> = {
  "ken-ngai": ["chan-ken"],
  // Lá phép ngoài bộ do một lá tạo ra nằm ngay sau lá đó (chủ game 12/12).
  "ky-si-bong-toi": ["vo-ngua-huy-diet"],
  "nha-ao-thuat-bong-toi": ["ngan-dao", "hac-thuat-ma-tran", "linh-hon-bat-diet", "ong-ma-phap"],
};

function families(): string[][] {
  const groups: Array<{ needs: string[]; results: string[] }> = [];
  for (const row of EVOLUTIONS) {
    const ids = [...row.needs, row.result];
    const hits = groups.filter((group) => ids.some((id) => group.needs.includes(id) || group.results.includes(id)));
    const merged = { needs: hits.flatMap((group) => group.needs), results: hits.flatMap((group) => group.results) };
    for (const id of row.needs) if (!merged.needs.includes(id) && !merged.results.includes(id)) merged.needs.push(id);
    if (!merged.results.includes(row.result) && !merged.needs.includes(row.result)) merged.results.push(row.result);
    for (const group of hits) groups.splice(groups.indexOf(group), 1);
    groups.push(merged);
  }
  const out = groups.map((group) => [...group.needs, ...group.results].flatMap((id) => [id, ...(EXTRA_AFTER[id] ?? [])]));
  // Lá chủ chưa thuộc họ tiến hoá nào: tự lập nhóm riêng với các lá nó tạo.
  for (const [lead, after] of Object.entries(EXTRA_AFTER)) if (!out.some((group) => group.includes(lead))) out.push([lead, ...after]);
  return out;
}

/** Nhóm thêm theo chủ game (01/12): lá quái cùng các lá phép sinh ra từ nó. */
const EXTRA_GROUPS: string[][] = [
  ["my-dieu-nhan", "harpie-chi-thu", "harpie-chi-ca", "harpie-em-ut", "chi-em-harpie", "harpie-giap-va-vuot", "harpie-thoi-bay", "harpie-me-hoac", "harpie-roi-dien"],
  ["long-than-hoan", "robot-mini", "long-than-bach-ho", "long-than-cuong-quyen", "long-than-transform", "long-than-phuong-hoang", "long-than-nguyet-quang", "long-than-kiem-vuong", "long-than-huy-su"],
];

function withExtras(base: string[][]): string[][] {
  const out = base.map((group) => [...group]);
  for (const extra of EXTRA_GROUPS) {
    const at = out.find((group) => extra.some((id) => group.includes(id)));
    if (!at) {
      out.push([...extra]);
      continue;
    }
    for (const id of extra) if (!at.includes(id)) at.push(id);
  }
  return out;
}

const FAMILIES = withExtras(families());

/** The family of a card, itself included, or an empty list when it has none. */
export function relatedCards(id: string): string[] {
  return FAMILIES.find((family) => family.includes(id)) ?? [];
}

/** Lá chủ tạo ra lá phép ngoài bộ này, hoặc undefined (chủ game 12/12: có lá chủ thì lá phép ngoài bộ có trong bộ sưu tập). */
export function spellMaker(id: string): string | undefined {
  for (const [lead, after] of Object.entries(EXTRA_AFTER)) if (after.includes(id)) return lead;
  return undefined;
}
