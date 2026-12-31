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

- Học viên nhập một trong ba cách: đầy đủ họ tên; từ 2 thành phần tên trở lên (ví dụ "Tuấn Dũng"); hoặc chữ cái đầu của họ tên (ví dụ "ntd", "NTD"). Trùng nhiều người thì phải nhập thêm.
- Sau khi cập nhật, admin cần đăng nhập một lần để tạo dữ liệu gõ tắt cho học viên.
- Tên "Nguyễn Tuấn Dũng" yêu cầu nhập mật khẩu quản trị.

Nếu trang báo "Không đăng nhập được Firebase" thì chưa bật Anonymous. Nếu báo "Firestore từ chối đọc" thì quy tắc chưa được Publish.

## Cài đặt Firebase

1. **Authentication → Sign-in method:** bật **Anonymous** và **Email/Password**.
2. **Authentication → Users:** tạo tài khoản quản trị với email `nguyendung3263@gmail.com` và mật khẩu riêng. Mật khẩu này chỉ dùng để đăng nhập tên "Nguyễn Tuấn Dũng" trên web.
3. **Firestore Database:** tạo database (nếu chưa có).
4. **Firestore → Rules:** đoạn dưới đây chỉ là quy tắc cho bộ sưu tập kết quả. Nếu dự án đã có Rules, chỉ thay khối `ye_shunguang_results`, **đừng** xóa các khối khác (diễn đàn, hồ sơ, mật khẩu... sẽ ngừng chạy).

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /ye_shunguang_results/{id} {
      allow create: if request.auth != null
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.keys().hasOnly(['id','uid','name','title','subject','mode','score','date'])
        && request.resource.data.name is string && request.resource.data.name.size() <= 40
        && request.resource.data.title is string && request.resource.data.title.size() <= 200
        && request.resource.data.subject is string && request.resource.data.subject.size() <= 60
        && request.resource.data.date is string && request.resource.data.date.size() <= 40
        && request.resource.data.mode in ['Thi thật', 'Luyện tập']
        && request.resource.data.score is number
        && request.resource.data.score >= 0 && request.resource.data.score <= 10;
      allow read: if request.auth != null;
      allow delete: if request.auth != null && resource.data.uid == request.auth.uid;
      allow update: if false;
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

Ý nghĩa: mọi người mở web đều đọc được kết quả của cả lớp. Học viên chỉ tạo được kết quả của chính mình. Không ai sửa được kết quả đã lưu. Mỗi thiết bị chỉ xóa được bài của chính nó; web tự giữ 20 bài mới nhất của mỗi người.

Lưu ý: kết quả lưu trước khi đổi quy tắc có thể không có mã thiết bị, nên không hiện trong "Lịch sử bài làm" của bạn. Vẫn xem được ở các mục xem chung.

## Thêm đề

Xem cấu trúc trong `mau-de.txt`. Đăng đề tại mục **Đăng đề** (tài khoản quản trị): chọn file `.txt`, rồi chọn ảnh.

- **Ảnh:** dòng `IMAGE: hinh1` trong một câu sẽ lấy ảnh tên `hinh1.png`, `.jpg` hoặc `.webp`.
- **Ảnh trên GitHub (không tốn dung lượng Firebase):** bỏ ảnh vào thư mục `de-anh/`, đẩy lên GitHub, chờ trang cập nhật rồi đăng đề. Đặt tên chữ thường, không dấu.
- **Ảnh tải qua web (lưu trong Firebase):** chọn nhiều ảnh hoặc một tệp `.zip`. Ảnh chọn ở đây được ưu tiên hơn ảnh trong `de-anh/`.
- **Trộn câu:** mặc định trộn mỗi lượt làm, chỉ đổi chỗ các câu cùng loại. Thêm `SHUFFLE: NO` ở đầu đề để tắt.
- **Dung lượng:** tổng ảnh tải qua web của một đề tối đa khoảng 700 KB sau khi nén.

## Đề đặt sẵn trên GitHub (thư mục `de-thi/`)

Bỏ tệp vào `de-thi/`, đẩy lên GitHub, chờ trang cập nhật (thường 1–2 phút). Xem `de-thi/HUONG-DAN.md`.

## Lưu ý

- Ai đã mở được web đều xem được bài làm và điểm của mọi học viên, vì đây là chủ ý của thiết kế này.
- Vì không có mật khẩu, tên học viên không được xác minh. Người khác có thể gõ tên bạn để vào.
- Nếu trước đây đã tạo tài khoản quản trị trong Firebase, bạn có thể xóa tài khoản đó vì web không còn dùng đến.
