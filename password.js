/* Mật khẩu học viên. Mã băm nằm trong Firestore và không ai đọc được; Rules so khớp khi ghi "phiên". */
const F_PASS='ye_shunguang_pass',F_SESSION='ye_shunguang_sessions',F_RESET='ye_shunguang_resets';
async function passHash(name,pw){
 if(!pw)return '';
 const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('sg|'+name+'|'+pw));
 return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
/* true: mật khẩu đúng (hoặc chưa đặt); false: sai hoặc cần mật khẩu */
async function openSession(name,hash){
 const d=await db();
 try{await d.collection(F_SESSION).doc(uidNow()).set({name,hash});return true;}
 catch(e){if(e.code==='permission-denied')return false;throw e;}
}

const passLogin=login;
login=function(){
 passLogin();
 const f=root.querySelector('form');if(!f)return;
 const next=f.onsubmit,nameBox=f.elements.namedItem('name'),pwl=f.querySelector('#ysPwl'),err=f.querySelector('#ysErr');
 const say=m=>{err.textContent=m;err.hidden=!m;};
 pwl.insertAdjacentHTML('afterend','<button type="button" id="forgot" hidden>Quên mật khẩu</button>');
 const forgot=f.querySelector('#forgot');
 nameBox.addEventListener('input',()=>{forgot.hidden=true;});
 forgot.onclick=async()=>{const name=rosterMatch(nameBox.value);if(!name)return;
  try{await (await db()).collection(F_RESET).doc(name).set({name,date:new Date().toISOString()});say('Đã báo cho admin. Hãy chờ admin xóa mật khẩu rồi đăng nhập lại.');}
  catch(e){say('Chưa gửi được: '+(e.code||e.message));}
 };
 f.onsubmit=async e=>{
  e.preventDefault();
  const name=rosterMatch(nameBox.value);
  if(!name||name===CONFIG.ADMIN)return next(e);
  const pw=f.elements.namedItem('pw').value;
  try{
   if(await openSession(name,await passHash(name,pw)))return next(e);
   pwl.hidden=false;forgot.hidden=false;say(pw?'Sai mật khẩu.':'Tài khoản này có mật khẩu, hãy nhập mật khẩu.');
  }catch(x){say('Chưa kiểm tra được tài khoản: '+(x.code||x.message));}
 };
};

/* tên được nhớ trên máy: nếu mật khẩu đã đặt hoặc đã đổi ở nơi khác thì đăng nhập lại */
(async()=>{
 const name=user;if(!name||name===CONFIG.ADMIN)return;
 try{const old=await (await db()).collection(F_SESSION).doc(uidNow()).get();
  const hash=old.exists&&old.data().name===name?old.data().hash:'';
  if(!await openSession(name,hash)&&user===name){stop();active=null;logout();}
 }catch(e){console.warn('Chưa kiểm tra được mật khẩu:',e.code||e.message);}
})();

function changeCard(box){
 box.insertAdjacentHTML('beforeend','<form class="card section"><h3>Đổi mật khẩu</h3><label>Mật khẩu hiện tại (bỏ trống nếu chưa đặt)<input type="password" autocomplete="current-password"></label><label>Mật khẩu mới (ít nhất 6 ký tự)<input type="password" minlength="6" required autocomplete="new-password"></label><label>Nhập lại mật khẩu mới<input type="password" required autocomplete="new-password"></label><button class="primary">Lưu mật khẩu</button><p></p></form>');
 const f=box.lastElementChild,note=f.querySelector('p');
 f.onsubmit=async e=>{e.preventDefault();
  const [cur,nw,again]=[...f.querySelectorAll('input')].map(i=>i.value);
  if(nw!==again){note.textContent='Hai lần nhập không giống nhau.';return;}
  try{
   if(!await openSession(user,await passHash(user,cur))){note.textContent='Sai mật khẩu hiện tại.';return;}
   const hash=await passHash(user,nw);
   await (await db()).collection(F_PASS).doc(user).set({hash});
   await openSession(user,hash);f.reset();note.textContent='Đã đổi mật khẩu.';
  }catch(x){note.textContent='Không đổi được: '+(x.code||x.message);}
 };
}
async function adminCard(box){
 box.insertAdjacentHTML('beforeend','<section class="card section"><h3>Xóa mật khẩu học viên</h3><ul></ul><label>Chọn học viên<select>'+STUDENTS.filter(n=>n!==CONFIG.ADMIN).map(n=>'<option>'+esc(n)+'</option>').join('')+'</select></label><button type="button" class="primary">Xóa mật khẩu</button><p></p></section>');
 const card=box.lastElementChild,list=card.querySelector('ul'),note=card.querySelector('p');
 const reset=async name=>{if(!confirm('Xóa mật khẩu của '+name+'?'))return;
  try{const d=await db();if(!isRealAdmin())throw Error('Cần đăng nhập admin bằng mật khẩu.');
   await d.collection(F_PASS).doc(name).delete();await d.collection(F_RESET).doc(name).delete();
   note.textContent='Đã xóa mật khẩu của '+name+'.';load();
  }catch(x){note.textContent='Không xóa được: '+(x.code||x.message);}
 };
 async function load(){
  try{const s=await (await db()).collection(F_RESET).get();
   list.innerHTML=s.docs.map(d=>'<li>'+esc(d.id)+' báo quên mật khẩu <button type="button" data-r="'+esc(d.id)+'">Xóa mật khẩu</button></li>').join('')||'<li class="muted">Không có ai báo quên mật khẩu.</li>';
   list.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>reset(b.dataset.r));
  }catch(x){fail(list,x);}
 }
 card.querySelector('button.primary').onclick=()=>reset(card.querySelector('select').value);
 load();
}
const baseProfile=profilePage;
profilePage=function(box){baseProfile(box);(user===CONFIG.ADMIN?adminCard:changeCard)(box);};
