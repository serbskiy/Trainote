// Staged transport: use a fixed configured endpoint, never a URL from a receipt record.
type Send=(input:string,init:RequestInit)=>Promise<Response>;
const validReceipt=/^[0-9a-f]{64}$/;
export function createDeletionTransport(issuer:string,publishableKey:string,send:Send){
 const endpoint=issuer.replace(/\/$/,'')+'/functions/v1/delete-account';
 async function post(body:object,token?:string){
  const response=await send(endpoint,{method:'POST',headers:{'content-type':'application/json',apikey:publishableKey,...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body),redirect:'error',cache:'no-store'});
  if(response.status!==200)return 'unknown' as const;
  const payload:unknown=await response.json();
  if(!payload||typeof payload!=='object'||Array.isArray(payload)||Object.keys(payload).length!==1)return 'unknown' as const;
  return (payload as Record<string,unknown>).code==='account_deleted'?'deleted' as const:'unknown' as const;
 }
 return {
  async request(receipt:string,accessToken:string){
   if(!validReceipt.test(receipt)||!accessToken)throw Error('Invalid deletion request');
   return post({confirm:'delete-my-account',receipt},accessToken);
  },
  async status(receipt:string){
   if(!validReceipt.test(receipt))throw Error('Invalid deletion receipt');
   return post({action:'status',receipt});
  },
 };
}
