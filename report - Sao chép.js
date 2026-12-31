/* Báo lỗi cho admin: nút cờ ở mọi trang. Trang làm bài chỉ khác giao diện, báo cáo lưu chung một chỗ. */
const F_REPORT='ye_shunguang_reports';
const REPORT_TAGS=['Giao diện','Đề / đáp án','Chấm điểm','Đăng nhập','Chat / Diễn đàn','Khác'];
const FLAG='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 21V4M5 5h12l-2.5 4L17 13H5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

document.body.insertAdjacentHTML('beforeend','<div id="report-dock"><p><span>Gặp sự cố?</span> <strong>Báo về tông môn!</strong></p><button type="button" id="report-btn" aria-label="Báo lỗi" title="Báo lỗi" aria-expanded="false">'+FLAG+'<b hidden></b></button></div><section id="report-panel" class="card" hidden aria-label="Báo lỗi"></section>');
const reportDock=document.querySelector('#report-dock'),reportBtn=document.querySelector('#report-btn'),reportBox=document.querySelector('#report-panel'),reportBadge=reportBtn.querySelector('b');
let reports=[],reportStop=null,reportTab='send',reportDraft={tag:'',text:''},reportPage='';
const isAdminNow=()=>!!user&&user===CONFIG.ADMIN&&typeof firebase!=='undefined'&&firebase.apps.length>0&&isRealAdmin();

/* ghi kèm nơi xảy ra lỗi để admin dễ tìm */
function reportWhere(){
 if(page==='quiz'&&active)return 'Đang làm: '+active.exam.title+' · câu '+(active.index+1);
 return 'Trang: '+({home:'Trang chủ',subject:'Môn học',history:'Lịch sử bài làm',stats:'Thống kê lớp',students:'Xem bài làm',forum:'Diễn đàn',profile:'Cài đặt',news:'Thông báo',upload:'Đăng đề'}[page]||(user?page:'Đăng nhập'));
}
function drawReport(){
 if(reportBox.hidden)return;
 const admin=isAdminNow()&&page!=='quiz';if(!admin)reportTab='send';
 const tab=(k,label)=>'<button type="button" data-rt="'+k+'" class="'+(reportTab===k?'primary':'')+'">'+label+'</button>';
 reportBox.innerHTML='<header><strong>'+(page==='quiz'?'Gặp sự cố? Báo về tông môn!':'Báo lỗi cho admin')+'</strong><button type="button" class="report-close" aria-label="Đóng">✕</button></header>'+
  (admin?'<div class="report-tabs">'+tab('send','Gửi báo lỗi')+tab('list','Đã nhận ('+reports.length+')')+'</div>':'')+
  (reportTab==='send'
   ?'<form><label>Loại lỗi<select name="tag" required><option value="">Chọn tag…</option>'+REPORT_TAGS.map(t=>'<option'+(t===reportDraft.tag?' selected':'')+'>'+t+'</option>').join('')+'</select></label><label>Nội dung<textarea name="text" rows="4" maxlength="1000" required placeholder="Mô tả lỗi bạn gặp">'+esc(reportDraft.text)+'</textarea></label><button class="primary">Gửi báo lỗi</button><p class="report-note" role="status"></p></form>'
   :'<div class="report-list">'+(reports.map((r,i)=>'<article><span class="tag">'+esc(r.tag)+'</span><p class="pre">'+esc(r.text)+'</p><small>'+esc(r.name)+' · '+esc(r.where)+' · '+esc(fmtDate(r.date))+'</small><button type="button" data-done="'+i+'">Đã xử lý (xóa)</button></article>').join('')||'<p class="muted">Chưa có báo lỗi.</p>')+'</div>');
 reportBox.querySelector('.report-close').onclick=closeReport;
 reportBox.querySelectorAll('[data-rt]').forEach(b=>b.onclick=()=>{reportTab=b.dataset.rt;drawReport();});
 reportBox.querySelectorAll('[data-done]').forEach(b=>b.onclick=async()=>{
  b.disabled=true;
  try{await (await db()).collection(F_REPORT).doc(reports[b.dataset.done].id).delete();}
  catch(e){b.disabled=false;b.textContent='Không xóa được: '+(e.code||e.message);}
 });
 const form=reportBox.querySelector('form');if(!form)return;
 const tag=form.elements.namedItem('tag'),text=form.elements.namedItem('text'),note=form.querySelector('.report-note'),send=form.querySelector('button');
 form.oninput=()=>{reportDraft={tag:tag.value,text:text.value};};
 form.onsubmit=async e=>{
  e.preventDefault();
  const body=text.value.trim();if(!body||!tag.value)return;
  send.disabled=true;note.textContent='Đang gửi…';
  try{
   const d=await db();
   await d.collection(F_REPORT).add({uid:uidNow(),name:user||'Khách (chưa đăng nhập)',tag:tag.value,text:body,where:reportWhere(),date:new Date().toISOString()});
   reportDraft={tag:'',text:''};form.reset();note.textContent='Đã gửi. Cảm ơn bạn!';
  }catch(x){note.textContent='Chưa gửi được ('+(x.code||x.message)+'). Nội dung vẫn còn, hãy thử lại.';}
  send.disabled=false;
 };
}
function closeReport(){reportBox.hidden=true;reportBtn.setAttribute('aria-expanded','false');}
reportBtn.onclick=()=>{
 if(!reportBox.hidden){closeReport();return;}
 if(page==='quiz'&&!reportDraft.tag)reportDraft.tag='Đề / đáp án';
 if(typeof closeChat==='function')closeChat();
 reportBox.hidden=false;reportBtn.setAttribute('aria-expanded','true');drawReport();
};
document.querySelector('#chat-bubble')?.addEventListener('click',closeReport);
addEventListener('keydown',e=>{if(e.key==='Escape')closeReport();});

/* chỉ admin đã đăng nhập mới tải danh sách báo lỗi */
async function watchReports(){
 if(!isAdminNow()){reportStop?.();reportStop=null;reports=[];reportBadge.hidden=true;return;}
 if(reportStop)return;
 reportStop=()=>{};
 try{
  const d=await db();
  reportStop=d.collection(F_REPORT).orderBy('date','desc').limit(100).onSnapshot(s=>{
   reports=s.docs.map(x=>({...x.data(),id:x.id}));
   reportBadge.textContent=reports.length;reportBadge.hidden=!reports.length;
   if(reportTab==='list')drawReport();
  },e=>console.warn('Báo lỗi:',e.code||e.message));
 }catch(e){reportStop=null;}
}
const reportRender=render;
render=function(){
 reportRender();
 const quiz=page==='quiz';
 document.body.classList.toggle('in-quiz',quiz);
 /* vào hoặc rời trang làm bài thì đóng khung và đổi giao diện */
 if((reportPage==='quiz')!==quiz){closeReport();if(quiz)reportDraft={tag:'',text:''};}
 reportPage=page;
 watchReports();
};
if(typeof firebase!=='undefined'&&firebase.apps.length)firebase.auth().onAuthStateChanged(()=>watchReports());
document.body.classList.toggle('in-quiz',page==='quiz');

/* bấm lại mục đang mở (Diễn đàn, Hồ sơ) không được nhân đôi nút trên menu */
const dedupeRender=render;
render=function(){
 dedupeRender();
 const seen=new Set();
 root.querySelectorAll('.side button').forEach(b=>seen.has(b.textContent)?b.remove():seen.add(b.textContent));
};
