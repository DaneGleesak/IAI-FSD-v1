'use strict';
/* IAI Field Sales Dashboard: the Territory Map. Tap a spot, say how far and what to look for,
   and the buildings come back ranked, most worth reaching first, with the reasons. */
let searchBusy=false;
const MAP_TABS=[['search','Map search'],['saved','Saved areas'],['recent','Recent searches']];
const MIN_STORIES=[0,2,3,5,8,12,20];

function leadIndex(){ const m=new Map(); state.properties.forEach(l=>{ if(l.osm) m.set(l.osm,l); }); return m; }
function rowsNow(){
  const L=state.search.last; if(!L) return [];
  const idx=leadIndex(), rows=rankCands(L.items, state.map.lens, {lat:L.lat, lon:L.lon}, L.radius);
  rows.forEach(r=>{ r.lead=idx.get(r.c.id)||null; });
  return rows;
}
function viewMap(m){
  setTop('Territory Map','Source, rank and research buildings');
  if(!state.settings.lookups.on){ m.innerHTML=consentCard()+packRow()+(state.search.last?'<div id="results"></div>':''); if(state.search.last) paintResults(); return; }
  m.innerHTML='<div class="seg" role="tablist">'+MAP_TABS.map(([k,l])=>'<button role="tab" aria-selected="'+(state.ui.mapTab===k)+'" class="'+(state.ui.mapTab===k?'on':'')+'" data-act="map-tab" data-t="'+k+'">'+l+'</button>').join('')+'</div><div id="mapBody"></div>';
  const body=$('#mapBody',m);
  if(state.ui.mapTab==='saved') paintSaved(body); else if(state.ui.mapTab==='recent') paintRecent(body); else paintSearch(body);
}
ACT['map-tab']=el=>{ state.ui.mapTab=el.dataset.t; MSHOW=20; save(); show('map'); };
let MSHOW=20;

/* ---------- Map search ---------- */
function paintSearch(body){
  body.innerHTML=cityCard()+'<div class="findbar"><input class="in" id="mAddr" maxlength="160" placeholder="Go to an address or place" autocomplete="off" enterkeyhint="go" aria-label="Address or place"><button class="btn" id="mGo">Go</button><button class="btn quiet" id="mRes" title="Find the building at this address and open its research">'+ic('search')+' Research</button></div>'+
    '<div class="map" id="mapHost" tabindex="0" role="application" aria-label="Map. Drag to move, pinch or scroll to zoom, tap to drop a pin. Arrow keys move, plus and minus zoom, Enter pins the middle."></div>'+
    '<section class="card" id="mapCtl"></section><div id="results"></div>';
  mapMount($('#mapHost',body)); MAP.rows=rowsNow(); MAP.onPin=()=>paintCtl(); MAP.onMark=r=>openCand(r.c,{band:r.band, why:r.why});
  if(state.map.pin && !state.map.view) mapFitTo(state.map.pin.lat, state.map.pin.lon, state.map.radius); else mapDraw();
  paintCtl(); paintResults();
  const inp=$('#mAddr',body);
  $('#cityGo',body).addEventListener('click',()=>cityGo($('#cityIn',body).value));
  $('#cityIn',body).addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); cityGo(e.target.value); } });
  $('#mGo',body).addEventListener('click',()=>addrGo(inp.value,false));
  $('#mRes',body).addEventListener('click',()=>addrGo(inp.value,true));
  inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); addrGo(inp.value,false); } });
}
function paintCtl(){
  const box=$('#mapCtl'); if(!box) return; const M=state.map, c=M.crit, P=M.pin;
  if(state.search.last && state.ui.ctlOpen===false){
    box.innerHTML='<div class="line" id="ctlSum"><span id="pinTxt">'+(P?'📍 '+esc(P.label||(P.lat.toFixed(4)+', '+P.lon.toFixed(4))):'Tap the map to drop a pin')+'</span> · '+esc(radLabel(M.radius))+'</div>'+
      '<div class="btnrow2"><button class="btn" id="cGo"'+(P?'':' disabled')+'>Search again</button><button class="btn quiet" id="cEdit">Change filters</button></div>';
    $('#cEdit',box).addEventListener('click',()=>{ state.ui.ctlOpen=true; save(); paintCtl(); });
    $('#cGo',box).addEventListener('click',runSearch); return;
  }
  box.innerHTML='<div class="lab first">Where</div><div class="line" id="pinTxt">'+(P?'📍 '+(P.label?esc(P.label)+' · ':'')+P.lat.toFixed(4)+', '+P.lon.toFixed(4):'Tap the map to drop a pin where you want to look.')+'</div>'+
    '<div class="lab">Radius</div><div class="chips" id="cRad">'+RADII.map(([mm,l])=>'<button class="chip'+(M.radius===mm?' on':'')+'" data-v="'+mm+'">'+l+'</button>').join('')+'</div>'+
    '<div class="lab">Quick picks</div><div class="chips scroll" id="cPre">'+Object.keys(PRESETS).map(k=>'<button class="chip'+(c.preset===k?' on':'')+'" data-v="'+k+'">'+esc(PRESETS[k].label)+'</button>').join('')+'</div>'+
    '<div class="lab">Building type <small class="muted">(none picked means any)</small></div><div class="chips" id="cTy">'+TYPE_KEYS.map(k=>'<button class="chip'+(c.types.includes(k)?' on':'')+'" data-v="'+k+'">'+TYPES[k].icon+' '+esc(TYPES[k].label)+'</button>').join('')+'</div>'+
    '<div class="lab">Min stories</div><div class="chips" id="cLv">'+MIN_STORIES.map(v=>'<button class="chip'+(c.minLevels===v?' on':'')+'" data-v="'+v+'">'+(v?v+'+':'Any')+'</button>').join('')+'</div>'+
    '<div class="lab">Services to offer</div><div class="chips scroll" id="cSv">'+Object.keys(SERVICE_FAMILIES).map(k=>'<button class="chip'+(M.offer.includes(k)?' on':'')+'" data-v="'+k+'" aria-pressed="'+M.offer.includes(k)+'">'+esc(SERVICE_FAMILIES[k].label)+'</button>').join('')+'</div>'+
    '<div class="chips"><button class="chip wrap'+(c.unknownLevels?' on':'')+'" id="cUnk" aria-pressed="'+c.unknownLevels+'">'+(c.unknownLevels?'✓ ':'')+'Include buildings with no floor count on the map</button></div>'+
    '<p class="muted sm">'+esc(critText(c))+'</p>'+
    '<div class="chips actionbar"><button class="btn" id="cGo"'+(P?'':' disabled')+'>'+ic('search')+' Search this area</button><button class="btn quiet" id="cSave"'+(P?'':' disabled')+'>Save area</button></div>'+
    '<div class="privline">Map data © OpenStreetMap contributors. Floors and outlines are volunteer-mapped, so they are estimates to confirm on site.</div>';
  const edit=f=>{ f(); c.preset=PRESETS[c.preset] && JSON.stringify([c.minLevels,c.types.slice().sort()])===JSON.stringify([PRESETS[c.preset].minLevels,PRESETS[c.preset].types.slice().sort()]) ? c.preset : 'custom'; save(); paintCtl(); };
  $$('#cRad [data-v]',box).forEach(b=>b.addEventListener('click',()=>{ M.radius=Number(b.dataset.v); save(); if(MAP){ mapDraw(); if(P) mapFitTo(P.lat,P.lon,M.radius); } paintCtl(); }));
  $$('#cPre [data-v]',box).forEach(b=>b.addEventListener('click',()=>{ M.crit=critClean({preset:b.dataset.v}); save(); paintCtl(); }));
  $$('#cTy [data-v]',box).forEach(b=>b.addEventListener('click',()=>edit(()=>{ const k=b.dataset.v; c.types=c.types.includes(k)?c.types.filter(x=>x!==k):c.types.concat(k); })));
  $$('#cLv [data-v]',box).forEach(b=>b.addEventListener('click',()=>edit(()=>{ c.minLevels=Number(b.dataset.v); })));
  $$('#cSv [data-v]',box).forEach(b=>b.addEventListener('click',()=>{ const k=b.dataset.v; M.offer=M.offer.includes(k)?M.offer.filter(x=>x!==k):M.offer.concat(k); save(); paintCtl(); }));
  $('#cUnk',box).addEventListener('click',()=>{ c.unknownLevels=!c.unknownLevels; c.preset='custom'; save(); paintCtl(); });
  $('#cGo',box).addEventListener('click',runSearch);
  $('#cSave',box).addEventListener('click',saveAreaDlg);
}

