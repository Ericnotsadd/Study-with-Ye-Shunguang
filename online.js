/* Vận hành:
   - Học viên nhập tên trong danh sách. Mỗi trình duyệt có một tài khoản ẩn danh để lưu bài làm, nên học viên xem được bài làm trên thiết bị đó.
   - Quản trị đăng nhập bằng email và mật khẩu (Firebase Authentication). Quyền quản trị lấy từ tài khoản Firebase, không lấy từ bộ nhớ trình duyệt.
   - Quy tắc Firestore quyết định ai đọc được gì. File này chỉ điều khiển giao diện. */
const PENDING_KEY = 'ys-pending';
const YS_COLLECTION = 'ye_shunguang_results';
const ADMIN_PAGES = ['stats', 'students'];
let ysDb = null;
let YS_ADMIN = true; // mọi người đều xem được các mục xem bài làm (chỉ đọc)
let ysAuthReady = null;
let ysAuthError = '';
let ysRows = [], ysSelected = null, ysNames = [];


const nrm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
/* Gõ tắt: chữ cái đầu của cả họ tên (ntd, NTD), hoặc từ 2 thành phần tên trở lên (Tuấn Dũng, Nguyễn Dũng).
   Mỗi cách gõ là một "bí danh" bắt đầu bằng dấu ~; các từ được xếp lại nên gõ đảo thứ tự vẫn nhận. */
function aliasKey(input) {
  const words = nrm(input).split(' ');
  return '~' + words.sort().join(' ');
}
function aliasesOf(name) {
  const words = nrm(name).split(' ').slice(0, 8);
  if (words.length < 2) return [];
  const out = new Set(['~' + words.map(w => w[0]).join('')]);
  for (let mask = 1; mask < (1 << words.length); mask++) {
    const part = words.filter((w, i) => mask & (1 << i));
    if (part.length >= 2) out.add('~' + part.sort().join(' '));
  }
  return [...out];
}
/* đúng cả họ tên thì nhận ngay; gõ tắt chỉ nhận khi khớp đúng một người */
function rosterMatch(input) {
  const typed = nrm(input);
  if (!typed) return null;
  const exact = STUDENTS.find(st => nrm(st) === typed);
  if (exact) return exact;
  const key = aliasKey(typed);
  const found = STUDENTS.filter(st => aliasesOf(st).includes(key));
  return found.length === 1 ? found[0] : null;
}

/* Firebase và tài khoản */
function fbDb() {
  if (ysDb) return ysDb;
  if (typeof firebase === 'undefined' || !CONFIG.firebase) return null;
  if (!firebase.apps.length) firebase.initializeApp(CONFIG.firebase);
  ysDb = firebase.firestore();
  return ysDb;
}
function fbAuth() { return fbDb() ? firebase.auth() : null; }
const uidNow = () => { const a = fbAuth(); return a && a.currentUser ? a.currentUser.uid : ''; };

function ysInitAuth() {
  if (ysAuthReady) return ysAuthReady;
  const auth = fbAuth();
  if (!auth) return (ysAuthReady = Promise.resolve());
  ysAuthReady = new Promise(resolve => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    auth.onAuthStateChanged(async u => {
      if (!u) {
        try { await auth.signInAnonymously(); ysAuthError = ''; }
        catch (e) { ysAuthError = e.code || e.message || 'lỗi không xác định'; finish(); }
        return;
      }
      ysAuthError = '';
      finish();
      if (user) render();
    });
    setTimeout(finish, 8000);
  });
  return ysAuthReady;
}

ysInitAuth();

/* gõ tắt ra tên quản trị cũng phải nhập mật khẩu */
const isAdminName = v => rosterMatch(v) === CONFIG.ADMIN;

