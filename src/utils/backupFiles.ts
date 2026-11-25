import {Share} from 'react-native';
export async function saveBackupFile(raw:string){
 await Share.share({message:raw,title:'Резервная копия Trainote'});
}
export function openBackupFile(_receive:(raw:string)=>void,_error:(message:string)=>void){
 throw Error('На телефоне вставьте текст копии вручную.');
}
