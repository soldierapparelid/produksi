'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
const start=html.indexOf('/* ---------- gambar: diambil terpisah'),end=html.indexOf('/* kecilkan gambar',start);
assert.ok(start>0&&end>start,'image loader exists');
function harness(){
  const calls=[],context=vm.createContext({console});
  context.record=(action,payload)=>new Promise((resolve,reject)=>calls.push({action,payload:JSON.parse(JSON.stringify(payload)),resolve,reject}));
  vm.runInContext(`var timers=[],kv={},nodes=[],S={token:'session-one',img:{},imgWait:{}},D={produk:{}};
    function setTimeout(fn){timers.push(fn);return timers.length;}function clearTimeout(id){if(id)timers[id-1]=null;}
    function esc(x){return String(x);}function inisial(){return 'X';}
    var Api={call:function(a,p){return record(a,p);}},Idb={all:function(s,fn){fn({});},put:function(s,k,v){kv[k]=v;}};
    function node(id,ver){var n={id:id,ver:ver,style:{},has:false,getAttribute:function(k){return k==='data-img'?id:ver;},classList:{add:function(){n.has=true;}}};nodes.push(n);return n;}
    function $$(s){return nodes.slice();}function $(s){var m=/data-img="([^"]+)"/.exec(s);return nodes.filter(function(n){return m&&n.id===m[1];})[0]||null;}
    function tick(){var run=timers.filter(Boolean);timers=[];run.forEach(function(fn){fn();});}`,context);
  vm.runInContext(html.slice(start,end),context);
  const run=code=>vm.runInContext(code,context);
  return {calls,run,json:code=>JSON.parse(run('JSON.stringify('+code+')'))};
}
const turn=()=>new Promise(r=>setImmediate(r));
test('purchase product photos are asked from the commerce endpoint in small batches and kept on the device',async()=>{
  const h=harness();h.run("muatGambarTersimpan();for(var i=0;i<14;i++)node('cm.p'+i,'abcdef0123456789');node('prodA','v1');hydrateImages();tick();");
  const shop=h.calls.filter(c=>c.action==='getCommerceImages'),plain=h.calls.filter(c=>c.action==='getGambar');
  assert.equal(shop.length,1);assert.equal(plain.length,1);assert.deepEqual(plain[0].payload.ids,['prodA']);
  assert.equal(shop[0].payload.items.length,12);assert.deepEqual(shop[0].payload.items[0],{id:'p0',rev:'abcdef0123456789'});assert.equal(shop[0].payload.token,'session-one');
  shop[0].resolve({images:{p0:'data:image/jpeg;base64,ZERO'}});await turn();
  assert.equal(h.run("nodes[0].style.backgroundImage"),'url("data:image/jpeg;base64,ZERO")');assert.equal(h.run('nodes[0].has'),true);assert.equal(h.run("kv['cm.p0']"),'abcdef0123456789|data:image/jpeg;base64,ZERO');
  assert.equal(h.run("kv['cm.p1']"),undefined,'a product without a stored photo writes nothing');
  h.run('tick();');const next=h.calls.filter(c=>c.action==='getCommerceImages');assert.equal(next.length,2);assert.deepEqual(next[1].payload.items.map(i=>i.id),['p12','p13'],'the rest follows; nothing is asked twice');
});
test('a refusal is not repeated on every repaint, a lost connection is, and another session never receives the answer',async()=>{
  const refused=harness();refused.run("muatGambarTersimpan();node('cm.p1','abcdef0123456789');hydrateImages();tick();");refused.calls[0].reject(new Error('Aksi tidak dikenal: getCommerceImages'));await turn();
  refused.run('hydrateImages();tick();');assert.equal(refused.calls.length,1);
  const lost=harness();lost.run("muatGambarTersimpan();node('cm.p1','abcdef0123456789');hydrateImages();tick();");lost.calls[0].reject(Object.assign(new Error('offline'),{net:true}));await turn();
  lost.run('hydrateImages();tick();');assert.equal(lost.calls.length,2);
  const other=harness();other.run("muatGambarTersimpan();node('cm.p1','abcdef0123456789');hydrateImages();tick();S.token='someone-else';");other.calls[0].resolve({images:{p1:'data:image/jpeg;base64,PRIV'}});await turn();
  assert.equal(other.run("S.img['cm.p1']"),undefined);assert.equal(other.run("kv['cm.p1']"),undefined);
});
/* 1.5.77b. The server answers an old revision with a photo too (the old one from its cache, or the current one), never
   with nothing while the record still has a photo. Old versions live in elements drawn earlier (a hidden order form);
   the newest version is in what was drawn last, wherever it sits on the page. */
