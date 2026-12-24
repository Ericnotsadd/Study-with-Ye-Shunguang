function uiIcon(type){
const paths={home:'<path d="M3 10l9-7 9 7v10h-6v-6H9v6H3z"/>',book:'<path d="M3 5c4-1 7 0 9 2 2-2 5-3 9-2v13c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v13"/>',history:'<path d="M3 12a9 9 0 1 0 3-7M3 4v5h5M12 7v5l3 2"/>',upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',import:'<path d="M5 3h10l4 4v14H5zM14 3v5h5M8 13h8M8 17h6"/>',layers:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',edit:'<path d="m4 16 12-12 4 4L8 20H4z"/>',people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/>',math:'<path d="M18 4H6l7 8-7 8h12"/>',physics:'<ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',chem:'<path d="M9 3h6m-5 0v7L4 20h16l-6-10V3M7 15h10"/>',english:'<path d="m3 19 6-14 6 14M5 15h8m3-5h3a2 2 0 0 1 2 2v7m0-5h-3a2 2 0 0 0 0 4h3"/>'};
return '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[type]||paths.book)+'</svg>';
}
const subjects=[
{name:'Toán',icon:'∑',desc:'Đại số, hình học và tư duy.',qs:[['2x + 3 = 7 có nghiệm là?',['1','2','3','5'],1],['Đạo hàm của x² là?',['x','2x','x³','2'],1],['Tổng ba góc tam giác là?',['90°','180°','270°','360°'],1]]},
{name:'Vật lý',icon:'⚛',desc:'Chuyển động, lực và năng lượng.',qs:[['Đơn vị của lực là?',['J','N','W','Pa'],1],['Tốc độ trung bình bằng quãng đường chia cho?',['Khối lượng','Thời gian','Gia tốc','Lực'],1],['Công thức động năng là?',['mv','½mv²','mgh','F/s'],1]]},
{name:'Hóa học',icon:'⚗',desc:'Nguyên tố và phản ứng hóa học.',qs:[['Công thức của nước là?',['CO₂','H₂O','NaCl','O₂'],1],['Carbon có bao nhiêu proton?',['4','6','8','12'],1],['Khí phổ biến nhất trong không khí khô là?',['O₂','N₂','CO₂','H₂'],1]]},
{name:'Tiếng Anh',icon:'Aa',desc:'Từ vựng và ngữ pháp tiếng Anh.',qs:[['She ___ to school every day.',['go','goes','going','gone'],1],['“Beautiful” có nghĩa là?',['Nhanh','Đẹp','Buồn','Lớn'],1],['They ___ playing now.',['is','are','am','be'],1]]}
];
const samples=subjects.map(s=>({id:'sample-'+s.name,title:'Ôn tập cơ bản',subject:s.name,questions:s.qs.map(q=>({text:q[0],options:q[1],correct:q[2]}))}));

const examples=[
 [{text:'Xét các mệnh đề về số thực.',statements:[{text:'2 + 2 = 4',correct:true},{text:'3 là số chẵn',correct:false}]},{text:'Nghiệm của x + 5 = 8 là bao nhiêu?',accepted:['3']}],
 [{text:'Xét các mệnh đề về lực.',statements:[{text:'Lực có đơn vị là N',correct:true},{text:'Lực là đại lượng vô hướng',correct:false}]},{text:'Một vật đi 10 m trong 2 s. Tốc độ (m/s) là bao nhiêu?',accepted:['5']}],
 [{text:'Xét các mệnh đề về nguyên tử.',statements:[{text:'Proton mang điện tích dương',correct:true},{text:'Electron mang điện tích dương',correct:false}]},{text:'Một nguyên tử oxy có bao nhiêu proton?',accepted:['8']}],
 [{text:'Xét các câu tiếng Anh.',statements:[{text:'She is a student. là câu đúng.',correct:true},{text:'They is happy. là câu đúng.',correct:false}]},{text:'Điền từ còn thiếu: I ___ a student.',accepted:['am']}]
];
samples.forEach((s,i)=>s.questions.push({...examples[i][0],type:'truefalse'},{...examples[i][1],type:'short'}));
const app=document.querySelector('#app'), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let name=localStorage.getItem('sg-name')||'', history=JSON.parse(localStorage.getItem('sg-history')||'[]'), page='home', subject='', mode='', exams=[], quiz=null, room=null, roomToken='', poll=null, error='', draftFile=null, roomResult=null, streamController=null;
async function api(url,data){return sheetsCall(url,data===undefined?"GET":"POST",data)}
async function load(){try{exams=await api('exams');error=''}catch(e){error='Không kết nối được Google Apps Script. Kiểm tra sheets-config.js và bản triển khai.'}if(name&&!room&&!quiz){try{let v=JSON.parse(sessionStorage.getItem('sg-active-quiz')||'null');if(v&&v.name===name&&!v.code&&v.exam){quiz={exam:v.exam,index:v.index,answers:v.answers,resultId:v.resultId};page='quiz'}}catch{}}render()}
function go(p){if(quiz&&!confirm('Dừng bài đang giải?'))return;if(room&&p!=='room'){leaveRoom(p);return}quiz=null;sessionStorage.removeItem('sg-active-quiz');page=p;error='';render();if(p==='history')loadResults();if(p==='candidates')loadCandidates();window.scrollTo(0,0)}
function button(t,fn,cls=''){return '<button class="'+cls+'" onclick="'+fn+'">'+t+'</button>'}
function renderBase(){
if(quiz)saveQuiz();
document.body.className=name?'':'welcome';
if(!name){app.innerHTML='<main class="wrap login"><section class="hero login-art"><div class="hero-text"><div class="eyebrow">SHUNGUANG STUDY SPACE</div><h1>Không gian ôn luyện</h1><p>Học theo môn, giải đề và cùng bạn bè luyện tập.</p></div></section><form class="panel login-form" id="login"><div class="login-brand"><span class="brand-mark">✦</span><strong>Shunguang Live</strong></div><div class="section-kicker">CHÀO MỪNG BẠN</div><h2>Bắt đầu học</h2><p class="login-description">Nhập tên để mở không gian học tập của bạn.</p><label>Tên của bạn<input name="name" maxlength="40" required placeholder="Nhập tên của bạn" autocomplete="nickname"></label><button class="primary">Vào không gian học →</button><small class="login-note">Tên được dùng để lưu lịch sử và tham gia phòng học.</small></form></main>';document.querySelector('#login').onsubmit=e=>{e.preventDefault();name=e.target.elements.namedItem('name').value.trim();if(!name)return;localStorage.setItem('sg-name',name);render()};return}
let navItems=[['home','Tổng quan','home'],['subjects','Môn học','book'],['history','Lịch sử','history'],['candidates','Thí sinh','people']];
let toolItems=[['upload','Đăng đề','upload'],['import','Nhập câu hỏi','import'],['bank','Ngân hàng','layers']];
let navButton=([p,t,i])=>'<button class="'+(page===p?'active':'')+'" onclick="go(\''+p+'\')">'+uiIcon(i)+'<span>'+t+'</span></button>';
let html='<header class="sidebar"><div class="brand"><span class="brand-mark">✦</span><span>Shunguang <b>Live</b><small>STUDY SPACE</small></span></div><div class="side-label">KHÔNG GIAN HỌC</div><nav class="main-nav">'+navItems.map(navButton).join('')+'</nav><div class="side-label">QUẢN LÝ ĐỀ</div><div class="tool-nav">'+toolItems.map(navButton).join('')+'</div><div class="sidebar-profile"><span class="avatar">'+esc(name.slice(0,1).toLocaleUpperCase('vi'))+'</span><span class="profile-name">'+esc(name)+'<small>Thí sinh</small></span><button class="rename" onclick="changeName()" title="Đổi tên" aria-label="Đổi tên">'+uiIcon('edit')+'</button></div></header><main class="wrap"><div class="topline"><span>Không gian học tập <i> / </i> <strong>'+esc(({home:'Tổng quan',subjects:'Môn học',history:'Lịch sử',candidates:'Thí sinh',upload:'Đăng đề',import:'Nhập câu hỏi',bank:'Ngân hàng',quiz:'Làm bài',room:'Phòng học'})[page]||'Môn học')+'</strong></span><span class="top-badge">✦ &nbsp; SHUNGUANG LIVE</span></div>';
if(page==='home'){
let mine=history.filter(h=>h.candidateId? h.candidateId===localStorage.getItem('sg-candidate-id'):h.name===name);
let scores=mine.map(h=>Number(h.score)).filter(n=>Number.isFinite(n));
let avg=scores.length?(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1):'—';
html+='<section class="hero dashboard-hero"><div class="hero-text"><div class="eyebrow"><span class="gold-line"></span> KHÔNG GIAN HỌC TẬP</div><h1>Xin chào, '+esc(name)+'</h1><p>Mỗi ngày một bước tiến. Chọn môn học và bắt đầu buổi ôn luyện của bạn.</p>'+button('Khám phá môn học →',"go('subjects')",'primary')+'</div><span class="hero-index">01 / SHUNGUANG</span></section>';
html+='<section class="progress-section"><div class="section-heading"><div><div class="section-kicker">HỒ SƠ HỌC TẬP</div><h2>Tiến độ của bạn</h2></div>'+button('Xem lịch sử →',"go('history')",'text-button')+'</div><div class="metrics"><div class="metric"><span class="metric-icon">'+uiIcon('history')+'</span><div><strong>'+mine.length+'</strong><small>Bài hoàn thành</small></div></div><div class="metric"><span class="metric-icon">'+uiIcon('layers')+'</span><div><strong>'+new Set(mine.map(h=>h.subject)).size+'</strong><small>Môn đã luyện</small></div></div><div class="metric"><span class="metric-icon">'+uiIcon('math')+'</span><div><strong>'+avg+'</strong><small>Điểm trung bình</small></div></div></div></section>';
html+='<section class="subjects-section"><div class="section-heading"><div><div class="section-kicker">THƯ VIỆN ÔN LUYỆN</div><h2>Môn học</h2></div><span class="section-count">'+subjects.length+' môn học</span></div>'+cards()+'</section>';
}
if(page==='subjects')html+='<h1>Môn học</h1><p>Chọn một môn để xem các chế độ giải đề.</p>'+cards();
if(page==='mode')html+='<section class="mode-banner"><div class="section-kicker">CHỌN CHẾ ĐỘ</div><h1>'+esc(subject)+'</h1><p>Chọn cách bạn muốn ôn luyện.</p></section><div class="grid"><article class="card"><h3>Giải đề một mình</h3><p>Chọn đề và tự ôn tập.</p>'+button('Chọn đề',"setMode('solo')",'primary')+'</article><article class="card"><h3>Cùng giải đề</h3><p>Tạo phòng chờ hoặc tham gia phòng có sẵn.</p>'+button('Vào chế độ nhóm',"setMode('group')",'primary')+'</article></div>';
if(page==='solo'||page==='group'){let list=[...samples,...exams].filter(x=>x.subject===subject);html+='<h1>'+esc(subject)+' · '+(page==='solo'?'Giải đề một mình':'Cùng giải đề')+'</h1>';if(page==='group')html+='<div class="panel"><h3>Tham gia phòng</h3><form id="join"><input name="code" required placeholder="Mã phòng"><button class="primary">Tham gia</button></form><div id="rooms"></div></div>';html+='<h2>'+(page==='solo'?'Chọn đề':'Chọn đề để tạo phòng')+'</h2>'+list.map(x=>'<article class="panel"><h3>'+esc(x.title)+'</h3><p>'+x.questions.length+' câu hỏi</p>'+button(page==='solo'?'Giải đề':'Tạo phòng',"selectExam('"+x.id+"')",'primary')+'</article>').join('');}
if(page==='upload')html+='<h1>Đăng đề của bạn</h1><form class="panel" id="upload"><label>Tên đề<input name="title" required></label><label>Môn học<select name="subject">'+subjects.map(s=>'<option>'+s.name+'</option>').join('')+'</select></label><label>Tệp đề (PDF, DOCX, ảnh, TXT, JSON; tối đa 8 MB)<input type="file" name="file" accept=".pdf,.docx,.jpg,.jpeg,.png,.txt,.json"></label><p>Để chấm điểm tự động, nhập câu hỏi bên dưới hoặc tải JSON theo mẫu. PDF, Word và ảnh được lưu để xem khi giải.</p><div id="editor"></div><button type="button" onclick="addQuestion()">+ Thêm câu hỏi</button><details><summary>Nhập JSON nâng cao</summary><label>Câu hỏi dạng JSON<textarea name="questions" rows="9" placeholder=\x27[{"text":"2 + 2 = ?","options":["3","4"],"correct":1}]\x27></textarea></label><p>correct là vị trí đáp án đúng, tính từ 0.</p></details><button class="primary">Lưu đề</button></form>';
if((page==='import'||page==='bank')&&typeof bankPage==='function')html+=bankPage(page);
if(page==='history')html+='<h1>Lịch sử</h1>'+(history.filter(h=>h.name===name).slice().reverse().map(h=>'<article class="panel"><h3>'+esc(h.title)+'</h3><p>'+esc(h.subject)+' · '+esc(h.date)+' · '+h.score+'/10</p>'+reviewHtml(h.review)+'</article>').join('')||'<div class="panel">Chưa có bài hoàn thành.</div>');
if(page==='room'&&room)html+='<h1>Phòng '+esc(room.code)+'</h1><div class="panel"><h3>'+esc(room.title)+'</h3><p>Chia sẻ mã '+esc(room.code)+' cho bạn học.</p><div id="players">'+playersHtml()+'</div>'+(roomResult!==null?'<p>Đã nộp bài · '+roomResult+'/10</p>':'')+(!room.started?button('Bắt đầu (chủ phòng)',"roomAction('start')",'primary'):'')+button('Rời phòng',"leaveRoom('subjects')")+'</div>';
if(page==='quiz'&&quiz){let q=quiz.exam.questions[quiz.index];html+='<article class="panel"><div class="eyebrow">'+esc(quiz.exam.subject)+'</div><h2>'+esc(quiz.exam.title)+'</h2>'+(quiz.exam.file?fileLink(quiz.exam.file):'')+(q?'<p>'+typeLabel(q.type)+'</p><h3>Câu '+(quiz.index+1)+' / '+quiz.exam.questions.length+'</h3><p>'+esc(q.text)+'</p>'+answerFields(q)+button('Trước','prev()')+button('Tiếp / Nộp','next()','primary'):'<p>Đề đính kèm chưa có câu hỏi để chấm tự động.</p>'+button('Kết thúc','finish()','primary'))+'</article>'}
if(room&&(page==='room'||page==='quiz'))html+=chatPanel();
html+=(error?'<p class="error" role="alert">'+esc(error)+'</p>':'')+'</main>';app.innerHTML=html;
if((page==='import'||page==='bank')&&typeof bindBank==='function')bindBank(page);
if(room&&(page==='room'||page==='quiz'))bindChat();
if(page==='upload'){document.querySelector('#upload').onsubmit=upload;addQuestion()}
if(page==='group'){document.querySelector('#join').onsubmit=e=>{e.preventDefault();join(e.target.code.value.trim().toUpperCase())};refreshRooms()}
}
function cards(){
return '<div class="grid subject-grid">'+subjects.map((s,i)=>'<article class="card subject-card subject-'+i+'"><div class="card-top"><span class="icon">'+uiIcon(['math','physics','chem','english'][i])+'</span><span class="card-number">0'+(i+1)+'</span></div><h3>'+s.name+'</h3><p>'+s.desc+'</p>'+button('Chọn môn →',"choose("+i+")",'card-action')+'</article>').join('')+'</div>'
}
function choose(i){subject=subjects[i].name;page='mode';render()}
function setMode(m){page=m;render()}
function allExams(){return [...samples,...exams]}
function selectExam(id){let exam=allExams().find(x=>x.id===id);if(!exam)return;if(page==='group'){createRoom(exam);return}startQuiz(exam)}
function startQuiz(exam){quiz={exam,index:0,answers:[]};page='quiz';render()}
function answer(i){quiz.answers[quiz.index]=i;saveQuiz()}
async function prev(){if(quiz.index<=0)return;if(room?.mode==='shared'){await navigateRoom(quiz.index-1);return}quiz.index--;render()}
async function next(){let a=quiz.answers[quiz.index],q=quiz.exam.questions[quiz.index];if(a===undefined||(q.type==='short'&&!String(a).trim())||(q.type==='truefalse'&&(!Array.isArray(a)||q.statements.some((_,i)=>typeof a[i]!=='boolean')))){alert('Hãy trả lời đầy đủ câu hỏi.');return}if(room&&room.mode==='shared'){try{let r=await api('rooms/'+room.code,{action:'propose',token:roomToken,index:quiz.index,answer:a});room=r.room;drawConsensus();if(room.shared[quiz.index]===undefined)return;if(quiz.index+1<quiz.exam.questions.length){await navigateRoom(quiz.index+1);return}await finish();return}catch(e){alert(e.message);return}}
if(quiz.index+1<quiz.exam.questions.length){quiz.index++;progress();render()}else finish()}
async function finish(){let qs=quiz.exam.questions, score=StudyGrading.score(qs,quiz.answers),review=StudyGrading.review(qs,quiz.answers);if(room){try{let r=await api('rooms/'+room.code,{action:'finish',token:roomToken,answers:quiz.answers});score=r.score;review=r.review}catch(e){alert(e.message);return}}let result={candidateId:localStorage.getItem('sg-candidate-id')||'',timestamp:new Date().toISOString(),id:quiz.resultId||(quiz.resultId=crypto.randomUUID()),name,title:quiz.exam.title,subject:quiz.exam.subject,score:score??'—',review,date:new Date().toLocaleString('vi-VN')};saveQuiz();try{await api('results',result)}catch(e){alert('Chưa lưu được kết quả: '+e.message);return}history.push(result);localStorage.setItem('sg-history',JSON.stringify(history));quiz=null;sessionStorage.removeItem('sg-active-quiz');if(room){roomResult=score;page='room';render()}else{page='history';render()}}
function fileLink(f){return '<p><a download="'+esc(f.name)+'" href="'+esc(f.data)+'">Tải tệp: '+esc(f.name)+'</a></p>'}
async function upload(e){e.preventDefault();try{let f=e.target, file=f.elements.namedItem('file').files[0], questions=f.elements.namedItem('questions').value.trim()?JSON.parse(f.elements.namedItem('questions').value):[];if(file&&file.size>8*1024*1024)throw Error('Tệp vượt 8 MB');if(file&&file.name.toLowerCase().endsWith('.json'))questions=JSON.parse(await file.text());let manual=[...document.querySelectorAll('.edit-question')].map(readQuestion).filter(Boolean);questions.push(...manual);if(!Array.isArray(questions)||questions.some(q=>!StudyGrading.validate(q)))throw Error('Câu hỏi JSON chưa đúng định dạng');let attachment=file?{name:file.name,data:await readFile(file)}:null;if(!questions.length&&!attachment)throw Error('Hãy thêm tệp hoặc câu hỏi');await api('exams',{title:f.elements.namedItem('title').value,subject:f.elements.namedItem('subject').value,questions,file:attachment});await load();page='subjects';error='';render()}catch(err){error=err.message;let p=document.createElement('p');p.className='error';p.textContent=error;e.target.append(p)}}
function readFile(f){return new Promise((resolve,reject)=>{let r=new FileReader;r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)})}
async function createRoom(exam){let mode=confirm('Chọn OK để giải đề chung theo đồng thuận, hoặc Hủy để thảo luận với đáp án cá nhân.')?'shared':'discussion';try{let r=await api('rooms',{name,exam,mode});enter(r)}catch(e){alert(e.message)}}
var joiningRoom=false;
async function join(code){
  code=String(code||'').trim().toUpperCase();
  if(!code||joiningRoom||room)return;
  joiningRoom=true;
  var buttons=Array.from(document.querySelectorAll('#join button, #rooms button'));
  buttons.forEach(function(b){b.disabled=true;});
  var key='sg-join-request-'+code;
  var requestId=sessionStorage.getItem(key)||crypto.randomUUID();
  sessionStorage.setItem(key,requestId);
  try {
    enter(await api('rooms/'+encodeURIComponent(code),{action:'join',name,requestId}));
    sessionStorage.removeItem(key);
  } catch(e){alert(e.message);}
  finally{joiningRoom=false;buttons.forEach(function(b){b.disabled=false;});}
}
function enter(r){room=r.room;roomToken=r.token;sessionStorage.setItem('sg-room',JSON.stringify({code:room.code,token:roomToken}));page='room';render();startStream()}
function playersHtml(){return '<p>Người tham gia</p>'+room.players.map(p=>'<div>'+esc(p.name)+' · '+p.progress+'/'+room.questions.length+'</div>').join('')}
function applyRoom(nextRoom){
 room=nextRoom;drawChat();drawConsensus();
 if(page==='quiz'&&quiz&&room.mode==='shared'&&room.currentIndex!==quiz.index){quiz.index=room.currentIndex;render();return}
 if(page==='room'){
  if(room.started&&roomResult===null){
   let saved;try{saved=JSON.parse(sessionStorage.getItem('sg-active-quiz')||'null')}catch{}
   startQuiz({title:room.title,subject:room.subject,questions:room.questions,file:room.file});if(room.mode==='shared'){quiz.index=room.currentIndex||0;render()}
   if(saved&&saved.code===room.code&&saved.index<room.questions.length){quiz.index=saved.index;quiz.answers=saved.answers||[];render()}
  }else{let el=document.querySelector('#players');if(el)el.innerHTML=playersHtml()}
 }
}
async function syncRoom(){if(!room)return;try{let r=await api('rooms/'+room.code,{action:'poll',token:roomToken});applyRoom(r.room)}catch(e){if(e.message==='Không tìm thấy phòng'){stopStream();room=null;quiz=null;roomResult=null;sessionStorage.removeItem('sg-room');sessionStorage.removeItem('sg-active-quiz');page='group';render();alert('Phòng đã bị xóa hoặc hết thời gian chờ.');return false;}connectionText('Đang chờ kết nối…');return false}return true}
function connectionText(t){let el=document.querySelector('#connection');if(el)el.textContent=t}
function stopStream(){clearInterval(sheetsPoll);sheetsPoll=null}
function startStream(){
 stopStream();if(!room)return;
 connectionText('Đang đồng bộ Google Sheets…');
 syncRoom().then(ok=>connectionText(ok?'Đã đồng bộ':'Đang chờ kết nối…'));
 sheetsPoll=setInterval(()=>syncRoom().then(ok=>connectionText(ok?'Đã đồng bộ':'Đang chờ kết nối…')),20000);
}
async function roomAction(action){try{let r=await api('rooms/'+room.code,{action,token:roomToken});room=r.room;await syncRoom()}catch(e){alert(e.message)}}
function progress(){if(room)api('rooms/'+room.code,{action:'progress',token:roomToken,progress:quiz.index}).catch(()=>{})}
async function leaveRoom(p){sessionStorage.removeItem('sg-room');sessionStorage.removeItem('sg-active-quiz');roomResult=null;let r=room,t=roomToken;stopStream();room=null;quiz=null;page=p;render();if(r)try{await api('rooms/'+r.code,{action:'leave',token:t})}catch(e){alert(e.message)}}
async function oldRefreshRooms(){try{let rs=await api('rooms');let el=document.querySelector('#rooms');if(el)el.innerHTML=rs.filter(r=>r.subject===subject&&!r.started).map(r=>'<p>'+esc(r.title)+' · '+esc(r.code)+' · '+r.count+' người</p>').join('')||'<p>Chưa có phòng chờ cho môn này.</p>'}catch(e){}}
function oldChangeName(){if(quiz&&!confirm('Dừng bài hiện tại?'))return;if(room){leaveRoom('home');return}name='';quiz=null;page='home';localStorage.removeItem('sg-name');render()}
load();render();




