import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {translate} from '../public/i18n.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('map fallback retains localized status and open text alternative',()=>{
 const html=read('public/index.html'),app=read('public/app.mjs'),css=read('public/style.css');
 assert.match(html,/id="map-fallback" hidden data-text role="status"/);
 assert.match(html,/<details id="map-details">/);
 assert.ok(app.includes("el('map-details').open=true"));
 assert.ok(app.includes("if(ctx)for("));
 assert.ok(app.includes("if(ctx&&seen.has(k))"));
 assert.match(css,/\[hidden\]\{display:none!important\}/);
 assert.notEqual(translate('ru','Visual map unavailable. Use the text map and direction buttons.'),'Visual map unavailable. Use the text map and direction buttons.');
});
