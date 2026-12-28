'use strict';
/* The Home screen under review (/home/): the map, the decisions, the quote lines, the building hubs and search all work,
   the owner's file stays on the phone, critique notes copy out, and nothing leaves the page's own address. All names here are invented. */
const fs = require('fs'), path = require('path');
const { suite, launch } = require('./lib');
const t = suite('home screen');
const root = path.resolve(__dirname,'..'), OUT = path.resolve(process.argv[3]||'test-out'); fs.mkdirSync(OUT,{recursive:true});
const read = f=>fs.readFileSync(path.join(root,f),'utf8'), BUILD = +read('home/home.js').match(/BUILD = (\d+)/)[1];
t.eq(JSON.parse(read('home/version.json')).build, BUILD, 'version.json and home.js agree on the build number');
t.ok(/cp -R js icons home dist\//.test(read('netlify.toml')), 'Netlify copies the home folder');
t.ok(/includes\('\/home\/'\)\) return/.test(read('sw.js')), 'the main app\'s service worker leaves /home/ alone');
const csp = (read('home/index.html').match(/Content-Security-Policy" content="([^"]+)"/)||[])[1]||'';
t.ok(/default-src 'none'/.test(csp) && /script-src 'self';/.test(csp) && /connect-src 'self';/.test(csp), 'the page may only run its own code and contact its own address');
t.ok(csp && read('netlify.toml').includes('Content-Security-Policy = "'+csp+'"'), 'Netlify sends the same rule');
const pad = n=>String(n).padStart(2,'0'), ymd = d=>{ const x=new Date(); x.setDate(x.getDate()+d); return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate()); };
const cards = [{id:'t1',owner:'Uno',name:'<img src=x onerror=window.bad=1>',place:'Nowhere',short:'Go',floors:10,feet:150,ask:'Ask?',why:'Why.',a:'Yes',b:'No',da:'Done a.',db:'Done b.'},{id:'t2',owner:'Dos',name:'Paper Block',place:'Nowhere',short:'Price',floors:6,ask:'Price?',why:'None on file.',price:true,drop:true,a:'Save my price',b:'Let it go',da:'Saved.',db:'Closed.'}];
const OLD = { kind:'iai-home', v:1, demo:false, as_of:'Jan 1', owners:['Uno','Dos'], band:{open:'9',won:'$9k',collected:'$1k'}, undated:{count:2,total:'$99'}, cards,
  clocks:[{id:'t2',nick:'Paper',name:'Paper Block',floors:6,ends:ymd(-3),amount:'No price yet',text:'Say it.',call:'Call Paper',tel:'5550100'},{id:'t9',nick:'Cloud',name:'Cloud House',floors:9,ends:ymd(5),amount:'$9,000',text:'Ask.',call:'Call Cloud',tel:'5550101'}] };
const NEW = { kind:'iai-home', v:2, demo:false, as_of:'Jan 1, checked again Jan 10', owners:['Uno','Dos'], band:{won:'$9k',collected:'$1k'}, cards, quotes:[
  {id:'t1',name:'<img src=x onerror=window.bad=1>',place:'Nowhere',area:'North',owner:'Uno',amount:5000,state:'open',sent:ymd(-40),floors:10,feet:150,who:'Ann Invented'},
  {id:'t2',name:'Paper Block',place:'Nowhere',area:'North',owner:'Dos',amount:0,state:'open',sent:ymd(-33),ends:ymd(-3),floors:6,who:'Ann Invented',tel:'5550100',call:'Call Paper',first:'Set your price first'},
  {id:'t9',name:'Cloud House',place:'Elsewhere',area:'South',owner:'Dos',amount:9000,state:'open',sent:ymd(-9),ends:ymd(5),floors:9,feet:260,who:'Bo Invented',tel:'5550101',call:'Call Bo'},
  {id:'t10',name:'Cloud House',place:'Elsewhere',area:'South',owner:'Dos',amount:4000,state:'open',sent:ymd(-90)},
  {id:'t11',name:'Quiet Court',place:'Elsewhere',area:'South',owner:'Uno',amount:7000,state:'won',hold:'Owner only, in person',tel:'5550102'}] };
(async()=>{
  for (const w of [320,390,430]) for (const look of ['dark','light']) {
    const L = await launch({w,h:844,touch:true}), page = await L.ctx.newPage(), errs=[], W = w+' '+look; page.on('pageerror',e=>errs.push(e.message)); page.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
    const base = L.base.replace(/\/$/,''), tap = s=>page.locator(s).first().click(), txt = s=>page.locator(s).first().innerText(), n = who=>txt(`.who button[data-a="${who}"] i`), tab = s=>tap(`nav [data-a="${s}"]`), ok = (c,m)=>t.ok(c, W+': '+m), eq = (a,b,m)=>t.eq(a,b, W+': '+m);
    await page.goto(base+'/home/index.html'); await page.waitForSelector('.map .nd');
    const fit = async label=>{ await page.waitForTimeout(700); const r = await page.evaluate(()=>{ const all=[...document.querySelectorAll('button,a,input:not(#file),textarea')].filter(b=>b.getBoundingClientRect().width), nds=[...document.querySelectorAll('.map .nd')].map(b=>b.getBoundingClientRect()); const deep=document.querySelector('.sheet'); return {
        wide:document.documentElement.scrollWidth-innerWidth,
        small:all.filter(b=>{const q=b.getBoundingClientRect();return q.height<40||(q.width<40&&!b.closest('.grade'));}).map(b=>(b.innerText||b.id)+' '+Math.round(b.getBoundingClientRect().width)+'x'+Math.round(b.getBoundingClientRect().height)),
        cut:[...document.querySelectorAll('button,h1,h2,h3,p,b,span,em,small')].filter(b=>b.clientWidth&&b.scrollWidth>b.clientWidth+1&&!b.classList.contains('nd')).map(b=>b.innerText.slice(0,30)),
        out:[...document.querySelectorAll('.map .nd')].filter(b=>{const q=b.getBoundingClientRect();return q.left<0||q.right>innerWidth;}).length,
        spill:[...document.querySelectorAll('.nd span,.nd small,.nd em')].filter(b=>{const n=b.closest('.nd').getBoundingClientRect(),q=b.getBoundingClientRect(),R=n.width/2-1,cx=n.left+n.width/2,cy=n.top+n.height/2,rg=document.createRange();rg.selectNodeContents(b);return [...rg.getClientRects()].some(z=>[[z.left,z.top+3],[z.right,z.top+3],[z.left,z.bottom-3],[z.right,z.bottom-3]].some(p=>Math.hypot(p[0]-cx,p[1]-cy)>R));}).map(b=>b.innerText),
        hit:nds.some((a,i)=>nds.some((b,j)=>j>i&&Math.hypot(a.left+a.width/2-b.left-b.width/2,a.top+a.height/2-b.top-b.height/2)<(a.width+b.width)/2)&&!deep) }; });
      ok(r.wide<=0,label+': no sideways scroll'); eq(r.small,[],label+': every target is at least 40 px'); eq(r.cut,[],label+': no text is cut off'); eq(r.out,0,label+': every circle is on screen'); eq(r.spill,[],label+': words stay inside their circles'); ok(!r.hit,label+': circles do not overlap'); };
    if (look==='light') { await tap('[data-do=look]'); eq(await page.evaluate(()=>document.documentElement.getAttribute('data-look')),'light','the look switches'); }
    ok(/Demo data/.test(await txt('.pill')) && /made up/.test(await txt('.demo')), 'demo buildings are labelled'); await fit('map'); await page.screenshot({path:path.join(OUT,`home-${w}-${look}.png`)});
    /* the map goes down and back up */
    eq(await page.locator('.map .nd:not(.hub)').count(),6,'six branches'); await tap('.nd[data-a=quotes]'); ok(/QuoteFlo/.test(await txt('.crumb')),'a branch opens'); await fit('branch'); await tap('.nd[data-a=late]'); eq(await page.locator('.rows .rw').count(),3,'three demo quotes are past their date'); await tap('.hub'); ok(!/Save now/.test(await txt('.crumb')),'the middle goes back one'); await tap('.crumb [data-a="0"]'); eq(await page.locator('.map .nd:not(.hub)').count(),6,'and IAI goes home');
    for (const b of ['needs','people','places','jobs','money']) { await tap(`.nd[data-a=${b}]`); ok(await page.locator('.map .nd:not(.hub)').count()>1, b+' has its own circles'); await tap('.hub'); }
    /* a building's own hub */
    await tap('.nd[data-a=quotes]'); await tap('.nd[data-a=late]'); await tap('.nd[data-a=d2]'); await fit('building hub'); for (const f of ['dates','jobs','money','spot','who','quote']) await tap(`.bc [data-a=${f}]`); ok(/12,000/.test(await txt('.fac')),'the quote circle shows the price'); await tap('.bc [data-a=spot]'); ok(/height not on file/.test(await txt('.fac')) && /Missing:.*height/.test(await txt('.fac')),'what is missing is said'); await tap('.bc .go .btn'); eq(await page.locator('.sheet').count(),0,'its button leads to the decision'); ok(/Example Arms/.test(await txt('.w.open')),'and opens the right card');
    /* decide, undo, gates */
    await fit('needs you'); ok(await page.isDisabled('#yes'),'the quote cannot be okayed before both picks'); await tap('[data-a="d2:price|a"]'); ok(await page.isDisabled('#yes'),'one pick is not enough'); await tap('[data-a="d2:to|b"]'); ok(await page.isEnabled('#yes'),'both picks open it'); await tap('.w.open .two .btn:not(.pri)'); eq(await n('Sam'),'3','"Not yet" keeps it waiting');
    await tap('.w[data-a=d1]'); await tap('#yes'); eq(await n('Sam'),'2','a decision clears the card'); ok(/Practice only/.test(await txt('.done')),'demo decisions are marked practice'); await tap('[data-do=undo]'); eq(await n('Sam'),'3','undo brings it back');
    await tap('.w[data-a=d3]'); ok(await page.isDisabled('#yes'),'no price, no save'); await page.fill('#price','4,500'); await tap('#yes'); await tab('Quotes'); ok(/\$4,500/.test(await txt('.ln[data-a=d3]')),'the typed price shows on its line');
    await fit('quotes'); await tap('[data-do=mine][data-a=Pat]'); eq(await page.locator('.ln').count(),2,'the list filters by owner'); await tab('Money'); await fit('money'); ok(/budget numbers/.test(await txt('main')),'budget numbers are called out');
    await tab('Map'); await tab('Map'); await tap('[data-do=find]'); await page.fill('#sr','jordan mock'); eq(await page.locator('#hits .rw').count(),2,'search finds by person and city'); await fit('search'); await page.fill('#sr','zzz'); ok(/Nothing on file/.test(await txt('#hits')),'and says when there is nothing'); await tap('section [data-do=shut]');
    /* critique */
    await tap('#say'); await page.waitForSelector('#txt'); await fit('critique'); await tap('[data-do=grade][data-a="7"]'); await page.fill('#txt','Make the glow softer'); await tap('[data-do=keep]'); await tap('[data-do=copy]'); await page.waitForTimeout(80);
    const clip = await page.evaluate(()=>navigator.clipboard.readText()); ok(clip.includes('build '+BUILD+'. My grade: 7 out of 10') && clip.includes('1. Make the glow softer (Build '+BUILD+', '+look+' look, Map'),'notes, look and grade copy out'); await tap('section [data-do=shut]'); eq(await page.locator('.sheet').count(),0,'the sheet closes');
    /* outside things are refused, and Netlify's added frame cannot cover the menu */
    const refused = await page.evaluate(async()=>{ const s = await new Promise(r=>{ const x=document.createElement('script'); x.src='https://example.com/x.js'; x.onload=()=>r(false); x.onerror=()=>r(true); document.body.appendChild(x); }); let f=false; try{ await fetch('https://example.com/',{method:'POST',body:'x'}); }catch(e){ f=true; } return s&&f; });
    ok(refused,'outside scripts and messages are refused'); errs.splice(0, errs.length, ...errs.filter(e=>!/Content Security Policy|example\.com/.test(e)));
    const p2 = await L.ctx.newPage(); await p2.route('**/home/index.html', async r=>{ const res = await r.fetch(); await r.fulfill({response:res, body:(await res.text()).replace('</body>','<iframe src="https://example.com/" style="position:fixed!important;display:block!important;left:0;right:0;bottom:0;width:100%;height:60px;z-index:2147483647"></iframe></body>')}); });
    await p2.goto(base+'/home/index.html'); await p2.waitForSelector('.map'); await p2.waitForLoadState('load'); eq(await p2.locator('iframe').count(),0,'an added frame is cleared away'); await p2.locator('nav [data-a=Money]').click({timeout:3000}); ok(/Money/.test(await p2.locator('h1').innerText()),'the bottom menu still works'); await p2.close();
    /* his own file, old and new */
    const put = async (name,s)=>{ await page.setInputFiles('#file',{name,mimeType:'application/json',buffer:Buffer.from(s)}); await page.waitForTimeout(150); };
    await put('wrong.json','{"kind":"other"}'); ok(/Nothing changed/.test(await txt('#toast')) && /Demo data/.test(await txt('.pill')),'a wrong file changes nothing'); await put('broken.json','{oops'); ok(/Demo data/.test(await txt('.pill')),'a broken file changes nothing');
    await put('old.json',JSON.stringify(OLD)); ok(/Sending: off/.test(await txt('.pill')) && /newer file/.test(await txt('.old')),'a build 1 file still opens, and says a newer one exists'); await tab('Quotes'); ok(/\$9,000/.test(await txt('.ln[data-a=t9]')) && /3 days past/.test(await txt('.ln[data-a=t2]')),'with its prices and dates');
    await put('mine.json',JSON.stringify(NEW)); ok(/checked again Jan 10\. /.test(await txt('.foot')),'the owner\'s file loads'); ok(!(await page.evaluate(()=>window.bad)),'names from a file are only text'); await fit('own file');
    await tab('Money'); ok(/\$14k/.test(await txt('.tile')),'two quotes on one building count once'); await tab('Quotes'); await tap('.ln[data-a=t9]'); eq(await page.getAttribute('.bc .go a','href'),'tel:+15550101','the call button dials'); await tap('.bc [data-a=spot]'); ok(/inspection only/.test(await txt('.fac')),'over 200 ft says inspection only'); await tap('.bc [data-do=shut]');
    await tab('Money'); await tap('.rw[data-a=t11]'); eq(await page.locator('.bc .go a').count(),0,'a hands-off customer has no one-tap call'); ok(/Owner only/.test(await txt('.bc .go')),'and says why'); await tap('.bc [data-do=shut]');
    await page.reload(); await page.waitForSelector('nav'); ok(/Sending: off/.test(await txt('.pill')) && await page.evaluate(()=>document.documentElement.getAttribute('data-look'))===look,'file and look are still there after closing'); await tap('#say'); ok(/Make the glow softer/.test(await txt('.note')),'notes are still there too'); await tap('section [data-do=shut]');
    await tab('Needs you'); await tap('.who [data-a=Dos]'); await tap('.w.open .two .btn:not(.pri)'); ok(/Nothing is waiting/.test(await txt('main')),'the empty state shows'); await tab('Quotes'); eq(await page.locator('.ln[data-a=t2]').count(),0,'a dropped quote leaves the list');
    await tap('[data-do=forget]'); ok(/Demo data/.test(await txt('.pill')) && !(await page.evaluate(()=>localStorage.getItem('iai-home-v1-data'))),'Remove my data removes it');
    eq(L.outside.length,0,'nothing left the page\'s own address'); eq(errs,[],'no page errors'); await L.close();
  }
  t.done();
})().catch(e=>{ console.error(e); process.exit(1); });
