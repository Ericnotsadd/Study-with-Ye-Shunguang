async function main(){
const http=require('http'), fs=require('fs'), path=require('path'), crypto=require('crypto');
const root=__dirname, dbfile=path.join(root,'study-data.json');
const kind=process.env.STUDY_STORAGE||'json';
if(!['json','sqlite','postgres'].includes(kind))throw Error('STUDY_STORAGE không hợp lệ');
const store=kind==='sqlite'?new (require('./storage.cjs').SqliteStore)(path.resolve(process.env.STUDY_DB_PATH||path.join(root,'study.sqlite'))):kind==='postgres'?await require('./postgres-store.cjs').PostgresStore.open(process.env.DATABASE_URL):null;
let db={exams:[]};if(store)db.exams=await store.read('exams');else try{db=JSON.parse(fs.readFileSync(dbfile,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
const grading=require('./grading.js');
const roomfile=path.join(root,'study-rooms.json');
let savedRooms=[];if(store)savedRooms=await store.read('rooms');else try{savedRooms=JSON.parse(fs.readFileSync(roomfile,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
const rooms=new Map(savedRooms.map(r=>[r.code,r])),streams=new Map();
function broadcast(code,closed=false){
 let group=streams.get(code);if(!group)return;
 let r=rooms.get(code),event=closed||!r?'closed':'room',data=JSON.stringify(r&&!closed?view(r):{});
 for(let res of group){res.write('event: '+event+'\ndata: '+data+'\n\n');if(event==='closed')res.end()}
 if(event==='closed')streams.delete(code)
}
function subscribe(code,res){
 let group=streams.get(code);if(!group){group=new Set();streams.set(code,group)}group.add(res);
 res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache','Connection':'keep-alive'});
 res.write('event: room\ndata: '+JSON.stringify(view(rooms.get(code)))+'\n\n');
 let heartbeat=setInterval(()=>res.write(': heartbeat\n\n'),20000);
 res.on('close',()=>{clearInterval(heartbeat);group.delete(res);if(!group.size)streams.delete(code)})
}
async function saveRooms(){if(store)await store.replace('rooms',[...rooms.values()]);else fs.writeFileSync(roomfile,JSON.stringify([...rooms.values()]))}
async function persist(){if(store)await store.replace('exams',db.exams);else fs.writeFileSync(dbfile,JSON.stringify(db))}
async function clean(){for(const [id,r] of rooms)if(Date.now()-r.updated>3600000){rooms.delete(id);await saveRooms();broadcast(id,true)}}
function reply(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
function body(req){return new Promise((resolve,reject)=>{let chunks=[],size=0;req.on('data',c=>{size+=c.length;if(size>12000000){reject(Error('Tệp quá lớn'));req.destroy()}else chunks.push(c)});req.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString()))}catch{reject(Error('Dữ liệu không hợp lệ'))}})})}
function view(r){return {code:r.code,title:r.title,subject:r.subject,started:r.started,mode:r.mode||'discussion',currentIndex:r.currentIndex||0,shared:r.shared||{},proposals:r.proposals||{},messages:(r.messages||[]).slice(-100),players:Object.values(r.players).map(p=>({name:p.name,progress:p.progress})),questions:r.questions.map(q=>({type:q.type||"choice",text:q.text,options:q.options,statements:q.statements?.map(s=>({text:s.text}))})),file:r.file||null}}
const bankHandler=await require('./bank').handler(root,body,reply,store);
let requestQueue=Promise.resolve();
const server=http.createServer(async(req,res)=>{let release;let previous=requestQueue;requestQueue=new Promise(resolve=>release=resolve);await previous;try{
const u=new URL(req.url,'http://localhost');await clean();if(await bankHandler(req,res,u))return;
if(u.pathname.startsWith('/api/')){
if(u.pathname==='/api/exams'&&req.method==='GET')return reply(res,200,db.exams);
if(u.pathname==='/api/exams'&&req.method==='POST'){let b=await body(req);if(!b.title||!['Toán','Vật lý','Hóa học','Tiếng Anh'].includes(b.subject)||(!Array.isArray(b.questions)&&!b.file))return reply(res,400,{error:'Thiếu thông tin đề'});if(!Array.isArray(b.questions)||b.questions.length>100||!b.questions.every(grading.validate))return reply(res,400,{error:'Câu hỏi chưa hợp lệ'});let exam={id:crypto.randomUUID(),title:String(b.title).slice(0,120),subject:b.subject,bankIds:Array.isArray(b.bankIds)?b.bankIds:[],questions:(b.questions||[]).slice(0,100),file:b.file||null};db.exams.push(exam);await persist();return reply(res,200,exam)}
if(u.pathname==='/api/rooms'&&req.method==='GET')return reply(res,200,[...rooms.values()].map(r=>({code:r.code,title:r.title,subject:r.subject,started:r.started,count:Object.keys(r.players).length})));
if(u.pathname==='/api/rooms'&&req.method==='POST'){let b=await body(req);if(!b.name||!b.exam||!Array.isArray(b.exam.questions))return reply(res,400,{error:'Thiếu thông tin'});let code=crypto.randomBytes(3).toString('hex').toUpperCase(), token=crypto.randomUUID();let r={code,title:b.exam.title,subject:b.exam.subject,questions:b.exam.questions,file:b.exam.file||null,started:false,mode:b.mode==='shared'?'shared':'discussion',currentIndex:0,shared:{},proposals:{},messages:[],updated:Date.now(),owner:token,players:{[token]:{name:String(b.name).slice(0,40),progress:0}}};rooms.set(code,r);await saveRooms();return reply(res,200,{token,room:view(r)})}
if(u.pathname.startsWith('/api/rooms/')&&req.method==='POST'){let code=u.pathname.split('/')[3],r=rooms.get(code);if(!r)return reply(res,404,{error:'Không tìm thấy phòng'});let b=await body(req);if(b.action==='join'){if(r.started)return reply(res,400,{error:'Phòng đã bắt đầu'});let token=crypto.randomUUID();r.players[token]={name:String(b.name||'Bạn học').slice(0,40),progress:0};r.updated=Date.now();await saveRooms();broadcast(code);return reply(res,200,{token,room:view(r)})}
if(!r.players[b.token])return reply(res,400,{error:'Bạn chưa tham gia phòng'});
if(b.action==='stream'){subscribe(code,res);return}
if(b.action==='navigate'&&r.mode==='shared'){let i=Number(b.index);if(Number.isInteger(i)&&i>=0&&i<r.questions.length)r.currentIndex=i};
if(b.action==='propose'&&r.mode==='shared'){
 let i=Number(b.index);if(!Number.isInteger(i)||i<0||i>=r.questions.length)return reply(res,400,{error:'Câu hỏi không hợp lệ'});
 r.proposals||={};r.shared||={};r.proposals[i]||={};r.proposals[i][b.token]=b.answer;
 let votes=Object.values(r.proposals[i]);if(votes.length===Object.keys(r.players).length&&votes.every(v=>JSON.stringify(v)===JSON.stringify(votes[0])))r.shared[i]=votes[0];else delete r.shared[i];
}
if(b.action==='message'){let text=String(b.text||'').trim().slice(0,1000);if(!text)return reply(res,400,{error:'Tin nhắn trống'});r.messages||=[];r.messages.push({name:r.players[b.token].name,text,time:Date.now()});}
if(b.action==='start'&&b.token===r.owner)r.started=true;
if(b.action==='finish'){return reply(res,200,{score:grading.score(r.questions,r.mode==='shared'?r.shared:b.answers),review:grading.review(r.questions,r.mode==='shared'?r.shared:b.answers)})} if(b.action==='progress')r.players[b.token].progress=Math.max(0,Math.min(r.questions.length,Number(b.progress)||0));
if(b.action==='leave'){delete r.players[b.token];if(b.token===r.owner||!Object.keys(r.players).length){rooms.delete(code);await saveRooms();broadcast(code,true);return reply(res,200,{closed:true})}}
r.updated=Date.now();if(b.action!=='poll'){await saveRooms();broadcast(code)}return reply(res,200,{room:view(r)})}
return reply(res,404,{error:'Không tìm thấy'});
}
let rel=decodeURIComponent(u.pathname);if(rel==='/')rel='/index.html';let file=path.resolve(root,'.'+rel);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end('Not found')}let types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.json':'application/json'};res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res)
}catch(e){if(!res.headersSent)reply(res,400,{error:e.message})}finally{release()}});


let port=Number(process.env.PORT||3000);
server.on('error',err=>{
 if(err.code==='EADDRINUSE' && port<3010 && !process.env.PORT){
  console.log('Cổng '+port+' đang bận. Thử cổng '+(port+1)+'...');
  port++; server.listen(port,'0.0.0.0');
 }else{console.error(err.message);process.exitCode=1}
});
server.on('listening',()=>console.log('Shunguang Live: http://localhost:'+port));
server.listen(port,'0.0.0.0');








}
main().catch(e=>{console.error('Không thể khởi động: '+e.message);process.exitCode=1});




