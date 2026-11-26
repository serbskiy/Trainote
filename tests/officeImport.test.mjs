import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {workbookSheets,checkWorkbookZip} from '../src/utils/workbookImport.ts';
import {calendarRows} from '../src/utils/calendarImport.ts';
import {parseRecords,prepareImport} from '../src/utils/importData.ts';
const ics=(...events)=>['BEGIN:VCALENDAR','VERSION:2.0',...events.flatMap(e=>['BEGIN:VEVENT',...e,'END:VEVENT']),'END:VCALENDAR',''].join('\r\n');
test('Excel sheets become separate editable import sources without evaluating formulas',()=>{
 const b=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(b,XLSX.utils.aoa_to_sheet([['Имя','Телефон'],['Анна','+70000000000']]),'Клиенты');
 XLSX.utils.book_append_sheet(b,XLSX.utils.aoa_to_sheet([['Имя','Заметки'],['Борис','строка\nдве']]),'Другие');
 const bytes=new Uint8Array(XLSX.write(b,{type:'array',bookType:'xlsx'}));
 const sheets=workbookSheets(bytes);
 assert.deepEqual(sheets.map(s=>s.name),['Клиенты','Другие']);
 assert.equal(parseRecords(sheets[0].csv,'clients')[0].data.name,'Анна');
 assert.equal(parseRecords(sheets[1].csv,'clients')[0].data.notes,'строка\nдве');
 assert.throws(()=>checkWorkbookZip(new Uint8Array(100)));
 const oversized=XLSX.utils.book_new(),sheet=XLSX.utils.aoa_to_sheet([['Имя']]);sheet['!ref']='A1:A1002';XLSX.utils.book_append_sheet(oversized,sheet,'Большой');
 assert.throws(()=>workbookSheets(new Uint8Array(XLSX.write(oversized,{type:'array',bookType:'xlsx'}))));
});
test('ICS converts UTC to device time, preserves cancellation and requires category review',()=>{
 const raw=ics(['UID:a','DTSTART:20261127T100000Z','DTEND:20261127T110000Z','SUMMARY:Анна','DESCRIPTION:Тест','STATUS:CANCELLED']);
 const result=calendarRows(raw),r=result.rows[0];
 const date=new Date('2026-11-27T10:00:00Z');
 assert.equal(r.data.time,String(date.getHours()).padStart(2,'0')+':00');
 assert.equal(r.data.duration,'60');assert.equal(r.data.status,'cancelled');assert.equal(r.data.kind,'');
 assert.equal(prepareImport(result.rows,'events',[],[])[0].state,'error');
 assert.equal(result.warnings.length,0);
});
test('unsupported recurrence and all-day and unresolved zones are disclosed rather than guessed',()=>{
 const result=calendarRows(ics(['UID:a','DTSTART:20261127T100000Z','DURATION:PT1H','RRULE:FREQ=DAILY','SUMMARY:Повтор'],['UID:b','DTSTART;VALUE=DATE:20261127','DTEND;VALUE=DATE:20261128','SUMMARY:День'],['UID:c','DTSTART;TZID=Unknown/Zone:20261127T100000','DURATION:PT1H','SUMMARY:Зона']));
 assert.equal(result.rows.length,0);assert.equal(result.warnings.length,3);
 const duration=calendarRows(ics(['UID:d','DTSTART:20261127T100000','DURATION:PT45M','SUMMARY:Тест']));
 assert.equal(duration.rows[0].data.duration,'45');
});

test('ICS finite recurrence handles EXDATE, moved and cancelled instances and RDATE',()=>{
 const raw=ics(
 ['UID:series','DTSTART:20261102T100000','DURATION:PT1H','RRULE:FREQ=WEEKLY;COUNT=5;BYDAY=MO','EXDATE:20261109T100000','RDATE:20261112T100000','SUMMARY:Тренировка'],
 ['UID:series','RECURRENCE-ID:20261116T100000','DTSTART:20261117T120000','DURATION:PT45M','SUMMARY:Перенос'],
 ['UID:series','RECURRENCE-ID:20261123T100000','STATUS:CANCELLED']
 );
 const r=calendarRows(raw,{from:'2026-11-01',to:'2026-11-30'});
 assert.deepEqual(r.warnings,[]);
 assert.deepEqual(r.rows.map(x=>[x.data.date,x.data.time,x.data.duration,x.data.title]),[
 ['2026-11-02','10:00','60','Тренировка'],['2026-11-12','10:00','60','Тренировка'],['2026-11-17','12:00','45','Перенос'],['2026-11-30','10:00','60','Тренировка']]);
});
test('ICS infinite series stays bounded by user range; unsupported subday rule is skipped',()=>{
 const r=calendarRows(ics(['UID:a','DTSTART:20261101T090000','DURATION:PT30M','RRULE:FREQ=DAILY','SUMMARY:Повтор'],['UID:b','DTSTART:20261101T090000','DURATION:PT30M','RRULE:FREQ=SECONDLY','SUMMARY:Часто']),{from:'2026-11-03',to:'2026-11-05'});
 assert.deepEqual(r.rows.map(x=>x.data.date),['2026-11-03','2026-11-04','2026-11-05']);assert.equal(r.warnings.length,1);
 assert.throws(()=>calendarRows(ics(),{from:'2026-11-03',to:'2029-11-05'}));
});
test('ICS ambiguous exception skips the whole series rather than adding duplicate events',()=>{
 const r=calendarRows(ics(['UID:a','DTSTART:20261101T090000','DURATION:PT30M','RRULE:FREQ=DAILY;COUNT=3','SUMMARY:Повтор'],['UID:a','RECURRENCE-ID;RANGE=THISANDFUTURE:20261102T090000','DTSTART:20261102T100000','DURATION:PT30M']),{from:'2026-11-01',to:'2026-11-05'});
 assert.equal(r.rows.length,0);assert.equal(r.warnings.length,1);
});
