import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('source imports are canonical; cache revision is assigned only in Pages staging',()=>{
 for(const dir of ['src','public'])for(const name of readdirSync(new URL('../'+dir+'/',import.meta.url))){
  if(name.endsWith('.mjs')||name.endsWith('.html'))assert.doesNotMatch(read(dir+'/'+name),/\.(?:mjs|css)\?v=/);
 }
 assert.match(read('scripts/package-pages.sh'),/version-assets\.mjs/);
});
