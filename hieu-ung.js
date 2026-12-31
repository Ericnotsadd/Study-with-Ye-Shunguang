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
/* chữ hiện từng tiếng, câu sau nối tiếp câu trước */
let spoken=0;
const say=(line,from)=>'<span>'+line.split(' ').map(word=>'<em style="animation-delay:'+(from+spoken++*.45).toFixed(2)+'s">'+word+'</em>').join(' ')+'</span>';
const words=say('Ta tin vào ngươi....',2.4);
pearl.innerHTML='<div class="yk-orb"><i></i><img src="assets/ngoc.png" alt=""><b></b></div><u></u><u></u><u></u><u></u><u></u><p>'+words+say('Tông môn cần ngươi...',3.4)+'</p>';
document.body.append(pearl);
const motes=Array.from({length:90},()=>({x:Math.random(),y:Math.random(),s:1+Math.random()*2.5,v:.3+Math.random()}));
let p=0,rushing=false,last=0;
function setRate(r){document.getAnimations?.().forEach(a=>{if(!pearl.contains(a.effect?.target)&&a.playbackRate!==r)a.updatePlaybackRate?.(r);});}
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
 /* ngọc chỉ hiện khi sắp hết giờ: còn 5 phút, đề ngắn thì còn một phần ba thời gian */
 pearl.hidden=active.end-Date.now()>Math.min(300000,active.exam.minutes*20000);pearl.style.setProperty('--p',p.toFixed(3));pearl.style.setProperty('--spin',(8-7*p).toFixed(2)+'s');
 setRate(fx()?1+p*p*3:1);
 if(!rushing){rushing=true;last=performance.now();requestAnimationFrame(rush);}
},500);

/* Cài đặt: xem thử cảnh ngọc hiện ra mà không phải chờ gần hết giờ */
let previewTimer=null;
function previewPearl(){
 clearTimeout(previewTimer);
 pearl.style.setProperty('--p','.85');pearl.style.setProperty('--spin','2.5s');
 /* ẩn rồi hiện lại để hiệu ứng chạy từ đầu */
 pearl.hidden=true;void pearl.offsetWidth;pearl.hidden=false;
 previewTimer=setTimeout(()=>{if(page!=='quiz')pearl.hidden=true;},11000);
}
const pearlProfile=profilePage;
profilePage=function(box){
 pearlProfile(box);
 const card=box.querySelector('.settings');if(!card)return;
 const b=document.createElement('button');b.type='button';b.className='yk-try';b.textContent='🔮 Xem thử quả cầu thời gian';b.onclick=previewPearl;
 card.querySelector('[data-sound]').before(b);
};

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

/* ---------- thời tiết bên ngoài (Open-Meteo, không cần khóa) và đồng hồ ở trang chủ ---------- */
const [wc,w]=layer('yk-weather');
const chip=document.createElement('button');chip.type='button';chip.id='yk-chip';chip.hidden=true;document.body.append(chip);
let place={lat:10.82,lon:106.63,name:'TP.HCM'},sky2=null,info=null,wind=0,bits=[],bolt=null,star=null,wLast=0;
try{place=JSON.parse(localStorage.getItem('sg-place'))||place;}catch(e){}
const KIND=(code,day)=>code>=95?['storm','⛈️','Dông']:(code>=51&&code<=67)||(code>=80&&code<=82)?['rain','🌧️','Mưa']:code>=71&&code<=86?['snow','❄️','Tuyết']:code===45||code===48?['fog','🌫️','Sương mù']:code>=2?['cloud','☁️','Nhiều mây']:day?['sun','☀️','Trời quang']:['night','🌙','Đêm quang'];
const still=matchMedia('(prefers-reduced-motion:reduce)');
/* hình mềm vẽ sẵn một lần: đốm sáng và đám mây */
function puff(w0,h0,color,blobs){const c=document.createElement('canvas');c.width=w0;c.height=h0;const g=c.getContext('2d');
 blobs.forEach(([px,py,r])=>{const s=g.createRadialGradient(px*w0,py*h0,0,px*w0,py*h0,r*h0);s.addColorStop(0,'rgba('+color+',.9)');s.addColorStop(.55,'rgba('+color+',.45)');s.addColorStop(1,'rgba('+color+',0)');g.fillStyle=s;g.fillRect(0,0,w0,h0);});return c;}