/* ---------- Search this area: the exact request first ---------- */
/* One request to the building search, with manners (the public server asks for this):
   - after a "too many requests" (429) that server is left alone for 30 seconds, and a new search says so instead of asking again;
   - a gateway error (502/503/504) gets one more round after a short pause, never a rapid retry;
   - the main server is asked first. The backup (owner-approved) is asked only when the main one is busy, down or silent;
   - a server that says it ran out of time (the area is too big) is not asked again, here or at the backup. */
const OVERPASS_URLS=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter'];
let OVERPASS_RETRY_MS=10000, OVERPASS_HOLD_MS=30000;
const overpassHold={};      /* url -> time (ms) before which it is not asked again */
let overpassVia='';         /* which host answered the last request */
async function overpassPost(q){
  overpassVia=''; let lastErr=null, rate=null;
  for(let round=0;round<2;round++){
    let gateway=false, asked=0;
    for(const url of OVERPASS_URLS){
      if((overpassHold[url]||0)>Date.now()) continue;
      asked++;
      try{
        const j=await fetchJSON(url,{method:'POST', headers:{'content-type':'application/x-www-form-urlencoded'}, body:'data='+encodeURIComponent(q), ms:60000});
        /* the server answers 200 with a remark when it ran out of time: that is a failed part, not "nothing found" */
        if(j && typeof j.remark==='string' && /timed out|out of memory|runtime error/i.test(j.remark)) throw new Error('SERVER-TIMEOUT '+j.remark.slice(0,60));
        overpassVia=url; return j;
      }catch(e){
        lastErr=e; const m=String(e && e.message);
        if(/SERVER-TIMEOUT/.test(m)) throw e;
        if(/HTTP 429/.test(m)){ overpassHold[url]=Date.now()+OVERPASS_HOLD_MS; rate=e; }
        else if(/HTTP (502|503|504)/.test(m)) gateway=true;
      }
    }
    if(!asked){ const left=Math.max(0,Math.ceil((Math.min(...OVERPASS_URLS.map(u=>overpassHold[u]||0))-Date.now())/1000)); throw new Error('HOLD '+left); }
    if(!(gateway && round===0)) break;     /* only a gateway error earns one more round */
    await new Promise(r=>setTimeout(r,OVERPASS_RETRY_MS));
  }
  throw rate || lastErr || new Error('No answer');
}
function searchBtn(text){ const b=$('#cGo'); if(b){ b.disabled=!!text; if(text) b.textContent=text; } }
async function runSearch(){
  const M=state.map, pin=M.pin; if(!pin){ toast('Tap the map to drop a pin first'); return; }
  if(searchBusy){ toast('A search is still running'); return; }
  const parts=buildQueries(pin.lat, pin.lon, M.radius, M.crit), q=joinQueries(parts);
  confirmSend({title:'🔍 Search this area?', intro:'OpenStreetMap’s building data is searched for the place and filters below, as '+parts.length+' gentle requests (the buildings, then airport distances). If the main server is busy, the backup server is asked instead. Nothing else is sent.', hosts:[HOSTS.overpass, HOSTS.overpass2],
    lines:['📍 Center '+pin.lat.toFixed(4)+', '+pin.lon.toFixed(4), '↔ Radius '+esc(radLabel(M.radius)), '🎯 '+esc(critText(M.crit))], payload:q, ok:'Search'}, async text=>{
    searchBusy=true; const reqs=splitQueries(text), merged=[], seen=new Set(), failed=[]; let okBuild=0, lastErr=null, usedBackup=false;
    try{
      for(let i=0;i<reqs.length;i++){
        searchBtn('Searching '+(i+1)+'/'+reqs.length+'…');
        try{
          const j=await overpassPost(reqs[i].q);
          (j && Array.isArray(j.elements) ? j.elements : []).forEach(el=>{ const k=el.type+el.id; if(!seen.has(k)){ seen.add(k); merged.push(el); } });
          if(!reqs[i].optional){ okBuild++; if(/private\.coffee/.test(overpassVia)) usedBackup=true; }
        }catch(e){
          lastErr=e; failed.push(reqs[i].optional ? 'Airport distances' : reqs[i].label);
          if(!reqs[i].optional || /HTTP 429|HOLD/.test(String(e && e.message))) break;   /* a refused or failed search stops here: no more asking */
        }
      }
      if(!okBuild){ searchBusy=false; toast('Search failed: '+netMsg(lastErr)); if(state.ui.tab==='map' && MAP) paintCtl(); return; }
      const parsed=parseOverpass({elements:merged}), kept=parsed.items.filter(c=>keepCand(c,M.crit));
      const top=rankCands(kept,'balanced',pin,M.radius).slice(0,400).map(r=>r.c);
      const label=pin.label || (pin.lat.toFixed(3)+', '+pin.lon.toFixed(3));
      state.search.last={ts:Date.now(), lat:pin.lat, lon:pin.lon, radius:M.radius, crit:critClean(M.crit), label, total:parsed.items.length, airports:parsed.air.slice(0,20), items:top.map(candClean).filter(Boolean), partial:failed};
      state.search.runs.unshift({id:uid(), ts:Date.now(), label, lat:pin.lat, lon:pin.lon, radius:M.radius, crit:critClean(M.crit), found:parsed.items.length, kept:kept.length}); state.search.runs=state.search.runs.slice(0,30);
      state.ui.ctlOpen=kept.length===0; save(); searchBusy=false; MSHOW=20;
      toast(failed.length ? '⚠ Partly done: '+failed.join(', ')+' did not finish' : usedBackup ? '✓ Done with the backup server (its map data can be a little older): '+plural(kept.length,'building')+' match' : kept.length ? '✓ '+plural(kept.length,'building')+' match, ranked' : 'Nothing matched. Try a wider radius or looser filters.');
      if(state.ui.tab==='map' && state.ui.mapTab==='search' && MAP){ MAP.rows=rowsNow(); mapDraw(); paintCtl(); paintResults(); const r=$('#mapHost'); if(r&&kept.length) r.scrollIntoView({behavior:'smooth',block:'start'}); }
    }catch(e){
      searchBusy=false; toast('Search failed: '+netMsg(e)); if(state.ui.tab==='map' && MAP) paintCtl();
    }
  });
}

