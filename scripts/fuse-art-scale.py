# Sinh src/lib/fuse-art-scale.ts: hệ số phóng ảnh dung hợp trong bảng chọn (chủ game 18/12: lá dung hợp sau này trông nhỏ hơn Khổng lồ 1 mắt).
# Độ phủ = tỷ lệ điểm ảnh không trong suốt trong ảnh đã cắt sát mép; hệ số = sqrt(độ phủ chuẩn / độ phủ), kẹp 1..1,35 (chỉ phóng to).
# Chạy: python3 scripts/fuse-art-scale.py
import glob, math, os
from PIL import Image
BASE = 0.72  # chuẩn: Khổng lồ mặc giáp 0,68 và Khổng lồ thủ linh 0,77
rows = []
for f in sorted(glob.glob("public/art/fuse/*.webp")):
    im = Image.open(f).convert("RGBA"); a = im.split()[3]
    solid = sum(1 for v in a.get_flattened_data() if v > 40) if hasattr(a, "get_flattened_data") else sum(1 for v in a.getdata() if v > 40)
    cov = solid / (im.width * im.height)
    k = max(1.0, min(1.35, math.sqrt(BASE / cov)))
    rows.append((os.path.basename(f)[:-5], round(cov, 2), round(k, 2)))
out = ["// Sinh bởi scripts/fuse-art-scale.py, KHÔNG sửa tay. Hệ số phóng ảnh dung hợp trong bảng chọn dung hợp (độ phủ hình → cùng cỡ nhìn).",
       "export const FUSE_ART_SCALE: Record<string, number> = {"]
out += [f'  "{i}": {k}, // độ phủ {c}' for i, c, k in rows]
out.append("};")
open("src/lib/fuse-art-scale.ts", "w").write("\n".join(out) + "\n")
for r in rows: print(r)
