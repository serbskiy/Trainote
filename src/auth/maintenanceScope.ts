import {workspaceFileName} from '../db/workspace.ts';
import {parseMaintenanceIntent,type MaintenanceIntent} from './maintenanceStartup.ts';
export function maintenanceIntentForFile(file:string,issuer:string|null):MaintenanceIntent{
 if(file===workspaceFileName(null)&&issuer===null)return {version:1,owner:null,issuer:null};
 const m=/^trainote-account-([0-9a-f-]+)\.db$/.exec(file);
 if(!m||!issuer||workspaceFileName(m[1])!==file)throw Error('Invalid maintenance workspace');
 const intent=parseMaintenanceIntent(JSON.stringify({version:1,owner:m[1],issuer}));
 if(!intent)throw Error('Invalid maintenance workspace');
 return intent;
}
