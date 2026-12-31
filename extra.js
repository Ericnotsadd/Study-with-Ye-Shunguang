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
