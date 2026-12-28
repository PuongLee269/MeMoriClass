"""Vẽ assets/sitemap/map.webp từ đúng đa giác vùng trong sitemap.html (một họ màu trầm, khe tối, không viền vàng)."""
import json, os, re
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

W = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
html = open(W + '/sitemap.html', encoding='utf-8').read()
polys = [p['pts'] for p in json.loads(re.search(r'const POLYS=(\[.*?\}\]);', html).group(1))]
# Cùng họ xanh rừng đêm, chỉ lệch nhau đủ để tách vùng; một hai vùng ấm nhẹ.
COLORS = [(52, 88, 82), (40, 78, 88), (70, 96, 78), (94, 96, 74), (48, 84, 76), (88, 90, 70), (36, 70, 82), (66, 92, 84), (58, 82, 66)]
tex = ImageOps.autocontrast(Image.open(W + '/duyet/nen/van-co.png').convert('L').resize((1670, 942)), 1)
shade = Image.merge('RGB', (tex.point(lambda v: int(128 + (v - 128) * .34)),) * 3)
out = Image.new('RGBA', (1670, 942), (0, 0, 0, 0))
for i, pts in enumerate(polys):
    mask = Image.new('L', out.size, 0)
    ImageDraw.Draw(mask).polygon([tuple(p) for p in pts], fill=255)
    mask = mask.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1.2))
    out.paste(ImageChops.overlay(Image.new('RGB', out.size, COLORS[i]), shade), (0, 0), mask)
outer = out.split()[3].filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(2))
back = Image.new('RGBA', out.size, (10, 30, 40, 255))
back.putalpha(outer)
back.alpha_composite(out)
back.save(W + '/assets/sitemap/map.webp', 'WEBP', quality=90, method=6)
