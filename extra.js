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
 const x=c.getContext('2d');let points=[],petals=[],running=false,count=0;
 const size=()=>{c.width=innerWidth;c.height=innerHeight;};size();addEventListener('resize',size);
 const on=()=>document.documentElement.classList.contains('fx')&&page!=='quiz';
 function draw(){
  const now=performance.now(),dark=document.documentElement.dataset.theme==='dark';
  x.clearRect(0,0,c.width,c.height);
  if(!on()){points=[];petals=[];}
  points=points.filter(p=>now-p.t<LIFE);petals=petals.filter(p=>now-p.t<LIFE);
  x.lineCap='round';
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],k=1-(now-b.t)/LIFE;
   x.strokeStyle=(dark?'rgba(150,245,225,':'rgba(240,184,60,')+(k*.7)+')';x.lineWidth=.5+k*2.5;
   x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke();
  }
  for(const p of petals){
   const age=(now-p.t)/LIFE;
   x.fillStyle=dark?'rgba(201,255,122,'+(1-age)+')':'rgba(255,128,160,'+(1-age)+')';
   x.beginPath();x.ellipse(p.x+p.dx*age,p.y+18*age,dark?2.5:4,dark?2.5:2.4,p.r+age*3,0,Math.PI*2);x.fill();
  }
  running=points.length>0||petals.length>0;
  if(running)requestAnimationFrame(draw);
 }
 addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!on())return;
  const p={x:e.clientX,y:e.clientY,t:performance.now()};points.push(p);
  if(++count%6===0)petals.push({...p,dx:(Math.random()-.5)*28,r:Math.random()*6});
  if(!running){running=true;requestAnimationFrame(draw);}
 },{passive:true});
})();
if(user&&page!=='quiz')render();
