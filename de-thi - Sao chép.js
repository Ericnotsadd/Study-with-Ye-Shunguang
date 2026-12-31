/* Đề đặt sẵn trong thư mục de-thi trên GitHub, không cần đăng qua web, không tốn dung lượng Firebase.
   Nhận: tệp .zip chứa đề .txt và ảnh; hoặc cặp ten.txt + ten.zip (zip chứa ảnh); hoặc một tệp .txt.
   Nạp sau exam-upload.js. */
(()=>{
const DIR='de-thi/';
const IMAGE_FILE=/\.(png|jpe?g|webp)$/i;
let repoExams=[];const problems=[];
const warn=text=>{problems.push(text);console.warn('de-thi:',text);};

/* GitHub Pages không cho xem danh sách tệp: danh-sach.json được GitHub tự điền khi dựng trang.
   Nếu trang tắt Jekyll thì hỏi API của GitHub. */
async function listFiles(){
 let paths=null;
 try{const r=await fetch(DIR+'danh-sach.json',{cache:'no-cache'});if(r.ok)paths=await r.json();}catch(e){}
 if(!Array.isArray(paths)&&location.hostname.endsWith('.github.io')){
  const owner=location.hostname.split('.')[0],first=location.pathname.split('/')[1];
  const repo=first&&!first.includes('.')?first:location.hostname;
  try{const r=await fetch('https://api.github.com/repos/'+owner+'/'+repo+'/contents/de-thi');if(r.ok)paths=(await r.json()).filter(x=>x.type==='file').map(x=>x.path);}catch(e){}
 }
 return (Array.isArray(paths)?paths:[]).map(p=>String(p).split('/').pop()).filter(n=>/\.(txt|zip)$/i.test(n));
}
async function download(name){
 const r=await fetch(DIR+encodeURIComponent(name),{cache:'no-cache'});
 if(!r.ok)throw Error('không tải được');
 return r;
}
/* đọc zip: trả về các đề .txt và bảng mã ảnh -> ảnh */
async function openZip(name){
 if(typeof JSZip==='undefined')throw Error('không tải được thư viện đọc zip');
 const zip=await JSZip.loadAsync(await (await download(name)).arrayBuffer());
 const texts=[],images={};
 for(const x of Object.values(zip.files)){
  if(x.dir||/(^|\/)(\.|__MACOSX\/)/.test(x.name))continue;
  const base=x.name.split('/').pop();
  if(/\.txt$/i.test(base))texts.push({name:base,text:await x.async('string')});
  else if(IMAGE_FILE.test(base)){
   const ext=base.split('.').pop().toLowerCase(),code=imageCode(base);
   if(images['@'+code])warn(name+': có hai ảnh cùng mã "'+code+'"');
   images['@'+code]='data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+await x.async('base64');
  }
 }
 return {texts,images};
}
async function build(id,label,text,images){
 try{
  const exam=parseExam(text,id);
  /* mã không có trong zip thì tìm tiếp trong thư mục de-anh */
  await findRepoImages(exam,images);
  withExamImages(exam,images);
  const missing=[...new Set(exam.qs.flatMap(q=>q.missing))];
  if(missing.length)warn(label+': thiếu ảnh '+missing.join(', '));
  return {...exam,repo:true};
 }catch(e){warn(label+': '+e.message);return null;}
}
async function loadFolder(){
 const files=await listFiles();
 const stem=n=>n.normalize('NFC').toLowerCase().replace(/\.(txt|zip)$/,'');
 const zips=new Map(files.filter(n=>/\.zip$/i.test(n)).map(n=>[stem(n),n]));
 const txts=files.filter(n=>/\.txt$/i.test(n));
 const jobs=[];
 const opened=new Map();
 for(const [key,name] of zips)opened.set(key,openZip(name).catch(e=>{warn(name+': '+e.message);return null;}));
 for(const name of txts)jobs.push((async()=>{
  try{
   const zip=await opened.get(stem(name));
   return await build(DIR+name,name,await (await download(name)).text(),zip?zip.images:{});
  }catch(e){warn(name+': '+e.message);return null;}
 })());
 for(const [key,name] of zips)jobs.push((async()=>{
  const zip=await opened.get(key);if(!zip)return null;
  if(!zip.texts.length){
   if(!txts.some(t=>stem(t)===key))warn(name+': không có tệp đề .txt (trong zip hoặc cùng tên bên ngoài)');
   return null;
  }
  return Promise.all(zip.texts.map(t=>build(DIR+name+'/'+t.name,name+' › '+t.name,t.text,zip.images)));
 })());
 repoExams=(await Promise.all(jobs)).flat().filter(Boolean).sort((a,b)=>a.id.localeCompare(b.id,'vi',{numeric:true}));
 if(!repoExams.length&&!problems.length)return;
 /* giữ nguyên đề đang được chọn khi chen thêm đề mới vào danh sách */
 const current=exams[activeIndex];
 merge();
 if(current)activeIndex=exams.indexOf(current);
 if(user&&(page==='home'||page==='subject'))render();
}
/* thứ tự: đề trong exams.json, đề trong thư mục, đề đăng trên web */
function merge(){
 if(repoExams.every(e=>exams.includes(e)))return;
 const others=exams.filter(e=>!e.repo);
 exams=[...others.filter(e=>!e.cloud),...repoExams,...others.filter(e=>e.cloud)];
}
const folderRender=render;
render=function(){
 merge();
 folderRender();
 /* chỉ quản trị thấy tệp nào trong thư mục bị lỗi */
 const main=root.querySelector('.main');
 if(user===CONFIG.ADMIN&&page==='home'&&problems.length&&main)
  main.insertAdjacentHTML('beforeend','<section class="card section"><h3>Thư mục de-thi có chỗ cần sửa</h3><ul>'+problems.map(p=>'<li class="error">'+esc(p)+'</li>').join('')+'</ul></section>');
};
loadFolder();
})();
