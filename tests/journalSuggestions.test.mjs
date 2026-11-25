import {test} from 'node:test';
import assert from 'node:assert/strict';
import {searchExercises} from '../src/utils/exerciseSearch.ts';
test('Russian abbreviated exercise search',()=>{const names=searchExercises('болг').map(e=>e.name);assert.ok(names.includes('Болгарские выпады'));assert.ok(names.includes('Болгарская тяга'));});
