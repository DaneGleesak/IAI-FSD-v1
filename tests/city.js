'use strict';
/* Search a whole city: the city's box from the address search, then small circles one after another.
   Invented city and buildings. Stops early when a server asks us to wait; never asks again after that. */
const { launch, suite } = require('./lib');
const t = suite('city search');
(async()=>{
  const T = await launch({ touch: true }); const { page } = T;
  const S = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem(KEY)));
  const SECRETS = ['ZZ-SECRET-NOTE','secret.person@example.test','ZZ-SECRET-CO'];
  const BOX = ['39.9500','39.9800','-83.0100','-82.9700'];       /* south, north, west, east: about 2 by 3 miles */
  const city = (name,box)=>[{display_name:name, lat:'39.965', lon:'-82.99', boundingbox:box||BOX, type:'city'}];
  await T.open();
  await page.evaluate(()=>{ state.settings.lookups.on=true; state.map.pin={lat:41.5,lon:-81.6,label:'Elsewhere'}; state.map.radius=3219; state.settings.sender.company='ZZ-SECRET-CO';
    const l=newLead({name:'Mock Lead', notes:[{id:uid(),text:'ZZ-SECRET-NOTE',ts:1}]}); state.properties.unshift(l); save(); });
  await page.reload(); await page.waitForSelector('#nav button');
  const fast = ()=>page.evaluate(()=>{ CITY_WAIT_MS=30; OVERPASS_RETRY_MS=30; Object.keys(overpassHold).forEach(k=>delete overpassHold[k]); state.search.last=null; save(); });
  await page.evaluate(()=>show('map')); await page.waitForSelector('#cityCard'); await fast();
  t.ok(!(await page.isVisible('#cityIn')), 'the city search starts folded to one line, so the map stays first'); await page.click('#cityCard summary'); await page.waitForSelector('#cityIn', {state:'visible'});
  const ops = ()=>T.outside.filter(r=>/overpass/.test(r.url)), nom = ()=>T.outside.filter(r=>/nominatim/.test(r.url));
  const reset = ()=>{ T.outside.length=0; T.bodies.length=0; };
  const toastHas = (re,ms)=>page.waitForFunction(r=>new RegExp(r).test(document.getElementById('toast').textContent), re.source, {timeout:ms||20000});
  const startCity = async(text)=>{ await page.fill('#cityIn', text); await page.click('#cityGo'); await page.waitForSelector('#cfPay'); };
  const idle = ()=>page.waitForFunction(()=>!cityRunning && !searchBusy, null, {timeout:30000});

  /* step 1: the city lookup shows exactly what is typed, and sends nothing until Look up */
  T.hooks.nominatim = ()=>city('Mocktown, Mock County, Ohio, United States');
  reset(); await startCity('Mocktown, Ohio');
  t.eq(await page.inputValue('#cfPay'), 'Mocktown, Ohio', 'the lookup shows the exact words typed'); t.ok(/nominatim\.openstreetmap\.org/.test(await page.textContent('#dlg')), 'and names the address search');
  t.eq(T.outside.filter(r=>!/tile\.openstreetmap/.test(r.url)).length, 0, 'nothing is sent before Look up');
  await page.click('#cfOk');

  /* step 2: the plan: how many circles, the first request, the hosts */
  await page.waitForFunction(()=>/small circles/.test((document.getElementById('dlg')||{}).textContent||''), null, {timeout:10000});
  const shown = await page.inputValue('#cfPay'), dtxt = await page.textContent('#dlg');
  const nCircles = (shown.match(/^\/\/ circle \d+:/gm)||[]).length;
  t.ok(nCircles>=4 && nCircles<=36, 'the plan lists the circles ('+nCircles+')'); t.ok(/\[out:json\]/.test(shown) && /around:1609/.test(shown), 'and shows the first request word for word');
  t.ok(/overpass-api\.de/.test(dtxt) && /overpass\.private\.coffee/.test(dtxt) && /backup/.test(dtxt), 'it names the main server and the backup'); t.ok(/just outside the city limits/.test(dtxt), 'and says the box can include buildings just outside the city');
  t.ok(SECRETS.every(x=>!shown.includes(x)), 'none of the planted private data is in it'); t.eq(ops().length, 0, 'no building search is made before Search city');
  const nomBefore = nom().length; t.eq(nomBefore, 1, 'one address lookup was made');

  /* a normal run: one request per circle, one at a time, then airports */
  let active = 0, maxActive = 0;
  T.hooks.overpass = ()=>{ active++; maxActive=Math.max(maxActive,active); setTimeout(()=>{active--;},5); return null; };
  await page.click('#cfOk'); await page.waitForFunction(()=>cityRunning, null, {timeout:5000});
  t.eq(await page.textContent('#cityGo'), 'Stop', 'the button becomes Stop while it runs'); await idle();
  t.eq(ops().length, nCircles+1, 'one request for each circle, plus one for the airports ('+ops().length+')'); t.ok(ops().every(r=>r.method==='POST' && /overpass-api\.de/.test(r.url)), 'all POSTs, all to the main server');
  t.ok(T.bodies.join('\n').indexOf('ZZ-SECRET')<0, 'nothing private was sent');
  let st = await S(), L = st.search.last;
  t.eq(L.city, true, 'the result is marked as a city search'); t.ok(/^City: Mocktown/.test(L.label), 'labelled with the city'); t.eq(L.partial, [], 'nothing is marked unfinished');
  t.eq(L.items.length, 3, 'the same four mock buildings are found once each, and the plain one is filtered');
  t.eq(st.map.pin.label, 'Elsewhere', 'the pin and radius of the area search were not touched'); t.eq(st.map.radius, 3219, 'nor the radius');
  t.eq(st.search.runs[0].label, L.label, 'it is listed under Recent searches');
  await page.waitForSelector('#results .rcard'); t.ok(!(await page.$('#partialNote')), 'no warning is shown');
  t.ok(!(await page.$eval('[data-act="review-open"]', b=>b.disabled)), 'Swipe through is ready with the same deck'); t.eq(await page.textContent('#cityGo'), 'Search city', 'the button is back');

  /* a server that says "wait": the run stops there, keeps what it found, asks no more */
  await fast(); reset(); T.hooks.nominatim = ()=>city('Mocktown, Mock County, Ohio, United States');
  let n1=0, n2=0; T.hooks.overpass = ()=>(++n1>=3 ? {status:429} : null); T.hooks.overpass2 = ()=>(++n2>=1 ? {status:429} : null);
  await startCity('Mocktown'); await page.click('#cfOk'); await page.waitForFunction(()=>/small circles/.test((document.getElementById('dlg')||{}).textContent||'')); await page.click('#cfOk');
  await toastHas(/Stopped at circle 3 of \d+/); await idle();
  const seen = ops().length; await page.waitForTimeout(600); t.eq(ops().length, seen, 'after "wait" nothing more is asked ('+seen+' requests)');
  st = await S(); L = st.search.last;
  t.ok(L.items.length>0, 'what was found before the stop is kept'); t.ok(L.partial.length===1 && new RegExp('^'+(nCircles-2)+' of '+nCircles+' circles$').test(L.partial[0]), 'and the unfinished circles are counted ('+L.partial+')');
  await page.waitForSelector('#partialNote'); t.ok(/Search the city again/.test(await page.textContent('#partialNote')), 'the note says how to try again, for a city');
  t.ok(L.partial.join().length<40, 'the note fits what the app keeps');

  /* Stop keeps what is found */
  await fast(); reset(); T.hooks.overpass = ()=>null; T.hooks.overpass2 = null; await page.evaluate(()=>{ CITY_WAIT_MS=400; });
  await startCity('Mocktown'); await page.click('#cfOk'); await page.waitForFunction(()=>/small circles/.test((document.getElementById('dlg')||{}).textContent||'')); await page.click('#cfOk');
  await page.waitForFunction(()=>cityRunning); await page.waitForTimeout(500); await page.click('#cityGo'); await toastHas(/^Stopped\. Kept/); await idle();
  t.ok(ops().length < nCircles, 'tapping Stop ends it early ('+ops().length+' of '+nCircles+')'); st = await S(); t.ok(st.search.last.items.length>0 && st.search.last.partial.length===1, 'and keeps what was found');

  /* too big for a phone: nothing is asked */
  await fast(); reset(); T.hooks.nominatim = ()=>city('Bigville, Big County, Ohio, United States', ['39.0','40.0','-84.0','-82.0']);
  await startCity('Bigville'); await page.click('#cfOk'); await page.waitForFunction(()=>/too big for the phone/.test((document.getElementById('dlg')||{}).textContent||''), null, {timeout:10000});
  t.ok(/Mac mini/.test(await page.textContent('#dlg')), 'a city that needs too many circles is declined, pointing to the Mac mini'); t.eq(ops().length, 0, 'and no building search is made'); await page.click('#dlg [data-act="dlg-close"]');

  /* nothing found, and more than one place */
  T.hooks.nominatim = ()=>[]; await startCity('Nowhereville'); await page.click('#cfOk'); await toastHas(/No city found/); t.eq(ops().length, 0, 'no place found: nothing else is asked');
  T.hooks.nominatim = ()=>[{display_name:'Springfield, A County, Ohio', lat:'1', lon:'1', boundingbox:BOX},{display_name:'Springfield, B County, Illinois', lat:'2', lon:'2', boundingbox:BOX}];
  await startCity('Springfield'); await page.click('#cfOk'); await page.waitForSelector('#pl .prow'); t.eq((await page.$$('#pl .prow')).length, 2, 'two cities with the same name: you pick which'); await page.click('#dlg [data-act="dlg-close"]');
  T.hooks.nominatim = ()=>[{display_name:'Odd, Place', lat:'1', lon:'1', boundingbox:['x','y','z','w']}]; await startCity('Odd'); await page.click('#cfOk'); await toastHas(/No city found/); t.ok(true, 'a place with a broken outline is ignored');

  /* old saves and nothing leaking */
  const r = await page.evaluate(()=>{ const o=JSON.parse(JSON.stringify(state)); o.search.last={ts:1,lat:1,lon:1,radius:1609,crit:{},label:'old',total:0,items:[]}; return normalize(o).search.last.city; });
  t.eq(r, false, 'an older save without the field reads as not a city search');
  t.ok(T.outside.every(r=>/nominatim|overpass|tile\.openstreetmap/.test(r.url)), 'only the approved hosts were used');
  t.eq(T.errors, [], 'no script errors'); t.eq(T.dialogs, [], 'no native dialogs');
  await T.close(); t.done();
})().catch(e=>{ console.error(e); process.exit(1); });
