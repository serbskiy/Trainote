export const MAX_TEXT_IMPORT_BYTES=1_200_000;
export type ImportFileKind='table'|'note'|'calendar'|'workbook';
export const fileExtensions=(kind:ImportFileKind)=>kind==='table'?['csv','tsv','txt']:kind==='calendar'?['ics']:kind==='workbook'?['xlsx']:['txt','md'];
export function checkImportFile(name:string,size:number,kind:ImportFileKind){
 const ext=name.toLowerCase().split('.').pop()??'';
 if(!fileExtensions(kind).includes(ext))throw Error('Поддерживаемые файлы: '+fileExtensions(kind).join(', '));
 if(!Number.isSafeInteger(size)||size<1||size>(kind==='workbook'?5_000_000:MAX_TEXT_IMPORT_BYTES))throw Error('Файл пуст или превышает '+(kind==='workbook'?'5':'1,2')+' МБ');
}
export function validateImportText(raw:string,kind:ImportFileKind){
 const text=raw.replace(/^\uFEFF/,'');
 if(text.includes('\u0000'))throw Error('Нужен текстовый файл в кодировке UTF-8');
 if(!text.trim())throw Error('Файл пуст');
 if(text.length>(kind==='note'?100000:300000))throw Error('Файл слишком большой. Разделите его на части.');
 return text;
}

// Check actual bytes after the file is read; reject changed size and malformed UTF-8.
export function checkImportBytes(name:string,expected:number,bytes:Uint8Array,kind:ImportFileKind){
 checkImportFile(name,bytes.byteLength,kind);
 if(bytes.byteLength!==expected)throw Error('Размер файла изменился. Выберите файл повторно.');
 return bytes;
}
export function decodeImportFile(name:string,expected:number,bytes:Uint8Array,kind:ImportFileKind){
 checkImportBytes(name,expected,bytes,kind);
 let text:string;
 try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{throw Error('Нужен текстовый файл в кодировке UTF-8');}
 return validateImportText(text,kind);
}
