/* Thẻ tên có khung mây và vệt sáng theo con trỏ. Nạp sau cùng. */
let meAvatarsAsked=false;
function meCard(){
 const small=root.querySelector('.side>small');if(!small||!user)return;
 const admin=user===CONFIG.ADMIN;
 small.className='me';
 small.innerHTML='<span class="ring">'+avatar(user)+'</span><span><b>'+esc(user)+'</b><em>'+(admin?'Admin':'Học viên')+'</em>'+(admin?' <small>Er!cN0tSadd</small>':'')+'</span>';
 if(!meAvatarsAsked){meAvatarsAsked=true;loadAvatars().then(meCard).catch(()=>{meAvatarsAsked=false;});}
}
const meRender=render;
render=function(){meRender();meCard();};

/* vệt con trỏ: chỉ cho chuột, tan sau 0,4 giây, theo nút "Hiệu ứng" */
(()=>{
 if(!matchMedia('(pointer:fine)').matches)return;
 const LIFE=400,c=document.createElement('canvas');c.id='fx-trail';c.setAttribute('aria-hidden','true');document.body.append(c);
 const x=c.getContext('2d');let points=[],running=false;
 const size=()=>{c.width=c.clientWidth;c.height=c.clientHeight;};size();new ResizeObserver(size).observe(c);
 const on=()=>document.documentElement.classList.contains('fx')&&page!=='quiz';
 function draw(){
  const now=performance.now(),dark=document.documentElement.dataset.theme==='dark';
  x.clearRect(0,0,c.width,c.height);
  if(!on())points=[];
  points=points.filter(p=>now-p.t<LIFE);
  x.lineCap='round';
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],k=1-(now-b.t)/LIFE;
   x.strokeStyle=(dark?'rgba(150,245,225,':'rgba(214,132,0,')+(k*(dark?.4:.75))+')';x.lineWidth=.5+k*(dark?1.2:2.2);
   x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke();
  }
  running=points.length>0;
  if(running)requestAnimationFrame(draw);
 }
 addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!on())return;
  const p={x:e.clientX,y:e.clientY,t:performance.now()};points.push(p);
  if(!running){running=true;requestAnimationFrame(draw);}
 },{passive:true});
})();
if(user&&page!=='quiz')render();

/* số ở hàng thống kê trang chủ đếm từ 0 mỗi lần chuyển về trang chủ */
let statsPage='',statsCount=false;
function countStats(){
 if(!statsCount||homeRows.state!=='ok'||!document.documentElement.classList.contains('fx'))return;
 const cells=[...root.querySelectorAll('#home-data .stats b')];if(!cells.length)return;
 statsCount=false;
 const finals=cells.map(b=>b.textContent),start=performance.now();
 const step=now=>{
  const t=Math.max(0,Math.min(1,(now-start)/500));
  cells.forEach((b,i)=>{b.textContent=t<1?finals[i].replace(/\d+(,\d+)?/g,(n,d)=>(parseFloat(n.replace(',','.'))*t).toFixed(d?d.length-1:0).replace('.',',')):finals[i];});
  if(t<1)requestAnimationFrame(step);
 };
 step(start);
}
const statsFill=fillHome;
fillHome=function(){statsFill();countStats();};
const statsRender=render;
render=function(){
 if(page!==statsPage){statsPage=page;statsCount=page==='home';}
 statsRender();
};
if(user&&page!=='quiz')render();

/* đổi sáng/tối: giao diện mới loang tròn ra từ nút bấm; theo nút "Hiệu ứng" */
let themeBusy=false;
themeBtn.onclick=()=>{
 const html=document.documentElement,next=html.dataset.theme==='dark'?'light':'dark';
 /* trình duyệt cũ không hỗ trợ thì đổi ngay như trước */
 if(!html.classList.contains('fx')||!document.startViewTransition){setTheme(next);return;}
 if(themeBusy)return;themeBusy=true;
 const box=themeBtn.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;
 const r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
 const change=document.startViewTransition(()=>setTheme(next));
 change.ready.then(()=>html.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+r+'px at '+x+'px '+y+'px)']},{duration:700,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
 change.finished.finally(()=>{themeBusy=false;});
};

/* câu chào đổi theo số bài đã làm và điểm cao nhất của từng đề */
function heroLine(){
 const best=bestScores(),total=exams.length;
 const done=exams.filter(e=>best[e.title]!==undefined).length,good=exams.filter(e=>best[e.title]>=8).length;
 if(!total)return '';
 if(good===total)return 'Đề nào cũng từ 8 điểm trở lên, vợ Eric tự hào về bạn!';
 if(done===total)return 'Bạn đã làm hết các đề! Thử lại những đề dưới 8 điểm nhé.';
 if(good)return 'Bạn đã có '+good+' đề từ 8 điểm trở lên, cứ thế phát huy!';
 if(done)return 'Khởi đầu tốt: đã làm '+done+'/'+total+' đề, nhắm điểm 8 đầu tiên nào!';
 return 'Cần giúp thì đã có vợ Eric hỗ trợ.';
}
function heroText(){
 const p=root.querySelector('.hero p');
 if(!p||homeRows.state!=='ok')return;
 const line=heroLine();
 if(line)p.textContent=line+' Chúc bạn thuận lợi trên con đường học tập! Để có trải nghiệm tốt nhất, bạn nên tắt các khiên bảo vệ (Brave Shields, trình chặn quảng cáo) cho trang này, bật hiệu ứng động (animation) của hệ điều hành và ưu tiên dùng máy tính hoặc laptop.';
}
const textFill=fillHome;
fillHome=function(){textFill();heroText();};

/* vạch chạy ngang khi đổi mục hoặc đổi môn */
const navBar=document.createElement('div');navBar.id='nav-bar';navBar.setAttribute('aria-hidden','true');document.body.append(navBar);
let navKey='';
const navRender=render;
render=function(){
 navRender();
 const key=page==='subject'?'subject:'+subjectNow:page;
 if(key===navKey)return;
 const first=!navKey;navKey=key;
 if(first||page==='quiz'||!document.documentElement.classList.contains('fx'))return;
 navBar.getAnimations().forEach(a=>a.cancel());
 navBar.animate([{opacity:1,transform:'scaleX(0)'},{opacity:1,transform:'scaleX(.8)',offset:.6},{opacity:1,transform:'scaleX(1)',offset:.85},{opacity:0,transform:'scaleX(1)'}],{duration:700,easing:'ease-out'});
};
if(user&&page!=='quiz')render();
