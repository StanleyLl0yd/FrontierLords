import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,cpSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const files=['LICENSE','app.mjs','i18n.mjs','index.html','map-art.mjs','map-input.mjs','map-canvas.mjs','save-slot.mjs','style.css',
 'src/combat.mjs','src/economy.mjs','src/game.mjs','src/map.mjs','src/save.mjs','src/settlement.mjs','src/rules.mjs','src/sites.mjs'];
test('Pages deployment qualifies the browser before packaging',()=>{
 const workflow=readFileSync(join(root,'.github/workflows/pages.yml'),'utf8');
 const unit=workflow.indexOf('node --test');
 const browser=workflow.indexOf('node scripts/qualify-browser.mjs');
 const packageSite=workflow.indexOf('scripts/package-pages.sh');
 assert.ok(unit>=0&&browser>unit&&packageSite>browser);
});
test('Pages package is deterministic, complete and contains only allowed regular files',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pages-test-'));
 try{
  const a=join(dir,'a.tar'),b=join(dir,'b.tar');
  for(const path of [a,b])execFileSync('bash',[join(root,'scripts/package-pages.sh'),path]);
  assert.deepEqual(readFileSync(a),readFileSync(b));
  const names=execFileSync('tar',['-tf',a],{encoding:'utf8'}).trim().split('\n').filter(n=>!n.endsWith('/')).map(n=>n.slice(2)).sort();
  assert.deepEqual(names,[...files].sort());
  const index=execFileSync('tar',['-xOf',a,'./index.html'],{encoding:'utf8'});
  const revision=index.match(/app\.mjs\?v=([a-f0-9]{64})/)?.[1];
  assert.ok(revision);
  assert.ok(index.includes('style.css?v='+revision));
  for(const name of files){
   const src=name==='LICENSE'||name.startsWith('src/')?name:'public/'+name;
   const actual=execFileSync('tar',['-xOf',a,'./'+name],{encoding:'utf8'});
   const original=readFileSync(join(root,src),'utf8');
   assert.equal(actual.replaceAll('?v='+revision,''),original);
   if(name.endsWith('.mjs'))for(const m of actual.matchAll(/\bfrom\s+['"](\.\/[^'"]+)['"]/g))assert.ok(m[1].endsWith('?v='+revision));
  }
  const types=execFileSync('tar',['-tvf',a],{encoding:'utf8'}).trim().split('\n').map(l=>l[0]);
  assert.ok(types.every(t=>t==='-'||t==='d'));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('Pages package rejects symlink inputs and excludes unrelated files',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pages-input-'));
 try{
  for(const sub of ['public','src','scripts'])cpSync(join(root,sub),join(dir,sub),{recursive:true});
  cpSync(join(root,'LICENSE'),join(dir,'LICENSE'));
  const script=join(dir,'scripts/package-pages.sh'),out=join(dir,'out.tar');
  writeFileSync(join(dir,'public','private.txt'),'fixture');
  execFileSync('bash',[script,out]);
  assert.doesNotMatch(execFileSync('tar',['-tf',out],{encoding:'utf8'}),/private\.txt/);
  const prior=execFileSync('tar',['-xOf',out,'./index.html'],{encoding:'utf8'});
  writeFileSync(join(dir,'src','rules.mjs'),readFileSync(join(dir,'src','rules.mjs'),'utf8')+'\n');
  execFileSync('bash',[script,out]);
  assert.notEqual(execFileSync('tar',['-xOf',out,'./index.html'],{encoding:'utf8'}),prior);
  rmSync(join(dir,'LICENSE'));
  symlinkSync(join(dir,'public','private.txt'),join(dir,'LICENSE'));
  assert.notEqual(spawnSync('bash',[script,out]).status,0);
  rmSync(join(dir,'LICENSE'));
  cpSync(join(root,'LICENSE'),join(dir,'LICENSE'));
  rmSync(join(dir,'public','index.html'));
  symlinkSync(join(dir,'public','private.txt'),join(dir,'public','index.html'));
  assert.notEqual(spawnSync('bash',[script,out]).status,0);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
