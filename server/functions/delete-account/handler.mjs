// Pure request handler, injected verified identity and privileged deletion adapters.
const RESPONSE_HEADERS={'content-type':'application/json; charset=utf-8','cache-control':'no-store'};
const result=(status,code,headers={})=>new Response(JSON.stringify({code}),{status,headers:{...RESPONSE_HEADERS,...headers}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function readConfirmation(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')??''))return false;
 if(!req.body)return false;
 const reader=req.body.getReader();let n=0;const decoder=new TextDecoder();let value='';
 try{
  for(;;){const {done,value:chunk}=await reader.read();if(done)break;n+=chunk.byteLength;if(n>256){await reader.cancel();return false;}value+=decoder.decode(chunk,{stream:true});}
  value+=decoder.decode();const body=JSON.parse(value);
  return !!body&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).length===1&&body.confirm==='delete-my-account';
 }catch{return false;}
 finally{reader.releaseLock();}
}
export function createDeleteAccountHandler({verify,remove,webOrigin,now=()=>Date.now()}){
 return async req=>{
  const origin=req.headers.get('origin'),cors=origin&&origin===webOrigin?{'access-control-allow-origin':origin,'vary':'Origin','access-control-allow-headers':'authorization, apikey, content-type, x-client-info','access-control-allow-methods':'POST, OPTIONS'}:{};
  if(origin&&origin!==webOrigin)return result(403,'origin_not_allowed');
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST')return result(405,'method_not_allowed',cors);
  const match=(req.headers.get('authorization')??'').match(/^Bearer ([A-Za-z0-9_.-]{1,8192})$/i);
  if(!match)return result(401,'authentication_required',cors);
  try{
   // verify must validate the bearer token against Supabase Auth and verify its signed claims.
   const identity=await verify(match[1]);
   if(!identity||!uuid.test(identity.id)||identity.sub!==identity.id||identity.role!=='authenticated')return result(401,'authentication_required',cors);
   const seconds=Math.floor(now()/1000);
   const recent=Array.isArray(identity.amr)&&identity.amr.some(a=>a?.method==='password'&&Number.isInteger(a.timestamp)&&a.timestamp<=seconds&&a.timestamp>=seconds-300);
   if(!recent)return result(403,'reauthentication_required',cors);
   if(!await readConfirmation(req))return result(400,'confirmation_required',cors);
   // No user ID from the request is accepted. Only the verified caller may be removed.
   await remove(identity.id);
   return result(200,'account_deleted',cors);
  }catch{return result(503,'deletion_not_confirmed',cors);}
 };
}
