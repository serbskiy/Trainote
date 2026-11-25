import {test} from 'node:test';
import assert from 'node:assert/strict';
import {workspaceFileName,createWorkspaceLock} from '../src/db/workspace.ts';
const a='12345678-1234-1234-1234-123456789abc',b='12345678-1234-1234-1234-123456789def';
test('legacy and two accounts use distinct filenames',()=>{assert.equal(workspaceFileName(null),'trainote.db');assert.notEqual(workspaceFileName(a),workspaceFileName(b));assert.notEqual(workspaceFileName(a),workspaceFileName(null));assert.throws(()=>workspaceFileName('../trainote.db'));});
test('workspace cannot be changed while previous operations might still run',()=>{const l=createWorkspaceLock();assert.throws(()=>l.required());assert.equal(l.select(a),workspaceFileName(a));assert.equal(l.select(a),l.required());assert.throws(()=>l.select(b));assert.throws(()=>l.select(null));assert.equal(l.required(),workspaceFileName(a));});
