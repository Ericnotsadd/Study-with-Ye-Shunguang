/* Cấu hình từ index.html: admin, số chữ khớp tên, Firebase */
const CONFIG = {
  ADMIN: "Nguyễn Tuấn Dũng",
  ADMIN_EMAIL: "nguyendung3263@gmail.com",
  MIN_MATCH: 2, 
  firebase: {
    apiKey: "AIzaSyBtrn95y4OT_1DqG-xEtnEjhC6rl5XFO2g",
    authDomain: "ye-shunguang.firebaseapp.com",
    projectId: "ye-shunguang",
    storageBucket: "ye-shunguang.firebasestorage.app",
    messagingSenderId: "369446232368",
    appId: "1:369446232368:web:0478aefeadaf02033f28f5",
    measurementId: "G-S7PY08JYDS"
  }
};
/* Danh sách lớp nằm trong Firestore, roster.js nạp vào mảng này sau khi đăng nhập. */
const STUDENTS = [CONFIG.ADMIN];
