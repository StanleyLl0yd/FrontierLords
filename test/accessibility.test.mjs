import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {translate} from '../public/i18n.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('map fallback retains localized status and open text alternative',()=>{
 const html=read('public/index.html'),app=read('public/app.mjs'),css=read('public/style.css');
 assert.match(html,/id="map-fallback" hidden role="status" data-text="map.fallback"/);
 assert.match(html,/<details id="map-details">/);
 assert.ok(app.includes("el('map-details').open=true"));
 assert.ok(app.includes("if(ctx){"));
 assert.ok(app.includes("createMapRenderer"));
 assert.ok(app.includes("drawMap(ctx,state.map,seen,size)"));
 assert.ok(app.includes("if(ctx&&seen.has(k))"), 'markers stay guarded by visibility');
 assert.match(css,/\[hidden\]\{display:none!important\}/);
 assert.notEqual(translate('ru','map.fallback'),translate('en','map.fallback'));
});
