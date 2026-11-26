import {File} from 'expo-file-system';
import {workbookSheets} from './workbookImport';
import {checkImportFile,validateImportText,type ImportFileKind} from './importFileRules';
export async function pickImportFile(kind:ImportFileKind):Promise<{name:string;text:string}|null>{
 const picked=await File.pickFileAsync({multipleFiles:false});
 if(picked.canceled)return null;
 const file=picked.result;
 checkImportFile(file.name,file.size,kind);
 return {name:file.name,text:validateImportText(await file.text(),kind)};
}

export async function pickWorkbook(){
 const picked=await File.pickFileAsync({multipleFiles:false});
 if(picked.canceled)return null;
 const file=picked.result;checkImportFile(file.name,file.size,'workbook');
 return {name:file.name,sheets:workbookSheets(await file.bytes())};
}
