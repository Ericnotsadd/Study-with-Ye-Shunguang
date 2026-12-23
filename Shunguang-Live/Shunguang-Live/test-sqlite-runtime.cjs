const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'shunguang-runtime-')),db=path.join(dir,'study.sqlite');
const {SqliteStore}=require('./storage.cjs');new SqliteStore(db,{create:true}).close();
let child;
function start(){return new Promise((resolve,reject)=>{child=spawn(process.execPath,[path.join(__dirname,'server.js')],{env:{...process.env,PORT:'3196',STUDY_STORAGE:'sqlite',STUDY_DB_PATH:db},stdio:['ignore','pipe','pipe']});child.stderr.pipe(process.stderr);child.stdout.once('data',resolve);child.once('exit',code=>reject(Error('Server exited '+code)))})}
async function stop(){if(!child||child.exitCode!==null)return;await new Promise(r=>{child.once('exit',r);child.kill()})}
async function api(p,data){let r=await fetch('http://127.0.0.1:3196/api/'+p,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});let j=await r.json();if(!r.ok)throw Error(j.error);return j}
(async()=>{try{
 await start();let q={subject:'Toán',type:'short',text:'2+2?',accepted:['4'],points:1,difficulty:'easy'};
 await api('bank',{questions:[q]});await api('exams',{title:'Test',subject:'Toán',questions:[q]});
 let room=await api('rooms',{name:'A',mode:'discussion',exam:{title:'Test',subject:'Toán',questions:[q]}});
 await api('rooms/'+room.room.code,{action:'message',token:room.token,text:'Hello'});
 await stop();await start();
 assert.equal((await api('bank')).length,1);assert.equal((await api('exams')).length,1);
 let restored=await api('rooms/'+room.room.code,{action:'poll',token:room.token});assert.equal(restored.room.messages[0].text,'Hello');
 console.log('PASS: SQLite runtime, ngân hàng, đề, phòng và chat sau khởi động lại')
 }catch(e){console.error(e);process.exitCode=1}finally{await stop()}})();
