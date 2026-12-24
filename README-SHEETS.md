# Shunguang Live trên GitHub Pages + Google Sheets

Bản này chạy giao diện trên GitHub Pages và gửi dữ liệu đến Google Apps Script. Máy cá nhân có thể tắt sau khi thiết lập. Bản Node.js cũ được giữ riêng.

## Thiết lập Google

1. Tạo một Google Sheet mới dành riêng cho thử nghiệm.
2. Trong Sheet chọn Extensions → Apps Script.
3. Thay nội dung Code.gs bằng nội dung apps-script/Code.gs.
4. Tạo thêm một tệp script tên Grading và chép nội dung apps-script/Grading.gs.
5. Chọn hàm setup, nhấn Run và thực hiện bước cấp quyền của Google. Hàm tạo các trang Exams, Bank, Rooms, Results.
6. Chọn Deploy → New deployment → Web app. Chọn chế độ chạy bằng tài khoản của bạn và phạm vi truy cập phù hợp với nhóm thử nghiệm. Triển khai rồi sao chép URL kết thúc bằng /exec.
7. Dán URL vào sheets-config.js, thay chuỗi rỗng.

Nếu tài khoản tổ chức không cho phép web app truy cập từ bên ngoài, hãy dùng tài khoản hoặc môi trường thử nghiệm được phép. Không chia sẻ dữ liệu thật qua bản này.

## GitHub Pages

Chép nội dung thư mục này vào gốc repository, gồm index.html, các tệp JS/CSS và assets. Thư mục apps-script chứa mã để chép vào trình soạn Apps Script, GitHub Pages không tự triển khai mã đó.

Trong Settings → Pages chọn Deploy from a branch, main và /(root). Sau khi xuất bản, mở địa chỉ Pages.

## Chức năng và giới hạn

- Ngân hàng, đề, kết quả, phòng và chat lưu trong Google Sheets.
- Phòng cập nhật mỗi 20 giây. Khi mất kết nối, dữ liệu có thể hiển thị chậm.
- Nhập CSV và soạn trực tiếp. Chưa chuyển bộ đọc Word, Excel, PDF và OCR sang Apps Script.
- Tệp đính kèm đề được lưu trong dữ liệu Sheets theo từng phần. Giới hạn dung lượng và hạn mức Google có thể làm yêu cầu thất bại.
- Bản thử nghiệm dùng tên tự nhập. Người truy cập web app có thể đọc và thay đổi dữ liệu dùng chung. Không dùng với thông tin cá nhân hoặc bài thi thật.
- Apps Script có hạn mức thực thi và thời gian chạy. Chưa kiểm chứng tải 35 người đồng thời.
- Dữ liệu SQLite/JSON cũ chưa tự chuyển sang Sheets. Giữ bản sao trước khi chuyển dữ liệu.

## Kiểm tra

Sau khi thiết lập, thử tạo đề, tạo phòng, mở bằng hai trình duyệt và gửi chat. Việc triển khai Google và kiểm thử truy cập thực tế cần tài khoản của bạn.

Tài liệu Google
https://developers.google.com/apps-script/guides/web
https://developers.google.com/apps-script/guides/services/quotas
