"""Vẽ lại các vật CHUYỂN ĐỘNG với đường viền nét cọ to của riêng chúng (nền magenta -> trong suốt), đặt lại đúng khung cũ.
Dùng: python tools/ve-vat.py [ve|ap] [tên-việc...]. Bản gốc đọc từ backup/T11."""
import importlib.util, io, os, subprocess, sys
import numpy as np
from scipy import ndimage
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\', '/')
spec = importlib.util.spec_from_file_location('vebo', W + '/tools/ve-bo.py')
vebo = importlib.util.module_from_spec(spec); spec.loader.exec_module(vebo)
OLD, RAW, MAG = W + '/backup/T11/assets/', W + '/duyet/vat/', (255, 0, 255)
def p(prefix, *names): return [prefix + n + '.webp' for n in names]
# tên việc: (file, ảnh concept làm mẫu nét, lưới cột)
JOBS = {
    'pp-den': (['method/lantern.webp'], 'method', 1),
    'pp-la': (['method/leaves.webp'], 'method', 1),
    'pp-canh': (['method/branch.webp'], 'method', 1),
    'pp-co': (p('method/', 'tuft1', 'tuft2', 'tuft3', 'tuft4', 'side1', 'ground'), 'method', 3),
    'dk-la': (p('register/v2/d/', 'f_bl', 'f_br', 'f_rm', 'f_tl') + p('register/v2/p/', 'm_f_bt', 'm_f_tl'), 'dangky', 3),
    'gt-la': (['gioithieu/desktop/leaf.webp'], 'gioithieu', 1),
    'gt-lam': (['gioithieu/mobile/leaf.webp'], 'gioithieu', 1),
    'sm-go': (['sitemap/mound.webp'], 'bando-nen', 1),
}
# lớp phủ cả khung: vẽ nguyên tấm theo concept
FULL = {
    'sm-nen': ('sitemap/bg.webp', 'Giữ ảnh tham chiếu 1 nhưng BỎ HẾT các bụi lá tiền cảnh ở bốn góc và mép dưới; chỗ đó vẽ tiếp bằng nền đêm xanh đậm. Giữ trăng, đèn lồng, hai cành cây treo ở mép trên. Không chữ, không con bọ.', False),
    'sm-la': ('sitemap/leaves.webp', 'Chỉ vẽ các bụi lá tiền cảnh ôm bốn góc và mép dưới khung, cùng nét cọ và màu như ảnh tham chiếu 1, giữa khung để trống hoàn toàn. Nền là MỘT màu magenta #FF00FF phẳng tuyệt đối. Không chữ.', True),
}
NET = (' Ảnh tham chiếu 2 là mẫu nét và màu: sơn dầu nhát cọ TO, bẹt, mỗi lá một đến hai nhát, mép gọn liền khối, TUYỆT ĐỐI không sợi mảnh, không chi tiết li ti.')


def draw(name):
    out = RAW + name + '.png'
    if os.path.exists(out):
        return
    if name in FULL:
        _, prompt, _ = FULL[name]
        refs = [W + '/duyet/nen/bando-nen.png']
    else:
        files, page, cols = JOBS[name]
        rows = (len(files) + cols - 1) // cols
        tw, th = 1586 // cols, 992 // rows
        sheet = Image.new('RGB', (1586, 992), MAG)
        for k, f in enumerate(files):
            im = Image.open(OLD + f).convert('RGBA')
            im = im.crop(vebo.box(im))
            s = min(tw * .86 / im.width, th * .86 / im.height)
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
            sheet.paste(im, ((k % cols) * tw + (tw - im.width) // 2, (k // cols) * th + (th - im.height) // 2), im)
        sheet.save(RAW + name + '-goc.png')
        prompt = ('Vẽ lại từng vật trong ảnh tham chiếu 1: đúng loại vật, đúng hướng, đúng chỗ nối cuống/thân, đúng vị trí và kích thước trên tấm, không chạm nhau, '
                  'không thêm bớt. Nền là MỘT màu magenta #FF00FF phẳng tuyệt đối, không bóng đổ, không quầng sáng, không chữ.' + NET)
        refs = [RAW + name + '-goc.png', W + f'/duyet/nen/{page}.png']
    r = subprocess.run([vebo.BASH, W + '/tools/tao-anh.sh', out, prompt, *refs], capture_output=True, text=True, encoding='utf-8', errors='replace')
    print(name, r.returncode, (r.stderr or '')[-200:], flush=True)


def sach(im):
    """Bỏ mảnh vụn lọt từ ô bên cạnh."""
    a = np.array(im.getchannel('A'))
    lab, n = ndimage.label(a > 40)
    if n > 1:
        size = ndimage.sum(a > 40, lab, range(1, n + 1))
        ria = {int(v) for e in (lab[0], lab[-1], lab[:, 0], lab[:, -1]) for v in np.unique(e)}  # mảnh dính mép ô = lọt từ ô bên
        bo = [i for i, s in enumerate(size, 1) if s < size.max() * (.3 if i in ria else .04)]
        a[np.isin(lab, bo)] = 0
        im.putalpha(Image.fromarray(a))
    return im


def mau(im, ref):
    """Kéo màu về đúng bảng màu đêm của hình đang dùng (trung bình và độ lệch từng kênh)."""
    a, b = np.array(im).astype(float), np.array(ref.convert('RGBA')).astype(float)
    ma, mb = a[..., 3] > 200, b[..., 3] > 200
    for c in range(3):
        x, y = a[..., c][ma], b[..., c][mb]
        a[..., c] = (a[..., c] - x.mean()) * min(1.15, y.std() / (x.std() + 1e-6)) + y.mean()
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')


def truoc(f):
    """Bản đã duyệt đang chạy trên web (commit hiện tại), làm chuẩn màu."""
    data = subprocess.run(['git', '-C', W, 'show', 'HEAD:assets/' + f], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(data))


def apply(name):
    if not os.path.exists(RAW + name + '.png'):
        print('chưa có', name)
        return
    art = Image.open(RAW + name + '.png').convert('RGB')
    if name in FULL:
        f, _, keyed = FULL[name]
        art = art.resize(Image.open(OLD + f).size, Image.LANCZOS)
        (mau(vebo.key(art), truoc(f)) if keyed else art).save(W + '/assets/' + f, 'WEBP', quality=88, method=6)
    else:
        files, _, cols = JOBS[name]
        rows = (len(files) + cols - 1) // cols
        tw, th = 1586 // cols, 992 // rows
        art = vebo.key(art.resize((1586, 992), Image.LANCZOS))
        for k, f in enumerate(files):
            tile = art.crop(((k % cols) * tw, (k // cols) * th, (k % cols + 1) * tw, (k // cols + 1) * th))
            tile = sach(tile)
            tile = tile.crop(vebo.box(tile))
            old = Image.open(OLD + f).convert('RGBA')
            x0, y0, x1, y1 = vebo.box(old)
            cv = Image.new('RGBA', old.size)
            cv.paste(tile.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
            cv = mau(cv, truoc(f))
            cv.save(W + '/assets/' + f, 'WEBP', quality=90, method=6)
    print('đã áp', name)


if __name__ == '__main__':
    mode, names = (sys.argv[1] if len(sys.argv) > 1 else 've'), sys.argv[2:] or [*JOBS, *FULL]
    if mode == 've':
        os.makedirs(RAW, exist_ok=True)
        with ThreadPoolExecutor(7) as pool:
            list(pool.map(draw, names))
    else:
        for n in names:
            apply(n)
