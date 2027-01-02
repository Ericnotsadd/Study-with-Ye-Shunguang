/* Streak, mục tiêu tuần, tiến độ môn, parallax, cánh hoa, gợi ý trình chặn */
const ncMove=()=>{try{return localStorage.getItem('sg-parallax')!=='0';}catch(e){return true;}};
const ncStill=()=>!ncMove()||!document.documentElement.classList.contains('fx')||matchMedia('(prefers-reduced-motion:reduce)').matches;
const ncDay=d=>new Date(d).toLocaleDateString('sv');

function ncBars(){
 const best=bestScores(),list=subjectList();
 document.querySelectorAll('.subjects button').forEach(b=>{
  const s=list.find(x=>x.name===b.querySelector('span')?.textContent);
  if(!s||homeRows.user!==user||homeRows.state!=='ok')return;
  const done=s.exams.filter(e=>best[e.title]!==undefined).length;
  b.querySelector(':scope>i')?.remove();
  b.insertAdjacentHTML('beforeend','<i><b style="width:'+done/s.exams.length*100+'%"></b></i>');
  b.title='Đã làm '+done+'/'+s.exams.length+' đề, còn '+(s.exams.length-done);
 });
}
function ncGoal(){
 const box=root.querySelector('#home-data');if(!box||homeRows.state!=='ok')return;
 const days=new Set(homeRows.mine.map(r=>ncDay(r.date))),d=new Date();
 let streak=0;
 if(!days.has(ncDay(d)))d.setDate(d.getDate()-1);
 while(days.has(ncDay(d))){streak++;d.setDate(d.getDate()-1);}
 const monday=new Date();monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
 const week=homeRows.mine.filter(r=>new Date(r.date)>=monday).length;
 box.querySelector('.nc-goal')?.remove();
 box.insertAdjacentHTML('afterbegin','<div class="nc-goal"><strong>🔥 '+streak+' ngày liên tiếp</strong><span>Mục tiêu tuần: '+Math.min(week,5)+'/5 bài</span><progress max="5" value="'+week+'" aria-label="Mục tiêu tuần"></progress></div>');
}
/* ba lớp tách nhau khi rê chuột: núi mây 4px (ngược chiều), chữ 7px, nhân vật 12px, thêm vệt ánh kim quét chéo */
const NC_SCENE='<span class="p3-bg" aria-hidden="true"><svg viewBox="0 0 800 300" preserveAspectRatio="xMidYMax slice">'
 +'<path d="M0 300 90 190 150 230 270 110 360 220 440 160 560 260 660 150 800 250V300Z" fill="#ffe2a0" opacity=".09"/>'
 +'<path d="M0 300 140 230 220 270 340 190 470 280 590 215 800 300Z" fill="#ffe2a0" opacity=".13"/>'
 +'<g fill="none" stroke="#ffe2a0" stroke-width="2" stroke-linecap="round" opacity=".28" transform="translate(0 55)"><path d="M470 95h70c16 0 16-22 0-22-4-18-34-18-40-2-14-7-30 8-14 16M500 109h80"/><path d="M360 48h60c13 0 13-18 0-18-4-15-28-15-33-2-12-6-25 7-12 13M330 62h64"/><path d="M190 150h48c10 0 10-14 0-14-3-12-22-12-26-1-9-5-19 5-9 10"/></g>'
 +'</svg></span><span class="p3-sheen" aria-hidden="true"></span>';
