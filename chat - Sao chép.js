/* Chat dạng bong bóng góc phải dưới. Diễn đàn chỉ còn phần đăng bài. */
const F_PRESENCE='ye_shunguang_presence',BEAT=120000,ONLINE_WINDOW=300000;
const fullForum=forumPage;
forumPage=function(box){forumTab='posts';fullForum(box);box.querySelector('.actions')?.remove();};

document.body.insertAdjacentHTML('beforeend','<button type="button" id="chat-bubble" hidden aria-label="Chat" aria-expanded="false">💬<b hidden></b></button><section id="chat-panel" class="card" hidden aria-label="Chat"></section>');
const bubble=document.querySelector('#chat-bubble'),chatBox=document.querySelector('#chat-panel'),chatBadge=bubble.querySelector('b');
let chatOwner='',chatView2='list',chatStop=null,presence={},presenceOk=true,lastMsg={},lastAt=0;

const readKey=()=>'sg-chatread-'+user;
const readMap=()=>{try{return JSON.parse(localStorage.getItem(readKey())||'{}');}catch(e){return {};}};
function markRead(who){const m=readMap();m[who||'all']=new Date().toISOString();try{localStorage.setItem(readKey(),JSON.stringify(m));}catch(e){}}
/* số tin chưa đọc lấy từ bản ghi mà chuông đã tải sẵn, không tốn thêm lượt đọc */
function unreadOf(who){
 const since=readMap()[who||'all']||'';
 return bellTags.filter(m=>m.from!==user&&m.date>since&&(who?m.where==='dm'&&m.to===user&&m.from===who:m.where==='chat')).length;
}
const contacts=()=>STUDENTS.filter(n=>n!==user);
const totalUnread=()=>['',...contacts()].reduce((s,n)=>s+unreadOf(n),0);
function drawBadge(){const n=totalUnread();chatBadge.textContent=n>99?'99+':n;chatBadge.hidden=!n;}
const isOnline=n=>Date.now()-Date.parse(presence[n]||0)<ONLINE_WINDOW;
const roomOf=who=>who?[user,who].sort().join('__'):'all';

/* trạng thái online: nếu quy tắc Firestore chưa cho phép thì chỉ ẩn phần này */
async function beat(){
 if(!user||document.hidden||!presenceOk)return;
 try{await (await db()).collection(F_PRESENCE).doc(user).set({seen:new Date().toISOString(),uid:uidNow()});}
 catch(e){if(e.code==='permission-denied')presenceOk=false;}
}
setInterval(beat,BEAT);
async function loadPeople(){
 const d=await db();
 if(presenceOk)try{const s=await d.collection(F_PRESENCE).get();presence={};s.forEach(x=>presence[x.id]=x.data().seen);}catch(e){if(e.code==='permission-denied')presenceOk=false;}
 /* tin cuối của mỗi cuộc trò chuyện: nhớ 5 phút để đỡ tốn lượt đọc */
 if(Date.now()-lastAt>300000){
  const owner=user;
  await Promise.all(['',...contacts()].map(async n=>{
   try{const s=await d.collection(F_CHAT).doc(roomOf(n)).collection('messages').orderBy('date','desc').limit(1).get();if(owner===user&&s.docs[0])lastMsg[n]=s.docs[0].data();}catch(e){}
  }));
  lastAt=Date.now();
 }
 await loadAvatars().catch(()=>{});
}

