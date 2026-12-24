/* Run setup once from the spreadsheet-bound Apps Script editor. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Mở Apps Script từ Google Sheets rồi chạy setup.');
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  ['Exams','Bank','Rooms','Results'].forEach(function(name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(['id','part','json_chunk']);
  });
}
function sheet_(name) {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Chưa chạy setup trong Apps Script.');
  var sh = SpreadsheetApp.openById(id).getSheetByName(name);
  if (!sh) throw new Error('Thiếu trang tính ' + name);
  return sh;
}
function read_(name) {
  var values = sheet_(name).getDataRange().getValues(), chunks = {}, order = [];
  values.slice(1).forEach(function(r) {
    if (!r[0]) return;
    var id = String(r[0]);
    if (!chunks[id]) { chunks[id] = []; order.push(id); }
    chunks[id][Number(r[1])] = String(r[2]);
  });
  return order.map(function(id) { return JSON.parse(chunks[id].join('')); });
}
function write_(name, list, key) {
  var sh = sheet_(name), rows = [['id','part','json_chunk']];
  list.forEach(function(item) {
    var json = JSON.stringify(item), id = String(item[key]);
    for (var i=0, part=0; i<json.length; i+=30000, part++)
      rows.push([id,part,json.slice(i,i+30000)]);
  });
  if (sh.getMaxRows() < rows.length) sh.insertRowsAfter(sh.getMaxRows(), rows.length-sh.getMaxRows());
  sh.getRange(1,1,rows.length,3).setValues(rows);
  if (sh.getLastRow() > rows.length) sh.getRange(rows.length+1,1,sh.getLastRow()-rows.length,3).clearContent();
}
function output_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return output_({ok:true,service:'Shunguang Live'}); }
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var request = JSON.parse(e.postData.contents);
    lock.waitLock(20000);
    return output_({ok:true, value: dispatch_(request.path, request.method || 'GET', request.data)});
  } catch (err) {
    return output_({ok:false,error:String(err.message || err)});
  } finally { if (lock.hasLock()) lock.releaseLock(); }
}
function roomView_(r) {
  return {code:r.code,title:r.title,subject:r.subject,started:r.started,mode:r.mode,currentIndex:r.currentIndex||0,
    shared:r.shared||{},proposals:r.proposals||{},messages:(r.messages||[]).slice(-100),
    players:Object.keys(r.players).map(function(k){return {name:r.players[k].name,progress:r.players[k].progress};}),
    questions:r.questions.map(function(q){return {type:q.type||'choice',text:q.text,options:q.options,statements:q.statements && q.statements.map(function(s){return {text:s.text};})};}),file:r.file||null};
}
function dispatch_(path, method, b) {
  b = b || {};
  if (path === 'results' && method === 'POST') {
    if (!b.id || !b.name || !b.title) throw Error('Thiếu kết quả');
    var results=read_('Results'), previous=results.find(function(r){return r.id===b.id;});
    if(previous) return previous;
    results.push(b);write_('Results',results,'id');return b;
  }
  if (path === 'results/list' && method === 'POST') {
    return read_('Results').filter(function(r){return r.name===b.name;});
  }
  if (path === 'exams') {
    var exams = read_('Exams');
    if (method === 'GET') return exams;
    if (!b.title || !b.subject || !Array.isArray(b.questions) || !b.questions.every(StudyGrading.validate)) throw Error('Đề chưa hợp lệ');
    var exam = {id:Utilities.getUuid(),title:String(b.title).slice(0,120),subject:b.subject,questions:b.questions,file:b.file||null,bankIds:b.bankIds||[]};
    exams.push(exam); write_('Exams',exams,'id'); return exam;
  }
  if (path === 'bank' || path.indexOf('bank/') === 0) {
    var bank = read_('Bank'), id = path.split('/')[1], index = bank.findIndex(function(q){return q.id===id;});
    if (path === 'bank' && method === 'GET') return bank;
    function valid(q) { return StudyGrading.validate(q) && ['Toán','Vật lý','Hóa học','Tiếng Anh'].indexOf(q.subject)>=0 && Number(q.points)>0; }
    if (path === 'bank' && method === 'POST') {
      if (!Array.isArray(b.questions) || !b.questions.length || !b.questions.every(valid)) throw Error('Câu hỏi chưa hợp lệ');
      var added=b.questions.map(function(q){return Object.assign({},q,{id:Utilities.getUuid(),revision:1});});
      write_('Bank',bank.concat(added),'id'); return added;
    }
    if (index<0) throw Error('Không tìm thấy câu hỏi');
    if (method==='PUT' && valid(b)) {bank[index]=Object.assign({},b,{id:id,revision:(bank[index].revision||1)+1});write_('Bank',bank,'id');return bank[index];}
    if (method==='DELETE') {bank.splice(index,1);write_('Bank',bank,'id');return {ok:true};}
    throw Error('Dữ liệu chưa hợp lệ');
  }
  if (path==='import' && method==='POST') {
    if (!/\.csv$/i.test(b.name||'')) throw Error('Bản Sheets hiện hỗ trợ nhập CSV. Với Word, Excel hoặc PDF, hãy chuyển sang CSV hoặc soạn trực tiếp.');
    var bytes=Utilities.base64Decode(String(b.data).split(',').pop());
    var rows=Utilities.parseCsv(Utilities.newBlob(bytes).getDataAsString('UTF-8').replace(/^\uFEFF/,''));
    if (!rows.length) return [];
    var cols=rows.shift().map(function(s){return s.trim().toLowerCase();});
    return rows.map(function(row,i){
      var o={};cols.forEach(function(c,j){o[c]=String(row[j]||'').trim();});
      var q={subject:o.subject,text:o.question_content,type:o.question_type,points:Number(o.points||1),difficulty:o.difficulty||'medium',explanation:o.explanation||'',imageReference:o.image_reference||''};
      if(q.type==='choice') {var keys=Object.keys(o).filter(function(k){return /^option_[a-z]$/.test(k)&&o[k];}).sort();q.options=keys.map(function(k){return o[k];});q.correct=keys.indexOf('option_'+String(o.correct_answer||'').toLowerCase());}
      if(q.type==='short'){q.accepted=String(o.correct_answer||'').split('|').filter(Boolean);q.tolerance=0;}
      if(q.type==='truefalse')q.statements=Object.keys(o).filter(function(k){return /^statement_[a-z]$/.test(k)&&o[k];}).sort().map(function(k){var m=o[k].match(/^(Đ|Đúng|S|Sai)\s*\|\s*(.+)$/i);return {text:m?m[2]:o[k],correct:m?['đ','đúng'].indexOf(m[1].toLowerCase())>=0:null};});
      return {line:i+2,question:q,errors:StudyGrading.validate(q)&&q.subject?[]:['Thiếu dữ liệu hoặc đáp án']};
    });
  }
  var rooms=read_('Rooms'), now=Date.now();
  rooms=rooms.filter(function(r){return now-r.updated<3600000;});
  if(path==='rooms' && method==='GET')return rooms.map(function(r){return {code:r.code,title:r.title,subject:r.subject,started:r.started,count:Object.keys(r.players).length};});
  if(path==='rooms' && method==='POST') {
    if(!b.name||!b.exam||!Array.isArray(b.exam.questions))throw Error('Thiếu thông tin phòng');
    var code=Utilities.getUuid().replace(/-/g,'').slice(0,8).toUpperCase(),token=Utilities.getUuid();
    var r={code:code,title:b.exam.title,subject:b.exam.subject,questions:b.exam.questions,file:b.exam.file||null,started:false,mode:b.mode==='shared'?'shared':'discussion',currentIndex:0,shared:{},proposals:{},messages:[],updated:now,owner:token,players:{}};
    r.players[token]={name:String(b.name).slice(0,40),progress:0};rooms.push(r);write_('Rooms',rooms,'code');return {token:token,room:roomView_(r)};
  }
  if(path.indexOf('rooms/')===0 && method==='POST'){
    var code=path.split('/')[1],r=rooms.find(function(x){return x.code===code;});
    if(!r)throw Error('Không tìm thấy phòng');
    if(b.action==='join'){
      if(r.started)throw Error('Phòng đã bắt đầu');
      var token=Utilities.getUuid();r.players[token]={name:String(b.name||'Bạn học').slice(0,40),progress:0};r.updated=now;write_('Rooms',rooms,'code');return {token:token,room:roomView_(r)};
    }
    if(!r.players[b.token])throw Error('Bạn chưa tham gia phòng');
    if(b.action==='poll')return {room:roomView_(r)};
    if(b.action==='start'&&b.token===r.owner)r.started=true;
    if(b.action==='message'){var text=String(b.text||'').trim().slice(0,1000);if(!text)throw Error('Tin nhắn trống');r.messages.push({name:r.players[b.token].name,text:text,time:now});}
    if(b.action==='navigate'&&r.mode==='shared'){var i=Number(b.index);if(Number.isInteger(i)&&i>=0&&i<r.questions.length)r.currentIndex=i;}
    if(b.action==='progress')r.players[b.token].progress=Math.max(0,Math.min(r.questions.length,Number(b.progress)||0));
    if(b.action==='propose'&&r.mode==='shared'){
      var i=Number(b.index);if(!Number.isInteger(i)||i<0||i>=r.questions.length)throw Error('Câu không hợp lệ');
      r.proposals[i]=r.proposals[i]||{};r.proposals[i][b.token]=b.answer;
      var votes=Object.keys(r.proposals[i]).map(function(k){return r.proposals[i][k];});
      if(votes.length===Object.keys(r.players).length&&votes.every(function(v){return JSON.stringify(v)===JSON.stringify(votes[0]);}))r.shared[i]=votes[0];else delete r.shared[i];
    }
    if(b.action==='finish'){var a=r.mode==='shared'?r.shared:b.answers;return {score:StudyGrading.score(r.questions,a),review:StudyGrading.review(r.questions,a)};}
    if(b.action==='leave'){
      delete r.players[b.token];
      if(b.token===r.owner||!Object.keys(r.players).length){rooms=rooms.filter(function(x){return x.code!==code;});write_('Rooms',rooms,'code');return {closed:true};}
    }
    r.updated=now;write_('Rooms',rooms,'code');return {room:roomView_(r)};
  }
  throw Error('Không tìm thấy thao tác');
}

