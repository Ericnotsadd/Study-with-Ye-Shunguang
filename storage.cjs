const fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto');
const collections={bank:{table:'bank_questions',key:'id'},exams:{table:'exams',key:'id'},rooms:{table:'study_rooms',key:'code'}};
function stableId(collection,item,index){
 const key=collections[collection].key;
 return item[key]||'legacy-'+crypto.createHash('sha256').update(collection+'\0'+JSON.stringify(item)).digest('hex').slice(0,32)
}
function checkCollection(collection,items){
 if(!collections[collection]||!Array.isArray(items))throw Error('Dữ liệu '+collection+' phải là danh sách');
 return items.map((item,i)=>{if(!item||typeof item!=='object'||Array.isArray(item))throw Error(collection+' dòng '+(i+1)+' không hợp lệ');
 return {...item,[collections[collection].key]:stableId(collection,item,i)}})
}
class SqliteStore{
 constructor(filename,{create=false}={}){
  if(!create&&!fs.existsSync(filename))throw Error('Chưa có database. Chạy node db-tool.cjs migrate trước.');
  const {DatabaseSync}=require('node:sqlite');this.db=new DatabaseSync(filename);this.db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
  this.db.exec('CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)');
  if(!this.db.prepare('SELECT version FROM schema_migrations WHERE version=1').get()){
   this.transaction(()=>{this.db.exec(fs.readFileSync(path.join(__dirname,'migrations','001_foundation.sql'),'utf8'));this.db.prepare('INSERT INTO schema_migrations(version,applied_at) VALUES(?,?)').run(1,new Date().toISOString())})
  }
 }
 transaction(fn){this.db.exec('BEGIN IMMEDIATE');try{let r=fn();this.db.exec('COMMIT');return r}catch(e){this.db.exec('ROLLBACK');throw e}}
 read(collection){let {table,key}=collections[collection];return this.db.prepare('SELECT payload FROM '+table+' ORDER BY rowid').all().map(r=>JSON.parse(r.payload))}
 counts(){let out={};for(let [c,{table}] of Object.entries(collections))out[c]=this.db.prepare('SELECT count(*) AS n FROM '+table).get().n;
 for(let table of ['exam_questions','room_participants','room_messages','room_answers'])out[table]=this.db.prepare('SELECT count(*) AS n FROM '+table).get().n;return out}
 put(collection,item){
  let {table,key}=collections[collection],id=item[key];
  this.db.prepare('INSERT INTO '+table+'('+key+',payload) VALUES(?,?) ON CONFLICT('+key+') DO UPDATE SET payload=excluded.payload').run(id,JSON.stringify(item));
  if(collection==='exams'){
   this.db.prepare('DELETE FROM exam_questions WHERE exam_id=?').run(id);
   let insert=this.db.prepare('INSERT INTO exam_questions(exam_id,position,question_id,payload) VALUES(?,?,?,?)');
   (item.questions||[]).forEach((q,i)=>insert.run(id,i,item.bankIds?.[i]||q.id||null,JSON.stringify(q)))
  }
  if(collection==='rooms'){
   for(let t of ['room_participants','room_messages','room_answers'])this.db.prepare('DELETE FROM '+t+' WHERE room_code=?').run(id);
   let p=this.db.prepare('INSERT INTO room_participants(room_code,participant_key,payload) VALUES(?,?,?)');
   for(let [k,v] of Object.entries(item.players||{}))p.run(id,k,JSON.stringify(v));
   let m=this.db.prepare('INSERT INTO room_messages(room_code,position,payload) VALUES(?,?,?)');
   (item.messages||[]).forEach((v,i)=>m.run(id,i,JSON.stringify(v)));
   let a=this.db.prepare('INSERT INTO room_answers(room_code,question_index,payload) VALUES(?,?,?)');
   for(let [i,v] of Object.entries(item.shared||{}))a.run(id,Number(i),JSON.stringify(v))
  }
 }
 replace(collection,items){let rows=checkCollection(collection,items),{table,key}=collections[collection];this.transaction(()=>{
  let ids=new Set(rows.map(r=>r[key]));for(let row of this.db.prepare('SELECT '+key+' FROM '+table).all())if(!ids.has(row[key]))this.db.prepare('DELETE FROM '+table+' WHERE '+key+'=?').run(row[key]);
  for(let row of rows)this.put(collection,row)
 })}
 import(collection,items){let rows=checkCollection(collection,items),{table,key}=collections[collection];return this.transaction(()=>{
  let result={inserted:0,unchanged:0,conflicts:[]};for(let row of rows){
   let old=this.db.prepare('SELECT payload FROM '+table+' WHERE '+key+'=?').get(row[key]);
   if(!old){this.put(collection,row);result.inserted++}
   else if(old.payload===JSON.stringify(row))result.unchanged++;
   else result.conflicts.push(row[key])
  }return result
 })}
 backup(filename){if(fs.existsSync(filename))throw Error('Tệp sao lưu đã tồn tại');this.db.prepare('VACUUM INTO ?').run(filename)}
 close(){this.db.close()}
}
module.exports={SqliteStore,collections,checkCollection,stableId};