/* ---------- Search a whole city: its box from the address search, then small circles one after another ---------- */
/* The same manners as one search, for each circle: one at a time, a few seconds apart, the main server first and the backup
   only when it is busy. A "too many requests" (429) or a server on hold stops the run there and keeps what was found; two
   failures in a row stop it too. A circle the server ran out of time on is skipped, not asked again. */
const CITY_R=1609, CITY_MAX=36;
let CITY_WAIT_MS=8000, cityStop=false, cityRunning=false;
function cityCard(){
  return '<details class="card cityd" id="cityCard"'+(cityRunning?' open':'')+'><summary>🏙 Search a whole city</summary><p class="muted sm">Type a city. The map is cut into small circles that are searched one after another, a few seconds apart (a few minutes in all), and every building goes into one list for Swipe through. It uses the filters below the map.</p>'+
    '<div class="findbar"><input class="in" id="cityIn" maxlength="120" placeholder="City, state" autocomplete="off" enterkeyhint="go" aria-label="City"><button class="btn" id="cityGo">Search city</button></div>'+
    '<p class="muted sm" id="cityStat" aria-live="polite"></p></details>';
}
function cityStat(t){ const b=$('#cityStat'); if(b) b.textContent=t||''; }
function cityBtn(t){ const b=$('#cityGo'); if(b) b.textContent=t; }
function cityPause(ms){ return new Promise(res=>{ const t0=Date.now(), iv=setInterval(()=>{ if(cityStop || Date.now()-t0>=ms){ clearInterval(iv); res(); } },100); }); }
async function geocodeCity(q){
  const j=await fetchJSON('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&featuretype=settlement&q='+encodeURIComponent(q),{ms:15000, referrerPolicy:'origin'});
  return (Array.isArray(j) ? j : []).map(x=>{
    const b=Array.isArray(x.boundingbox) ? x.boundingbox.map(Number) : [], box=[b[0],b[2],b[1],b[3]];   /* the address search gives south, north, west, east */
    return {name:String(x.display_name||''), short:String(x.display_name||'').split(',').slice(0,2).join(',').trim(), box};
  }).filter(x=>x.name && x.box.length===4 && x.box.every(Number.isFinite) && x.box[0]<x.box[2] && x.box[1]<x.box[3] && Math.abs(x.box[0])<=90 && Math.abs(x.box[2])<=90 && Math.abs(x.box[1])<=180 && Math.abs(x.box[3])<=180);
}
function cityGo(raw){
  if(cityRunning){ cityStop=true; cityBtn('Stopping…'); return; }
  const q=String(raw||'').trim(); if(q.length<3){ toast('Type a city first, like Canton, Ohio'); return; }
  if(!state.settings.lookups.on){ toast('Turn on lookups in Settings first'); return; }
  if(searchBusy){ toast('A search is still running'); return; }
  confirmSend({title:'🏙 Find this city?', intro:'The address search finds the city on the map and gives its outline as a box. Nothing else is sent.', hosts:[HOSTS.nominatim], lines:[], payload:q, editable:true, ok:'Look up'}, async text=>{
    toast('Looking it up…');
    try{
      const res=await geocodeCity(text);
      if(!res.length){ toast('No city found. Try “City, State”. A whole county is too big for the phone: use the Mac mini scan.'); return; }
      if(res.length===1){ cityPlan(res[0]); return; }
      const d=openDlg('<h3>Which one?</h3><div id="pl"></div><div class="actions"><button class="btn quiet" data-act="dlg-close">Cancel</button></div>');
      res.forEach(r=>{ const b=document.createElement('button'); b.className='prow'; b.innerHTML='<b>'+esc(r.short||r.name)+'</b><small>'+esc(r.name)+'</small>'; b.addEventListener('click',()=>{ closeDlg(); cityPlan(r); }); $('#pl',d).appendChild(b); });
    }catch(e){ toast('The address search failed: '+netMsg(e)); }
  });
}
function cityPlan(r){
  const crit=critClean(state.map.crit), box=r.box, centers=tileGrid(box, CITY_R), n=centers.length;
  if(n>CITY_MAX){
    openDlg('<h3>That is too big for the phone</h3><p class="muted">'+esc(r.short||r.name)+' needs '+n+' circles, and the limit here is '+CITY_MAX+'. A long search would lean on a free public server. Try a smaller city, or use the Mac mini scan (it can sweep a whole county overnight) and bring the file in under Scan file.</p><div class="actions"><button class="btn" data-act="dlg-close">OK</button></div>'); return;
  }
  const mid={lat:(box[0]+box[2])/2, lon:(box[1]+box[3])/2}, span=Math.round(Math.max((box[2]-box[0])*110574, (box[3]-box[1])*111320*Math.cos(mid.lat*Math.PI/180))/2);
  const secs=Math.round(CITY_WAIT_MS/1000), mins=Math.max(1,Math.round(n*(secs+4)/60));
  const payload='// The building search is asked once for each circle below (radius '+CITY_R+' m), one at a time. Only the center changes.\n'+
    centers.map((c,i)=>'// circle '+(i+1)+': '+c.lat.toFixed(5)+', '+c.lon.toFixed(5)).join('\n')+'\n// ---- the request for circle 1 ----\n'+buildQueries(centers[0].lat, centers[0].lon, CITY_R, crit)[0].q;
  confirmSend({title:'🏙 Search '+(r.short||'this city')+'?',
    intro:'OpenStreetMap’s building data is searched for the filters below, in '+n+' small circles that cover the city, one after another about '+secs+' seconds apart (roughly '+mins+(mins===1?' minute':' minutes')+'), then the airport distances once. If the main server is busy, the backup is asked instead. If a server asks us to slow down, the search stops there and keeps what it found. Nothing else is sent.',
    hosts:[HOSTS.overpass, HOSTS.overpass2], lines:['🏙 '+esc(r.short||r.name), '⭕ '+plural(n,'circle')+' of '+esc(radLabel(CITY_R)), '🎯 '+esc(critText(crit)), '🗺 It covers the box around the city, so buildings just outside the city limits can show up too.'], payload, ok:'Search city'},
    ()=>cityRun({short:r.short||r.name, box, centers, mid, span, crit}));
}
async function cityRun(P){
  if(searchBusy) return;
  searchBusy=true; cityRunning=true; cityStop=false; cityBtn('Stop');
  const N=P.centers.length, merged=[], seen=new Set(), add=j=>(j && Array.isArray(j.elements) ? j.elements : []).forEach(el=>{ const k=el.type+el.id; if(!seen.has(k)){ seen.add(k); merged.push(el); } });
  let done=0, fails=0, why='', lastErr=null, usedBackup=false, airFailed=false;
  try{
    for(let i=0;i<N;i++){
      if(cityStop){ why='stop'; break; }
      cityStat('Circle '+(i+1)+' of '+N+' · '+plural(seen.size,'building')+' so far. Tap Stop to keep what is found.');
      try{
        const j=await overpassPost(buildQueries(P.centers[i].lat, P.centers[i].lon, CITY_R, P.crit)[0].q);
        done++; fails=0; if(/private\.coffee/.test(overpassVia)) usedBackup=true; add(j);
      }catch(e){
        lastErr=e; const m=String(e && e.message);
        if(/HTTP 429|HOLD/.test(m)){ why='busy'; break; }
        if(!/SERVER-TIMEOUT/.test(m) && ++fails>=2){ why='down'; break; }
      }
      if(i<N-1) await cityPause(CITY_WAIT_MS);
    }
    if(!done){ toast('City search failed: '+(why==='stop' ? 'stopped before anything was searched' : netMsg(lastErr))); return; }
    if(!why){
      cityStat('Airport distances…'); await cityPause(CITY_WAIT_MS);
      if(cityStop) why='stop';
      else{ try{ add(await overpassPost(buildQueries(P.mid.lat, P.mid.lon, P.span, P.crit)[1].q)); }catch(e){ airFailed=true; } }
    }
    const parsed=parseOverpass({elements:merged}), inBox=c=>c.lat>=P.box[0] && c.lat<=P.box[2] && c.lon>=P.box[1] && c.lon<=P.box[3];
    const here=parsed.items.filter(inBox), kept=here.filter(c=>keepCand(c,P.crit));
    const top=rankCands(kept,'balanced',P.mid,P.span).slice(0,400).map(r=>r.c), notDone=N-done, radius=Math.round(num(P.span,200,32000,1609)), label=str('City: '+P.short,80);
    const partial=[]; if(notDone) partial.push(notDone+' of '+N+' circles'); if(airFailed) partial.push('Airport distances');
    state.search.last={ts:Date.now(), lat:P.mid.lat, lon:P.mid.lon, radius, crit:critClean(P.crit), label, total:here.length, airports:parsed.air.slice(0,20), items:top.map(candClean).filter(Boolean), partial, city:true};
    state.search.runs.unshift({id:uid(), ts:Date.now(), label, lat:P.mid.lat, lon:P.mid.lon, radius, crit:critClean(P.crit), found:here.length, kept:kept.length}); state.search.runs=state.search.runs.slice(0,30);
    save(); MSHOW=20;
    const kn=plural(kept.length,'building'), cap=kept.length>400 ? ' Showing the best 400.' : '';
    toast(why==='busy' ? '⚠ Stopped at circle '+(done+1)+' of '+N+': the server asked us to wait. Kept '+kn+' from the '+done+' circles searched.' :
          why==='down' ? '⚠ Stopped: the building search stopped answering. Kept '+kn+' from '+done+' of '+N+' circles.' :
          why==='stop' ? 'Stopped. Kept '+kn+' from '+done+' of '+N+' circles.' :
          notDone ? '⚠ Partly done: '+notDone+' of '+N+' circles did not finish. '+kn+' match.'+cap :
          usedBackup ? '✓ City searched, partly with the backup server (its map data can be a little older): '+kn+' match.'+cap : '✓ City searched: '+kn+' match, ranked.'+cap);
    if(state.ui.tab==='map' && state.ui.mapTab==='search' && MAP){ MAP.rows=rowsNow(); mapFitTo(P.mid.lat, P.mid.lon, radius); paintResults(); }
  }catch(e){ toast('City search failed: '+netMsg(e)); }
  finally{ searchBusy=false; cityRunning=false; cityStop=false; cityBtn('Search city'); cityStat(''); }
}

