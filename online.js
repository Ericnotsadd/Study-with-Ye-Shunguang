/* Vận hành: học viên đăng nhập theo danh sách (nếu có), quản trị đăng nhập bằng Firebase Authentication,
   kết quả lưu trên Firestore (bộ ye_shunguang_results). File này nạp SAU app.js nên ghi đè login/logout/go/render. */
const PENDING_KEY = 'ys-pending';
const YS_COLLECTION = 'ye_shunguang_results';
let ysDb = null;
let YS_ADMIN = localStorage.getItem('ys-admin') === '1';

/* Ẩn "Thống kê lớp" với học viên: chỉ thêm quy tắc CSS, không đổi giao diện gốc */
const ysStyle = document.createElement('style');
ysStyle.textContent = 'body:not(.sg-admin) [onclick*="stats"]{display:none!important}';
document.head.append(ysStyle);

const nrm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
const isAdminName = v => nrm(v) === nrm(CONFIG.ADMIN);
function rosterMatch(input) {
  if (!STUDENTS.length) return input.trim() || null;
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

/* Firebase */
function fbDb() {
  if (ysDb) return ysDb;
  if (typeof firebase === 'undefined' || !CONFIG.firebase) return null;
  if (!firebase.apps.length) firebase.initializeApp(CONFIG.firebase);
  ysDb = firebase.firestore();
  return ysDb;
}
function fbAuth() { return fbDb() ? firebase.auth() : null; }

/* Đăng nhập: học viên theo danh sách; quản trị nhập thêm mật khẩu (hiện khi nhập đúng tên quản trị) */
const _login0 = login;
login = function () {
  _login0();
  const f = root.querySelector('form');
  if (!f) return;
  const submit0 = f.onsubmit;
  const nameBox = f.elements.namedItem('name');
  nameBox.closest('label').insertAdjacentHTML('afterend',
    '<label id="ysPwl" hidden>Mật khẩu quản trị<input type="password" name="pw" autocomplete="current-password"></label><p class="error" id="ysErr" hidden></p>');
  const pwl = document.querySelector('#ysPwl'), errEl = document.querySelector('#ysErr');
  const err = m => { errEl.textContent = m; errEl.hidden = !m; };
  nameBox.addEventListener('input', () => { pwl.hidden = !isAdminName(nameBox.value); });
  f.onsubmit = async e => {
    e.preventDefault();
    err('');
    const typed = nameBox.value.trim();
    if (isAdminName(typed)) {
      const auth = fbAuth();
      if (!auth || !CONFIG.ADMIN_EMAIL) { err('Chưa cấu hình Firebase hoặc email quản trị.'); return; }
      try { await auth.signInWithEmailAndPassword(CONFIG.ADMIN_EMAIL, f.elements.namedItem('pw').value); }
      catch (x) { err('Sai mật khẩu quản trị.'); return; }
      YS_ADMIN = true; localStorage.setItem('ys-admin', '1');
      nameBox.value = CONFIG.ADMIN;
      submit0(e);
      return;
    }
    const st = rosterMatch(typed);
    if (!st) { err('Tên này không có trong danh sách học viên. Hãy nhập lại họ tên.'); return; }
    YS_ADMIN = false; localStorage.removeItem('ys-admin');
    nameBox.value = st;
    submit0(e);
  };
};

/* Đăng xuất: xóa quyền quản trị và đăng xuất Firebase */
logout = function () {
  try { localStorage.removeItem('sg-name'); localStorage.removeItem('ys-admin'); } catch (e) {}
  YS_ADMIN = false; user = ''; page = 'login';
  const auth = fbAuth();
  if (auth) auth.signOut().catch(() => {}).finally(() => render());
  else render();
};

/* Học viên không vào được "Thống kê lớp" và "Ai đã làm bài" */
const _go0 = go;
go = function (p) {
  if ((p === 'stats' || p === 'who') && !YS_ADMIN) p = 'history';
  _go0(p);
  if (p === 'who') whoPanel();
};

/* Gắn lớp cho body để phân quyền giao diện */
const _render0 = render;
render = function () { _render0(); document.body.classList.toggle('sg-admin', YS_ADMIN); };

/* Gửi kết quả: lưu tạm trên máy, đẩy lên Firestore; lỗi thì giữ lại để thử lại */
const pendingList = () => { try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '[]'); } catch (e) { return []; } };
const setPending = a => { try { localStorage.setItem(PENDING_KEY, JSON.stringify(a)); } catch (e) {} };
async function syncPending() {
  const db = fbDb();
  if (!db) throw Error('Chưa kết nối Firebase.');
  const left = [];
  for (const r of pendingList()) {
    try { await db.collection(YS_COLLECTION).doc(r.id).set(r); }
    catch (e) { left.push(r); }
  }
  setPending(left);
  if (left.length) throw Error('Còn kết quả chưa gửi.');
}
async function queueResult(r) {
  setPending(pendingList().concat(r));
  await syncPending();
}