const SHAPE=[[.3,.62,.34],[.45,.45,.42],[.6,.55,.38],[.73,.66,.27],[.2,.7,.22],[.52,.68,.3]];
const cloudDay=puff(420,200,'150,165,195',SHAPE),cloudNight=puff(420,200,'200,210,235',SHAPE),dot=puff(64,64,'255,255,255',[[.5,.5,.5]]),warm=puff(64,64,'255,196,80',[[.5,.5,.5]]);
function seed(){
 const small=innerWidth<760,n={rain:80,storm:110,snow:60,fog:6,cloud:5,sun:10,night:60}[sky2]||0;
 bits=Array.from({length:Math.round(n*(small?.55:1))},(_,i)=>({x:Math.random(),y:Math.random(),v:.4+Math.random(),s:Math.random(),z:i%3}));
}
async function weather(){
 try{
  const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+place.lat+'&longitude='+place.lon+'&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m');
  if(!r.ok)throw Error(r.status);
  const c=(await r.json()).current,[kind,icon,label]=KIND(c.weather_code,c.is_day);
  info={icon,label,temp:Math.round(c.temperature_2m),feel:Math.round(c.apparent_temperature),wet:c.relative_humidity_2m,wind:Math.round(c.wind_speed_10m)};
  wind=Math.min(1,(c.wind_speed_10m||0)/40);
  if(kind!==sky2){sky2=kind;seed();}
  document.documentElement.dataset.weather=kind;
  chip.textContent=icon+' '+info.temp+'° · '+place.name;chip.title=label+'. Bấm để dùng vị trí của bạn.';
  paintWeather();
 }catch(e){console.warn('Chưa lấy được thời tiết:',e.message);}
}
function locate(){
 navigator.geolocation?.getCurrentPosition(pos=>{
  place={lat:+pos.coords.latitude.toFixed(1),lon:+pos.coords.longitude.toFixed(1),name:'Gần bạn'};
  try{localStorage.setItem('sg-place',JSON.stringify(place));}catch(e){}weather();
 },()=>{chip.title='Chưa được phép lấy vị trí, đang dùng '+place.name+'.';const n=root.querySelector('.yk-now-place');if(n)n.textContent='Chưa được phép lấy vị trí';});
}
chip.onclick=locate;

/* thẻ giờ ngày ngay dưới phần chào ở trang chủ */
function paintWeather(){
 const box=root.querySelector('.yk-now-sky');if(!box)return;
 box.innerHTML=info?'<span class="yk-now-icon" aria-hidden="true">'+info.icon+'</span><div><strong>'+info.temp+'°C · '+info.label+'</strong><small>Cảm giác '+info.feel+'° · Ẩm '+info.wet+'% · Gió '+info.wind+' km/h</small><button type="button" class="yk-now-place" title="Dùng vị trí của bạn">📍 '+esc(place.name)+'</button></div>':'<small>Đang xem trời…</small>';
 box.querySelector('button')?.addEventListener('click',locate);
}
function paintClock(){
 const card=root.querySelector('#yk-now');if(!card)return;
 const d=new Date(),h=d.getHours(),two=n=>String(n).padStart(2,'0');
 card.querySelector('.yk-now-hello').textContent=h<5?'Khuya rồi, nhớ nghỉ ngơi':h<11?'Chào buổi sáng':h<13?'Chào buổi trưa':h<18?'Chào buổi chiều':'Chào buổi tối';
 card.querySelector('time').innerHTML=two(h)+':'+two(d.getMinutes())+'<i>'+two(d.getSeconds())+'</i>';
 card.querySelector('.yk-now-date').textContent=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'][d.getDay()]+', ngày '+d.getDate()+' tháng '+(d.getMonth()+1)+' năm '+d.getFullYear();
}
function mountClock(){
 const hero=page==='home'&&user&&root.querySelector('.hero');
 if(!hero||root.querySelector('#yk-now'))return;
 hero.insertAdjacentHTML('afterend','<div id="yk-now" class="card"><div><small class="yk-now-hello"></small><time></time><span class="yk-now-date"></span></div><div class="yk-now-sky"></div></div>');
 paintClock();paintWeather();
}
const clockRender=render;
render=function(){clockRender();mountClock();};
mountClock();setInterval(paintClock,1000);

