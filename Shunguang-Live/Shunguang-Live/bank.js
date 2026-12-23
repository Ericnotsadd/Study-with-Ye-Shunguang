const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const docs=require('./documents'),grading=require('./grading');
const subjects=['Toán','Vật lý','Hóa học','Tiếng Anh'];
function rowQuestion(row){
 let type=String(row.question_type||'').trim().toLowerCase(),q={subject:row.subject,text:row.question_content,type,explanation:row.explanation||'',points:Number(row.points||1),difficulty:row.difficulty||'medium',imageReference:row.image_reference||''};
 if(type==='choice'){let keys=Object.keys(row).filter(k=>/^option_[a-z]$/.test(k)&&row[k]).sort();q.options=keys.map(k=>row[k]);q.correct=keys.indexOf('option_'+String(row.correct_answer||'').trim().toLowerCase())}
 if(type==='truefalse'){q.statements=Object.keys(row).filter(k=>/^statement_[a-z]$/.test(k)&&row[k]).sort().map(k=>{let v=String(row[k]),m=v.match(/^(Đ|Đúng|S|Sai)\s*\|\s*(.+)$/i);return {text:m?m[2]:v,correct:m?['đ','đúng'].includes(m[1].toLowerCase()):undefined}})}
 if(type==='short'){q.accepted=String(row.correct_answer||'').split('|').map(s=>s.trim()).filter(Boolean);q.tolerance=0}
 return q
}
function validate(q){let e=[];if(!subjects.includes(q?.subject))e.push('Môn học không hợp lệ');if(!grading.validate(q))e.push('Thiếu nội dung, loại câu hoặc đáp án hợp lệ');if(!Number.isFinite(q?.points)||q.points<=0)e.push('Điểm phải lớn hơn 0');return e}
function table(rows){if(!rows.length)return [];let keys=rows[0].map(v=>String(v||'').trim().toLowerCase());for(let k of ['subject','question_type','question_content','correct_answer'])if(!keys.includes(k))throw Error('Thiếu cột '+k);
 return rows.slice(1).map((r,i)=>({line:i+2,question:rowQuestion(Object.fromEntries(keys.map((k,j)=>[k,String(r[j]??'').trim()])))})).filter(r=>r.question.text||r.question.subject||r.question.type)}
function wordRows(text){let blocks=text.split(/(?=(?:^|\n)\s*(?:Câu|Question)\s*\d+[.:)]\s*)/i).filter(s=>s.trim());
 return blocks.map((b,i)=>{let lines=b.trim().split(/\n/).map(s=>s.trim()).filter(Boolean),head=lines.shift()||'',options=[],correct='';for(let l of lines){let m=l.match(/^([A-H])[.)]\s*(.*)$/i),a=l.match(/^(?:Đáp án|Answer)\s*[:：]\s*([A-H])/i);if(m)options.push(m[2]);else if(a)correct=a[1].toUpperCase();else head+=' '+l}return {line:i+1,question:{subject:'Toán',type:'choice',text:head.replace(/^(?:Câu|Question)\s*\d+[.:)]\s*/i,''),options,correct:correct?correct.charCodeAt(0)-65:-1,points:1,difficulty:'medium'},note:'Kiểm tra nội dung và đáp án trích xuất'}})
}
function preview(name,data){let b=Buffer.from(data.split(',').pop(),'base64'),ext=path.extname(name).toLowerCase(),rows;
 if(ext==='.xlsx')rows=table(docs.xlsx(b));else if(ext==='.csv')rows=table(docs.csv(b.toString('utf8')));else if(ext==='.docx')rows=wordRows(docs.docx(b));else throw Error('PDF và ảnh cần nhập nội dung thủ công trong bản hiện tại');
 return rows.map(r=>({...r,errors:validate(r.question)}))
}
async function extractPreview(name,data){
 let ext=path.extname(name).toLowerCase();
 if(!['.pdf','.jpg','.jpeg','.png'].includes(ext))return preview(name,data);
 let buffer=Buffer.from(data.split(',').pop(),'base64'),extract=require('./extract.cjs');
 let text=ext==='.pdf'?await extract.pdfText(buffer):await extract.imageText(buffer);
 return wordRows(text).map(r=>({...r,note:'Văn bản trích xuất tự động. Kiểm tra câu hỏi, công thức và đáp án.',errors:validate(r.question)}))
}
async function handler(root,body,reply,store){
 let file=path.join(root,'question-bank.json'),bank=store?await store.read('bank'):[];if(!store&&fs.existsSync(file))bank=JSON.parse(fs.readFileSync(file,'utf8'));
 async function save(){if(store)await store.replace('bank',bank);else fs.writeFileSync(file,JSON.stringify(bank,null,2))}
 return async function(req,res,u){
 if(!u.pathname.startsWith('/api/bank')&&!u.pathname.startsWith('/api/import')&&u.pathname!=='/api/template.xlsx')return false;
 try{
 if(u.pathname==='/api/template.xlsx'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename=question-template.xlsx'});res.end(docs.template());return true}
 if(u.pathname==='/api/bank'&&req.method==='GET'){reply(res,200,bank);return true}
 if(u.pathname==='/api/import'&&req.method==='POST'){let b=await body(req);let rows=await extractPreview(b.name,b.data),seen=new Set(bank.map(q=>q.subject+'|'+q.text.trim().toLowerCase()));for(let r of rows){let key=r.question.subject+'|'+String(r.question.text||'').trim().toLowerCase();if(seen.has(key))r.note=(r.note?r.note+' · ':'')+'Có thể trùng câu hỏi';seen.add(key)}reply(res,200,rows);return true}
 if(u.pathname==='/api/bank'&&req.method==='POST'){let b=await body(req),qs=b.questions;if(!Array.isArray(qs)||!qs.length||qs.length>1000||qs.some(q=>validate(q).length))throw Error('Có câu hỏi chưa hợp lệ');
 let added=qs.map(q=>({...q,id:crypto.randomUUID(),revision:1}));bank.push(...added);await save();reply(res,200,added);return true}
 let id=u.pathname.split('/')[3],idx=bank.findIndex(q=>q.id===id);if(idx<0)throw Error('Không tìm thấy câu hỏi');
 if(req.method==='PUT'){let b=await body(req);if(validate(b).length)throw Error(validate(b).join('; '));bank[idx]={...b,id,revision:(bank[idx].revision||1)+1};await save();reply(res,200,bank[idx]);return true}
 if(req.method==='DELETE'){bank.splice(idx,1);await save();reply(res,200,{ok:true});return true}
 reply(res,404,{error:'Không tìm thấy thao tác'});return true
 }catch(e){reply(res,400,{error:e.message});return true}
 }
}
module.exports={handler,validate,preview};