/* Đăng nhập: học viên theo danh sách; tên quản trị phải nhập thêm mật khẩu */
const _login0 = login;
login = function () {
  _login0();
  const f = root.querySelector('form');
  if (!f) return;
  const submit0 = f.onsubmit;
  const nameBox = f.elements.namedItem('name');
  nameBox.closest('label').insertAdjacentHTML('afterend',
    '<label id="ysPwl" hidden>Mật khẩu<input type="password" name="pw" autocomplete="current-password"></label><p class="error" id="ysErr" hidden></p>');
  const pwl = document.querySelector('#ysPwl'), errEl = document.querySelector('#ysErr');
  const err = m => { errEl.textContent = m; errEl.hidden = !m; };
  nameBox.addEventListener('input', () => { pwl.hidden = !isAdminName(nameBox.value); });
  f.onsubmit = async e => {
    e.preventDefault();
    err('');
    const typed = nameBox.value.trim();
    if (isAdminName(typed)) {
      const auth = fbAuth();
      if (!auth || !CONFIG.ADMIN_EMAIL) { err('Chưa cấu hình Firebase hoặc tài khoản đăng nhập.'); return; }
      try { await auth.signInWithEmailAndPassword(CONFIG.ADMIN_EMAIL, f.elements.namedItem('pw').value); }
      catch (x) { err('Sai mật khẩu.'); return; }
      nameBox.value = CONFIG.ADMIN;
      submit0(e);
      return;
    }
    const st = rosterMatch(typed);
    if (!st) { err('Tên không có trong danh sách hoặc trùng với nhiều người. Hãy nhập đầy đủ họ tên.'); return; }
    nameBox.value = st;
    submit0(e);
  };
};

/* Đăng xuất: tài khoản quản trị được đăng xuất; tài khoản ẩn danh của thiết bị được giữ lại (lịch sử gắn với nó)
   nhưng phiên mật khẩu và tư cách thành viên của máy này bị xóa */
logout = function () {
  try { localStorage.removeItem('sg-name'); } catch (e) {}
  user = ''; page = 'login';
  const auth = fbAuth();
  if (auth && auth.currentUser && auth.currentUser.isAnonymous) {
    ['ye_shunguang_sessions', 'ye_shunguang_members'].forEach(c => fbDb().collection(c).doc(uidNow()).delete()
      .catch(e => console.warn('Không xóa được phiên đăng nhập:', e.code || e.message)));
  }
  if (auth && auth.currentUser && !auth.currentUser.isAnonymous) auth.signOut().catch(() => {}).finally(() => render());
  else render();
};

/* Chặn trang quản trị với học viên */
const _go0 = go;
go = function (p) {
  if (ADMIN_PAGES.includes(p) && !YS_ADMIN) p = 'history';
  _go0(p);
  if (p === 'students') studentsPanel();
};

const _render0 = render;
render = function () { _render0(); document.body.classList.toggle('sg-admin', YS_ADMIN); };

/* Đọc dữ liệu: học viên chỉ lấy bài của thiết bị mình; quản trị lấy tất cả */
const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Error(msg)), ms))]);

/* bản ghi do máy khách gửi lên nên có thể sai kiểu: bỏ qua để một bản ghi hỏng không làm sập cả trang */
const validRow = r => typeof r.name === 'string' && !!r.name && typeof r.title === 'string' && r.score >= 0 && r.score <= 10;

async function fetchRows(all) {
  if (typeof firebase === 'undefined') throw Error('Không tải được thư viện Firebase. Trình duyệt hoặc tiện ích có thể đang chặn gstatic.com.');
  await ysInitAuth();
  const db = fbDb();
  if (!db) throw Error('Chưa kết nối Firebase: kiểm tra sheets-config.js.');
  if (!uidNow()) throw Error(ysAuthError
    ? 'Không đăng nhập ẩn danh được (' + ysAuthError + '). Vào Firebase → Authentication → Sign-in method và bật Anonymous, rồi tải lại trang.'
    : 'Chưa đăng nhập ẩn danh được (hết thời gian chờ). Kiểm tra mạng hoặc tắt tiện ích chặn quảng cáo rồi tải lại trang.');
  let q = db.collection(YS_COLLECTION);
  if (!all || !YS_ADMIN) q = q.where('uid', '==', uidNow());
  try {
    const snap = await withTimeout(q.get(), 15000, 'Hết thời gian chờ Firestore. Có thể trình duyệt hoặc tiện ích đang chặn firestore.googleapis.com. Tắt chặn cho trang này rồi tải lại.');
    return snap.docs.map(d => d.data()).filter(validRow);
  } catch (e) {
    if (e.code === 'permission-denied') throw Error('Firestore từ chối đọc dữ liệu. Vào Firestore → Rules, dán quy tắc mới và bấm Publish.');
    throw e;
  }
}

