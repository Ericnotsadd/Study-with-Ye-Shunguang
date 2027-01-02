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
function ncDecorate(){
 const hero=root.querySelector('.hero');
 if(hero&&!hero.querySelector('.nc-petals')){
  hero.insertAdjacentHTML('beforeend','<span class="nc-petals" aria-hidden="true">'+Array.from({length:10},(_,i)=>'<i style="left:'+(55+i*4.5)+'%;animation-delay:-'+(i*1.7%9).toFixed(1)+'s"></i>').join('')+'</span>');
  hero.onpointermove=e=>{
   if(e.pointerType!=='mouse'||ncStill())return;
   const r=hero.getBoundingClientRect();
   hero.style.setProperty('--px',((e.clientX-r.left)/r.width-.5)*12+'px');
   hero.style.setProperty('--py',((e.clientY-r.top)/r.height-.5)*8+'px');
  };
  hero.onpointerleave=()=>{hero.style.removeProperty('--px');hero.style.removeProperty('--py');};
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
