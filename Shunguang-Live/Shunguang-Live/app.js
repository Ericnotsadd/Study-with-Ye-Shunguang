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
async function api(url,data){let r=await fetch('/api/'+url,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});let j=await r.json();if(!r.ok)throw Error(j.error||'Có lỗi xảy ra');return j}
async function load(){try{exams=await api('exams');error=''}catch(e){error='Không kết nối được máy chủ. Hãy mở trang qua máy chủ Node.js.'}if(name&&!room&&!quiz){try{let v=JSON.parse(sessionStorage.getItem('sg-active-quiz')||'null');if(v&&v.name===name&&!v.code&&v.exam){quiz={exam:v.exam,index:v.index,answers:v.answers};page='quiz'}}catch{}}render()}
function go(p){if(quiz&&!confirm('Dừng bài đang giải?'))return;if(room&&p!=='room'){leaveRoom(p);return}quiz=null;sessionStorage.removeItem('sg-active-quiz');page=p;error='';render();window.scrollTo(0,0)}
function button(t,fn,cls=''){return '<button class="'+cls+'" onclick="'+fn+'">'+t+'</button>'}
function render(){
if(quiz)saveQuiz();
document.body.className=name?'':'welcome';
if(!name){app.innerHTML='<main class="wrap login"><section class="hero"><div class="hero-text"><div class="eyebrow">SHUNGUANG LIVE</div><h1>Không gian ôn luyện</h1><p>Nhập tên để bắt đầu hành trình học tập.</p></div></section><form class="panel" id="login"><label>Tên của bạn<input name="name" maxlength="40" required placeholder="Nhập tên"></label><button class="primary">Bắt đầu học →</button></form></main>';document.querySelector('#login').onsubmit=e=>{e.preventDefault();name=e.target.elements.namedItem('name').value.trim();if(!name)return;localStorage.setItem('sg-name',name);render()};return}
let html='<header><div class="brand">✦ Shunguang <b>Live</b></div><nav>'+[['home','Tổng quan'],['subjects','Môn học'],['upload','Đăng đề'],['import','Nhập câu hỏi'],['bank','Ngân hàng'],['history','Lịch sử']].map(([p,t])=>button(t,"go('"+p+"')",page===p?'active':'')).join('')+button('Đổi tên','changeName()')+'</nav></header><main class="wrap">';
if(page==='home')html+='<section class="hero"><div class="hero-text"><div class="eyebrow">KHÔNG GIAN HỌC TẬP</div><h1>Xin chào, '+esc(name)+'</h1><p>Chọn môn học và bắt đầu giải đề cùng Shunguang Live.</p>'+button('Chọn môn học →',"go('subjects')",'primary')+'</div></section><h2>Tiến độ của bạn</h2><div class="panel stats"><div class="stat"><strong>'+history.filter(h=>h.name===name).length+'</strong>Bài hoàn thành</div></div><h2>Môn học</h2>'+cards();
if(page==='subjects')html+='<h1>Môn học</h1><p>Chọn một môn để xem các chế độ giải đề.</p>'+cards();
if(page==='mode')html+='<h1>'+esc(subject)+'</h1><div class="grid"><article class="card"><h3>Giải đề một mình</h3><p>Chọn đề và tự ôn tập.</p>'+button('Chọn đề',"setMode('solo')",'primary')+'</article><article class="card"><h3>Cùng giải đề</h3><p>Tạo phòng chờ hoặc tham gia phòng có sẵn.</p>'+button('Vào chế độ nhóm',"setMode('group')",'primary')+'</article></div>';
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
function cards(){return '<div class="grid">'+subjects.map((s,i)=>'<article class="card"><span class="icon">'+s.icon+'</span><h3>'+s.name+'</h3><p>'+s.desc+'</p>'+button('Chọn môn →',"choose("+i+")",'primary')+'</article>').join('')+'</div>'}
function choose(i){subject=subjects[i].name;page='mode';render()}
function setMode(m){page=m;render()}
function allExams(){return [...samples,...exams]}
function selectExam(id){let exam=allExams().find(x=>x.id===id);if(!exam)return;if(page==='group'){createRoom(exam);return}startQuiz(exam)}
function startQuiz(exam){quiz={exam,index:0,answers:[]};page='quiz';render()}
function answer(i){quiz.answers[quiz.index]=i;saveQuiz()}
async function prev(){if(quiz.index<=0)return;if(room?.mode==='shared'){await navigateRoom(quiz.index-1);return}quiz.index--;render()}
async function next(){let a=quiz.answers[quiz.index],q=quiz.exam.questions[quiz.index];if(a===undefined||(q.type==='short'&&!String(a).trim())||(q.type==='truefalse'&&(!Array.isArray(a)||q.statements.some((_,i)=>typeof a[i]!=='boolean')))){alert('Hãy trả lời đầy đủ câu hỏi.');return}if(room&&room.mode==='shared'){try{let r=await api('rooms/'+room.code,{action:'propose',token:roomToken,index:quiz.index,answer:a});room=r.room;drawConsensus();if(room.shared[quiz.index]===undefined)return;if(quiz.index+1<quiz.exam.questions.length){await navigateRoom(quiz.index+1);return}await finish();return}catch(e){alert(e.message);return}}
if(quiz.index+1<quiz.exam.questions.length){quiz.index++;progress();render()}else finish()}
async function finish(){let qs=quiz.exam.questions, score=StudyGrading.score(qs,quiz.answers),review=StudyGrading.review(qs,quiz.answers);if(room){try{let r=await api('rooms/'+room.code,{action:'finish',token:roomToken,answers:quiz.answers});score=r.score;review=r.review}catch(e){alert(e.message);return}}history.push({name,title:quiz.exam.title,subject:quiz.exam.subject,score:score??'—',review,date:new Date().toLocaleString('vi-VN')});localStorage.setItem('sg-history',JSON.stringify(history));quiz=null;sessionStorage.removeItem('sg-active-quiz');if(room){roomResult=score;page='room';render()}else{page='history';render()}}
function fileLink(f){return '<p><a download="'+esc(f.name)+'" href="'+esc(f.data)+'">Tải tệp: '+esc(f.name)+'</a></p>'}
async function upload(e){e.preventDefault();try{let f=e.target, file=f.elements.namedItem('file').files[0], questions=f.elements.namedItem('questions').value.trim()?JSON.parse(f.elements.namedItem('questions').value):[];if(file&&file.size>8*1024*1024)throw Error('Tệp vượt 8 MB');if(file&&file.name.toLowerCase().endsWith('.json'))questions=JSON.parse(await file.text());let manual=[...document.querySelectorAll('.edit-question')].map(readQuestion).filter(Boolean);questions.push(...manual);if(!Array.isArray(questions)||questions.some(q=>!StudyGrading.validate(q)))throw Error('Câu hỏi JSON chưa đúng định dạng');let attachment=file?{name:file.name,data:await readFile(file)}:null;if(!questions.length&&!attachment)throw Error('Hãy thêm tệp hoặc câu hỏi');await api('exams',{title:f.elements.namedItem('title').value,subject:f.elements.namedItem('subject').value,questions,file:attachment});await load();page='subjects';error='';render()}catch(err){error=err.message;let p=document.createElement('p');p.className='error';p.textContent=error;e.target.append(p)}}
function readFile(f){return new Promise((resolve,reject)=>{let r=new FileReader;r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)})}
async function createRoom(exam){let mode=confirm('Chọn OK để giải đề chung theo đồng thuận, hoặc Hủy để thảo luận với đáp án cá nhân.')?'shared':'discussion';try{let r=await api('rooms',{name,exam,mode});enter(r)}catch(e){alert(e.message)}}
async function join(code){try{enter(await api('rooms/'+encodeURIComponent(code),{action:'join',name}))}catch(e){alert(e.message)}}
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
async function syncRoom(){if(!room)return;try{let r=await api('rooms/'+room.code,{action:'poll',token:roomToken});applyRoom(r.room)}catch(e){connectionText('Đang chờ kết nối…')}}
function connectionText(t){let el=document.querySelector('#connection');if(el)el.textContent=t}
function stopStream(){if(streamController){streamController.abort();streamController=null}}
function startStream(){
 stopStream();if(!room)return;let controller=new AbortController();streamController=controller;
 (async()=>{
  while(room&&!controller.signal.aborted){
   try{
    let res=await fetch('/api/rooms/'+room.code,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'stream',token:roomToken}),signal:controller.signal});
    if(!res.ok){let j=await res.json();if(j.error==='Không tìm thấy phòng'){stopStream();sessionStorage.removeItem('sg-room');room=null;quiz=null;page='subjects';error=j.error;render();return}throw Error('Kết nối gián đoạn')}
    connectionText('Đã kết nối');let reader=res.body.getReader(),decoder=new TextDecoder(),buffer='';
    while(!controller.signal.aborted){
     let {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let pos;
     while((pos=buffer.indexOf('\n\n'))>=0){let msg=buffer.slice(0,pos);buffer=buffer.slice(pos+2);let data=msg.match(/^data: (.*)$/m)?.[1];
      if(msg.startsWith('event: closed')){stopStream();sessionStorage.removeItem('sg-room');room=null;quiz=null;page='subjects';error='Phòng đã đóng';render();return}
      if(data&&msg.startsWith('event: room')){applyRoom(JSON.parse(data));connectionText('Đã kết nối')}
     }
    }
   }catch(e){if(controller.signal.aborted)return}
   if(!controller.signal.aborted){connectionText('Mất kết nối, đang thử lại…');await new Promise(r=>setTimeout(r,1500))}
  }
 })()
}
async function roomAction(action){try{let r=await api('rooms/'+room.code,{action,token:roomToken});room=r.room;await syncRoom()}catch(e){alert(e.message)}}
function progress(){if(room)api('rooms/'+room.code,{action:'progress',token:roomToken,progress:quiz.index}).catch(()=>{})}
async function leaveRoom(p){sessionStorage.removeItem('sg-room');sessionStorage.removeItem('sg-active-quiz');roomResult=null;let r=room,t=roomToken;stopStream();room=null;quiz=null;page=p;render();if(r)try{await api('rooms/'+r.code,{action:'leave',token:t})}catch(e){alert(e.message)}}
async function refreshRooms(){try{let rs=await api('rooms');let el=document.querySelector('#rooms');if(el)el.innerHTML=rs.filter(r=>r.subject===subject&&!r.started).map(r=>'<p>'+esc(r.title)+' · '+esc(r.code)+' · '+r.count+' người</p>').join('')||'<p>Chưa có phòng chờ cho môn này.</p>'}catch(e){}}
function changeName(){if(quiz&&!confirm('Dừng bài hiện tại?'))return;if(room){leaveRoom('home');return}name='';quiz=null;page='home';localStorage.removeItem('sg-name');render()}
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

function saveQuiz(){if(!quiz)return;sessionStorage.setItem('sg-active-quiz',JSON.stringify({code:room?.code||null,exam:room?null:quiz.exam,index:quiz.index,answers:quiz.answers,name}))}

function reviewHtml(rows){
 if(!rows?.length)return '';
 const show=v=>typeof v==='string'?v:JSON.stringify(v);
 return '<details><summary>Xem lại đáp án</summary>'+rows.map((r,i)=>'<div class="preview-row"><strong>Câu '+(i+1)+' · '+Math.round(r.credit*100)+'%</strong><p>'+esc(r.text)+'</p><p>Đã trả lời: '+esc(show(r.answer))+'</p><p>Đáp án: '+esc(show(r.expected))+'</p>'+(r.explanation?'<p>Lời giải: '+esc(r.explanation)+'</p>':'')+'</div>').join('')+'</details>'
}



async function navigateRoom(index){
 if(!room)return;try{let r=await api('rooms/'+room.code,{action:'navigate',token:roomToken,index});applyRoom(r.room)}catch(e){alert(e.message)}
}
