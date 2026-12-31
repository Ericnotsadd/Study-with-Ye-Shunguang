/* Hồ sơ (avatar) và diễn đàn: đăng bài, chat. Ảnh được nén rồi lưu thẳng trong Firestore. */
const MAX_IMAGES=4,POST_DAYS=30;
const postCutoff=()=>new Date(Date.now()-POST_DAYS*864e5).toISOString();
/* xóa bài quá hạn: chủ bài (đúng thiết bị đã đăng) hoặc admin mới xóa được */
async function trimPosts(){
 const d=await db(),old=await d.collection(F_POST).where('date','<',postCutoff()).limit(50).get();
 const pins=await getPins();
 await Promise.all(old.docs.filter(x=>!pins.includes(x.id)&&(x.data().uid===uidNow()||isRealAdmin())).map(x=>x.ref.delete()));
}
const F_PROFILE='ye_shunguang_profiles',F_POST='ye_shunguang_posts',F_CHAT='ye_shunguang_chats';
let avatars={},forumTab='posts',chatWith='',unsub=null;
const safeImg=u=>typeof u==='string'&&u.startsWith('data:image/')?esc(u):'';
const face=n=>safeImg(avatars[n])?'<img class="ava" src="'+safeImg(avatars[n])+'" alt="">':'<span class="ava">'+esc(n.split(' ').pop()[0]||'?')+'</span>';
/* khung ảnh và huy hiệu trưng bày của từng người, chọn trong Cài đặt → Hồ sơ */
let looks={};
const FRAMES=[['','Không khung'],['gold','Kim hoàn'],['jade','Ngọc bích'],['sakura','Hoa đào'],['fire','Liệt hỏa'],['ice','Băng tinh'],['stars','Tinh tú'],['tongsu','Tông Sư']];
function framed(n,look){
 const img=safeImg(look?.frameImg),id=look?.frame;
 if(id==='own'&&img)return '<span class="avaf">'+face(n)+'<img class="avaf-own" src="'+img+'" alt=""></span>';
 /* khung Tông Sư chỉ dành cho admin */
 if(!id||!FRAMES.some(f=>f[0]===id)||(id==='tongsu'&&n!==CONFIG.ADMIN))return face(n);
 return '<span class="avaf fr-'+id+'">'+face(n)+'</span>';
}
const avatar=n=>framed(n,looks[n]);
const isRealAdmin=()=>firebase.auth().currentUser?.email===CONFIG.ADMIN_EMAIL;
const roomId=()=>chatWith?[user,chatWith].sort().join('__'):'all';

function shrink(file,size,max){
 return new Promise((ok,fail)=>{
  const img=new Image(),url=URL.createObjectURL(file);
  img.onerror=()=>{URL.revokeObjectURL(url);fail(Error('Tệp không phải ảnh đọc được.'));};
  img.onload=()=>{
   let q=.85,out;
   do{const k=Math.min(1,size/Math.max(img.width,img.height)),c=document.createElement('canvas');
    c.width=Math.max(1,img.width*k);c.height=Math.max(1,img.height*k);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
    out=c.toDataURL('image/jpeg',q);q-=.1;size*=.85;
   }while(out.length>max&&q>.2);
   URL.revokeObjectURL(url);ok(out);
  };
  img.src=url;
 });
}
async function db(){await ysInitAuth();const d=fbDb();if(!d||!uidNow())throw Error('Chưa kết nối được Firebase.');return d;}
async function loadAvatars(){const s=await (await db()).collection(F_PROFILE).get();avatars={};looks={};s.forEach(d=>{const p=d.data();avatars[d.id]=p.avatar;looks[d.id]={frame:p.frame,frameImg:p.frameImg,show:p.show};});}
const fail=(el,e)=>{if(el)el.innerHTML='<p class="error">Không thực hiện được: '+esc(e.code||e.message)+'</p>';};

function profilePage(box){
 box.innerHTML='<h1>Hồ sơ</h1><section class="card">'+avatar(user)+'<h3>'+showName(user)+'</h3><label>Đổi avatar<input type="file" accept="image/*"></label><div></div></section>';
 const msg=box.querySelector('section div');
 box.querySelector('input').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{msg.textContent='Đang lưu…';const a=await shrink(f,160,40000);
   await (await db()).collection(F_PROFILE).doc(user).set({avatar:a,uid:uidNow()},{merge:true});
   avatars[user]=a;if(page==='profile')profilePage(box);
  }catch(err){fail(msg,err);}
 };
}

function forumPage(box){
 unsub?.();unsub=null;
 box.innerHTML='<h1>Diễn đàn</h1><div class="actions"><button data-t="posts">Đăng bài</button><button data-t="chat">Chat</button></div><section></section>';
 box.querySelectorAll('[data-t]').forEach(b=>{if(b.dataset.t===forumTab)b.className='primary';b.onclick=()=>{forumTab=b.dataset.t;forumPage(box);};});
 (forumTab==='posts'?postsView:chatView)(box.querySelector('section'));
}

