const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'study-stream-')),db=path.join(dir,'study.sqlite');
new (require('./storage.cjs').SqliteStore)(db,{create:true}).close();
const p=spawn(process.execPath,[path.join(__dirname,'server.js')],{env:{...process.env,PORT:'3195',STUDY_STORAGE:'sqlite',STUDY_DB_PATH:db},stdio:['ignore','pipe','pipe']});
p.stderr.pipe(process.stderr);let controller=new AbortController();
const timeout=setTimeout(()=>{console.error('Timeout');p.kill();process.exitCode=1;controller.abort()},10000);
p.stdout.once('data',async()=>{try{
 let api=async(path,data)=>{let r=await fetch('http://127.0.0.1:3195/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});let j=await r.json();if(!r.ok)throw Error(j.error);return j};
 let exam={title:'Test',subject:'Toán',questions:[{type:'short',text:'2+2?',accepted:['4']}]};
 let a=await api('rooms',{name:'A',exam,mode:'shared'}),url='rooms/'+a.room.code;
 let b=await api(url,{action:'join',name:'B'});await api('rooms',{name:'C',exam});
 let res=await fetch('http://127.0.0.1:3195/api/'+url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'stream',token:b.token}),signal:controller.signal});
 let reader=res.body.getReader(),decoder=new TextDecoder();
 async function event(){let s='';while(!s.includes('\n\n')){let r=await reader.read();if(r.done)throw Error('Stream ended');s+=decoder.decode(r.value)}return JSON.parse(s.split('\n').find(x=>x.startsWith('data: ')).slice(6))}
 assert.equal((await event()).players.length,2);
 await api(url,{action:'message',token:a.token,text:'Hello'});assert.equal((await event()).messages[0].text,'Hello');
 await api(url,{action:'start',token:a.token});assert.equal((await event()).started,true);
 await api(url,{action:'propose',token:a.token,index:0,answer:'4'});await event();
 await api(url,{action:'propose',token:b.token,index:0,answer:'4'});assert.equal((await event()).shared[0],'4');
 await api(url,{action:'leave',token:a.token});controller.abort();
 console.log('PASS: luồng sự kiện, chat, bắt đầu và đồng thuận');
 }catch(e){console.error(e);process.exitCode=1}finally{clearTimeout(timeout);controller.abort();p.kill()}});
