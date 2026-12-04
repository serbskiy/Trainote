import {getJournal} from './trainingNotes';
import {getClients} from './database';
import {achievementCohort,achievementHistory} from '@/utils/achievementModel';
import {progressTracks} from '@/utils/clientProgress';
// Local calculations only. No schema writes, network calls or automatic uploads.
export async function getClientAchievementHistory(clientId:string,today:string){
 const sessions=await getJournal({clientId,to:today});
 return achievementHistory(progressTracks(sessions,today),today);
}
export async function getTrainerAchievementCohort(today:string){
 const clients=await getClients(),sessions=await getJournal({to:today});
 return achievementCohort(clients,sessions,today);
}
