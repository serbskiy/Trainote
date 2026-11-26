import {validDate,type EventKind} from './schedule.ts';
export type BlockDraft={name:string;total:number;initialUsed:number;startDate:string;endDate:string};
export const eligibleBlockKind=(kind:EventKind)=>['personal','split','group','online'].includes(kind);
export const defaultBlockKind=(kind:EventKind)=>kind==='personal'||kind==='split';
export function validateBlock(b:BlockDraft){
 if(!b.name.trim())throw Error('Введите название блока');
 if(!Number.isSafeInteger(b.total)||b.total<1||b.total>1000)throw Error('Количество занятий от 1 до 1000');
 if(!Number.isSafeInteger(b.initialUsed)||b.initialUsed<0||b.initialUsed>b.total)throw Error('Использовано от 0 до общего количества');
 if(!validDate(b.startDate)||b.endDate&&(!validDate(b.endDate)||b.endDate<b.startDate))throw Error('Проверьте даты начала и окончания');
}
export function localStamp(d=new Date()){
 const pad=(x:number)=>String(x).padStart(2,'0');
 return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());
}

// Existing confirmed debits are never silently removed by an edit.
export function validateBlockEdit(draft:BlockDraft,existing:{startDate:string;debits:number;firstDebitDate:string|null;lastDebitDate:string|null}){
 validateBlock(draft);
 if(draft.initialUsed+existing.debits>draft.total)throw Error('Количество меньше уже использованных занятий');
 if(existing.debits&&(draft.startDate>existing.firstDebitDate!||draft.endDate&&draft.endDate<existing.lastDebitDate!))throw Error('Новый срок исключает уже списанные занятия');
}
