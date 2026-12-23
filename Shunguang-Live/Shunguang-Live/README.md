# Shunguang Live – Phase 2

Cần Node.js 22.13 trở lên để dùng SQLite tích hợp. Node 24 đã được dùng để kiểm thử.

## Chạy với SQLite

Mở PowerShell trong thư mục dự án. Dừng máy chủ cũ trước khi chuyển dữ liệu.

    node db-tool.cjs migrate
    $env:STUDY_STORAGE = "sqlite"
    node server.js

Mở địa chỉ được in ra. Lệnh migrate sao lưu các JSON hiện có vào backups trước khi nhập. Chạy lại không nhân bản bản ghi. Xung đột được báo cáo và dữ liệu đã có trong database được giữ nguyên. Không xóa JSON gốc.

Kiểm tra hoặc sao lưu SQLite

    node db-tool.cjs counts
    node db-tool.cjs backup --out backup-moi.sqlite
    node db-tool.cjs restore --from backup-moi.sqlite --out restored.sqlite

Đường dẫn phục hồi phải chưa tồn tại. Có thể đặt STUDY_DB_PATH để chọn tệp database khác. Lịch sử cũ lưu trong trình duyệt không có trong JSON máy chủ và không được chuyển đổi.

## PostgreSQL tùy chọn

Cài PostgreSQL và gói pg trong môi trường của bạn. Dự án chưa kết nối tới máy chủ PostgreSQL thực để kiểm chứng. Sau khi có database riêng và biến DATABASE_URL trong môi trường, chuyển từ bản SQLite đã sao lưu

    npm install pg
    node pg-tool.cjs --from-db study.sqlite
    $env:STUDY_STORAGE = "postgres"
    node server.js

Công cụ nhập giữ nguyên bản ghi đã tồn tại và báo xung đột. Schema dùng migrations/001_foundation.sql cho cả SQLite và PostgreSQL. Sao lưu PostgreSQL bằng công cụ sao lưu của PostgreSQL trước khi nhập vào database đã có dữ liệu. Không đưa DATABASE_URL vào mã nguồn hoặc gửi trong cuộc trò chuyện.

## Phòng học

Phòng nhận cập nhật qua luồng sự kiện HTTP, với kết nối lại tự động. Chế độ thảo luận giữ câu trả lời riêng. Chế độ chung đồng bộ câu đang xem và ghi nhận đáp án khi mọi người đồng thuận. Chủ phòng rời sẽ đóng phòng. Máy chủ hiện dành cho một tiến trình ứng dụng.

## PDF và OCR

Cài các gói tùy chọn bằng npm install pdfjs-dist tesseract.js. PDF có văn bản được chuyển thành bản xem trước để sửa. OCR ảnh cần đặt OCR_LANG_PATH trỏ tới thư mục chứa vie.traineddata.gz và eng.traineddata.gz. Không sử dụng dịch vụ OCR trả phí. PDF scan chưa có bước chuyển trang thành ảnh. Các bộ nối này chưa được kiểm thử với tài liệu thực trong môi trường hiện tại.

## Kiểm thử

    node test-storage.cjs
    node test-sqlite-runtime.cjs
    node test-stream.cjs
    node test-import.cjs
    node test-grading.cjs
    node test-collaboration.cjs
    node test-rooms.cjs

Bản này chỉ nhập tên. Chưa có tài khoản, đăng nhập hoặc phân quyền Admin/Member. Chưa phù hợp để đưa dữ liệu học sinh thật lên Internet.
