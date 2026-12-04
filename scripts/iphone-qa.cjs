// Local iPhone QA only; never deploy, sign, install dependencies, or modify .env.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
function acceptanceEnv(parent){
 const env={...parent};
 // On Windows environment variable names can be case-insensitive.
 for(const key of Object.keys(env)){
  const name=key.toUpperCase();
  if(name.startsWith('EXPO_PUBLIC_')||['EXPO_NO_DOTENV','EXPO_NO_CLIENT_ENV_VARS','NODE_ENV','CI','EXPO_PACKAGER_PROXY_URL'].includes(name))delete env[key];
 }
 return {...env,EXPO_NO_DOTENV:'1',EXPO_PUBLIC_LOCAL_ACCEPTANCE:'true',EXPO_PUBLIC_REQUIRE_AUTH:'false',EXPO_PUBLIC_ENABLE_NATIVE_ARCHIVE_RESTORE:'false',EXPO_PUBLIC_ENABLE_NATIVE_ACCOUNT_DELETION:'false'};
}
function main(){
 if(process.versions.node.split('.')[0]!=='24'){console.error('Use Node.js 24, matching Trainote CI.');return 1;}
 const root=path.resolve(__dirname,'..');
 const cli=path.join(root,'node_modules','expo','bin','cli');
 if(!fs.existsSync(cli)){console.error('Run npm ci in the candidate checkout first.');return 1;}
 console.log('Trainote local acceptance: synthetic database; no Supabase, cold restore or account deletion. Use a test-only device/project profile.');
 const result=spawnSync(process.execPath,[cli,'start','--go','--lan','--clear'],{cwd:root,env:acceptanceEnv(process.env),stdio:'inherit'});
 if(result.error)console.error(result.error.message);
 return result.status??1;
}
if(require.main===module)process.exitCode=main();
module.exports={acceptanceEnv};
