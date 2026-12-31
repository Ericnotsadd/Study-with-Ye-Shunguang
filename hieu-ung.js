/* Ngọc đếm giờ, chuột thủy mặc, hiệu ứng theo thời tiết. */
(()=>{
const fx=()=>document.documentElement.classList.contains('fx');
const dark=()=>document.documentElement.dataset.theme==='dark';
function layer(id){
 const c=document.createElement('canvas');c.id=id;c.setAttribute('aria-hidden','true');document.body.append(c);
 const x=c.getContext('2d'),size=()=>{c.width=innerWidth;c.height=innerHeight;};size();addEventListener('resize',size);
 return [c,x];
}

/* ---------- ngọc đếm giờ: chỉ trong chế độ thi ---------- */
const [sky,sx]=layer('yk-rush');
const pearl=document.createElement('div');pearl.id='yk-pearl';pearl.hidden=true;pearl.setAttribute('aria-hidden','true');
pearl.innerHTML='<i></i><img src="assets/ngoc.png" alt=""><b></b>';document.body.append(pearl);
const motes=Array.from({length:90},()=>({x:Math.random(),y:Math.random(),s:1+Math.random()*2.5,v:.3+Math.random()}));
let p=0,rushing=false,last=0;
function setRate(r){document.getAnimations?.().forEach(a=>{if(a.playbackRate!==r)a.updatePlaybackRate?.(r);});}
function rush(now){
 if(!rushing)return;
 const k=Math.min(3,(now-last)/16.7||1);last=now;
 sx.clearRect(0,0,sky.width,sky.height);
 if(fx()){
  const speed=1+p*p*14;sx.lineCap='round';
  for(const m of motes){
   m.y+=m.v*speed*k/900;if(m.y>1){m.y=0;m.x=Math.random();}
   /* chỉ ở hai bên rìa để không che đề */
   const edge=m.x<.5?m.x*.3:1-(1-m.x)*.3,X=edge*sky.width,Y=m.y*sky.height;
   sx.strokeStyle=(dark()?'rgba(255,240,210,':'rgba(190,120,40,')+(.25+p*.5)+')';sx.lineWidth=m.s;
   sx.beginPath();sx.moveTo(X,Y);sx.lineTo(X,Y-2-m.v*speed*3);sx.stroke();
  }
 }
 requestAnimationFrame(rush);
}
setInterval(()=>{
 const on=page==='quiz'&&active&&active.end;
 if(!on){if(rushing){rushing=false;pearl.hidden=true;sx.clearRect(0,0,sky.width,sky.height);setRate(1);}return;}
 p=Math.max(0,Math.min(1,1-(active.end-Date.now())/(active.exam.minutes*60000)));
 pearl.hidden=false;pearl.style.setProperty('--p',p.toFixed(3));pearl.style.setProperty('--spin',(8-7*p).toFixed(2)+'s');
 setRate(fx()?1+p*p*3:1);
 if(!rushing){rushing=true;last=performance.now();requestAnimationFrame(rush);}
},500);

/* ---------- chuột: vệt mực loang soi nước, bấm nở hoa đào trắng ---------- */
const [ink,x]=layer('yk-ink');
let drops=[],blooms=[],running=false;
const mouseOn=()=>fx()&&page!=='quiz';
function start(){if(!running){running=true;requestAnimationFrame(draw);}}
function petalPath(r){x.beginPath();x.moveTo(0,0);x.bezierCurveTo(-r*.75,-r*.35,-r*.6,-r*1.1,-r*.12,-r);x.quadraticCurveTo(0,-r*.85,r*.12,-r);x.bezierCurveTo(r*.6,-r*1.1,r*.75,-r*.35,0,0);}
/* kiếm khí: vòng vàng ửng đỏ, hình thoi xoay và vệt sáng ngang nở ra quanh bông hoa */
function qi(b,age){
 const out=ms=>1-Math.pow(1-Math.min(1,age/ms),3);
 const wet=dark()?'190,220,230':'45,62,78';
 x.save();x.translate(b.x,b.y);
 /* quầng mực loang làm nền để hoa trắng và ánh vàng tách khỏi trang */
 let p=out(700);
 if(age<700){const g=x.createRadialGradient(0,0,0,0,0,16+44*p);g.addColorStop(0,'rgba('+wet+','+.22*(1-p)+')');g.addColorStop(1,'rgba('+wet+',0)');x.fillStyle=g;x.beginPath();x.arc(0,0,16+44*p,0,7);x.fill();}
 /* hai vòng: vàng kim đi trước, gợn nước theo sau */
 if(age<650){p=out(650);x.globalAlpha=1-p*p;x.strokeStyle='#f2c14e';x.lineWidth=4.5*(1-p)+.8;x.shadowColor='#c8161d';x.shadowBlur=14;x.beginPath();x.arc(0,0,8+58*p,0,7);x.stroke();x.shadowBlur=0;}
 if(age>90&&age<900){p=1-Math.pow(1-(age-90)/810,3);x.globalAlpha=(1-p)*.7;x.strokeStyle=dark()?'#aaf0eb':'#5aaabe';x.lineWidth=1.2;x.beginPath();x.ellipse(0,0,14+70*p,(14+70*p)*.45,0,0,7);x.stroke();}
 /* hình thoi xoay, ôm lấy cánh hoa */
 if(age<700){p=out(700);const r=8+46*p;x.globalAlpha=1-p;x.strokeStyle='#ffe7ad';x.lineWidth=1.6;x.save();x.rotate(Math.PI/4+Math.PI*p);x.strokeRect(-r*.7,-r*.7,r*1.4,r*1.4);x.restore();}
 /* vệt kiếm ngang, ngắn lại để không cắt ngang trang */
 if(age<460){p=out(460);const w=20+150*p,g=x.createLinearGradient(-w,0,w,0);g.addColorStop(0,'rgba(242,193,78,0)');g.addColorStop(.5,'rgba(255,248,225,.95)');g.addColorStop(1,'rgba(242,193,78,0)');x.globalAlpha=1-p;x.fillStyle=g;x.fillRect(-w,-1,w*2,2);}
 /* tia linh khí bắn ra giữa các cánh */
 if(age<800){p=out(800);x.globalAlpha=1-p;x.fillStyle='#f2c14e';for(let i=0;i<10;i++){const t=b.rot+i*Math.PI/5,d=18+48*p;x.beginPath();x.arc(Math.cos(t)*d,Math.sin(t)*d+14*p*p,2.4*(1-p)+.5,0,7);x.fill();}}
 x.restore();
}
function draw(now){
 x.clearRect(0,0,ink.width,ink.height);
 if(!mouseOn()){drops=[];blooms=[];}
 drops=drops.filter(d=>now-d.t<1100);blooms=blooms.filter(b=>now-b.t<1200);
 for(const d of drops){
  const a=(now-d.t)/1100,r=6+a*22,fade=(1-a)*(1-a);
  const g=x.createRadialGradient(d.x,d.y,0,d.x,d.y,r),c=dark()?'190,220,230':'45,62,78';
  g.addColorStop(0,'rgba('+c+','+.2*fade+')');g.addColorStop(.7,'rgba('+c+','+.09*fade+')');g.addColorStop(1,'rgba('+c+',0)');
  x.fillStyle=g;x.beginPath();x.arc(d.x,d.y,r,0,7);x.fill();
  /* gợn nước lấp lánh */
  if(d.wave){x.strokeStyle='rgba('+(dark()?'170,240,235,':'90,170,190,')+fade*.55+')';x.lineWidth=1;x.beginPath();x.ellipse(d.x,d.y,r*1.25,r*.45,Math.sin(d.seed)*.4,0,7);x.stroke();}
  if(d.spark){const s=4*fade*(.5+.5*Math.sin(now/70+d.seed)),X=d.x+Math.cos(d.seed)*r*.8,Y=d.y+Math.sin(d.seed)*r*.5;
   x.strokeStyle='rgba(255,236,170,'+fade+')';x.lineWidth=1.3;x.beginPath();x.moveTo(X-s,Y);x.lineTo(X+s,Y);x.moveTo(X,Y-s);x.lineTo(X,Y+s);x.stroke();}
 }
 for(const b of blooms){
  const a=(now-b.t)/1200,open=1-Math.pow(1-Math.min(1,a*2.2),3);
  qi(b,now-b.t);
  x.save();x.translate(b.x,b.y);x.rotate(b.rot+a*.5);x.globalAlpha=Math.min(1,(1-a)*1.8);
  for(let i=0;i<5;i++){x.save();x.rotate(i*Math.PI*.4);petalPath(20*open);x.fillStyle='#fffdfb';x.fill();x.strokeStyle='#4a3c46';x.lineWidth=1.4;x.stroke();x.restore();}
  x.strokeStyle='#c2566f';x.lineWidth=.9;
  for(let i=0;i<7;i++){const t=i*.9,l=8*open;x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(t)*l,Math.sin(t)*l);x.stroke();x.fillStyle='#e8a33a';x.beginPath();x.arc(Math.cos(t)*l,Math.sin(t)*l,1.3,0,7);x.fill();}
  x.restore();
 }
 running=drops.length+blooms.length>0;
 if(running)requestAnimationFrame(draw);
}
let prev=null,n=0;
addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||!mouseOn())return;
 if(prev&&Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<9)return;
 prev={x:e.clientX,y:e.clientY};n++;
 drops.push({x:e.clientX,y:e.clientY+Math.sin(n)*3,t:performance.now(),seed:Math.random()*7,wave:n%3===0,spark:n%4===0});
 if(drops.length>90)drops.shift();start();
},{passive:true});
addEventListener('pointerdown',e=>{
 if(!mouseOn()||e.button!==0)return;
 blooms.push({x:e.clientX,y:e.clientY,t:performance.now(),rot:Math.random()*6});start();
},{passive:true});

