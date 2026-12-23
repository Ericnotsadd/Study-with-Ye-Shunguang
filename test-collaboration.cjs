const {spawn}=require('node:child_process'),assert=require('node:assert/strict');
const p=spawn(process.execPath,[__dirname+'/server.js'],{env:{...process.env,PORT:'3198'},stdio:['ignore','pipe','pipe']});p.stderr.pipe(process.stderr);
p.stdout.once('data',async()=>{try{
 const api=async(path,data)=>{let r=await fetch('http://127.0.0.1:3198/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});let j=await r.json();if(!r.ok)throw Error(j.error);return j};
 let exam={title:'Test',subject:'Toán',questions:[{type:'short',text:'1+1?',accepted:['2']}]};
 let a=await api('rooms',{name:'A',exam,mode:'shared'}),url='rooms/'+a.room.code;
 let b=await api(url,{action:'join',name:'B'});
 await api(url,{action:'start',token:a.token});
 await api(url,{action:'message',token:a.token,text:'Xin chào'});
 let seen=await api(url,{action:'poll',token:b.token});assert.equal(seen.room.messages[0].text,'Xin chào');
 await api(url,{action:'propose',token:a.token,index:0,answer:'2'});
 let vote=await api(url,{action:'propose',token:b.token,index:0,answer:'2'});assert.equal(vote.room.shared[0],'2');
 let result=await api(url,{action:'finish',token:b.token});assert.equal(result.score,10);assert.equal(result.review.length,1);
 await api(url,{action:'leave',token:a.token});console.log('PASS: chat, đề xuất, đồng thuận và kết quả');
 }catch(e){console.error(e);process.exitCode=1}finally{p.kill()}});
setTimeout(()=>p.kill(),10000).unref();
