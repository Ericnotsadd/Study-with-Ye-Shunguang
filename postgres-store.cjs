const fs=require('node:fs'),path=require('node:path'),{collections,checkCollection}=require('./storage.cjs');
class PostgresStore{
 constructor(pool){this.pool=pool}
 static async open(url){
  if(!url)throw Error('Thiếu DATABASE_URL');
  let Pool;try{({Pool}=require('pg'))}catch{throw Error('Cài pg bằng npm install trước khi dùng PostgreSQL.')}
  let store=new PostgresStore(new Pool({connectionString:url}));
  await store.transaction(async q=>{
   await q('CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)');
   let r=await q('SELECT version FROM schema_migrations WHERE version=1');
   if(!r.rows.length){await q(fs.readFileSync(path.join(__dirname,'migrations','001_foundation.sql'),'utf8'));await q('INSERT INTO schema_migrations(version,applied_at) VALUES(?,?)',[1,new Date().toISOString()])}
  });return store
 }
 async transaction(fn){let c=await this.pool.connect();try{await c.query('BEGIN');let q=(sql,args=[])=>c.query(sql.replace(/\?/g,()=>'$'+(++q.index)),args);
  // Placeholder numbering starts over for each statement.
  q=(sql,args=[])=>{let n=0;return c.query(sql.replace(/\?/g,()=>'$'+(++n)),args)};
  let result=await fn(q);await c.query('COMMIT');return result
 }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
 async read(name){let {table}=collections[name];let r=await this.pool.query('SELECT payload FROM '+table+' ORDER BY '+collections[name].key);return r.rows.map(x=>JSON.parse(x.payload))}
 async counts(){let out={};for(let [name,{table}] of Object.entries(collections)){out[name]=Number((await this.pool.query('SELECT count(*) AS n FROM '+table)).rows[0].n)}
 for(let t of ['exam_questions','room_participants','room_messages','room_answers'])out[t]=Number((await this.pool.query('SELECT count(*) AS n FROM '+t)).rows[0].n);return out}
 async put(q,name,item){
  let {table,key}=collections[name],id=item[key];
  await q('INSERT INTO '+table+'('+key+',payload) VALUES(?,?) ON CONFLICT('+key+') DO UPDATE SET payload=excluded.payload',[id,JSON.stringify(item)]);
  if(name==='exams'){await q('DELETE FROM exam_questions WHERE exam_id=?',[id]);for(let [i,v] of (item.questions||[]).entries())await q('INSERT INTO exam_questions(exam_id,position,question_id,payload) VALUES(?,?,?,?)',[id,i,item.bankIds?.[i]||v.id||null,JSON.stringify(v)])}
  if(name==='rooms'){
   for(let t of ['room_participants','room_messages','room_answers'])await q('DELETE FROM '+t+' WHERE room_code=?',[id]);
   for(let [k,v] of Object.entries(item.players||{}))await q('INSERT INTO room_participants(room_code,participant_key,payload) VALUES(?,?,?)',[id,k,JSON.stringify(v)]);
   for(let [i,v] of (item.messages||[]).entries())await q('INSERT INTO room_messages(room_code,position,payload) VALUES(?,?,?)',[id,i,JSON.stringify(v)]);
   for(let [i,v] of Object.entries(item.shared||{}))await q('INSERT INTO room_answers(room_code,question_index,payload) VALUES(?,?,?)',[id,Number(i),JSON.stringify(v)])
  }
 }
 async replace(name,items){let rows=checkCollection(name,items),{table,key}=collections[name];return this.transaction(async q=>{
  let ids=new Set(rows.map(r=>r[key])),old=await q('SELECT '+key+' FROM '+table);
  for(let row of old.rows)if(!ids.has(row[key]))await q('DELETE FROM '+table+' WHERE '+key+'=?',[row[key]]);
  for(let row of rows)await this.put(q,name,row)
 })}
 async import(name,items){let rows=checkCollection(name,items),{table,key}=collections[name];return this.transaction(async q=>{
  let result={inserted:0,unchanged:0,conflicts:[]};
  for(let row of rows){let old=await q('SELECT payload FROM '+table+' WHERE '+key+'=?',[row[key]]);
   if(!old.rows.length){await this.put(q,name,row);result.inserted++}
   else if(old.rows[0].payload===JSON.stringify(row))result.unchanged++;else result.conflicts.push(row[key])
  }return result
 })}
 async close(){await this.pool.end()}
}
module.exports={PostgresStore};
