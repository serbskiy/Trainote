// Deployment candidate only. Not imported by Expo and not deployed automatically.
import {createClient} from 'npm:@supabase/supabase-js@2.119.2';
import {createDeleteAccountHandler} from './handler.mjs';
const url=Deno.env.get('SUPABASE_URL');
const publicKey=Deno.env.get('SUPABASE_ANON_KEY');
const adminKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
if(!url||!publicKey||!adminKey)throw Error('Missing server configuration');
const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const auth=createClient(url,publicKey,options);
const admin=createClient(url,adminKey,options);
const handler=createDeleteAccountHandler({
 webOrigin:Deno.env.get('TRAINOTE_ALLOWED_WEB_ORIGIN'),
 verify:async jwt=>{
  const {data,error}=await auth.auth.getUser(jwt);
  if(error||!data.user)return null;
  const claims=await auth.auth.getClaims(jwt);
  if(claims.error||!claims.data?.claims)return null;
  return {id:data.user.id,sub:claims.data.claims.sub,role:claims.data.claims.role,amr:claims.data.claims.amr};
 },
 prepare:async (id,digest)=>{
  const {data,error}=await admin.rpc('trainote_prepare_account_deletion',{p_owner:id,p_digest:digest});
  if(error)throw Error('Receipt preparation failed');
  return data===true;
 },
 status:async digest=>{
  const {data,error}=await admin.rpc('trainote_deletion_status',{p_digest:digest});
  if(error)throw Error('Receipt status unavailable');
  return data;
 },
 remove:async id=>{
  const {error}=await admin.auth.admin.deleteUser(id,false);
  if(error)throw Error('Account deletion not confirmed');
 },
});
// Deployment alone must not enable destructive actions before the release checklist is approved.
Deno.serve(req=>Deno.env.get('TRAINOTE_ENABLE_ACCOUNT_DELETION')==='true'?handler(req):new Response(JSON.stringify({code:'deletion_disabled'}),{status:503,headers:{'content-type':'application/json','cache-control':'no-store'}}));