/* Giữ tối đa 20 bài mới nhất của mỗi người (chỉ xóa được bài gửi từ thiết bị này) */
const MAX_HISTORY = 20;
async function trimHistory(name) {
  const db = fbDb(), uid = uidNow();
  if (!db || !uid) return;
  const snap = await withTimeout(db.collection(YS_COLLECTION).where('uid', '==', uid).get(), 15000, 'timeout');
  const mine = snap.docs.filter(d => d.data().name === name)
    .sort((a, b) => String(b.data().date).localeCompare(String(a.data().date)));
  await withTimeout(Promise.all(mine.slice(MAX_HISTORY).map(d => d.ref.delete())), 15000, 'timeout');
}

/* Gửi kết quả: lưu tạm trên máy, đẩy lên Firestore; lỗi thì giữ lại để thử lại */
const pendingList = () => { try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '[]'); } catch (e) { return []; } };
const setPending = a => { try { localStorage.setItem(PENDING_KEY, JSON.stringify(a)); } catch (e) {} };
async function syncPending() {
  await ysInitAuth();
  const db = fbDb();
  if (!db) throw Error('Chưa kết nối Firebase.');
  const left = [], sent = new Set();
  for (const r of pendingList()) {
    try { await db.collection(YS_COLLECTION).doc(r.id).set(r); sent.add(r.name); }
    catch (e) { left.push(r); }
  }
  setPending(left);
  for (const name of sent) await trimHistory(name).catch(e => console.warn('Không xóa được bài cũ:', e.code || e.message));
  if (left.length) throw Error('Còn kết quả chưa gửi.');
}
async function queueResult(r) {
  await ysInitAuth();
  r.uid = uidNow();
  setPending(pendingList().concat(r));
  await syncPending();
}

/* Hiển thị */
const fmtDate = d => { const x = new Date(d); return isNaN(x) ? String(d) : x.toLocaleString('vi-VN'); };
function resultCards(rows) {
  return rows.slice().reverse().map(r =>
    '<article class="card"><span class="tag">' + esc(r.mode) + '</span><h3>' + esc(r.title) + '</h3><p>' + showName(r.name) + ' · ' + esc(r.subject) + ' · ' + esc(r.score) + '/10</p><small>' + esc(fmtDate(r.date)) + '</small></article>'
  ).join('') || '<div class="card">Chưa có kết quả.</div>';
}

/* Lịch sử của tôi (học viên) hoặc thống kê lớp (quản trị) */
async function onlineHistory(all = false) {
  const el = document.querySelector('#online-results');
  if (!el) return;
  el.textContent = 'Đang tải kết quả…';
  try {
    await syncPending().catch(() => {});
    const rows = await fetchRows(all);
    if (!el.isConnected) return;
    rows.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    if (all && YS_ADMIN) drawStats(el, rows);
    else el.innerHTML = resultCards(rows);
  } catch (e) {
    el.innerHTML = '<p class="error">' + esc(e.message) + '</p><button onclick="onlineHistory(' + !!all + ')">Thử lại</button>';
  }
}

