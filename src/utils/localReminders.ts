// Browser fallback: native OS scheduling is only available on the phone.
export async function refreshLocalReminders(){}
export async function clearLocalReminders(){}
export async function requestReminderPermission():Promise<boolean>{return false;}
export async function scheduleRestNotification(deadline:number):Promise<boolean>{void deadline;return false;}
export async function cancelRestNotification(){}
export function installNotificationHandler(){}

export async function getReminderPermission(){return false;}
export async function getPendingReminderCount(){return 0;}
export async function testReminder(){return false;}
