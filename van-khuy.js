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
const MOUNTAIN='<svg viewBox="0 0 800 560" class="yk-mount" role="img" aria-label="Vị trí các bạn trên đường lên núi"><path d="M0 560 190 250 270 320 440 40 560 250 640 190 800 560Z" fill="#6f8d8a"/><path d="M440 40 370 155 410 140 440 175 470 135 510 165Z" fill="#fff"/><path d="M0 560 130 430 260 500 420 380 590 480 700 420 800 560Z" fill="#3f625c"/><path class="way" d="M90 535 C300 520 520 500 540 440 S250 400 280 340 S520 300 500 240 S370 190 420 140 S450 80 440 48" fill="none" stroke="#f6e3b4" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 14"/><text x="456" y="40" font-size="26">⛩️</text><g class="people"></g></svg>';
const rankList=async()=>(await (await col(F_RANK)).get()).docs.map(d=>d.data()).filter(r=>typeof r.name==='string'&&r.name).sort((a,b)=>b.a-a.a);
/* list đã xếp từ cao xuống thấp; focus là người được tô đỏ */
function drawMountain(box,list,focus){
 const top=Math.max(1,...list.map(r=>r.a));
 box.insertAdjacentHTML('beforeend',MOUNTAIN);
 const svg=box.lastElementChild,way=svg.querySelector('.way'),length=way.getTotalLength(),people=svg.querySelector('.people');
 /* vẽ người thấp trước để người dẫn đầu nằm trên cùng; tên chỉ ghi cho 8 người đầu và người đang xem */
 people.innerHTML=[...list.keys()].reverse().map(i=>{const r=list[i],pt=way.getPointAtLength(length*Math.max(0,r.a)/top),me=r.name===focus,side=i%2?-1:1;
  return '<g transform="translate('+pt.x.toFixed(0)+' '+pt.y.toFixed(0)+')"><title>'+esc(r.name)+': vị trí '+(i+1)+'</title><circle r="'+(me?13:10)+'" fill="'+(me?'#c8161d':'#2f2a3a')+'" stroke="#f2c14e" stroke-width="2.5"/><text y="4" text-anchor="middle" font-size="11" fill="#fff">'+(i+1)+'</text>'+(i<8||me?'<text x="'+side*17+'" y="4" text-anchor="'+(side>0?'start':'end')+'" font-size="13" font-weight="700" fill="#fff" stroke="#1d2b2a" stroke-width="3" paint-order="stroke">'+esc(r.name.split(' ').slice(-2).join(' '))+'</text>':'')+'</g>';}).join('');
}
/* bục đỉnh núi: ba người đứng cao nhất, bấm để xem hồ sơ */
const podium=list=>'<div class="yk-top">'+list.slice(0,3).map((r,i)=>'<button type="button" class="p'+(i+1)+(r.name===CONFIG.ADMIN?' admin':'')+'" data-name="'+esc(r.name)+'"><i>'+['🥇','🥈','🥉'][i]+'</i>'+avatar(r.name)+'<strong>'+esc(r.name)+'</strong><small>'+(r.name===CONFIG.ADMIN?'Tông Sư':['Đỉnh núi','Lưng trời','Sườn mây'][i])+'</small></button>').join('')+'</div>';
async function mountainPage(main){
 main.innerHTML='<div class="kicker">Bảng xếp hạng</div><h1>Núi Vân Khuy Sơn</h1><p class="muted">Càng luyện tốt, bạn đứng càng gần đỉnh. Bấm vào một người để xem hồ sơ.</p><section class="card"><p>Đang leo núi…</p></section>';
 const box=main.querySelector('section');
 try{
  await syncMe();
  const [list]=await Promise.all([rankList(),loadAvatars().catch(()=>{})]);
  if(!box.isConnected)return;
  box.innerHTML='<h2>Top đỉnh núi</h2>'+podium(list);
  drawMountain(box,list,user);
  box.insertAdjacentHTML('beforeend','<ol class="yk-rank">'+list.map(r=>'<li'+(r.name===user?' class="me"':'')+'><button type="button" data-name="'+esc(r.name)+'">'+esc(r.name)+'</button></li>').join('')+'</ol>');
  box.querySelectorAll('[data-name]').forEach(b=>b.onclick=()=>window.openProfile?.(b.dataset.name));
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
/* mỗi mệnh đề đúng sai là một câu riêng */
const pool=()=>exams.flatMap(e=>e.qs.flatMap(q=>q.type==='[TF]'?q.statements.map(s=>({q,title:e.title,extra:s.text,right:s.correct})):[{q,title:e.title}]));
/* lửa mô phỏng theo điểm ảnh: nhiệt sinh ở đáy, bốc lên, lệch ngang và nguội dần; chuỗi càng dài lửa càng cao */
function flames(canvas){
 const c=canvas.getContext('2d'),sparks=[];
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 /* bảng màu: trong suốt, đỏ sẫm, đỏ cam, cam, vàng, gần trắng */
 const STOPS=[[0,60,0,0,0],[.16,110,8,0,110],[.34,200,30,0,205],[.55,255,92,0,235],[.75,255,168,20,245],[.9,255,222,100,250],[1,255,246,205,255]];
 const palette=Array.from({length:256},(_,i)=>{const v=i/255,k=Math.max(1,STOPS.findIndex(s=>s[0]>=v)),a=STOPS[k-1],b=STOPS[k],p=(v-a[0])/(b[0]-a[0]);return [1,2,3,4].map(n=>a[n]+(b[n]-a[n])*p);});
 const low=document.createElement('canvas'),l=low.getContext('2d'),GH=110;
 let GW=0,W=0,H=0,cells,image,heat=0,last=0;
 const frame=now=>{
  if(!canvas.isConnected)return;if(!still||!last)requestAnimationFrame(frame);
  if(now-last<33)return;last=now;
  if(W!==canvas.clientWidth||H!==canvas.clientHeight){
   W=canvas.width=canvas.clientWidth;H=canvas.height=canvas.clientHeight;
   GW=Math.max(80,Math.min(320,Math.round(W/5)));low.width=GW;low.height=GH;cells=new Float32Array(GW*(GH+2));image=l.createImageData(GW,GH);
   for(let i=0;i<GH;i++)burn(now);
  }
  burn(now);
  for(let i=0;i<GW*GH;i++){const rgba=palette[Math.max(0,Math.min(255,cells[i]*255|0))],p=i*4;image.data[p]=rgba[0];image.data[p+1]=rgba[1];image.data[p+2]=rgba[2];image.data[p+3]=rgba[3];}
  l.putImageData(image,0,0);
  c.clearRect(0,0,W,H);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(low,0,0,W,H);
  c.globalCompositeOperation='lighter';
  const want=Math.round((W<700?35:80)*(1+heat));
  while(sparks.length<want)sparks.push({x:Math.random()*W,y:H*(.65+Math.random()*.35),v:1.5+Math.random()*4,r:.7+Math.random()*1.8,life:Math.random(),d:Math.random()*9});
  for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.y-=s.v*(1+heat);s.x+=Math.sin(now/300+s.d)*1.4;s.life-=.014;
   if(s.life<=0||s.y<0){sparks.splice(i,1);continue;}
   c.fillStyle='rgba(255,'+Math.round(130+110*s.life)+',60,'+Math.min(1,s.life*1.6)+')';c.beginPath();c.arc(s.x,s.y,s.r,0,7);c.fill();}
  c.globalCompositeOperation='source-over';
 };
 function burn(now){
  heat+=(Math.min(1,(run?.streak||0)/20)-heat)*.03;
  /* hai hàng ẩn dưới đáy là lò lửa, mạnh yếu theo từng cụm trôi ngang */
  for(let x=0;x<GW;x++){const v=.78+.22*Math.sin(x*.11+now/420)*Math.sin(x*.047-now/610)+(Math.random()-.5)*.7;cells[GW*GH+x]=cells[GW*(GH+1)+x]=v;}
  const cool=(2.5-heat)/GH;
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){
   const shift=(Math.random()*3|0)-1,below=(y+1)*GW,from=Math.max(0,Math.min(GW-1,x+shift));
   const v=(cells[below+from]*2+cells[below+x]+cells[(y+2)*GW+from])/4;
   cells[y*GW+x]=v-Math.random()*cool*1.6;
  }
 }
 requestAnimationFrame(frame);
}
/* nhạc Sudden Death: bật tắt được, nhớ lựa chọn trên từng máy */
const SONG_NAME='Slipknot - Psychosocial (Instrumental version)';
const song=new Audio('sudden-death.m4a');song.loop=true;song.preload='none';
function playSong(){const v=(window.soundLevel?.('music')??50)/100;song.muted=v===0;song.volume=v;if(song.error)song.load();song.play().catch(e=>console.warn('Chưa phát được nhạc Sudden Death:',e.name)).finally(songState);}
function songState(){
 const b=run?.el.querySelector('.yk-song');if(!b)return;
 const on=!song.paused;b.setAttribute('aria-pressed',on);
 b.textContent=song.error?'Không tải được file sudden-death.m4a':(on?'⏸ Tắt nhạc · ':'▶ Bật nhạc · ')+SONG_NAME;
}
song.onplay=song.onpause=song.onerror=songState;
function songStart(el){
 el.insertAdjacentHTML('beforeend','<button type="button" class="yk-song"></button>');
 el.querySelector('.yk-song').onclick=()=>{const off=!song.paused;if(off)song.pause();else playSong();store.set('sg-sd-music',off?'off':'on');};
 window.holdMusic?.(true);song.currentTime=0;if(store.get('sg-sd-music','on')!=='off')playSong();songState();
}
/* luật như thi thật: toàn màn hình, rời màn hình lần 2 hoặc không quay lại trong 5 giây thì hủy */
const SD_MAX=2,SD_RETURN=5;
function full(){const d=document.documentElement;if(d.requestFullscreen&&!document.fullscreenElement)d.requestFullscreen().catch(()=>{});}
function guard(){
 const me=run;
 me.left=0;me.last=0;me.returnBy=0;me.timer=null;me.armed=false;
 const warn=()=>me.el.querySelector('.yk-warn');
 const check=()=>{
  if(!me.returnBy||run!==me)return;
  if(Date.now()>=me.returnBy){cancelSD('Bạn đã không quay lại trong '+SD_RETURN+' giây.');return;}
  const n=warn()?.querySelector('b');if(n)n.textContent=Math.ceil((me.returnBy-Date.now())/1000);
 };
 const leave=()=>{
  if(run!==me||!me.armed||me.over)return;
  if(Date.now()-me.last<1500)return;me.last=Date.now();
  if(++me.left>=SD_MAX){cancelSD('Bạn đã rời màn hình thi '+me.left+' lần.');return;}
  me.returnBy=Date.now()+SD_RETURN*1000;me.timer=setInterval(check,250);
  me.el.querySelector('.yk-sd-box').inert=true;
  me.el.insertAdjacentHTML('beforeend','<div class="yk-warn" role="alert"><div><strong>Đã ghi nhận rời màn hình thi</strong><p>Bấm Tiếp tục trong <b>'+SD_RETURN+'</b> giây, nếu không lượt này bị hủy. Vi phạm thêm 1 lần nữa cũng bị hủy.</p><button type="button">Tiếp tục</button></div></div>');
  warn().querySelector('button').onclick=()=>{check();if(run!==me||!me.returnBy)return;clearInterval(me.timer);me.returnBy=0;me.last=0;warn().remove();me.el.querySelector('.yk-sd-box').inert=false;full();};
 };
 const seen=()=>{if(document.hidden)leave();else check();};
 const screenOff=()=>{if(!document.fullscreenElement&&!document.hidden)leave();};
 document.addEventListener('visibilitychange',seen);document.addEventListener('fullscreenchange',screenOff);
 me.unguard=()=>{clearInterval(me.timer);me.returnBy=0;warn()?.remove();document.removeEventListener('visibilitychange',seen);document.removeEventListener('fullscreenchange',screenOff);};
}
function finishRun(){run.over=true;run.unguard();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}
/* vi phạm: không tính chuỗi, không lưu gì */
function cancelSD(why){
 finishRun();song.pause();
 const box=run.el.querySelector('.yk-sd-box');box.inert=false;
 box.innerHTML='<header><b>LƯỢT ĐẤU BỊ HỦY</b></header><p class="yk-q">'+esc(why)+' Chuỗi của lượt này không được tính và không được lưu.</p><div class="yk-answers"><button type="button" class="leave">Thoát</button></div>';
 box.querySelector('.leave').onclick=closeSD;
}
function startSD(){
 const list=pool();if(!list.length){alert('Chưa có câu hỏi nào.');return;}
 if(!confirm('Sudden Death theo luật thi thật: câu hỏi lấy ngẫu nhiên từ tất cả đề, sai một câu là dừng. Rời tab hoặc thoát toàn màn hình đến lần thứ 2, hoặc không bấm Tiếp tục trong 5 giây, thì lượt bị hủy. Bắt đầu?'))return;
 full();
 for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
 const el=document.createElement('div');el.id='yk-sd';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Sudden Death');
 el.innerHTML='<canvas aria-hidden="true"></canvas><div class="yk-sd-box"></div>';document.body.append(el);document.body.style.overflow='hidden';
 run={el,list,i:0,streak:0};songStart(el);flames(el.querySelector('canvas'));guard();ask();
 /* giám sát và câu trả lời mở ra sau khi nghi thức niêm phong khép lại */
 const me=run,wait=window.ysgSealCeremony?.('Sudden Death','TỬ CHIẾN · ĐÃ NIÊM PHONG')||0;
 const box=el.querySelector('.yk-sd-box');box.inert=wait>0;
 setTimeout(()=>{if(run!==me||me.over)return;me.armed=true;if(!me.returnBy){box.inert=false;box.querySelector('input')?.focus();}},wait);
}
function closeSD(){
 song.pause();window.holdMusic?.(false);
 if(run){run.unguard();run.el.remove();}run=null;
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 document.body.style.overflow='';render();
}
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
 finishRun();const streak=run.streak,box=run.el.querySelector('.yk-sd-box'),shown=run;
 const why=run.list[run.i]?.q.explain;
 box.innerHTML='<header><b>KẾT THÚC</b></header><p class="yk-q">'+esc(message)+'</p>'+(why?'<p>'+esc(why)+'</p>':'')+'<p class="yk-big">Chuỗi đúng: '+streak+'</p><p class="yk-a">Đang tính kết quả A…</p><div class="yk-answers"><button type="button" class="again">Chơi lại</button><button type="button" class="leave">Thoát</button></div>';
 if(typeof renderMathInElement==='function')renderMathInElement(box,MATH);
 box.querySelector('.again').onclick=()=>{closeSD();startSD();};box.querySelector('.leave').onclick=closeSD;
 store.set('sg-streak:'+user,Math.max(streak,store.get('sg-streak:'+user,0)));
 try{const d=await syncMe(streak);if(run===shown)box.querySelector('.yk-a').textContent='Kết quả A = '+fix(d.a)+' (chuỗi cao nhất '+d.streak+', TB Toán/Lí/Hóa '+d.averages.map(fix).join(' / ')+')';}
 catch(e){if(run===shown)box.querySelector('.yk-a').textContent='Chưa lưu được kết quả A: '+(e.code||e.message);}
}

/* trang hồ sơ (ho-so.js) dùng chung */
window.yk={BADGES,syncMe,rankList,drawMountain,startSD};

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