/* Thống kê: học viên xem bài của mình; quản trị xem cả lớp */
const fmtDate = d => { const x = new Date(d); return isNaN(x) ? String(d) : x.toLocaleString('vi-VN'); };
function resultCards(rows) {
  return rows.slice().reverse().map(r =>
    '<article class="card"><span class="tag">' + esc(r.mode) + '</span><h3>' + esc(r.title) + '</h3><p>' + esc(r.name) + ' · ' + esc(r.subject) + ' · ' + esc(r.score) + '/10</p><small>' + esc(fmtDate(r.date)) + ' · Sự kiện giám sát: ' + esc(r.events) + '</small></article>'
  ).join('') || '<div class="card">Chưa có kết quả.</div>';
}
async function onlineHistory(all = false) {
  const el = document.querySelector('#online-results');
  if (!el) return;
  el.textContent = 'Đang tải kết quả…';
  try {
    await syncPending().catch(() => {});
    const db = fbDb();
    if (!db) throw Error('Chưa kết nối Firebase nên chưa tải được kết quả.');
    let q = db.collection(YS_COLLECTION);
    if (!all || !YS_ADMIN) q = q.where('name', '==', user);
    const rows = (await q.get()).docs.map(d => d.data());
    if (!el.isConnected) return;
    rows.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    if (all && YS_ADMIN) {
      const names = new Set(rows.map(r => r.name)).size;
      const avg = rows.length ? (rows.reduce((s, r) => s + Number(r.score), 0) / rows.length).toFixed(2) : '—';
      el.innerHTML = '<div class="grid"><div class="card">Lượt làm <h2>' + rows.length + '</h2></div><div class="card">Học viên <h2>' + names + '</h2></div><div class="card">Điểm trung bình <h2>' + avg + '</h2></div></div><section class="section">' + resultCards(rows) + '</section>';
    } else el.innerHTML = resultCards(rows);
  } catch (e) {
    el.innerHTML = '<p class="error">' + esc(e.message) + '</p><button onclick="onlineHistory(' + !!all + ')">Thử lại</button>';
  }
}

/* Ai đã làm bài (chỉ quản trị): gom theo từng đề, mỗi học viên có số lần làm, điểm cao nhất và lần gần nhất */
async function whoPanel() {
  const el = document.querySelector('#online-results');
  if (!el) return;
  el.textContent = 'Đang tải…';
  try {
    const db = fbDb();
    if (!db) throw Error('Chưa kết nối Firebase.');
    const rows = (await db.collection(YS_COLLECTION).get()).docs.map(d => d.data());
    if (!el.isConnected) return;
    const byExam = {};
    rows.forEach(r => { (byExam[r.title] = byExam[r.title] || []).push(r); });
    const exams = Object.keys(byExam).sort((a, b) => a.localeCompare(b, 'vi'));
    if (!exams.length) { el.innerHTML = '<div class="card">Chưa có ai làm bài.</div>'; return; }
    el.innerHTML = exams.map(title => {
      const list = byExam[title], people = {};
      list.forEach(r => {
        const p = people[r.name] = people[r.name] || { n: 0, best: -1, last: '' };
        p.n++;
        p.best = Math.max(p.best, Number(r.score) || 0);
        if (String(r.date) > p.last) p.last = String(r.date);
      });
      const names = Object.keys(people).sort((a, b) => a.localeCompare(b, 'vi'));
      const lines = names.map(n => '<div class="review"><strong>' + esc(n) + '</strong> · làm ' + people[n].n + ' lần · điểm cao nhất ' + people[n].best.toFixed(1) + ' · gần nhất ' + esc(fmtDate(people[n].last)) + '</div>').join('');
      return '<section class="section"><div class="card"><span class="tag">' + esc(list[0].subject) + '</span><h3>' + esc(title) + '</h3><p class="muted">' + list.length + ' lượt làm · ' + names.length + ' học viên</p>' + lines + '</div></section>';
    }).join('');
  } catch (e) {
    el.innerHTML = '<p class="error">' + esc(e.message) + '</p>';
  }
}
