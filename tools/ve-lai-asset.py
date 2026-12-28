"""Vẽ lại hình của web theo mẫu A: ghép hình cũ lên tấm 16:10, nhờ Codex vẽ lại, cắt ra đúng chỗ, giữ alpha cũ.
Dùng: python tools/ve-lai-asset.py [ve|ap] [tên-việc...]. Bản gốc đọc từ backup/T11 nên chạy lại bao nhiêu lần cũng được."""
import math, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops, ImageFilter

W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\', '/')
OLD, RAW = W + '/backup/T11/assets/', W + '/duyet/raw/'
BASH = r'C:\Program Files\Git\bin\bash.exe'
STYLE = open(W + '/docs/PHONG_CACH_ANH.md', encoding='utf-8').read().split('```')[1].strip()
MAG = (255, 0, 255)

BO = ('Đây là con bọ rùa tên Bọ. VẼ LẠI HOÀN TOÀN theo đúng chất tranh của ảnh tham chiếu 2 (con Bọ mẫu): tranh PHẲNG, mảng màu to, '
      'thấy rõ từng vệt cọ bẹt thô, mép cọ lởm chởm; mai đỏ gạch chỉ 4-6 vệt cọ lớn lệch hướng nhau, chấm đen méo không đều; thân đen 3-4 vệt; '
      'mắt là hai mảng trắng ngà dày, con ngươi đen một chấm cọ. TUYỆT ĐỐI KHÔNG giữ bóng đổ mềm, chuyển sắc, độ bóng, viền sáng 3D của ảnh 1; '
      'chỉ giữ tư thế, biểu cảm, kích thước và đường viền ngoài của từng con.')

def p(prefix, *names):
    return [prefix + n + '.webp' for n in names]

JOBS = {
    'bo-poses': (p('bo/', 'pose-rest', 'pose-blink', 'pose-turnL', 'pose-turnR', 'pose-back', 'pose-laugh', 'pose-lookup', 'pose-surprised', 'bo-idle'), BO),
    'bo-fly': (['bo/bo-fly.webp'], BO + ' Đây là dải khung hình bay liên tiếp, giữ đủ số con và đúng vị trí từng con.'),
    'bo-con': (p('sitemap/sprites/ladybug_', 'idle', 'front', 'threeQuarterLeft', 'turnLeft', 'turnRight', 'back') + ['register/d/bug.webp', 'gioithieu/desktop/lady.webp', 'gioithieu/mobile/lady.webp'], BO),
    'rung-la': (p('paper/forest3/', '02-trees-left-twigs', '03-trees-right-twigs', '08-overhead-leaves', '09-foreground-left', '10-foreground-bottom', '11-foreground-right'), 'Lá và cành rừng đêm, mỗi lá một nhát cọ to.'),
    'rung-than': (['paper/forest3/front-trunks.webp'], 'Thân cây và tán lá rừng đêm ánh trăng.'),
    'rung-nen': (['paper/forest3/back.webp'], 'Nền rừng đêm, trăng, núi xa.'),
    'rung-ho': (p('paper/forest3/', 'lake-still', 'lake-water') + ['paper/forest3/fg-shade.webp'], 'Mặt nước và bụi tối tiền cảnh.'),
    'rung-bo': (['bo/bank-clean.webp'], 'Gò đất phủ rêu và cây nhỏ ven hồ.'),
    'pp-nen': (['method/bg.webp'], 'Nền rừng đêm có suối thác.'),
    'pp-ban': (['method/table.webp'], 'Bàn đá tròn rất lớn, mảng bay rộng, viền có trang trí trăng lá màu đồng.'),
    'pp-dat': (p('method/', 'ground', 'side1'), 'Đất, rêu, đá thấp.'),
    'pp-co': (p('method/', 'tuft1', 'tuft2', 'tuft3', 'tuft4'), 'Các bụi cỏ, mỗi lá một nhát cọ.'),
    'pp-do': (p('method/', 'branch', 'leaves', 'lantern', 'dish'), 'Cành cây, chùm lá, đèn lồng sáng ấm, đĩa đá tối phẳng có 2 vòng vàng và 4 ngôi sao.'),
    'pp-khoi': (p('method/', *[f'cube-{s}-{v}' for s in ('eye', 'mountain', 'spiral') for v in 'ABC']), 'Khối đá khắc ký hiệu màu vàng đồng; GIỮ NGUYÊN ký hiệu từng khối.'),
    'dk-bo-doc': (['register/p/m_bug.webp'], BO),
    'sm-la': (['sitemap/leaves.webp'], 'Lá rừng viền khung.'),
    'sm-go': (['sitemap/mound.webp'], 'Gò đá rêu.'),
    'dk-nen': (['register/v2/d/bg.webp'], 'Nền rừng đêm, đá, lá, hoa nhỏ.'),
    'dk-nen-doc': (['register/v2/p/bg.webp'], 'Nền rừng đêm khổ dọc.'),
    'dk-giay': (['register/v2/d/paper.webp', 'register/v2/p/m_paper.webp'], 'Tờ giấy xé màu ngà, rất trơn, ít nét để chữ đè lên đọc rõ.'),
    'dk-la': (p('register/v2/d/', 'f_bl', 'f_br', 'f_rm', 'f_tl') + p('register/v2/p/', 'm_f_bt', 'm_f_tl'), 'Các chùm lá và hoa.'),
    'gt-nen': (['gioithieu/desktop/bg.webp'], 'Nền rừng đêm; vùng giữa và dưới tối, ít nét.'),
    'gt-nen-doc': (['gioithieu/mobile/bg.webp'], 'Nền rừng đêm khổ dọc; vùng giữa tối, ít nét.'),
    'gt-la': (['gioithieu/desktop/leaf.webp', 'gioithieu/mobile/leaf.webp', 'gioithieu/mobile/tail.webp'], 'Lá và đuôi lá.'),
    'lt-nen': (['roadmap/bg-night.webp'], 'Nền rừng đêm xoáy lá, tối.'),
    'lt-nen-doc': (['roadmap/bg-night-m.webp'], 'Nền rừng đêm xoáy lá khổ dọc, tối.'),
}


