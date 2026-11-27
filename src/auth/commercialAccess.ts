// Commercial access model, deliberately not connected to screens or billing.
// Training blocks/legacy client subscriptions are unrelated to these grants.
export const COMMERCIAL_FEATURES=['cloud_sync','multi_device','advanced_analytics'] as const;
export type CommercialFeature=typeof COMMERCIAL_FEATURES[number];
export type CommercialGrant={owner:string;features:CommercialFeature[];validUntil:number};
const features:ReadonlySet<string>=new Set(COMMERCIAL_FEATURES);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Input must come from a trusted authenticated server adapter. Parsing is not authentication.
export function parseCommercialGrant(input:unknown):CommercialGrant{
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid commercial grant');
 const g=input as Record<string,unknown>;
 if(Object.keys(g).length!==3||typeof g.owner!=='string'||!uuid.test(g.owner)||typeof g.validUntil!=='number'||!Number.isSafeInteger(g.validUntil)||g.validUntil<=0||!Array.isArray(g.features)||g.features.some(f=>typeof f!=='string'||!features.has(f))||new Set(g.features).size!==g.features.length)throw Error('Invalid commercial grant');
 return {owner:g.owner.toLowerCase(),features:[...g.features] as CommercialFeature[],validUntil:g.validUntil};
}
// Future server-side enforcement is mandatory; this helper is only a policy candidate.
// Existing local data, backups and deletion must never be gated by payment.
export function commercialAccess(feature:CommercialFeature,owner:string|null,grant:unknown,now:number):boolean{
 if(!owner||!uuid.test(owner)||!Number.isSafeInteger(now)||now<0||!features.has(feature))return false;
 try{const g=parseCommercialGrant(grant);return g.owner===owner.toLowerCase()&&now<g.validUntil&&g.features.includes(feature);}catch{return false;}
}
