import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,cpSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const files=['app.mjs','i18n.mjs','index.html','map-art.mjs','map-input.mjs','save-slot.mjs','style.css',
 'src/combat.mjs','src/economy.mjs','src/game.mjs','src/map.mjs','src/save.mjs','src/settlement.mjs'];
test('Pages package is deterministic, complete and contains only allowed regular files',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pages-test-'));
 try{
  const a=join(dir,'a.tar'),b=join(dir,'b.tar');
  for(const path of [a,b])execFileSync('bash',[join(root,'scripts/package-pages.sh'),path]);
  assert.deepEqual(readFileSync(a),readFileSync(b));
  const names=execFileSync('tar',['-tf',a],{encoding:'utf8'}).trim().split('\n').filter(n=>!n.endsWith('/')).map(n=>n.slice(2)).sort();
  assert.deepEqual(names,[...files].sort());
  for(const name of files){
   const src=name.startsWith('src/')?name:'public/'+name;
   assert.deepEqual(execFileSync('tar',['-xOf',a,'./'+name]),readFileSync(join(root,src)));
  }
  const types=execFileSync('tar',['-tvf',a],{encoding:'utf8'}).trim().split('\n').map(l=>l[0]);
  assert.ok(types.every(t=>t==='-'||t==='d'));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('Pages package rejects symlink inputs and excludes unrelated files',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pages-input-'));
 try{
  for(const sub of ['public','src','scripts'])cpSync(join(root,sub),join(dir,sub),{recursive:true});
  const script=join(dir,'scripts/package-pages.sh'),out=join(dir,'out.tar');
  writeFileSync(join(dir,'public','private.txt'),'fixture');
  execFileSync('bash',[script,out]);
  assert.doesNotMatch(execFileSync('tar',['-tf',out],{encoding:'utf8'}),/private\.txt/);
  rmSync(join(dir,'public','index.html'));
  symlinkSync(join(dir,'public','private.txt'),join(dir,'public','index.html'));
  assert.notEqual(spawnSync('bash',[script,out]).status,0);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