/* ---------- the ranked results ---------- */
function paintResults(){
  const box=$('#results'); if(!box) return; const L=state.search.last;
  if(!L){ box.innerHTML='<div class="empty">No search yet. Drop a pin, choose how far and what to look for, then search. The buildings come back here, most worth reaching first.</div>'; return; }
  const rows=rowsNow(), nb=b=>rows.filter(r=>r.band===b).length, S=state.settings.show, waiting=reviewDeck().length;
  box.innerHTML='<section class="card"><div class="row-between"><h3>'+plural(rows.length,'Property','Properties')+' found</h3><small class="muted">'+esc(whenLabel(L.ts))+'</small></div>'+
    (S.summary
      ? '<div class="bandsum"><span class="bpill b-High">'+nb('High')+' High</span><span class="bpill b-Medium">'+nb('Medium')+' Medium</span><span class="bpill b-Lower">'+nb('Lower')+' Lower</span></div>'+
        '<p class="muted sm">'+esc(L.label)+' · '+esc(radLabel(L.radius))+' · '+plural(L.total,'building')+' on the map, '+L.items.length+' match ('+esc(critText(L.crit))+'). ✨ The order is a suggestion from what the map says. Confirm floors, size and type on site.</p>'+
        '<div class="lab">Rank by</div><div class="chips scroll" id="lens">'+Object.keys(LENS).map(k=>'<button class="chip'+(state.map.lens===k?' on':'')+'" data-v="'+k+'">'+esc(LENS[k].label)+'</button>').join('')+'</div>'
      : '<p class="muted sm">'+esc(L.label)+' · '+esc(radLabel(L.radius))+'. ✨ Best first, a suggestion from the map. Confirm on site.</p>')+
    '<div class="btnrow2 rv"><button class="btn" data-act="review-open"'+(waiting?'':' disabled')+'>Swipe through ('+waiting+')</button>'+detailChip()+'</div></section>'+
    (L.partial && L.partial.length ? '<div class="card warn" id="partialNote"><p class="sm"><b>Not everything was searched.</b> '+esc(L.partial.join(', '))+' did not finish, so some buildings may be missing. '+(L.city ? 'Search the city again to try once more (every circle is asked again, so give the server a minute first).' : 'Tap Search again to try those parts.')+'</p></div>' : '')+
    (rows.length<8 && !L.crit.unknownLevels ? '<div class="card soft" id="fewHint"><p class="sm">Only buildings with a floor count on the map are shown, and many commercial buildings have none. Tap “Change filters”, turn on “Include buildings with no floor count”, then search again to see them.</p></div>' : '')+
    '<h3 class="sect">Prospects in radius</h3>'+rows.slice(0,MSHOW).map(candCard).join('')+(rows.length>MSHOW?'<button class="btn quiet wide" data-act="more-results">Show more ('+(rows.length-MSHOW)+' left)</button>':'');
  $$('#lens [data-v]',box).forEach(b=>b.addEventListener('click',()=>{ state.map.lens=b.dataset.v; save(); if(MAP){ MAP.rows=rowsNow(); mapDraw(); } paintResults(); }));
}
ACT['more-results']=()=>{ MSHOW+=20; paintResults(); };
function candCard(r){
  const c=r.c, S=state.settings.show, cat=CATS[c.cat]||CATS.mixed, info=[cat.label, c.levels?plural(c.levels,'floor'):'floors unknown', c.sqft?fmt(c.sqft)+' sq ft':''].filter(Boolean).join(' · ');
  return '<article class="rcard" data-act="cand-open" data-id="'+esc(c.id)+'" tabindex="0" role="button" aria-label="Research '+esc(c.name||c.addr||'building')+'">'+
    '<div class="rk b-'+r.band+'">'+r.rank+'</div><div class="rc-main"><h3>'+esc(c.name||c.addr||'Building at '+c.lat.toFixed(4)+', '+c.lon.toFixed(4))+'</h3>'+(S.addr?'<p>'+esc(c.addr||'No street address on the map')+'</p>':'')+
    '<div class="lc-chips">'+(S.facts?'<span class="chip-s">'+esc(info)+'</span>':'')+(S.band?bandPill(r.band):'')+(r.lead?'<span class="chip-s ok">'+ic('check','tiny')+' In pipeline</span>':'')+'</div>'+
    (S.why?'<p class="why1">✨ '+esc(r.why.slice(0,3).join(' · '))+'</p>':'')+'</div>'+
    '<div class="rc-acts"><button class="btn-s" data-act="cand-open" data-id="'+esc(c.id)+'">Research property</button>'+(r.lead?'':'<button class="btn-s prim" data-act="cand-add" data-id="'+esc(c.id)+'">'+ic('plus')+'Add</button>')+'</div></article>';
}
function candRow(id){ return rowsNow().find(r=>r.c.id===id)||null; }
ACT['cand-open']=el=>{ const r=candRow(el.dataset.id); if(r) openCand(r.c,{band:r.band, why:r.why}); };
document.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ') && e.target.matches && e.target.matches('.rcard')){ e.preventDefault(); const r=candRow(e.target.dataset.id); if(r) openCand(r.c,{band:r.band,why:r.why}); } });
ACT['cand-add']=el=>{
  const r=candRow(el.dataset.id); if(!r) return; if(r.lead){ toast('Already in your pipeline'); return; }
  const l=leadFromCand(r.c,{band:r.band, why:r.why, offer:state.map.offer}); state.properties.unshift(l); save();
  const action={}; rememberLead(action,l);
  toast('✓ '+leadName(l)+' added to your pipeline',{undo:()=>{
    if(!leadFresh(findLead(l.id),action)){ toast('Lead kept because it changed'); return; }
    deleteLead(l.id); if(MAP) MAP.rows=rowsNow(); mapDraw(); paintResults(); }});
  if(MAP){ MAP.rows=rowsNow(); mapDraw(); } paintResults();
};

