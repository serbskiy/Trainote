import {parseDeletionRecord} from './deletionCoordinator.ts';
// Do not expose the receipt to UI, logs, or error reporting.
export type DeletionStartupState='ready'|'pending'|'blocked';
export async function inspectDeletionStartup(read:()=>Promise<string|null>):Promise<DeletionStartupState>{
 try{return parseDeletionRecord(await read())?'pending':'ready';}
 catch{return 'blocked';}
}