function typeLabel(t){return ({truefalse:'Trắc nghiệm đúng sai',short:'Trả lời ngắn',choice:'Trắc nghiệm nhiều lựa chọn'})[t]||'Trắc nghiệm nhiều lựa chọn'}
function answerFields(q){
let a=quiz.answers[quiz.index];
if(q.type==='short')return '<label>Đáp án của bạn<input type="text" value="'+esc(a??'')+'" oninput="answer(this.value)" placeholder="Nhập câu trả lời"></label>';
if(q.type==='truefalse')return '<div class="statements">'+q.statements.map((s,i)=>'<div class="statement"><p>'+esc(s.text)+'</p>'+[true,false].map(v=>'<label><input type="radio" name="tf'+i+'" '+(a?.[i]===v?'checked':'')+' onchange="answerStatement('+i+','+v+')"> '+(v?'Đúng':'Sai')+'</label>').join('')+'</div>').join('')+'</div>';
return (q.options||[]).map((o,i)=>'<label class="option"><input type="radio" name="answer" '+(a===i?'checked':'')+' onchange="answer('+i+')"> '+esc(o)+'</label>').join('')
}
function answerStatement(i,v){let a=quiz.answers[quiz.index];if(!Array.isArray(a))a=[];a[i]=v;quiz.answers[quiz.index]=a;saveQuiz()}
function addQuestion(){
let holder=document.querySelector('#editor');if(!holder)return;
let el=document.createElement('fieldset');el.className='edit-question';
el.innerHTML='<legend>Câu hỏi</legend><label>Dạng câu hỏi<select class="qtype"><option value="choice">Trắc nghiệm nhiều lựa chọn</option><option value="truefalse">Trắc nghiệm đúng sai</option><option value="short">Trả lời ngắn</option></select></label><label>Nội dung<input class="qtext" placeholder="Nhập câu hỏi"></label><div class="fields"></div><label>Điểm<input class="qpoints" type="number" min="0.1" step="any" value="1"></label><label>Độ khó<select class="qdifficulty"><option value="easy">Dễ</option><option value="medium" selected>Trung bình</option><option value="hard">Khó</option></select></label><label>Lời giải<textarea class="qexplanation" rows="2"></textarea></label><button type="button" class="remove">Xóa câu</button>';
el.querySelector('.remove').onclick=()=>el.remove();
el.querySelector('.qtype').onchange=()=>questionFields(el);questionFields(el);holder.append(el)
}
function questionFields(el){
let t=el.querySelector('.qtype').value, f=el.querySelector('.fields');
if(t==='choice')f.innerHTML='<label>Lựa chọn, mỗi dòng một đáp án<textarea class="opts" rows="4"></textarea></label><label>Số thứ tự đáp án đúng<input class="correct" type="number" min="1" value="1"></label>';
if(t==='truefalse')f.innerHTML='<label>Mỗi dòng một mệnh đề, bắt đầu bằng Đ hoặc S rồi dấu |<textarea class="stmts" rows="5" placeholder="Đ | Mệnh đề đúng&#10;S | Mệnh đề sai"></textarea></label>';
if(t==='short')f.innerHTML='<label>Đáp án chấp nhận, mỗi dòng một đáp án<textarea class="accepted" rows="3"></textarea></label><label>Sai số số học cho phép<input class="tolerance" type="number" min="0" step="any" value="0"></label>';
}
function readQuestion(el){let q=readQuestionCore(el);if(!q)return null;return {...q,points:Number(el.querySelector('.qpoints').value),difficulty:el.querySelector('.qdifficulty').value,explanation:el.querySelector('.qexplanation').value.trim()}}
function readQuestionCore(el){
let text=el.querySelector('.qtext').value.trim(),type=el.querySelector('.qtype').value;if(!text)return null;
let lines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean);
if(type==='choice')return {type,text,options:lines(el.querySelector('.opts').value),correct:Number(el.querySelector('.correct').value)-1};
if(type==='truefalse')return {type,text,statements:lines(el.querySelector('.stmts').value).map(l=>{let i=l.indexOf('|');let mark=l.slice(0,i).trim().toLocaleLowerCase('vi');if(!['đ','đúng','s','sai'].includes(mark))throw Error('Mệnh đề cần bắt đầu bằng Đ hoặc S.');return {text:i<0?'':l.slice(i+1).trim(),correct:mark==='đ'||mark==='đúng'}})};
return {type,text,accepted:lines(el.querySelector('.accepted').value),tolerance:Number(el.querySelector('.tolerance').value)}
}