/* ---------- saved areas and recent searches ---------- */
function saveAreaDlg(){
  const M=state.map; if(!M.pin) return;
  const d=openDlg('<h3>Save this area</h3><p class="muted sm">Keeps the pin, radius and filters so you can come back to it.</p><input class="in" id="saN" maxlength="80" value="'+esc(M.pin.label||'')+'" placeholder="Name this area" aria-label="Area name"><div class="actions"><button class="btn quiet" data-act="dlg-close">Cancel</button><button class="btn" id="saOk">Save</button></div>',{focus:'#saN'});
  $('#saOk',d).addEventListener('click',()=>{ const n=$('#saN',d).value.trim(); if(!n){ toast('Give it a name'); return; }
    state.search.saved.unshift({id:uid(), ts:Date.now(), name:n, lat:M.pin.lat, lon:M.pin.lon, radius:M.radius, crit:critClean(M.crit)}); state.search.saved=state.search.saved.slice(0,60); save(); closeDlg(); toast('✓ Area saved'); });
}
function useArea(a, label){
  state.map.pin={lat:a.lat, lon:a.lon, label:str(label||a.name||a.label,80)}; state.map.radius=a.radius; state.map.crit=critClean(a.crit); state.map.view=null; state.ui.mapTab='search'; save(); show('map');
}
function areaCard(a, opt){
  return '<article class="card area"><div class="row-between"><div><h3>'+esc(a.name||a.label)+'</h3><p class="muted sm">'+esc(radLabel(a.radius))+' · '+esc(critText(a.crit))+'</p>'+(opt.extra||'')+'</div></div><div class="chips"><button class="btn" data-act="'+opt.use+'" data-id="'+esc(a.id)+'">'+opt.useLabel+'</button>'+(opt.del?'<button class="btn quiet danger-t" data-act="'+opt.del+'" data-id="'+esc(a.id)+'">Delete</button>':'')+'</div></article>';
}
function paintSaved(body){
  const S=state.search.saved;
  body.innerHTML=S.length ? S.map(a=>areaCard(a,{use:'area-use', useLabel:'Use this area', del:'area-del', extra:'<p class="muted sm">Saved '+esc(whenLabel(a.ts))+'</p>'})).join('') : '<div class="empty">No saved areas yet. Drop a pin on Map search and tap “Save area” to keep it.</div>';
}
ACT['area-use']=el=>{ const a=state.search.saved.find(x=>x.id===el.dataset.id); if(a) useArea(a); };
ACT['area-del']=el=>{ const i=state.search.saved.findIndex(x=>x.id===el.dataset.id); if(i<0) return; const [a]=state.search.saved.splice(i,1); save(); show('map'); toast('Area deleted',{undo:()=>{ state.search.saved.splice(i,0,a); save(); show('map'); }}); };
function paintRecent(body){
  const R=state.search.runs;
  body.innerHTML=packRow()+(R.length ? R.map(r=>areaCard(r,{use:'run-use', useLabel:'Search here again', extra:'<p class="muted sm">'+esc(whenLabel(r.ts))+' · '+plural(r.found,'building')+' on the map, '+r.kept+' matched</p>'})).join('') : '<div class="empty">No searches yet. Your last 30 searches show up here.</div>');
}
/* ---------- a scan made on a Mac mini: a file, read here, nothing sent anywhere ---------- */
function packRow(){
  return '<section class="card"><h3>📥 Scan file</h3><p class="muted sm">A scan made on a Mac mini (tools/market-scan.mjs) comes in as a file. Reading it sends nothing anywhere and does not touch your leads.</p><button class="btn quiet" data-act="pack-import">Import a scan file</button></section>';
}
function packParse(text){
  let j; try{ j=JSON.parse(text); }catch(e){ return {error:'That file isn’t a scan file.'}; }
  if(!j || typeof j!=='object' || j.kind!=='iai-market-pack' || j.v!==1 || !Array.isArray(j.items)) return {error:'That file isn’t an IAI scan file.'};
  const c=(j.center && typeof j.center==='object') ? j.center : {}, lat=Number(c.lat), lon=Number(c.lon);
  if(!(Math.abs(lat)<=90 && Math.abs(lon)<=180) || c.lat==null) return {error:'The scan has no usable place in it.'};
  const items=j.items.slice(0,400).map(candClean).filter(Boolean); if(!items.length) return {error:'The scan has no buildings in it.'};
  const made=Date.parse(j.made); const label=str(c.label,80)||(lat.toFixed(3)+', '+lon.toFixed(3));
  return {lat, lon, label, radius:Math.round(num(j.radius,200,32000,1609)), crit:critClean(j.crit), total:Math.round(num(j.total,0,1e6,items.length)), kept:Math.round(num(j.kept,0,1e6,items.length)),
    airports:Array.isArray(j.airports)?j.airports.slice(0,20).map(a=>({lat:num(a&&a.lat,-90,90,0), lon:num(a&&a.lon,-180,180,0), name:str(a&&a.name,80)})):[], items, ts:Number.isFinite(made)?made:Date.now()};
}
function packApply(p){
  const M=state.map; M.pin={lat:p.lat, lon:p.lon, label:p.label}; M.radius=p.radius; M.crit=p.crit; M.view=null;
  state.search.last={ts:p.ts, lat:p.lat, lon:p.lon, radius:p.radius, crit:p.crit, label:p.label, total:p.total, airports:p.airports, items:p.items};
  state.search.runs.unshift({id:uid(), ts:p.ts, label:str(p.label+' (scan file)',80), lat:p.lat, lon:p.lon, radius:p.radius, crit:p.crit, found:p.total, kept:p.kept}); state.search.runs=state.search.runs.slice(0,30);
  state.ui.mapTab='search'; state.ui.ctlOpen=false; MSHOW=20; save(); toast('✓ Scan shown: '+plural(p.items.length,'building')); show('map');
}
ACT['pack-import']=()=>{
  const inp=document.createElement('input'); inp.type='file'; inp.accept='application/json,.json'; inp.style.display='none';
  inp.addEventListener('change',async()=>{
    const f=inp.files&&inp.files[0]; inp.remove(); if(!f) return;
    if(f.size>8e6){ toast('That file is too big to be a scan'); return; }
    const p=packParse(await f.text()); if(p.error){ toast(p.error); return; }
    askConfirm('Show this scan?','<b>'+esc(p.label)+'</b> · '+esc(radLabel(p.radius))+' · '+plural(p.items.length,'building')+' ranked, scanned '+esc(whenLabel(p.ts))+'. It replaces the results on the Map. Your leads are not touched.','Show it',()=>packApply(p));
  });
  document.body.appendChild(inp); inp.click();
};
ACT['run-use']=el=>{ const a=state.search.runs.find(x=>x.id===el.dataset.id); if(a) useArea(a,a.label); };

