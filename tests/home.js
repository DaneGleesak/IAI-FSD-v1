'use strict';
/* The Home screen under review (/home/): every button works, the owner's file stays on the phone,
   critique notes copy out, and nothing leaves the page's own address. All names here are invented. */
const fs = require('fs'), path = require('path');
const { suite, launch } = require('./lib');
const t = suite('home screen');
const root = path.resolve(__dirname,'..'), OUT = path.resolve(process.argv[3]||'test-out'); fs.mkdirSync(OUT,{recursive:true});
const read = f=>fs.readFileSync(path.join(root,f),'utf8');
t.eq(JSON.parse(read('home/version.json')).build, +read('home/home.js').match(/BUILD = (\d+)/)[1], 'version.json and home.js agree on the build number');
t.ok(/cp -R js icons home dist\//.test(read('netlify.toml')), 'Netlify copies the home folder');
t.ok(/includes\('\/home\/'\)\) return/.test(read('sw.js')), 'the main app\'s service worker leaves /home/ alone');
const csp = (read('home/index.html').match(/Content-Security-Policy" content="([^"]+)"/)||[])[1]||'';
t.ok(/default-src 'none'/.test(csp) && /script-src 'self';/.test(csp) && /connect-src 'self';/.test(csp), 'the page may only run its own code and contact its own address');
t.ok(csp && read('netlify.toml').includes('Content-Security-Policy = "'+csp+'"'), 'Netlify sends the same rule');
const pad = n=>String(n).padStart(2,'0'), ymd = d=>{ const x=new Date(); x.setDate(x.getDate()+d); return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate()); };
const FILE = { kind:'iai-home', v:1, demo:false, as_of:'Jan 1, checked again Jan 10', owners:['Uno','Dos'], band:{open:'9',won:'$9k',collected:'$1k'}, undated:{count:2,total:'$99'},
  cards:[{id:'t1',owner:'Uno',name:'<img src=x onerror=window.bad=1>',place:'Nowhere',short:'Go',floors:10,feet:150,ask:'Ask?',why:'Why.',a:'Yes',b:'No',da:'Done a.',db:'Done b.'},{id:'t2',owner:'Dos',name:'Paper Block',place:'Nowhere',short:'Price',floors:6,ask:'Price?',why:'None on file.',price:true,drop:true,a:'Save my price',b:'Let it go',da:'Saved.',db:'Closed.'}],
  clocks:[{id:'t2',nick:'Paper',name:'Paper Block',floors:6,ends:ymd(-3),amount:'No price yet',text:'Say it.',after:'Give them the number.',call:'Call Paper',tel:'5550100',first:'Set your price first'},{id:'t9',nick:'Cloud',name:'Cloud House',floors:9,ends:ymd(5),amount:'$9',text:'Ask.',call:'Call Cloud',tel:'5550101'}] };
(async()=>{
  for (const w of [320,390,430]) {
    const L = await launch({w,h:844,touch:true}), page = await L.ctx.newPage(), errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
    const base = (L.url||('http://localhost:'+L.port)).replace(/\/$/,'');
    await page.goto(base+'/home/index.html'); await page.waitForSelector('.card');
    const tap = s=>page.locator(s).first().click(), txt = s=>page.locator(s).first().innerText(), n = who=>txt(`.who button[data-a="${who}"] i`);
    const fit = async label=>{ const r = await page.evaluate(()=>({ wide:document.documentElement.scrollWidth-innerWidth, small:[...document.querySelectorAll('button,a,input:not(#file),textarea')].filter(b=>{const q=b.getBoundingClientRect();return q.width&&(q.height<40||(q.width<40&&!b.closest('.grade')));}).map(b=>(b.innerText||b.id)+' '+Math.round(b.getBoundingClientRect().width)+'x'+Math.round(b.getBoundingClientRect().height)), cut:[...document.querySelectorAll('button,h1,h2,p,b,span,em')].filter(b=>b.clientWidth&&b.scrollWidth>b.clientWidth+1).map(b=>b.innerText.slice(0,30)) })); t.ok(r.wide<=0, w+' '+label+': no sideways scroll'); t.eq(r.small, [], w+' '+label+': every target is at least 40 px'); t.eq(r.cut, [], w+' '+label+': no text is cut off'); };
    t.ok(/Demo data/.test(await txt('.pill')) && /made up/.test(await txt('.demo')), w+': demo buildings are labelled'); await fit('demo');
    await page.screenshot({path:path.join(OUT,'home-'+w+'.png'),fullPage:true});
    /* decide, undo, gate */
    t.eq(await n('Sam'),'3', w+': three waiting'); await tap('#yes'); t.eq(await n('Sam'),'2', w+': a decision clears the card'); t.ok(/Practice only/.test(await txt('.done')), w+': demo decisions are marked practice');
    await tap('[data-do=undo]'); t.eq(await n('Sam'),'3', w+': undo brings it back');
    await tap('.peek[data-a=d2]'); t.ok(await page.isDisabled('#yes'), w+': the quote cannot be okayed before both picks'); await tap('[data-a="d2:price|a"]'); t.ok(await page.isDisabled('#yes'), w+': one pick is not enough'); await tap('[data-a="d2:to|b"]'); t.ok(await page.isEnabled('#yes'), w+': both picks open it');
    await tap('.two .btn:not(.pri)'); t.eq(await n('Sam'),'3', w+': "Not yet" keeps it waiting');
    await tap('.tw[data-a=d3]'); await tap('[data-do=jump]'); t.ok(/Demo Lofts/.test(await txt('.card .top')), w+': a clock opens its card'); t.ok(await page.isDisabled('#yes'), w+': no price, no save'); await page.fill('#price','4,500'); await tap('#yes'); await tap('.tw[data-a=d3]'); t.ok(/\$4,500/.test(await txt('.clocks .in')), w+': the typed price shows on the clock');
    await tap('nav [data-a=Money]'); t.ok(/isn.t in this build/.test(await txt('#toast')), w+': unbuilt tabs say so');
    /* critique */
    await tap('#say'); await page.waitForSelector('#txt'); await fit('critique'); await tap('[data-do=grade][data-a="7"]'); await page.fill('#txt','Make the red calmer'); await tap('[data-do=keep]'); await tap('[data-do=copy]'); await page.waitForTimeout(80);
    const clip = await page.evaluate(()=>navigator.clipboard.readText()); t.ok(/build 1\. My grade: 7 out of 10/.test(clip) && /1\. Make the red calmer \(Build 1, Sam/.test(clip), w+': notes and grade copy out');
    await page.screenshot({path:path.join(OUT,'home-critique-'+w+'.png')}); await tap('section [data-do=shut]'); t.eq(await page.locator('.sheet').count(),0, w+': the sheet closes');
    /* an outside script or message is refused, even if something adds one to the page */
    const refused = await page.evaluate(async()=>{ const s = await new Promise(r=>{ const x=document.createElement('script'); x.src='https://example.com/x.js'; x.onload=()=>r(false); x.onerror=()=>r(true); document.body.appendChild(x); }); let f=false; try{ await fetch('https://example.com/',{method:'POST',body:'x'}); }catch(e){ f=true; } return s&&f; });
    t.ok(refused, w+': outside scripts and messages are refused'); errs.splice(0, errs.length, ...errs.filter(e=>!/Content Security Policy|example\.com/.test(e)));
    /* Netlify adds a frame over the bottom of preview pages: it must not cover the menu */
    const p2 = await L.ctx.newPage(); await p2.route('**/home/index.html', async r=>{ const res = await r.fetch(); await r.fulfill({response:res, body:(await res.text()).replace('</body>','<iframe src="https://example.com/" style="position:fixed!important;display:block!important;left:0;right:0;bottom:0;width:100%;height:60px;z-index:2147483647"></iframe></body>')}); });
    await p2.goto(base+'/home/index.html'); await p2.waitForSelector('.card'); await p2.waitForLoadState('load'); t.eq(await p2.locator('iframe').count(), 0, w+': an added frame is cleared away'); await p2.locator('nav [data-a=Scan]').click({timeout:3000}); t.ok(/Scan isn.t/.test(await p2.locator('#toast').innerText()), w+': the bottom menu still works'); await p2.close();
    /* his own file */
    const put = async (name,s)=>{ await page.setInputFiles('#file',{name,mimeType:'application/json',buffer:Buffer.from(s)}); await page.waitForTimeout(120); };
    await put('wrong.json','{"kind":"other"}'); t.ok(/Nothing changed/.test(await txt('#toast')) && /Demo data/.test(await txt('.pill')), w+': a wrong file changes nothing'); await put('broken.json','{oops'); t.ok(/Demo data/.test(await txt('.pill')), w+': a broken file changes nothing');
    await put('mine.json',JSON.stringify(FILE)); t.ok(/Sending paused/.test(await txt('.pill')) && /checked again Jan 10\. /.test(await txt('.asof')), w+': the owner\'s file loads'); t.ok(!(await page.evaluate(()=>window.bad)), w+': names from a file are only text'); await fit('own file');
    t.eq(await page.locator('.tw em').allInnerTexts(), ['3','5'], w+': clocks count from real end dates'); await tap('.tw[data-a=t9]'); t.eq(await page.getAttribute('.clocks a.btn','href'),'tel:+15550101', w+': the call button dials');
    await page.reload(); await page.waitForSelector('.card'); t.ok(/Sending paused/.test(await txt('.pill')), w+': it is still there after closing'); await tap('#say'); t.ok(/Make the red calmer/.test(await txt('.note')), w+': notes are still there too'); await tap('section [data-do=shut]');
    await tap('.who [data-a=Dos]'); await tap('.two .btn:not(.pri)'); t.ok(/Nothing is waiting/.test(await txt('.clear')), w+': the empty state shows'); t.eq(await page.locator('.tw').count(),1, w+': a dropped quote leaves the clocks');
    await tap('[data-do=forget]'); t.ok(/Demo data/.test(await txt('.pill')) && !(await page.evaluate(()=>localStorage.getItem('iai-home-v1-data'))), w+': Remove my data removes it');
    t.eq(L.outside.length, 0, w+': nothing left the page\'s own address'); t.eq(errs, [], w+': no page errors');
    await L.browser.close(); if (L.srv) L.srv.close();
  }
  t.done();
})().catch(e=>{ console.error(e); process.exit(1); });