function chatPanel(){return '<section class="panel"><p>Chế độ '+(room.mode==='shared'?'Giải đề chung':'Thảo luận nhóm')+'</p><div id="consensus"></div><small id="connection">Đang kết nối…</small></section><section class="panel chat"><h2>Chat phòng</h2><div id="chat-log" aria-live="polite"></div><form id="chat-form"><label>Tin nhắn<input name="message" maxlength="1000" required placeholder="Nhập tin nhắn"></label><button class="primary">Gửi</button></form></section>'}
function drawChat(){let el=document.querySelector('#chat-log');if(!el||!room)return;let msgs=room.messages||[];let html=msgs.map(m=>'<p><strong>'+esc(m.name)+'</strong> <small>'+esc(new Date(m.time).toLocaleTimeString('vi-VN'))+'</small><br>'+esc(m.text)+'</p>').join('')||'<p>Chưa có tin nhắn.</p>';if(el.innerHTML!==html){el.innerHTML=html;el.scrollTop=el.scrollHeight}}
function bindChat(){drawChat();drawConsensus();document.querySelector('#chat-form').onsubmit=async e=>{e.preventDefault();let input=e.target.elements.namedItem('message'),text=input.value.trim();if(!text)return;try{let r=await api('rooms/'+room.code,{action:'message',token:roomToken,text});room=r.room;input.value='';drawChat()}catch(err){alert(err.message)}}}
async function restoreRoom(){if(!name)return;let saved;try{saved=JSON.parse(sessionStorage.getItem('sg-room')||'null')}catch{return}if(!saved)return;try{let r=await api('rooms/'+saved.code,{action:'poll',token:saved.token});room=r.room;roomToken=saved.token;page='room';render();startStream();await syncRoom()}catch(e){if(e.message==='Không tìm thấy phòng'||e.message==='Bạn chưa tham gia phòng')sessionStorage.removeItem('sg-room');else setTimeout(restoreRoom,2000)}}
restoreRoom();

