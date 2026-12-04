import 'react-native-url-polyfill/auto';
import {createClient,processLock} from '@supabase/supabase-js';
import {Platform} from 'react-native';
import {secureStorage} from './secureStorage';
import {boundedFetch} from './network';
import {authConfigState} from './configState';
import {localAcceptance} from '../db/workspace';
const url=process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const requestedConfig=authConfigState(url,key,process.env.EXPO_PUBLIC_ALLOW_LOCAL_AUTH==='true',process.env.EXPO_PUBLIC_REQUIRE_AUTH==='true');
const configState=localAcceptance&&requestedConfig!=='standalone'?'invalid':requestedConfig;
export const authConfigured=configState==='configured';
export const authMisconfigured=configState==='invalid';
export const authIssuer=authConfigured?new URL(url!).origin:null;
export const supabase=authConfigured?createClient(url!,key!,{global:{fetch:boundedFetch},auth:{
 ...(Platform.OS!=='web'?{storage:secureStorage,lock:processLock}:{}),
 autoRefreshToken:true,persistSession:true,detectSessionInUrl:false,
}}):null;
export async function checkAuthConnection(){
 if(!authConfigured)throw Error('Server not configured');
 const response=await boundedFetch(url!.replace(/\/$/,'')+'/auth/v1/health',{headers:{apikey:key!}},8000);
 if(!response.ok)throw Error('Health HTTP '+response.status);
}

// Separate in-memory client for reauthentication: never replace persisted session.
export function createDeletionReauthClient(){if(!authConfigured)throw Error('Auth unavailable');return createClient(url!,key!,{global:{fetch:boundedFetch},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});}
