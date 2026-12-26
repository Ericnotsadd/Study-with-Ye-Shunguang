async function sheetsCall(path,method='GET',data) {
  const url=window.SHUNGUANG_SHEETS_URL;
  if(!url) throw Error('Chưa cấu hình URL Google Apps Script trong sheets-config.js.');
  const response=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({path,method,data}),redirect:'follow'});
  const result=await response.json();
  if(!result.ok && result.error==='Không tìm thấy thao tác') throw Error('Google Apps Script chưa hỗ trợ phiên bản này. Hãy cập nhật Code.gs và triển khai phiên bản mới theo hướng dẫn.');
  if(!result.ok)throw Error(result.error||'Có lỗi khi đọc Google Sheets.');
  return result.value;
}
var sheetsPoll=null;
