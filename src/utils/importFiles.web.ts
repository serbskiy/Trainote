import {workbookSheets} from './workbookImport';
import {checkImportFile,checkImportBytes,decodeImportFile,fileExtensions,type ImportFileKind} from './importFileRules';
export function pickImportFile(kind:ImportFileKind):Promise<{name:string;text:string}|null>{
 return new Promise((resolve,reject)=>{
  const input=document.createElement('input');input.type='file';input.accept=fileExtensions(kind).map(e=>'.'+e).join(',');input.style.display='none';document.body.appendChild(input);
  input.addEventListener('cancel',()=>{input.remove();resolve(null);},{once:true});
  input.addEventListener('change',()=>{const f=input.files?.[0];input.remove();if(!f){resolve(null);return;}try{checkImportFile(f.name,f.size,kind);void f.arrayBuffer().then(buffer=>resolve({name:f.name,text:decodeImportFile(f.name,f.size,new Uint8Array(buffer),kind)})).catch(reject);}catch(e){reject(e);}},{once:true});
  input.click();
 });
}

export function pickWorkbook():Promise<{name:string;sheets:ReturnType<typeof workbookSheets>}|null>{
 return new Promise((resolve,reject)=>{
  const input=document.createElement('input');input.type='file';input.accept='.xlsx';input.style.display='none';document.body.appendChild(input);
  input.addEventListener('cancel',()=>{input.remove();resolve(null);},{once:true});
  input.addEventListener('change',()=>{const file=input.files?.[0];input.remove();if(!file){resolve(null);return;}try{checkImportFile(file.name,file.size,'workbook');void file.arrayBuffer().then(buffer=>resolve({name:file.name,sheets:workbookSheets(checkImportBytes(file.name,file.size,new Uint8Array(buffer),'workbook'))})).catch(reject);}catch(e){reject(e);}},{once:true});
  input.click();
 });
}
