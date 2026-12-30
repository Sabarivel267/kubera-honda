// Minimal uncompressed OOXML workbook. All free text is an inline string.
function exportBook(rows,bytesOnly=false){
const enc=s=>new TextEncoder().encode(s),escape=x=>String(x).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',ct='application/vnd.openxmlformats-officedocument.spreadsheetml.';
const keys=Object.keys(rows[0]),data=[keys,...rows.map(r=>keys.map(k=>r[k]))];
const link=(type,path)=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+path+'"/></Relationships>';
let files={
'[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+ct+'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+ct+'worksheet+xml"/></Types>',
'_rels/.rels':link('officeDocument','xl/workbook.xml'),
'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Test responses" sheetId="1" r:id="rId1"/></sheets></workbook>',
'xl/_rels/workbook.xml.rels':link('worksheet','worksheets/sheet1.xml'),
'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="'+keys.length+'" width="32" customWidth="1"/></cols><sheetData>'+data.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((x,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" '+(typeof x==='number'?'t="n"><v>'+x+'</v>':'t="inlineStr"><is><t>'+escape(x??'')+'</t></is>')+'</c>').join('')+'</row>').join('')+'</sheetData><autoFilter ref="A1:'+String.fromCharCode(64+keys.length)+data.length+'"/></worksheet>'};
let parts=[],dir=[],n=0,len=0;
const pack=(...nums)=>Uint8Array.from(nums.flatMap(x=>[x&255,x>>>8&255])),d=x=>[x&65535,x>>>16];
for(let [path,s] of Object.entries(files)){
 let a=enc(path),b=enc(s),crc=-1;
 for(let ch of b){crc^=ch;for(let j=0;j<8;j++)crc=(crc>>>1)^(crc&1?0xedb88320:0)}
 let fields=[20,0,0,0,33,...d(~crc),...d(b.length),...d(b.length),a.length,0];
 let head=pack(0x4b50,0x0403,...fields),entry=pack(0x4b50,0x0201,20,...fields,0,0,0,0,0,...d(n));
 parts.push(head,a,b);dir.push(entry,a);len+=entry.length+a.length;n+=head.length+a.length+b.length;
}
let blob=new Blob([...parts,...dir,pack(0x4b50,0x0605,0,0,dir.length/2,dir.length/2,...d(len),...d(n),0)],{type:ct+'sheet'});
if(bytesOnly)return blob;let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Kubera_test_responses.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
if(typeof module!=='undefined')module.exports=exportBook;