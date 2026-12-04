import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restDeadline,restRemaining,adjustRest,formatRest} from '../src/utils/restTimer.ts';
test('rest timer is based on absolute time and catches up after suspension',()=>{
 const start=100000,d=restDeadline(start,120);
 assert.equal(restRemaining(d,start),120);
 assert.equal(restRemaining(d,start+60500),60);
 assert.equal(restRemaining(d,start+150000),0);
 assert.equal(formatRest(125),'02:05');
 assert.equal(restRemaining(adjustRest(d,start+60000,15),start+60000),75);
 assert.equal(restRemaining(adjustRest(d,start+115000,-15),start+115000),0);
 assert.throws(()=>restDeadline(start,1801));
});