function drawConsensus(){
 let el=document.querySelector('#consensus');if(!el||!room)return;
 if(room.mode!=='shared'||!quiz){el.innerHTML='';return}
 let i=quiz.index, votes=Object.values(room.proposals?.[i]||{}).length, agreed=room.shared?.[i]!==undefined;
 el.textContent=agreed?'Nhóm đã đồng thuận đáp án. Bấm Tiếp / Nộp để tiếp tục.':'Đã đề xuất '+votes+' / '+room.players.length+' người. Bấm Tiếp / Nộp để gửi đề xuất của bạn.';
}

function saveQuiz(){if(!quiz)return;sessionStorage.setItem('sg-active-quiz',JSON.stringify({code:room?.code||null,exam:room?null:quiz.exam,index:quiz.index,answers:quiz.answers,resultId:quiz.resultId,name}))}

function reviewHtml(rows){
 if(!rows?.length)return '';
 const show=v=>typeof v==='string'?v:JSON.stringify(v);
 return '<details><summary>Xem lại đáp án</summary>'+rows.map((r,i)=>'<div class="preview-row"><strong>Câu '+(i+1)+' · '+Math.round(r.credit*100)+'%</strong><p>'+esc(r.text)+'</p><p>Đã trả lời: '+esc(show(r.answer))+'</p><p>Đáp án: '+esc(show(r.expected))+'</p>'+(r.explanation?'<p>Lời giải: '+esc(r.explanation)+'</p>':'')+'</div>').join('')+'</details>'
}



