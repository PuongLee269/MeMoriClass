"""Vẽ từng lớp chuyển động từ ảnh concept đã duyệt: mỗi vật một ảnh trên nền magenta -> tách nền, cắt sát, ghi toạ độ.
Nền (nen) vẽ đầy đủ phía sau để lớp trước chuyển động không lộ lỗ. Dùng: python tools/ve-element.py [ve|ap]."""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageFilter
import importlib.util

W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\', '/')
spec = importlib.util.spec_from_file_location('vebo', W + '/tools/ve-bo.py')
vebo = importlib.util.module_from_spec(spec); spec.loader.exec_module(vebo)
RAW, OUT, SIZE = W + '/duyet/el/', W + '/assets/paper/v4/', (1672, 941)
REF = W + '/duyet/nen/trangchu.png'
CHUNG = ('Ảnh tham chiếu 1 là tranh cảnh rừng đêm đã duyệt. Vẽ ảnh khổ ngang 16:9, giữ nguyên nét cọ sơn dầu bẹt to, bảng màu và ánh sáng của tranh đó, '
         'vị trí và kích thước mỗi thứ đúng như trong tranh. Không có con bọ. Không chữ. ')
NEN_MAG = ('Nền là MỘT màu hồng magenta #FF00FF phẳng tuyệt đối, không bóng, không quầng sáng. CHỈ vẽ đúng phần sau, vẽ trọn vẹn hình dạng của nó '
           '(kể cả phần bị vật khác che, kéo tới sát mép khung nếu trong tranh nó chạm mép), mọi thứ còn lại là magenta: ')
JOBS = {
    'nen': 'Vẽ CHỈ lớp nền phía xa, phủ kín khung: trời đêm, trăng và quầng trăng, mây, núi và rừng xa, mặt hồ có ánh trăng và các tảng đá trong hồ. '
           'BỎ HẾT thân cây lớn, cành, tán lá trên, bụi lá, hoa, gò đất phía trước; chỗ bị bỏ được vẽ tiếp bằng trời, rừng xa và mặt nước.',
    'cay-trai': NEN_MAG + 'các thân cây và cành lớn mép TRÁI cùng chùm lá gắn trên chúng ở góc trên trái.',
    'cay-phai': NEN_MAG + 'thân cây lớn và cành mép PHẢI (cành vươn ngang qua trước trăng) cùng chùm lá gắn trên chúng ở góc trên phải.',
    'la-tren': NEN_MAG + 'chùm lá rủ từ mép TRÊN ở giữa khung.',
    'bui-trai': NEN_MAG + 'bụi lá dài và các hoa trắng ở mép TRÁI phía dưới.',
    'bui-duoi': NEN_MAG + 'dải bụi cây thấp chạy dọc mép DƯỚI ở giữa và trái.',
    'go': NEN_MAG + 'gò đất ở góc PHẢI DƯỚI nơi con bọ đứng, y hệt trong tranh tham chiếu: gồm các vệt cọ lá dài vàng ô liu và xanh rêu xếp chéo, vài lá to và một bông hoa trắng ngà. '
          'Gò CHỈ chiếm nửa phải bên dưới: bắt đầu từ khoảng 40% chiều ngang, đỉnh gò tại con bọ ở khoảng 72% chiều cao khung, phía trên bên phải có bụi lá thấp dần lên tới khoảng 38% chiều cao ở sát mép phải. '
          'Không có đất nâu, không thêm hoa to, không đổi màu so với tranh.',
}


def draw(name):
    out = RAW + name + '.png'
    if os.path.exists(out):
        return
    r = subprocess.run([vebo.BASH, W + '/tools/tao-anh.sh', out, CHUNG + JOBS[name], REF], capture_output=True, text=True, encoding='utf-8', errors='replace')
    print(name, r.returncode, (r.stderr or '')[-200:], flush=True)


def apply():
    os.makedirs(OUT, exist_ok=True)
    boxes = {}
    for name in JOBS:
        art = Image.open(RAW + name + '.png').convert('RGB')
        print(name, art.size)
        art = art.resize(SIZE, Image.LANCZOS)
        if name != 'nen':
            art = vebo.key(art)
            b = vebo.box(art)
            art = art.crop(b)
            boxes[name] = [b[0], b[1], b[2] - b[0], b[3] - b[1]]
        art.save(OUT + name + '.webp', 'WEBP', quality=88, method=6)
    print(json.dumps(boxes))


if __name__ == '__main__':
    if sys.argv[1:] == ['ap']:
        apply()
    else:
        os.makedirs(RAW, exist_ok=True)
        with ThreadPoolExecutor(7) as pool:
            list(pool.map(draw, JOBS))
