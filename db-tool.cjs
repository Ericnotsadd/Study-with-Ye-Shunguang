const fs=require('node:fs'),path=require('node:path'),{SqliteStore,checkCollection}=require('./storage.cjs');
function arg(k,def){let i=process.argv.indexOf(k);return i<0?def:process.argv[i+1]}
const command=process.argv[2],source=path.resolve(arg('--source',__dirname)),db=path.resolve(arg('--db',path.join(__dirname,'study.sqlite')));
function writeNew(file,data){fs.writeFileSync(file,data,{flag:'wx'})}
function collect(dir){
 let stamp=new Date().toISOString().replace(/[:.]/g,'-')+'-'+require('node:crypto').randomBytes(3).toString('hex');
 let backup=path.join(dir,'backups',stamp);fs.mkdirSync(backup,{recursive:true});
 let inputs={},errors=[];
 for(let [name,collection] of [['question-bank.json','bank'],['study-data.json','exams'],['study-rooms.json','rooms']]){
  let f=path.join(dir,name);if(!fs.existsSync(f)){inputs[collection]=[];continue}
  let bytes=fs.readFileSync(f);writeNew(path.join(backup,name),bytes);
  try{
   let parsed=JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''));
   let list=collection==='exams'?parsed.exams:parsed;
   if(!Array.isArray(list))throw Error('Không phải danh sách');
   inputs[collection]=[];
   list.forEach((item,i)=>{try{
    if(collection==='bank'&&typeof item?.text!=='string')throw Error('Thiếu nội dung câu hỏi');
    if(collection==='exams'&&!Array.isArray(item?.questions))throw Error('Thiếu danh sách câu hỏi');
    if(collection==='rooms'&&(!item?.code||!item?.players))throw Error('Thiếu mã hoặc thành viên phòng');
    inputs[collection].push(...checkCollection(collection,[item]));
   }catch(e){errors.push({file:name,row:i+1,error:e.message})}})
  }catch(e){inputs[collection]=[];errors.push({file:name,error:e.message})}
 }
 return {backup,inputs,errors}
}
try{
 if(command==='migrate'){
  let {backup,inputs,errors}=collect(source);
  let store=new SqliteStore(db,{create:true});
  try{
   if(store.counts().bank||store.counts().exams||store.counts().rooms)store.backup(path.join(backup,'database-before.sqlite'));
   let results={};for(let [name,rows] of Object.entries(inputs))results[name]=store.import(name,rows);
   let report={backup,sourceCounts:Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.length])),results,databaseCounts:store.counts(),errors};
   writeNew(path.join(backup,'migration-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
   if(errors.length||Object.values(results).some(r=>r.conflicts.length))process.exitCode=1
  }finally{store.close()}
 }else if(command==='counts'){let s=new SqliteStore(db);try{console.log(JSON.stringify(s.counts(),null,2))}finally{s.close()}}
 else if(command==='backup'){let out=arg('--out');if(!out)throw Error('Cần --out đường-dẫn-mới');let s=new SqliteStore(db);try{s.backup(path.resolve(out));console.log('Đã sao lưu '+out)}finally{s.close()}}
 else if(command==='restore'){let from=arg('--from'),out=arg('--out');if(!from||!out)throw Error('Cần --from bản-sao-lưu --out đường-dẫn-mới');fs.copyFileSync(path.resolve(from),path.resolve(out),fs.constants.COPYFILE_EXCL);let s=new SqliteStore(path.resolve(out));try{console.log(JSON.stringify(s.counts(),null,2))}finally{s.close()}}
 else throw Error('Dùng migrate | counts | backup --out FILE | restore --from FILE --out FILE');
}catch(e){console.error(e.message);process.exitCode=1}
