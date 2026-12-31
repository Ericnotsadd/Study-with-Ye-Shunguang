/* Xem hồ sơ: huy hiệu, lịch sử, tỉ lệ đúng, chuỗi, đường lên đỉnh. Thay trang "Xem bài làm của ai". Nạp sau van-khuy.js. */
(()=>{
const ADMIN_TITLE='Tông Sư - Người Dẫn Lối';
let picked=null,cache=null,loading=null;
/* trang này tự vẽ trong render, không cần bảng cũ */
studentsPanel=()=>{};
window.openProfile=name=>{picked=name;go('students');scrollTo(0,0);};

function load(){
 if(cache&&Date.now()-cache.at<30000)return Promise.resolve(cache);
 return loading||=(async()=>{
  /* cập nhật vị trí của chính mình trước; lỗi thì vẫn xem được */
  await yk.syncMe().catch(e=>console.warn('Chưa cập nhật được vị trí:',e.code||e.message));
  const [rows,ranks]=await Promise.all([fetchRows(true),yk.rankList().catch(()=>[]),loadAvatars().catch(()=>{})]);
  return cache={rows,ranks,at:Date.now()};
 })().finally(()=>{loading=null;});
}

function statsOf(name){
 const rows=cache.rows.filter(r=>r.name===name).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const at=cache.ranks.findIndex(r=>r.name===name),rank=cache.ranks[at]||{};
 const joined=[rank.joined,...rows.map(r=>r.date)].filter(Boolean).sort()[0];
 const subjects=Object.create(null);
 rows.forEach(r=>{(subjects[r.subject||'Khác']||=[]).push(+r.score||0);});
 /* điểm thang 10 của một bài chính là phần đúng của bài đó */
 const percent=list=>list.length?Math.round(list.reduce((s,v)=>s+v,0)/list.length*10):null;
 return {rows,position:at<0?0:at+1,total:cache.ranks.length,
  accuracy:percent(rows.map(r=>+r.score||0)),subjects:Object.entries(subjects).map(([k,v])=>[k,percent(v),v.length]),
  badge:{attempts:Math.max(rows.length,rank.attempts||0),tens:Math.max(rank.tens||0,rows.filter(r=>+r.score>=10).length),streak:rank.streak||0,days:joined?Math.max(0,Math.floor((Date.now()-Date.parse(joined))/864e5)):0}};
}

const SHOW_MAX=6;
const earned=d=>yk.BADGES.filter(([,,,value,goal])=>(value(d)||0)>=goal);
/* chỉ trưng huy hiệu thật sự đang có, theo đúng thứ tự người đó chọn */
function showcase(name,d){
 const have=earned(d),list=(Array.isArray(looks[name]?.show)?looks[name].show:[]).map(t=>have.find(b=>b[1]===t)).filter(Boolean).slice(0,SHOW_MAX);
 return list.length?'<ul class="hs-show" aria-label="Huy hiệu trưng bày">'+list.map(([icon,title,how])=>'<li title="'+esc(how)+'"><span>'+icon+'</span>'+title+'</li>').join('')+'</ul>':'';
}

/* ---------- Cài đặt → Hồ sơ: khung ảnh và tủ huy hiệu ---------- */
async function saveLook(patch){
 const before=looks[user];
 looks[user]={...before,...patch};
 try{await (await db()).collection(F_PROFILE).doc(user).set({...patch,avatar:avatars[user]||'',uid:uidNow()},{merge:true});}
 catch(e){looks[user]=before;throw e;}
}
/* giữ nền trong suốt nên lưu PNG; ảnh quá nặng thì thu nhỏ dần */
function frameFile(file){
 return new Promise((ok,fail)=>{
  const img=new Image(),url=URL.createObjectURL(file);
  img.onerror=()=>{URL.revokeObjectURL(url);fail(Error('Tệp không phải ảnh đọc được.'));};
  img.onload=()=>{
   URL.revokeObjectURL(url);
   for(const size of [240,180,140,110]){
    const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d'),k=size/Math.max(img.width,img.height);
    x.drawImage(img,(size-img.width*k)/2,(size-img.height*k)/2,img.width*k,img.height*k);
    if(x.getImageData(size/2,size/2,1,1).data[3]>40){fail(Error('Khung phải là ảnh PNG trong suốt ở giữa, nếu không sẽ che mất avatar.'));return;}
    const out=c.toDataURL('image/png');if(out.length<=90000){ok(out);return;}
   }
   fail(Error('Ảnh khung nhiều chi tiết quá, hãy chọn ảnh đơn giản hơn.'));
  };
  img.src=url;
 });
}
function lookEditor(box){
 const area=document.createElement('section');area.className='card hs-look';
 const after=box.querySelector('section.card:not(.settings)');if(!after)return;
 after.after(area);
 let note='';
 const paint=()=>{
  if(!area.isConnected)return;
  const look=looks[user]||{},d=cache&&statsOf(user).badge,have=d?earned(d):[],chosen=(Array.isArray(look.show)?look.show:[]).filter(t=>have.some(b=>b[1]===t));
  area.innerHTML='<h3>Khung ảnh</h3><div class="hs-frames">'+FRAMES.filter(f=>f[0]!=='tongsu'||user===CONFIG.ADMIN).concat(look.frameImg?[['own','Khung của tôi']]:[])
    .map(([id,label])=>'<button type="button" data-frame="'+id+'" aria-pressed="'+((look.frame||'')===id)+'">'+framed(user,{...look,frame:id})+'<span>'+label+'</span></button>').join('')+'</div>'+
   '<label>Tải khung riêng (PNG trong suốt ở giữa)<input type="file" accept="image/png,image/webp"></label>'+
   '<h3>Trưng bày huy hiệu</h3>'+(!d?'<p class="muted">Đang tải huy hiệu…</p>':have.length?'<p class="muted">Bấm để chọn hoặc bỏ, tối đa '+SHOW_MAX+'. Huy hiệu hiện theo thứ tự bạn chọn.</p><div class="hs-pick">'+have.map(([icon,title])=>{const at=chosen.indexOf(title);return '<button type="button" data-badge="'+esc(title)+'" aria-pressed="'+(at>=0)+'"><span>'+icon+'</span>'+title+(at>=0?'<b>'+(at+1)+'</b>':'')+'</button>';}).join('')+'</div>':'<p class="muted">Bạn chưa có huy hiệu nào. Làm bài đầu tiên để mở khóa.</p>')+
   '<p class="hs-note" role="status">'+esc(note)+'</p>';
  const run=async job=>{
   note='Đang lưu…';area.querySelector('.hs-note').textContent=note;
   try{await job();note='Đã lưu.';}catch(e){note='Chưa lưu được: '+(e.code==='permission-denied'?'Firestore từ chối. Cần cho phép ghi thêm khung và huy hiệu vào hồ sơ trong Rules.':e.code||e.message);}
   const old=after.querySelector('.avaf,.ava');if(old)old.outerHTML=avatar(user);
   meCard();paint();
  };
  area.querySelectorAll('[data-frame]').forEach(b=>b.onclick=()=>run(()=>saveLook({frame:b.dataset.frame})));
  area.querySelector('input').onchange=e=>{const f=e.target.files[0];if(f)run(async()=>saveLook({frame:'own',frameImg:await frameFile(f)}));};
  area.querySelectorAll('[data-badge]').forEach(b=>b.onclick=()=>{
   const t=b.dataset.badge;
   if(!chosen.includes(t)&&chosen.length>=SHOW_MAX){note='Chỉ trưng được tối đa '+SHOW_MAX+' huy hiệu, hãy bỏ bớt một cái.';paint();return;}
   run(()=>saveLook({show:chosen.includes(t)?chosen.filter(x=>x!==t):[...chosen,t]}));
  });
 };
 paint();
 load().then(paint).catch(e=>{note='Chưa tải được huy hiệu: '+(e.code||e.message);paint();});
}

function draw(box){
 const names=[...new Set([user,CONFIG.ADMIN,...STUDENTS,...cache.rows.map(r=>r.name),...cache.ranks.map(r=>r.name)])].filter(Boolean)
  .sort((a,b)=>(b===CONFIG.ADMIN)-(a===CONFIG.ADMIN)||a.localeCompare(b,'vi'));
 if(!names.includes(picked))picked=user;
 const name=picked,admin=name===CONFIG.ADMIN,s=statsOf(name),d=s.badge;
 const stat=(label,value,sub)=>'<article class="card"><span>'+label+'</span><b>'+value+'</b><small>'+sub+'</small></article>';
 const badges=yk.BADGES.map(([icon,title,how,value,goal])=>{const v=Math.max(0,value(d)||0),got=v>=goal;
  return '<article class="card yk-badge'+(got?' got':'')+'"><span>'+icon+'</span><h3>'+title+'</h3><p class="muted">'+how+'</p><small>'+(got?'Đã đạt':Math.min(v,goal)+' / '+goal)+'</small></article>';}).join('');
 const oldList=box.querySelector('.hs-list'),keep=[oldList?.scrollTop||0,oldList?.scrollLeft||0];
 box.innerHTML='<div class="students hs"><div class="card students-list hs-list">'+names.map(n=>'<button type="button" data-name="'+esc(n)+'" class="'+(n===name?'active':'')+(n===CONFIG.ADMIN?' admin':'')+'">'+avatar(n)+'<span>'+esc(n)+'</span></button>').join('')+'</div>'+
  '<div class="hs-main">'+
  '<header class="hs-card'+(admin?' admin':'')+'">'+avatar(name)+'<div><em>'+(admin?ADMIN_TITLE:'Môn đồ')+'</em><h2>'+esc(name)+'</h2>'+(admin?'<span class="hs-tag">Admin · Er!cN0tSadd</span>':'<span class="hs-tag">Học viên</span>')+'</div>'+(name===user?'<button type="button" class="hs-edit">✎ Chỉnh sửa hồ sơ</button>':'')+showcase(name,d)+'</header>'+
  '<div class="hs-stats">'+stat('🎯 Tỉ lệ đúng',s.accuracy===null?'—':s.accuracy+'%','trên '+s.rows.length+' bài đã lưu')+stat('🔥 Chuỗi streak',d.streak,'cao nhất ở Sudden Death')+stat('📝 Số bài',d.attempts,d.tens+' bài 10 điểm')+stat('⛰️ Vị trí trên núi',s.position||'—',s.position?'trong '+s.total+' người':'chưa bắt đầu leo')+'</div>'+
  (s.subjects.length?'<section class="card hs-subjects"><h3>Tỉ lệ đúng theo môn</h3>'+s.subjects.map(([k,p,n])=>'<div><span>'+esc(k)+'</span><div class="meter"><i style="width:'+p+'%"></i></div><b>'+p+'%</b><small>'+n+' bài</small></div>').join('')+'</section>':'')+
  '<section class="card hs-climb"><h3>Đường lên đỉnh</h3>'+(s.position?'':'<p class="muted">Chưa có tên trên núi. Tên sẽ hiện khi người này mở Núi Vân Khuy Sơn, Thành tích hoặc chơi Sudden Death.</p>')+'</section>'+
  '<h3 class="hs-h">Huy hiệu</h3><section class="yk-badges">'+badges+'</section>'+
  '<h3 class="hs-h">Lịch sử bài làm</h3><section class="hs-history">'+(s.rows.map(r=>'<article class="card"><div><span class="tag">'+esc(r.mode)+'</span><h4>'+esc(r.title)+'</h4><small>'+esc(r.subject||'')+' · '+esc(fmtDate(r.date))+'</small></div><b>'+esc(r.score)+'<i>/10</i></b></article>').join('')||'<p class="card">Chưa có bài làm nào.</p>')+'</section></div></div>';
 if(s.position)yk.drawMountain(box.querySelector('.hs-climb'),cache.ranks,name);
 const list=box.querySelector('.hs-list');list.scrollTop=keep[0];list.scrollLeft=keep[1];
 list.querySelectorAll('[data-name]').forEach(b=>b.onclick=()=>{picked=b.dataset.name;draw(box);});
 box.querySelector('.hs-edit')?.addEventListener('click',()=>go('profile'));
}

async function show(box){
 if(cache)draw(box);else box.textContent='Đang tải hồ sơ…';
 try{const had=cache;await load();if(box.isConnected&&cache!==had)draw(box);}
 catch(e){if(box.isConnected){box.innerHTML='<p class="error">Chưa tải được hồ sơ: '+esc(e.code||e.message)+'</p><button type="button">Thử lại</button>';box.querySelector('button').onclick=()=>show(box);}}
}

const base=render;
render=function(){
 base();
 if(!user)return;
 const menu=[...root.querySelectorAll('.side button')].find(b=>b.textContent==='Xem bài làm của ai');
 if(menu)menu.textContent='Xem hồ sơ';
 if(page!=='students')return;
 const box=root.querySelector('#online-results');if(!box)return;
 const title=root.querySelector('.main h1');if(title)title.textContent='Xem hồ sơ';
 show(box);
};

/* Cài đặt → Hồ sơ: thêm lối xem hồ sơ của chính mình */
const baseProfile=profilePage;
profilePage=function(box){
 baseProfile(box);
 const card=box.querySelector('section.card:not(.settings)');if(!card)return;
 const b=document.createElement('button');b.type='button';b.className='primary';b.textContent='Xem hồ sơ của tôi';b.onclick=()=>openProfile(user);card.append(b);
 lookEditor(box);
};

if(user&&page!=='quiz')render();
})();
