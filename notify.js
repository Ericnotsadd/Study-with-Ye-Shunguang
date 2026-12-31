/* Chuông thông báo (tin của admin + lượt gắn thẻ) và gắn thẻ @tennguoidung */
const F_MENTION='ye_shunguang_mentions';
const handle=n=>nrm(n).replace(/ /g,'');
function mentioned(text){
 const tags=[...String(text).matchAll(/@([\p{L}\p{N}_]+)/gu)].map(m=>handle(m[1]));
 return STUDENTS.filter(n=>tags.includes(handle(n)));
}
const tagsAll=text=>/@everyone(?![\p{L}\p{N}_])/iu.test(String(text));
/* '*' = mọi người, chỉ cần một bản ghi */
function targets(text,where,dm){
 if(dm)return tagsAll(text)?[dm]:mentioned(text).filter(n=>n===dm||n===user);
 /* thông báo admin vốn đã tới tất cả, không cần báo lặp */
 if(tagsAll(text))return where==='news'?[]:['*'];
 return mentioned(text);
}
/* dm: tên người đang nhắn riêng; chỉ báo cho người đó và không chép nội dung */
async function notify(text,where,dm){
 try{const to=targets(text,where,dm);if(!to.length)return;
  const col=(await db()).collection(F_MENTION);
  await Promise.all(to.map(t=>col.add({to:t,from:user,uid:uidNow(),where,text:dm?'':String(text).slice(0,160),date:new Date().toISOString()})));
 }catch(e){console.warn('Không gửi được lượt gắn thẻ:',e.code||e.message);}
}

/* trả lời bình luận: báo cho người được trả lời, và những người khác được gắn thẻ trong câu */
async function notifyReply(text,to){
 try{const list=targets(text,'comment').filter(n=>n!==to).map(t=>[t,'comment']);
  if(to!==user)list.push([to,'reply']);
  if(!list.length)return;
  const col=(await db()).collection(F_MENTION);
  await Promise.all(list.map(([t,where])=>col.add({to:t,from:user,uid:uidNow(),where,text:String(text).slice(0,160),date:new Date().toISOString()})));
 }catch(e){console.warn('Không báo được câu trả lời:',e.code||e.message);}
}

/* mỗi tin chat tạo một bản ghi cho chuông; tin riêng không chép nội dung */
async function notifyChat(text,dm){
 try{await (await db()).collection(F_MENTION).add({to:dm||'*',from:user,uid:uidNow(),where:dm?'dm':'chat',text:dm?'':String(text).slice(0,160),date:new Date().toISOString()});}
 catch(e){console.warn('Không báo được tin nhắn:',e.code||e.message);}
}

