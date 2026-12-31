/* Đề đăng trên web (lưu trong Firestore) và hiển thị công thức LaTeX bằng KaTeX. */
const F_EXAM='ye_shunguang_exams';
let cloudExams=[],examStop=null,draft='',draftId='';
const EXAM_SAMPLE=String.raw`TITLE: Tên đề
SUBJECT: Toán
MINUTES: 15

[MC]
Nghiệm của phương trình $x^2 = 4$ là?
A. $x = 2$
B. $x = \pm 2$
C. $x = -2$
D. $x = \sqrt{2}$
ANSWER: B
EXPLAIN: Ta có $x = \pm\sqrt{4}$.`;

/* ---------- công thức: chỉ xử lý trang làm bài, trang kết quả và khung xem trước ---------- */
const MATH={delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false},{left:'$',right:'$',display:false}],throwOnError:false};
const mathWatch=new MutationObserver(()=>{
 if(typeof renderMathInElement!=='function')return;
 root.querySelectorAll('main.quiz,#exam-preview').forEach(el=>renderMathInElement(el,MATH));
 mathWatch.takeRecords();
});
mathWatch.observe(root,{childList:true,subtree:true});

/* ---------- tải đề ---------- */
function dropCloud(){exams=exams.filter(e=>!e.cloud);}
function watchExams(){
 if(!user){if(examStop){examStop();examStop=null;}dropCloud();cloudExams=[];return;}
 if(examStop||!fbDb()||!uidNow())return;
 examStop=fbDb().collection(F_EXAM).onSnapshot(snap=>{
  dropCloud();
  cloudExams=snap.docs.map(d=>{
   const text=d.data().text;
   try{return {...withExamImages(parseExam(text,'cloud:'+d.id),d.data().images),cloud:d.id,text,date:d.data().date};}
   catch(e){console.warn('Đề lỗi',d.id,e.message);return null;}
  }).filter(Boolean).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  if(page==='home'||page==='subject')render();
  if(page==='upload')drawExamList();
 },e=>{examStop=null;console.warn('Chưa tải được đề:',e.code||e.message);});
}

