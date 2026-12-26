# Ye Shunguang Study

## Các tính năng

- **Thư viện đề:** chọn đề theo môn, xem số câu và thời gian làm bài.
- **Luyện tập:** làm tự do, không giới hạn thời gian. Bài làm được lưu vào lịch sử.
- **Thi thật:** có đồng hồ đếm ngược. Bài sẽ tự nộp khi hết giờ.
- **Lịch sử bài làm:** xem lại các bài bạn đã làm.
- **Thống kê lớp:** số lượt làm, số học viên và điểm trung bình của cả lớp.
- **Ai đã làm bài:** từng đề có những ai đã làm, số lần, điểm cao nhất và lần gần nhất.
- **Xem bài làm của ai:** chọn một học viên để xem toàn bộ bài họ đã làm.

## Vào web

Nhập họ và tên đầy đủ có trong danh sách học viên. Không có mật khẩu.

## Cài đặt Firebase

1. **Authentication → Sign-in method:** bật **Anonymous**.
2. **Firestore Database:** tạo database (nếu chưa có).
3. **Firestore → Rules:** xóa quy tắc cũ, dán đoạn dưới đây rồi bấm **Publish**.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /ye_shunguang_results/{id} {
      allow create: if request.auth != null
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.keys().hasOnly(['id','uid','name','title','subject','mode','score','date'])
        && request.resource.data.score is number;
      allow read: if request.auth != null;
      allow update, delete: if false;
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

Ý nghĩa: mọi người mở web đều đọc được kết quả của cả lớp. Học viên chỉ tạo được kết quả của chính mình. Không ai sửa hoặc xóa được kết quả đã lưu.

Lưu ý: kết quả lưu trước khi đổi quy tắc có thể không có mã thiết bị, nên không hiện trong "Lịch sử bài làm" của bạn. Vẫn xem được ở các mục xem chung.

## Thêm đề

Tạo file `.txt` theo mẫu `toan1.txt`, rồi ghi tên file vào `exams.json`.

## Lưu ý

- Ai đã mở được web đều xem được bài làm và điểm của mọi học viên, vì đây là chủ ý của thiết kế này.
- Vì không có mật khẩu, tên học viên không được xác minh. Người khác có thể gõ tên bạn để vào.
- Nếu trước đây đã tạo tài khoản quản trị trong Firebase, bạn có thể xóa tài khoản đó vì web không còn dùng đến.
