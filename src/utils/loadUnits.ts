// An unspecified legacy load is deliberately never assumed to be kilograms.
export const LOAD_UNITS=['unspecified','kg','lb','bodyweight','assistance_kg','assistance_lb','machine'] as const;
export type LoadUnit=typeof LOAD_UNITS[number];
export const LOAD_LABELS:Record<LoadUnit,string>={unspecified:'Не указана',kg:'кг',lb:'фунты',bodyweight:'Свой вес',assistance_kg:'Противовес, кг',assistance_lb:'Противовес, фунты',machine:'Деления тренажёра'};
export function isLoadUnit(value:unknown):value is LoadUnit{return typeof value==='string'&&(LOAD_UNITS as readonly string[]).includes(value);}
export function loadUnit(value:unknown):LoadUnit{return isLoadUnit(value)?value:'unspecified';}
export function hasComparableLoad(unit:LoadUnit){return unit!=='bodyweight';}
export function hasComparableVolume(unit:LoadUnit){return unit==='kg'||unit==='lb'||unit==='unspecified'||unit==='machine';}
export function betterLoad(unit:LoadUnit,next:number,previous:number){return unit==='assistance_kg'||unit==='assistance_lb'?next<previous:next>previous;}