/* ---------- thời tiết bên ngoài (Open-Meteo, không cần khóa) ---------- */
const [wc,w]=layer('yk-weather');
const chip=document.createElement('button');chip.type='button';chip.id='yk-chip';chip.hidden=true;document.body.append(chip);
let place={lat:10.82,lon:106.63,name:'TP.HCM'},sky2=null,bits=[],wRun=false,wLast=0;
try{place=JSON.parse(localStorage.getItem('sg-place'))||place;}catch(e){}
const KIND=(code,day)=>code>=95?['storm','⛈️','Dông']:(code>=51&&code<=67)||(code>=80&&code<=82)?['rain','🌧️','Mưa']:code>=71&&code<=86?['snow','❄️','Tuyết']:code===45||code===48?['fog','🌫️','Sương mù']:code>=2?['cloud','☁️','Nhiều mây']:day?['sun','☀️','Trời quang']:['night','🌙','Trời quang'];
async function weather(){
 try{
  const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+place.lat+'&longitude='+place.lon+'&current=temperature_2m,weather_code,is_day');
  if(!r.ok)throw Error(r.status);
  const c=(await r.json()).current,[kind,icon,label]=KIND(c.weather_code,c.is_day);
  sky2=kind;document.documentElement.dataset.weather=kind;
  chip.textContent=icon+' '+Math.round(c.temperature_2m)+'° · '+place.name;chip.title=label+'. Bấm để dùng vị trí của bạn.';chip.hidden=!user;
  const count={rain:110,storm:150,snow:70,fog:9,cloud:6,sun:14,night:60}[kind];
  bits=Array.from({length:count},()=>({x:Math.random(),y:Math.random(),v:.4+Math.random(),s:Math.random()}));
  if(!wRun){wRun=true;requestAnimationFrame(sweep);}
 }catch(e){console.warn('Chưa lấy được thời tiết:',e.message);}
}
function sweep(now){
 requestAnimationFrame(sweep);
 if(now-wLast<33)return;const k=Math.min(3,(now-wLast)/33);wLast=now;
 w.clearRect(0,0,wc.width,wc.height);chip.hidden=!user||page==='quiz';
 if(!fx()||page==='quiz'||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const W=wc.width,H=wc.height;
 for(const b of bits){
  if(sky2==='rain'||sky2==='storm'){b.y+=b.v*.028*k;b.x-=.002*k;if(b.y>1){b.y=-.05;b.x=Math.random();}w.strokeStyle=dark()?'rgba(180,215,255,.4)':'rgba(70,110,160,.35)';w.lineWidth=1.2;w.beginPath();w.moveTo(b.x*W,b.y*H);w.lineTo(b.x*W-4,b.y*H+14+b.s*10);w.stroke();}
  else if(sky2==='snow'){b.y+=b.v*.003*k;b.x+=Math.sin(now/900+b.s*9)*.0006;if(b.y>1)b.y=0;w.fillStyle='rgba(255,255,255,.85)';w.beginPath();w.arc(b.x*W,b.y*H,1.5+b.s*2.5,0,7);w.fill();}
  else if(sky2==='fog'||sky2==='cloud'){b.x+=b.v*.0006*k;if(b.x>1.3)b.x=-.3;const R=140+b.s*180,Y=(sky2==='cloud'?b.y*.35:b.y)*H,g=w.createRadialGradient(b.x*W,Y,0,b.x*W,Y,R);g.addColorStop(0,'rgba(215,220,232,.22)');g.addColorStop(1,'rgba(215,220,232,0)');w.fillStyle=g;w.fillRect(b.x*W-R,Y-R,R*2,R*2);}
  else if(sky2==='sun'){b.y-=b.v*.001*k;if(b.y<0)b.y=1;w.fillStyle='rgba(255,190,60,'+(.2+.25*Math.sin(now/500+b.s*9)**2)+')';w.beginPath();w.arc(b.x*W,b.y*H,2+b.s*3,0,7);w.fill();}
  else{w.fillStyle='rgba('+(dark()?'255,250,220,':'120,110,190,')+(.2+.6*Math.sin(now/700+b.s*20)**2)+')';w.fillRect(b.x*W,b.y*H*.5,2,2);}
 }
 if(sky2==='sun'){const g=w.createRadialGradient(W,0,0,W,0,W*.5);g.addColorStop(0,'rgba(255,200,80,.2)');g.addColorStop(1,'rgba(255,200,80,0)');w.fillStyle=g;w.fillRect(0,0,W,H);}
 /* chớp một lần, dịu, cách nhau 14 giây */
 if(sky2==='storm'){const t=now%14000;if(t<600){w.fillStyle='rgba(220,230,255,'+.16*Math.sin(t/600*Math.PI)+')';w.fillRect(0,0,W,H);}}
}
chip.onclick=()=>navigator.geolocation?.getCurrentPosition(pos=>{
 place={lat:+pos.coords.latitude.toFixed(1),lon:+pos.coords.longitude.toFixed(1),name:'Gần bạn'};
 try{localStorage.setItem('sg-place',JSON.stringify(place));}catch(e){}weather();
},()=>{chip.title='Chưa được phép lấy vị trí, đang dùng '+place.name+'.';});
weather();setInterval(weather,20*60000);
})();
