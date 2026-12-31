/* Trang chủ tổng hợp và thanh bên chia theo môn. */
const SUBJECTS=['Toán','Tiếng Anh','Vật lí','Hóa học','Sinh học','Lịch sử','Tin học'];
const SUBJECT_ALIAS={'vat ly':'vat li','ly':'vat li','hoa':'hoa hoc','sinh':'sinh hoc','su':'lich su','tin':'tin hoc','anh':'tieng anh','anh van':'tieng anh'};
const subjectKey=s=>{const k=nrm(s);return SUBJECT_ALIAS[k]||k;};
let subjectNow='',homeRows={user:'',mine:[],recent:[],at:0,state:'loading'},homeBusy=false;

function subjectList(){
 const map=new Map(SUBJECTS.map(n=>[subjectKey(n),{name:n,exams:[]}]));
 exams.forEach(e=>{const k=subjectKey(e.subject);if(!map.has(k))map.set(k,{name:e.subject,exams:[]});map.get(k).exams.push(e);});
 /* môn chưa có đề thì ẩn */
 return [...map].map(([key,v])=>({key,...v})).filter(s=>s.exams.length);
}
function goSubject(k){subjectNow=k;go('subject');scrollTo(0,0);}
function openExam(i){selectMode(i);scrollTo(0,0);}
/* điểm cao nhất của mình theo tên đề */
function bestScores(){
 const best={};
 homeRows.mine.forEach(r=>{best[r.title]=Math.max(best[r.title]??0,Number(r.score)||0);});
 return best;
}
const num=n=>n.toFixed(1).replace('.',',');

function examCard(e,best){
 const score=best[e.title];
 return '<article class="card"><span class="tag">'+e.qs.length+' câu</span><span class="tag">'+e.minutes+' phút</span><h3>'+esc(e.title)+'</h3><p class="muted">'+(score===undefined?'Chưa làm':'Điểm cao nhất: '+num(score))+'</p><div class="actions"><button class="primary" onclick="openExam('+exams.indexOf(e)+')">Chọn chế độ →</button></div></article>';
}
function fillHome(){
 const box=root.querySelector('#home-data');if(!box)return;
 const best=bestScores(),ready=homeRows.state==='ok';
 const done=exams.filter(e=>best[e.title]!==undefined).length,good=exams.filter(e=>best[e.title]>=8).length;
 const avg=homeRows.mine.length?num(homeRows.mine.reduce((s,r)=>s+(Number(r.score)||0),0)/homeRows.mine.length):'—';
 const stat=(v,l)=>'<div><b>'+(ready?v:'…')+'</b><span>'+l+'</span></div>';
 box.querySelector('.stats').innerHTML=stat(done+'/'+exams.length,'bài đã làm')+stat(good,'bài đạt từ 8 điểm')+stat(avg,'điểm trung bình')+stat(homeRows.mine.length,'lượt làm bài');
 box.querySelector('.progress-grid').innerHTML=subjectList().map(s=>{
  const n=s.exams.length,did=s.exams.filter(e=>best[e.title]!==undefined).length,ok=s.exams.filter(e=>best[e.title]>=8).length;
  return '<button type="button" class="subject-card" data-k="'+esc(s.key)+'"><strong>'+esc(s.name)+'</strong><span>'+n+' bài'+(ready?' · đã làm '+did:'')+'</span><span class="meter"><i style="width:'+(ok/n*100)+'%"></i></span><small>'+ok+'/'+n+' bài đạt từ 8 điểm</small></button>';
 }).join('');
 box.querySelectorAll('.subject-card').forEach(b=>b.onclick=()=>goSubject(b.dataset.k));
 const table=box.querySelector('.results');
 if(homeRows.state==='error')table.innerHTML='<p class="error">Chưa tải được kết quả. Hãy tải lại trang.</p>';
 else if(!ready)table.innerHTML='<p class="muted">Đang tải…</p>';
 else table.innerHTML=homeRows.recent.length?'<table><thead><tr><th>#</th><th>Họ tên</th><th>Đề</th><th>Điểm</th><th>Thời gian</th></tr></thead><tbody>'+homeRows.recent.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+showName(String(r.name))+'</td><td>'+esc(r.title)+'</td><td>'+esc(r.score)+'</td><td>'+esc(fmtDate(r.date))+'</td></tr>').join('')+'</tbody></table>':'<p class="muted">Chưa có kết quả.</p>';
}
/* chỉ đọc bài của mình và 10 bài mới nhất để tiết kiệm lượt đọc Firestore */
async function loadHome(){
 if(homeBusy||(homeRows.user===user&&homeRows.state==='ok'&&Date.now()-homeRows.at<60000))return;
 homeBusy=true;const who=user;
 if(homeRows.user!==who)homeRows={user:who,mine:[],recent:[],at:0,state:'loading'};
 try{
  await ysInitAuth();
  const col=(await db()).collection(YS_COLLECTION);
  const [mine,recent]=await withTimeout(Promise.all([col.where('name','==',who).get(),col.orderBy('date','desc').limit(10).get()]),15000,'timeout');
  homeRows={user:who,mine:mine.docs.map(d=>d.data()).filter(r=>r.name===who),recent:recent.docs.map(d=>d.data()),at:Date.now(),state:'ok'};
 }catch(e){homeRows.state='error';console.warn('Trang chủ:',e.code||e.message);}
 homeBusy=false;
 if(user!==who)return loadHome();
 fillHome();
}

