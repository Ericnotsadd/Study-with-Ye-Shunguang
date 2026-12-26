function setup(){
  var ss=SpreadsheetApp.getActiveSpreadsheet();
  if(!ss) throw Error('Mở Apps Script từ Google Sheets.');
  PropertiesService.getScriptProperties().setProperty('SHEET_ID',ss.getId());
  var sh=ss.getSheetByName('StudyResults')||ss.insertSheet('StudyResults');
  if(!sh.getLastRow()) sh.appendRow(['id','name','exam','subject','mode','score','date','events']);
}
function resultsSheet_(){
  var id=PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if(!id) throw Error('Hãy chạy setup trước.');
  var sh=SpreadsheetApp.openById(id).getSheetByName('StudyResults');
  if(!sh) throw Error('Thiếu StudyResults.');
  return sh;
}
function doGet(){return reply_({ok:true,service:'Shunguang Study'});}
function reply_(v){return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);}
function doPost(e){
  try{
    var b=JSON.parse(e.postData.contents), sh=resultsSheet_();
    if(b.action==='list'){
      var rows=sh.getDataRange().getValues().slice(1);
      return reply_({ok:true,rows:rows.map(function(r){return {id:r[0],name:r[1],title:r[2],subject:r[3],mode:r[4],score:r[5],date:String(r[6]),events:r[7]};})});
    }
    if(b.action==='save'){
      var r=b.result;
      if(!r||!r.id||!r.name||!r.title||!Number.isFinite(Number(r.score))||Number(r.score)<0||Number(r.score)>10) throw Error('Kết quả chưa hợp lệ.');
      var lock=LockService.getScriptLock();
      lock.waitLock(10000);
      try{
        var ids=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,1).getValues().map(function(x){return String(x[0]);}):[];
        if(ids.indexOf(String(r.id))<0){
          var clean=function(v){return String(v||'').slice(0,200).replace(/^[=+@-]/,"'"+'$&');};
          sh.appendRow([clean(r.id),clean(r.name),clean(r.title),clean(r.subject),clean(r.mode),Number(r.score),clean(r.date),Math.max(0,Number(r.events)||0)]);
        }
      }finally{lock.releaseLock();}
      return reply_({ok:true});
    }
    throw Error('Thao tác không hợp lệ.');
  }catch(err){return reply_({ok:false,error:String(err.message||err)});}
}