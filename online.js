async function onlineCall(action,result){
  const url=window.SHUNGUANG_SHEETS_URL;
  if(!url)throw Error('Chưa cấu hình URL Apps Script.');
  const res=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,result})});
  const data=await res.json();
  if(!data.ok)throw Error(data.error||'Không lưu được kết quả.');
  return data;
}
const pendingKey='sg-online-pending';
function pending(){try{return JSON.parse(localStorage.getItem(pendingKey)||'[]')}catch{return []}}
async function syncPending(){
  for(const r of pending()){
    await onlineCall('save',r);
    localStorage.setItem(pendingKey,JSON.stringify(pending().filter(x=>x.id!==r.id)));
  }
}
function queueResult(r){
  localStorage.setItem(pendingKey,JSON.stringify([...pending(),r]));
  return syncPending();
}
async function onlineHistory(all=false){
  const el=document.querySelector('#online-results');if(!el)return;
  el.textContent='Đang tải kết quả…';
  try{
    await syncPending();
    const rows=(await onlineCall('list')).rows;
    if(!el.isConnected)return;
    const selected=all?rows:rows.filter(r=>r.name===user);
    if(all){
      const names=new Set(rows.map(r=>r.name)).size;
      const avg=rows.length?(rows.reduce((s,r)=>s+Number(r.score),0)/rows.length).toFixed(2):'—';
      el.innerHTML='<div class="grid"><div class="card">Lượt làm <h2>'+rows.length+'</h2></div><div class="card">Thí sinh <h2>'+names+'</h2></div><div class="card">Điểm trung bình <h2>'+avg+'</h2></div></div><section class="section">'+resultCards(selected)+'</section>';
    }else el.innerHTML=resultCards(selected);
  }catch(e){el.innerHTML='<p class="error">'+esc(e.message)+'</p><button onclick="onlineHistory('+all+')">Thử lại</button>';}
}
function resultCards(rows){
  return rows.slice().reverse().map(r=>'<article class="card"><span class="tag">'+esc(r.mode)+'</span><h3>'+esc(r.title)+'</h3><p>'+esc(r.name)+' · '+esc(r.subject)+' · '+esc(r.score)+'/10</p><small>'+esc(r.date)+' · Sự kiện giám sát: '+esc(r.events)+'</small></article>').join('')||'<div class="card">Chưa có kết quả.</div>';
}