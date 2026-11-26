import 'react-native-url-polyfill/auto';
import {createClient,processLock} from '@supabase/supabase-js';
import {Platform} from 'react-native';
import {secureStorage} from './secureStorage';
import {boundedFetch} from './network';
import {authConfigState} from './configState';
const url=process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
export const authConfigured=Boolean(url&&key?.startsWith('sb_publishable_')&&(/^https:\/\//.test(url)||(/^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3})(:\d+)?\/?$/.test(url)&&process.env.EXPO_PUBLIC_ALLOW_LOCAL_AUTH==='true')));
export const authMisconfigured=Boolean(url||key||process.env.EXPO_PUBLIC_REQUIRE_AUTH==='true')&&!authConfigured;
export const supabase=authConfigured?createClient(url!,key!,{global:{fetch:boundedFetch},auth:{
 ...(Platform.OS!=='web'?{storage:secureStorage,lock:processLock}:{}),
 autoRefreshToken:true,persistSession:true,detectSessionInUrl:false,
}}):null;
export async function checkAuthConnection(){
 if(!authConfigured)throw Error('Server not configured');
 const response=await boundedFetch(url!.replace(/\/$/,'')+'/auth/v1/health',{headers:{apikey:key!}},8000);
 if(!response.ok)throw Error('Health HTTP '+response.status);
}
