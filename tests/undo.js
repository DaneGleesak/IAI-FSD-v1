'use strict';
// Exercise the actual decision and map handlers without a browser or network.
const vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const ctx=vm.createContext({
  assert:require('node:assert/strict'), ACT:{}, MAP:null, document:{addEventListener(){}},
  localStorage:{getItem(){return null},setItem(){}}, crypto:require('node:crypto').webcrypto,
  toast(_,opts){ if(opts?.undo) ctx.undo=opts.undo; }
});
for(const name of ['engine','core','territory','review']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8'),ctx,{filename:name+'.js'});
}
vm.runInContext(`
paintResults=rvPaint=()=>{};
const id='w901', cand=candClean({id,name:'Mock',levels:12,lat:40,lon:-83,cat:'office'});
function reset(){
  state.properties=[]; state.review.decisions=[];
  state.search.last={lat:40,lon:-83,radius:1609,items:[cand]};
}
for(const edit of [l=>l.f.owner.v='Owner',l=>l.ops.water='yes',
  l=>l.contacts=[{name:'Manager'}],l=>l.bld.height=125,l=>state.route.ids.push(l.id)]){
  reset();
  const rec=reviewDecide(id,'pursue'), lead=findLead(rec.leadId);
  edit(lead); reviewUndo(rec,null);
  assert.equal(findLead(lead.id),lead);
}
reset();
ACT['cand-add']({dataset:{id}});
state.properties[0].bld.height=144;
undo();
assert.equal(state.properties[0].bld.height,144);
const existing=state.properties[0];
reviewUndo(reviewDecide(id,'pursue'),null);
assert.equal(state.properties[0],existing);
for(const d of ['pass','investigate']){
  reset();
  reviewDecide(id,d).reason='check later';
  reviewDecide(id,'pursue');
  ACT['review-undo']();
  assert.equal(decisionOf(id).d,d);
  assert.equal(decisionOf(id).reason,'check later');
  assert.equal(state.properties.length,0);
}
reset();
reviewDecide(id,'investigate');
reviewDecide(id,'pursue');
state=normalize(JSON.parse(JSON.stringify(state)));
ACT['review-undo']();
assert.equal(decisionOf(id).d,'investigate');
assert.equal(state.properties.length,1);
`,ctx);
console.log('PASS Undo safety');
