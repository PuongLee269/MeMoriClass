# Form đăng ký F2 → Google Trang tính và email

## Hợp đồng dữ liệu

Chủ site xác nhận form này dành riêng cho lớp F2, không dùng ba mã workshop trong prompt ban đầu. Website gửi `workshop: "F2"`; Apps Script chỉ chấp nhận giá trị này. Cột vẫn tên `workshop`, không đổi cấu trúc của app quản lý.

Tab `DangKy`, hàng 1 đúng thứ tự:

`id | createdAt | name | phone | email | workshop | preferredContact | message | status | note | contactLog | confirmedAt | updatedAt`

Website ghi A–H, trạng thái I là `new`, J–M để trống. Chỉ thêm dòng mới; không sửa dữ liệu cũ. Cột D được định dạng văn bản thuần, phone là chuỗi. ID và kiểm tra trùng nằm trong Script Lock. Lọc trùng cùng phone + F2 trong 10 phút; honeypot bị bỏ qua; đầu vào công thức được thêm dấu nháy đơn trước khi ghi ô.

Form hiện có họ tên, điện thoại, email tùy chọn và lớp F2 cố định. `preferredContact` mặc định `zalo`; `message` trống vì giao diện chưa có ô lời nhắn. Không thêm Google Form riêng.

## Mã nguồn

- `Code.gs`: Apps Script gắn vào Trang tính, nhận POST, ghi dòng và gửi email văn bản thuần.
- `assets/registration.js`: kiểm tra và chuẩn hóa dữ liệu, POST `no-cors` bằng `text/plain;charset=utf-8`, không ghi dữ liệu cá nhân vào console.
- `assets/content/registration.json`: endpoint `/exec` công khai đã triển khai và email liên hệ dự phòng được chủ site chấp thuận công bố. Form từ chối gửi nếu cấu hình endpoint bị thiếu, thay vì báo thành công giả.

Đã đối chiếu README và `docs/PROMPT-CODEX.md` của repo MORI Admin do chủ site cung cấp: giữ đúng 13 cột và các trạng thái `new`, `contacted`, `confirmed`, `cancelled`. Phần nhận đăng ký chỉ khởi tạo `new`; app quản lý tự cập nhật các trạng thái còn lại. Không chỉnh giao diện hay xây backend quản lý trong phạm vi này. MORI Admin hiện là giao diện mẫu, chưa có URL app chạy thật, nên email tạm mở Trang tính cho tới khi có `APP_URL`.

## Triển khai ngắn gọn

1. Trong Trang tính, tạo tab `DangKy` với hàng tiêu đề trên. Chọn cả cột D → Định dạng → Số → Văn bản thuần túy.
2. Tiện ích → Apps Script. Dán `Code.gs`, lưu dự án.
3. Cài đặt dự án → Thuộc tính tập lệnh: `SPREADSHEET_ID` là ID bảng; `EMAIL_CHU_SITE` là email nhận báo. `APP_URL` là URL app quản lý nếu đã có. Email và URL app chỉ đặt ở đây, không ghi vào repo. Nếu chưa có APP_URL, email mở Trang tính; khi app có URL, đặt thuộc tính này để dùng `#dang-ky/<id>`.
4. Triển khai → Tùy chọn triển khai mới → Ứng dụng web; thực thi bằng Tôi, quyền Bất kỳ ai. Chủ tài khoản duyệt quyền đọc/ghi Trang tính và gửi email của script. Sao chép URL kết thúc `/exec`.
5. Điền endpoint vào cấu hình website. Email dự phòng phải là địa chỉ được phép hiển thị công khai; không đưa email cá nhân vào repo nếu chưa được chủ site đồng ý. Chỉ đẩy website sau khi chủ site đồng ý.
6. Khi đổi mã script: Quản lý tùy chọn triển khai → Sửa → Phiên bản mới → Triển khai; URL `/exec` cũ giữ nguyên.

## Nhiều Workshop (`dangky-workshop.html`)

`workshop.html` là trang giới thiệu đã xuất bản, nên form đăng ký nằm ở `dangky-workshop.html`: không tham số thì liệt kê workshop đang mở, `?w=<code>` mở đúng một workshop.

| Tab | Nội dung |
| --- | --- |
| `Workshop` | Hàng 1: `code \| title \| schedule \| price \| capacity \| open \| description`, thêm H `location` (tùy chọn) |
| `CaiDat` | Cột A: `bank_name`, `bank_account`, `bank_holder`; cột B: giá trị (định dạng văn bản) |
| `DangKy` | A–M như cũ, thêm N `intent` (`consult`/`register`), O `amount`, P `paidClaimedAt` |

### Cài lần đầu

1. Dán `Code.gs` mới vào Apps Script, lưu, chọn hàm `setupWorkshop` và bấm Chạy một lần. Hàm chỉ tạo tab và tiêu đề còn thiếu, không ghi đè.
2. Điền ba giá trị ngân hàng vào cột B của `CaiDat`. Thiếu một giá trị thì trang không hiện thông tin chuyển khoản.
3. Quản lý triển khai → Sửa → Phiên bản mới → Triển khai. URL `/exec` giữ nguyên. Triển khai script trước, đăng trang sau.

