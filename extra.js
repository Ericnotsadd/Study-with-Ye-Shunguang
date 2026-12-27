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
   x.strokeStyle=(dark?'rgba(150,245,225,':'rgba(240,184,60,')+(k*.4)+')';x.lineWidth=.5+k*1.2;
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
