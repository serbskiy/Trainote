import {test} from 'node:test';
import assert from 'node:assert/strict';
import {workspaceFileName,createWorkspaceLock} from '../src/db/workspace.ts';
import {authConfigState} from '../src/auth/configState.ts';
const a='12345678-1234-1234-1234-123456789abc',b='12345678-1234-1234-1234-123456789def';
test('legacy and two accounts use distinct filenames',()=>{assert.equal(workspaceFileName(null),'trainote.db');assert.notEqual(workspaceFileName(a),workspaceFileName(b));assert.notEqual(workspaceFileName(a),workspaceFileName(null));assert.throws(()=>workspaceFileName('../trainote.db'));});
test('workspace cannot be changed while previous operations might still run',()=>{const l=createWorkspaceLock();assert.throws(()=>l.required());assert.equal(l.select(a),workspaceFileName(a));assert.equal(l.select(a),l.required());assert.throws(()=>l.select(b));assert.throws(()=>l.select(null));assert.equal(l.required(),workspaceFileName(a));});

test('auth configuration distinguishes intentional standalone mode and invalid production configuration',()=>{
 const key='sb_publishable_example';
 assert.equal(authConfigState(undefined,undefined,false,false),'standalone');
 assert.equal(authConfigState(undefined,undefined,false,true),'invalid');
 assert.equal(authConfigState('https://example.test',undefined,false,false),'invalid');
 assert.equal(authConfigState('https://example.test',key,false,true),'configured');
 assert.equal(authConfigState('http://127.0.0.1:54321',key,true,true),'configured');
 assert.equal(authConfigState('http://192.168.1.5:54321',key,true,true),'configured');
 for(const url of ['http://127.0.0.1:54321','https://','https://user@example.test','https://example.test/?x=1','https://example.test/path','http://example.test']){
  assert.equal(authConfigState(url,key,false,true),'invalid',url);
 }
 assert.equal(authConfigState('https://example.test','invalid',false,true),'invalid');
});
