const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const {SqliteStore}=require('./storage.cjs');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'shunguang-test-')),db=path.join(tmp,'test.sqlite');
fs.writeFileSync(path.join(tmp,'question-bank.json'),JSON.stringify([{id:'q1',text:'2+2?',type:'choice',options:['3','4'],correct:1}]));
fs.writeFileSync(path.join(tmp,'study-data.json'),JSON.stringify({exams:[{id:'e1',questions:[{text:'2+2?',options:['3','4'],correct:1}]}]}));
fs.writeFileSync(path.join(tmp,'study-rooms.json'),JSON.stringify([{code:'ABC',players:{p:{name:'A'}},messages:[{name:'A',text:'Hi'}],shared:{0:1}}]));
function tool(...args){return cp.execFileSync(process.execPath,[path.join(__dirname,'db-tool.cjs'),...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']})}
let args=['migrate','--source',tmp,'--db',db];let first=JSON.parse(tool(...args));assert.equal(first.results.bank.inserted,1);assert.equal(first.databaseCounts.room_messages,1);
let second=JSON.parse(tool(...args));assert.equal(second.results.bank.unchanged,1);assert.equal(second.databaseCounts.exams,1);assert.equal(second.results.rooms.unchanged,1);
let store=new SqliteStore(db);try{assert.equal(store.read('rooms')[0].messages[0].text,'Hi');assert.equal(store.import('bank',[{id:'q1',text:'changed'}]).conflicts.length,1);
 let backup=path.join(tmp,'backup.sqlite');store.backup(backup);assert(fs.existsSync(backup));
 store.replace('bank',[...store.read('bank'),{id:'q2',text:'New'}]);assert.equal(store.counts().bank,2);
 let restored=path.join(tmp,'restored.sqlite');tool('restore','--from',backup,'--out',restored);let copy=new SqliteStore(restored);assert.equal(copy.counts().bank,1);copy.close()
}finally{store.close()}
console.log('PASS: sao lưu JSON, chuyển đổi lặp, quan hệ, xung đột, CRUD, sao lưu và phục hồi SQLite.');
