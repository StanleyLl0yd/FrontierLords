import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtempSync,mkdirSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {SAVE_VERSION,encodeSave} from '../src/save.mjs';
import {newGame} from '../src/game.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const tmp=mkdtempSync(join(tmpdir(),'frontier-browser-'));
const site=join(tmp,'site'),profile=join(tmp,'profile'),archive=join(tmp,'artifact.tar');
let server,chrome,chromeClose,chromeDetached=false,ws;
const pending=new Map();
let serial=0;
async function eventually(fn,attempts=100,label='browser state'){
 for(let i=0;i<attempts;i++){try{const result=await fn();if(result)return result;}catch{}await delay(100);}
 throw Error('Timed out waiting for '+label);
}
async function cdp(method,params={}){
 const id=++serial;
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},10000);
  pending.set(id,message=>{clearTimeout(timer);message.error?reject(Error(JSON.stringify(message.error))):resolve(message.result);});
  ws.send(JSON.stringify({id,method,params}));
 });
}
async function evaluate(expression){
 const reply=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(reply.exceptionDetails)throw Error(JSON.stringify(reply.exceptionDetails));
 return reply.result.value;
}
async function navigate(url){
 await cdp('Page.navigate',{url});
 await eventually(()=>evaluate("document.querySelector('#position')?.textContent?.includes('Level') || document.querySelector('#position')?.textContent?.includes('Уровень')"));
}
async function viewport(width,height,mobile){
 await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
 await cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:2});
}
async function touch(x,y){
 await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
async function dragTouch(x,y,dx,dy){
 await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await cdp('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y:y+dy}]});
 await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
try{
 mkdirSync(site);
 execFileSync('bash',[join(root,'scripts/package-pages.sh'),archive]);
 execFileSync('tar',['-xf',archive,'-C',site]);
 server=createServer((req,res)=>{
  const file=resolve(site,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
  if(!file.startsWith(site+'/')){res.writeHead(404).end();return;}
  try{const data=readFileSync(file);res.setHeader('content-type',file.endsWith('.mjs')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(data);}
  catch{res.writeHead(404).end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/';
 chromeDetached=process.platform!=='win32';
 chrome=spawn(process.env.CHROME_BIN||'google-chrome',['--headless=new','--no-first-run','--disable-background-networking','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe'],detached:chromeDetached});
 chromeClose=new Promise(resolve=>chrome.once('close',resolve));
 let chromeLog='';chrome.stderr.on('data',data=>{chromeLog=(chromeLog+data).slice(-4096);});
 chrome.on('error',e=>console.error(e.message));
 const port=await eventually(()=>readFileSync(join(profile,'DevToolsActivePort'),'utf8').split('\n')[0],400,'Chrome DevTools port').catch(e=>{console.error(chromeLog);throw e;});
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){const f=pending.get(m.id);pending.delete(m.id);f(m);}});
 await cdp('Page.enable');
 for(const [width,height,mobile] of [[320,568,true],[390,844,true],[844,390,true],[768,1024,true],[1280,720,false]]){
  await viewport(width,height,mobile);
  await cdp('Storage.clearDataForOrigin',{origin:new URL(url).origin,storageTypes:'local_storage'});
  await navigate(url);
  await evaluate("document.querySelector('#language').value='ru';document.querySelector('#language').dispatchEvent(new Event('change'));true");
  const layout=await evaluate("({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,inner:innerWidth,lang:document.documentElement.lang})");
  assert.equal(layout.lang,'ru');assert.equal(layout.inner,width);assert.equal(layout.scroll,layout.width);
  // Cell invariant: backing store = mapSize*CELL_PX and rendered cell stays proportional.
  const cell=await evaluate("(()=>{const c=document.querySelector('#map');const cols=document.querySelectorAll('#text-map tr:first-child th').length-1;const rows=document.querySelectorAll('#text-map tr').length-1;const rect=c.getBoundingClientRect();return {cols,rows,w:c.width,h:c.height,displayPx:rect.width,backingPerCell:c.width/cols,displayPerCell:rect.width/cols}})()");
  assert.equal(cell.cols,cell.rows);
  assert.equal(cell.backingPerCell,50);
  assert.equal(cell.w,cell.h);
  assert.ok(cell.backingPerCell>=50&&cell.backingPerCell<=50);
  assert.ok(cell.displayPerCell>=32,`displayed tile too small: ${cell.displayPerCell}px`);
  if(width===390&&mobile){
   const camera=()=>evaluate("(()=>{const c=document.querySelector('#map'),v=document.querySelector('#map-viewport');const r=c.getBoundingClientRect(),b=v.getBoundingClientRect();return {x:r.x-b.x,y:r.y-b.y,w:r.width,raw:localStorage.getItem('frontierlords.save'),hero:document.querySelector('#position').textContent}})()");
   const first=await camera();
   const mapPoint=()=>evaluate("(()=>{const v=document.querySelector('#map-viewport');v.scrollIntoView({block:'center'});const r=v.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,scroll:scrollY}})()");
   const pagePoint=await mapPoint();
   assert.equal(await evaluate("getComputedStyle(document.querySelector('#map')).touchAction"),'pan-y');
   assert.equal(await evaluate("document.elementFromPoint("+pagePoint.x+","+pagePoint.y+").id"),'map');
   await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pagePoint.x,y:pagePoint.y}]});
   for(let dy=20;dy<=140;dy+=20){
    await cdp('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pagePoint.x,y:pagePoint.y-dy}]});
    await delay(35);
   }
   await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await eventually(()=>evaluate('scrollY>'+pagePoint.scroll),100,'touch page scroll over map').catch(async e=>{console.log('Touch scroll diagnostic:',pagePoint,await evaluate("({scroll:scrollY,viewportScroll:document.querySelector('#map-viewport').scrollTop,hit:document.elementFromPoint("+pagePoint.x+","+pagePoint.y+")?.id})"));throw e;});
   assert.deepEqual(await camera(),first);
   assert.equal(await evaluate("document.querySelector('#map-touch-mode').getAttribute('aria-pressed')"),'false');
   await evaluate("document.querySelector('#map-touch-mode').click();true");
   assert.equal(await evaluate("getComputedStyle(document.querySelector('#map')).touchAction"),'none');
   await evaluate("document.querySelector('#zoom-in').click();true");
   const zoomed=await camera();assert.ok(zoomed.w>first.w);
   const p=await evaluate("(()=>{const v=document.querySelector('#map-viewport');v.scrollIntoView({block:'center'});const r=v.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
   await dragTouch(p.x,p.y,65,-40);
   const dragged=await camera();assert.notEqual(dragged.x,zoomed.x);assert.equal(dragged.raw,first.raw);assert.equal(dragged.hero,first.hero);
   await evaluate("document.querySelector('#center-hero').click();true");
   const centered=await camera();assert.notEqual(centered.x,dragged.x);assert.equal(centered.raw,first.raw);
   await evaluate("document.querySelector('#zoom-out').click();true");
   const out=await camera();assert.ok(Math.abs(out.w-first.w)<1);assert.equal(out.hero,first.hero);
   const pair=(spread)=>[{x:p.x-spread,y:p.y,id:0},{x:p.x+spread,y:p.y,id:1}];
   await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pair(25)});
   await cdp('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pair(55)});
   await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   const pinched=await camera();assert.ok(pinched.w>out.w);assert.equal(pinched.raw,first.raw);
   await evaluate("document.querySelector('#center-hero').click();document.querySelector('#map-touch-mode').click();true");
   assert.equal(await evaluate("getComputedStyle(document.querySelector('#map')).touchAction"),'pan-y');
   console.log('PASS phone page scroll, touch pan, zoom, center, no hero movement');
  }
  const old=await evaluate("document.querySelector('#position').textContent");
  if(mobile){
   const point=await evaluate(`(()=>{const b=document.querySelector('[data-move]:enabled');const [dx,dy]=b.dataset.move.split(',').map(Number);const [x,y]=document.querySelector('#position').textContent.match(/(\\d+), (\\d+)/).slice(1).map(Number);const c=document.querySelector('#map');document.querySelector('#map-viewport').scrollIntoView({block:'center'});const r=c.getBoundingClientRect();const cols=document.querySelectorAll('#text-map tr:first-child th').length-1;const rows=document.querySelectorAll('#text-map tr').length-1;return {x:r.left+c.clientLeft+(x-1+dx+.5)*c.clientWidth/cols,y:r.top+c.clientTop+(y-1+dy+.5)*c.clientHeight/rows}})()`);
   // A short landscape viewport may clip the target tile; use its corresponding direction button.
   if(point.y>=0&&point.y<height&&point.x>=0&&point.x<width)await touch(point.x,point.y);
   else{
    const b=await evaluate("(()=>{const e=document.querySelector('[data-move]:enabled');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
    await touch(b.x,b.y);
   }
  }else{
   const wheelPoint=()=>evaluate("(()=>{const v=document.querySelector('#map-viewport');v.scrollIntoView({block:'center'});const r=v.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,scroll:scrollY,w:document.querySelector('#map').clientWidth,raw:localStorage.getItem('frontierlords.save')}})()");
   const wheel=await wheelPoint();
   await cdp('Input.dispatchMouseEvent',{type:'mouseWheel',x:wheel.x,y:wheel.y,deltaX:0,deltaY:130});
   await eventually(()=>evaluate('scrollY>'+wheel.scroll),100,'mouse wheel page scroll over map');
   assert.equal(await evaluate("document.querySelector('#map').clientWidth"),wheel.w);
   const ctrlWheel=await wheelPoint();
   await cdp('Input.dispatchMouseEvent',{type:'mouseWheel',x:ctrlWheel.x,y:ctrlWheel.y,deltaX:0,deltaY:-90,modifiers:2});
   await eventually(()=>evaluate("document.querySelector('#map').clientWidth>"+ctrlWheel.w),100,'Ctrl+wheel zoom');
   assert.equal(await evaluate("localStorage.getItem('frontierlords.save')"),wheel.raw);
   await evaluate("document.querySelector('#zoom-out').click();document.querySelector('#center-hero').click();true");
   await evaluate("document.querySelector('#map').focus({preventScroll:true});true");
   const left=await evaluate("document.querySelector('#map').style.left");
   await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',modifiers:8});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',modifiers:8});
   assert.notEqual(await evaluate("document.querySelector('#map').style.left"),left);
   assert.equal(await evaluate("document.querySelector('#position').textContent"),old);
   await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Home'});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Home'});

   const dir=await evaluate("document.querySelector('[data-move]:enabled').dataset.move");
   const key={'0,-1':'ArrowUp','0,1':'ArrowDown','-1,0':'ArrowLeft','1,0':'ArrowRight'}[dir];
   await cdp('Input.dispatchKeyEvent',{type:'keyDown',key});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key});
  }
  const changed=await eventually(async()=>{const p=await evaluate("document.querySelector('#position').textContent");return p!==old&&p;});
  await cdp('Page.reload');await eventually(()=>evaluate("document.querySelector('#save-status')?.textContent?.includes('восстановлено')"));
  assert.equal(await evaluate("document.querySelector('#position').textContent"),changed);
  await evaluate("document.querySelector('#map-details').open=true;true");
  assert.equal(await evaluate("document.documentElement.scrollWidth"),layout.width);
  const ax=await cdp('Accessibility.getFullAXTree');
  for(const role of ['table','columnheader','rowheader'])assert.ok(ax.nodes.some(n=>n.role?.value===role&&!n.ignored),role);
  console.log(`PASS ${width}x${height} ${mobile?'touch':'keyboard'} RU save and accessible text map`);
 }
 // Isolated fixture: deterministic entropy and confirmation allow exact assertions.
 const randomFixture=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`
  // Deterministic, size-independent entropy: every new game draws the next
  // seed from a counter persisted in sessionStorage so it survives page
  // reloads. Seed 126 falls short of the exploration target.
  window.seedDraws=0;
  let nextSeed=Number(sessionStorage.getItem('fl.nextSeed')||126);
  crypto.getRandomValues=buffer=>{if(!(buffer instanceof Uint32Array)||buffer.length!==1)throw Error('Unexpected seed request');buffer[0]=nextSeed;nextSeed=nextSeed===126?905822282:nextSeed+1;sessionStorage.setItem('fl.nextSeed',nextSeed);window.seedDraws++;return buffer;};
  window.confirm=()=>window.restartOk;
 `});
 await viewport(1280,720,false);
 await cdp('Storage.clearDataForOrigin',{origin:new URL(url).origin,storageTypes:'local_storage'});
 await navigate(url);
 const inspect=()=>evaluate("({raw:localStorage.getItem('frontierlords.save'),seed:document.querySelector('#map-seed-display').textContent,draws:window.seedDraws,editable:!!document.querySelector('#scenario-seed'),mode:document.querySelector('#scenario-mode').value})");
 // Read the pixels of the top-left 8x8 cells, outside the initial reveal.
 // Different seeds must produce exactly the same opaque fog in the real app.
 const fogPixels=()=>evaluate("(()=>{const c=document.querySelector('#map'),d=c.getContext('2d').getImageData(0,0,400,400).data;let hash=2166136261;for(let i=0;i<d.length;i++){if(i%4===3&&d[i]!==255)throw Error('transparent fog');hash=Math.imul(hash^d[i],16777619);}return hash>>>0;})()");
 const initial=await inspect();
 assert.equal(await evaluate("document.querySelector('#objective-development').hidden"),false);
 // Both actual worlds place distinct hidden sites at 0,3; neither leaks into the text or pixels.
 assert.notEqual(newGame(905822282).sites['0,3'],newGame(905822283,true).sites['0,3']);
 assert.ok(newGame(905822282).sites['0,3']&&newGame(905822283,true).sites['0,3']);
 assert.equal(await evaluate("document.querySelector('#text-map').rows[4].cells[1].textContent"),'Unknown');
 const initialFog=await fogPixels();
 const miniFog=()=>evaluate("Array.from(document.querySelector('#minimap').getContext('2d').getImageData(0,0,20,20).data)");
 const initialMiniFog=await miniFog();
 assert.equal(initial.editable,false);assert.equal(initial.draws,2);assert.equal(JSON.parse(initial.raw).state.seed,905822282);
 assert.equal(JSON.parse(initial.raw).version,SAVE_VERSION);assert.equal(initial.mode,'classic');
 await cdp('Page.reload');await eventually(()=>evaluate("document.querySelector('#save-status')?.textContent?.includes('restored')"));
 const restored=await inspect();assert.equal(restored.raw,initial.raw);assert.equal(restored.seed,initial.seed);assert.equal(restored.draws,0);
 await evaluate("document.querySelector('#scenario-mode').value='rival';document.querySelector('#restart').click();true");
 const cancelled=await inspect();assert.equal(cancelled.raw,restored.raw);assert.equal(cancelled.seed,restored.seed);assert.equal(cancelled.draws,0);
 // Consume a fixture value only through confirmed new games.
 await evaluate("window.restartOk=true;document.querySelector('#restart').click();true");
 const rival=await inspect();assert.equal(await fogPixels(),initialFog,'Unexplored pixels must not depend on terrain or rival mode');assert.deepEqual(await miniFog(),initialMiniFog,'Minimap fog must not depend on terrain or mode');assert.equal(JSON.parse(rival.raw).mode,'rival');assert.equal(JSON.parse(rival.raw).version,SAVE_VERSION);assert.equal(JSON.parse(rival.raw).state.seed,905822283);assert.notEqual(rival.seed,restored.seed);assert.ok(rival.draws>=1);
 await evaluate("document.querySelector('#scenario-mode').value='classic';document.querySelector('#restart').click();true");
 const classic=await inspect();assert.equal(JSON.parse(classic.raw).state.seed,905822284);assert.equal(JSON.parse(classic.raw).mode,'classic');assert.equal(JSON.parse(classic.raw).version,SAVE_VERSION);assert.ok(classic.draws>=1);assert.notEqual(classic.seed,rival.seed);
 await cdp('Page.reload');await eventually(()=>evaluate("document.querySelector('#save-status')?.textContent?.includes('restored')"));
 const last=await inspect();assert.equal(last.raw,classic.raw);assert.equal(last.seed,classic.seed);assert.equal(last.draws,0);
 // Use a disposable explored site fixture to exercise the exact packaged UI, reward and save.
 const siteWorld=newGame(42),[siteKey]=Object.entries(siteWorld.sites).find(([,kind])=>kind==='treasure');
 const [siteX,siteY]=siteKey.split(',').map(Number);
 const siteState={...siteWorld,hero:{...siteWorld.hero,x:siteX,y:siteY},seen:siteWorld.map.flatMap((row,y)=>row.map((_,x)=>x+','+y))};
 await evaluate("localStorage.setItem('frontierlords.save',"+JSON.stringify(encodeSave(siteState))+");true");
 await cdp('Page.reload');await eventually(()=>evaluate("document.querySelector('#save-status')?.textContent?.includes('restored')"));
 assert.equal(await evaluate("document.querySelector('#site-panel').hidden"),false);
 assert.ok((await evaluate("document.querySelector('#site-info').textContent")).includes('Treasure'));
 assert.equal(await evaluate("document.querySelector('#investigate').disabled"),false);
 await evaluate("document.querySelector('[data-build=farm]').click();true");
 assert.ok((await evaluate("document.querySelector('#gold-flow').textContent")).startsWith('+2'));
 await evaluate("document.querySelector('#language').value='ru';document.querySelector('#language').dispatchEvent(new Event('change'));true");
 assert.ok((await evaluate("document.querySelector('#site-info').textContent")).includes('Сокровище'));
 assert.ok((await evaluate("document.querySelector('#salvage').textContent")).includes('10 дерева'));
 const siteBefore=JSON.parse((await inspect()).raw);
 const sitePixels=()=>evaluate("(()=>{const d=document.querySelector('#map').getContext('2d').getImageData("+siteX*50+","+siteY*50+",50,50).data;let h=2166136261;for(const x of d)h=Math.imul(h^x,16777619);return h>>>0;})()");
 const beforePixels=await sitePixels();
 await evaluate("document.querySelector('#investigate').click();true");
 const collected=JSON.parse((await inspect()).raw);
 assert.equal(collected.state.resources.gold,siteBefore.state.resources.gold+6);
 assert.equal(collected.state.hero.moves,siteBefore.state.hero.moves-1);
 assert.deepEqual(collected.state.resolvedSites,[siteKey]);assert.notEqual(await sitePixels(),beforePixels);
 assert.equal(await evaluate("document.querySelector('#site-panel').hidden"),true);
 await cdp('Page.reload');await eventually(()=>evaluate("document.querySelector('#save-status')?.textContent?.includes('восстановлено')"));
 assert.deepEqual(JSON.parse((await inspect()).raw),collected);
 assert.equal(await evaluate("document.querySelector('#investigate').disabled"),true);
 await evaluate("document.querySelector('#language').value='en';document.querySelector('#language').dispatchEvent(new Event('change'));true");
 await evaluate("localStorage.setItem('frontierlords.save',"+JSON.stringify(encodeSave(siteState))+");true");
 await cdp('Page.reload');await eventually(()=>evaluate("document.querySelector('#save-status')?.textContent?.includes('restored')"));
 await evaluate("document.querySelector('#salvage').click();true");
 const taken=JSON.parse((await inspect()).raw);
 assert.deepEqual(taken.state.salvagedSites,[siteKey]);assert.equal(taken.state.resources.wood,siteState.resources.wood+10);
 assert.equal(taken.state.resources.gold,siteState.resources.gold);
 assert.equal(await evaluate("document.querySelector('#investigate').disabled"),true);
 console.log('PASS site discovery, localized reward, actual Canvas removal and save restore');
 for(const bad of ['broken-save',JSON.stringify({...collected,version:SAVE_VERSION-1})]){
  await evaluate("localStorage.setItem('frontierlords.save',"+JSON.stringify(bad)+");true");
  await cdp('Page.reload');await eventually(()=>evaluate("document.querySelector('#save-status')?.textContent?.includes('New game started')"));
  const fresh=JSON.parse((await inspect()).raw);
  assert.equal(fresh.version,SAVE_VERSION);assert.equal(fresh.state.turn,1);assert.deepEqual(fresh.state.resolvedSites,[]);
  await cdp('Page.reload');await eventually(()=>evaluate("document.querySelector('#save-status')?.textContent?.includes('restored')"));
  assert.deepEqual(JSON.parse((await inspect()).raw),fresh);
 }
 await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:randomFixture.identifier});
 console.log('PASS random map start, both modes, cancelled restart, reload and invalid save recovery');
 assert.equal(await evaluate("document.querySelector('[data-trade]').hidden"),true);
 const market=newGame(42);
 market.settlement.buildings={farm:2,lumberMill:1,barracks:0};
 await evaluate("localStorage.setItem('frontierlords.save',"+JSON.stringify(encodeSave(market))+");true");
 await cdp('Page.reload');await eventually(()=>evaluate("document.querySelector('#save-status')?.textContent?.includes('restored')"));
 assert.equal(await evaluate("document.querySelector('[data-trade]').textContent"),'6 food → 3 wood');
 await evaluate("document.querySelector('#language').value='ru';document.querySelector('#language').dispatchEvent(new Event('change'));true");
 assert.equal(await evaluate("document.querySelector('[data-trade]').textContent"),'6 пищи → 3 дерева');
 await evaluate("document.querySelector('[data-trade]').click();true");
 assert.equal(await evaluate("document.querySelectorAll('[data-trade]:disabled').length"),3);
 const traded=JSON.parse((await inspect()).raw);
 assert.deepEqual(traded.state.resources,{food:6,wood:11,gold:4});
 assert.equal(traded.state.hero.moves,0);
 await evaluate("document.querySelector('#language').value='en';document.querySelector('#language').dispatchEvent(new Event('change'));true");
 await cdp('Page.reload');await eventually(()=>evaluate("document.querySelector('#save-status')?.textContent?.includes('restored')"));
 assert.deepEqual(JSON.parse((await inspect()).raw),traded);
 console.log('PASS market unlock, EN/RU trade, action budget and reload');
 // Small visual samples of a disposable deterministic world, only in exact-head PR logs.
 if(process.env.GITHUB_EVENT_NAME==='pull_request'&&process.env.GITHUB_JOB==='pr_head'){
  const base=newGame(5,true);
  const preview={...base,turn:10,hero:{...base.hero,x:11},settlement:{...base.settlement,buildings:{farm:2,lumberMill:1,barracks:1},troops:2},
   seen:base.map.flatMap((row,y)=>row.map((_,x)=>[x,y])).filter(([x,y])=>x>=3&&x<=17&&y>=3&&y<=17).map(([x,y])=>x+','+y),rival:['8,9','13,12']};
  const raw=encodeSave(preview);
  for(const [width,height,mobile] of [[1280,720,false],[390,844,true]]){
   await viewport(width,height,mobile);
   await evaluate("localStorage.setItem('frontierlords.save',"+JSON.stringify(raw)+");true");
   await cdp('Page.reload');await eventually(()=>evaluate("document.querySelector('#save-status')?.textContent?.includes('restored')"));
   const clip=await evaluate("(()=>{const v=document.querySelector('#map-viewport'),r=v.getBoundingClientRect();return {x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height,scale:innerWidth>500?.65:1}})()");
   const shot=await cdp('Page.captureScreenshot',{format:'jpeg',quality:42,captureBeyondViewport:true,clip});
   assert.ok(shot.data.length>1000);
   console.log('FRONTIER_VISUAL_'+width+' '+shot.data);
   const area=await evaluate("(()=>{const r=document.querySelector('#market-info').parentElement.getBoundingClientRect();return {x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height,scale:1}})()");
   const panel=await cdp('Page.captureScreenshot',{format:'jpeg',quality:65,captureBeyondViewport:true,clip:area});
   console.log('FRONTIER_MARKET_'+width+' '+panel.data);
  }
 }

 for(const failure of ['null','throw']){
  const script=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:failure==='null'?'HTMLCanvasElement.prototype.getContext=()=>null':'HTMLCanvasElement.prototype.getContext=()=>{throw Error("disabled")}'}); 
  await viewport(390,844,true);
  await cdp('Storage.clearDataForOrigin',{origin:new URL(url).origin,storageTypes:'local_storage'});
  await navigate(url);
  const result=await evaluate("({hidden:document.querySelector('#map').hidden,fallback:!document.querySelector('#map-fallback').hidden,open:document.querySelector('#map-details').open})");
  assert.deepEqual(result,{hidden:true,fallback:true,open:true});
  const ax=await cdp('Accessibility.getFullAXTree');
  for(const role of ['table','columnheader','rowheader'])assert.ok(ax.nodes.some(n=>n.role?.value===role&&!n.ignored),role);
  const old=await evaluate("document.querySelector('#position').textContent");
  const b=await evaluate("(()=>{const e=document.querySelector('[data-move]:enabled');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await touch(b.x,b.y);await eventually(async()=>await evaluate("document.querySelector('#position').textContent")!==old);
  await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:script.identifier});
  console.log('PASS Canvas '+failure+' fallback and touch movement');
 }
}finally{
 ws?.close();
 if(chrome){
  const stopChrome=signal=>{
   try{
    if(chromeDetached&&chrome.pid)process.kill(-chrome.pid,signal);
    else if(chrome.exitCode===null&&chrome.signalCode===null)chrome.kill(signal);
   }catch{}
  };
  stopChrome('SIGTERM');
  await Promise.race([chromeClose??Promise.resolve(),delay(2000)]);
  stopChrome('SIGKILL');
  await Promise.race([chromeClose??Promise.resolve(),delay(2000)]);
 }
 server?.close();
 rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:100});
}
