const root=document.querySelector('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let user=localStorage.getItem('sg-name')||'', exams=[], page=user?'home':'login', active=null, timer=null;
/* chú thích hiển thị cho tài khoản quản trị, không đổi tên được lưu */
const showName=n=>esc(n)+(n===CONFIG.ADMIN?' (Admin - Er!cN0tSadd)':'');
const historyKey=()=> 'sg-results-'+user.toLocaleLowerCase('vi');
/* mã ảnh = tên tệp bỏ đuôi, không phân biệt hoa thường */
const imageCode=s=>String(s).normalize('NFC').trim().toLowerCase().replace(/\.(jpe?g|png|webp)$/,'');
/* ảnh để sẵn trong thư mục de-anh trên GitHub: thử tên viết trong đề với các đuôi quen thuộc */
const IMAGE_DIR='de-anh/', repoFound=new Map();
const loads=src=>new Promise(done=>{const img=new Image();img.onload=()=>done(true);img.onerror=()=>done(false);img.src=encodeURI(src);});
async function findRepoImage(name){
 if(/[\/\\]|\.\./.test(name))return null;
 const own=/\.(png|jpe?g|webp)$/i.test(name),base=name.replace(/\.(png|jpe?g|webp)$/i,'');
 const list=own?[name,name.toLowerCase()]:[];
 for(const b of new Set([base,base.toLowerCase()]))for(const x of ['png','jpg','jpeg','webp','PNG','JPG'])list.push(b+'.'+x);
 for(const f of new Set(list))if(await loads(IMAGE_DIR+f))return IMAGE_DIR+f;
 return null;
}
/* tìm ảnh cho các mã chưa gắn ảnh tải lên; retry: tìm lại cả mã lần trước không thấy */
async function findRepoImages(exam,uploaded,retry){
 const jobs=[];
 exam.qs.forEach(q=>q.imageCodes.forEach((code,i)=>{
  if(uploaded['@'+code]||repoFound.get(code)||(!retry&&repoFound.has(code)))return;
  repoFound.set(code,null);
  jobs.push(findRepoImage(q.imageNames[i].normalize('NFC')).then(path=>repoFound.set(code,path)));
 }));
 await Promise.all(jobs);
 return jobs.length;
}
/* trộn câu cho mỗi lượt làm; chỉ đổi chỗ các câu cùng loại nên thứ tự các phần được giữ nguyên */
function shuffleExam(exam){
 if(!exam.shuffle)return exam;
 const qs=exam.qs.slice();
 ['[MC]','[TF]','[SHORT]'].forEach(type=>{
  const spots=qs.map((q,i)=>q.type===type?i:-1).filter(i=>i>=0);
  for(let i=spots.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)),a=spots[i],b=spots[j];[qs[a],qs[b]]=[qs[b],qs[a]];}
 });
 return {...exam,qs};
}
function parseExam(text,file){
 /* bỏ mọi dòng trống rồi tách câu theo dòng [MC], [TF], [SHORT], nên đề cách dòng thế nào cũng đọc được */
 const rows=text.replace(/^\uFEFF/,'').split(/\r?\n|\r/).map(s=>s.trim()).filter(Boolean);
 const blocks=rows.join('\n').split(/\n(?=\[[A-Za-z]+\]\n)/);
 const meta={}; blocks.shift().split('\n').forEach(l=>{let i=l.indexOf(':');if(i>0)meta[l.slice(0,i).trim().toUpperCase()]=l.slice(i+1).trim();});
 const qs=blocks.map((block,index)=>{
  let lines=block.split('\n').map(s=>s.trim()).filter(Boolean), type=(lines.shift()||'').toUpperCase();
  if(!['[MC]','[TF]','[SHORT]'].includes(type))throw Error(file+' · Sai loại câu '+(index+1));
  let answer='',explain='', body=[], imageCodes=[], imageNames=[];
  lines.forEach(l=>{const img=l.normalize('NFC').match(/^(?:IMAGE|ẢNH)\s*:\s*(.*)$/i);
   if(img)img[1].split(/[,;]/).map(x=>x.trim()).filter(Boolean).forEach(x=>{imageNames.push(x);imageCodes.push(imageCode(x));});
   else if(/^ANSWER:/i.test(l))answer=l.slice(7).trim();else if(/^EXPLAIN:/i.test(l))explain=l.slice(8).trim();else body.push(l);});
  /* câu chỉ có ảnh: dòng đầu đã là phương án hoặc mệnh đề thì không lấy làm nội dung câu */
  const noStem=imageCodes.length&&(type==='[MC]'?/^A[.)]/i.test(body[0]||''):type==='[TF]'&&/\|\s*(Đ|S|Đúng|Sai)$/i.test(body[0]||''));
  let q={type,text:noStem?'':body.shift()||'',answer,explain,imageCodes,imageNames};
  if(type==='[MC]'){q.options=body.map(l=>l.replace(/^[A-Z][.)]\s*/i,''));q.correct=answer.toUpperCase().charCodeAt(0)-65;if(q.options.length<2||q.correct<0||q.correct>=q.options.length||answer.length!==1)throw Error('Sai đáp án câu '+(index+1));}
  if(type==='[TF]'){q.statements=body.map(l=>{let m=l.match(/^(.+?)\s*\|\s*(Đ|S|Đúng|Sai)$/i);if(!m)throw Error('Sai mệnh đề câu '+(index+1));return {text:m[1].replace(/^[a-z][.)]\s*/i,''),correct:/^đ/i.test(m[2])};});if(!q.statements.length)throw Error('Thiếu mệnh đề');}
  if(type==='[SHORT]'&&!answer)throw Error('Thiếu đáp án ngắn');
  if(!q.text&&!imageCodes.length)throw Error('Thiếu nội dung câu hỏi');return q;
 });
 if(!meta.TITLE||!qs.length)throw Error('Thiếu TITLE hoặc câu hỏi');
 return {id:file,title:meta.TITLE,subject:meta.SUBJECT||'Khác',minutes:Math.max(1,Number(meta.MINUTES)||15),shuffle:!/^(no|off|không|khong)$/i.test((meta.SHUFFLE||'').normalize('NFC')),qs};
}
async function load(){
 /* file đề thiếu hoặc lỗi thì bỏ qua file đó, web vẫn chạy */
 let list=[];
 try{list=await (await fetch('exams.json')).json();}catch(e){console.warn('Không đọc được exams.json:',e.message);}
 const loaded=await Promise.all(list.map(async f=>{try{const r=await fetch(f);if(!r.ok)throw Error('không tìm thấy');const exam=parseExam(await r.text(),f);await findRepoImages(exam,{});exam.qs.forEach(q=>{q.images=q.imageCodes.map(c=>repoFound.get(c)).filter(Boolean);});return exam;}catch(e){console.warn('Bỏ qua đề',f,e.message);return null;}}));
 exams=loaded.filter(Boolean);
 if(!exams.length&&location.protocol==='file:'&&window.DEMO_TEXT)exams=[parseExam(window.DEMO_TEXT,'Deonthi.txt')];
 render();
}
function login(){root.innerHTML='<main class="login"><div class="login-card"><form class="login-form"><div class="brand"><span class="mark">✦</span>Shunguang Study</div><div class="kicker">Chào mừng bạn</div><h1>Bắt đầu học</h1><p class="muted">Nhập họ tên, ít nhất 2 thành phần tên, hoặc chữ cái đầu (ví dụ: ntd) để vào thư viện đề. Một số tài khoản cần nhập thêm mật khẩu.</p><label>Tên của bạn<input name="name" required maxlength="40" autocomplete="nickname"></label><button class="primary">Vào không gian học →</button><small>Bài làm được lưu trực tuyến để xem lại lịch sử và thống kê.</small></form><div class="art"><div><div class="kicker">Study space</div><h2>Không gian ôn luyện</h2><p>Chọn đề, làm bài và xem lại lịch sử bài làm của bạn.</p></div></div></div></main>';root.querySelector('form').onsubmit=e=>{e.preventDefault();let n=e.target.elements.namedItem('name').value.trim();if(!n)return;user=n;localStorage.setItem('sg-name',n);page='home';render();};}
function records(){try{return JSON.parse(localStorage.getItem(historyKey())||'[]')}catch{return []}}
function render(){
 if(!user){login();return;}
 if(page==='quiz'&&active){quizView();return;}
 let body='';
 if(page==='home')body='<section class="hero"><div class="kicker">YSG Exam Arena</div><h1>Welcome, '+esc(user)+'</h1><p>Chúc bạn vạn sự may mắn! Eric khuyên bạn nên tắt Brave Shields hay trình chặn quảng cáo cho riêng web này cùng với đó là bật animation của HĐH để có trải nghiệm tốt nhất!</p></section><section class="section"><h2>Thư viện đề</h2><div class="grid">'+exams.map((e,i)=>'<article class="card"><span class="tag">'+esc(e.subject)+'</span><span class="tag">'+e.qs.length+' câu</span><h3>'+esc(e.title)+'</h3><p class="muted">'+e.minutes+' phút thi</p><div class="actions"><button class="primary" onclick="selectMode('+i+')">Chọn chế độ →</button></div></article>').join('')+'</div></section>';
 if(page==='history'||page==='stats'){
  body='<div class="kicker">Kết quả đã lưu trực tuyến</div><h1>'+(page==='stats'?'Thống kê lớp':'Lịch sử bài làm')+'</h1><section class="section" id="online-results"></section>';
 }
 if(page==='mode'){let e=exams[activeIndex];body='<div class="kicker">'+esc(e.subject)+'</div><h1>'+esc(e.title)+'</h1><section class="section grid"><article class="card"><span class="tag">Tự do</span><h2>Luyện tập</h2><p>Làm tự do, không giới hạn thời gian. Bài làm vẫn được lưu vào lịch sử.</p><button class="primary" onclick="start(\'practice\')">Bắt đầu luyện tập</button></article><article class="card"><span class="tag">Tính giờ</span><h2>Thi thật</h2><p>'+e.minutes+' phút, có đồng hồ đếm ngược. Bài sẽ tự nộp khi hết giờ.</p><p class="error">Trước khi thi, nên tắt Brave Shields hoặc trình chặn quảng cáo cho trang này để web hoạt động ổn định.</p><button class="primary" onclick="start(\'exam\')">Bắt đầu thi</button></article></section>';}

 if(page==='students')body='<div class="kicker">Cả lớp</div><h1>Xem bài làm của ai</h1><section class="section" id="online-results"></section>';
 root.innerHTML='<div class="shell"><aside class="side"><div class="brand"><span class="mark">✦</span>Shunguang</div><button class="'+(page==='home'?'active':'')+'" onclick="go(\'home\')">Thư viện đề</button><button class="'+(page==='history'?'active':'')+'" onclick="go(\'history\')">Lịch sử bài làm</button><button class="'+(page==='stats'?'active':'')+'" onclick="go(\'stats\')">Thống kê lớp</button>'+(YS_ADMIN?'<button class="'+(page==='students'?'active':'')+'" onclick="go(\'students\')">Xem bài làm của ai</button>':'')+'<small>'+showName(user)+'</small><button onclick="logout()">Đổi tên</button></aside><main class="main">'+body+'</main></div>';
}
let activeIndex=0;
function go(p){page=p;render();if(p==='history'||p==='stats')onlineHistory(p==='stats');}
function logout(){let n=prompt('Nhập tên mới',user);if(n&&n.trim()){user=n.trim().slice(0,40);localStorage.setItem('sg-name',user);page='home';render();}}
function selectMode(i){activeIndex=i;page='mode';render()}
async function start(mode){
 if(mode==='exam'&&!confirm('Thi thật có đồng hồ đếm ngược, hết giờ bài sẽ tự nộp. Rời tab hoặc thoát toàn màn hình đến lần thứ 2, hoặc không bấm Tiếp tục thi trong 5 giây, thì bài thi bị hủy.\n\nNên tắt Brave Shields hoặc trình chặn quảng cáo cho trang này để web hoạt động ổn định. Bắt đầu?'))return;
 events=[];wasHidden=false;lastDeparture=0;
 if(mode==='exam')enterFullscreen();
 let e=exams[activeIndex];active={exam:shuffleExam(e),mode,index:0,answers:[],end:mode==='exam'?Date.now()+e.minutes*60000:null};page='quiz';render();
 if(active.end)timer=setInterval(tick,500);
}
/* Giám sát thi thật: ghi nhận rời tab và thoát toàn màn hình */
let events=[], wasHidden=false, lastDeparture=0;
const MAX_DEPARTURES=2, RETURN_SECONDS=5;
let returnBy=0, returnTimer=null;
function secondsLeft(){return Math.max(0,Math.ceil((returnBy-Date.now())/1000));}
function checkReturn(){
 if(!returnBy)return false;
 if(Date.now()>=returnBy){cancelExam('Bạn đã không quay lại bài thi trong '+RETURN_SECONDS+' giây.');return true;}
 let el=document.querySelector('#return-count');if(el)el.textContent=secondsLeft();
 return false;
}
function clearReturn(){clearInterval(returnTimer);returnTimer=null;returnBy=0;root.inert=false;document.querySelector('#departure-warning')?.remove();}
function resumeExam(){if(checkReturn())return;clearReturn();lastDeparture=0;enterFullscreen();}
function enterFullscreen(){const el=document.documentElement;if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen().catch(()=>{});}
function recordDeparture(reason){
 /* cảnh mở đầu chưa tan thì bài chưa bắt đầu, rời tab không bị tính */
 if(active?.mode!=='exam'||active.intro)return;
 /* một thao tác có thể phát cả hai sự kiện, chỉ tính một lần */
 if(Date.now()-lastDeparture<1500)return;
 lastDeparture=Date.now();
 events.push({reason,time:new Date().toISOString()});
 if(events.length>=MAX_DEPARTURES){cancelExam('Bạn đã rời màn hình thi '+events.length+' lần.');return;}
 /* khóa toàn bộ bài thi, bắt đầu đếm ngược */
 document.querySelector('#ask-box')?.remove();
 root.inert=true;
 if(!returnBy){returnBy=Date.now()+RETURN_SECONDS*1000;returnTimer=setInterval(checkReturn,250);}
 showDepartureWarning();
}
function cancelExam(why){
 let a=active;active=null;stop();page='home';
 root.innerHTML='<main class="main quiz"><div class="kicker">Thi thật</div><h1>Bài thi đã bị hủy</h1><p>'+esc(a.exam.title)+'</p><p class="error">'+esc(why)+' Bài này không được chấm điểm và không được lưu.</p><div class="actions"><button class="primary" onclick="go(\'home\')">Về thư viện</button></div></main>';
}
function showDepartureWarning(){
 if(active?.mode!=='exam'||!events.length)return;
 let box=document.querySelector('#departure-warning');
 if(!box){box=document.createElement('div');box.id='departure-warning';box.className='departure-lock';box.setAttribute('role','alert');document.body.append(box);}
 box.innerHTML='<div class="departure-warning"><strong>Đã ghi nhận rời màn hình thi</strong><p>Bấm Tiếp tục thi trong <b id="return-count">'+secondsLeft()+'</b> giây, nếu không bài thi sẽ bị hủy. Vi phạm thêm 1 lần nữa cũng bị hủy.</p><button class="primary" onclick="resumeExam()">Tiếp tục thi</button></div>';
}
document.addEventListener('visibilitychange',()=>{
 if(active?.mode!=='exam')return;
 if(document.hidden){wasHidden=true;recordDeparture('Rời tab');}
 else if(wasHidden){wasHidden=false;checkReturn();}
});
document.addEventListener('fullscreenchange',()=>{
 if(active?.mode==='exam'&&!document.fullscreenElement&&!document.hidden)recordDeparture('Thoát toàn màn hình');
});
function tick(){if(!active||!active.end)return;let left=Math.max(0,Math.ceil((active.end-Date.now())/1000));let el=document.querySelector('#clock');if(el)el.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(!left)finish();}
function quizView(){
 let a=active,q=a.exam.qs[a.index],v=a.answers[a.index];
 let fields=q.type==='[MC]'?q.options.map((o,i)=>'<label class="option"><input type="radio" name="ans" '+(v===i?'checked':'')+' onchange="setAnswer('+i+')"> '+String.fromCharCode(65+i)+'. '+esc(o)+'</label>').join(''):q.type==='[TF]'?q.statements.map((s,i)=>'<div class="statement"><p>'+esc(s.text)+'</p>'+[true,false].map(b=>'<label class="option"><input type="radio" name="tf'+i+'" '+(v?.[i]===b?'checked':'')+' onchange="setTF('+i+','+b+')"> '+(b?'Đúng':'Sai')+'</label>').join('')+'</div>').join(''):'<label>Câu trả lời<input value="'+esc(v??'')+'" oninput="setAnswer(this.value)" placeholder="Nhập đáp án"></label>';
 root.innerHTML='<main class="main quiz"><div class="kicker">'+esc(a.exam.subject)+' · '+(a.mode==='exam'?'Thi thật':'Luyện tập')+'</div><h2>'+esc(a.exam.title)+'</h2>'+(a.mode==='exam'?'<div class="monitor"><span class="timer" id="clock"></span><small>Đang giám sát rời màn hình thi</small></div>':'')+'<div class="bar"><i style="width:'+((a.index+1)/a.exam.qs.length*100)+'%"></i></div><article class="card"><div class="kicker">Câu '+(a.index+1)+' / '+a.exam.qs.length+'</div><h2>'+esc(q.text)+'</h2>'+examImageHtml(q)+fields+'<div class="actions"><button onclick="move(-1)" '+(!a.index?'disabled':'')+'>← Trước</button><button class="primary" onclick="'+(a.index===a.exam.qs.length-1?'submitQuiz()':'move(1)')+'">'+(a.index===a.exam.qs.length-1?'Nộp bài':'Tiếp →')+'</button></div></article>'+questionNav(a)+'<div class="actions quiz-end"><button onclick="abandon()">Dừng bài</button><button class="primary" onclick="submitQuiz()">Nộp bài sớm</button></div></main>';
 tick();
}
/* danh sách câu: gập lại trên điện thoại, mở sẵn trên máy tính; nhớ lựa chọn khi chuyển câu */
let navOpen=null;
function isAnswered(q,v){return q.type==='[TF]'?q.statements.every((s,i)=>v?.[i]!==undefined):v!==undefined&&String(v).trim()!=='';}
const doneCount=a=>a.exam.qs.filter((q,i)=>isAnswered(q,a.answers[i])).length;
function questionNav(a){
 const open=navOpen??innerWidth>760;
 return '<details class="qnav"'+(open?' open':'')+'><summary onclick="navOpen=!this.parentNode.open">Danh sách câu <span>Đã làm '+doneCount(a)+'/'+a.exam.qs.length+'</span></summary><div class="qnav-grid">'+a.exam.qs.map((q,i)=>'<button class="'+[i===a.index?'current':'',isAnswered(q,a.answers[i])?'done':''].join(' ').trim()+'" onclick="jump('+i+')">'+(i+1)+'</button>').join('')+'</div></details>';
}
function setAnswer(v){
 active.answers[active.index]=v;
 const count=document.querySelector('.qnav summary span');if(!count)return;
 count.textContent='Đã làm '+doneCount(active)+'/'+active.exam.qs.length;
 document.querySelectorAll('.qnav-grid button')[active.index]?.classList.toggle('done',isAnswered(active.exam.qs[active.index],v));
}
function setTF(i,b){let v=active.answers[active.index]||[];v[i]=b;setAnswer(v)}
function jump(i){if(i>=0&&i<active.exam.qs.length){active.index=i;render()}}
function move(d){jump(active.index+d)}
function stop(){clearInterval(timer);timer=null;wasHidden=false;clearReturn();document.querySelector('#ask-box')?.remove();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}
/* hộp xác nhận trong trang: confirm() của trình duyệt làm thoát toàn màn hình */
function askConfirm(message,onYes){
 document.querySelector('#ask-box')?.remove();
 let box=document.createElement('div');box.id='ask-box';box.className='ask-box';box.setAttribute('role','dialog');
 box.innerHTML='<div class="card"><h3>'+esc(message)+'</h3><div class="actions"><button type="button">Hủy</button><button type="button" class="primary">Đồng ý</button></div></div>';
 let [no,yes]=box.querySelectorAll('button');
 no.onclick=()=>box.remove();yes.onclick=()=>{box.remove();if(active)onYes();};
 document.body.append(box);no.focus();
}
function abandon(){askConfirm('Dừng bài đang làm?',()=>{active=null;stop();page='home';render();});}
function submitQuiz(){
 const a=active;if(!a)return;
 const left=a.exam.qs.length-doneCount(a);
 askConfirm((left?'Còn '+left+' câu chưa làm xong. ':'')+'Nộp bài và xem kết quả?',finish);
}
function norm(s){return String(s??'').trim().toLocaleLowerCase('vi').replace(/\s+/g,' ').replace(',', '.')}
function credit(q,v){if(q.type==='[MC]')return v===q.correct?1:0;if(q.type==='[TF]')return q.statements.filter((s,i)=>v?.[i]===s.correct).length/q.statements.length;return q.answer.split('|').some(x=>norm(x)===norm(v))?1:0}
function finish(){
 if(!active)return;let a=active;active=null;stop();let credits=a.exam.qs.map((q,i)=>credit(q,a.answers[i]));let score=(10*credits.reduce((x,y)=>x+y,0)/credits.length).toFixed(2);
 let rows=records();rows.push({title:a.exam.title,mode:a.mode==='exam'?'Thi thật':'Luyện tập',score,date:new Date().toLocaleString('vi-VN'),...(a.mode==='exam'?{note:'Sự kiện giám sát: '+events.length}:{})});localStorage.setItem(historyKey(),JSON.stringify(rows));
 root.innerHTML='<main class="main quiz"><div class="kicker">Kết quả</div><h1>'+score+' / 10</h1><p>'+esc(a.exam.title)+'</p><div class="actions"><button class="primary" onclick="go(\'home\')">Về thư viện</button></div><section class="section card">'+a.exam.qs.map((q,i)=>'<div class="review"><strong>Câu '+(i+1)+' · '+Math.round(credits[i]*100)+'%</strong><p>'+esc(q.text)+'</p>'+examImageHtml(q)+'<small>Đáp án '+esc(q.type==='[TF]'?q.statements.map(s=>s.correct?'Đ':'S').join(', '):q.answer)+'</small><p>'+esc(q.explain)+'</p></div>').join('')+'</section></main>';
  let record={id:crypto.randomUUID(),name:user,title:a.exam.title,subject:a.exam.subject,mode:a.mode==='exam'?'Thi thật':'Luyện tập',score:Number(score),date:new Date().toISOString()};
 let status=document.createElement('p');status.className='muted';status.textContent='Đang lưu trực tuyến…';root.querySelector('main').append(status);
 queueResult(record).then(()=>{status.textContent='Đã lưu kết quả trực tuyến.';}).catch(()=>{
   status.textContent='Chưa đồng bộ được. Kết quả đang chờ trên thiết bị. ';
   let retry=document.createElement('button');retry.textContent='Thử lại';retry.onclick=()=>syncPending().then(()=>{status.textContent='Đã lưu kết quả trực tuyến.';}).catch(()=>{});status.append(retry);
 });
 page='home';
}
load();