/* ---------- trang đăng đề (admin) ---------- */
function drawExamList(){
 const list=root.querySelector('#exam-list');if(!list)return;
 list.innerHTML=cloudExams.map(e=>'<li><span><strong>'+esc(e.title)+'</strong> <small>'+esc(e.subject)+' · '+e.qs.length+' câu</small></span><span><button type="button" data-edit="'+esc(e.cloud)+'">Sửa</button> <button type="button" data-del="'+esc(e.cloud)+'">Xóa</button></span></li>').join('')||'<li class="muted">Chưa có đề nào đăng trên web.</li>';
 list.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{draftId=b.dataset.edit;draft=cloudExams.find(e=>e.cloud===draftId).text;draftImages=Object.fromEntries(Object.entries(copyExamImages(cloudExams.find(e=>e.cloud===draftId).images)).filter(([k,v])=>!(typeof v==='string'&&v.startsWith(IMAGE_DIR))));render();scrollTo(0,0);});
 list.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{
  if(!confirm('Xóa đề này?'))return;
  try{await fbDb().collection(F_EXAM).doc(b.dataset.del).delete();if(draftId===b.dataset.del)draftId='';}
  catch(e){alert('Không xóa được: '+(e.code||e.message));}
 });
}
function uploadPage(box){
 box.insertAdjacentHTML('beforeend','<div class="kicker">Admin</div><h1>Đăng đề</h1><section class="card section"><label>Chọn file .txt<input type="file" accept=".txt,text/plain"></label><label>Nội dung đề (công thức đặt giữa $...$ hoặc $$...$$)<textarea id="exam-text" rows="16" spellcheck="false"></textarea></label><div class="actions"><button type="button" class="primary" id="exam-save"></button><button type="button" id="exam-new">Soạn đề mới</button></div><p id="exam-note" role="status"></p></section><h2>Xem trước</h2><section class="card section" id="exam-preview"></section><h2>Đề đã đăng</h2><section class="card section"><ul id="exam-list"></ul></section>');
 const $=s=>box.querySelector(s),area=$('#exam-text'),note=$('#exam-note'),save=$('#exam-save');
 area.value=draft||EXAM_SAMPLE;
 save.textContent=draftId?'Lưu thay đổi':'Đăng đề';
 let timer;
 const preview=()=>{
  let e;
  try{e=withExamImages(parseExam(area.value,'đề'),draftImages);}
  catch(x){$('#exam-preview').innerHTML='<p class="error">'+esc(x.message)+'</p>';return null;}
  syncImages(e);
  $('#exam-preview').innerHTML='<h3>'+esc(e.title)+'</h3><p class="muted">'+esc(e.subject)+' · '+e.minutes+' phút · '+e.qs.length+' câu · '+(e.shuffle?'có trộn câu':'không trộn')+'</p>'+e.qs.map((q,i)=>'<div class="review"><strong>Câu '+(i+1)+'</strong><p>'+esc(q.text)+'</p>'+examImageHtml(q)+(q.missing.length?'<p class="error">Chưa có ảnh: '+esc(q.missing.join(', '))+'</p>':'')+(q.options||[]).map((o,j)=>'<p>'+(j===q.correct?'✅ ':'')+String.fromCharCode(65+j)+'. '+esc(o)+'</p>').join('')+(q.statements||[]).map(s=>'<p>'+esc(s.text)+' — <b>'+(s.correct?'Đúng':'Sai')+'</b></p>').join('')+(q.type==='[SHORT]'?'<p>Đáp án: '+esc(q.answer)+'</p>':'')+(q.explain?'<small>'+esc(q.explain)+'</small>':'')+'</div>').join('');
  findRepoImages(e,draftImages).then(n=>{if(n&&box.isConnected&&area.isConnected)preview();});
  return e;
 };
 const syncImages=mountExamImages(box,()=>{note.textContent='';preview();});
 area.oninput=()=>{draft=area.value;note.textContent='';clearTimeout(timer);timer=setTimeout(preview,400);};
 $('input[type=file]').onchange=async e=>{const file=e.target.files[0];if(!file)return;area.value=await file.text();draftId='';draftImages=codedImages(draftImages);save.textContent='Đăng đề';area.oninput();};
 $('#exam-new').onclick=()=>{draft='';draftId='';draftImages={};render();};
 save.onclick=async()=>{
  if(!preview()){note.textContent='Đề còn lỗi, xem ở khung xem trước.';return;}
  save.disabled=true;
  try{
   if(!isRealAdmin())throw Error('Cần đăng nhập admin bằng mật khẩu.');
   const exam=parseExam(area.value,'đề');
   await findRepoImages(exam,draftImages,true);
   const missing=[...new Set(withExamImages(exam,draftImages).qs.flatMap(q=>q.missing))];
   if(missing.length)throw Error('Còn thiếu ảnh: '+missing.join(', '));
   /* chỉ lưu ảnh mà đề có dùng */
   const used=new Set(exam.qs.flatMap(q=>q.imageCodes.map(c=>'@'+c)));
   const images=Object.fromEntries(Object.entries(copyExamImages(draftImages)).filter(([k])=>!k.startsWith('@')||used.has(k)));
   /* ảnh trong thư mục chỉ lưu đường dẫn, không tốn dung lượng Firebase */
   used.forEach(k=>{if(!images[k])images[k]=repoFound.get(k.slice(1));});
   if(Object.keys(images).some(k=>Number(k)>exam.qs.length))throw Error('Có ảnh gắn với số câu không còn trong đề.');
   if(new TextEncoder().encode(area.value+JSON.stringify(images)).length>900000)throw Error('Đề và ảnh vượt giới hạn lưu trữ. Hãy giảm số ảnh.');
   const id=draftId||crypto.randomUUID(),old=cloudExams.find(e=>e.cloud===id);
   await fbDb().collection(F_EXAM).doc(id).set({text:area.value,images,date:old?old.date:new Date().toISOString()});
   draftId=id;save.textContent='Lưu thay đổi';note.textContent='Đã lưu. Đề đã có trong Thư viện đề.';
  }catch(x){note.textContent='Không lưu được: '+(x.code||x.message);}
  save.disabled=false;
 };
 preview();drawExamList();
}
const examRender=render;
render=function(){
 watchExams();
 cloudExams.forEach(e=>{if(!exams.includes(e))exams.push(e);});
 if(page==='upload'&&user!==CONFIG.ADMIN)page='home';
 examRender();
 const side=root.querySelector('.side');
 if(user!==CONFIG.ADMIN||!side)return;
 const b=document.createElement('button');b.textContent='Đăng đề';if(page==='upload')b.className='active';b.onclick=()=>go('upload');
 side.insertBefore(b,side.querySelector('small'));
 if(page==='upload')uploadPage(root.querySelector('.main'));
};

