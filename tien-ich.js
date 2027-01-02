/* Tiện ích: mức hiệu ứng, thu gọn menu, lật thẻ chuyển môn, đếm ngược, soi đề, Ctrl+K, lời chào. Nạp sau cùng. */
(()=>{
const get=(k,d)=>{try{return localStorage.getItem(k)??d;}catch(e){return d;}};
const set=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const html=document.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)');
const inSD=()=>!!document.querySelector('#yk-sd');

/* ---------- mức hiệu ứng: 0 tắt hẳn, 1 vừa phải, 2 đầy đủ ---------- */
const LEVELS=[['Tắt hẳn','Tiết kiệm pin'],['Vừa phải','Chuyển trang và âm thanh'],['Đầy đủ','Thêm chuột, thời tiết, hoa rơi']];
let level=fxOn?(get('sg-level','2')==='1'?1:2):0;
html.dataset.fxl=level;
window.fxFull=()=>level===2;
function setLevel(l){
 level=l;html.dataset.fxl=l;set('sg-level',String(l));
 if((l>0)!==fxOn)fxToggle();
 paintLevels();
}
function paintLevels(){document.querySelectorAll('.tu-levels button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.level===level));}
function levelPicker(box){
 const old=box.querySelector('#fx-toggle');if(!old)return;
 const group=document.createElement('div');group.className='tu-levels';group.setAttribute('role','group');group.setAttribute('aria-label','Mức độ hiệu ứng');
 group.innerHTML=LEVELS.map(([name,note],i)=>'<button type="button" data-level="'+i+'"><b>'+name+'</b><small>'+note+'</small></button>').join('');
 group.querySelectorAll('button').forEach(b=>b.onclick=()=>setLevel(+b.dataset.level));
 old.replaceWith(group);paintLevels();
}

/* ---------- đếm ngược đến mốc thật ---------- */
/* Tết Nguyên Đán theo lịch Việt Nam */
const TET=['2027-02-06','2028-01-26','2029-02-13','2030-02-02'];
const F_MOC='ye_shunguang_milestone';
let moc=null,mocAt=0,mocBusy=false;
const daysTo=d=>Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date().setHours(0,0,0,0))/864e5);
function countdown(){
 if(moc&&moc.at){
  const at=new Date(moc.at),n=daysTo(at);
  if(n>=0&&at>Date.now())return '⏳ '+(n?'Còn '+n+' ngày tới '+moc.name:'Hôm nay '+at.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})+': '+moc.name);
 }
 const next=TET.map(t=>new Date(t+'T00:00')).find(t=>daysTo(t)>=0);
 if(!next)return '';
 const n=daysTo(next);
 return '🧧 '+(n?'Còn '+n+' ngày tới Tết Nguyên Đán':'Hôm nay là mùng 1 Tết');
}
const mocRef=async()=>(await db()).collection(F_MOC).doc('next');
async function loadMoc(force){
 if(!user||mocBusy||(!force&&Date.now()-mocAt<600000))return;
 mocBusy=true;mocAt=Date.now();
 try{const s=await (await mocRef()).get();moc=s.exists?s.data():null;}catch(e){console.warn('Mốc thi:',e.code||e.message);}
 mocBusy=false;paintCount();
}
function paintCount(){
 const date=root.querySelector('#yk-now .yk-now-date');if(!date)return;
 let line=date.parentNode.querySelector('.tu-count');
 if(!line){line=document.createElement('span');line.className='tu-count';date.after(line);}
 const text=countdown();if(line.textContent!==text)line.textContent=text;
}
function mocEditor(box){
 if(!isRealAdmin()||box.querySelector('.tu-moc'))return;
 const card=box.querySelector('section.settings');if(!card)return;
 card.insertAdjacentHTML('afterend','<form class="card tu-moc"><h2>Mốc thi tiếp theo</h2><label>Tên mốc thi<input name="ten" maxlength="80" required placeholder="Thi học kì 1"></label><label>Thời điểm thi<input name="luc" type="datetime-local" required></label><div class="actions"><button class="primary">Lưu</button><button type="button" class="tu-del">Xóa mốc</button></div><p class="muted" role="status"></p></form>');
 const form=box.querySelector('.tu-moc'),note=form.querySelector('p');
 const fill=()=>{if(moc&&!form.ten.value){form.ten.value=moc.name;form.luc.value=moc.at;}};
 fill();loadMoc(true).then(fill);
 const run=async(job,done)=>{note.textContent='Đang lưu…';try{await job(await mocRef());await loadMoc(true);note.textContent=done;}catch(e){note.textContent='Chưa lưu được: '+(e.code==='permission-denied'?'cần thêm Rules cho mốc thi.':e.code||e.message);}};
 form.onsubmit=e=>{e.preventDefault();run(r=>r.set({name:form.ten.value.trim(),at:form.luc.value}),'Đã lưu, cả lớp sẽ thấy.');};
 form.querySelector('.tu-del').onclick=()=>run(async r=>{await r.delete();moc=null;form.reset();},'Đã xóa mốc.');
}

