import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorkspaceLock,workspaceFileName,isLocalAcceptance} from '../src/db/workspace.ts';
import launcher from '../scripts/iphone-qa.cjs';
const owner='12345678-1234-1234-1234-123456789abc';
test('local acceptance workspace is separate from normal and account databases',()=>{
 const qa=createWorkspaceLock(true),normal=createWorkspaceLock();
 assert.equal(qa.select(null),'trainote-local-acceptance.db');
 assert.notEqual(qa.required(),normal.select(null));
 assert.equal(workspaceFileName(null),'trainote.db');
 assert.throws(()=>qa.select(owner));
 assert.equal(qa.required(),'trainote-local-acceptance.db');
});
test('local acceptance cannot reserve normal maintenance or account cleanup',()=>{
 const qa=createWorkspaceLock(true);
 assert.throws(()=>qa.reserveColdMaintenance(null));
 assert.throws(()=>qa.reserveColdCleanup(owner));
 assert.throws(()=>qa.select(owner));
 assert.equal(qa.current(),null);
 assert.equal(qa.select(null),'trainote-local-acceptance.db');
});
test('iPhone launcher strips inherited public config and dotenv, without mutating parent',()=>{
 const source={PATH:'/test',EXPO_PUBLIC_SUPABASE_URL:'https://example.test',expo_public_supabase_publishable_key:'fake',EXPO_PUBLIC_REQUIRE_AUTH:'true',EXPO_PUBLIC_ENABLE_NATIVE_ARCHIVE_RESTORE:'true',EXPO_PUBLIC_ENABLE_NATIVE_ACCOUNT_DELETION:'true',EXPO_NO_CLIENT_ENV_VARS:'1',NODE_ENV:'production',CI:'1'};
 const env=launcher.acceptanceEnv(source);
 assert.equal(env.PATH,'/test');assert.equal(env.EXPO_NO_DOTENV,'1');
 assert.equal(env.EXPO_PUBLIC_LOCAL_ACCEPTANCE,'true');assert.equal(env.EXPO_PUBLIC_REQUIRE_AUTH,'false');
 assert.equal(env.EXPO_PUBLIC_ENABLE_NATIVE_ARCHIVE_RESTORE,'false');assert.equal(env.EXPO_PUBLIC_ENABLE_NATIVE_ACCOUNT_DELETION,'false');
 for(const key of ['EXPO_PUBLIC_SUPABASE_URL','expo_public_supabase_publishable_key','EXPO_NO_CLIENT_ENV_VARS','NODE_ENV','CI'])assert.equal(env[key],undefined,key);
 assert.equal(source.EXPO_PUBLIC_REQUIRE_AUTH,'true');
});

test('embedded QA release flag must be explicit; normal release stays normal',()=>{
 assert.equal(isLocalAcceptance(false,'true',undefined),false);
 assert.equal(isLocalAcceptance(false,undefined,'true'),false);
 assert.equal(isLocalAcceptance(false,'true','true'),true);
 assert.equal(isLocalAcceptance(true,'true',undefined),true);
 assert.equal(isLocalAcceptance(false,undefined,undefined),false);
});