const A='aaaaaaaaaaaaaaaa',B='bbbbbbbbbbbbbbbb',LAMA='data:image/jpeg;base64,LAMA',BARU='data:image/jpeg;base64,BARU';
const shopCalls=h=>h.calls.filter(c=>c.action==='getCommerceImages');
test('1.5.77b: two versions of one purchase photo on screen are each asked once, the old answer arriving last never pushes out the new one, and the loop stops',async()=>{
  const h=harness();h.run(`muatGambarTersimpan();node('cm.w1','${A}');node('cm.w2','cccccccccccccccc');hydrateImages();tick();`);
  assert.deepEqual(shopCalls(h)[0].payload.items,[{id:'w1',rev:A},{id:'w2',rev:'cccccccccccccccc'}]);
  h.run(`nodes.unshift(node('cm.w1','${B}'));nodes.pop();hydrateImages();tick();`);
  assert.equal(shopCalls(h).length,2);assert.deepEqual(shopCalls(h)[1].payload.items,[{id:'w1',rev:B}],'one version per photo in a request; the new one is asked on its own');
  shopCalls(h)[1].resolve({images:{w1:BARU}});await turn();shopCalls(h)[0].resolve({images:{w1:LAMA,w2:'data:image/jpeg;base64,DUA'}});await turn();
  for(let i=0;i<5;i++)h.run('hydrateImages();tick();');await turn();
  assert.equal(h.calls.length,2,'nothing is asked again, however often the screen is drawn');
  assert.deepEqual(h.json("S.img['cm.w1']"),{ver:B,data:BARU},'the version drawn last stays the kept one');assert.equal(h.run("kv['cm.w1']"),B+'|'+BARU);
  assert.equal(h.run('nodes[0].style.backgroundImage'),'url("'+BARU+'")');assert.equal(h.run('nodes[1].style.backgroundImage'),'url("'+LAMA+'")','the old element shows its own photo');assert.equal(h.run('nodes[2].has'),true);
  h.run(`nodes=[];node('cm.w1','${B}');node('cm.w1','${A}');hydrateImages();tick();`);assert.equal(h.run('nodes[0].has')&&h.run('nodes[1].has'),true,'both versions drawn again still show, with no request');assert.equal(h.calls.length,2);
  const usual=harness();usual.run(`muatGambarTersimpan();node('cm.w1','${A}');hydrateImages();tick();node('cm.w1','${B}');hydrateImages();tick();`);
  shopCalls(usual)[0].resolve({images:{w1:LAMA}});await turn();shopCalls(usual)[1].resolve({images:{w1:BARU}});await turn();
  assert.deepEqual(usual.json("S.img['cm.w1']"),{ver:B,data:BARU},'in the usual order the new one replaces the old');assert.equal(usual.run("kv['cm.w1']"),B+'|'+BARU);assert.equal(usual.run('nodes[0].has')&&usual.run('nodes[1].has'),true);
});
test('1.5.77b: a new version drawn over an old one kept on the device replaces it on the device, and a page drawn again shows it without asking',async()=>{
  const h=harness();h.run(`Idb.all=function(s,fn){fn({'cm.w1':'${A}|${LAMA}'});};muatGambarTersimpan();node('cm.w1','${A}');hydrateImages();tick();`);
  assert.equal(h.calls.length,0,'the old version comes from the device');assert.equal(h.run('nodes[0].has'),true);
  h.run(`nodes.unshift(node('cm.w1','${B}'));nodes.pop();hydrateImages();tick();`);assert.deepEqual(shopCalls(h)[0].payload.items,[{id:'w1',rev:B}]);
  shopCalls(h)[0].resolve({images:{w1:BARU}});await turn();
  assert.deepEqual(h.json("S.img['cm.w1']"),{ver:B,data:BARU});assert.equal(h.run("kv['cm.w1']"),B+'|'+BARU);
  h.run(`nodes=[];node('cm.w1','${B}');node('cm.w1','${A}');hydrateImages();tick();`);
  assert.equal(h.run('nodes[0].style.backgroundImage'),'url("'+BARU+'")');assert.equal(h.run('nodes[1].style.backgroundImage'),'url("'+LAMA+'")');assert.equal(h.calls.length,1);
});
test('1.5.77b: an old element left on the page never turns the newest version back, even when the new element is gone before its answer arrives',async()=>{
  const h=harness();h.run(`Idb.all=function(s,fn){fn({'cm.w1':'${A}|${LAMA}'});};muatGambarTersimpan();node('cm.w1','${A}');hydrateImages();tick();`);
  h.run(`node('cm.w1','${B}');hydrateImages();tick();`);assert.deepEqual(shopCalls(h)[0].payload.items,[{id:'w1',rev:B}]);
  h.run('nodes.pop();hydrateImages();tick();');assert.equal(h.calls.length,1,'the new element left; nothing new is asked');
  shopCalls(h)[0].resolve({images:{w1:BARU}});await turn();
  assert.deepEqual(h.json("S.img['cm.w1']"),{ver:B,data:BARU},'the newest version drawn is kept');assert.equal(h.run("kv['cm.w1']"),B+'|'+BARU);
  assert.equal(h.run('nodes[0].has'),true,'the old element keeps its photo');
  h.run(`node('cm.w1','${A}');hydrateImages();tick();`);assert.equal(h.run('nodes[1].style.backgroundImage'),'url("'+LAMA+'")','an old element drawn again still shows its photo');assert.equal(h.calls.length,1);
});
test('1.5.77b: a photo fetched off screen (cutting print, supplier picture) becomes the kept one once its version is drawn',()=>{
  const h=harness();h.run("Idb.all=function(s,fn){fn({prodA:'v0|data:image/jpeg;base64,NOL'});};muatGambarTersimpan();node('prodA','v0');hydrateImages();tick();");
  assert.equal(h.calls.length,0);
  h.run("fotoSimpan('prodA','v1','data:image/jpeg;base64,SATU')");assert.equal(h.json("S.img['prodA']").ver,'v0','fetched while v0 is the one on screen: kept aside');
  h.run("nodes=[];node('prodA','v1');hydrateImages();tick();");
  assert.equal(h.calls.length,0,'no request');assert.equal(h.run('nodes[0].has'),true);
  assert.deepEqual(h.json("S.img['prodA']"),{ver:'v1',data:'data:image/jpeg;base64,SATU'},'the version drawn last is now kept');assert.equal(h.run("kv['prodA']"),'v1|data:image/jpeg;base64,SATU');
  h.run("hydrateImages();tick();");assert.equal(h.run("kv['prodA']"),'v1|data:image/jpeg;base64,SATU','a repaint changes nothing');assert.equal(h.calls.length,0);
});
test('1.5.77b: an empty answer (e.g. a colour deleted since) never wipes the photo kept for another version',async()=>{
  const h=harness();h.run("muatGambarTersimpan();node('cm.w1','bbbbbbbbbbbbbbbb');node('cm.w1','aaaaaaaaaaaaaaaa');hydrateImages();tick();");
  h.calls[0].resolve({images:{w1:'data:image/jpeg;base64,BARU'}});await turn();h.run('tick();');
  assert.equal(h.calls.length,2);assert.deepEqual(h.calls[1].payload.items,[{id:'w1',rev:'aaaaaaaaaaaaaaaa'}]);
  h.calls[1].resolve({images:{}});await turn();for(let i=0;i<3;i++)h.run('hydrateImages();tick();');
  assert.equal(h.calls.length,2);assert.deepEqual(h.json("S.img['cm.w1']"),{ver:'bbbbbbbbbbbbbbbb',data:'data:image/jpeg;base64,BARU'},'the new photo stays');
  h.run("nodes=[];node('cm.w1','bbbbbbbbbbbbbbbb');hydrateImages();tick();");assert.equal(h.run('nodes[0].has'),true,'a list drawn again still shows it');assert.equal(h.calls.length,2);
});
test('1.5.77b: production photos with two versions on screen are asked at most once per version too, and the version drawn last stays kept',async()=>{
  const h=harness();h.run("muatGambarTersimpan();node('prodA','v1');hydrateImages();tick();nodes.unshift(node('prodA','v2'));nodes.pop();hydrateImages();tick();");
  const plain=()=>h.calls.filter(c=>c.action==='getGambar');assert.equal(plain().length,2);assert.deepEqual(plain().map(c=>c.payload.ids),[['prodA'],['prodA']]);
  /* getGambar answers by id only, so the old version gets the current photo; it arrives last */
  plain()[1].resolve({gambar:{prodA:'data:image/jpeg;base64,BARU'}});await turn();plain()[0].resolve({gambar:{prodA:'data:image/jpeg;base64,BARU'}});await turn();
  for(let i=0;i<5;i++)h.run('hydrateImages();tick();');await turn();
  assert.equal(plain().length,2,'no endless requests');assert.equal(h.run('nodes[0].has')&&h.run('nodes[1].has'),true);
  assert.equal(h.json("S.img['prodA']").ver,'v2');assert.match(h.run("kv['prodA']"),/^v2\|/);
  h.run("nodes=[];node('prodA','v2');hydrateImages();tick();");assert.equal(h.run('nodes[0].has'),true,'a page drawn again shows it');assert.equal(plain().length,2);
  const empty=harness();empty.run("Idb.all=function(s,fn){fn({prodA:'v1|data:image/jpeg;base64,SATU'});};muatGambarTersimpan();node('prodA','v1');hydrateImages();tick();node('prodA','v2');hydrateImages();tick();");
  const emptyCalls=()=>empty.calls.filter(c=>c.action==='getGambar');assert.equal(emptyCalls().length,1,'only the new version is asked');emptyCalls()[0].resolve({gambar:{}});await turn();
  for(let i=0;i<5;i++)empty.run('hydrateImages();tick();');await turn();
  assert.equal(emptyCalls().length,1,'an empty answer is not asked again on every repaint');assert.deepEqual(empty.json("S.img['prodA']"),{ver:'v1',data:'data:image/jpeg;base64,SATU'},'and it wipes nothing');
  const lost=harness();lost.run("muatGambarTersimpan();node('prodB','v1');hydrateImages();tick();");lost.calls[0].reject(Object.assign(new Error('offline'),{net:true}));await turn();
  lost.run('hydrateImages();tick();');assert.equal(lost.calls.length,2,'a failed request is tried again on the next repaint');
});
test('a photo already on the device for the same revision is shown without any request; a new revision is fetched again',()=>{
  const h=harness();h.run("S.img['cm.p1']={ver:'abcdef0123456789',data:'data:image/jpeg;base64,HAVE'};muatGambarTersimpan();node('cm.p1','abcdef0123456789');hydrateImages();tick();");
  assert.equal(h.calls.length,0);assert.equal(h.run('nodes[0].has'),true);
  h.run("nodes=[];node('cm.p1','1111111111111111');hydrateImages();tick();");assert.equal(h.calls.length,1);assert.deepEqual(h.calls[0].payload.items,[{id:'p1',rev:'1111111111111111'}]);
});
