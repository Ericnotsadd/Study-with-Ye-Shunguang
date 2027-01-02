/* Không khí theo giờ và mùa, menu thu gọn, huy hiệu, bài dở, chế độ tập trung */
const mGet=k=>{try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}};
const mSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const mKey=()=>'sg-draft:'+user;
const WISH=['Bình tĩnh đọc đề','Chắc tay từng câu','Câu khó để sau, câu dễ làm trước','Soát lại rồi hãy nộp'];
let mWish=0,mEgg=0;

function mSeason(){
 const m=new Date().getMonth()+1;
 /* mốc theo dương lịch, gần đúng */
 document.documentElement.dataset.season=m<=2?'tet':m===9?'trungthu':(m===5||m===6||m===12)?'thi':'thuong';
}
function mMenu(){
 const side=root.querySelector('.side');if(!side||innerWidth<761)return;
 const groups=[['Môn học',null],['Học tập',/Lịch sử|Thống kê|hồ sơ|Gieo quẻ|Núi|Thành tích/],['Cộng đồng',/Diễn đàn|Thông báo|ước/i],['Công cụ',/Cài đặt|Đăng đề|Báo lỗi|Danh sách/]];
 const closed=mGet('sg-menu')||[];
 groups.forEach(([name,re])=>{
  const found=re?[...side.querySelectorAll(':scope>button')].filter(b=>re.test(b.textContent)):[...side.querySelectorAll(':scope>nav.subjects')];
  if(!found.length)return;
  let g=side.querySelector('[data-nhom="'+name+'"]');
  if(!g){
   g=document.createElement('section');g.className='nhom'+(closed.includes(name)?' dong':'');g.dataset.nhom=name;
   g.innerHTML='<button type="button" aria-expanded="'+!closed.includes(name)+'">'+name+'</button><div><div></div></div>';
   g.firstChild.onclick=()=>{
    const shut=g.classList.toggle('dong');g.firstChild.setAttribute('aria-expanded',!shut);
    mSet('sg-menu',[...(mGet('sg-menu')||[]).filter(n=>n!==name),...(shut?[name]:[])]);
   };
   found[0].before(g);
  }
  g.lastChild.firstChild.append(...found);
 });
}
function mBadges(){
 const box=root.querySelector('#home-data');if(!box||homeRows.state!=='ok'||box.querySelector('.m-badges'))return;
 const r=homeRows.mine,top=Math.max(0,...r.map(x=>Number(x.score)||0)),days=new Set(r.map(x=>new Date(x.date).toDateString())).size;
 const list=[[r.length>0,'🌱 Khai bút','Đã nộp bài đầu tiên'],[days>=3,'📅 Chuyên cần','Làm bài trong '+days+' ngày khác nhau'],[top>=8,'🏅 Đại Cát','Điểm cao nhất: '+num(top)],[top>=10,'👑 Đỗ Cao','Đã đạt điểm 10']].filter(x=>x[0]);
 box.insertAdjacentHTML('afterbegin','<div class="m-badges">'+list.map(x=>'<details><summary>'+x[1]+'</summary>'+x[2]+'</details>').join('')+'</div>');
}
function mResume(){
 const d=mGet(mKey()),actions=root.querySelector('.hero .actions');
 if(!d?.exam||!actions||actions.parentNode.querySelector('.m-resume'))return;
 const left=d.exam.qs.length-d.answers.filter(a=>a!=null&&String(a)!=='').length;
 const b=document.createElement('button');b.type='button';b.className='m-resume';
 b.textContent='⏳ Làm tiếp: '+d.exam.subject+' · còn '+left+' câu';
 b.onclick=()=>{active=d;page='quiz';render();};
 actions.before(b);
}
/* chỉ lưu bài luyện tập; thi thật không được làm tiếp sau khi thoát */
function mSave(){if(page==='quiz'&&active?.mode&&active.mode!=='exam')mSet(mKey(),active);}
function mDrop(){try{localStorage.removeItem(mKey());}catch(e){}}

function mDecorate(){
 mMenu();mBadges();mResume();
 const now=document.getElementById('yk-now'),h=new Date().getHours();
 if(now){const mood=h>=5&&h<11?'sang':h>=11&&h<19?'chieu':'dem';if(now.dataset.mood!==mood)now.dataset.mood=mood;}
 const banner=root.querySelector('.tet-banner');
 if(banner&&!banner.querySelector('.m-seal')){banner.insertAdjacentHTML('beforeend','<i class="m-seal" aria-hidden="true">Đại<br>Cát</i>');banner.querySelector('span').textContent=WISH[mWish%4];}
 const quiz=page==='quiz';
 if(!quiz&&document.documentElement.classList.contains('zen'))document.documentElement.classList.remove('zen');
 zen.hidden=!quiz;
 const main=root.querySelector('main');
 if(!quiz&&user&&main&&!main.querySelector('.m-egg')&&!main.matches('.login')){
  const b=document.createElement('button');b.type='button';b.className='m-egg';b.textContent='✦ Shunguang Study · Eric';
  b.onclick=()=>{if(++mEgg>=5)b.textContent='Bạn tìm ra rồi! Web đang giữ '+exams.length+' đề, chờ bạn phá đảo.';};
  main.append(b);
 }
}
const zen=document.createElement('button');zen.type='button';zen.className='m-zen';zen.hidden=true;zen.textContent='🧘 Tập trung';
zen.onclick=()=>zen.textContent=document.documentElement.classList.toggle('zen')?'↩ Thoát tập trung':'🧘 Tập trung';
const zenFace=document.createElement('img');zenFace.className='m-hero';zenFace.alt='';zenFace.src='assets/background-5.png';
document.body.append(zen,zenFace);

document.querySelectorAll('.lantern').forEach(l=>{const own=l.textContent;l.onpointerenter=()=>l.textContent=own==='福'?'Đỗ':'Đạt';l.onpointerleave=()=>l.textContent=own;});
setInterval(()=>{const s=root.querySelector('.tet-banner span');if(s)s.textContent=WISH[++mWish%4];},6000);
setInterval(mSave,2000);
const mFinish=finish;finish=function(){if(active?.mode!=='exam')mDrop();return mFinish.apply(this,arguments);};
let mWait=0;
new MutationObserver(()=>{if(!mWait)mWait=requestAnimationFrame(()=>{mWait=0;mDecorate();});}).observe(root,{childList:true,subtree:true});
mSeason();mDecorate();
