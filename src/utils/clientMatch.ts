export function nameKey(name:string){return name.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU');}
export function matchClientName<T extends {id:string;name:string;archived:number}>(name:string,clients:T[]){
 const key=nameKey(name);return key?clients.filter(c=>nameKey(c.name)===key):[];
}
