import * as SecureStore from 'expo-secure-store';
import {randomUUID} from 'expo-crypto';
// Session JSON can exceed the per-item Keychain limit. Commit a manifest only after all chunks exist.
type Manifest={generation:string;count:number};
async function manifest(key:string):Promise<Manifest|null>{
 const value=await SecureStore.getItemAsync(key);
 if(!value)return null;
 try{const m=JSON.parse(value) as Manifest;return /^[a-f0-9-]+$/i.test(m.generation)&&Number.isInteger(m.count)&&m.count>0&&m.count<=1000?m:null;}catch{return null;}
}
const part=(key:string,m:Manifest,i:number)=>key+'.'+m.generation+'.'+i;
async function clear(key:string,m:Manifest|null){if(m)for(let i=0;i<m.count;i++)await SecureStore.deleteItemAsync(part(key,m,i));}
export const secureStorage={
 async getItem(key:string){const m=await manifest(key);if(!m)return null;let result='';for(let i=0;i<m.count;i++){const chunk=await SecureStore.getItemAsync(part(key,m,i));if(chunk===null)return null;result+=chunk;}return result;},
 async setItem(key:string,value:string){
  const old=await manifest(key),chunks=value.match(/[\s\S]{1,500}/g)??[''];
  const m={generation:randomUUID(),count:chunks.length};
  if(m.count>1000)throw new Error('Session storage limit exceeded');
  try{for(let i=0;i<chunks.length;i++)await SecureStore.setItemAsync(part(key,m,i),chunks[i]);await SecureStore.setItemAsync(key,JSON.stringify(m));}
  catch(e){await clear(key,m);throw e;}
  await clear(key,old);
 },
 async removeItem(key:string){const old=await manifest(key);await SecureStore.deleteItemAsync(key);await clear(key,old);},
};
