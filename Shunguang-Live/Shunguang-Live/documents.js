const zlib=require('node:zlib');
function unzip(buf){
 let end=-1;for(let i=buf.length-22;i>=Math.max(0,buf.length-65557);i--)if(buf.readUInt32LE(i)===0x06054b50){end=i;break}
 if(end<0)throw Error('Tệp ZIP không hợp lệ');
 let count=buf.readUInt16LE(end+10),p=buf.readUInt32LE(end+16),files={};
 for(let n=0;n<count;n++){if(buf.readUInt32LE(p)!==0x02014b50)throw Error('Cấu trúc tệp không hợp lệ');
 let method=buf.readUInt16LE(p+10),size=buf.readUInt32LE(p+20),expanded=buf.readUInt32LE(p+24),nl=buf.readUInt16LE(p+28),el=buf.readUInt16LE(p+30),cl=buf.readUInt16LE(p+32),off=buf.readUInt32LE(p+42),name=buf.toString('utf8',p+46,p+46+nl);
 if(expanded>25000000)throw Error('Nội dung tài liệu quá lớn');
 let start=off+30+buf.readUInt16LE(off+26)+buf.readUInt16LE(off+28),data=buf.subarray(start,start+size);
 if(method===0||method===8)files[name]=(method===8?zlib.inflateRawSync(data,{maxOutputLength:25000000}):data).toString('utf8');
 p+=46+nl+el+cl
 }return files
}
function decode(s){return String(s||'').replace(/&#x([0-9a-f]+);|&#(\d+);|&(amp|lt|gt|quot|apos);/gi,(_,h,d,n)=>h?String.fromCodePoint(parseInt(h,16)):d?String.fromCodePoint(Number(d)):({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[n]))}
function texts(xml){return [...String(xml||'').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m=>decode(m[1])).join('')}
function column(ref){let n=0;for(let c of ref.match(/^[A-Z]+/)?.[0]||'')n=n*26+c.charCodeAt(0)-64;return n-1}
function xlsx(buf){let f=unzip(buf),sheet=f['xl/worksheets/sheet1.xml'];if(!sheet)throw Error('Không tìm thấy trang tính đầu tiên');
 let shared=[...(f['xl/sharedStrings.xml']||'').matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map(m=>texts(m[1]));
 return [...sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map(row=>{let cells=[];for(let m of row[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){let ref=m[1].match(/\br="([^"]+)"/)?.[1];if(!ref)continue;let v=decode(m[2]?.match(/<v>([\s\S]*?)<\/v>/)?.[1]||'');cells[column(ref)]=/\bt="s"/.test(m[1])?shared[Number(v)]||'':/\bt="inlineStr"/.test(m[1])?texts(m[2]):v}return cells})
}
function docx(buf){let xml=unzip(buf)['word/document.xml'];if(!xml)throw Error('Không tìm thấy nội dung Word');return [...xml.matchAll(/<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g)].map(m=>[...m[1].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)].map(x=>decode(x[1])).join('')).filter(Boolean).join('\n')}
function csv(s){s=s.replace(/^\uFEFF/,'');let sep=s.split(/\r?\n/)[0].includes(';')&&!s.split(/\r?\n/)[0].includes(',')?';':',';let rows=[],row=[],cell='',quote=false;
 for(let i=0;i<s.length;i++){let c=s[i];if(c==='"'){if(quote&&s[i+1]==='"'){cell+='"';i++}else quote=!quote}else if(!quote&&c===sep){row.push(cell);cell=''}else if(!quote&&(c==='\n'||c==='\r')){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell=''}else cell+=c}
 if(quote)throw Error('CSV có dấu ngoặc kép chưa đóng');if(cell||row.length){row.push(cell);rows.push(row)}return rows
}
function crc(b){let c=0xffffffff;for(let x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function zip(entries){let local=[],central=[],offset=0;for(let [name,content] of Object.entries(entries)){let n=Buffer.from(name),data=Buffer.from(content),compressed=zlib.deflateRawSync(data),c=crc(data),h=Buffer.alloc(30),d=Buffer.alloc(46);
 h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(8,8);h.writeUInt32LE(c,14);h.writeUInt32LE(compressed.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(n.length,26);
 d.writeUInt32LE(0x02014b50);d.writeUInt16LE(20,4);d.writeUInt16LE(20,6);d.writeUInt16LE(8,10);d.writeUInt32LE(c,16);d.writeUInt32LE(compressed.length,20);d.writeUInt32LE(data.length,24);d.writeUInt16LE(n.length,28);d.writeUInt32LE(offset,42);
 local.push(h,n,compressed);central.push(d,n);offset+=h.length+n.length+compressed.length}
 let dir=Buffer.concat(central),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50);e.writeUInt16LE(Object.keys(entries).length,8);e.writeUInt16LE(Object.keys(entries).length,10);e.writeUInt32LE(dir.length,12);e.writeUInt32LE(offset,16);return Buffer.concat([...local,dir,e])
}
const headers=['subject','question_type','question_content','option_a','option_b','option_c','option_d','correct_answer','statement_a','statement_b','statement_c','statement_d','explanation','points','difficulty','image_reference'];
function template(){let rows=[headers,['Toán','choice','2 + 2 bằng bao nhiêu?','3','4','5','6','B','','','','','2 + 2 = 4','1','easy','']];
 const xml=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t>'+String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</t></is></c>').join('')+'</row>').join('');
 return zip({'[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Questions" sheetId="1" r:id="rId1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
 'xl/worksheets/sheet1.xml':'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+xml+'</sheetData></worksheet>'})
}
module.exports={xlsx,docx,csv,template,headers,zip};