/* ---------- lời chào theo giờ và chuỗi ngày làm bài ---------- */
function streakDays(){
 if(homeRows.user!==user||homeRows.state!=='ok')return {n:0,today:false};
 const days=new Set(homeRows.mine.map(r=>new Date(r.date).toDateString())),d=new Date(),today=days.has(d.toDateString());
 if(!today)d.setDate(d.getDate()-1);
 let n=0;while(days.has(d.toDateString())){n++;d.setDate(d.getDate()-1);}
 return {n,today};
}
window.ysGreeting=h=>{
 const {n,today}=streakDays();
 const who=user===CONFIG.ADMIN?'Tông chủ':n>=30?'Tông sư':n>=14?'Kiếm khách':n>=7?'Cao đồ':n>=3?'đệ tử chăm chỉ':'đạo hữu';
 const cap=who[0].toUpperCase()+who.slice(1);
 let text=h>=23||h<4?'Khuya rồi, xin '+who+' hãy đi ngủ':h<6?cap+' dậy sớm quá, nhớ uống nước nhé':h<11?'Chào buổi sáng, '+who:h<13?'Trưa rồi, '+who+' nghỉ tay dùng bữa nhé':h<18?'Chào buổi chiều, '+who:'Chào buổi tối, '+who;
 if(n&&!today&&h>=18&&h<23)text+=' · làm một bài để giữ chuỗi '+n+' ngày';
 else if(n>=2)text+=' · 🔥 '+n+' ngày liên tiếp';
 return text;
};

/* ---------- thu gọn / mở menu trái ---------- */
const fold=document.createElement('button');fold.type='button';fold.id='tu-fold';document.body.append(fold);
function paintFold(){
 const off=html.classList.contains('side-off');
 fold.textContent=off?'☰':'«';fold.title=off?'Mở menu':'Thu gọn menu';fold.setAttribute('aria-label',fold.title);fold.setAttribute('aria-expanded',!off);
}
html.classList.toggle('side-off',get('sg-side','')==='off');paintFold();
fold.onclick=()=>{set('sg-side',html.classList.toggle('side-off')?'off':'on');paintFold();hidePeek();};

/* ---------- lật lá thẻ đề khi sang môn ---------- */
let flipping=false;
const goPlain=goSubject;
goSubject=function(k){
 const s=subjectList().find(x=>x.key===k);
 hidePeek();
 if(flipping)return;
 if(!s||!level||still.matches||(page==='subject'&&subjectNow===k)){goPlain(k);return;}
 flipping=true;
 const el=document.createElement('div');el.id='tu-flip';el.setAttribute('aria-hidden','true');
 el.innerHTML='<div><small>ĐỀ THI</small><strong>'+esc(s.name)+'</strong><span>'+s.exams.length+' đề</span><i>✦</i></div>';
 document.body.append(el);
 const card=el.firstChild,ease='cubic-bezier(.65,0,.35,1)';
 const done=()=>{el.remove();flipping=false;};
 card.animate([{transform:'translateX(105%) rotateY(-55deg)'},{transform:'translateX(0) rotateY(0)'}],{duration:320,easing:ease,fill:'forwards'}).onfinish=()=>{
  goPlain(k);
  setTimeout(()=>{card.animate([{transform:'translateX(0) rotateY(0)'},{transform:'translateX(-105%) rotateY(55deg)'}],{duration:360,easing:ease,fill:'forwards'}).onfinish=done;},140);
 };
 /* tab bị ẩn giữa chừng thì không để lớp phủ kẹt lại */
 setTimeout(()=>{if(el.isConnected){if(page!=='subject'||subjectNow!==k)goPlain(k);done();}},1800);
};

