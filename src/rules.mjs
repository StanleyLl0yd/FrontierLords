// Save versions 1–3 use this fixed scenario profile. Change only with a migration.
export const MAP_SIZE=11;
export const CENTER=Math.floor(MAP_SIZE/2);
export const TURN_LIMIT=30;
export const OBJECTIVE=Object.freeze({explored:45,wood:20,gold:10});
export const RIVAL_GOAL=24;
export const RIVAL_ACCELERATION_TURN=8;
export const BASE_MOVES=3;
export const GATHER_FOOD=3;
export const HERO_MAX_LEVEL=5;
export const XP_PER_LEVEL=5;
export const MAX_ENCOUNTER_XP=5;
export const MAX_BUILDING_LEVEL=3;
export const TROOPS_PER_BARRACKS=3;
export const BUILD_COSTS=Object.freeze({
 farm:Object.freeze({wood:5,gold:2}),
 lumberMill:Object.freeze({wood:4,gold:3}),
 barracks:Object.freeze({wood:8,gold:5})
});
export const RECRUIT_COST=Object.freeze({food:2,gold:2});
export const MAX_SEED=0xffffffff;
export function meetsObjective(explored,resources){
 return explored>=OBJECTIVE.explored&&resources.wood>=OBJECTIVE.wood&&resources.gold>=OBJECTIVE.gold;
}
export function levelForExperience(experience){
 return Math.min(HERO_MAX_LEVEL,1+Math.floor(experience/XP_PER_LEVEL));
}
