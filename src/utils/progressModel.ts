import {progressTracks,progressAchievements,progressTrends} from './clientProgress.ts';
import {shiftLocalDate} from './calendarViews.ts';
import type {NoteSession} from './trainingNotes.ts';
export type ProgressPeriod=0|7|30|90|365;
// The view consumes computed data, never implements its own record/trend rules.
export function clientProgressModel(sessions:NoteSession[],today:string,period:ProgressPeriod){
 const subset=sessions.filter(s=>s.date<=today);
 const tracks=progressTracks(subset,today),achievements=progressAchievements(tracks,today);
 const from=period?shiftLocalDate(today,1-period):'0000-01-01',comparisonDays=period||30;
 const trends=progressTrends(tracks,today,comparisonDays);
 return {tracks,achievements,from,comparisonDays,trends,trainingCount:subset.filter(s=>s.date>=from).length,directions:{up:trends.filter(t=>t.direction>0).length,down:trends.filter(t=>t.direction<0).length,flat:trends.filter(t=>t.direction===0).length}};
}