/* Thống kê lớp (quản trị): số liệu chung, rồi chọn xem theo đề (ai đã làm) hoặc từng lượt làm */
let statsTab = 'exam';
function recordHtml(name, score, subject, sub) {
  const n = Number(score) || 0, tier = n >= 8 ? 'high' : n >= 5 ? 'mid' : 'low';
  return '<div class="rec"><div class="rec-name"><strong>' + showName(name) + '</strong><span>' + esc(subject) + '</span></div>' +
    '<div class="rec-score ' + tier + '"><b>' + n.toFixed(1) + '</b><i>/ 10</i></div><small>' + sub + '</small></div>';
}
const allRecords = rows => rows.slice().reverse().map(r => recordHtml(r.name, r.score, r.subject, esc(r.title) + ' · ' + esc(r.mode) + ' · ' + esc(fmtDate(r.date)))).join('') || '<div class="card">Chưa có kết quả.</div>';
function byExamHtml(rows) {
  const byExam = Object.create(null);
  rows.forEach(r => { (byExam[r.title] = byExam[r.title] || []).push(r); });
  return Object.keys(byExam).sort((a, b) => a.localeCompare(b, 'vi')).map(title => {
    const list = byExam[title], people = Object.create(null);
    list.forEach(r => {
      const p = people[r.name] = people[r.name] || { n: 0, best: -1, last: '' };
      p.n++;
      p.best = Math.max(p.best, Number(r.score) || 0);
      if (String(r.date) > p.last) p.last = String(r.date);
    });
    const names = Object.keys(people).sort((a, b) => a.localeCompare(b, 'vi'));
    const lines = names.map(n => recordHtml(n, people[n].best, list[0].subject, 'làm ' + people[n].n + ' lần · gần nhất ' + esc(fmtDate(people[n].last)))).join('');
    return '<div class="card section"><span class="tag">' + esc(list[0].subject) + '</span><h3>' + esc(title) + '</h3><p class="muted">' + list.length + ' lượt làm · ' + names.length + ' học viên</p>' + lines + '</div>';
  }).join('') || '<div class="card section">Chưa có ai làm bài.</div>';
}
function drawStats(el, rows) {
  const names = new Set(rows.map(r => r.name)).size;
  const avg = rows.length ? (rows.reduce((s, r) => s + Number(r.score), 0) / rows.length).toFixed(2) : '—';
  const tab = (k, label) => '<button type="button" data-tab="' + k + '" class="' + (statsTab === k ? 'primary' : '') + '">' + label + '</button>';
  el.innerHTML = '<div class="grid stat-top"><div class="card">Lượt làm <h2>' + rows.length + '</h2></div><div class="card">Học viên <h2>' + names + '</h2></div><div class="card stat-key">Điểm trung bình <h2>' + avg + '</h2></div></div>' +
    '<div class="actions">' + tab('exam', 'Theo đề: ai đã làm') + tab('all', 'Tất cả lượt làm') + '</div>' +
    '<section class="section">' + (statsTab === 'exam' ? byExamHtml(rows) : '<div class="card">' + allRecords(rows) + '</div>') + '</section>';
  el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { statsTab = b.dataset.tab; drawStats(el, rows); });
}

/* Lịch sử học viên (quản trị): chọn một bạn để xem toàn bộ bài đã làm */
async function studentsPanel() {
  const el = document.querySelector('#online-results');
  if (!el) return;
  el.textContent = 'Đang tải…';
  try {
    ysRows = await fetchRows(true);
    if (!el.isConnected) return;
    drawStudents();
  } catch (e) { el.innerHTML = '<p class="error">' + esc(e.message) + '</p>'; }
}
function drawStudents() {
  const el = document.querySelector('#online-results');
  if (!el) return;
  const by = Object.create(null);
  ysRows.forEach(r => { (by[r.name] = by[r.name] || []).push(r); });
  ysNames = Object.keys(by).sort((a, b) => a.localeCompare(b, 'vi'));
  if (!ysNames.length) { el.innerHTML = '<div class="card">Chưa có học viên nào làm bài.</div>'; return; }
  if (!ysSelected || !by[ysSelected]) ysSelected = ysNames[0];
  const list = ysNames.map((n, i) =>
    '<button class="' + (n === ysSelected ? 'active' : '') + '" style="display:block;width:100%;text-align:left;margin-bottom:6px" onclick="pickStudent(' + i + ')">' + showName(n) + ' <small>(' + by[n].length + ')</small></button>').join('');
  const rows = by[ysSelected].slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const avg = (rows.reduce((s, r) => s + Number(r.score), 0) / rows.length).toFixed(2);
  const cards = rows.map(r =>
    '<article class="card"><span class="tag">' + esc(r.mode) + '</span><h3>' + esc(r.title) + '</h3><p>' + esc(r.score) + '/10</p><small>' + esc(fmtDate(r.date)) + '</small></article>').join('');
  el.innerHTML = '<div class="students" style="display:grid;grid-template-columns:minmax(200px,260px) minmax(0,1fr);gap:16px;align-items:start"><div class="card students-list">' + list + '</div><div><h2>' + showName(ysSelected) + '</h2><p class="muted">' + rows.length + ' bài · điểm trung bình ' + avg + '</p><section class="section grid">' + cards + '</section></div></div>';
}
function pickStudent(i) { ysSelected = ysNames[i]; drawStudents(); }