function postsView(el){
 el.innerHTML='<button type="button" class="primary" data-compose>✍️ Đăng bài</button><div></div>';
 const list=el.querySelector('div');
 el.querySelector('[data-compose]').onclick=()=>openComposer(()=>postsView(el));
 (async()=>{
  try{await loadAvatars();trimPosts().catch(e=>console.warn('Không xóa được bài cũ:',e.code||e.message));
   const s=await (await db()).collection(F_POST).where('date','>=',postCutoff()).orderBy('date','desc').limit(15).get();
   /* bài ghim lên đầu, kể cả khi đã cũ */
   const pins=await getPins(),col=(await db()).collection(F_POST);
   const pinned=(await Promise.all(pins.map(id=>col.doc(id).get()))).filter(d=>d.exists).sort((a,b)=>String(b.data().date).localeCompare(String(a.data().date)));
   const docs=[...pinned,...s.docs.filter(d=>!pins.includes(d.id))];
   list.innerHTML=docs.map(d=>{const p=d.data(),pin=pins.includes(d.id);return '<article class="card post'+(pin?' pinned':'')+'" data-id="'+esc(d.id)+'">'+(pin?'<span class="pin-label">📌 Bài ghim</span>':'')+(isRealAdmin()?'<button type="button" data-pin="'+esc(d.id)+'" data-on="'+(pin?'':'1')+'" style="float:right">'+(pin?'Bỏ ghim':'📌 Ghim')+'</button>':'')+avatar(String(p.name))+' <strong>'+showName(String(p.name))+'</strong> <small>'+esc(new Date(p.date).toLocaleString('vi-VN'))+'</small><div class="post-quotation"><span class="post-quote-open" aria-hidden="true">“</span><p class="pre">'+esc(p.text)+'</p><span class="post-quote-close" aria-hidden="true">”</span></div><div class="pics">'+(p.images||[]).slice(0,MAX_IMAGES).map(i=>'<img src="'+safeImg(i)+'" alt="">').join('')+'</div>'+(p.uid===uidNow()||isRealAdmin()?'<button data-del="'+esc(d.id)+'">Xóa bài</button>':'')+'<div class="social"></div></article>';}).join('')||'<p class="muted">Chưa có bài nào.</p>';
   list.querySelectorAll('[data-id]').forEach(a=>social(a.querySelector('.social'),a.dataset.id));
   list.querySelectorAll('[data-pin]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await setPin(b.dataset.pin,!!b.dataset.on);postsView(el);}catch(err){b.disabled=false;b.textContent='Không ghim được: '+(err.code||err.message);}});
   list.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Xóa bài này?'))return;try{await (await db()).collection(F_POST).doc(b.dataset.del).delete();postsView(el);}catch(err){fail(list,err);}});
  }catch(err){fail(list,err);}
 })();
}

const EMOJIS=['👍','❤️','😂','😮','😢'];
/* bình luận gốc theo thời gian, các câu trả lời xếp thụt vào ngay dưới (một tầng) */
function thread(list){
 const roots=new Set(list.filter(m=>!m.parent).map(m=>m.id));
 const one=(m,root)=>{const reply=!!root,top=list.find(x=>x.id===root);
  /* ghi rõ đang trả lời ai khi không phải trả lời thẳng bình luận gốc, hoặc bình luận gốc đã bị xóa */
  const label=m.replyTo&&m.replyTo!==top?.name?'<span class="cm-to">↩ '+showName(String(m.replyTo))+'</span>':'';
  return '<div class="msg'+(reply?' reply':'')+'">'+avatar(String(m.name))+'<div><small>'+showName(String(m.name))+'</small> '+label+'<p class="pre">'+esc(m.text)+'</p>'
   +'<div class="cm-actions"><button type="button" data-reply data-parent="'+esc(root||m.id)+'" data-to="'+esc(String(m.name))+'">Trả lời</button>'
   +(m.uid===uidNow()||isRealAdmin()?'<button type="button" data-c="'+esc(m.id)+'">Xóa</button>':'')+'</div></div></div>';};
 return list.filter(m=>!m.parent||!roots.has(m.parent)).map(m=>one(m,'')+list.filter(x=>x.parent===m.id).map(x=>one(x,m.id)).join('')).join('');
}
async function social(el,id){
 try{
  const post=(await db()).collection(F_POST).doc(id),reacts=post.collection('reactions'),comments=post.collection('comments');
  const [r,c]=await Promise.all([reacts.get(),comments.orderBy('date').limit(150).get()]);
  const all=r.docs.map(d=>({name:d.id,emoji:d.data().emoji})),mine=all.find(x=>x.name===user)?.emoji;
  el.innerHTML='<div class="actions">'+EMOJIS.map(e=>{const who=all.filter(x=>x.emoji===e);return '<button type="button" data-e="'+e+'" class="'+(mine===e?'primary':'')+'" title="'+esc(who.map(x=>x.name).join(', '))+'">'+e+(who.length?' '+who.length:'')+'</button>';}).join('')+'</div>'
   +thread(c.docs.map(d=>({id:d.id,...d.data()})))
   +'<form class="actions cm-new"><input maxlength="500" placeholder="Viết bình luận" autocomplete="off"><button class="primary">Gửi</button></form><p class="error"></p>';
  const run=async job=>{el.querySelectorAll('button').forEach(b=>b.disabled=true);
   try{await job();await social(el,id);}catch(err){el.querySelector('.error').textContent='Không thực hiện được: '+(err.code||err.message);el.querySelectorAll('button').forEach(b=>b.disabled=false);}};
  el.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>run(()=>reacts.doc(user).set({emoji:mine===b.dataset.e?'':b.dataset.e,uid:uidNow()})));
  el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{if(confirm('Xóa bình luận này?'))run(()=>comments.doc(b.dataset.c).delete());});
  el.querySelector('.cm-new').onsubmit=e=>{e.preventDefault();const text=e.target.querySelector('input').value.trim();if(text)run(()=>comments.add({name:user,uid:uidNow(),text,date:new Date().toISOString()}).then(()=>notify(text,'comment')));};
  /* trả lời: mở một ô ngay dưới bình luận được chọn, mỗi bài chỉ mở một ô */
  el.querySelectorAll('[data-reply]').forEach(b=>b.onclick=()=>{
   el.querySelector('.cm-reply')?.remove();
   const to=b.dataset.to,parent=b.dataset.parent,form=document.createElement('form');
   form.className='actions cm-reply';
   form.innerHTML='<input maxlength="500" autocomplete="off"><button class="primary">Gửi</button><button type="button">Hủy</button>';
   const input=form.querySelector('input');input.placeholder='Trả lời '+to;input.setAttribute('aria-label','Trả lời '+to);
   form.querySelector('[type=button]').onclick=()=>form.remove();
   input.onkeydown=e=>{if(e.key==='Escape')form.remove();};
   form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(text)run(()=>comments.add({name:user,uid:uidNow(),text,parent,replyTo:to,date:new Date().toISOString()}).then(()=>notifyReply(text,to)));};
   b.closest('.msg').after(form);input.focus();
  });
 }catch(err){fail(el,err);}
}

