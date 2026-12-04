// No persistent paid access cache: absence or failed verification means unavailable.
// Local planner, archive and deletion must not depend on this adapter.
import {parseCommercialGrant,type CommercialGrant} from './commercialAccess.ts';
type Source={owner:()=>Promise<string|null>;read:()=>Promise<unknown>};
export function createCommercialReader(source:Source,now:()=>number=Date.now){
 let generation=0;
 return {
  invalidate(){generation++;},
  async refresh(expected:string):Promise<CommercialGrant|null>{
   const token=++generation;
   try{
    const owner=await source.owner();
    if(token!==generation||!owner||owner.toLowerCase()!==expected.toLowerCase())return null;
    const raw=await source.read();
    if(token!==generation||raw===null)return null;
    const grant=parseCommercialGrant(raw);
    const after=await source.owner();
    if(token!==generation||after?.toLowerCase()!==owner.toLowerCase()||grant.owner!==owner.toLowerCase()||grant.validUntil<=now())return null;
    return grant;
   }catch{return null;}
  },
 };
}
