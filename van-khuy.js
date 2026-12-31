/* Vân Khuy Sơn: gieo quẻ, Sudden Death, núi xếp hạng, thành tích, cây ước nguyện. */
(()=>{
const F_RANK='ye_shunguang_ranks',F_WISH='ye_shunguang_wishes';
const PAGES=[['que','Gieo quẻ'],['nui','Núi Vân Khuy Sơn'],['thanhtich','Thành tích'],['uocnguyen','Cây ước nguyện']];
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const today=()=>new Date().toLocaleDateString('en-CA');
const fix=n=>(+n).toFixed(2).replace('.',',');
const col=async name=>{await ysInitAuth();return (await db()).collection(name);};

/* ---------- kết quả A ---------- */
const A_SUBJECTS=['toan','vat li','hoa hoc'];
/* A = chuỗi đúng dài nhất + (TB Toán + TB Lí + TB Hóa) / 3. Muốn đổi công thức thì sửa dòng này. */
const scoreA=(streak,averages)=>+(streak+averages.reduce((s,v)=>s+v,0)/3).toFixed(2);
async function syncMe(newStreak=0){
 const who=user,results=await col(YS_COLLECTION),ranks=await col(F_RANK);
 const [mine,old]=await Promise.all([results.where('name','==',who).get(),ranks.doc(who).get()]);
 const rows=mine.docs.map(d=>d.data()).filter(r=>r.name===who),prev=old.exists?old.data():{};
 const subjectOf=r=>subjectKey(r.subject||exams.find(e=>e.title===r.title)?.subject||'');
 const averages=A_SUBJECTS.map(k=>{const list=rows.filter(r=>subjectOf(r)===k);return list.length?list.reduce((s,r)=>s+(+r.score||0),0)/list.length:0;});
 const streak=Math.max(newStreak,prev.streak||0,store.get('sg-streak:'+who,0));
 store.set('sg-streak:'+who,streak);
 /* lịch sử chỉ giữ một số bài mới nhất, nên các mốc đã đạt được lưu riêng và không bị giảm */
 const data={uid:uidNow(),name:who,streak,averages:averages.map(v=>+v.toFixed(2)),a:scoreA(streak,averages),
  tens:Math.max(prev.tens||0,rows.filter(r=>+r.score>=10).length),attempts:Math.max(prev.attempts||0,rows.length),
  joined:[prev.joined,...rows.map(r=>r.date),new Date().toISOString()].filter(Boolean).sort()[0],date:new Date().toISOString()};
 await ranks.doc(who).set(data);
 return data;
}

/* ---------- gieo quẻ ---------- */
const QUE=[
 ['Đại cát','Mây tan, đỉnh núi hiện ra trước mắt.','Hôm nay hợp để thử đề khó nhất bạn còn ngại.'],
 ['Thượng cát','Kiếm mài đã đủ sắc, đường lên tự mở.','Làm một đề tính giờ, bạn đang vào phong độ.'],
 ['Cát','Suối nhỏ chảy mãi cũng tới biển lớn.','Ôn đều tay, đừng bỏ buổi hôm nay.'],
 ['Trung cát','Trúc trong sương vẫn lặng lẽ cao thêm.','Xem lại những câu từng làm sai.'],
 ['Tiểu cát','Hoa đào chưa nở, nụ đã đầy cành.','Một đề ngắn là đủ để khởi động.'],
 ['Bình','Núi yên, gió lặng, lòng người nên tĩnh.','Đọc kỹ đề, chậm một chút mà chắc.'],
 ['Tiểu hung','Sương dày che lối, chớ vội bước nhanh.','Kiểm tra lại đơn vị và dấu trước khi nộp.']];
function drawFortune(){
 const key=user+'|'+today();let h=2166136261;for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
 const weights=[1,2,4,4,4,3,2];let r=h%20,i=0;while(r>=weights[i])r-=weights[i++];
 return i;
}
function quePage(main){
 const done=store.get('sg-que:'+user,'')===today(),q=QUE[drawFortune()];
 main.innerHTML='<div class="kicker">Yunkui Summit · Vân Khuy Sơn</div><h1>Gieo quẻ hôm nay</h1><section class="card yk-que"><div class="yk-tube" aria-hidden="true">'+'<i></i>'.repeat(7)+'<span>雲嶽</span></div><button type="button" class="primary">Lắc ống xăm</button><div class="yk-slip" hidden><h2>'+q[0]+'</h2><p class="yk-verse">'+q[1]+'</p><p>'+q[2]+'</p><small>Mỗi ngày một quẻ. Mai quay lại nhé. Quẻ chỉ để vui.</small></div></section>';
 const button=main.querySelector('button.primary'),slip=main.querySelector('.yk-slip'),tube=main.querySelector('.yk-tube');
 const reveal=()=>{slip.hidden=false;button.hidden=true;};
 if(done){reveal();return;}
 button.onclick=()=>{button.disabled=true;tube.classList.add('shake');setTimeout(()=>{tube.classList.remove('shake');store.set('sg-que:'+user,today());reveal();},1600);};
}

/* ---------- núi xếp hạng ---------- */
async function mountainPage(main){
 main.innerHTML='<div class="kicker">Bảng xếp hạng</div><h1>Núi Vân Khuy Sơn</h1><p class="muted">A = chuỗi đúng dài nhất ở Sudden Death + (TB Toán + TB Lí + TB Hóa) / 3. A càng cao, bạn đứng càng gần đỉnh.</p><section class="card"><p>Đang leo núi…</p></section>';
 const box=main.querySelector('section');
 try{
  await syncMe();
  const list=(await (await col(F_RANK)).get()).docs.map(d=>d.data()).sort((a,b)=>b.a-a.a);
  if(!box.isConnected)return;
  const top=Math.max(1,...list.map(r=>r.a));
  box.innerHTML='<svg viewBox="0 0 800 560" class="yk-mount" role="img" aria-label="Vị trí các bạn trên đường lên núi"><path d="M0 560 190 250 270 320 440 40 560 250 640 190 800 560Z" fill="#6f8d8a"/><path d="M440 40 370 155 410 140 440 175 470 135 510 165Z" fill="#fff"/><path d="M0 560 130 430 260 500 420 380 590 480 700 420 800 560Z" fill="#3f625c"/><path class="way" d="M90 535 C300 520 520 500 540 440 S250 400 280 340 S520 300 500 240 S370 190 420 140 S450 80 440 48" fill="none" stroke="#f6e3b4" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 14"/><text x="456" y="40" font-size="26">⛩️</text><g class="people"></g></svg><ol class="yk-rank">'+list.map(r=>'<li'+(r.name===user?' class="me"':'')+'><span>'+esc(r.name)+'</span><b>A = '+fix(r.a)+'</b><small>chuỗi '+(+r.streak||0)+'</small></li>').join('')+'</ol>';
  const way=box.querySelector('.way'),length=way.getTotalLength(),people=box.querySelector('.people');
  /* vẽ người thấp trước để người dẫn đầu nằm trên cùng; tên chỉ ghi cho 8 người đầu và chính mình */
  people.innerHTML=[...list.keys()].reverse().map(i=>{const r=list[i],pt=way.getPointAtLength(length*Math.max(0,r.a)/top),me=r.name===user,side=i%2?-1:1;
   return '<g transform="translate('+pt.x.toFixed(0)+' '+pt.y.toFixed(0)+')"><title>'+esc(r.name)+': A = '+fix(r.a)+'</title><circle r="'+(me?13:10)+'" fill="'+(me?'#c8161d':'#2f2a3a')+'" stroke="#f2c14e" stroke-width="2.5"/><text y="4" text-anchor="middle" font-size="11" fill="#fff">'+(i+1)+'</text>'+(i<8||me?'<text x="'+side*17+'" y="4" text-anchor="'+(side>0?'start':'end')+'" font-size="13" font-weight="700" fill="#fff" stroke="#1d2b2a" stroke-width="3" paint-order="stroke">'+esc(r.name.split(' ').slice(-2).join(' '))+'</text>':'')+'</g>';}).join('');
 }catch(e){box.innerHTML='<p class="error">Chưa tải được núi: '+esc(e.code||e.message)+'</p>';}
}

/* ---------- thành tích ---------- */
const BADGES=[
 ['🌱','Bước chân đầu','Làm bài đầu tiên',d=>d.attempts,1],
 ['📚','Chăm chỉ','Làm 20 bài',d=>d.attempts,20],
 ['💯','Điểm 10 đầu tiên','Một bài 10 điểm',d=>d.tens,1],
 ['🏵️','Ngũ hoa','Năm bài 10 điểm',d=>d.tens,5],
 ['👑','Thập toàn','Mười bài 10 điểm',d=>d.tens,10],
 ['⚔️','Kiếm khí','Chuỗi 5 ở Sudden Death',d=>d.streak,5],
 ['🔥','Bất bại','Chuỗi 15 ở Sudden Death',d=>d.streak,15],
 ['🐉','Đỉnh Vân Khuy','Chuỗi 30 ở Sudden Death',d=>d.streak,30],
 ['🤝','Gắn kết 1 tháng','Đồng hành 30 ngày',d=>d.days,30],
 ['🎋','Gắn kết 6 tháng','Đồng hành 180 ngày',d=>d.days,180],
 ['🏔️','Gắn kết 1 năm','Đồng hành 365 ngày',d=>d.days,365]];
async function badgePage(main){
 main.innerHTML='<div class="kicker">Huy hiệu</div><h1>Thành tích</h1><section class="yk-badges"><p>Đang tải…</p></section>';
 const box=main.querySelector('section');
 try{
  const d=await syncMe();d.days=Math.floor((Date.now()-Date.parse(d.joined))/864e5);
  box.innerHTML=BADGES.map(([icon,name,how,value,goal])=>{const v=Math.max(0,value(d)||0),got=v>=goal;return '<article class="card yk-badge'+(got?' got':'')+'"><span>'+icon+'</span><h3>'+name+'</h3><p class="muted">'+how+'</p><div class="meter"><i style="width:'+Math.min(100,v/goal*100)+'%"></i></div><small>'+(got?'Đã đạt':Math.min(v,goal)+' / '+goal)+'</small></article>';}).join('');
 }catch(e){box.innerHTML='<p class="error">Chưa tải được thành tích: '+esc(e.code||e.message)+'</p>';}
}

/* ---------- cây ước nguyện ---------- */
let wishDraft='';
async function wishPage(main){
 main.innerHTML='<div class="kicker">Góp ý và lời nhắn</div><h1>Cây ước nguyện</h1><form class="card"><label>Bạn muốn web có thêm gì, hay muốn nói điều gì?<textarea rows="3" maxlength="300" required></textarea></label><button class="primary">Treo lên cây</button><p class="muted">Cả lớp đọc được lời ước kèm tên bạn.</p></form><section class="yk-tree"><p>Đang tải…</p></section>';
 const form=main.querySelector('form'),area=form.querySelector('textarea'),note=form.querySelector('p'),tree=main.querySelector('.yk-tree');
 area.value=wishDraft;area.oninput=()=>{wishDraft=area.value;};
 const load=async()=>{
  try{
   const snap=await (await col(F_WISH)).orderBy('date','desc').limit(60).get();
   tree.innerHTML=snap.docs.map(d=>{const w=d.data();return '<article class="yk-wish"><p>'+esc(w.text)+'</p><small>'+esc(w.name)+' · '+esc(fmtDate(w.date))+'</small>'+(w.uid===uidNow()||isRealAdmin()?'<button type="button" data-id="'+esc(d.id)+'" aria-label="Gỡ lời ước">×</button>':'')+'</article>';}).join('')||'<p class="muted">Cây đang chờ lời ước đầu tiên.</p>';
   tree.querySelectorAll('[data-id]').forEach(b=>b.onclick=async()=>{if(!confirm('Gỡ lời ước này?'))return;try{await (await col(F_WISH)).doc(b.dataset.id).delete();load();}catch(e){alert('Không gỡ được: '+(e.code||e.message));}});
  }catch(e){tree.innerHTML='<p class="error">Chưa tải được cây: '+esc(e.code||e.message)+'</p>';}
 };
 form.onsubmit=async e=>{e.preventDefault();const text=area.value.trim();if(!text)return;const button=form.querySelector('button');button.disabled=true;
  try{await (await col(F_WISH)).doc(crypto.randomUUID()).set({uid:uidNow(),name:user,text,date:new Date().toISOString()});wishDraft=area.value='';note.textContent='Đã treo lời ước.';load();}
  catch(x){note.textContent='Chưa gửi được: '+(x.code||x.message);}
  button.disabled=false;
 };
 load();
}

/* ---------- Sudden Death ---------- */
let run=null,ac=null,beat=null,step=0;
function music(){
 const vol=(window.soundLevel?.('sfx')??50)/100;const C=window.AudioContext||window.webkitAudioContext;
 if(!C||!vol)return;
 ac=ac||new C();ac.resume();
 const hit=(freq,len,gain,type,drop)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);if(drop)o.frequency.exponentialRampToValueAtTime(drop,t+len);g.gain.setValueAtTime(gain*vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len);};
 const tick=()=>{
  const bass=[73,73,87,73,98,73,87,69][step%8];
  if(step%2===0)hit(150,.18,.5,'sine',40);
  hit(bass,.14,.14,'sawtooth');
  if(step%4===2)hit(900,.05,.08,'square',200);
  if(step%16>=12)hit(bass*8,.09,.05,'triangle');
  step++;
  /* chuỗi càng dài nhạc càng gấp */
  beat=setTimeout(tick,Math.max(105,190-(run?run.streak*4:0)));
 };
 clearTimeout(beat);tick();
}
/* mỗi mệnh đề đúng sai là một câu riêng */
const pool=()=>exams.flatMap(e=>e.qs.flatMap(q=>q.type==='[TF]'?q.statements.map(s=>({q,title:e.title,extra:s.text,right:s.correct})):[{q,title:e.title}]));
function flames(canvas){
 const c=canvas.getContext('2d'),list=[];
 const frame=()=>{
  if(!canvas.isConnected)return;requestAnimationFrame(frame);
  const W=canvas.width=canvas.clientWidth,H=canvas.height=canvas.clientHeight;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  while(list.length<170)list.push({x:Math.random()*W,y:H+Math.random()*40,v:1.5+Math.random()*3.5,r:14+Math.random()*34,life:1});
  c.globalCompositeOperation='lighter';
  for(let i=list.length-1;i>=0;i--){const f=list[i];f.y-=f.v;f.x+=Math.sin(f.y/30+f.r)*1.2;f.life-=.016;f.r*=.982;
   if(f.life<=0){list.splice(i,1);continue;}
   const g=c.createRadialGradient(f.x,f.y,0,f.x,f.y,f.r);g.addColorStop(0,'rgba(255,'+Math.round(60+f.life*170)+',30,'+f.life*.45+')');g.addColorStop(1,'rgba(180,20,0,0)');c.fillStyle=g;c.fillRect(f.x-f.r,f.y-f.r,f.r*2,f.r*2);}
 };
 frame();
}
function startSD(){
 const list=pool();if(!list.length){alert('Chưa có câu hỏi nào.');return;}
 for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
 const el=document.createElement('div');el.id='yk-sd';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Sudden Death');
 el.innerHTML='<canvas aria-hidden="true"></canvas><div class="yk-sd-box"></div>';document.body.append(el);document.body.style.overflow='hidden';
 run={el,list,i:0,streak:0};window.holdMusic?.(true);flames(el.querySelector('canvas'));music();ask();
}
function closeSD(){clearTimeout(beat);run?.el.remove();run=null;document.body.style.overflow='';window.holdMusic?.(false);render();}
function ask(){
 const {q,extra,title}=run.list[run.i],box=run.el.querySelector('.yk-sd-box');
 const answers=q.type==='[MC]'?q.options.map((o,i)=>'<button type="button" data-v="'+i+'">'+String.fromCharCode(65+i)+'. '+esc(o)+'</button>').join(''):q.type==='[TF]'?'<button type="button" data-v="1">Đúng</button><button type="button" data-v="0">Sai</button>':'<form><input autocomplete="off" required aria-label="Đáp án của bạn"><button>Trả lời</button></form>';
 box.innerHTML='<header><b>SUDDEN DEATH</b><span>🔥 Chuỗi '+run.streak+'</span><button type="button" class="quit">Dừng lại</button></header><small>'+esc(title)+'</small><p class="yk-q">'+esc(q.text)+'</p>'+(typeof examImageHtml==='function'?examImageHtml(q):'')+(extra?'<p class="yk-q">“'+esc(extra)+'” — đúng hay sai?</p>':'')+'<div class="yk-answers">'+answers+'</div>';
 if(typeof renderMathInElement==='function')renderMathInElement(box,MATH);
 box.querySelector('.quit').onclick=()=>end('Bạn đã dừng.');
 box.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>judge(q.type==='[TF]'?(b.dataset.v==='1')===run.list[run.i].right:credit(q,+b.dataset.v)===1));
 const form=box.querySelector('form');if(form){form.onsubmit=e=>{e.preventDefault();judge(credit(q,form.querySelector('input').value)===1);};form.querySelector('input').focus();}
}
function judge(ok){
 if(!ok){const {q,right}=run.list[run.i];end('Sai rồi! Đáp án đúng: '+(q.type==='[TF]'?(right?'Đúng':'Sai'):q.type==='[MC]'?String.fromCharCode(65+q.correct):q.answer.split('|')[0]));return;}
 run.streak++;run.i++;
 if(run.i>=run.list.length)end('Bạn đã vượt qua toàn bộ câu hỏi!');else ask();
}
async function end(message){
 clearTimeout(beat);const streak=run.streak,box=run.el.querySelector('.yk-sd-box'),shown=run;
 const why=run.list[run.i]?.q.explain;
 box.innerHTML='<header><b>KẾT THÚC</b></header><p class="yk-q">'+esc(message)+'</p>'+(why?'<p>'+esc(why)+'</p>':'')+'<p class="yk-big">Chuỗi đúng: '+streak+'</p><p class="yk-a">Đang tính kết quả A…</p><div class="yk-answers"><button type="button" class="again">Chơi lại</button><button type="button" class="leave">Thoát</button></div>';
 if(typeof renderMathInElement==='function')renderMathInElement(box,MATH);
 box.querySelector('.again').onclick=()=>{closeSD();startSD();};box.querySelector('.leave').onclick=closeSD;
 store.set('sg-streak:'+user,Math.max(streak,store.get('sg-streak:'+user,0)));
 try{const d=await syncMe(streak);if(run===shown)box.querySelector('.yk-a').textContent='Kết quả A = '+fix(d.a)+' (chuỗi cao nhất '+d.streak+', TB Toán/Lí/Hóa '+d.averages.map(fix).join(' / ')+')';}
 catch(e){if(run===shown)box.querySelector('.yk-a').textContent='Chưa lưu được kết quả A: '+(e.code||e.message);}
}

/* ---------- gắn vào web ---------- */
const base=render;
render=function(){
 base();
 const side=root.querySelector('.side');if(!side||!user)return;
 PAGES.forEach(([key,label])=>{const b=document.createElement('button');b.type='button';b.textContent=label;if(page===key)b.className='active';b.onclick=()=>go(key);side.insertBefore(b,side.querySelector('small'));});
 const main=root.querySelector('.main');
 if(page==='que')quePage(main);else if(page==='nui')mountainPage(main);else if(page==='thanhtich')badgePage(main);else if(page==='uocnguyen')wishPage(main);
 if(page==='home'){
  const actions=main.querySelector('.hero .actions');
  if(actions&&pool().length){const b=document.createElement('button');b.type='button';b.className='yk-sd-go';b.textContent='☠ Sudden Death';b.onclick=startSD;actions.append(b);}
 }
};
if(user&&page!=='quiz')render();
})();
