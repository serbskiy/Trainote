// Pure request handler, injected verified identity and privileged receipt/deletion adapters.
const RESPONSE_HEADERS={'content-type':'application/json; charset=utf-8','cache-control':'no-store'};
const result=(status,code,headers={})=>new Response(JSON.stringify({code}),{status,headers:{...RESPONSE_HEADERS,...headers}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const receiptPattern=/^[0-9a-f]{64}$/;
async function readBody(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')??'')||!req.body)return null;
 const reader=req.body.getReader();let n=0;const decoder=new TextDecoder();let value='';
 try{
  for(;;){const {done,value:chunk}=await reader.read();if(done)break;n+=chunk.byteLength;if(n>256){await reader.cancel();return null;}value+=decoder.decode(chunk,{stream:true});}
  value+=decoder.decode();const body=JSON.parse(value);
  return body&&typeof body==='object'&&!Array.isArray(body)?body:null;
 }catch{return null;}
 finally{reader.releaseLock();}
}
export async function receiptDigest(secret){
 if(typeof secret!=='string'||!receiptPattern.test(secret))throw Error('Invalid receipt');
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
export function createDeleteAccountHandler({verify,prepare,status,remove,webOrigin,now=()=>Date.now()}){
 return async req=>{
  const origin=req.headers.get('origin'),cors=origin&&origin===webOrigin?{'access-control-allow-origin':origin,'vary':'Origin','access-control-allow-headers':'authorization, apikey, content-type, x-client-info','access-control-allow-methods':'POST, OPTIONS'}:{};
  if(origin&&origin!==webOrigin)return result(403,'origin_not_allowed');
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST')return result(405,'method_not_allowed',cors);
  try{
   const body=await readBody(req);
   if(body?.action==='status'){
    if(Object.keys(body).length!==2||typeof body.receipt!=='string'||!receiptPattern.test(body.receipt))return result(400,'invalid_receipt',cors);
    // Possession of a random 256-bit receipt authorizes only this non-identifying status.
    const phase=await status(await receiptDigest(body.receipt));
    if(!['unknown','pending','deleted'].includes(phase))throw Error('Invalid receipt state');
    return result(200,phase==='deleted'?'account_deleted':phase,cors);
   }
   const match=(req.headers.get('authorization')??'').match(/^Bearer ([A-Za-z0-9_.-]{1,8192})$/i);
   if(!match)return result(401,'authentication_required',cors);
   const identity=await verify(match[1]);
   if(!identity||!uuid.test(identity.id)||identity.sub!==identity.id||identity.role!=='authenticated')return result(401,'authentication_required',cors);
   const seconds=Math.floor(now()/1000);
   const recent=Array.isArray(identity.amr)&&identity.amr.some(a=>a?.method==='password'&&Number.isInteger(a.timestamp)&&a.timestamp<=seconds&&a.timestamp>=seconds-300);
   if(!recent)return result(403,'reauthentication_required',cors);
   if(!body||Object.keys(body).length!==2||body.confirm!=='delete-my-account'||typeof body.receipt!=='string'||!receiptPattern.test(body.receipt))return result(400,'confirmation_required',cors);
   const digest=await receiptDigest(body.receipt);
   if(!await prepare(identity.id,digest))return result(409,'receipt_conflict',cors);
   // Never accept an owner id from the request. Only the verified caller may be removed.
   await remove(identity.id);
   // The database trigger, not a missing session or an optimistic API result, confirms deletion.
   if(await status(digest)!=='deleted')return result(503,'deletion_not_confirmed',cors);
   return result(200,'account_deleted',cors);
  }catch{return result(503,'deletion_not_confirmed',cors);}
 };
}
