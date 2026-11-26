export const MAX_TEXT_IMPORT_BYTES=1_200_000;
export type ImportFileKind='table'|'note'|'calendar'|'workbook';
export const fileExtensions=(kind:ImportFileKind)=>kind==='table'?['csv','tsv','txt']:kind==='calendar'?['ics']:kind==='workbook'?['xlsx']:['txt','md'];
export function checkImportFile(name:string,size:number,kind:ImportFileKind){
 const ext=name.toLowerCase().split('.').pop()??'';
 if(!fileExtensions(kind).includes(ext))throw Error('Поддерживаемые файлы: '+fileExtensions(kind).join(', '));
 if(!Number.isFinite(size)||size<1||size>(kind==='workbook'?5_000_000:MAX_TEXT_IMPORT_BYTES))throw Error('Файл пуст или превышает '+(kind==='workbook'?'5':'1,2')+' МБ');
}
export function validateImportText(raw:string,kind:ImportFileKind){
 const text=raw.replace(/^\uFEFF/,'');
 if(text.includes('\u0000'))throw Error('Нужен текстовый файл в кодировке UTF-8');
 if(!text.trim())throw Error('Файл пуст');
 if(text.length>(kind==='note'?100000:300000))throw Error('Файл слишком большой. Разделите его на части.');
 return text;
}