function sidebar(side){
 const first=side.querySelector('button');
 first.textContent='Trang chủ';
 const nav=document.createElement('nav');nav.className='subjects';nav.setAttribute('aria-label','Môn học');
 subjectList().forEach(s=>{
  const b=document.createElement('button');b.type='button';
  if(page==='subject'&&subjectNow===s.key)b.className='active';
  b.innerHTML='<span>'+esc(s.name)+'</span><em>'+s.exams.length+'</em>';
  b.onclick=()=>goSubject(s.key);nav.append(b);
 });
 if(nav.children.length)first.after(nav);
}
function homePage(main){
 const hero=main.querySelector('.hero');
 [...main.children].find(el=>el.tagName==='SECTION'&&!el.matches('.hero,.board'))?.remove();
 const next=exams.findIndex(e=>bestScores()[e.title]===undefined);
 hero.insertAdjacentHTML('beforeend','<div class="actions">'+(exams.length?'<button type="button" class="go-now" onclick="openExam('+Math.max(0,next)+')">Làm bài ngay</button>':'')+'<button type="button" class="go-other">Chọn bài khác</button></div>');
 hero.querySelector('.go-other').onclick=()=>main.querySelector('#by-subject').scrollIntoView({behavior:'smooth'});
 const box=document.createElement('div');box.id='home-data';
 box.innerHTML='<div class="stats card"></div><section class="card section" id="by-subject"><h2>Tiến độ theo môn</h2><div class="progress-grid"></div></section>';
 hero.after(box);
 const results=document.createElement('section');results.className='card section';results.innerHTML='<h2>Kết quả mới nhất của lớp</h2><div class="results"></div>';
 main.append(results);
 box.append(main.querySelector('.board')||'',results);
 if(!exams.length){box.querySelector('#by-subject').hidden=true;hero.querySelector('.go-other').remove();}
 fillHome();loadHome();
}
const homeRender=render;
render=function(){
 if(page==='quiz')homeRows.at=0;
 if(page==='subject'&&!subjectList().some(s=>s.key===subjectNow))page='home';
 homeRender();
 const side=root.querySelector('.side');if(!side)return;
 sidebar(side);
 const main=root.querySelector('.main');
 if(page==='home')homePage(main);
 if(page==='subject'){
  const s=subjectList().find(x=>x.key===subjectNow),best=bestScores();
  main.innerHTML='<div class="kicker">Môn học</div><h1>'+esc(s.name)+'</h1><section class="section grid">'+s.exams.map(e=>examCard(e,best)).join('')+'</section>';
  loadHome().then(()=>{if(page==='subject'&&homeRows.state==='ok')main.querySelectorAll('article h3').forEach(h=>{const v=bestScores()[h.textContent];if(v!==undefined)h.nextElementSibling.textContent='Điểm cao nhất: '+num(v);});});
 }
};
