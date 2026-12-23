const {SqliteStore}=require('./storage.cjs'),{PostgresStore}=require('./postgres-store.cjs'),path=require('node:path');
async function main(){
 let i=process.argv.indexOf('--from-db');if(i<0||!process.argv[i+1])throw Error('Cần --from-db đường-dẫn-sqlite');
 let src=new SqliteStore(path.resolve(process.argv[i+1])),dest;
 try{
  let snapshot=Object.fromEntries(['bank','exams','rooms'].map(k=>[k,src.read(k)]));
  dest=await PostgresStore.open(process.env.DATABASE_URL);
  let results={};for(let k of ['bank','exams','rooms'])results[k]=await dest.import(k,snapshot[k]);
  console.log(JSON.stringify({results,source:src.counts(),destination:await dest.counts()},null,2));
  if(Object.values(results).some(r=>r.conflicts.length))process.exitCode=1
 }finally{src.close();if(dest)await dest.close()}
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
