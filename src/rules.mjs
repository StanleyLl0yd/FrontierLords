export const MAP_SIZE=21;
export const CENTER=Math.floor(MAP_SIZE/2);
export const TURN_LIMIT=50;
export const RIVAL_GOAL=62;
export const RIVAL_ACCELERATION_TURN=16;
export const OBJECTIVE=Object.freeze({explored:225,wood:130,gold:180,buildings:1,troops:2,upgrades:2});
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

export function centerForSize(size){
 return Math.floor(size/2);
}
export function meetsObjective(explored,resources,settlement,hero){
 const objective=OBJECTIVE;
 if(!(explored>=objective.explored&&resources.wood>=objective.wood&&resources.gold>=objective.gold))return false;
 const b=settlement.buildings;
 return b.farm>=objective.buildings&&b.lumberMill>=objective.buildings&&b.barracks>=objective.buildings&&settlement.troops>=objective.troops&&hero.upgrades.command+hero.upgrades.scout>=objective.upgrades;
}
export function levelForExperience(experience){
 return Math.min(HERO_MAX_LEVEL,1+Math.floor(experience/XP_PER_LEVEL));
}