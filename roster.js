/* Danh sách lớp lưu trong Firestore.
   names/{tên không dấu}: kiểm tra một họ tên, không liệt kê được.
   list/all: cả danh sách, chỉ thành viên hoặc admin đọc được. */
const F_NAMES='ye_shunguang_roster_names',F_LIST='ye_shunguang_roster_list',F_MEMBER='ye_shunguang_members';

function setRoster(names){STUDENTS.splice(0,STUDENTS.length,...new Set([CONFIG.ADMIN,...names]));}
async function readRoster(){
 const d=await fbDb().collection(F_LIST).doc('all').get();
 if(d.exists)setRoster(d.data().names);
}
/* trả về họ tên chuẩn, hoặc null nếu không có trong lớp */
async function joinClass(typed){
 await ysInitAuth();
 const key=nrm(typed);
 if(!key||key.includes('/'))return null;
 const found=await fbDb().collection(F_NAMES).doc(key).get();
 if(!found.exists)return null;
 await fbDb().collection(F_MEMBER).doc(uidNow()).set({key});
 await readRoster();
 return found.data().name;
}
const redraw=()=>{if(user&&page!=='quiz'&&page!=='forum'&&page!=='profile')render();};

const rosterLogin=login;
login=function(){
 rosterLogin();
 const f=root.querySelector('form');if(!f)return;
 const next=f.onsubmit,nameBox=f.elements.namedItem('name'),err=f.querySelector('#ysErr');
 const say=m=>{err.textContent=m;err.hidden=!m;};
 f.onsubmit=async e=>{
  e.preventDefault();say('');
  if(isAdminName(nameBox.value))return next(e);
  try{
   const name=await joinClass(nameBox.value);
   if(!name){say('Tên không có trong danh sách. Hãy nhập đầy đủ họ tên.');return;}
   nameBox.value=name;
   return next(e);
  }catch(x){say('Chưa kiểm tra được danh sách lớp: '+(x.code||x.message));}
 };
};

/* admin đăng nhập xong thì nạp danh sách */
if(fbAuth())fbAuth().onAuthStateChanged(async u=>{
 if(u?.email!==CONFIG.ADMIN_EMAIL)return;
 try{await readRoster();redraw();}catch(e){console.warn('Chưa nạp được danh sách lớp:',e.code||e.message);}
});

/* tên đã nhớ trên máy: nạp lại danh sách, không còn trong lớp thì đăng nhập lại */
(async()=>{
 const name=user;if(!name||name===CONFIG.ADMIN)return;
 try{
  if(await joinClass(name))redraw();
  else if(user===name){stop();active=null;logout();}
 }catch(e){console.warn('Chưa nạp được danh sách lớp:',e.code||e.message);}
})();

/* admin sửa danh sách ngay trên web, trang Hồ sơ */
async function saveRoster(names){
 const db=fbDb(),keys=new Map();
 for(const n of names){
  const k=nrm(n);
  if(k.includes('/'))throw Error('Tên không được chứa dấu "/": '+n);
  if(keys.has(k))throw Error('Hai tên trùng nhau khi bỏ dấu: '+keys.get(k)+' và '+n);
  keys.set(k,n);
 }
 const old=await db.collection(F_LIST).doc('all').get(),batch=db.batch();
 (old.exists?old.data().names:[]).filter(n=>!keys.has(nrm(n))).forEach(n=>batch.delete(db.collection(F_NAMES).doc(nrm(n))));
 keys.forEach((n,k)=>batch.set(db.collection(F_NAMES).doc(k),{name:n}));
 batch.set(db.collection(F_LIST).doc('all'),{names});
 await batch.commit();
 setRoster(names);
}
function rosterCard(box){
 box.insertAdjacentHTML('beforeend','<form class="card section"><h3>Danh sách lớp</h3><label>Mỗi dòng một họ tên<textarea rows="12" required></textarea></label><button class="primary">Lưu danh sách</button><p></p></form>');
 const f=box.lastElementChild,area=f.querySelector('textarea'),note=f.querySelector('p'),button=f.querySelector('button');
 button.disabled=true;
 readRoster().then(()=>{area.value=STUDENTS.join('\n');button.disabled=false;})
  .catch(x=>{note.textContent='Không đọc được danh sách: '+(x.code||x.message);});
 f.onsubmit=async e=>{e.preventDefault();
  const names=[...new Set(area.value.split('\n').map(s=>s.trim().replace(/\s+/g,' ')).filter(Boolean))];
  try{if(!isRealAdmin())throw Error('Cần đăng nhập admin bằng mật khẩu.');
   await saveRoster(names);note.textContent='Đã lưu '+names.length+' tên. Tải lại trang để các mục khác cập nhật.';
  }catch(x){note.textContent='Không lưu được: '+(x.code||x.message);}
 };
}
const rosterProfile=profilePage;
profilePage=function(box){rosterProfile(box);if(user===CONFIG.ADMIN)rosterCard(box);};
