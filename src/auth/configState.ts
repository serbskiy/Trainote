// Production must not silently fall back to the standalone legacy workspace.
export function authConfigState(url:string|undefined,key:string|undefined,allowLocal:boolean,requireAuth:boolean):'standalone'|'configured'|'invalid'{
 const address=url?.trim(),publishable=key?.trim();
 if(!address&&!publishable&&!requireAuth)return 'standalone';
 if(!address||!/^https?:\/\//.test(address)||!publishable?.startsWith('sb_publishable_')||publishable.length<16||/\s/.test(publishable))return 'invalid';
 try{
  const parsed=new URL(address);
  if(parsed.username||parsed.password||parsed.search||parsed.hash||parsed.pathname!=='/')return 'invalid';
  if(parsed.protocol==='https:')return 'configured';
  if(parsed.protocol!=='http:'||!allowLocal)return 'invalid';
  if(parsed.hostname==='localhost'||parsed.hostname==='127.0.0.1'||/^192\.168\.\d{1,3}\.\d{1,3}$/.test(parsed.hostname))return 'configured';
  return 'invalid';
 }catch{return 'invalid';}
}
