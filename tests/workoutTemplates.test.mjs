import {test} from 'node:test';
import assert from 'node:assert/strict';
import {templateFromRows,rowsFromTemplate,parseTemplate,templateName,parseStoredTemplate,encodeStoredTemplate,templateVisibleTo} from '../src/utils/workoutTemplates.ts';
test('shared template keeps exercise targets but never client weights or comments',()=>{
 const rows=[{name:'Жим',load:'90',sets:'3',reps:'10',raw:'Личное замечание'},{name:'Тяга',load:'',sets:'',reps:'',raw:'Личное',setDetails:[{load:'120',reps:'8'},{load:'130',reps:'6'}]}];
 const t=templateFromRows(rows);
 assert.deepEqual(t,[{name:'Жим',sets:'3',reps:'10'},{name:'Тяга',sets:'',reps:'',individualReps:['8','6']}]);
 assert.deepEqual(parseTemplate(JSON.stringify(t)),t);
 const draft=rowsFromTemplate(t);assert.equal(draft[0].load,'');assert.equal(draft[0].raw,'');assert.deepEqual(draft[1].setDetails,[{load:'',reps:'8'},{load:'',reps:'6'}]);
 draft[1].setDetails[0].reps='12';assert.equal(t[1].individualReps[0],'8');
});
test('invalid and oversized template input is rejected',()=>{
 assert.throws(()=>parseTemplate('[{"name":"Жим","sets":"0","reps":"10"}]'));
 assert.throws(()=>parseTemplate('[{"name":"Жим","sets":"3","reps":"10","load":"90"}]'));
 assert.throws(()=>parseTemplate('[]'));assert.throws(()=>templateName('  '));
});

test('templates preserve units but not actual loads',()=>{
 const rows=[{name:'Жим',unit:'lb',load:'135',sets:'3',reps:'10',raw:'личное'},{name:'Гравитрон',unit:'assistance_kg',load:'',sets:'',reps:'',raw:'',setDetails:[{load:'40',reps:'8'}]}];
 const draft=rowsFromTemplate(parseTemplate(JSON.stringify(templateFromRows(rows))));
 assert.equal(draft[0].unit,'lb');assert.equal(draft[0].load,'');assert.equal(draft[1].unit,'assistance_kg');assert.equal(draft[1].setDetails[0].load,'');
});

test('template preserves explicit exercise identity without personal loads',()=>{
 const t=templateFromRows([{name:'Жим',catalogId:'custom-a',load:'90',sets:'3',reps:'10',raw:'личное'}]);
 assert.equal(rowsFromTemplate(parseTemplate(JSON.stringify(t)))[0].catalogId,'custom-a');
 assert.equal(rowsFromTemplate(t)[0].load,'');
});

test('individual-set templates preserve identity and reject invalid IDs',()=>{
 const t=templateFromRows([{name:'Тяга',catalogId:'custom-b',load:'',sets:'',reps:'',raw:'',setDetails:[{load:'100',reps:'8'},{load:'110',reps:'6'}]}]);
 const draft=rowsFromTemplate(parseTemplate(JSON.stringify(t)));
 assert.equal(draft[0].catalogId,'custom-b');
 assert.deepEqual(draft[0].setDetails,[{load:'',reps:'8'},{load:'',reps:'6'}]);
 assert.throws(()=>parseTemplate(JSON.stringify([{name:'Тяга',catalogId:'',sets:'3',reps:'8'}])));
});

test('legacy templates are shared; personal templates visible only for their client',()=>{
 const rows=[{name:'Жим',sets:'3',reps:'10'}];const shared=parseStoredTemplate(JSON.stringify(rows));const a=parseStoredTemplate(encodeStoredTemplate('a',rows));
 assert.equal(shared.clientId,null);assert.equal(templateVisibleTo(shared,'b'),true);assert.equal(templateVisibleTo(a,'a'),true);assert.equal(templateVisibleTo(a,'b'),false);assert.equal(templateVisibleTo(a,null),false);
 const b=parseStoredTemplate(encodeStoredTemplate('b',a.rows));b.rows[0].reps='12';assert.equal(a.rows[0].reps,'10');assert.throws(()=>parseStoredTemplate(JSON.stringify({version:2,clientId:'a',rows})));assert.throws(()=>parseStoredTemplate(JSON.stringify({version:1,clientId:'',rows})));assert.throws(()=>parseStoredTemplate(JSON.stringify({version:1,clientId:'a',rows:[{...rows[0],load:'90'}]})));
});
