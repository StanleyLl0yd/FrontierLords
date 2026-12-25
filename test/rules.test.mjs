import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MAP_SIZE,CENTER,TURN_LIMIT,OBJECTIVE,RIVAL_GOAL,RIVAL_ACCELERATION_TURN,BASE_MOVES,GATHER_FOOD,MAX_BUILDING_LEVEL,TROOPS_PER_BARRACKS,BUILD_COSTS,RECRUIT_COST,HERO_MAX_LEVEL,XP_PER_LEVEL,MAX_ENCOUNTER_XP,NEW_MAP_SIZE,NEW_CENTER} from '../src/rules.mjs';
import {newGame} from '../src/game.mjs';
import {encodeSave,decodeSave} from '../src/save.mjs';
import {translate} from '../public/i18n.mjs';
test('v1–v3 rules are frozen until an explicit save migration',()=>{
 assert.deepEqual([MAP_SIZE,CENTER,TURN_LIMIT,RIVAL_GOAL,RIVAL_ACCELERATION_TURN,BASE_MOVES,GATHER_FOOD,MAX_BUILDING_LEVEL,TROOPS_PER_BARRACKS,HERO_MAX_LEVEL,XP_PER_LEVEL,MAX_ENCOUNTER_XP],[11,5,30,24,8,3,3,3,3,5,5,5]);
 assert.deepEqual(OBJECTIVE,{explored:45,wood:20,gold:10});
 assert.deepEqual(BUILD_COSTS,{farm:{wood:5,gold:2},lumberMill:{wood:4,gold:3},barracks:{wood:8,gold:5}});
 assert.deepEqual(RECRUIT_COST,{food:2,gold:2});
 for(const rival of [false,true]){
  const state=newGame(42,rival);
  assert.equal(state.map.length,NEW_MAP_SIZE);
  assert.equal(state.hero.x,NEW_CENTER);
  assert.deepEqual(decodeSave(encodeSave(state)),state);
 }
});
test('localized objective and cost labels use rule values and stable keys',()=>{
 assert.equal(translate('en','objective.progress',9,OBJECTIVE.explored,8,OBJECTIVE.wood,4,OBJECTIVE.gold),'Explored 9/45 · Wood 8/20 · Gold 4/10');
 assert.equal(translate('ru','build.farm',BUILD_COSTS.farm.wood,BUILD_COSTS.farm.gold),'Построить ферму (5 дерева, 2 золота)');
 assert.equal(translate('en','orders.north'),'North');
 assert.equal(translate('ru','orders.north'),'Север');
 assert.throws(()=>translate('ru','missing.key'),/Unknown translation key/);
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 for(const m of html.matchAll(/data-(?:text|aria)="([^"]+)"/g)){
  assert.ok(translate('en',m[1]));
  assert.ok(translate('ru',m[1]));
 }
 const app=readFileSync(new URL('../public/app.mjs',import.meta.url),'utf8');
 for(const m of app.matchAll(/\bt\('([^']+)'(?:,|\))/g))assert.doesNotThrow(()=>translate('en',m[1]));
});
