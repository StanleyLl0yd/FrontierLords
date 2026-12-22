import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('HTML, app, and changed module graph use one cache revision',()=>{
 const html=read('public/index.html'),app=read('public/app.mjs'),save=read('src/save.mjs');
 const revision=html.match(/src="app\.mjs\?v=(\d+)"/)?.[1];
 assert.ok(revision);
 assert.ok(html.includes('style.css?v='+revision));
 for(const name of ['src/game.mjs','src/save.mjs','i18n.mjs','map-art.mjs','map-input.mjs','save-slot.mjs'])assert.ok(app.includes("'./"+name+'?v='+revision+"'"));
 assert.ok(save.includes("'./game.mjs?v="+revision+"'"));
});