/* ---------- vẽ trời ---------- */
function lightning(W,H){
 const main=[[W*(.15+Math.random()*.7),0]];
 while(main.at(-1)[1]<H*.62){const [px,py]=main.at(-1);main.push([px+(Math.random()-.5)*90,py+25+Math.random()*45]);}
 const k=2+(Math.random()*(main.length-4)|0),fork=[main[k]];
 const side=Math.random()<.5?-1:1;for(let i=0;i<4;i++){const [px,py]=fork.at(-1);fork.push([px+side*(20+Math.random()*40),py+20+Math.random()*30]);}
 return [main,fork];
}
function paintSky(now,k){
 const W=wc.width,H=wc.height,night=dark();
 if(sky2==='rain'||sky2==='storm'){
  const lean=.12+wind*.45;w.lineCap='round';
  for(const b of bits){const depth=[.55,.8,1.15][b.z];
   b.y+=(.012+b.v*.007)*depth*k;b.x-=(.012+b.v*.007)*depth*lean*H/W*k;if(b.x<0)b.x+=1;
   const px=b.x*W,py=b.y*H,len=(12+b.s*14)*depth;
   w.strokeStyle=(night?'rgba(190,220,255,':'rgba(60,100,155,')+(.18+b.z*.13)+')';w.lineWidth=.7+b.z*.45;w.beginPath();w.moveTo(px,py);w.lineTo(px-len*lean,py+len);w.stroke();
   /* giọt gần chạm đáy thì tóe thành vòng nước */
   if(b.y>.97+b.s*.03){if(b.z===2)b.splash={x:px,t:now};b.y=-.05;b.x=Math.random();}
   if(b.splash){const a=(now-b.splash.t)/320;if(a>=1)b.splash=null;else{w.strokeStyle=(night?'rgba(200,225,255,':'rgba(60,100,155,')+(1-a)*.5+')';w.lineWidth=1;w.beginPath();w.ellipse(b.splash.x,H-6,2+a*14,1+a*4,0,Math.PI,0);w.stroke();}}
  }
 }
 if(sky2==='storm'){
  if(!bolt||now-bolt.t>bolt.gap)bolt={t:now,gap:18000+Math.random()*14000,paths:lightning(W,H)};
  const age=now-bolt.t;
  if(age<520){const a=age<90?age/90:1-(age-90)/430;
   w.fillStyle='rgba(205,218,255,'+a*.06+')';w.fillRect(0,0,W,H);
   w.save();w.shadowColor='#8fb4ff';w.shadowBlur=10;w.strokeStyle='rgba('+(night?'240,245,255,':'105,125,220,')+a*.9+')';
   bolt.paths.forEach((p,i)=>{w.lineWidth=i?1.4:3;w.beginPath();p.forEach(([px,py],j)=>j?w.lineTo(px,py):w.moveTo(px,py));w.stroke();});w.restore();}
 }
 if(sky2==='snow'){
  for(const b of bits){const r=2+b.z*1.8+b.s*1.5;
   b.y+=(.0012+b.z*.0011)*b.v*k;b.x+=(Math.sin(now/1100+b.s*9)*.0006-wind*.001)*k;if(b.y>1.02){b.y=-.02;b.x=Math.random();}if(b.x<0)b.x+=1;
   w.globalAlpha=.45+b.z*.25;
   if(!night){w.fillStyle='#9fb6d6';w.beginPath();w.arc(b.x*W,b.y*H,r*.8,0,7);w.fill();}
   w.drawImage(dot,b.x*W-r*1.5,b.y*H-r*1.5,r*3,r*3);}
  w.globalAlpha=1;
 }
 if(sky2==='cloud'||sky2==='storm'||sky2==='rain'){
  const img=night?cloudNight:cloudDay,list=sky2==='cloud'?bits:[0,1,2,3].map(i=>({x:i/3,y:i%2*.3,v:1,s:i/4,z:2}));
  list.forEach((b,i)=>{const size=(.7+b.s*.8)*Math.min(520,W*.55),x0=(((b.x*1.5+now*(.000006+b.z*.000004)*(1+wind*2))%1.5)-.25)*W;
   w.globalAlpha=sky2==='cloud'?.3+b.z*.08:.38;w.drawImage(img,x0-size/2,(b.y*.26-.09)*H+(i%2)*14,size,size*.48);});
  w.globalAlpha=1;
 }
 if(sky2==='fog'){
  const img=night?cloudNight:cloudDay;
  bits.forEach((b,i)=>{const size=W*(.6+b.s*.5),x0=(((b.x*1.8+now*(i%2?.00001:-.000007))%1.8+1.8)%1.8-.4)*W;
   w.globalAlpha=.2+.1*Math.sin(now/2600+i);w.drawImage(img,x0-size/2,H*(.28+b.y*.62),size,size*.3);});
  w.globalAlpha=1;
 }
 if(sky2==='sun'){
  const sx0=W*.94,sy=-20,g=w.createRadialGradient(sx0,sy,0,sx0,sy,Math.max(W,H)*.6);g.addColorStop(0,'rgba(255,214,110,.22)');g.addColorStop(.25,'rgba(255,190,70,.08)');g.addColorStop(1,'rgba(255,190,70,0)');w.fillStyle=g;w.fillRect(0,0,W,H);
  w.save();w.translate(sx0,sy);
  for(let i=0;i<5;i++){const a=Math.PI*.55+i*.34+Math.sin(now/4200+i*2)*.05,far=Math.max(W,H),beam=w.createLinearGradient(0,0,Math.cos(a)*far,Math.sin(a)*far);
   beam.addColorStop(0,'rgba(255,208,100,'+(.065+.025*Math.sin(now/3200+i*1.7))+')');beam.addColorStop(1,'rgba(255,208,100,0)');w.fillStyle=beam;w.beginPath();w.moveTo(0,0);w.arc(0,0,far,a,a+.07);w.fill();}
  w.restore();
  for(const b of bits){b.y-=b.v*.0004*k;if(b.y<-.02)b.y=1.02;const r=3+b.s*5;w.globalAlpha=.2+.25*Math.sin(now/1600+b.s*19)**2;w.drawImage(warm,(b.x+Math.sin(now/2400+b.s*9)*.015)*W-r,b.y*H-r,r*2,r*2);}
  w.globalAlpha=1;
 }
 if(sky2==='night'){
  const mx=W*.9,my=H*.14,halo=w.createRadialGradient(mx,my,10,mx,my,130);halo.addColorStop(0,'rgba(190,200,255,.35)');halo.addColorStop(1,'rgba(190,200,255,0)');w.fillStyle=halo;w.fillRect(mx-130,my-130,260,260);
  w.fillStyle=night?'#fdf6d8':'#b9b2e6';w.beginPath();w.arc(mx,my,24,Math.PI*.35,Math.PI*1.65);w.quadraticCurveTo(mx-6,my,mx+24*Math.cos(Math.PI*.35),my+24*Math.sin(Math.PI*.35));w.fill();
  for(const b of bits){const a=.2+.7*Math.sin(now/(600+b.z*300)+b.s*20)**2,r=.8+b.z*.6;w.fillStyle='rgba('+(night?'255,250,225,':'105,95,180,')+a+')';w.beginPath();w.arc(b.x*W,b.y*H*.65,r,0,7);w.fill();
   if(b.s>.93){w.fillRect(b.x*W-r*4,b.y*H*.65-.5,r*8,1);w.fillRect(b.x*W-.5,b.y*H*.65-r*4,1,r*8);}}
  if(!star||now-star.t>star.gap)star={t:now,gap:14000+Math.random()*12000,x:.15+Math.random()*.6,y:.05+Math.random()*.25};
  const p=(now-star.t)/900;
  if(p<1){const x1=star.x*W+p*260,y1=star.y*H+p*120,g=w.createLinearGradient(x1-110,y1-50,x1,y1);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,(night?'rgba(255,255,255,':'rgba(110,100,200,')+Math.sin(p*Math.PI)+')');w.strokeStyle=g;w.lineWidth=2;w.beginPath();w.moveTo(x1-110,y1-50);w.lineTo(x1,y1);w.stroke();}
 }
}
function sweep(now){
 requestAnimationFrame(sweep);
 if(now-wLast<30)return;const k=Math.min(3,(now-wLast)/33);wLast=now;
 w.clearRect(0,0,wc.width,wc.height);
 chip.hidden=!user||!info||page==='quiz'||page==='home';
 if(sky2&&user&&fx()&&page!=='quiz'&&!still.matches&&!document.hidden)paintSky(now,k);
}
requestAnimationFrame(sweep);
weather();setInterval(weather,20*60000);
})();
