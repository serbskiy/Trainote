import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detectTableMode,googleSheetCsvUrl,googleSheetWorkbookUrl,sheetResponseProblem} from '../src/utils/tableLink.ts';
test('restrict downloads to Google Sheets and keep selected gid',()=>{
 assert.equal(googleSheetCsvUrl('https://docs.google.com/spreadsheets/d/abc-123/edit#gid=456'),'https://docs.google.com/spreadsheets/d/abc-123/export?format=csv&gid=456');
 assert.equal(googleSheetCsvUrl('https://docs.google.com/spreadsheets/d/e/abc/pub?gid=15&output=csv'),'https://docs.google.com/spreadsheets/d/e/abc/pub?gid=15&single=true&output=csv');
 assert.throws(()=>googleSheetCsvUrl('https://docs.google.com.evil/spreadsheets/d/abc/edit'));
 assert.throws(()=>googleSheetCsvUrl('https://docs.google.com/spreadsheets/d/abc/edit?gid=1#gid=2'));
});
test('known table formats classified without user selecting type',()=>{
 assert.equal(detectTableMode('name;phone\nТест;123'),'clients');
 assert.equal(detectTableMode('title;date;time;duration;kind\nВводная;2026-11-25;10:00;60;intro'),'events');
 assert.equal(detectTableMode('Заголовок;\nДЕНЬ / ВРЕМЯ;07:00–07:30\nПонедельник;SMART'),'week');
 assert.throws(()=>detectTableMode('abc;def\n1;2'));
});

test('access denial differs from HTML and readable CSV',()=>{assert.match(sheetResponseProblem(403,'text/html','https://docs.google.com/'),/Доступ ограничен/);assert.match(sheetResponseProblem(200,'text/html','https://accounts.google.com/ServiceLogin'),/Доступ ограничен/);assert.match(sheetResponseProblem(200,'text/html','https://docs.google.com/','<html>'),/веб-страницу/);assert.equal(sheetResponseProblem(200,'text/csv','https://docs.google.com/','name;phone'),null);});

test('whole workbook URL removes selected gid and rejects published-only links',()=>{
 assert.equal(googleSheetWorkbookUrl('https://docs.google.com/spreadsheets/d/abc-123/edit#gid=456'),'https://docs.google.com/spreadsheets/d/abc-123/export?format=xlsx');
 assert.throws(()=>googleSheetWorkbookUrl('https://docs.google.com/spreadsheets/d/e/abc/pub?gid=15'));
 assert.throws(()=>googleSheetWorkbookUrl('https://example.com/abc'));
});
