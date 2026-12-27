// Save versions 1–3 use this fixed scenario profile. Change only with a migration.
export const MAP_SIZE=11;
export const LEGACY_MAP_SIZE=MAP_SIZE;
export const CENTER=Math.floor(MAP_SIZE/2);
export const LEGACY_CENTER=CENTER;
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

// Expanded 21x21 rules are frozen for save v4–v7.
export const CLUSTERED_PROFILE="clustered";
export const BALANCED_PROFILE="balanced";
export const LIVING_PROFILE="living";
export const NEW_MAP_SIZE=21;
export const NEW_CENTER=Math.floor(NEW_MAP_SIZE/2);
export const NEW_TURN_LIMIT=60;
export const NEW_OBJECTIVE=Object.freeze({explored:120,wood:40,gold:20});
export const NEW_RIVAL_GOAL=60;
export const NEW_RIVAL_ACCELERATION_TURN=16;
export const BALANCED_OBJECTIVE=Object.freeze({explored:150,wood:60,gold:30,buildings:1,troops:2,upgrades:2});

export function centerForSize(size){
 return Math.floor(size/2);
}
export function turnLimitForSize(size){
 return size===LEGACY_MAP_SIZE?TURN_LIMIT:NEW_TURN_LIMIT;
}
export function objectiveForSize(size){
 return size===LEGACY_MAP_SIZE?OBJECTIVE:NEW_OBJECTIVE;
}
export function objectiveForProfile(size,profile){
 return profile===BALANCED_PROFILE||profile===LIVING_PROFILE?BALANCED_OBJECTIVE:objectiveForSize(size);
}
export function meetsObjectiveForProfile(size,profile,explored,resources,settlement,hero){
 if(profile!==BALANCED_PROFILE&&profile!==LIVING_PROFILE)return meetsObjectiveForSize(size,explored,resources);
 const objective=BALANCED_OBJECTIVE;
 if(!(explored>=objective.explored&&resources.wood>=objective.wood&&resources.gold>=objective.gold))return false;
 const b=settlement.buildings;
 return b.farm>=objective.buildings&&b.lumberMill>=objective.buildings&&b.barracks>=objective.buildings&&settlement.troops>=objective.troops&&hero.upgrades.command+hero.upgrades.scout>=objective.upgrades;
}
export function rivalGoalForSize(size){
 return size===LEGACY_MAP_SIZE?RIVAL_GOAL:NEW_RIVAL_GOAL;
}
export function rivalAccelerationForSize(size){
 return size===LEGACY_MAP_SIZE?RIVAL_ACCELERATION_TURN:NEW_RIVAL_ACCELERATION_TURN;
}
export function meetsObjective(explored,resources){
 return meetsObjectiveForSize(MAP_SIZE,explored,resources);
}
export function meetsObjectiveForSize(size,explored,resources){
 const objective=objectiveForSize(size);
 return explored>=objective.explored&&resources.wood>=objective.wood&&resources.gold>=objective.gold;
}
export function isNewMapSize(size){
 return size!==LEGACY_MAP_SIZE;
}
export function levelForExperience(experience){
 return Math.min(HERO_MAX_LEVEL,1+Math.floor(experience/XP_PER_LEVEL));
}