import {supabase} from './client';
import {createCommercialReader} from './commercialReader';
// Staged read-only adapter; not mounted in the product and not a billing authority.
export function createNativeCommercialReader(){
 const client=supabase;if(!client)throw Error('Account required');
 const reader=createCommercialReader({
  async owner(){const {data,error}=await client.auth.getUser();if(error)throw Error('Identity unavailable');return data.user?.id??null;},
  async read(){const {data,error}=await client.rpc('trainote_my_commercial_grant');if(error)throw Error('Grant unavailable');return data;},
 });
 const {data:{subscription}}=client.auth.onAuthStateChange(()=>reader.invalidate());
 return {refresh:reader.refresh,dispose(){reader.invalidate();subscription.unsubscribe();}};
}
