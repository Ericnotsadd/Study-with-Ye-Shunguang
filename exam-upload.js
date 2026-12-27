/* Đề đăng trên web (lưu trong Firestore) và hiển thị công thức LaTeX bằng KaTeX. */
const F_EXAM='ye_shunguang_exams';
let cloudExams=[],examStop=null,draft='',draftId='';
const EXAM_SAMPLE=String.raw`TITLE: Tên đề
SUBJECT: Toán
MINUTES: 15

[MC]
Nghiệm của phương trình $x^2 = 4$ là?
A. $x = 2$
B. $x = \pm 2$
C. $x = -2$
D. $x = \sqrt{2}$
ANSWER: B
EXPLAIN: Ta có $x = \pm\sqrt{4}$.`;

/* ---------- công thức: chỉ xử lý trang làm bài, trang kết quả và khung xem trước ---------- */
const MATH={delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false},{left:'$',right:'$',display:false}],throwOnError:false};
const mathWatch=new MutationObserver(()=>{
 if(typeof renderMathInElement!=='function')return;
 root.querySelectorAll('main.quiz,#exam-preview').forEach(el=>renderMathInElement(el,MATH));
 mathWatch.takeRecords();
});
mathWatch.observe(root,{childList:true,subtree:true});

/* ---------- tải đề ---------- */
function dropCloud(){exams=exams.filter(e=>!e.cloud);}
function watchExams(){
 if(!user){if(examStop){examStop();examStop=null;}dropCloud();cloudExams=[];return;}
 if(examStop||!fbDb()||!uidNow())return;
 examStop=fbDb().collection(F_EXAM).onSnapshot(snap=>{
  dropCloud();
  cloudExams=snap.docs.map(d=>{
   const text=d.data().text;
   try{return {...parseExam(text,'cloud:'+d.id),cloud:d.id,text,date:d.data().date};}
   catch(e){console.warn('Đề lỗi',d.id,e.message);return null;}
  }).filter(Boolean).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  if(page==='home'||page==='subject')render();
  if(page==='upload')drawExamList();
 },e=>{examStop=null;console.warn('Chưa tải được đề:',e.code||e.message);});
}

/* ---------- trang đăng đề (admin) ---------- */
function drawExamList(){
 const list=root.querySelector('#exam-list');if(!list)return;
 list.innerHTML=cloudExams.map(e=>'<li><span><strong>'+esc(e.title)+'</strong> <small>'+esc(e.subject)+' · '+e.qs.length+' câu</small></span><span><button type="button" data-edit="'+esc(e.cloud)+'">Sửa</button> <button type="button" data-del="'+esc(e.cloud)+'">Xóa</button></span></li>').join('')||'<li class="muted">Chưa có đề nào đăng trên web.</li>';
 list.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{draftId=b.dataset.edit;draft=cloudExams.find(e=>e.cloud===draftId).text;render();scrollTo(0,0);});
 list.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{
  if(!confirm('Xóa đề này?'))return;
  try{await fbDb().collection(F_EXAM).doc(b.dataset.del).delete();if(draftId===b.dataset.del)draftId='';}
  catch(e){alert('Không xóa được: '+(e.code||e.message));}
 });
}
function uploadPage(box){
 box.insertAdjacentHTML('beforeend','<div class="kicker">Admin</div><h1>Đăng đề</h1><section class="card section"><label>Chọn file .txt<input type="file" accept=".txt,text/plain"></label><label>Nội dung đề (công thức đặt giữa $...$ hoặc $$...$$)<textarea id="exam-text" rows="16" spellcheck="false"></textarea></label><div class="actions"><button type="button" class="primary" id="exam-save"></button><button type="button" id="exam-new">Soạn đề mới</button></div><p id="exam-note" role="status"></p></section><h2>Xem trước</h2><section class="card section" id="exam-preview"></section><h2>Đề đã đăng</h2><section class="card section"><ul id="exam-list"></ul></section>');
 const $=s=>box.querySelector(s),area=$('#exam-text'),note=$('#exam-note'),save=$('#exam-save');
 area.value=draft||EXAM_SAMPLE;
 save.textContent=draftId?'Lưu thay đổi':'Đăng đề';
 let timer;
 const preview=()=>{
  let e;
  try{e=parseExam(area.value,'đề');}
  catch(x){$('#exam-preview').innerHTML='<p class="error">'+esc(x.message)+'</p>';return null;}
  $('#exam-preview').innerHTML='<h3>'+esc(e.title)+'</h3><p class="muted">'+esc(e.subject)+' · '+e.minutes+' phút · '+e.qs.length+' câu</p>'+e.qs.map((q,i)=>'<div class="review"><strong>Câu '+(i+1)+'</strong><p>'+esc(q.text)+'</p>'+(q.options||[]).map((o,j)=>'<p>'+(j===q.correct?'✅ ':'')+String.fromCharCode(65+j)+'. '+esc(o)+'</p>').join('')+(q.statements||[]).map(s=>'<p>'+esc(s.text)+' — <b>'+(s.correct?'Đúng':'Sai')+'</b></p>').join('')+(q.type==='[SHORT]'?'<p>Đáp án: '+esc(q.answer)+'</p>':'')+(q.explain?'<small>'+esc(q.explain)+'</small>':'')+'</div>').join('');
  return e;
 };
 area.oninput=()=>{draft=area.value;note.textContent='';clearTimeout(timer);timer=setTimeout(preview,400);};
 $('input[type=file]').onchange=async e=>{const file=e.target.files[0];if(!file)return;area.value=await file.text();draftId='';save.textContent='Đăng đề';area.oninput();};
 $('#exam-new').onclick=()=>{draft='';draftId='';render();};
 save.onclick=async()=>{
  if(!preview()){note.textContent='Đề còn lỗi, xem ở khung xem trước.';return;}
  save.disabled=true;
  try{
   if(!isRealAdmin())throw Error('Cần đăng nhập admin bằng mật khẩu.');
   const id=draftId||crypto.randomUUID(),old=cloudExams.find(e=>e.cloud===id);
   await fbDb().collection(F_EXAM).doc(id).set({text:area.value,date:old?old.date:new Date().toISOString()});
   draftId=id;save.textContent='Lưu thay đổi';note.textContent='Đã lưu. Đề đã có trong Thư viện đề.';
  }catch(x){note.textContent='Không lưu được: '+(x.code||x.message);}
  save.disabled=false;
 };
 preview();drawExamList();
}
const examRender=render;
render=function(){
 watchExams();
 cloudExams.forEach(e=>{if(!exams.includes(e))exams.push(e);});
 if(page==='upload'&&user!==CONFIG.ADMIN)page='home';
 examRender();
 const side=root.querySelector('.side');
 if(user!==CONFIG.ADMIN||!side)return;
 const b=document.createElement('button');b.textContent='Đăng đề';if(page==='upload')b.className='active';b.onclick=()=>go('upload');
 side.insertBefore(b,side.querySelector('small'));
 if(page==='upload')uploadPage(root.querySelector('.main'));
};
