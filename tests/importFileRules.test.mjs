import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkImportFile,validateImportText,MAX_TEXT_IMPORT_BYTES} from '../src/utils/importFileRules.ts';
test('file import accepts text only, enforces size and strips UTF8 BOM',()=>{
 assert.doesNotThrow(()=>checkImportFile('Занятия.CSV',100,'table'));
 assert.doesNotThrow(()=>checkImportFile('note.md',100,'note'));
 assert.throws(()=>checkImportFile('workouts.xlsx',100,'table'));
 assert.throws(()=>checkImportFile('workouts.txt',MAX_TEXT_IMPORT_BYTES+1,'note'));
 assert.throws(()=>checkImportFile('empty.csv',0,'table'));
 assert.equal(validateImportText('\uFEFFЖим 60*3*10','note'),'Жим 60*3*10');
 assert.throws(()=>validateImportText('a\u0000b','table'));
 assert.throws(()=>validateImportText(' ','note'));
 assert.throws(()=>validateImportText('a'.repeat(100001),'note'));
});