async function chatView(el){
 unsub?.();unsub=null;
 el.innerHTML='<div class="card"><p class="error">Lưu ý: tin nhắn riêng chưa được bảo mật tuyệt đối, đừng gửi thông tin nhạy cảm.</p><label>Nhắn với<select><option value="">Cả lớp</option>'+STUDENTS.filter(n=>n!==user).map(n=>'<option'+(n===chatWith?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label><div class="msgs"></div><form class="actions"><input maxlength="500" placeholder="Nhập tin nhắn" autocomplete="off"><button class="primary">Gửi</button></form></div>';
 const msgs=el.querySelector('.msgs'),input=el.querySelector('input'),room=roomId();
 el.querySelector('select').onchange=e=>{chatWith=e.target.value;chatView(el);};
 try{
  const col=(await db()).collection(F_CHAT).doc(room).collection('messages');
  await loadAvatars();
  if(!msgs.isConnected||room!==roomId())return;
  unsub?.();
  unsub=col.orderBy('date').limitToLast(50).onSnapshot(s=>{
   msgs.innerHTML=s.docs.map(d=>{const m=d.data();return '<div class="msg'+(m.name===user?' mine':'')+'">'+avatar(String(m.name))+'<div><small>'+showName(String(m.name))+'</small><p class="pre">'+esc(m.text)+'</p></div></div>';}).join('')||'<p class="muted">Chưa có tin nhắn.</p>';
   msgs.scrollTop=msgs.scrollHeight;
  },err=>fail(msgs,err));
  el.querySelector('form').onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text)return;input.value='';const dm=chatWith;col.add({name:user,uid:uidNow(),text,date:new Date().toISOString()}).then(()=>notifyChat(text,dm)).catch(err=>{input.value=text;fail(msgs,err);});};
 }catch(err){fail(msgs,err);}
 el.querySelector('form').addEventListener('submit',e=>e.preventDefault());
}

/* gắn vào giao diện sẵn có */
const baseRender=render;
render=function(){
 const mine=user&&(page==='forum'||page==='profile');
 if(mine&&root.querySelector('[data-page="'+page+'"]'))return;
 unsub?.();unsub=null;
 baseRender();
 const side=root.querySelector('.side');if(!side)return;
 const before=side.querySelector('small');
 [['forum','Diễn đàn'],['profile','Cài đặt']].forEach(([p,label])=>{const b=document.createElement('button');b.textContent=label;if(page===p)b.className='active';b.onclick=()=>go(p);side.insertBefore(b,before);});
 if(mine){const box=root.querySelector('.main');box.dataset.page=page;(page==='forum'?forumPage:profilePage)(box);}
};
