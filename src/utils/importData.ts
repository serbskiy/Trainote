import Papa from 'papaparse';
import {EVENT_KINDS,EVENT_STATUSES,minutes,validDate,validateEvent,activeEvent,overlaps,scheduleEventKey,type EventKind,type EventStatus,type EventDraft} from './schedule.ts';
export type ImportMode='clients'|'events'|'week';
export type ClientInput={name:string;phone:string;telegram:string;email:string;goal:string;notes:string};
export type EventInput={title:string;date:string;time:string;duration:string;kind:string;status:string;participants:string;notes:string};
export type ImportRow={id:string;source:string;seriesKey?:string;data:ClientInput|EventInput};
export type KnownClient={id:string;name:string;phone:string|null;archived:number};
export type KnownEvent=EventDraft;
export type Prepared={row:ImportRow;state:'ready'|'duplicate'|'error';message:string;client?:ClientInput;event?:EventDraft;conflict?:boolean};
const textKey=(s:string)=>s.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU');
const pad=(n:number)=>String(n).padStart(2,'0');
export function phoneKey(value:string|null|undefined){
 const raw=(value??'').trim(),digits=raw.replace(/\D/g,'');
 return !raw.startsWith('+')&&digits.length===11&&digits.startsWith('8')?'7'+digits.slice(1):digits;
}
function parseWith(text:string,delimiter:string):string[][]{
 const parsed=Papa.parse<string[]>(text,{delimiter,header:false,dynamicTyping:false,skipEmptyLines:false});
 if(parsed.errors.length)throw new Error('Неверный формат CSV: '+parsed.errors[0].message);
 const rows=parsed.data;
 if(/(?:\r\n|\r|\n)$/.test(text)&&rows.length&&rows[rows.length-1].length===1&&rows[rows.length-1][0]==='')rows.pop();
 return rows;
}
export function parseDelimited(input:string):string[][]{
 const text=input.replace(/^\uFEFF/,'');
 if(!text.trim())throw new Error('Вставьте данные');
 if(text.length>300000)throw new Error('Слишком большой текст; разделите импорт');
 const candidates=['\t',';',','].map(d=>{
  try{const rows=parseWith(text,d);const widths=rows.slice(0,15).map(r=>r.length);return {rows,score:Math.max(...widths,0)};}catch{return null;}
 }).filter(x=>x!==null).sort((a,b)=>b.score-a.score);
 const rows=candidates[0]?.rows;
 if(!rows||candidates[0].score<2)throw new Error('Не удалось определить разделитель таблицы');
 if(rows.length>1001)throw new Error('Не более 1000 строк за импорт');
 return rows;
}
const aliases:Record<string,string[]>={
 name:['name','имя','фио','подопечный','клиент'],phone:['phone','телефон','номер'],telegram:['telegram','телеграм','тг'],email:['email','почта','e-mail'],goal:['goal','цель'],notes:['notes','заметки','комментарий','примечания'],
 title:['title','название','событие'],date:['date','дата'],time:['time','время','начало'],duration:['duration','длительность','минуты'],kind:['kind','тип','категория'],status:['status','статус'],participants:['participants','участники','подопечные','клиенты','клиент']
};
export function dateValue(s:string){const v=s.trim(),m=v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);return m?m[3]+'-'+pad(Number(m[2]))+'-'+pad(Number(m[1])):v;}
function timeValue(s:string){const m=s.trim().match(/^(\d{1,2}):(\d{2})(?::00)?$/);return m?pad(Number(m[1]))+':'+m[2]:s.trim();}
export function parseRecords(input:string,mode:'clients'|'events'):ImportRow[]{
 const grid=parseDelimited(input);
 const requiredFields=mode==='clients'?['name']:['title','date','time','duration','kind'];
 const headerIndex=grid.findIndex(r=>requiredFields.every(k=>r.some(h=>aliases[k].includes(textKey(h)))));
 if(headerIndex<0)throw Error('Не найдены обязательные заголовки таблицы');
 const headers=grid[headerIndex],body=grid.slice(headerIndex+1);
 const find=(k:string)=>headers.findIndex(h=>aliases[k].includes(textKey(h)));
 const required=mode==='clients'?['name']:['title','date','time','duration','kind'];
 const fields=mode==='clients'?['name','phone','telegram','email','goal','notes']:['title','date','time','duration','kind','status','participants','notes'];
 for(const field of fields)if(headers.filter(h=>aliases[field].includes(textKey(h))).length>1)throw Error('Повторяющийся столбец: '+field);
 for(const k of required)if(find(k)<0)throw new Error('Нет столбца: '+k);
 return body.flatMap((r,i)=>{
  if(!r.some(x=>x.trim()))return [];
  if(r.slice(headers.length).some(x=>x.trim()))throw Error('Строка '+(i+headerIndex+2)+': данные за пределами заголовков');
  const get=(k:string)=>(r[find(k)]??'').trim();
  const data:ClientInput|EventInput=mode==='clients'?{name:get('name'),phone:get('phone'),telegram:get('telegram'),email:get('email'),goal:get('goal'),notes:get('notes')}:
   {title:get('title'),date:dateValue(get('date')),time:timeValue(get('time')),duration:get('duration'),kind:get('kind'),status:get('status')||'scheduled',participants:get('participants'),notes:get('notes')};
  return [{id:String(i+headerIndex+2),source:'Строка '+(i+headerIndex+2),data}];
 });
}
export function shiftDate(date:string,days:number){
 const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);
}
const days=['понедельник','вторник','среда','четверг','пятница','суббота','воскресенье'];
function guessKind(title:string):{kind:string;participants:string}{
 const t=textKey(title);
 if(/ознаком|вводн/.test(t))return {kind:'intro',participants:''};
 if(/\bsmart\b|смарт/.test(t))return {kind:'smart',participants:''};
 if(/уч[её]б|обучение/.test(t))return {kind:'study',participants:''};
 if(/дежурство/.test(t))return {kind:'duty',participants:''};
 if(/^(подъ[её]м|завтрак|обед|ужин|сон)\b/u.test(t)||/^(подъ[её]м|завтрак|обед|ужин|сон)(?:\s|$)/u.test(t))return {kind:'routine',participants:''};
 if(/^(своя|моя|я\s*\+).*трен/.test(t))return {kind:'own_workout',participants:''};
 if(/собрание|работа с медиа|анализ/.test(t))return {kind:'task',participants:''};
 const m=title.match(/^(.+?)\s+\(?трен(?:ировка|я)\)?\s*$/i);
 if(m)return {kind:'personal',participants:m[1].trim()};
 return {kind:'',participants:''};
}
export function parseWeek(input:string,monday:string):ImportRow[]{
 if(!validDate(monday)||new Date(monday+'T12:00:00Z').getUTCDay()!==1)throw new Error('Укажите дату понедельника (ГГГГ-ММ-ДД)');
 const grid=parseDelimited(input);
 const h=grid.findIndex(r=>r.some(c=>/день\s*\/\s*время/i.test(c)));
 if(h<0)throw new Error('Не найдена строка «ДЕНЬ / ВРЕМЯ»');
 const header=grid[h],dayCol=header.findIndex(c=>/день\s*\/\s*время/i.test(c));
 const out:ImportRow[]=[];
 for(let i=h+1;i<grid.length;i++){
  const row=grid[i],day=days.indexOf(textKey(row[dayCol]??''));if(day<0)continue;
  for(let j=dayCol+1;j<row.length;j++){
   const raw=row[j]?.trim();if(!raw)continue;
   const hm=(header[j]??'').match(/(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})/);if(!hm)throw Error('Строка '+(i+1)+', столбец '+(j+1)+': заполненная ячейка без времени в заголовке');
   const range=raw.match(/(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})/);
   const single=raw.match(/(?:^|\s)(\d{1,2}:\d{2})(?:\s|$)/);
   const time=timeValue(range?.[1]??single?.[1]??hm[1]);
   const title=raw.split(/\r?\n/)[0].trim();
   const g=guessKind(title);
   const explicit=title.match(/(\d+)\s*мин/i);
   const end=range?minutes(timeValue(range[2])):NaN;
   const diff=Number.isFinite(end)?(end-minutes(time)+1440)%1440:NaN;
   const duration=Number.isFinite(diff)?String(diff):explicit?explicit[1]:g.kind==='intro'?'55':g.kind==='smart'?'30':g.kind==='personal'?'60':'';
   const slot=timeValue(hm[1]),nextDay=minutes(slot)<minutes(timeValue((header[dayCol+1]??'').split(/[–—-]/)[0]));
   const data:EventInput={title,date:shiftDate(monday,day+(nextDay?1:0)),time,duration,kind:g.kind,status:'scheduled',participants:g.participants,notes:raw.includes('\n')?raw.split(/\r?\n/).slice(1).join('\n'):''};
   out.push({id:i+':'+j,source:days[day]+' · '+slot,data});
  }
 }
 if(!out.length)throw new Error('В недельной сетке нет событий');
 return out;
}
function kindValue(value:string):EventKind|undefined{return (Object.keys(EVENT_KINDS) as EventKind[]).find(k=>textKey(k)===textKey(value)||textKey(EVENT_KINDS[k])===textKey(value));}
function statusValue(value:string):EventStatus|undefined{return (Object.keys(EVENT_STATUSES) as EventStatus[]).find(k=>textKey(k)===textKey(value)||textKey(EVENT_STATUSES[k])===textKey(value));}
export function prepareImport(rows:ImportRow[],mode:ImportMode,clients:KnownClient[],events:KnownEvent[]):Prepared[]{
 const phones=new Set(clients.map(c=>phoneKey(c.phone)).filter(Boolean));
 const names=new Set(clients.map(c=>textKey(c.name)));
 const eventKeys=new Set(events.map(scheduleEventKey)),byDate=new Map<string,KnownEvent[]>();
 const remember=(e:KnownEvent)=>{if(!activeEvent(e))return;const list=byDate.get(e.date)??[];list.push(e);byDate.set(e.date,list);};
 for(const e of events)remember(e);
 return rows.map(row=>{
  const fail=(message:string,state:'error'|'duplicate'='error'):Prepared=>({row,state,message});
  if(mode==='clients'){
   const c=row.data as ClientInput,name=c.name.trim(),phone=phoneKey(c.phone),telegram=c.telegram.trim().replace(/^@+/,'');
   if(!name)return fail('Введите имя');
   if(c.phone.trim()&&!phone)return fail('Некорректный номер');
   if(telegram&&!/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(telegram))return fail('Некорректный Telegram');
   if(phone?phones.has(phone):names.has(textKey(name)))return fail('Возможный дубликат клиента','duplicate');
   if(phone)phones.add(phone);names.add(textKey(name));
   return {row,state:'ready',message:'Готово',client:{...c,name,telegram}};
  }
  const e=classifyCalendarEvent(row.data as EventInput,clients);row={...row,data:e};const kind=kindValue(e.kind),status=statusValue(e.status||'scheduled');
  if(!kind||!status)return fail('Уточните категорию или статус');
  const clientIds:string[]=[];
  for(const name of e.participants.split('|').map(s=>s.trim()).filter(Boolean)){
   const found=clients.filter(c=>!c.archived&&textKey(c.name)===textKey(name));
   if(found.length!==1)return fail('Участник не найден или неоднозначен: '+name);
   clientIds.push(found[0].id);
  }
  const event:EventDraft={title:e.title.trim(),kind,status,date:dateValue(e.date),time:timeValue(e.time),duration:Number(e.duration),notes:e.notes,clientIds};
  const issue=validateEvent(event);if(issue)return fail(issue);
  const key=scheduleEventKey(event);if(eventKeys.has(key))return fail('Событие уже существует','duplicate');eventKeys.add(key);
  const conflict=activeEvent(event)&&(byDate.get(event.date)??[]).some(other=>overlaps(event,other));
  remember(event);
  return {row:{...row,data:e},state:'ready',message:conflict?'Пересечение с расписанием':'Готово',event,conflict};
 });
}

