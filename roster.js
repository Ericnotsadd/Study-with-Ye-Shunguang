/* Danh sách lớp lưu trong Firestore.
   names/{tên không dấu}: kiểm tra một họ tên hoặc bí danh (chữ cái đầu / tổ hợp từ 2 thành phần), không liệt kê được.
   list/all: cả danh sách, chỉ thành viên hoặc admin đọc được. */
const F_NAMES='ye_shunguang_roster_names',F_LIST='ye_shunguang_roster_list',F_MEMBER='ye_shunguang_members';
const ALIAS_INIT='init__',ALIAS_PART='part__';

function setRoster(names){STUDENTS.splice(0,STUDENTS.length,...new Set([CONFIG.ADMIN,...names]));}
async function readRoster(){
 const d=await fbDb().collection(F_LIST).doc('all').get();
 if(d.exists)setRoster(d.data().names);
}

/* tạo các khóa tra cứu: chữ cái đầu (init__ntd) và tổ hợp 2..n thành phần tên (part__dung_nguyen) */
function partKey(words){return ALIAS_PART+[...words].sort().join('_');}
function namePartKeys(name){
 const w=nrm(name).split(' ').filter(Boolean);
 const keys=new Set();
 if(w.length<2)return keys;
 const maxK=Math.min(w.length,4);
 const pick=(start,k,cur)=>{
  if(cur.length===k){keys.add(partKey(cur));return;}
  for(let i=start;i<w.length;i++)pick(i+1,k,[...cur,w[i]]);
 };
 for(let k=2;k<=maxK;k++)pick(0,k,[]);
 return keys;
}
function buildAliasMap(names){
 const map=new Map();
 const add=(k,n,fullKey)=>{
  if(!k||k.includes('/'))return;
  if(!map.has(k))map.set(k,{name:n,key:fullKey,ambiguous:false});
  else if(map.get(k).key!==fullKey)map.set(k,{ambiguous:true});
 };
 for(const n of names){
  const fullKey=nrm(n);
  if(!fullKey||fullKey.includes('/'))continue;
  const init=getInitials(n);
  if(init.length>=2)add(ALIAS_INIT+init,n,fullKey);
  for(const pk of namePartKeys(n))add(pk,n,fullKey);
 }
 return map;
}

/* trả về { status: 'ok'|'ambiguous'|'short'|'none', name } */
async function joinClass(typed){
 await ysInitAuth();
 const key=nrm(typed);
 if(!key||key.includes('/'))return {status:'none',name:null};
 const words=key.split(' ').filter(Boolean);
 /* nếu trình duyệt đã có danh sách lớp, ưu tiên khớp cục bộ để phản hồi tức thì */
 if(STUDENTS.length>1){
  const local=rosterMatchInfo(typed);
  if(local.status==='ok'&&local.name!==CONFIG.ADMIN){
   const memberKey=nrm(local.name);
   await fbDb().collection(F_MEMBER).doc(uidNow()).set({key:memberKey});
   await readRoster();
   return {status:'ok',name:local.name};
  }
  if(local.status==='ambiguous'||local.status==='short')return {status:local.status,name:null};
 }
 const col=fbDb().collection(F_NAMES);
 const candidates=[key];
 if(words.length===1)candidates.push(ALIAS_INIT+key);
 else candidates.push(partKey(words));
 for(const k of candidates){
  const found=await col.doc(k).get();
  if(!found.exists)continue;
  const data=found.data();
  if(data.ambiguous)return {status:'ambiguous',name:null};
  const name=data.name,memberKey=data.key||nrm(name);
  await fbDb().collection(F_MEMBER).doc(uidNow()).set({key:memberKey});
  await readRoster();
  return {status:'ok',name};
 }
 return {status:words.length===1?'short':'none',name:null};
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
   const res=await joinClass(nameBox.value);
   if(res.status==='ambiguous'){say('Có nhiều người trùng tên hoặc chữ cái đầu. Hãy nhập từ 2 thành phần đến đầy đủ họ tên để vào.');return;}
   if(res.status==='short'){say('Vui lòng nhập ít nhất 2 thành phần tên hoặc nhập chữ cái đầu (ví dụ: ntd / NTD).');return;}
   if(res.status!=='ok'){say('Tên không có trong danh sách. Hãy nhập ít nhất 2 thành phần tên hoặc chữ cái đầu.');return;}
   nameBox.value=res.name;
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
  const res=await joinClass(name);
  if(res&&res.status==='ok')redraw();
  else if(user===name){stop();active=null;logout();}
 }catch(e){console.warn('Chưa nạp được danh sách lớp:',e.code||e.message);}
})();

/* chia nhỏ batch Firestore tối đa 450 thao tác mỗi lượt */
async function commitChunks(db,ops){
 for(let i=0;i<ops.length;i+=450){
  const batch=db.batch();
  ops.slice(i,i+450).forEach(fn=>fn(batch));
  await batch.commit();
 }
}

/* admin sửa danh sách ngay trên web, trang Hồ sơ */
async function saveRoster(names){
 const db=fbDb(),keys=new Map();
 for(const n of names){
  const k=nrm(n);
  if(k.includes('/'))throw Error('Tên không được chứa dấu "/": '+n);
  if(keys.has(k))throw Error('Hai tên trùng nhau khi bỏ dấu: '+keys.get(k)+' và '+n);
  keys.set(k,n);
 }
 const old=await db.collection(F_LIST).doc('all').get();
 const oldNames=old.exists?old.data().names:[];
 const oldAliases=buildAliasMap(oldNames);
 const newAliases=buildAliasMap(names);
 const ops=[];
 oldNames.filter(n=>!keys.has(nrm(n))).forEach(n=>ops.push(b=>b.delete(db.collection(F_NAMES).doc(nrm(n)))));
 oldAliases.forEach((_,k)=>{if(!newAliases.has(k)&&!keys.has(k))ops.push(b=>b.delete(db.collection(F_NAMES).doc(k)));});
 keys.forEach((n,k)=>ops.push(b=>b.set(db.collection(F_NAMES).doc(k),{name:n,key:k})));
 newAliases.forEach((v,k)=>{if(!keys.has(k))ops.push(b=>b.set(db.collection(F_NAMES).doc(k),v));});
 ops.push(b=>b.set(db.collection(F_LIST).doc('all'),{names}));
 await commitChunks(db,ops);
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
   await saveRoster(names);note.textContent='Đã lưu '+names.length+' tên (kèm chỉ mục viết tắt & 2 thành phần). Tải lại trang để các mục khác cập nhật.';
  }catch(x){note.textContent='Không lưu được: '+(x.code||x.message);}
 };
}
const rosterProfile=profilePage;
profilePage=function(box){rosterProfile(box);if(user===CONFIG.ADMIN)rosterCard(box);};
