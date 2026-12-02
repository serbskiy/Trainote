import {parseDelimited,parseRecords,type ImportMode} from './importData.ts';
export function googleSheetCsvUrl(input:string):string{
 // Do not fetch arbitrary URLs or credential-bearing links.
 const m=input.trim().match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/(e\/)?([A-Za-z0-9_-]+)(?:\/(?:edit|view|pub|export|htmlview))?\/?(?:\?[^#\s]*)?(?:#[^\s]*)?$/);
 if(!m)throw new Error('Укажите ссылку на Google Таблицу (docs.google.com)');
 const gids=[...input.matchAll(/(?:[?&#])gid=(\d+)(?=[&#]|$)/g)].map(x=>x[1]);
 if(new Set(gids).size>1)throw new Error('Неоднозначный лист таблицы');
 const gid=gids[0]??'0';
 return m[1]?'https://docs.google.com/spreadsheets/d/e/'+m[2]+'/pub?gid='+gid+'&single=true&output=csv':'https://docs.google.com/spreadsheets/d/'+m[2]+'/export?format=csv&gid='+gid;
}
export function detectTableMode(input:string):ImportMode{
 const grid=parseDelimited(input);
 if(grid.some(row=>row.some(c=>/^\s*день\s*\/\s*время\s*$/i.test(c))))return 'week';
 const candidates=(['clients','events'] as const).filter(mode=>{try{return parseRecords(input,mode).length>0;}catch{return false;}});
 if(candidates.length===1)return candidates[0];
 throw new Error(candidates.length?'Неоднозначная структура. Разделите клиентов и события на отдельные листы.':'Неизвестная структура таблицы. Поддерживаются списки клиентов, события и недельная сетка.');
}

export function sheetResponseProblem(status:number,contentType:string,finalUrl:string,body=''):string|null{
 if(status===401||status===403||/accounts\.google\.com\//i.test(finalUrl)||(/ServiceLogin|request access|you need access|запросить доступ/i.test(body.slice(0,20000))&&(/html/i.test(contentType)||/^\s*</.test(body))))return 'Доступ ограничен. Проверьте доступ к листу. Для личных данных используйте вставку ячеек.';
 if(status===404)return 'Таблица или лист не найдены, либо доступ скрыт. Проверьте ссылку.';
 if(status<200||status>=300)return 'Google не смог загрузить таблицу (HTTP '+status+').';
 if(/html/i.test(contentType)||/^\s*(?:<!doctype|<html)/i.test(body))return 'Google вернул веб-страницу вместо таблицы. Проверьте ссылку и доступ.';
 return null;
}

export function googleSheetWorkbookUrl(input:string){const csv=googleSheetCsvUrl(input);if(csv.includes('/d/e/'))throw Error('Для опубликованной ссылки доступен один лист. Скачайте Excel из исходной книги.');return csv.replace(/\/export\?format=csv&gid=\d+$/,'/export?format=xlsx');}
