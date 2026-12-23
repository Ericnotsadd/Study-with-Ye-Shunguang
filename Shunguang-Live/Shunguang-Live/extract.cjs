const fs=require('node:fs'),path=require('node:path');
async function pdfText(buffer){
 let pdf;try{pdf=await import('pdfjs-dist/legacy/build/pdf.mjs')}catch{throw Error('Chưa cài pdfjs-dist. Chạy npm install để bật nhập PDF.')}
 let doc=await pdf.getDocument({data:new Uint8Array(buffer),useSystemFonts:true}).promise,parts=[];
 try{for(let n=1;n<=doc.numPages;n++){let page=await doc.getPage(n),content=await page.getTextContent(),line='';
  for(let item of content.items){if(!('str' in item))continue;line+=item.str+' ';if(item.hasEOL){parts.push(line.trim());line=''}}
  if(line.trim())parts.push(line.trim())
 }}finally{await doc.destroy()}
 let text=parts.join('\n').trim();if(!text)throw Error('PDF không có lớp văn bản. PDF scan cần OCR từng trang.');return text
}
async function imageText(buffer){
 let langPath=process.env.OCR_LANG_PATH;if(!langPath||!fs.existsSync(path.join(langPath,'vie.traineddata.gz'))||!fs.existsSync(path.join(langPath,'eng.traineddata.gz')))throw Error('Cần thư mục OCR_LANG_PATH chứa vie.traineddata.gz và eng.traineddata.gz.');
 let createWorker;try{({createWorker}=require('tesseract.js'))}catch{throw Error('Chưa cài tesseract.js. Chạy npm install để bật OCR ảnh.')}
 let worker=await createWorker('vie+eng',1,{langPath,gzip:true,cacheMethod:'none'});
 try{let {data}=await worker.recognize(buffer);if(!data.text.trim())throw Error('OCR chưa nhận diện được văn bản');return data.text}finally{await worker.terminate()}
}
module.exports={pdfText,imageText};
