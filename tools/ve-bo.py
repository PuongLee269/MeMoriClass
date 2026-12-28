"""Vẽ lại Bọ theo bảng mẫu đã duyệt, tách nền magenta thành nền trong suốt theo ĐÚNG đường viền mới.
Dùng: python tools/ve-bo.py [ve|ap] [tên-việc...]."""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops

W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\', '/')
OLD, RAW = W + '/backup/T11/assets/', W + '/duyet/bo/'
BASH = r'C:\Program Files\Git\bin\bash.exe'
MAG = (255, 0, 255)
SP = 'sitemap/sprites/ladybug_'
# tên việc: (file, số khung trong file)
JOBS = {
    'pose': ([('bo/pose-%s.webp' % n, 1) for n in ('rest', 'blink', 'turnL', 'turnR')] + [('bo/pose-%s.webp' % n, 1) for n in ('back', 'laugh', 'lookup', 'surprised')] + [('bo/bo-idle.webp', 1)]),
    'map': ([(SP + n + '.webp', 1) for n in ('idle', 'front', 'threeQuarterLeft', 'turnLeft', 'turnRight', 'back')]),
    'bay': ([('bo/bo-fly.webp', 6)]),
    'viet': ([('register/d/bug.webp', 1), ('register/p/m_bug.webp', 1)]),
    'gt': ([('gioithieu/desktop/lady.webp', 1), ('gioithieu/mobile/lady.webp', 1)]),
}
PROMPT = ('Ảnh tham chiếu 2 là BẢNG MẪU CHUẨN của nhân vật Bọ (bọ rùa): nhân vật trong ảnh mới phải GIỐNG HỆT bảng mẫu này: đầu và thân đen tròn, mai đỏ gạch '
          'trùm như mũ trùm, chấm đen méo, hai mắt ngà rất to với con ngươi đen to, miệng cười nhỏ, hai râu đen đầu cục đỏ sần, chân đen ngắn mập, nét cọ sơn dầu bẹt thô. '
          'Ảnh tham chiếu 1 chỉ cho biết TƯ THẾ, BIỂU CẢM, HƯỚNG NHÌN, đồ vật đang cầm, cánh và VỊ TRÍ từng con trên tấm: vẽ lại đúng từng con, đúng thứ tự, đúng số lượng, '
          'mỗi con nằm gọn trong ô của nó, không chạm con khác. Nền là MỘT màu hồng magenta #FF00FF phẳng tuyệt đối, không bóng đổ, không mặt đất, không quầng sáng, không chữ.')


def frames(job):
    for f, n in JOBS[job]:
        im = Image.open(OLD + f).convert('RGBA')
        w = im.width // n
        for i in range(n):
            yield f, i, n, im.crop((i * w, 0, (i + 1) * w, im.height))


def grid(n):
    cols = {1: 1, 2: 2, 6: 3, 9: 5}[n]
    return cols, (n + cols - 1) // cols


def draw(job):
    out = RAW + job + '.png'
    if os.path.exists(out):
        return
    fr = list(frames(job))
    cols, rows = grid(len(fr))
    tw, th = 1586 // cols, 992 // rows
    sheet = Image.new('RGB', (1586, 992), MAG)
    for k, (_, _, _, im) in enumerate(fr):
        im = im.copy()
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
        s = min(tw * .82 / im.width, th * .82 / im.height)
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        sheet.paste(im, ((k % cols) * tw + (tw - im.width) // 2, (k // cols) * th + (th - im.height) // 2), im)
    os.makedirs(RAW, exist_ok=True)
    sheet.save(RAW + job + '-goc.png')
    them = ' Đầu hai râu BẮT BUỘC là cục đỏ sần như bảng mẫu, KHÔNG phát sáng, KHÔNG màu vàng.' if job == 'gt' else ''
    r = subprocess.run([BASH, W + '/tools/tao-anh.sh', out, PROMPT + them, RAW + job + '-goc.png', W + '/duyet/web/img/bo.webp'],
                       capture_output=True, text=True, encoding='utf-8', errors='replace')
    print(job, r.returncode, (r.stderr or '')[-200:], flush=True)


def key(im):
    """Tách nền magenta, khử viền hồng."""
    r, g, b = im.convert('RGB').split()
    m = ImageChops.subtract(ImageChops.darker(r, b), g)
    alpha = m.point(lambda v: 255 if v < 40 else 0 if v > 110 else round((110 - v) * 255 / 70))
    spill = m.point(lambda v: v if v > 12 else 0)
    out = Image.merge('RGB', (ImageChops.subtract(r, spill), g, ImageChops.subtract(b, spill))).convert('RGBA')
    out.putalpha(alpha)
    return out


def box(im):
    return im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()


def apply(job):
    if not os.path.exists(RAW + job + '.png'):
        print('chưa có', job)
        return
    fr = list(frames(job))
    cols, rows = grid(len(fr))
    art = key(Image.open(RAW + job + '.png').convert('RGB').resize((1586, 992), Image.LANCZOS))
    tw, th = 1586 // cols, 992 // rows
    done = {}
    for k, (f, i, n, old) in enumerate(fr):
        tile = art.crop(((k % cols) * tw, (k // cols) * th, (k % cols + 1) * tw, (k // cols + 1) * th))
        tile = tile.crop(box(tile))
        x0, y0, x1, y1 = box(old)
        # giữ chiều cao cũ, chân đặt đúng chỗ cũ, không tràn khung
        s = min((y1 - y0) / tile.height, old.width / tile.width)
        tile = tile.resize((round(tile.width * s), round(tile.height * s)), Image.LANCZOS)
        cv = done.setdefault(f, Image.new('RGBA', (old.width * n, old.height)))
        x = min(max((x0 + x1 - tile.width) // 2, 0), old.width - tile.width)
        cv.alpha_composite(tile, (i * old.width + x, max(y1 - tile.height, 0)))
    for f, cv in done.items():
        cv.save(W + '/assets/' + f, 'WEBP', quality=90, method=6)
    print('đã áp', job)


if __name__ == '__main__':
    mode, names = (sys.argv[1] if len(sys.argv) > 1 else 've'), sys.argv[2:] or list(JOBS)
    if mode == 've':
        with ThreadPoolExecutor(5) as pool:
            list(pool.map(draw, names))
    else:
        for name in names:
            apply(name)