async function navigateRoom(index){
 if(!room)return;try{let r=await api('rooms/'+room.code,{action:'navigate',token:roomToken,index});applyRoom(r.room)}catch(e){alert(e.message)}
}


async function oldLoadResults(){
 try{let rows=await api('results/list',{name});history=rows;localStorage.setItem('sg-history',JSON.stringify(rows));if(page==='history')render()}
 catch(e){if(page==='history'){error='Không tải được lịch sử trên Sheets.';render()}}
}



// Candidate profiles and room management.
var candidates=[], allResults=[], ownedRooms=JSON.parse(localStorage.getItem('sg-owned-rooms')||'{}');
function rememberOwner(code,token) {
  ownedRooms[code]=token;
  localStorage.setItem('sg-owned-rooms',JSON.stringify(ownedRooms));
}
async function registerName(n) {
  var person=await api('candidates/register',{name:n,id:localStorage.getItem('sg-candidate-id')||''});
  localStorage.setItem('sg-candidate-id',person.id);
  localStorage.setItem('sg-name',person.name);
  name=person.name;
  try {history=await api('results/list',{candidateId:person.id});localStorage.setItem('sg-history',JSON.stringify(history));}catch(e){}
  return person;
}
function render() {
  renderBase();
  if(!name) {
    var form=document.querySelector('#login');
    if(form) form.onsubmit=async function(e){
      e.preventDefault();
      var n=form.elements.namedItem('name').value.trim();
      if(!n)return;
      try { await registerName(n); render(); await loadResults(); }
      catch(err){ showFormError(form,err.message); }
    };
    return;
  }
  var main=document.querySelector('main');
  if(page==='candidates' && main) {
    main.innerHTML='<div class="section-banner banner-people"><div class="eyebrow">SHUNGUANG LIVE</div><h1>Danh sách thí sinh</h1><p>Hồ sơ và tên đã sử dụng của các thí sinh.</p></div>'+
      '<div id="candidate-list">'+(candidates.map(function(p){
        return '<article class="panel directory-card"><h3>'+esc(p.name)+'</h3><p>Đăng ký · '+esc(formatDate(p.registered))+'</p><details><summary>Xem thêm</summary><p>Tên trước đây</p>'+
          ((p.previous||[]).map(function(v){return '<p>'+esc(v.name)+' · '+esc(formatDate(v.time))+'</p>';}).join('')||'<p>Chưa đổi tên.</p>')+'</details></article>';
      }).join('')||'<p>Chưa có thí sinh.</p>')+'</div>';
  }
  if(page==='history' && main) {
    main.innerHTML='<div class="section-banner banner-history"><div class="eyebrow">SHUNGUANG LIVE</div><h1>Lịch sử làm bài</h1><p>Kết quả của các thí sinh theo thời gian.</p></div>'+
      '<div class="panel"><label>Lọc theo thí sinh<select id="history-person"><option value="">Tất cả thí sinh</option>'+
      candidates.map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>';}).join('')+'</select></label></div><div id="result-list"></div>';
    document.querySelector('#history-person').onchange=drawResults;drawResults();
  }
  if(page==='room' && room && ownedRooms[room.code]) {
    var panel=main.querySelector('.panel');
    if(panel) panel.insertAdjacentHTML('beforeend',roomManageButtons(room.code,!room.started));
  }
}
function showFormError(form,msg) {
  var p=form.querySelector('.error')||document.createElement('p');
  p.className='error';p.textContent=msg;form.append(p);
}
function formatDate(v) {
  if(!v)return 'Chưa rõ';
  var d=new Date(v);return isNaN(d.getTime())?String(v):d.toLocaleString('vi-VN');
}
async function loadCandidates() {
  try {candidates=await api('candidates');if(page==='candidates'||page==='history')render();}
  catch(e){error=e.message;if(page==='candidates')render();}
}
function drawResults() {
  var el=document.querySelector('#result-list');if(!el)return;
  var filter=document.querySelector('#history-person').value;
  var rows=allResults.filter(function(r){return !filter||r.candidateId===filter;}).slice().reverse();
  el.innerHTML=rows.map(function(r){
    var person=candidates.find(function(p){return p.id===r.candidateId;});
    return '<article class="panel directory-card"><div class="row"><span class="pill">'+esc(r.subject)+'</span><span class="pill">Điểm '+esc(r.score)+'/10</span></div><h3>'+esc(r.title)+'</h3><p>'+esc(person?person.name:r.name)+' · '+esc(formatDate(r.timestamp||r.date))+'</p>'+reviewHtml(r.review)+'</article>';
  }).join('')||'<div class="panel">Chưa có kết quả.</div>';
}
async function loadResults() {
  try {
    var data=await Promise.all([api('results/all'),api('candidates')]);
    allResults=data[0];candidates=data[1];
    if(page==='history')render();
  } catch(e){if(page==='history'){error=e.message;render();}}
}
async function changeName() {
  if(room||quiz){alert('Hãy kết thúc bài hoặc rời phòng trước khi đổi tên.');return;}
  var n=prompt('Nhập tên mới',name);
  if(n===null||!n.trim()||n.trim()===name)return;
  try {await registerName(n);render();}catch(e){alert(e.message);}
}
async function createRoom(exam) {
  var mode=confirm('Chọn OK để giải đề chung theo đồng thuận, hoặc Hủy để thảo luận với đáp án cá nhân.')?'shared':'discussion';
  try {
    var r=await api('rooms',{name,exam,mode});
    rememberOwner(r.room.code,r.token);enter(r);
  }catch(e){alert(e.message);}
}
function roomManageButtons(code,editable) {
  var safe=String(code).replace(/[^A-Z0-9]/g,'');
  return (editable?button('Chỉnh sửa phòng',"manageRoom('"+safe+"','edit')"):'')+
    button('Xóa phòng',"manageRoom('"+safe+"','delete')",'danger');
}
async function manageRoom(code,action) {
  var token=ownedRooms[code];if(!token)return;
  var payload={action:action,token:token};
  if(action==='delete') {
    if(!confirm('Xóa phòng '+code+'?'))return;
  } else {
    var current=room&&room.code===code?room.title:'';
    var title=prompt('Tên phòng mới',current);if(title===null)return;
    payload.title=title;
    var shared=confirm('Chọn OK cho chế độ đồng thuận, Hủy cho thảo luận.');
    payload.mode=shared?'shared':'discussion';
  }
  try {
    var r=await api('rooms/'+code,payload);
    if(action==='delete') {
      delete ownedRooms[code];localStorage.setItem('sg-owned-rooms',JSON.stringify(ownedRooms));
      if(room&&room.code===code) {
        stopStream();room=null;quiz=null;roomResult=null;
        sessionStorage.removeItem('sg-room');sessionStorage.removeItem('sg-active-quiz');page='group';render();return;
      }
    } else if(room&&room.code===code) {room=r.room;render();return;}
    if(page==='group')refreshRooms();
  }catch(e){alert(e.message);}
}
async function refreshRooms() {
  try {
    var rs=await api('rooms'), el=document.querySelector('#rooms');if(!el)return;
    el.innerHTML=rs.filter(function(r){return r.subject===subject&&!r.started;}).map(function(r){
      var code=String(r.code).replace(/[^A-Z0-9]/g,'');
      return '<article class="room-row"><strong>'+esc(r.title)+'</strong><p>Mã '+esc(code)+' · '+r.count+' người</p>'+
        button('Tham gia',"join('"+code+"')")+(ownedRooms[code]?roomManageButtons(code,true):'')+'</article>';
    }).join('')||'<p>Chưa có phòng chờ cho môn này.</p>';
  }catch(e){var el=document.querySelector('#rooms');if(el)el.textContent=e.message;}
}
async function initializeCandidate() {
  if(!name)return;
  try {await registerName(name);render();}
  catch(e){name='';localStorage.removeItem('sg-name');render();var f=document.querySelector('#login');if(f)showFormError(f,e.message);}
}
initializeCandidate();
