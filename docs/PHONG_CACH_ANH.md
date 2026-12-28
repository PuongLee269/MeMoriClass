# Phong cách ảnh Me.Mori: Loose Oil Painting (mẫu A, `duyet/mau-A.png`)

Đã duyệt 28-12-2026, thay bản nét impasto chi tiết. Nếu mục bên dưới mâu thuẫn với khối STYLE thì theo khối STYLE: nét to, mảng lớn, ít chi tiết, không vệt chảy. Bọ vẽ lại theo mẫu A.

Chủ dự án chốt ngày 2026-12-27. Thay cho mọi mô tả phong cách cũ.

## Prompt dùng nguyên khối khi tạo ảnh

```
STYLE: very LOOSE painterly oil painting, alla prima, wide flat brush and palette knife. HUGE broad strokes and big flat colour masses; a few hundred strokes for the whole picture. Strong simplification, lost and found edges. Every stroke unique in size, direction, pressure, thickness and edge; no stroke repeats another.
NOT detailed, NOT small dabs, NOT hatching, NOT uniform texture, NOT smooth digital illustration, NOT outlines. NO paint drips or runs.
Leaves and grass are single big strokes in grouped masses, never leaf by leaf, no veins. Background is large soft washes and slabs.
PALETTE: night blue #0B2535, deep teal #244858, moss green #42635E, sage #829781,
ivory #E8DFC8, antique brass gold #B59A65, muted brick red for the ladybug.
LIGHT: one warm lantern-like pool of light, the rest falls into night. No HDR, no glossy 3D. No text, letters or watermark.
```

## Nét cọ riêng theo chất liệu (quy tắc của chủ dự án)
Mỗi chất liệu phải có chữ ký nét cọ riêng; không dùng chung một kiểu vệt cho mọi đồ. Ghi đúng dòng tương ứng vào prompt của từng ảnh.

| Đồ vật | Nét cọ |
|---|---|
| Bàn đá lớn | Mảng bay rộng, phẳng, mòn theo thời gian; vài vết nứt không đều, đốm rêu, nhiều khoảng lặng |
| Đĩa đá | Đá mài tối, nhẵn: lớp sơn mỏng loang mềm, vân khoáng ngoằn ngoèo thưa, rất ít vệt bay |
| Khối đá | Mặt vỡ góc cạnh: nhát bay ngắn, gắt, theo từng mặt; mỗi khối nứt và sứt khác nhau |
| Thân, cành | Nét dài, khô, xơ, chạy theo thớ vỏ; mắt gỗ không đều |
| Lá, cây bụi | Mỗi lá một đến ba nét cong thuôn theo gân; lá to nhỏ, hướng khác nhau |
| Rêu | Chấm dặm xốp, cụm dày thưa |
| Nước | Vệt ngang mỏng, trượt, đứt đoạn; thác là nét dọc dài |
| Trời, núi xa | Lớp mỏng hòa mềm, ít nét, để lùi xa |
| Đèn kim loại, kính | Nét nhỏ mịn theo khối, điểm sáng sắc; kính loang trong |

## Trang Phương pháp: trạng thái phép thuật của đĩa
Đĩa và khối đá luôn là **chất liệu đá** (không đổi sang ngọc); khi kích hoạt chỉ sáng màu hơn.
- `dish-dim.webp`: đá mài tối. `dish.webp`: cùng ảnh đó chỉnh tông sáng; code hòa dần theo số khối.
- `cube-lit-<tên>.webp`: chính khối đó chỉnh sáng màu hơn; khối nằm trên đĩa.
- Đĩa nằm áp sát, cùng góc phối cảnh với mặt bàn đá (không nghiêng).

## Vật thể phải tì lên nhau
Không dán vật lên nền: phải có chỗ đỡ, bóng tiếp xúc sẫm, đất lõm, cỏ bị đè và cỏ che mép chân. Trang Phương pháp dùng `ground.webp` (dưới bàn) và `tuft1–4.webp` (che chân bàn).

- Vật nặng phải lún: đá, cỏ che cả hai hông và chân, phần chìm tối dần (`side1.webp`, lớp `tshade`).
- Đèn lồng chỉ chiếu một vùng chính; xung quanh tối (lớp `night`).
- Vẽ ảnh bằng Codex: GPT-6 Luna Light (đã đặt trong `tools/tao-anh.sh`).

## Quy trình phân lớp
1. Nền: dựng không gian và bảng màu chủ đạo.
2. Tách thành phần giao diện: giấy, bảng, vật phẩm, nút là asset riêng.
3. Element chuyển động: cành, lá, hoa vẽ nguyên vẹn, kể cả phần ngoài khung hình.
4. Trạng thái tương tác tách riêng (ví dụ: cây dấu, dấu phát sáng, vết đóng dấu).
5. Code lo vị trí, thứ tự lớp, điểm neo, chuyển động, parallax.

## Quy tắc asset
- Mỗi đối tượng có thể chuyển động là một ảnh độc lập, không cắt cụt.
- PNG nền trong suốt, có khoảng đệm an toàn (bản đưa lên web có thể nén WebP giữ alpha).
- Dùng ảnh mẫu thống nhất để giữ phong cách và màu.
- Bố cục desktop và mobile làm riêng.
- Chữ và thông tin động do code, không vẽ vào ảnh.

## Đổi phong cách trang đã có
- Giữ nguyên bố cục, vật thể, tên file, kích thước, vị trí; chỉ đổi màu và nét vẽ, để không phải sửa code.
- Đưa ảnh cũ làm tham chiếu bố cục; không đưa cảnh khác làm tham chiếu cho ảnh nền (làm mất bố cục).
- Lệnh: `tools/tao-anh.sh <file-ra.png> "<mô tả + khối STYLE>" <ảnh tham chiếu .png>...`
- Tạo vào thư mục tạm; chụp PC 1280x800 và điện thoại 375x812; chủ dự án duyệt rồi mới thay trong `assets/`.