document.body.insertAdjacentHTML('beforeend','<button type="button" id="bell" hidden aria-label="Thông báo">🔔<b hidden></b></button><div id="bell-panel" class="card" hidden></div>');
const bell=document.querySelector('#bell'),panel=document.querySelector('#bell-panel'),badge=bell.querySelector('b');
let bellUser='',bellStops=[],bellNews=[],bellTags=[];
const seenKey=()=>'sg-seen-'+bellUser;
const seen=()=>{try{return localStorage.getItem(seenKey())||'';}catch(e){return '';}};
const bellItems=()=>[...bellNews.map(n=>({date:n.date,title:'📢 '+n.title,body:n.body,page:'home'})),...bellTags.filter(m=>m.from!==bellUser||(m.to!=='*'&&m.where!=='dm')).map(m=>({date:m.date,from:m.from,where:m.where,title:m.where==='reply'?'↩ '+m.from+' đã trả lời bình luận của bạn':m.where==='dm'?'💬 '+m.from+' đã nhắn riêng cho bạn':m.where==='chat'?'💬 '+m.from+(mentioned(m.text).includes(bellUser)?' đã nhắc đến bạn trong chat':' nhắn trong chat cả lớp'):'@ '+m.from+(m.to==='*'?' đã nhắc mọi người ':' đã nhắc đến bạn ')+({post:'trong một bài đăng',comment:'trong một bình luận',chat:'trong chat',news:'trong thông báo'}[m.where]||''),body:m.text,page:m.where==='news'?'home':'forum',tab:m.where==='news'?'':m.where==='chat'||m.where==='dm'?'chat':'posts'}))].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,20);
function drawBell(){
 const items=bellItems(),unread=items.filter(i=>i.date>seen()).length;
 badge.textContent=unread;badge.hidden=!unread;
 if(panel.hidden)return;
 panel.innerHTML='<h3>Thông báo</h3>'+(items.map((i,k)=>'<button type="button" data-k="'+k+'"><strong>'+esc(i.title)+'</strong><span>'+esc(String(i.body||'').slice(0,160))+'</span><small>'+esc(new Date(i.date).toLocaleString('vi-VN'))+'</small></button>').join('')||'<p class="muted">Chưa có thông báo.</p>');
 panel.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const i=items[b.dataset.k];panel.hidden=true;if(i.tab==='chat'){openChat(i.where==='dm'?i.from:'');return;}if(i.tab){forumTab=i.tab;if(i.tab==='chat')chatWith=i.where==='dm'?i.from:'';}page='home';go(i.page);});
}
bell.onclick=()=>{panel.hidden=!panel.hidden;drawBell();if(!panel.hidden){const top=bellItems()[0];if(top)try{localStorage.setItem(seenKey(),top.date);}catch(e){}badge.hidden=true;}};
async function watchBell(){
 const who=user;if(who===bellUser)return;
 bellStops.forEach(f=>f());bellStops=[];bellUser=who;bellNews=[];bellTags=[];panel.hidden=true;drawBell();
 if(!who)return;
 try{const d=await db();if(who!==bellUser)return;
  const read=s=>s.docs.map(x=>x.data()),warn=e=>console.warn('Chuông:',e.code||e.message);
  bellStops.push(d.collection(F_NEWS).orderBy('date','desc').limit(10).onSnapshot(s=>{bellNews=read(s);drawBell();},warn));
  /* chỉ hỏi những lượt gửi cho mình hoặc cả lớp. Truy vấn này cần một chỉ mục ghép (to, date);
     chưa tạo chỉ mục thì tạm dùng truy vấn cũ để chuông vẫn chạy */
  const since=new Date(Date.now()-7*864e5).toISOString();
  const listen=(query,fail)=>bellStops.push(query.where('date','>=',since).orderBy('date','desc').limit(150).onSnapshot(s=>{bellTags=read(s).filter(m=>m.to===who||m.to==='*');drawBell();},fail));
  listen(d.collection(F_MENTION).where('to','in',[who,'*']),e=>{
   if(e.code!=='failed-precondition'||who!==bellUser){warn(e);return;}
   console.warn('Chuông: nên tạo chỉ mục này:',e.message);
   listen(d.collection(F_MENTION),warn);
  });
 }catch(e){bellUser='';}
}
const bellRender=render;
render=function(){bellRender();bell.hidden=!user||page==='quiz';if(bell.hidden)panel.hidden=true;watchBell();};

/* gợi ý tên khi gõ @ trong diễn đàn */
const tips=document.createElement('div');tips.id='tag-tips';
document.addEventListener('input',e=>{
 const el=e.target;tips.remove();
 if((page!=='forum'&&page!=='news'&&!el.closest('#chat-panel'))||!el.matches('textarea,input:not([type=file])'))return;
 const m=el.value.slice(0,el.selectionStart).match(/@([\p{L}\p{N}_]*)$/u);if(!m)return;
 const found=['everyone',...STUDENTS].filter(n=>handle(n).includes(handle(m[1]))).slice(0,6);if(!found.length)return;
 tips.innerHTML=found.map(n=>'<button type="button">'+esc(n)+'</button>').join('');
 [...tips.children].forEach((b,k)=>b.onclick=()=>{const at=el.selectionStart-m[0].length,ins='@'+handle(found[k])+' ';el.setRangeText(ins,at,el.selectionStart,'end');tips.remove();el.focus();});
 (el.closest('label')||el.closest('form')).after(tips);
});