/* Hình theo số câu. Lưu cùng đề dưới dạng JPEG đã nén. */
let draftImages={};
const copyExamImages=images=>JSON.parse(JSON.stringify(images||{}));
const codedImages=map=>Object.fromEntries(Object.entries(map||{}).filter(([k])=>k.startsWith('@')));
/* khóa "@mã" là ảnh gắn theo tên tệp, khóa số là ảnh gắn theo số câu */
function withExamImages(exam,images){
 const map=copyExamImages(images);
 exam.images=map;
 exam.qs.forEach((q,i)=>{
  const codes=q.imageCodes||[];
  const src=c=>map['@'+c]||repoFound.get(c);
  q.images=[...(Array.isArray(map[i+1])?map[i+1]:[]),...codes.map(src).filter(Boolean)];
  q.missing=codes.filter(c=>!src(c));
 });
 return exam;
}
function examImageHtml(q){
 return (q.images||[]).filter(x=>typeof x==='string'&&(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x)||(x.startsWith(IMAGE_DIR)&&!x.includes('..')&&/\.(png|jpe?g|webp)$/i.test(x))))
  .map((x,i)=>'<figure class="exam-figure"><img src="'+(x.startsWith('data:')?x:esc(encodeURI(x)))+'" alt="Hình minh họa '+(i+1)+'" loading="lazy"></figure>').join('');
}
function examImageSize(map){return JSON.stringify(map).length;}
/* nén đến khi ảnh không vượt limit ký tự: giảm chất lượng trước, sau đó giảm kích thước */
function compressExamImage(file,limit=180000){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{
   try{
    const canvas=document.createElement('canvas');
    let data='';
    for(let side=1400;side>=700;side-=175){
     const scale=Math.min(1,side/Math.max(img.width,img.height));
     canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
     const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
     ctx.drawImage(img,0,0,canvas.width,canvas.height);
     for(const quality of [.85,.7,.55,.4]){data=canvas.toDataURL('image/jpeg',quality);if(data.length<=limit)return resolve(data);}
    }
    throw Error('Ảnh vẫn quá lớn: '+file.name);
   }catch(e){reject(e);}finally{URL.revokeObjectURL(url);}
  };
  img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Không đọc được ảnh: '+file.name));};
  img.src=url;
 });
}
const IMAGE_BUDGET=700000;
/* mở tệp .zip, chỉ lấy ảnh, bỏ tên thư mục bên trong */
async function unzipImages(files){
 const out=[];
 for(const file of files){
  if(!/\.zip$/i.test(file.name)){out.push(file);continue;}
  if(typeof JSZip==='undefined')throw Error('Không tải được thư viện đọc zip. Hãy tắt trình chặn rồi tải lại trang.');
  let zip;try{zip=await JSZip.loadAsync(file);}catch(e){throw Error('Không mở được tệp zip: '+file.name);}
  const entries=Object.values(zip.files).filter(x=>!x.dir&&/\.(png|jpe?g|webp)$/i.test(x.name)&&!/(^|\/)(\.|__MACOSX\/)/.test(x.name));
  if(!entries.length)throw Error('Tệp zip không có ảnh: '+file.name);
  if(entries.length>60)throw Error('Tệp zip có quá nhiều ảnh (tối đa 60).');
  for(const x of entries)out.push(new File([await x.async('blob')],x.name.split('/').pop()));
 }
 return out;
}
function mountExamImages(box,refresh){
 const area=box.querySelector('#exam-text'),save=box.querySelector('#exam-save');
 const panel=document.createElement('section');panel.className='exam-image-editor';
 panel.innerHTML='<h3>Ảnh của đề</h3><p class="muted">Trong đề ghi <code>IMAGE: hinh1</code> thì chọn ảnh tên <code>hinh1.png</code> (hoặc .jpg, .webp). Có thể chọn nhiều ảnh hoặc một tệp .zip. Ảnh đã để trong thư mục <code>de-anh</code> trên GitHub thì không cần chọn ở đây. <a href="mau-de.txt" download>Tải tệp đề mẫu</a></p><label>Chọn ảnh hoặc .zip<input type="file" id="exam-coded" accept="image/png,image/jpeg,image/webp,.zip,application/zip" multiple></label><details><summary>Gắn theo số câu</summary><label>Số câu<input type="number" min="1" value="1" class="exam-image-index"></label><label>Chọn ảnh<input type="file" id="exam-numbered" accept="image/png,image/jpeg,image/webp" multiple></label></details><p class="exam-image-status" role="status"></p><div class="exam-image-list"></div>';
 area.closest('label').after(panel);
 const index=panel.querySelector('.exam-image-index'),status=panel.querySelector('.exam-image-status'),list=panel.querySelector('.exam-image-list');
 let used=null;
 function draw(){
  list.innerHTML='';
  Object.keys(draftImages).sort((a,b)=>a.localeCompare(b,'vi',{numeric:true})).forEach(k=>{
   const coded=k.startsWith('@');
   (coded?[draftImages[k]]:draftImages[k]||[]).forEach((data,i)=>{
    const row=document.createElement('div');row.className='exam-image-item';
    row.innerHTML='<img alt=""><span>'+(coded?esc(k.slice(1))+(used&&!used.has(k)?' <small>(đề chưa dùng)</small>':''):'Câu '+esc(k))+'</span><button type="button">Xóa</button>';
    row.querySelector('img').src=data;
    row.querySelector('button').onclick=()=>{
     if(coded)delete draftImages[k];
     else{draftImages[k].splice(i,1);if(!draftImages[k].length)delete draftImages[k];}
     draw();refresh();
    };
    list.append(row);
   });
  });
 }
 async function add(input,put){
  let files=[...input.files];input.value='';
  if(!files.length)return;
  input.disabled=save.disabled=true;status.textContent='Đang xử lý ảnh…';
  try{
   files=await unzipImages(files);
   const next=copyExamImages(draftImages);
   /* chia phần dung lượng còn lại cho các ảnh đang chọn */
   const limit=Math.max(45000,Math.min(180000,Math.floor((IMAGE_BUDGET-examImageSize(next))/files.length)-100));
   const message=await put(next,files,limit);
   if(examImageSize(next)>IMAGE_BUDGET)throw Error('Tổng ảnh quá lớn. Hãy xóa bớt hoặc cắt nhỏ ảnh.');
   draftImages=next;status.textContent=message;draw();refresh();
  }catch(e){status.textContent=e.message;}finally{input.disabled=save.disabled=false;}
 }
 panel.querySelector('#exam-coded').onchange=e=>add(e.target,async(next,files,limit)=>{
  const seen=new Set();
  for(const f of files){
   const code=imageCode(f.name.replace(/\.[^.]+$/,''));
   if(!code||/[,;]/.test(code))throw Error('Tên ảnh không được chứa dấu phẩy hoặc chấm phẩy: '+f.name);
   if(seen.has(code))throw Error('Có hai ảnh cùng mã: '+code);
   seen.add(code);
   next['@'+code]=await compressExamImage(f,limit);
  }
  return 'Đã thêm '+files.length+' ảnh. Nhấn nút lưu để đăng.';
 });
 panel.querySelector('#exam-numbered').onchange=e=>add(e.target,async(next,files,limit)=>{
  const n=Number(index.value),exam=parseExam(area.value,'đề');
  if(!Number.isInteger(n)||n<1||n>exam.qs.length)throw Error('Số câu phải nằm trong đề hiện tại.');
  next[n]=next[n]||[];
  for(const f of files)next[n].push(await compressExamImage(f,limit));
  return 'Đã thêm ảnh. Nhấn nút lưu để đăng.';
 });
 draw();
 return exam=>{used=new Set(exam.qs.flatMap(q=>q.imageCodes.map(c=>'@'+c)));draw();};
}
