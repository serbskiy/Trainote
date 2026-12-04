import {progressTracks,type Track,type Result} from './clientProgress.ts';
import {validDate} from './schedule.ts';
import type {NoteSession} from './trainingNotes.ts';
export const ACHIEVEMENT_RULE_VERSION=1;
// Candidate product milestones, NOT population norms or medical/fitness prescriptions.
export const ACHIEVEMENT_RULES=[
 {id:'load_gain_5',tier:'ordinary',title:'Прирост рабочего веса'},
 {id:'rep_gain_2',tier:'ordinary',title:'Больше повторений'},
 {id:'assistance_reduced_10',tier:'ordinary',title:'Меньше помощи'},
 {id:'load_gain_25',tier:'global',title:'Новый уровень'},
 {id:'bench_100',tier:'global',title:'Жим 100 кг'},
 {id:'deadlift_200',tier:'global',title:'Становая тяга 200 кг'},
] as const;
export type AchievementId=typeof ACHIEVEMENT_RULES[number]['id'];
export type Earned={id:AchievementId;date:string;trackKey:string;exercise:string;unit:Track['unit'];before:Result|null;after:Result;ruleVersion:number};
type History={earned:Earned[];eligible:AchievementId[];records:Earned[]};
type InputTrack=Track;
const weight=(t:InputTrack)=>t.unit==='kg'||t.unit==='lb';
const assistance=(t:InputTrack)=>t.unit==='assistance_kg'||t.unit==='assistance_lb';
function groupDays(t:Track,today:string){
 const grouped=new Map<string,Result[]>();
 for(const p of t.points){if(!validDate(p.date)||p.date>today)continue;const rows=grouped.get(p.date)??[];rows.push(p);grouped.set(p.date,rows);}
 return [...grouped].sort(([a],[b])=>a.localeCompare(b));
}
export function achievementHistory(tracks:Track[],today:string):History{
 if(!validDate(today))throw Error('Некорректная дата достижений');
 const eligible=new Set<AchievementId>(),unlocks=new Map<AchievementId,Earned>(),records:Earned[]=[];
 const add=(id:AchievementId,t:Track,p:Result,before:Result|null,record=false)=>{
  const event:Earned={id,date:p.date,trackKey:t.key,exercise:t.name,unit:t.unit,before,after:p,ruleVersion:ACHIEVEMENT_RULE_VERSION};
  const old=unlocks.get(id);if(!old||p.date<old.date||p.date===old.date&&t.key<old.trackKey)unlocks.set(id,event);
  if(record)records.push(event);
 };
 for(const t of tracks){
  if(t.unit==='unspecified'||t.unit==='machine')continue;
  const [identity]=JSON.parse(t.key) as [string,string];
  const milestone=identity==='catalog:Barbell_Bench_Press_-_Medium_Grip'?{id:'bench_100' as const,kg:100}:identity==='catalog:Barbell_Deadlift'?{id:'deadlift_200' as const,kg:200}:null;
  const bestByReps=new Map<number,Result>(),bestByLoad=new Map<number,Result>(),baselineByReps=new Map<number,Result>();
  for(const [,rows] of groupDays(t,today)){
   const dayRecords=new Map<AchievementId,{p:Result;prior:Result;score:number}>();
   const consider=(id:AchievementId,p:Result,prior:Result,score:number)=>{
    const old=dayRecords.get(id);
    if(!old||score>old.score||score===old.score&&(p.load>old.p.load||p.load===old.p.load&&p.reps>old.p.reps))dayRecords.set(id,{p,prior,score});
   };
   for(const p of rows){
    if(milestone&&weight(t)){eligible.add(milestone.id);if((t.unit==='lb'?p.load*0.45359237:p.load)>=milestone.kg)add(milestone.id,t,p,null);}
    const prior=bestByReps.get(p.reps),baseline=baselineByReps.get(p.reps);
    if(weight(t)&&prior&&prior.load>0){
     eligible.add('load_gain_5');
     const delta=(p.load-prior.load)/prior.load;
     if(delta>=0.05-1e-10)consider('load_gain_5',p,prior,delta);
    }
    if(weight(t)&&baseline&&baseline.load>0&&prior){
     eligible.add('load_gain_25');
     const gain=(p.load-baseline.load)/baseline.load;
     if(p.load>prior.load&&gain>=0.25-1e-10)consider('load_gain_25',p,baseline,gain);
    }
    if(assistance(t)&&prior&&prior.load>0){
     eligible.add('assistance_reduced_10');
     const delta=(prior.load-p.load)/prior.load;
     if(delta>=0.1-1e-10)consider('assistance_reduced_10',p,prior,delta);
    }
    const repPrior=bestByLoad.get(t.unit==='bodyweight'?0:p.load);
    if(repPrior){eligible.add('rep_gain_2');if(p.reps>=repPrior.reps+2)consider('rep_gain_2',p,repPrior,p.reps-repPrior.reps);}
   }
   for(const [id,{p,prior}] of dayRecords){
    add(id,t,p,prior,id!=='load_gain_25');
   }
   // Establish the day's best results only after evaluating all sets against earlier days.
   for(const p of rows){
    const previous=bestByReps.get(p.reps);
    if(!previous||(assistance(t)?p.load<previous.load:p.load>previous.load))bestByReps.set(p.reps,p);
    const key=t.unit==='bodyweight'?0:p.load,rep=bestByLoad.get(key);
    if(!rep||p.reps>rep.reps)bestByLoad.set(key,p);
   }
   for(const p of rows)if(!baselineByReps.has(p.reps))baselineByReps.set(p.reps,bestByReps.get(p.reps)!);
  }
 }
 // Global growth unlock is earliest chronological evidence across all exercise tracks.
 return {earned:[...unlocks.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)),eligible:[...eligible].sort(),records:records.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)||a.trackKey.localeCompare(b.trackKey))};
}
export function achievementCohort(clients:readonly {id:string;archived:number}[],sessions:readonly (NoteSession&{clientId:string})[],today:string){
 const ids=new Set(clients.filter(c=>!c.archived).map(c=>c.id)),byClient=new Map<string,NoteSession[]>();
 for(const s of sessions){if(!ids.has(s.clientId))continue;const list=byClient.get(s.clientId)??[];list.push(s);byClient.set(s.clientId,list);}
 const histories=[...ids].map(clientId=>({clientId,...achievementHistory(progressTracks(byClient.get(clientId)??[],today),today)}));
 const rarity=ACHIEVEMENT_RULES.map(rule=>{
  const eligible=histories.filter(h=>h.eligible.includes(rule.id)).length,earned=histories.filter(h=>h.earned.some(e=>e.id===rule.id)).length;
  return {id:rule.id,earned,eligible,total:ids.size,percent:eligible?100*earned/eligible:null};
 });
 return {histories,rarity};
}
