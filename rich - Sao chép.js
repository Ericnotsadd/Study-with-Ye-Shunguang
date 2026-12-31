/* Chữ trong diễn đàn, thông báo, chat: link, tô @tag, định dạng; ghim bài; cửa sổ soạn bài */
const F_PIN='ye_shunguang_pins';
/* luôn escape trước, chỉ tự thêm thẻ của mình; link chỉ nhận http và https */
function richInline(line){
 return line.split(/(https?:\/\/[^\s<>"']+)/g).map((part,i)=>{
  if(i%2){const tail=part.match(/[.,;:!?)\]*]*$/)[0],url=part.slice(0,part.length-tail.length);
   return '<a class="rt-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(url)+'</a>'+esc(tail);}
  return esc(part).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*\s][^*]*)\*/g,'<em>$1</em>').replace(/@([\p{L}\p{N}_]+)/gu,'<mark class="rt-tag">@$1</mark>');
 }).join('');
}
function richText(text){
 const mine=user?nrm(user).replace(/ /g,''):'';
 return String(text).split('\n').map(line=>{
  const tags=[...line.matchAll(/@([\p{L}\p{N}_]+)/gu)].map(m=>nrm(m[1]));
  const kind=line.startsWith('## ')?'rt-head':line.startsWith('- ')?'rt-item':'';
  const mark=tags.length?(tags.includes(mine)||tags.includes('everyone')?' rt-me':' rt-has'):'';
  return '<span class="rt-line '+kind+mark+'">'+(richInline(kind?line.slice(kind==='rt-head'?3:2):line)||'<br>')+'</span>';
 }).join('');
}
/* mọi đoạn p.pre được vẽ ra (bài đăng, bình luận, chat, bảng tin) đều qua đây */
function enrich(){document.querySelectorAll('p.pre:not([data-rich])').forEach(p=>{p.dataset.rich='1';p.innerHTML=richText(p.textContent);});}
new MutationObserver(enrich).observe(document.body,{childList:true,subtree:true});enrich();

async function getPins(){
 try{return (await (await db()).collection(F_PIN).get()).docs.map(d=>d.id);}
 catch(e){console.warn('Chưa đọc được bài ghim:',e.code||e.message);return [];}
}
async function setPin(id,on){const ref=(await db()).collection(F_PIN).doc(id);await (on?ref.set({date:new Date().toISOString()}):ref.delete());}

let postDraft={text:'',files:[]};
function openComposer(done){
 if(document.querySelector('#composer'))return;
 const box=document.createElement('div');box.id='composer';
 box.innerHTML='<form class="card" role="dialog" aria-modal="true" aria-label="Soạn bài đăng"><header><h3>Soạn bài đăng</h3><button type="button" data-close aria-label="Đóng">✕</button></header>'+
 '<div class="rt-tools"><button type="button" data-w="**" title="In đậm (Ctrl+B)"><b>B</b></button><button type="button" data-w="*" title="In nghiêng (Ctrl+I)"><i>I</i></button><button type="button" data-l="## ">Tiêu đề</button><button type="button" data-l="- ">• Danh sách</button><button type="button" data-i="https://">🔗 Link</button><button type="button" data-i="@">@ Gắn thẻ</button></div>'+
 '<label>Nội dung<textarea rows="8" maxlength="2000" placeholder="Hãy đăng chúc mừng năm mới nếu có thể!"></textarea></label><small data-count></small>'+
 '<div class="rt-preview"><small>Xem trước</small><div></div></div>'+
 '<label>Thêm ảnh (tối đa '+MAX_IMAGES+')<input type="file" accept="image/*" multiple></label><div class="rt-thumbs"></div>'+
 '<p class="error"></p><div class="actions"><button type="button" data-close>Để sau</button><button class="primary">Đăng bài</button></div><small>Bài đăng được giữ '+POST_DAYS+' ngày (trừ bài ghim).</small></form>';
 document.body.append(box);
 const form=box.querySelector('form'),area=box.querySelector('textarea'),note=box.querySelector('.error'),send=box.querySelector('.primary'),thumbs=box.querySelector('.rt-thumbs'),urls=[];
 area.value=postDraft.text;
 const update=()=>{postDraft.text=area.value;box.querySelector('[data-count]').textContent=area.value.length+' / 2000';box.querySelector('.rt-preview>div').innerHTML=richText(area.value);};
 const pictures=()=>{urls.splice(0).forEach(u=>URL.revokeObjectURL(u));
  thumbs.innerHTML=postDraft.files.map((f,i)=>{const u=URL.createObjectURL(f);urls.push(u);return '<figure><img src="'+u+'" alt=""><button type="button" data-rm="'+i+'" aria-label="Bỏ ảnh">✕</button></figure>';}).join('');
  thumbs.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{postDraft.files.splice(+b.dataset.rm,1);pictures();});};
 const close=()=>{urls.forEach(u=>URL.revokeObjectURL(u));document.querySelector('#tag-tips')?.remove();box.remove();};
 const change=(text,from,to)=>{if(area.value.length-(to-from)+text.length>2000)return;area.setRangeText(text,from,to,'end');area.focus();area.dispatchEvent(new Event('input',{bubbles:true}));};
 box.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
 box.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{const a=area.selectionStart,z=area.selectionEnd,w=b.dataset.w;change(w+(area.value.slice(a,z)||'chữ')+w,a,z);});
 box.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{const at=area.value.lastIndexOf('\n',area.selectionStart-1)+1;change(b.dataset.l,area.selectionStart?at:0,area.selectionStart?at:0);});
 box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>change((/\S$/.test(area.value.slice(0,area.selectionStart))?' ':'')+b.dataset.i,area.selectionStart,area.selectionEnd));
 area.oninput=update;
 area.onkeydown=e=>{const key=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&(key==='b'||key==='i')){e.preventDefault();box.querySelector(key==='b'?'[data-w="**"]':'[data-w="*"]').click();}else if((e.ctrlKey||e.metaKey)&&key==='enter')form.requestSubmit();};
 box.onkeydown=e=>{if(e.key==='Escape')close();};
 box.querySelector('input[type=file]').onchange=e=>{const all=[...postDraft.files,...e.target.files];note.textContent=all.length>MAX_IMAGES?'Chỉ giữ '+MAX_IMAGES+' ảnh đầu tiên.':'';postDraft.files=all.slice(0,MAX_IMAGES);e.target.value='';pictures();};
 form.onsubmit=async e=>{e.preventDefault();
  const text=area.value.trim();if(!text&&!postDraft.files.length){note.textContent='Hãy viết gì đó hoặc thêm ảnh.';return;}
  if(send.disabled)return;send.disabled=true;note.textContent='Đang đăng…';
  try{const images=[];for(const f of postDraft.files)images.push(await shrink(f,1100,200000));
   await (await db()).collection(F_POST).add({name:user,uid:uidNow(),text,images,date:new Date().toISOString()});
   notify(text,'post');postDraft={text:'',files:[]};close();done();
  }catch(err){note.textContent='Không đăng được: '+(err.code||err.message);send.disabled=false;}
 };
 update();pictures();area.focus();
}
