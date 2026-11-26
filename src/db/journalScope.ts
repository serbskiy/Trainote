import {validDate} from '../utils/schedule.ts';
export const JOURNAL_PAGE_SIZE=20;
export type JournalFilter={clientId?:string;sessionId?:string;from?:string;to?:string;page?:number};
// The same session scope is used for all three reads in one transaction.
export function journalScope(filter:JournalFilter){
 const conditions:string[]=[],args:(string|number)[]=[];
 if(filter.sessionId){conditions.push('s.id=?');args.push(filter.sessionId);}
 if(filter.clientId){conditions.push('s.client_id=?');args.push(filter.clientId);}
 if(filter.from!==undefined){if(!validDate(filter.from))throw Error('Неверная начальная дата');conditions.push('s.date>=?');args.push(filter.from);}
 if(filter.to!==undefined){if(!validDate(filter.to))throw Error('Неверная конечная дата');conditions.push('s.date<=?');args.push(filter.to);}
 if(filter.from&&filter.to&&filter.from>filter.to)throw Error('Неверный период');
 const where=conditions.length?' WHERE '+conditions.join(' AND '):'';
 if(filter.page===undefined)return {prefix:'',where,args};
 if(!filter.clientId||filter.sessionId||!Number.isSafeInteger(filter.page)||filter.page<0||filter.page>100000)throw Error('Некорректная страница дневника');
 return {prefix:'WITH selected AS (SELECT s.id FROM journal_sessions s'+where+' ORDER BY s.date DESC,s.created_at DESC,s.id LIMIT ? OFFSET ?) ',where:' WHERE s.id IN (SELECT id FROM selected)',args:[...args,JOURNAL_PAGE_SIZE+1,filter.page*JOURNAL_PAGE_SIZE]};
}
