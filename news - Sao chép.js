/* Thông báo: admin đăng, bảng tin hiện ở trang chủ */
const F_NEWS='ye_shunguang_news';
async function getNews(){const s=await (await db()).collection(F_NEWS).orderBy('date','desc').limit(10).get();return s.docs.map(d=>({id:d.id,...d.data()}));}
const newsItem=(n,del)=>'<li><h3>'+esc(n.title)+'</h3><small>'+esc(new Date(n.date).toLocaleString('vi-VN',{dateStyle:'medium',timeStyle:'short'}))+'</small><p class="pre">'+esc(n.body)+'</p>'+(del?'<button type="button" data-n="'+esc(n.id)+'">Xóa thông báo</button>':'')+'</li>';

async function fillBoard(box,admin){
 const list=box.querySelector('ul');
 try{const items=await getNews();
  list.innerHTML=items.map(n=>newsItem(n,admin)).join('')||'<li class="muted">Chưa có thông báo nào.</li>';
  list.querySelectorAll('[data-n]').forEach(b=>b.onclick=async()=>{if(!confirm('Xóa thông báo này?'))return;try{await (await db()).collection(F_NEWS).doc(b.dataset.n).delete();fillBoard(box,admin);}catch(err){fail(list,err);}});
 }catch(err){list.innerHTML='<li class="error">Chưa tải được bảng tin ('+esc(err.code||err.message)+').</li>';}
}

function adminNews(main){
 main.innerHTML='<h1>Thông báo</h1><form class="card"><label>Tiêu đề<input maxlength="100" required></label><label>Nội dung<textarea rows="4" maxlength="2000" required></textarea></label><button class="primary">Đăng thông báo</button><p class="error"></p></form><div class="board"><h2>Đã đăng</h2><ul></ul></div>';
 const form=main.querySelector('form'),board=main.querySelector('.board'),note=form.querySelector('.error');
 form.onsubmit=async e=>{e.preventDefault();
  const title=form.querySelector('input').value.trim(),body=form.querySelector('textarea').value.trim();if(!title||!body)return;
  const btn=form.querySelector('button');btn.disabled=true;note.textContent='';
  try{const d=await db();if(!isRealAdmin())throw Error('Cần đăng nhập admin bằng mật khẩu. Hãy đổi tên rồi đăng nhập lại.');
   await d.collection(F_NEWS).add({title,body,uid:uidNow(),date:new Date().toISOString()});notify(title+' '+body,'news');form.reset();fillBoard(board,true);
  }catch(err){note.textContent='Không đăng được: '+(err.code||err.message);}
  btn.disabled=false;
 };
 fillBoard(board,true);
}

const forumRender=render;
render=function(){
 if(page==='news'&&(user!==CONFIG.ADMIN))page='home';
 if(page==='news'&&root.querySelector('[data-page="news"]'))return;
 forumRender();
 const side=root.querySelector('.side');if(!side)return;
 if(user===CONFIG.ADMIN){const b=document.createElement('button');b.textContent='Thông báo';if(page==='news')b.className='active';b.onclick=()=>go('news');side.insertBefore(b,side.querySelector('small'));}
 const main=root.querySelector('.main');
 if(page==='news'){main.dataset.page='news';adminNews(main);}
 if(page==='home'){const board=document.createElement('section');board.className='board section';board.innerHTML='<h2>Bảng tin</h2><ul><li class="muted">Đang tải…</li></ul>';main.querySelector('.hero')?.after(board);fillBoard(board,false);}
};

/* màu riêng cho từng mục menu, đánh dấu Thống kê lớp, co tên cho vừa nền đen */
const MENU_COLORS={'Thư viện đề':'#b3162f','Lịch sử bài làm':'#c2364a','Thống kê lớp':'#a97f2a','Ai đã làm bài':'#b8923d','Xem bài làm của ai':'#8c6b2f','Diễn đàn':'#8e2f55','Cài đặt':'#76486a','Thông báo':'#a3293f'};
function fitTitle(){
 const h=document.querySelector('.hero h1');if(!h)return;
 h.style.fontSize='';let size=parseFloat(getComputedStyle(h).fontSize);
 while(h.scrollWidth>h.clientWidth&&size>18)h.style.fontSize=(size-=1)+'px';
}
const newsRender=render;
render=function(){
 newsRender();
 root.querySelectorAll('.side button').forEach(b=>{const label=b.textContent;
  if(MENU_COLORS[label])b.style.setProperty('--c',MENU_COLORS[label]);
  if(label==='Thống kê lớp')b.classList.toggle('active',page==='stats');
 });
 fitTitle();
};
addEventListener('resize',fitTitle);
document.fonts?.ready.then(fitTitle);

/* chế độ sáng / tối, nhớ trên từng máy */
const themeBtn=document.createElement('button');
themeBtn.type='button';themeBtn.id='theme-toggle';
function setTheme(t){
 document.documentElement.dataset.theme=t;
 themeBtn.textContent=t==='dark'?'☀️ Sáng':'🌙 Tối';
 try{localStorage.setItem('sg-theme',t);}catch(e){}
}
themeBtn.onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
let savedTheme='light';try{savedTheme=localStorage.getItem('sg-theme')||'light';}catch(e){}
setTheme(savedTheme);document.body.append(themeBtn);
