# Triển khai Shunguang Live

## GitHub Pages
1. Chép các tệp và thư mục của bản này vào kho GitHub hiện tại, giữ nguyên cấu trúc.
2. Giữ URL /exec của ứng dụng web trong sheets-config.js. Nếu tạo ứng dụng web mới, thay bằng URL mới.
3. Đẩy thay đổi lên nhánh đang được GitHub Pages sử dụng.

## Google Apps Script
1. Mở bảng tính đang dùng, vào Tiện ích mở rộng → Apps Script.
2. Thay nội dung Code.gs bằng apps-script/Code.gs. Giữ Grading.gs tương ứng.
3. Chạy setup và cấp quyền khi Google yêu cầu. Hàm tạo trang Candidates và cài lịch dọn phòng mỗi phút.
4. Chọn Deploy → Manage deployments → Edit → New version → Deploy. Dùng lại bản triển khai hiện tại để giữ URL.
5. Mở trang GitHub Pages và thử đăng ký, đổi tên, tạo phòng, sửa/xóa phòng và xem lịch sử.

## Cách hoạt động
Tên được chuẩn hóa khoảng trắng và so sánh không phân biệt chữ hoa. Hồ sơ có mã lưu trên trình duyệt để giữ lịch sử khi đổi tên. Với đăng nhập chỉ bằng tên, trình duyệt mới hoặc sau khi xóa dữ liệu trình duyệt không thể tự khôi phục hồ sơ cũ. Tên và tên cũ hiển thị trong danh sách thí sinh. Kết quả được hiển thị trong lịch sử chung.

Phòng chưa từng có người khác tham gia sẽ được dọn sau 5 phút kể từ lúc tạo. Lịch chạy của Google có thể làm thời điểm dọn chậm thêm một chút. Các yêu cầu đọc phòng cũng kiểm tra hết hạn. Chủ phòng có thể sửa tên và chế độ trước khi bắt đầu, hoặc xóa phòng.

Bản này đã được kiểm tra cú pháp và thử các luồng hồ sơ, phòng bằng dữ liệu mô phỏng. Cần triển khai phiên bản Apps Script mới để dùng với bảng tính thật.
