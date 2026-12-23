# Báo cáo Phase 2

## Audit

Bản trước dùng JSON, tên và lịch sử cá nhân trên trình duyệt, phòng và chat trên máy chủ. Nhiều thiết bị có thể kết nối cùng một máy chủ. Đồng bộ trước đây dùng truy vấn định kỳ. Chưa có PostgreSQL, tài khoản Admin/Member hoặc Socket.IO.

## DONE trong phạm vi đã kiểm thử

- SQLite với migration 001_foundation.sql, quan hệ đề/câu hỏi và phòng/thành viên/tin nhắn/đáp án.
- Công cụ sao lưu JSON, nhập lặp không trùng, báo xung đột, kiểm đếm, sao lưu và phục hồi SQLite sang tệp mới.
- Đã sao lưu và chuyển dữ liệu có trong thư mục dự án. Nguồn có 0 câu hỏi, 0 đề và 0 phòng. Các tệp JSON gốc được giữ nguyên.
- Máy chủ hỗ trợ SQLite và luồng sự kiện cập nhật phòng, chat, câu hỏi chung và đồng thuận. Trình duyệt có kết nối lại và khôi phục trong cùng tab.
- Chạy đạt test-storage, test-sqlite-runtime, test-stream, test-import, test-grading, test-collaboration và test-rooms.

## PARTIAL

- Đã viết bộ nối PostgreSQL, công cụ nhập từ SQLite và migration SQL. Chưa có máy chủ PostgreSQL hoặc gói pg trong môi trường nên chưa kiểm thử thực tế.
- PDF văn bản và OCR ảnh có bộ nối tùy chọn. Chưa cài được các thư viện trong môi trường này và chưa kiểm thử trên tài liệu thực. PDF scan chưa hỗ trợ.
- Luồng sự kiện HTTP thay cho polling, chưa dùng Socket.IO. Chưa có kiểm thử ba browser context.
- Trình duyệt tích hợp không mở được trang thử do thiếu chính sách mạng của tiện ích. Chưa có ảnh chụp hoặc video kiểm thử giao diện.

## BLOCKED / NOT STARTED

- Tôi không thể triển khai hay kiểm thử phần xác thực, phân quyền và kiểm tra bảo mật được yêu cầu.
- Cần môi trường PostgreSQL và các gói tùy chọn để xác minh bộ nối. Không đăng ký dịch vụ trả phí.
- Chưa có chấm tay, quản lý đầy đủ quyền chủ phòng, kiểm thử tải lớn hoặc triển khai trực tuyến.

## File thay đổi

- server.js, app.js, bank.js, bank-ui.js
- storage.cjs, postgres-store.cjs, db-tool.cjs, pg-tool.cjs
- migrations/001_foundation.sql, extract.cjs
- package.json, package-lock.json, .env.example
- Các bài test-storage.cjs, test-sqlite-runtime.cjs, test-stream.cjs
- README.md, REPORT.md

## API

Giữ các API đề, ngân hàng và phòng. POST /api/rooms/:code với action stream mở luồng sự kiện; action navigate cập nhật câu hỏi chung.

## Chạy thử

Xem README.md. Hai hoặc ba thiết bị cùng mạng mở địa chỉ IP máy chủ và cổng được in ra. Dừng máy chủ cũ trước khi chuyển sang SQLite.

## Bước tiếp theo

Xác minh PostgreSQL trên môi trường được cung cấp, kiểm thử giao diện trên ba trình duyệt và bổ sung tài liệu scan. Cần người có chuyên môn phụ trách xác thực và phân quyền trước khi sử dụng dữ liệu thực.
