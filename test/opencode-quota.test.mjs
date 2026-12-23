import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const path=fileURLToPath(new URL('../scripts/check-opencode-quota.sh',import.meta.url));
const ok=()=>({usage:Object.fromEntries(['rolling','weekly','monthly'].map(k=>[k,{status:'ok',percent:0}]))});
const run=input=>spawnSync('bash',[path],{input,encoding:'utf8'}).status;
test('OpenCode quota requires all three recognized windows with numerical headroom',()=>{
 assert.equal(run(JSON.stringify(ok())),0);
 const low=ok();low.usage.weekly.percent=49.99;
 assert.equal(run(JSON.stringify(low)),0);
 for(const name of ['rolling','weekly','monthly']){
  for(const [key,value] of [['percent',50],['percent',100],['percent',-1],['percent','0'],['percent',null],['status','limited']]){
   const fixture=ok();fixture.usage[name][key]=value;
   assert.notEqual(run(JSON.stringify(fixture)),0);
  }
  const fixture=ok();delete fixture.usage[name];
  assert.notEqual(run(JSON.stringify(fixture)),0);
 }
 for(const invalid of ['', '{}','null','malformed',JSON.stringify(ok())+'\n'+JSON.stringify(ok())])
  assert.notEqual(run(invalid),0);
});
