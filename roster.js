/* Danh sách lớp lưu trong Firestore.
   names/{khóa}: tra cứu tên đầy đủ, cụm từ gồm từ 2 thành phần trở lên và chữ cái đầu.
   Mỗi khóa có thể trỏ tới nhiều người; khi trùng, bắt buộc nhập đầy đủ tên. */
const F_NAMES='ye_shunguang_roster_names',F_LIST='ye_shunguang_roster_list',F_MEMBER='ye_shunguang_members';

function setRoster(names){STUDENTS.splice(0,STUDENTS.length,...new Set([CONFIG.ADMIN,...names]));}
async function readRoster(){
 const d=await fbDb().collection(F_LIST).doc('all').get();
 if(d.exists)setRoster(d.data().names||[]);
}
function rosterTokens(name){return nrm(name).split(' ').filter(Boolean);}
function rosterAliasKeys(name){
 const words=rosterTokens(name),keys=new Set();
 if(words.length<2)return keys;
 /* Mọi tổ hợp có từ hai thành phần trở lên, giữ nguyên thứ tự. */
 function choose(start,picked){
  if(picked.length>=2)keys.add(picked.join(' '));
  for(let i=start;i<words.length;i++)choose(i+1,[...picked,words[i]]);
 }
 choose(0,[]);
 keys.add(words.map(w=>w[0]).join(''));
 return keys;
}
/* trả về {name} nếu duy nhất, {ambiguous:true} nếu khóa trùng, hoặc null nếu không tồn tại */
async function joinClass(typed){
 await ysInitAuth();
 const key=nrm(typed);
 if(!key||key.includes('/'))return null;
 const found=await fbDb().collection(F_NAMES).doc(key).get();
 if(!found.exists)return null;
 const data=found.data()||{};
 /* Khóa họ tên đầy đủ luôn có độ ưu tiên cao nhất. */
 const name=typeof data.name==='string'&&data.name?data.name:
  Array.isArray(data.matches)&&data.matches.length===1?data.matches[0]:null;
 if(!name){
  if(Array.isArray(data.matches)&&data.matches.length>1)return {ambiguous:true};
  return null;
 }
 await fbDb().collection(F_MEMBER).doc(uidNow()).set({key:nrm(name)});
 await readRoster();
 return {name};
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
  /* Tên Admin chuẩn được xử lý trực tiếp bởi lớp xác thực Firebase. */
  if(isAdminName(nameBox.value))return next(e);
  try{
   const result=await joinClass(nameBox.value);
   if(!result){
    say('Không tìm thấy tên phù hợp. Hãy nhập ít nhất hai thành phần tên hoặc chữ cái đầu của từng thành phần.');
    return;
   }
   if(result.ambiguous){
    say('Có nhiều người trùng cách viết này. Vui lòng nhập đầy đủ họ và tên để tiếp tục.');
    return;
   }
   nameBox.value=result.name;
   if(result.name===CONFIG.ADMIN){
    const pwl=f.querySelector('#ysPwl');
    if(pwl)pwl.hidden=false;
   }
   return next(e);
  }catch(x){say('Chưa kiểm tra được danh sách lớp: '+(x.code||x.message));}
 };
};

/* admin đăng nhập xong thì nạp danh sách */
if(fbAuth())fbAuth().onAuthStateChanged(async u=>{
 if(u?.email!==CONFIG.ADMIN_EMAIL)return;
 try{
  const list=await fbDb().collection(F_LIST).doc('all').get();
  if(list.exists&&!Array.isArray(list.data().aliasKeys))await saveRoster(list.data().names||[]);
  await readRoster();redraw();
 }catch(e){console.warn('Chưa nạp được danh sách lớp:',e.code||e.message);}
});

/* tên đã nhớ trên máy: nạp lại danh sách, không còn trong lớp thì đăng nhập lại */
(async()=>{
 const name=user;if(!name||name===CONFIG.ADMIN)return;
 try{
  const result=await joinClass(name);
  if(result?.name)redraw();
  else if(user===name){stop();active=null;logout();}
 }catch(e){console.warn('Chưa nạp được danh sách lớp:',e.code||e.message);}
})();

/* Admin cập nhật tên và toàn bộ khóa tra cứu tương ứng. */
async function saveRoster(names){
 const db=fbDb();
 const clean=[...new Set([CONFIG.ADMIN,...names.map(n=>String(n).trim().replace(/\s+/g,' ')).filter(Boolean)])];
 const fullKeys=new Map(),aliases=new Map();
 for(const name of clean){
  const key=nrm(name);
  if(!key||key.includes('/'))throw Error('Tên không được chứa dấu "/" hoặc để trống: '+name);
  if(fullKeys.has(key))throw Error('Hai tên trùng nhau khi bỏ dấu: '+fullKeys.get(key)+' và '+name);
  fullKeys.set(key,name);
  for(const alias of rosterAliasKeys(name)){
   if(!aliases.has(alias))aliases.set(alias,new Set());
   aliases.get(alias).add(name);
  }
 }
 const old=await db.collection(F_LIST).doc('all').get();
 const oldData=old.exists?old.data():{};
 const oldKeys=new Set([...(oldData.aliasKeys||[]),...(oldData.names||[]).map(nrm)]);
 const newKeys=new Set([...fullKeys.keys(),...aliases.keys()]);
 const writes=[];
 for(const key of oldKeys)if(!newKeys.has(key))writes.push({type:'delete',key});
 for(const key of newKeys){
  const matches=aliases.get(key)||new Set();
  const exactName=fullKeys.get(key)||null;
  const all=[...new Set([...(exactName?[exactName]:[]),...matches])];
  /* Giữ trường name tương thích dữ liệu cũ; khóa trùng có name rỗng và mảng matches để bắt buộc nhập tên đầy đủ. */
  writes.push({type:'set',key,data:{name:exactName||(all.length===1?all[0]:''),matches:all}});
 }
 /* Firestore giới hạn 500 thao tác mỗi batch, dùng 450 để chừa khoảng an toàn. */
 for(let i=0;i<writes.length;i+=450){
  const batch=db.batch();
  for(const w of writes.slice(i,i+450)){
   const ref=db.collection(F_NAMES).doc(w.key);
   if(w.type==='delete')batch.delete(ref);else batch.set(ref,w.data);
  }
  await batch.commit();
 }
 await db.collection(F_LIST).doc('all').set({names:clean,aliasKeys:[...newKeys]});
 setRoster(clean);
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
   await saveRoster(names);note.textContent='Đã lưu '+new Set([CONFIG.ADMIN,...names]).size+' tên và cập nhật khóa viết tắt. Người dùng có thể đăng nhập bằng 2 thành phần tên hoặc chữ cái đầu.';
  }catch(x){note.textContent='Không lưu được: '+(x.code||x.message);}
 };
}
const rosterProfile=profilePage;
profilePage=function(box){rosterProfile(box);if(user===CONFIG.ADMIN)rosterCard(box);};