/* ---------- soi đề nhanh ---------- */
let peek=null,peekTimer=0,peekKey='';
function hidePeek(){clearTimeout(peekTimer);peek?.remove();peek=null;peekKey='';}
const laterHide=()=>{clearTimeout(peekTimer);peekTimer=setTimeout(hidePeek,250);};
function showPeek(button){
 const s=subjectList().find(x=>x.name===button.querySelector('span')?.textContent);
 if(!s)return;
 clearTimeout(peekTimer);
 if(peekKey===s.key&&peek)return;
 hidePeek();peekKey=s.key;
 peek=document.createElement('div');peek.id='tu-peek';peek.className='card';peek.setAttribute('role','dialog');peek.setAttribute('aria-label','Soi đề '+s.name);
 peek.innerHTML='<strong>'+esc(s.name)+' · '+s.exams.length+' đề</strong>'+s.exams.map(e=>'<button type="button" data-i="'+exams.indexOf(e)+'"><b>'+esc(e.title)+'</b><small>'+e.qs.length+' câu · '+e.minutes+' phút</small></button>').join('');
 document.body.append(peek);
 const r=button.getBoundingClientRect(),w=peek.offsetWidth,h=peek.offsetHeight,wide=innerWidth>760;
 peek.style.left=Math.max(8,Math.min(wide?r.right+10:r.left,innerWidth-w-8))+'px';
 peek.style.top=Math.max(8,Math.min(wide?r.top-8:r.bottom+8,innerHeight-h-8))+'px';
 peek.onpointerenter=()=>clearTimeout(peekTimer);
 peek.onpointerleave=e=>{if(e.pointerType==='mouse')laterHide();};
 peek.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{hidePeek();openExam(+b.dataset.i);});
}
const subjectButton=e=>e.target.closest?.('.side .subjects button');
document.addEventListener('pointerover',e=>{
 const b=subjectButton(e);if(!b||e.pointerType!=='mouse'||b.contains(e.relatedTarget))return;
 clearTimeout(peekTimer);peekTimer=setTimeout(()=>{if(b.isConnected)showPeek(b);},280);
});
document.addEventListener('pointerout',e=>{const b=subjectButton(e);if(b&&e.pointerType==='mouse'&&!b.contains(e.relatedTarget))laterHide();});
document.addEventListener('contextmenu',e=>{const b=subjectButton(e);if(!b)return;e.preventDefault();showPeek(b);});
document.addEventListener('pointerdown',e=>{if(peek&&!peek.contains(e.target)&&!subjectButton(e))hidePeek();});
addEventListener('scroll',e=>{if(peek&&!peek.contains(e.target))hidePeek();},true);