/* ---------- Go to an address, or research one ---------- */
function pointInRing(g, lat, lon){
  let ins=false;
  for(let i=0,j=g.length-1;i<g.length;j=i++){
    const a=g[i], b=g[j];
    if(((a.lat>lat)!==(b.lat>lat)) && (lon < (b.lon-a.lon)*(lat-a.lat)/(b.lat-a.lat)+a.lon)) ins=!ins;
  }
  return ins;
}
async function geocode(q){
  const j=await fetchJSON('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&q='+encodeURIComponent(q),{ms:15000, referrerPolicy:'origin'});
  return (Array.isArray(j) ? j : []).map(x=>({lat:Number(x.lat), lon:Number(x.lon), name:String(x.display_name||''), short:String(x.display_name||'').split(',').slice(0,3).join(',').trim()})).filter(x=>x.name && Number.isFinite(x.lat) && Number.isFinite(x.lon));
}
function addrGo(raw, research, o){
  const q=String(raw||'').trim(); if(q.length<3){ toast('Type an address or place first'); return; }
  if(!state.settings.lookups.on){ toast('Turn on lookups in Settings first'); return; }
  confirmSend({title: research ? '🔎 Research this address?' : '📍 Find this place?',
    intro: research ? 'The address search finds the place, then the building search looks for the building at that spot.' : 'The address search finds the place on the map.',
    hosts: research ? [HOSTS.nominatim, HOSTS.overpass, HOSTS.overpass2] : [HOSTS.nominatim], lines:[], payload:q, editable:true, ok:'Search'}, async text=>{
    toast('Looking it up…');
    try{
      const res=await geocode(text);
      if(!res.length){ toast('No place found. Try adding the city and state.'); return; }
      const pick=r=>{ if(research) researchAt(r,o); else { if(state.ui.tab!=='map'){ state.ui.tab='map'; } mapOrPin(r); } };
      if(res.length===1) pick(res[0]);
      else{
        const d=openDlg('<h3>Which one?</h3><div id="pl"></div><div class="actions"><button class="btn quiet" data-act="dlg-close">Cancel</button></div>');
        res.forEach(r=>{ const b=document.createElement('button'); b.className='prow'; b.innerHTML='<b>'+esc(r.short||r.name)+'</b><small>'+esc(r.name)+'</small>'; b.addEventListener('click',()=>{ closeDlg(); pick(r); }); $('#pl',d).appendChild(b); });
      }
    }catch(e){ toast('The address search failed: '+netMsg(e)); }
  });
}
function mapOrPin(r){
  state.map.pin={lat:r.lat, lon:r.lon, label:str(r.short,80)}; state.map.view=null; save();
  if(MAP){ mapFitTo(r.lat, r.lon, state.map.radius); paintCtl(); } else show('map');
}
async function researchAt(pl, o){
  o=o||{}; toast('Finding the building…');
  let cand=null;
  try{
    const j=await overpassPost(buildQueryAt(pl.lat,pl.lon));
    const parsed=parseOverpass(j,{keepGeom:true});
    const inside=parsed.items.filter(c=>c._g && pointInRing(c._g, pl.lat, pl.lon)).sort((a,b)=>b.sqft-a.sqft)[0];
    cand = inside || parsed.items.map(c=>({c, d:dist(c.lat,c.lon,pl.lat,pl.lon)})).filter(x=>x.d<=60).sort((a,b)=>a.d-b.d).map(x=>x.c)[0] || null;
    parsed.items.forEach(c=>{ delete c._g; });
    if(!cand && parsed.air.length){ let best=null; parsed.air.forEach(a=>{ const d=miles(dist(pl.lat,pl.lon,a.lat,a.lon)); if(!best||d<best.mi) best={mi:d,name:a.name}; }); pl.air = best && best.mi<=8 ? {mi:Math.round(best.mi*10)/10, name:best.name} : null; }
  }catch(e){ toast('The building search failed: '+netMsg(e)+' Using the address only.'); }
  if(!cand) cand={id:'a:'+pl.lat.toFixed(5)+','+pl.lon.toFixed(5), name:'', addr:pl.short, lat:pl.lat, lon:pl.lon, levels:null, height:null, sqft:0, perimFt:0, cat:'mixed', btype:'', glass:false, op:'', web:'', phone:'', email:'', approx:false, point:true, air:pl.air||undefined};
  else if(!cand.addr) cand.addr=pl.short;
  cand=candClean(cand);
  if(o.merge){
    const have=state.properties.find(l=>l.osm===cand.id); let l=have;
    if(!l){ l=leadFromCand(cand,{src:'address', offer:state.map.offer}); if(o.merge.name) l.name=o.merge.name; state.properties.unshift(l); }
    const v=o.merge; if(v.phone) l.bld.phone=v.phone; if(v.email) l.bld.email=v.email;
    if(v.phone||v.email||v.cn) l.contacts.push({id:uid(), name:v.cn, title:'', email:v.email, phone:v.phone, role:v.cn?'decision':'other', conf:'', src:'You typed it'});
    save(); toast('✓ Lead added with what the map knows'); openLead(l.id); return;
  }
  openCand(cand,{band:'', why:[]});
}
/* a street address for a building that has none (reverse lookup, shown first) */
function lookupAddress(l){
  if(l.lat==null){ toast('This building has no map position yet'); return; }
  if(!state.settings.lookups.on){ toast('Turn on lookups in Settings first'); return; }
  const at=l.lat.toFixed(5)+', '+l.lon.toFixed(5);
  confirmSend({title:'📍 Look up the street address?', intro:'The address search turns the building’s map position into a street address.', hosts:[HOSTS.nominatim], lines:['📍 '+at], payload:at, ok:'Look up'}, async()=>{
    try{
      const j=await fetchJSON('https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat='+l.lat.toFixed(5)+'&lon='+l.lon.toFixed(5),{ms:15000, referrerPolicy:'origin'});
      const a=(j && j.address) || {}, line=[[a.house_number,a.road].filter(Boolean).join(' '), a.city||a.town||a.village, [a.state,a.postcode].filter(Boolean).join(' ')].filter(Boolean).join(', ') || (j && j.display_name) || '';
      if(!line){ toast('No address found at that spot'); return; }
      l.addr=line; save(); toast('📍 Address saved'); refresh();
    }catch(e){ toast('The address search failed: '+netMsg(e)); }
  });
}
ACT['addr-lookup']=el=>{ const l=leadOr(el.dataset.id); if(l) lookupAddress(l); };