### Thêm workshop mới

1. Thêm một dòng vào tab `Workshop`: `code` không trùng (1–20 ký tự `A-Z a-z 0-9 _ -`, ví dụ `ws01`), `price` là số VND (`990000` hoặc `990.000`), `capacity` để trống nếu không giới hạn, `open` = `yes`.
2. Gửi khách đường dẫn `https://moriclass.com/dangky-workshop.html?w=ws01`. Không cần sửa website hay triển khai lại.
3. Ngừng nhận: đổi `open` thành giá trị khác `yes`. Không đổi `code` của workshop đã có người đăng ký.

### Cách xử lý

- "Đăng ký ngay" bắt buộc email; số tiền lấy từ tab `Workshop`. Khách chuyển khoản với nội dung `<code> <sdt>`.
- "Tôi đã chuyển khoản" chỉ ghi giờ vào cột P và email báo chủ lớp. Phải tự kiểm tra ngân hàng, rồi đổi `status` thành `confirmed` và gửi thư xác nhận.
- Số chỗ còn lại = `capacity` trừ số dòng `confirmed`. Nếu hết chỗ đúng lúc gửi, yêu cầu vẫn được lưu và email ghi "hết chỗ".
- Gửi lại cùng số và workshop trong 10 phút không thêm dòng; "Tư vấn" rồi "Đăng ký ngay" sẽ nâng chính dòng đó.
- Trang gửi `no-cors` nên không đọc được phản hồi: cần gửi thử thật và kiểm tra Trang tính sau khi triển khai.

## Kiểm thử

`node --test --test-isolation=none integrations/registration/test.mjs`

Các kiểm thử local đạt, gồm các trường hợp Workshop và header/13 cột, ID tăng, múi giờ +07, chuỗi điện thoại giữ số 0, giữ nguyên dòng/cột app quản lý, chống trùng, bot/đầu vào sai, chống công thức, email lỗi vẫn giữ dòng, giới hạn cấu hình và gửi no-cors. Đây là mô phỏng dịch vụ Google; không thay thế kiểm tra trên Trang tính thật.

Trình duyệt không đọc được phản hồi Apps Script trong chế độ no-cors. Thông báo “Đã gửi” chỉ xác nhận request đã được gửi mà không có lỗi mạng, không bảo đảm Apps Script đã ghi dòng hoặc email đã tới. Phải kiểm tra Trang tính và hộp thư sau khi triển khai thật. Không tự retry POST vì có thể đã lưu dù mất phản hồi.

## Các bước kiểm tra thật sau cấp quyền

- Gửi 2–3 đăng ký thử đánh dấu rõ dữ liệu kiểm tra, kiểm tra ID khác nhau và hàng 1 không thay đổi.
- Kiểm tra phone cả giá trị và hiển thị vẫn là chuỗi có số 0 đầu; cột I=`new`, J–M trống.
- Gửi lại cùng số/F2 trong 10 phút: không thêm dòng, không gửi email thứ hai.
- Kiểm tra email thông báo trong hộp thư, đường dẫn Trang tính hoặc app quản lý, không khẳng định đã nhận email chỉ từ kết quả MailApp.
- Không xóa dòng thử hoặc sửa dữ liệu cũ nếu chưa có yêu cầu riêng.

## Kết quả triển khai thật — 14/11/2026

Chủ site đã duyệt quyền Bất kỳ ai và hai quyền Google (Trang tính, gửi email). Apps Script phiên bản 1 triển khai thành công. Đã gửi từ form website chạy local tới web app thật và đọc lại Trang tính qua Google Sheets API:

| ID | Giờ Việt Nam | Tên dữ liệu kiểm tra | Điện thoại (che bớt) | Lớp | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| DK0001 | 2026-11-14T20:41:53+07:00 | [KIỂM TRA HỆ THỐNG] F2 01 | 0900***001 | F2 | new |
| DK0002 | 2026-11-14T20:42:51+07:00 | [KIỂM TRA HỆ THỐNG] F2 02 | 0900***002 | F2 | new |

Hai ô phone được API xác nhận là `stringValue`, định dạng `TEXT`, hiển thị còn số 0 đầu. J–M trống. Gửi lại cùng số/F2 trong 10 phút không thêm dòng và không gửi thêm email. Đã mở Gmail của chủ site, xác nhận đúng hai email trong Hộp thư đến, nội dung DK0002 có đầy đủ dữ liệu và link Trang tính. Hai dòng thử được giữ lại, không xóa hay sửa.

Chưa gộp PR website vào main; website công khai vẫn chưa sử dụng bản nối form này. Chưa có APP_URL của MORI Admin nên email mở Trang tính. Chưa thử Safari/iPad thật và chưa giả lập lỗi mạng trên trình duyệt với endpoint thật (lỗi mạng đã được kiểm thử local bằng mock).