// Conservative matching: exact name or explicit training suffix; never create clients automatically.
export function classifyCalendarEvent(e:EventInput,clients:KnownClient[]):EventInput{
 if(e.kind.trim()||e.participants.trim())return e;
 const title=e.title.trim(),key=textKey(title),guess=guessKind(title);
 const active=clients.filter(c=>!c.archived);
 const exact=(name:string)=>active.filter(c=>textKey(c.name)===textKey(name));
 const candidate=title.replace(/\s*\(?\s*(?:тренировка|треня|персональная|персоналка)\s*\)?\s*$/iu,'').trim();
 const names=candidate.split(/\s*[+|]\s*/).filter(Boolean);
 if(names.length>=1&&names.length<=2&&names.every(n=>exact(n).length===1)&&new Set(names.map(n=>exact(n)[0].id)).size===names.length){
  return {...e,kind:names.length===2?'split':'personal',participants:names.map(n=>exact(n)[0].name).join('|'),duration:e.duration||'60'};
 }
 if(guess.kind&&guess.kind!=='personal')return {...e,kind:guess.kind,participants:guess.participants,duration:e.duration||(guess.kind==='intro'?'55':guess.kind==='smart'?'30':'')};
 if(/^(?:своя|моя|личная)\s+тренировка/u.test(key))return {...e,kind:'own_workout'};
 if(/^(?:личное дело|врач|магазин|покупки|дорога|поездка)(?:\s|$)/u.test(key))return {...e,kind:'personal_task'};
 return e;
}
