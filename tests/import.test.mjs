import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseDelimited,parseRecords,parseWeek,prepareImport,classifyCalendarEvent} from '../src/utils/importData.ts';
test('CSV quoted delimiters, escaped quotes, newlines, TSV',()=>{
 assert.deepEqual(parseDelimited('name;notes\r\n"Тест; А";"строка 1\nстрока ""2"""'),[['name','notes'],['Тест; А','строка 1\nстрока "2"']]);
 assert.deepEqual(parseDelimited('Имя\tТелефон\nТест\t+79990000000'),[['Имя','Телефон'],['Тест','+79990000000']]);
});
test('client duplicate phone variants and blank phones',()=>{
 const rows=parseRecords('name;phone\nОдин;8 (999) 000-00-00\nДва;\nТри;\nДва;','clients');
 const p=prepareImport(rows,'clients',[{id:'a',name:'Старый',phone:'+79990000000',archived:0}],[]);
 assert.deepEqual(p.map(r=>r.state),['duplicate','ready','ready','duplicate']);
});
test('event matching and duplicate detection',()=>{
 const rows=parseRecords('title;date;time;duration;kind;participants\nТренировка;25.11.2026;9:00;60;personal;Тест\nТренировка;25.11.2026;9:00;60;personal;Тест\nВводная;2026-11-25;10:00;60;intro;','events');
 const p=prepareImport(rows,'events',[{id:'a',name:'Тест',phone:null,archived:0}],[]);
 assert.deepEqual(p.map(r=>r.state),['ready','duplicate','ready']);
 assert.equal(p[0].event.time,'09:00');
});
test('weekly grid respects explicit time and marks missing durations',()=>{
 const grid='ЕЖЕНЕДЕЛЬНИК\t\nДЕНЬ / ВРЕМЯ\t07:00–07:30\t07:30–08:00\t08:00–08:30\t00:00–00:30\nПонедельник\t"Завтрак\n07:00–08:00"\tSMART\t"Учёба"\t"Сон\n00:00–подъём"';
 const rows=parseWeek(grid,'2026-11-23');
 assert.equal(rows.length,4);assert.equal(rows[0].data.duration,'60');assert.equal(rows[1].data.duration,'30');assert.equal(rows[2].data.duration,'');assert.equal(rows[3].data.date,'2026-11-24');
 assert.deepEqual(prepareImport(rows,'week',[],[]).map(r=>r.state),['ready','ready','error','error']);
});

test('calendar import flags active overlaps without flagging cancelled events or exact duplicates as ready',()=>{
 const rows=parseRecords('title;date;time;duration;kind;status\nПервое;2026-11-25;09:00;60;task;scheduled\nВторое;2026-11-25;09:30;60;task;scheduled\nПервое;2026-11-25;09:00;60;task;scheduled\nОтмена;2026-11-25;09:15;60;task;cancelled\nПосле;2026-11-25;10:30;30;task;scheduled','events');
 const p=prepareImport(rows,'events',[],[]);
 assert.deepEqual(p.map(r=>[r.state,!!r.conflict]),[['ready',false],['ready',true],['duplicate',false],['ready',false],['ready',false]]);
});

test('schedule auto routes exact active clients and personal events without inventing clients',()=>{
 const clients=[{id:'a',name:'Анна',phone:null,archived:0},{id:'b',name:'Борис',phone:null,archived:0}];
 const e={title:'Анна + Борис',date:'2026-11-25',time:'10:00',duration:'',kind:'',status:'scheduled',participants:'',notes:''};
 assert.equal(classifyCalendarEvent(e,clients).kind,'split');assert.equal(classifyCalendarEvent(e,clients).participants,'Анна|Борис');
 assert.equal(classifyCalendarEvent({...e,title:'Анна'},clients).duration,'60');
 assert.equal(classifyCalendarEvent({...e,title:'Своя тренировка'},clients).kind,'own_workout');
 assert.equal(classifyCalendarEvent({...e,title:'Неизвестный'},clients).kind,'');
 const p=prepareImport([{id:'1',source:'1',data:e}],'week',clients,[]);assert.equal(p[0].state,'ready');assert.deepEqual(p[0].event.clientIds,['a','b']);
});
test('preamble above real headers is accepted with original row numbers',()=>{
 const rows=parseRecords('Расписание;\n\nНазвание;Дата;Время;Длительность;Категория\nВводная;2026-11-25;10:00;55;intro','events');
 assert.equal(rows[0].source,'Строка 4');
});

test('weekly grid defaults inferred personal session to 60 minutes and intro to 55',()=>{
 const rows=parseWeek('ДЕНЬ / ВРЕМЯ;09:00–09:30;10:00–10:30\nПонедельник;Анна тренировка;Вводная','2026-11-23');
 assert.equal(rows[0].data.duration,'60');assert.equal(rows[1].data.duration,'55');
});