function row(n){
 const m=lastMsg[n],count=unreadOf(n);
 const preview=m?(m.name===user?'Bạn: ':'')+m.text:n?(presenceOk?(isOnline(n)?'Online':'Offline'):'Chưa có tin nhắn'):'Phòng chung';
 return '<button type="button" class="chat-row" data-n="'+esc(n)+'"><span class="chat-ava">'+(n?avatar(n):'<span class="ava">#</span>')+(n&&presenceOk?'<i class="'+(isOnline(n)?'on':'')+'"></i>':'')+'</span><span class="chat-text"><strong>'+esc(n||'Cả lớp')+'</strong><small>'+esc(preview)+'</small></span>'+(count?'<em>'+(count>99?'99+':count)+'</em>':'')+'</button>';
}
function drawList(){
 if(chatBox.hidden||chatView2!=='list')return;
 const sorted=contacts().slice().sort((a,b)=>unreadOf(b)-unreadOf(a)||String(lastMsg[b]?.date||'').localeCompare(String(lastMsg[a]?.date||''))||a.localeCompare(b,'vi'));
 const group=(label,list)=>list.length?'<h4>'+label+'</h4>'+list.map(row).join(''):'';
 const body=chatBox.querySelector('.chat-list'),top=body.scrollTop;
 body.innerHTML=row('')+(presenceOk?group('Online',sorted.filter(isOnline))+group('Offline',sorted.filter(n=>!isOnline(n))):group('Lớp',sorted));
 body.querySelectorAll('.chat-row').forEach(b=>b.onclick=()=>showRoom(b.dataset.n));
 body.scrollTop=top;
}
const head=(title,back)=>'<header>'+(back?'<button type="button" class="chat-back" aria-label="Quay lại">←</button>':'')+'<strong>'+esc(title)+'</strong><button type="button" class="chat-close" aria-label="Đóng">✕</button></header>';
function stopRoom(){chatStop?.();chatStop=null;}
async function showList(){
 stopRoom();chatView2='list';
 chatBox.innerHTML=head('Tin nhắn')+'<div class="chat-list"></div>';
 chatBox.querySelector('.chat-close').onclick=closeChat;
 drawList();
 try{await loadPeople();drawList();}catch(e){fail(chatBox.querySelector('.chat-list'),e);}
}
async function showRoom(who){
 stopRoom();chatView2='room';chatWith=who;
 chatBox.innerHTML=head(who||'Cả lớp',true)+(who?'<p class="chat-note">Tin nhắn riêng chưa được bảo mật tuyệt đối, đừng gửi thông tin nhạy cảm.</p>':'')+'<div class="msgs"></div><form><input maxlength="500" placeholder="Nhập tin nhắn" autocomplete="off"><button class="primary">Gửi</button></form>';
 chatBox.querySelector('.chat-close').onclick=closeChat;chatBox.querySelector('.chat-back').onclick=showList;
 const msgs=chatBox.querySelector('.msgs'),form=chatBox.querySelector('form'),input=form.querySelector('input'),room=roomOf(who),me=user;
 form.onsubmit=e=>e.preventDefault();
 markRead(who);drawBadge();
 try{
  const col=(await db()).collection(F_CHAT).doc(room).collection('messages');
  await loadAvatars().catch(()=>{});
  if(!msgs.isConnected||me!==user)return;
  chatStop=col.orderBy('date').limitToLast(50).onSnapshot(s=>{
   const all=s.docs.map(d=>d.data());
   if(all.length)lastMsg[who]=all[all.length-1];
   msgs.innerHTML=all.map(m=>'<div class="msg'+(m.name===user?' mine':'')+'">'+avatar(String(m.name))+'<div><small>'+showName(String(m.name))+'</small><p class="pre">'+esc(m.text)+'</p></div></div>').join('')||'<p class="muted">Chưa có tin nhắn.</p>';
   msgs.scrollTop=msgs.scrollHeight;
   if(!chatBox.hidden){markRead(who);drawBadge();}
  },err=>fail(msgs,err));
  form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text)return;input.value='';col.add({name:user,uid:uidNow(),text,date:new Date().toISOString()}).then(()=>notifyChat(text,who)).catch(err=>{input.value=text;fail(msgs,err);});};
  if(matchMedia('(pointer:fine)').matches)input.focus();
 }catch(err){fail(msgs,err);}
}
function openChat(who){
 chatBox.hidden=false;bubble.setAttribute('aria-expanded','true');panel.hidden=true;
 if(who===undefined)showList();else showRoom(who);
}
function closeChat(){stopRoom();chatBox.hidden=true;bubble.setAttribute('aria-expanded','false');drawBadge();}
bubble.onclick=()=>chatBox.hidden?openChat():closeChat();
addEventListener('keydown',e=>{if(e.key==='Escape'&&!chatBox.hidden)closeChat();});

const chatDrawBell=drawBell;
drawBell=function(){chatDrawBell();if(!user)return;drawBadge();drawList();};
const chatRender=render;
render=function(){
 chatRender();
 if(chatOwner!==user){chatOwner=user;closeChat();lastMsg={};lastAt=0;presence={};presenceOk=true;beat();}
 bubble.hidden=!user||page==='quiz';
 if(bubble.hidden)closeChat();else drawBadge();
 document.body.classList.toggle('has-chat',!bubble.hidden);
};
if(user&&page!=='quiz')render();
