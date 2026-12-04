import {File} from 'expo-file-system';
import {workbookSheets} from './workbookImport';
import {checkImportFile,checkImportBytes,decodeImportFile,type ImportFileKind} from './importFileRules';
export async function pickImportFile(kind:ImportFileKind):Promise<{name:string;text:string}|null>{
 const picked=await File.pickFileAsync({multipleFiles:false});
 if(picked.canceled)return null;
 const file=picked.result;
 const size=file.size;checkImportFile(file.name,size,kind);
 return {name:file.name,text:decodeImportFile(file.name,size,await file.bytes(),kind)};
}

export async function pickWorkbook(){
 const picked=await File.pickFileAsync({multipleFiles:false});
 if(picked.canceled)return null;
 const file=picked.result,size=file.size;checkImportFile(file.name,size,'workbook');
 return {name:file.name,sheets:workbookSheets(checkImportBytes(file.name,size,await file.bytes(),'workbook'))};
}
