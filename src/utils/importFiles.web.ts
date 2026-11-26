import {checkImportFile,validateImportText,fileExtensions,type ImportFileKind} from './importFileRules';
export function pickImportFile(kind:ImportFileKind):Promise<{name:string;text:string}|null>{
 return new Promise((resolve,reject)=>{
  const input=document.createElement('input');input.type='file';input.accept=fileExtensions(kind).map(e=>'.'+e).join(',');input.style.display='none';document.body.appendChild(input);
  input.addEventListener('cancel',()=>{input.remove();resolve(null);},{once:true});
  input.addEventListener('change',()=>{const f=input.files?.[0];input.remove();if(!f){resolve(null);return;}try{checkImportFile(f.name,f.size,kind);void f.text().then(text=>resolve({name:f.name,text:validateImportText(text,kind)})).catch(reject);}catch(e){reject(e);}},{once:true});
  input.click();
 });
}
