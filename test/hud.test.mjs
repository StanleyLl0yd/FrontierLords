import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {translate} from '../public/i18n.mjs';

const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const app=readFileSync(new URL('../public/app.mjs',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');

test('resource HUD remains separate from settlement orders and objective',()=>{
 const hud=html.match(/<section id="stats"[\s\S]*?<\/section>/)[0];
 for(const resource of ['food','wood','gold']) {
  assert.ok(hud.includes('id="'+resource+'-stock"'));
  assert.ok(hud.includes('id="'+resource+'-flow"'));
 }
 assert.ok(html.includes('id="objective-progress"'));
 assert.ok(!hud.includes('id="troops"'));
 assert.match(css,/#stats\{position:sticky/);
 assert.ok(!app.includes("el('stats').textContent"));
});
test('recruitment belongs to barracks and has visible disabled explanations',()=>{
 const barracks=html.match(/<section class="building"><h3 data-text="building.barracks">Barracks<\/h3>[\s\S]*?<\/section>/)[0];
 for(const id of ['barracks-level','troops','recruit','recruit-reason'])assert.ok(barracks.includes('id="'+id+'"'));
 for(const type of ['farm','lumberMill','barracks','recruit'])assert.ok(html.includes('aria-describedby="'+type+'-reason"'));
 for(const label of ['hud.food','hud.wood','hud.gold','hud.turn','building.farm','building.lumberMill','building.barracks','reason.resources','reason.barracksFull','hud.shortage','upgrade.farm']){
  assert.notEqual(translate('ru',label),translate('en',label));
 }
 assert.equal(translate('ru','hud.flow',3,4),'+3 / −4 за ход');
});