function ncParallax(hero){
 hero.insertAdjacentHTML('afterbegin',NC_SCENE);
 hero.classList.add('p3');
 let frame=0,last=null;
 const apply=()=>{
  frame=0;if(!last||!hero.isConnected)return;
  const r=hero.getBoundingClientRect(),clamp=v=>Math.max(-1,Math.min(1,v));
  const x=clamp((last.x-r.left)/r.width*2-1),y=clamp((last.y-r.top)/r.height*2-1);
  hero.style.setProperty('--mx',x.toFixed(3));hero.style.setProperty('--my',y.toFixed(3));
  /* vệt sáng nằm theo vị trí chuột, độ nghiêng đổi theo góc so với tâm khung */
  hero.style.setProperty('--sheen',(50+x*38).toFixed(1)+'%');
  hero.style.setProperty('--angle',(115+y*x*22).toFixed(1)+'deg');
 };
 /* nghe cả vùng sát quanh khung để chuyển động không giật khi chuột vừa chạm viền */
 const move=e=>{
  if(!hero.isConnected){removeEventListener('pointermove',move);return;}
  if(e.pointerType!=='mouse')return;
  const r=hero.getBoundingClientRect(),m=60;
  const near=e.clientX>r.left-m&&e.clientX<r.right+m&&e.clientY>r.top-m&&e.clientY<r.bottom+m;
  if(!near||ncStill()||window.fxFull?.()===false){last=null;hero.classList.remove('p3-on');['--mx','--my'].forEach(v=>hero.style.removeProperty(v));return;}
  last={x:e.clientX,y:e.clientY};hero.classList.add('p3-on');
  if(!frame)frame=requestAnimationFrame(apply);
 };
 addEventListener('pointermove',move,{passive:true});
}
function ncDecorate(){
 const hero=root.querySelector('.hero');
 if(hero&&!hero.querySelector('.nc-petals')){
  hero.insertAdjacentHTML('beforeend','<span class="nc-petals" aria-hidden="true">'+Array.from({length:10},(_,i)=>'<i style="left:'+(55+i*4.5)+'%;animation-delay:-'+(i*1.7%9).toFixed(1)+'s"></i>').join('')+'</span>');
  ncParallax(hero);
  const p=[...hero.querySelectorAll('p')].find(x=>x.textContent.includes('Brave'));
  if(p){
   const help=document.createElement('details');help.className='nc-help';
   help.innerHTML='<summary>⚠️ Mẹo để web chạy mượt</summary><p>Tắt Brave Shields hoặc AdGuard cho riêng trang này, và bật hiệu ứng chuyển động của hệ điều hành.</p><p>⌨️ Ctrl K: tìm nhanh đề và trang. Đĩa nhạc ở góc phải: bật/tắt nhạc nền.</p><p class="nc-sound"></p>';
   p.textContent='Chúc bạn vạn sự may mắn!';p.after(help);
  }
 }
 const card=root.querySelector('.settings');
 if(card&&!card.querySelector('.nc-par')){
  const b=document.createElement('button');b.type='button';b.className='nc-par';
  const label=()=>b.textContent='Nhân vật chuyển động theo chuột: '+(ncMove()?'Bật':'Tắt');
  b.onclick=()=>{try{localStorage.setItem('sg-parallax',ncMove()?'0':'1');}catch(e){}label();};
  label();card.querySelector('[data-sound]').before(b);
 }
 ncBars();ncGoal();ncSoundPaint();
}
/* trạng thái âm thanh: ghi ở mục Mẹo và ở chú thích khi rê vào đĩa nhạc */
function ncSound(){
 const music=document.querySelector('#vinyl')?.classList.contains('on')&&window.soundLevel('music')>0;
 const sfx=document.documentElement.classList.contains('fx')&&window.soundLevel('sfx')>0;
 return 'Nhạc nền: '+(music?'đang bật':'đang tắt')+' · Hiệu ứng âm thanh: '+(sfx?'đang bật':'đang tắt');
}
function ncSoundPaint(){
 const line=document.querySelector('.nc-help .nc-sound');
 if(line){const text='🔊 '+ncSound();if(line.textContent!==text)line.textContent=text;}
}
for(const type of ['pointerover','focusin'])document.addEventListener(type,e=>{
 const disc=e.target.closest?.('#vinyl');if(disc)disc.title=ncSound()+'. Bấm để bật/tắt nhạc nền.';
});
setInterval(ncSoundPaint,1000);
const ncRender=render;render=function(){ncRender();ncDecorate();};
const ncFill=fillHome;fillHome=function(){ncFill();ncBars();ncGoal();};
ncDecorate();