def layout(items):
    """Trả về (khổ tấm ghép, [ô (x, y, w, h) của từng hình])."""
    sizes = [Image.open(OLD + f).size for f in items]
    tall = len(items) == 1 and sizes[0][1] > sizes[0][0]
    cw, ch = (992, 1586) if tall else (1586, 992)
    best = None
    for cols in range(1, len(items) + 1):
        rows = math.ceil(len(items) / cols)
        pad = 0 if len(items) == 1 else 24
        boxw, boxh = cw / cols - 2 * pad, ch / rows - 2 * pad
        scale = [min(boxw / w, boxh / h) for w, h in sizes]
        score = sum(s * s * w * h for s, (w, h) in zip(scale, sizes))
        if not best or score > best[0]:
            cells = []
            for i, ((w, h), s) in enumerate(zip(sizes, scale)):
                nw, nh = round(w * s), round(h * s)
                x = round((i % cols) * cw / cols + (cw / cols - nw) / 2)
                y = round((i // cols) * ch / rows + (ch / rows - nh) / 2)
                cells.append((x, y, nw, nh))
            best = (score, cells)
    return (cw, ch), best[1]


def draw(name):
    out = RAW + name + '.png'
    if os.path.exists(out):
        return
    items, hint = JOBS[name]
    size, cells = layout(items)
    sheet = Image.new('RGB', size, MAG)
    for f, (x, y, w, h) in zip(items, cells):
        im = Image.open(OLD + f).convert('RGBA').resize((w, h), Image.LANCZOS)
        sheet.paste(im, (x, y), im)
    os.makedirs(RAW, exist_ok=True)
    src = RAW + name + '-goc.png'
    sheet.save(src)
    prompt = ('Vẽ lại ảnh tham chiếu 1 bằng đúng phong cách của ảnh tham chiếu 2. Cùng khổ, GIỮ NGUYÊN vị trí, kích thước và đường viền ngoài '
              'của từng vật thể (ảnh sẽ được cắt đúng theo đường viền cũ). Vùng màu hồng magenta là nền trống: giữ nguyên magenta phẳng, '
              'không vẽ gì, không đổ bóng lên đó. Không thêm vật mới, không chữ. ' + hint + '\n' + STYLE)
    r = subprocess.run([BASH, W + '/tools/tao-anh.sh', out, prompt, src, W + ('/duyet/raw/bo-mau.png' if hint.startswith(BO) else '/duyet/mau-A.png')],
                       capture_output=True, text=True, encoding='utf-8', errors='replace')
    print(name, r.returncode, (r.stderr or '')[-200:], flush=True)


def defringe(rgb, alpha):
    """Chỗ còn dính magenta bên trong hình: lấp bằng màu lân cận."""
    r, g, b = rgb.split()
    bad = ImageChops.subtract(ImageChops.darker(r, b), g).point(lambda v: 255 if v > 45 else 0).filter(ImageFilter.MaxFilter(3))
    if not bad.getbbox():
        return rgb
    good = ImageChops.multiply(ImageChops.invert(bad), alpha.point(lambda v: 255 if v > 0 else 0))
    fill = Image.new('RGB', rgb.size, (30, 60, 62))
    for radius in (24, 8, 3):
        weight = good.filter(ImageFilter.BoxBlur(radius))
        total = Image.composite(rgb, Image.new('RGB', rgb.size), good).filter(ImageFilter.BoxBlur(radius))
        px, wp, fp = total.load(), weight.load(), fill.load()
        for y in range(rgb.height):
            for x in range(rgb.width):
                if wp[x, y] > 6:
                    fp[x, y] = tuple(min(255, c * 255 // wp[x, y]) for c in px[x, y])
    return Image.composite(fill, rgb, bad)


def apply(name):
    items, _ = JOBS[name]
    if not os.path.exists(RAW + name + '.png'):
        print('chưa có', name)
        return
    size, cells = layout(items)
    art = Image.open(RAW + name + '.png').convert('RGB').resize(size, Image.LANCZOS)
    for f, (x, y, w, h) in zip(items, cells):
        old = Image.open(OLD + f)
        has_alpha = 'A' in old.getbands()
        rgb = art.crop((x, y, x + w, y + h)).resize(old.size, Image.LANCZOS)
        if has_alpha:
            alpha = old.convert('RGBA').split()[3]
            rgb = defringe(rgb, alpha)
            # quầng sáng bán trong suốt giữ màu cũ, tránh thành mảng tối
            rgb = Image.composite(rgb, old.convert('RGB'), alpha.point(lambda v: 255 if v > 215 else 0))
            rgb.putalpha(alpha)
        rgb.save(W + '/assets/' + f, 'WEBP', quality=86, method=6)
    print('đã áp', name)


if __name__ == '__main__':
    mode, names = (sys.argv[1] if len(sys.argv) > 1 else 've'), sys.argv[2:] or list(JOBS)
    if mode == 've':
        with ThreadPoolExecutor(6) as pool:
            list(pool.map(draw, names))
    else:
        for n in names:
            apply(n)