/* ---------- bảng lệnh Ctrl+K ---------- */
let pal=null,palBack=null;
const canPalette=()=>user&&page!=='quiz'&&!inSD()&&!document.querySelector('.cine,.departure-lock,.ask-box');
function commands(){
 const pages=[['Trang chủ','home'],['Lịch sử bài làm','history'],['Thống kê lớp','stats'],['Diễn đàn','forum'],['Cài đặt','profile'],['Gieo quẻ','que'],['Núi Vân Khuy Sơn','nui'],['Thành tích','thanhtich'],['Cây ước nguyện','uocnguyen']];
 const list=pages.map(([label,key])=>({icon:'➜',label,note:'Trang',run:()=>go(key)}));
 if(window.yk?.startSD&&exams.length)list.unshift({icon:'☠',label:'Sudden Death',note:'Bật ngay',run:window.yk.startSD});
 return list.concat(exams.map((e,i)=>({icon:'📝',label:e.title,note:e.subject+' · '+e.qs.length+' câu · '+e.minutes+' phút',run:()=>openExam(i)})));
}
function closePalette(){if(!pal)return;pal.remove();pal=null;palBack?.isConnected&&palBack.focus();}
function openPalette(){
 if(pal||!canPalette())return;
 hidePeek();palBack=document.activeElement;
 pal=document.createElement('div');pal.id='tu-pal';pal.setAttribute('role','dialog');pal.setAttribute('aria-modal','true');pal.setAttribute('aria-label','Tìm nhanh');
 pal.innerHTML='<div class="card"><input type="search" placeholder="Tìm đề hoặc gõ tên trang…" aria-label="Tìm đề hoặc trang" autocomplete="off"><ul role="listbox"></ul><small>↑ ↓ để chọn · Enter để mở · Esc để đóng</small></div>';
 document.body.append(pal);
 const input=pal.querySelector('input'),ul=pal.querySelector('ul'),all=commands();let found=[],at=0;
 const mark=()=>[...ul.children].forEach((li,i)=>{li.setAttribute('aria-selected',i===at);if(i===at)li.scrollIntoView({block:'nearest'});});
 const run=i=>{const c=found[i];if(!c)return;closePalette();c.run();};
 const paint=()=>{
  const words=nrm(input.value).split(' ').filter(Boolean);
  found=all.filter(c=>{const text=nrm(c.label+' '+c.note);return words.every(w=>text.includes(w));}).slice(0,40);at=0;
  ul.innerHTML=found.map(c=>'<li role="option"><span>'+c.icon+'</span><b>'+esc(c.label)+'</b><small>'+esc(c.note)+'</small></li>').join('')||'<li class="none">Không tìm thấy.</li>';
  [...ul.children].forEach((li,i)=>li.onclick=()=>run(i));mark();
 };
 input.oninput=paint;
 input.onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(found.length){at=(at+(e.key==='ArrowDown'?1:-1)+found.length)%found.length;mark();}}
  else if(e.key==='Enter'){e.preventDefault();run(at);}
  else if(e.key==='Tab')e.preventDefault();
 };
 pal.onpointerdown=e=>{if(e.target===pal)closePalette();};
 paint();input.focus();
}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){if(!user)return;e.preventDefault();pal?closePalette():openPalette();}
 else if(e.key==='Escape'){closePalette();hidePeek();}
});

/* ---------- biểu tượng cho từng mục ở menu ---------- */
const ICONS=[[/Trang chủ|Thư viện/,'🏠'],[/^Toán/,'📐'],[/^Vật lí/,'🧲'],[/^Hóa/,'⚗️'],[/^Sinh/,'🌿'],[/^Tiếng Anh/,'🔤'],[/^Lịch sử\d/,'🏺'],[/^Tin/,'💻'],[/^Khác/,'📚'],[/Lịch sử bài/,'🕘'],[/Thống kê/,'📊'],[/hồ sơ|của ai/,'👤'],[/Gieo quẻ/,'🎋'],[/Núi/,'⛰️'],[/Thành tích/,'🏅'],[/Diễn đàn/,'💬'],[/Thông báo/,'🔔'],[/ước/,'🌸'],[/Cài đặt/,'⚙️'],[/Đăng đề/,'📤'],[/Danh sách/,'📋'],[/Báo lỗi/,'🚩'],[/Đổi tên/,'✏️']];
function icons(){
 root.querySelectorAll('.side button:not(.tu-find):not([data-icon])').forEach(b=>{
  if(b.parentElement.matches('.nhom'))return;
  const text=b.textContent.trim(),hit=ICONS.find(([re])=>re.test(text));
  if(hit||b.closest('.subjects'))b.dataset.icon=hit?hit[1]:'📘';
 });
}
new MutationObserver(icons).observe(root,{childList:true,subtree:true});

/* ---------- gắn vào web ---------- */
function decorate(){
 const side=root.querySelector('.side');
 fold.hidden=!side||page==='quiz';
 if(side&&user&&!side.querySelector('.tu-find')){
  const b=document.createElement('button');b.type='button';b.className='tu-find';b.innerHTML='🔍 Tìm nhanh <kbd>Ctrl K</kbd>';b.onclick=openPalette;
  side.querySelector('button')?.before(b);
 }
 if(page==='quiz'){closePalette();hidePeek();}
 if(page==='profile'){const main=root.querySelector('.main');if(main){levelPicker(main);mocEditor(main);}}
 icons();paintCount();
}
const baseRender=render;render=function(){hidePeek();baseRender();decorate();};
const baseProfile=profilePage;profilePage=function(box){baseProfile(box);levelPicker(box);mocEditor(box);};
setInterval(()=>{if(page==='home'){loadMoc();paintCount();}},1000);
if(user&&page!=='quiz')render();else decorate();
})();
