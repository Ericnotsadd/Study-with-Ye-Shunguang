/* Phần vận hành lấy từ index.html: kiểm tra tên theo danh sách lớp, lưu kết quả lên Firebase, thống kê */
const PENDING_KEY = 'sg-pending';
const SG_COLLECTION = 'sg_results';
let sgDb = null;

const nrm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
function rosterMatch(input) {
  const words = [...new Set(nrm(input).split(' ').filter(Boolean))];
  if (!words.length) return null;
  const need = Math.min(CONFIG.MIN_MATCH, words.length);
  let best = null, bestN = 0;
  STUDENTS.forEach(st => {
    const sw = new Set(nrm(st).split(' '));
    const n = words.filter(w => sw.has(w)).length;
    if (n >= need && n > bestN) { best = st; bestN = n; }
  });
  return best;
}

/* Đăng nhập: chỉ cho tên có trong danh sách lớp */
const _login0 = login;
login = function () {
  _login0();
  const f = root.querySelector('form');
  if (!f) return;
  const submit0 = f.onsubmit;
  f.insertAdjacentHTML('beforeend', '<p class="error" id="lerr"></p>');
  f.onsubmit = e => {
    e.preventDefault();
    const box = f.elements.namedItem('name');
    const st = rosterMatch(box.value);
    if (!st) { document.querySelector('#lerr').textContent = 'Tên này không có trong danh sách lớp 11B02. Hãy nhập lại họ tên.'; return; }
    box.value = st;
    submit0(e);
  };
};
logout = function () {
  try { localStorage.removeItem('sg-name'); } catch (e) {}
  user = ''; page = 'login'; render();
};

/* Firebase: cùng dự án với index.html, lưu vào bộ sưu tập riêng sg_results */
function fbDb() {
  if (sgDb) return sgDb;
  if (typeof firebase === 'undefined' || !CONFIG.firebase) return null;
  if (!firebase.apps.length) firebase.initializeApp(CONFIG.firebase);
  sgDb = firebase.firestore();
  return sgDb;
}
const pendingList = () => { try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '[]'); } catch (e) { return []; } };
const setPending = a => { try { localStorage.setItem(PENDING_KEY, JSON.stringify(a)); } catch (e) {} };

async function syncPending() {
  const db = fbDb();
  if (!db) throw Error('Chưa kết nối Firebase');
  const left = [];
  for (const r of pendingList()) {
    try { await db.collection(SG_COLLECTION).doc(r.id).set(r); }
    catch (e) { left.push(r); }
  }
  setPending(left);
  if (left.length) throw Error('Còn kết quả chưa gửi');
}
async function queueResult(r) {
  setPending(pendingList().concat(r));
  await syncPending();
}

/* Thống kê trực tuyến: học sinh xem bài của mình, quản trị xem cả lớp */
async function onlineHistory(all) {
  const box = document.querySelector('#online-results');
  if (!box) return;
  box.innerHTML = '<p class="muted">Đang tải…</p>';
  let rows;
  const db = fbDb();
  try {
    if (db) {
      let q = db.collection(SG_COLLECTION);
      if (!all) q = q.where('name', '==', user);
      rows = (await q.get()).docs.map(d => d.data());
    } else rows = records();
  } catch (e) { rows = records(); }
  rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!rows.length) { box.innerHTML = '<p class="muted">Chưa có kết quả.</p>'; return; }
  const avg = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : '–';
  const fmt = d => { const x = new Date(d); return isNaN(x) ? String(d) : x.toLocaleString('vi-VN'); };
  if (all) {
    const by = {};
    rows.forEach(r => { (by[r.name || user] = by[r.name || user] || []).push(Number(r.score) || 0); });
    box.innerHTML = '<div class="card">' + Object.keys(by).sort((a, b) => a.localeCompare(b, 'vi')).map(n =>
      '<div class="review"><strong>' + esc(n) + '</strong> · ' + by[n].length + ' bài · trung bình ' + avg(by[n]) + '</div>').join('') + '</div>';
  } else {
    box.innerHTML = '<div class="card">' + rows.map(r =>
      '<div class="review"><strong>' + esc(r.title) + '</strong> · ' + esc(r.mode) + ' · ' + esc(r.score) + '/10<br><small>' + esc(fmt(r.date)) + '</small></div>').join('') + '</div>';
  }
}
