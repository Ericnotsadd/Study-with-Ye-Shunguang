const root=document.querySelector('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let user=localStorage.getItem('sg-name')||'', exams=[], page=user?'home':'login', active=null, timer=null, stream=null, events=[];
const historyKey=()=> 'sg-results-'+user.toLocaleLowerCase('vi');
function parseExam(text,file){
 const blocks=text.replace(/^\uFEFF/,'').replace(/\r/g,'').trim().split(/\n\s*\n/);
 const meta={}; blocks.shift().split('\n').forEach(l=>{let i=l.indexOf(':');if(i>0)meta[l.slice(0,i).trim().toUpperCase()]=l.slice(i+1).trim();});
 const qs=blocks.map((block,index)=>{
  let lines=block.split('\n').map(s=>s.trim()).filter(Boolean), type=(lines.shift()||'').toUpperCase();
  if(!['[MC]','[TF]','[SHORT]'].includes(type))throw Error(file+' · Sai loại câu '+(index+1));
  let answer='',explain='', body=[];
  lines.forEach(l=>{if(/^ANSWER:/i.test(l))answer=l.slice(7).trim();else if(/^EXPLAIN:/i.test(l))explain=l.slice(8).trim();else body.push(l);});
  let q={type,text:body.shift()||'',answer,explain};
  if(type==='[MC]'){q.options=body.map(l=>l.replace(/^[A-Z][.)]\s*/i,''));q.correct=answer.toUpperCase().charCodeAt(0)-65;if(q.options.length<2||q.correct<0||q.correct>=q.options.length||answer.length!==1)throw Error('Sai đáp án câu '+(index+1));}
  if(type==='[TF]'){q.statements=body.map(l=>{let m=l.match(/^(.+?)\s*\|\s*(Đ|S|Đúng|Sai)$/i);if(!m)throw Error('Sai mệnh đề câu '+(index+1));return {text:m[1].replace(/^[a-z][.)]\s*/i,''),correct:/^đ/i.test(m[2])};});if(!q.statements.length)throw Error('Thiếu mệnh đề');}
  if(type==='[SHORT]'&&!answer)throw Error('Thiếu đáp án ngắn');
  if(!q.text)throw Error('Thiếu nội dung câu hỏi');return q;
 });
 if(!meta.TITLE||!qs.length)throw Error('Thiếu TITLE hoặc câu hỏi');
 return {id:file,title:meta.TITLE,subject:meta.SUBJECT||'Khác',minutes:Math.max(1,Number(meta.MINUTES)||15),qs};
}
async function load(){
 try{let list=await (await fetch('exams.json')).json();let loaded=await Promise.all(list.map(async f=>{let r=await fetch(f);if(!r.ok)throw Error(f);return parseExam(await r.text(),f);}));exams=loaded;}
 catch(e){if(location.protocol==='file:'&&window.DEMO_TEXT)exams=[parseExam(window.DEMO_TEXT,'Deonthi.txt')];else{root.innerHTML='<main class="main card">Không tải được danh sách đề. Kiểm tra exams.json và tên tệp đề.</main>';return;}}
 render();
}
function login(){root.innerHTML='<main class="login"><div class="login-card"><form class="login-form"><div class="brand"><span class="mark">✦</span>Shunguang Study</div><div class="kicker">Chào mừng bạn</div><h1>Bắt đầu học</h1><p class="muted">Nhập họ và tên đầy đủ để vào thư viện đề. Quản trị viên nhập thêm mật khẩu.</p><label>Tên của bạn<input name="name" required maxlength="40" autocomplete="nickname"></label><button class="primary">Vào không gian học →</button><small>Bài làm được lưu trực tuyến để xem lại lịch sử và thống kê.</small></form><div class="art"><div><div class="kicker">Study space</div><h2>Không gian ôn luyện</h2><p>Chọn đề, làm bài và xem lại lịch sử bài làm của bạn.</p></div></div></div></main>';root.querySelector('form').onsubmit=e=>{e.preventDefault();let n=e.target.elements.namedItem('name').value.trim();if(!n)return;user=n;localStorage.setItem('sg-name',n);page='home';render();};}
function records(){try{return JSON.parse(localStorage.getItem(historyKey())||'[]')}catch{return []}}
function render(){
 if(!user){login();return;}
 if(page==='quiz'&&active){quizView();return;}
 let body='';
 if(page==='home')body='<section class="hero"><div class="kicker">Không gian học tập</div><h1>Xin chào, '+esc(user)+'</h1><p>Chọn một đề trong thư viện để bắt đầu. Mỗi bài làm xong đều được lưu vào lịch sử bài làm của bạn.</p></section><section class="section"><h2>Thư viện đề</h2><div class="grid">'+exams.map((e,i)=>'<article class="card"><span class="tag">'+esc(e.subject)+'</span><span class="tag">'+e.qs.length+' câu</span><h3>'+esc(e.title)+'</h3><p class="muted">'+e.minutes+' phút thi</p><div class="actions"><button class="primary" onclick="selectMode('+i+')">Chọn chế độ →</button></div></article>').join('')+'</div></section>';
 if(page==='history'||page==='stats'){
  body='<div class="kicker">Kết quả đã lưu trực tuyến</div><h1>'+(page==='stats'?'Thống kê lớp':'Lịch sử bài làm')+'</h1><section class="section" id="online-results"></section>';
 }
 if(page==='mode'){let e=exams[activeIndex];body='<div class="kicker">'+esc(e.subject)+'</div><h1>'+esc(e.title)+'</h1><section class="section grid"><article class="card"><span class="tag">Tự do</span><h2>Luyện tập</h2><p>Làm tự do, không giới hạn thời gian. Bài làm vẫn được lưu vào lịch sử.</p><button class="primary" onclick="start(\'practice\')">Bắt đầu luyện tập</button></article><article class="card"><span class="tag">Tính giờ</span><h2>Thi thật</h2><p>'+e.minutes+' phút, có đồng hồ đếm ngược. Hệ thống ghi nhận khi bạn rời tab hoặc thoát toàn màn hình.</p><button class="primary" onclick="start(\'exam\')">Bắt đầu thi</button></article></section>';}
 if(page==='who')body='<div class="kicker">Quản trị</div><h1>Ai đã làm bài</h1><section class="section" id="online-results"></section>';
 root.innerHTML='<div class="shell"><aside class="side"><div class="brand"><span class="mark">✦</span>Shunguang</div><button class="'+(page==='home'?'active':'')+'" onclick="go(\'home\')">Thư viện đề</button><button class="'+(page==='history'?'active':'')+'" onclick="go(\'history\')">Lịch sử bài làm</button><button onclick="go(&quot;stats&quot;)">Thống kê lớp</button>'+(YS_ADMIN?'<button class="'+(page==='who'?'active':'')+'" onclick="go(\'who\')">Ai đã làm bài</button>':'')+'<small>'+esc(user)+'</small><button onclick="logout()">Đổi tên</button></aside><main class="main">'+body+'</main></div>';
}
let activeIndex=0;
function go(p){page=p;render();if(p==='history'||p==='stats')onlineHistory(p==='stats');}
function logout(){let n=prompt('Nhập tên mới',user);if(n&&n.trim()){user=n.trim().slice(0,40);localStorage.setItem('sg-name',user);page='home';render();}}
function selectMode(i){activeIndex=i;page='mode';render()}
async function start(mode){
 if(mode==='exam'){
  if(!confirm('Thi thật có tính giờ và ghi nhận khi rời tab hoặc thoát toàn màn hình trên thiết bị này. Bắt đầu?'))return;
  try{await document.documentElement.requestFullscreen();}catch{alert('Trình duyệt không mở được toàn màn hình.');return;}
 }
 let e=exams[activeIndex];events=[];active={exam:e,mode,index:0,answers:[],end:mode==='exam'?Date.now()+e.minutes*60000:null};page='quiz';render();
 if(active.end)timer=setInterval(tick,500);
}
function tick(){if(!active||!active.end)return;let left=Math.max(0,Math.ceil((active.end-Date.now())/1000));let el=document.querySelector('#clock');if(el)el.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(!left)finish();}
function recordDeparture(reason){
 if(active?.mode!=='exam')return;
 events.push({reason,time:new Date().toISOString()});
 if(!document.hidden)showDepartureWarning();
}
function showDepartureWarning(){
 if(active?.mode!=='exam'||!events.length)return;
 let box=document.querySelector('#departure-warning');
 if(!box){box=document.createElement('div');box.id='departure-warning';box.className='departure-warning';box.setAttribute('role','alert');document.body.append(box);}
 box.innerHTML='<strong>Đã ghi nhận rời màn hình thi</strong><p>Số sự kiện: '+events.length+'. Việc này chỉ được lưu trên thiết bị.</p><button class="primary" onclick="this.parentElement.remove()">Tiếp tục</button>';
}
let wasHidden=false;
document.addEventListener('visibilitychange',()=>{
 if(active?.mode!=='exam')return;
 if(document.hidden){wasHidden=true;recordDeparture('Rời tab');}
 else if(wasHidden){wasHidden=false;showDepartureWarning();}
});
document.addEventListener('fullscreenchange',()=>{
 if(active?.mode==='exam'&&!document.fullscreenElement&&!document.hidden)recordDeparture('Thoát toàn màn hình');
});
function quizView(){
 let a=active,q=a.exam.qs[a.index],v=a.answers[a.index];
 let fields=q.type==='[MC]'?q.options.map((o,i)=>'<label class="option"><input type="radio" name="ans" '+(v===i?'checked':'')+' onchange="setAnswer('+i+')"> '+String.fromCharCode(65+i)+'. '+esc(o)+'</label>').join(''):q.type==='[TF]'?q.statements.map((s,i)=>'<div class="statement"><p>'+esc(s.text)+'</p>'+[true,false].map(b=>'<label class="option"><input type="radio" name="tf'+i+'" '+(v?.[i]===b?'checked':'')+' onchange="setTF('+i+','+b+')"> '+(b?'Đúng':'Sai')+'</label>').join('')+'</div>').join(''):'<label>Câu trả lời<input value="'+esc(v??'')+'" oninput="setAnswer(this.value)" placeholder="Nhập đáp án"></label>';
 root.innerHTML='<main class="main quiz"><div class="kicker">'+esc(a.exam.subject)+' · '+(a.mode==='exam'?'Thi thật':'Luyện tập')+'</div><h2>'+esc(a.exam.title)+'</h2>'+(a.mode==='exam'?'<div class="monitor"><span class="timer" id="clock"></span><small>Ghi nhận rời màn hình thi</small></div>':'')+'<div class="bar"><i style="width:'+((a.index+1)/a.exam.qs.length*100)+'%"></i></div><article class="card"><div class="kicker">Câu '+(a.index+1)+' / '+a.exam.qs.length+'</div><h2>'+esc(q.text)+'</h2>'+fields+'<div class="actions"><button onclick="move(-1)" '+(!a.index?'disabled':'')+'>← Trước</button><button class="primary" onclick="'+(a.index===a.exam.qs.length-1?'submitQuiz()':'move(1)')+'">'+(a.index===a.exam.qs.length-1?'Nộp bài':'Tiếp →')+'</button></div></article><div class="pillnav">'+a.exam.qs.map((_,i)=>'<button class="'+(i===a.index?'current':'')+'" onclick="jump('+i+')">'+(i+1)+(a.answers[i]!==undefined?' ✓':'')+'</button>').join('')+'</div><button onclick="abandon()">Dừng bài</button></main>';
 if(stream){let video=document.querySelector('#cam');video.srcObject=stream;video.play().catch(()=>{});}tick();
}
function setAnswer(v){active.answers[active.index]=v}
function setTF(i,b){let v=active.answers[active.index]||[];v[i]=b;setAnswer(v)}
function jump(i){if(i>=0&&i<active.exam.qs.length){active.index=i;render()}}
function move(d){jump(active.index+d)}
function stop(){document.querySelector('#departure-warning')?.remove();wasHidden=false;clearInterval(timer);timer=null;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}
function abandon(){if(!confirm('Dừng bài đang làm?'))return;active=null;stop();page='home';render();}
function submitQuiz(){if(confirm('Nộp bài và xem kết quả?'))finish()}
function norm(s){return String(s??'').trim().toLocaleLowerCase('vi').replace(/\s+/g,' ').replace(',', '.')}
function credit(q,v){if(q.type==='[MC]')return v===q.correct?1:0;if(q.type==='[TF]')return q.statements.filter((s,i)=>v?.[i]===s.correct).length/q.statements.length;return q.answer.split('|').some(x=>norm(x)===norm(v))?1:0}
function finish(){
 if(!active)return;let a=active;active=null;stop();let credits=a.exam.qs.map((q,i)=>credit(q,a.answers[i]));let score=(10*credits.reduce((x,y)=>x+y,0)/credits.length).toFixed(2);
 let rows=records();rows.push({title:a.exam.title,mode:a.mode==='exam'?'Thi thật':'Luyện tập',score,date:new Date().toLocaleString('vi-VN'),note:'Sự kiện giám sát: '+events.length});localStorage.setItem(historyKey(),JSON.stringify(rows));
 root.innerHTML='<main class="main quiz"><div class="kicker">Kết quả</div><h1>'+score+' / 10</h1><p>'+esc(a.exam.title)+'</p><div class="actions"><button class="primary" onclick="go(\'home\')">Về thư viện</button></div><section class="section card">'+a.exam.qs.map((q,i)=>'<div class="review"><strong>Câu '+(i+1)+' · '+Math.round(credits[i]*100)+'%</strong><p>'+esc(q.text)+'</p><small>Đáp án '+esc(q.type==='[TF]'?q.statements.map(s=>s.correct?'Đ':'S').join(', '):q.answer)+'</small><p>'+esc(q.explain)+'</p></div>').join('')+'</section></main>';
  let record={id:crypto.randomUUID(),name:user,title:a.exam.title,subject:a.exam.subject,mode:a.mode==='exam'?'Thi thật':'Luyện tập',score:Number(score),date:new Date().toISOString(),events:events.length};
 let status=document.createElement('p');status.className='muted';status.textContent='Đang lưu trực tuyến…';root.querySelector('main').append(status);
 queueResult(record).then(()=>{status.textContent='Đã lưu kết quả trực tuyến.';}).catch(()=>{
   status.textContent='Chưa đồng bộ được. Kết quả đang chờ trên thiết bị. ';
   let retry=document.createElement('button');retry.textContent='Thử lại';retry.onclick=()=>syncPending().then(()=>{status.textContent='Đã lưu kết quả trực tuyến.';}).catch(()=>{});status.append(retry);
 });
 page='home';
}
load();