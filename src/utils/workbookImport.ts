import * as XLSX from 'xlsx';
import Papa from 'papaparse';
export type WorkbookSheet={name:string;csv:string};
export const MAX_XLSX_BYTES=5_000_000;
// Bound ZIP expansion before passing untrusted files to the workbook parser.
// Reject ZIP64, multi-disk, encrypted archives, and missing central directory.
export function checkWorkbookZip(bytes:Uint8Array){
 if(bytes.length<22||bytes.length>MAX_XLSX_BYTES)throw Error('Размер XLSX: до 5 МБ');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===bytes.length){end=i;break;}
 if(end<0)throw Error('Некорректный архив XLSX');
 const count=v.getUint16(end+10,true),size=v.getUint32(end+12,true),offset=v.getUint32(end+16,true);
 if(v.getUint16(end+4,true)||v.getUint16(end+6,true)||v.getUint16(end+8,true)!==count||count>1024||offset+size!==end)throw Error('Неподдерживаемая структура XLSX');
 let pos=offset,total=0;
 for(let i=0;i<count;i++){
  if(pos+46>end||v.getUint32(pos,true)!==0x02014b50)throw Error('Повреждённый XLSX');
  const flags=v.getUint16(pos+8,true),method=v.getUint16(pos+10,true),compressed=v.getUint32(pos+20,true),expanded=v.getUint32(pos+24,true),local=v.getUint32(pos+42,true);
  if(flags&1||![0,8].includes(method)||expanded>8_000_000||compressed>bytes.length||local+30>offset||v.getUint32(local,true)!==0x04034b50)throw Error('Неподдерживаемая запись XLSX');
  total+=expanded;if(total>20_000_000)throw Error('Распакованный XLSX слишком большой');
  pos+=46+v.getUint16(pos+28,true)+v.getUint16(pos+30,true)+v.getUint16(pos+32,true);
 }
 if(pos!==end)throw Error('Некорректный каталог XLSX');
}
export function workbookSheets(bytes:Uint8Array):WorkbookSheet[]{
 checkWorkbookZip(bytes);
 const book=XLSX.read(bytes,{type:'array',cellDates:false,cellFormula:false,cellHTML:false,cellStyles:false,sheetRows:1002});
 if(book.SheetNames.length>30)throw Error('Не более 30 листов в файле');
 return book.SheetNames.flatMap(name=>{
  const sheet=book.Sheets[name],ref=sheet?.['!ref'];if(!sheet||!ref)return [];
  const range=XLSX.utils.decode_range(sheet['!fullref']??ref);
  if(range.e.r-range.s.r>=1001||range.e.c-range.s.c>=64)throw Error('Лист «'+name+'»: не более 1001 строки и 64 столбцов');
  const rows=XLSX.utils.sheet_to_json<string[]>(sheet,{header:1,raw:false,defval:'',blankrows:true});
  const csv=Papa.unparse(rows,{delimiter:'\t',newline:'\n'});
  if(csv.length>300000)throw Error('Лист «'+name+'» слишком большой');
  return csv.trim()?[{name,csv}]:[];
 });
}
