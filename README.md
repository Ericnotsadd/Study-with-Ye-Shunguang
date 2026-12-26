# Ye Shunguang Study

## Các tính năng

- **Thư viện đề:** chọn đề theo môn, xem số câu và thời gian làm bài.
- **Luyện tập:** làm tự do, không giới hạn thời gian. Bài làm vẫn được lưu vào lịch sử.
- **Thi thật:** có đồng hồ đếm ngược. Hệ thống ghi nhận khi bạn rời tab hoặc thoát toàn màn hình.
- **Lịch sử bài làm:** xem lại các bài đã làm của bạn, kèm điểm, chế độ và thời gian nộp.
- **Thống kê lớp (quản trị):** số lượt làm, số học viên và điểm trung bình của cả lớp.
- **Ai đã làm bài (quản trị):** xem từng đề có những ai đã làm, số lần làm, điểm cao nhất và lần gần nhất.

Học viên nhập họ và tên đầy đủ để vào. Quản trị viên nhập đúng tên quản trị rồi nhập mật khẩu.

## Cách đưa lên mạng

1. Đưa toàn bộ thư mục này lên GitHub Pages hoặc hosting bất kỳ. Không cần máy chủ riêng.
2. Trong Firebase: bật Authentication → Email/Password, tạo user quản trị bằng email trong `sheets-config.js`, và tạo Firestore Database.
3. Dán quy tắc Firestore cho bộ `ye_shunguang_results`.

## Thêm đề

Tạo file `.txt` theo mẫu `toan1.txt`, rồi ghi tên file vào `exams.json`.

## Bảo mật

Không ghi mật khẩu quản trị vào bất kỳ file nào. Mật khẩu chỉ đặt trong Firebase Authentication.
