import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readNotificationPreferences,DEFAULT_NOTIFICATION_PREFERENCES} from '../src/utils/notificationPreferences.ts';
test('notification preferences retain false values and fill new defaults',()=>{
 const p=readNotificationPreferences('{"enabled":false,"sound":false,"upcoming":"false","unknown":true}');
 assert.equal(p.enabled,false);assert.equal(p.sound,false);assert.equal(p.upcoming,true);assert.equal(p.wellbeing,false);
 assert.equal(Object.hasOwn(p,'unknown'),false);
 assert.deepEqual(readNotificationPreferences(JSON.stringify(p)),p);
});
test('malformed persisted settings fall back safely',()=>{
 for(const raw of [null,'broken','[]','null','true'])assert.deepEqual(readNotificationPreferences(raw),DEFAULT_NOTIFICATION_PREFERENCES);
});
