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
/* Máy chưa đăng nhập không đọc được cả danh sách, nên bí danh được lưu sẵn thành từng mục để tra.
   Bí danh trùng nhiều người được lưu với name rỗng. */
function buildAliases(names){
 const map=new Map();
 for(const n of new Set([CONFIG.ADMIN,...names]))
  for(const a of aliasesOf(n))map.set(a,map.has(a)&&map.get(a)!==n?'':n);
 return map;
}
/* {name}: nhận ra một người; {many:true}: trùng nhiều người; {}: không thấy */
async function resolveName(typed){
 await ysInitAuth();
 const key=nrm(typed);
 if(!key||key.includes('/'))return {};
 const names=fbDb().collection(F_NAMES);
 const full=await names.doc(key).get();
 if(full.exists)return {name:full.data().name};
 const short=await names.doc(aliasKey(key)).get();
 if(short.exists)return short.data().name?{name:short.data().name}:{many:true};
 /* chưa tạo bí danh thì riêng admin vẫn gõ tắt được (còn phải đúng mật khẩu) */
 return isAdminName(typed)?{name:CONFIG.ADMIN}:{};
}
/* ghi theo đợt vì Firestore giới hạn 500 thao tác mỗi lần */
async function writeAliases(names,oldNames=[]){
 const db=fbDb(),map=buildAliases(names);
 const ops=[...buildAliases(oldNames).keys()].filter(a=>!map.has(a)).map(a=>[a,null]).concat([...map]);
 for(let i=0;i<ops.length;i+=400){
  const batch=db.batch();
  ops.slice(i,i+400).forEach(([a,n])=>{const ref=db.collection(F_NAMES).doc(a);if(n===null)batch.delete(ref);else batch.set(ref,{name:n});});
  await batch.commit();
 }
 try{localStorage.setItem('sg-alias',JSON.stringify([...map]));}catch(e){}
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
  try{
   const found=await resolveName(nameBox.value);
   if(found.name===CONFIG.ADMIN){nameBox.value=CONFIG.ADMIN;return next(e);}
   /* không phải admin thì ẩn ô mật khẩu đã hiện lúc đang gõ */
   if(isAdminName(nameBox.value))f.querySelector('#ysPwl').hidden=true;
   if(found.many){say('Có nhiều người trùng. Hãy nhập thêm thành phần tên, hoặc đầy đủ họ tên.');return;}
   const name=found.name&&await joinClass(found.name);
   if(!name){say('Tên không có trong danh sách. Hãy nhập chữ cái đầu (ví dụ ntd), ít nhất 2 thành phần tên, hoặc đầy đủ họ tên.');return;}
   nameBox.value=name;
   return next(e);
  }catch(x){say('Chưa kiểm tra được danh sách lớp: '+(x.code||x.message));}
 };
};

/* admin đăng nhập xong thì nạp danh sách */
if(fbAuth())fbAuth().onAuthStateChanged(async u=>{
 if(u?.email!==CONFIG.ADMIN_EMAIL)return;
 try{
  await readRoster();redraw();
  /* danh sách lưu từ trước chưa có bí danh: tạo một lần khi admin vào */
  let saved='';try{saved=localStorage.getItem('sg-alias');}catch(e){}
  if(saved!==JSON.stringify([...buildAliases(STUDENTS)]))await writeAliases(STUDENTS);
 }catch(e){console.warn('Chưa nạp được danh sách lớp hoặc bí danh:',e.code||e.message);}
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
 await writeAliases(names,old.exists?old.data().names:[]);
}
function rosterCard(box){
 box.insertAdjacentHTML('beforeend','<form class="card section"><h3>Danh sách lớp</h3><label>Mỗi dòng một họ tên<textarea rows="12" required></textarea></label><button class="primary">Lưu danh sách</button><p></p></form>');
 const f=box.lastElementChild,area=f.querySelector('textarea'),note=f.querySelector('p'),button=f.querySelector('button');
 button.disabled=true;
 readRoster().then(async()=>{area.value=STUDENTS.join('\n');button.disabled=false;
   try{await writeAliases(STUDENTS);note.textContent='Đăng nhập gõ tắt đã sẵn sàng.';}
   catch(x){note.textContent='Chưa bật được đăng nhập gõ tắt: '+(x.code||x.message);}
  })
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
