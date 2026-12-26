# Shunguang Online
1. Tạo Google Sheets, mở Extensions → Apps Script.
2. Dán apps-script/Code.gs, lưu và chạy setup.
3. Deploy ứng dụng web theo quy trình Google của bạn. Sao chép URL /exec vào sheets-config.js, thay URL cũ.
4. Đưa toàn bộ thư mục lên GitHub Pages.
5. Thêm file TXT và khai báo trong exams.json như mẫu.

Kết quả được lưu vào trang StudyResults. Lịch sử lọc theo tên nhập. Thống kê lớp hiển thị kết quả chung cho người sử dụng website. Tên nhập không xác minh danh tính. Khi mất kết nối, kết quả chờ đồng bộ trên trình duyệt và được thử lại khi mở lịch sử.
Thi thật có đồng hồ và ghi nhận sự kiện rời tab hoặc thoát toàn màn hình. Không dùng camera. Trình duyệt không quan sát được mọi hành động bên ngoài.