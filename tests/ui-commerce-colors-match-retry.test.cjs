'use strict';
/* 1.5.77: varian hanya memakai foto warna bila sisa namanya ukuran saja, dan gambar supplier memberi tahu foto yang belum termuat. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
// Reuse the commerce UI fixture without registering its unrelated tests.
const fixtureSource=fs.readFileSync(path.join(__dirname,'ui-commerce.test.cjs'),'utf8');
const fixtureContext=vm.createContext({require,__dirname,console,setTimeout,clearTimeout,setImmediate});
vm.runInContext(fixtureSource.slice(0,fixtureSource.indexOf('\ntest('))+'\nglobalThis.fixture=harness;',fixtureContext);
const harness=fixtureContext.fixture;
const turn=()=>new Promise(r=>setImmediate(r));
const json=(h,code)=>JSON.parse(h.run('JSON.stringify('+code+')'));

const products=()=>[{id:'p1',nama:'Topi Rimba',supplierId:'s1',revision:'aaaaaaaaaaaaaaaa1111',hasPicture:true},{id:'p2',nama:'Kaos Polos',supplierId:'s1',revision:'bbbbbbbbbbbbbbbb2222',hasPicture:true}];
const colour=(id,produkId,nama,urutan)=>({id,produkId,nama,urutan,hasPicture:true,revision:(id+'0000000000000000').slice(0,16)+'rv'});
function order(id,extra={}){return {id,revision:'rev-'+id,invoiceId:'inv-1',supplierSnapshot:{id:'s1'},supplierName:'Supplier A',produkId:'p1',productName:'Topi Rimba',tanggalOrder:'2026-10-11',hargaSatuan:1000,status:'dp',totalPaid:1000,events:[],payments:[{id:'dp-'+id,tanggal:'2026-10-11',jumlah:1000,catatan:'DP'}],receipts:[],receivedByItem:{},totalReceived:0,...extra};}
function seeded(warna,orders=[]){const h=harness();h.seed('pembelian',{suppliers:[{id:'s1',nama:'Supplier A'}],products:products(),warna,orders});return h;}

test('a colour name followed only by sizes or only by a separator uses that colour; a shade word never borrows the base colour photo',()=>{
  const h=seeded([colour('w-hijau','p1','Hijau',1),colour('w-abu','p1','Abu',2),colour('w-hitam','p1','Hitam',3),colour('w-olive','p1','Olive',4),colour('w-h','p2','Hijau',1),colour('w-ha','p2','Hijau Army',2)]);
  const pick=(produkId,nama)=>h.run('(commerceColorFor('+JSON.stringify(produkId)+','+JSON.stringify(nama)+')||{nama:null}).nama');
  const cases=[
    ['Hijau Army',null],['Abu Tua',null],['Hitam Doff L',null],['Olive Drab',null],['Hitam/Putih',null],['Hitam Size L',null],
    ['Hitam L','Hitam'],['olive xl','Olive'],['Olive - XL','Olive'],['Olive (L)','Olive'],['HItam','Hitam'],['Hijau','Hijau'],['  hijau  ','Hijau'],
    ['Olive-XL','Olive'],['Olive.L','Olive'],['Olive M/L','Olive'],['Olive S, M, L','Olive'],['Hitam 27','Hitam'],['Hitam 2XL','Hitam'],['Hitam 9xl','Hitam'],
    ['Hitam XXL','Hitam'],['Hitam XXXL','Hitam'],['Hitam XXXXL','Hitam'],['Hitam XS','Hitam'],['Olive All Size','Olive'],['Olive allsize','Olive'],['Olive Jumbo','Olive'],['Olive Anak','Olive'],['Olive Dewasa XL','Olive'],
    ['Hitaml',null],['Hitam2',null],['Hitam 1234',null],['Hitam XXXXXL',null],['Hitam 10XL',null],['Hijau Army L',null],
    /* Free Size, FS, XXS and Big Size are sizes too */
    ['Olive Free Size','Olive'],['Olive Freesize','Olive'],['olive FREE  SIZE','Olive'],['Olive FS','Olive'],['Olive - Free Size','Olive'],['Olive Free Size L','Olive'],
    ['Hitam XXS','Hitam'],['Hitam Big Size','Hitam'],['Hitam bigsize','Hitam'],['Hitam (Big Size)','Hitam'],
    /* only a separator after the colour: still that colour, whether a period or a dash */
    ['Hitam.','Hitam'],['Hitam -','Hitam'],['Hitam /','Hitam'],['Hitam ( )','Hitam'],['Olive (L).','Olive'],
    /* Oversize is a model name here, and partial or unknown size words are not sizes */
    ['Hitam Oversize',null],['Hitam Free',null],['Hitam Big',null],['Hitam XXXS',null],['Hitam FSS',null],['Hitam -Tua',null]
  ];
  for(const [nama,want] of cases)assert.equal(pick('p1',nama),want,JSON.stringify(nama));
  assert.equal(pick('p2','Hijau Army L'),'Hijau Army','the longest colour name followed by sizes wins');
  assert.equal(pick('p2','Hijau Army'),'Hijau Army');assert.equal(pick('p2','Hijau L'),'Hijau');assert.equal(pick('p2','Hijau Army Tua'),null);
  assert.equal(pick('p1',''),null);assert.equal(pick('',"Hitam L"),null);
});

test('shade variants show no colour photo anywhere when only the base colour exists',async()=>{
  const list=[order('o1',{items:[{id:'a',nama:'Hijau Army',jumlah:100},{id:'b',nama:'Abu Tua',jumlah:50},{id:'c',nama:'Hitam Doff L',jumlah:10},{id:'d',nama:'Hitam L',jumlah:5}],totalQty:165,totalHarga:165000,balance:164000})];
  const h=seeded([colour('w-hijau','p1','Hijau',1),colour('w-abu','p1','Abu',2),colour('w-hitam','p1','Hitam',3)],list);
  h.context.input=list;assert.deepEqual(json(h,'commerceShareModel(input).orders[0].fotoBaris'),['','','','w-hitam']);
  h.run("commerceInvoiceShow(['o1'])");const sheet=h.run('lastSheet');
  for(const nama of ['Hijau Army','Abu Tua','Hitam Doff L'])assert.match(sheet,new RegExp('<span class="cwarna teks">'+nama+' <span class="muted">'),nama+' stays a plain chip');
  assert.match(sheet,/data-img="cm\.w-hitam"[^>]*>[^<]*<\/span><span>Hitam L <span class="muted">\(5\)/);assert.doesNotMatch(sheet,/cm\.w-hijau|cm\.w-abu/);
  h.run(`var asked=[];function Image(){}Object.defineProperty(Image.prototype,'src',{get:function(){return this._src;},set:function(v){var im=this;im._src=v;Promise.resolve().then(function(){im.onload();});}});
  Api.call=function(action,payload){payload.items.forEach(function(it){asked.push(it.id);});var images={};payload.items.forEach(function(it){images[it.id]='data:image/png;base64,'+it.id;});return Promise.resolve({images:images});};`);
  await h.run("commerceSharePhotos(commerceData('pembelian').orders)");
  assert.deepEqual(json(h,'asked').sort(),['p1','w-hitam'],'the base colour photos are never loaded for shade variants');
});

test('commerceSharePhotos reports the needed photos that the server did not send',async()=>{
  const list=[order('o1',{items:[{id:'a',nama:'Olive',jumlah:1},{id:'b',nama:'Hitam L',jumlah:1}],totalQty:2,totalHarga:2000,balance:1000})];
  const h=seeded([colour('w-olive','p1','Olive',1),colour('w-hitam','p1','Hitam',2)],list);
  h.run(`function Image(){}Object.defineProperty(Image.prototype,'src',{get:function(){return this._src;},set:function(v){var im=this;im._src=v;Promise.resolve().then(function(){if(/BROKEN/.test(v))im.onerror();else im.onload();});}});
  S.img['cm.p1']={ver:'aaaaaaaaaaaaaaaa',data:'data:image/png;base64,BROKEN'};
  Api.call=function(action,payload){return Promise.resolve({images:{'w-olive':'data:image/png;base64,OK'}});};var done=null;`);
  await h.run("commerceSharePhotos(commerceData('pembelian').orders).then(function(r){done=r;})");
  assert.deepEqual(json(h,'Object.keys(done.foto)'),['w-olive']);
  assert.deepEqual(json(h,'done.kurang').sort(),['p1','w-hitam'],'a photo that is not sent or does not open is reported');
});

function shareSetup(custom){
  const list=custom||[order('o1',{items:[{id:'a',nama:'Olive',jumlah:10},{id:'b',nama:'Hitam L',jumlah:5},{id:'c',nama:'Hijau Army',jumlah:7}],totalQty:22,totalHarga:22000,balance:21000}),order('o2',{produkId:'p2',productName:'Kaos Polos',items:[{id:'d',nama:'M',jumlah:6}],totalQty:6,totalHarga:6000,balance:5000})];
  const h=seeded([colour('w-olive','p1','Olive',1),colour('w-hitam','p1','Hitam',2),colour('w-army','p1','Hijau Army',3)],list);
  h.run(`var apiCalls=[],offline=true,drawn=[],blobNo=0,revoked=[],clicks=[],shared=[],printed=[],sheetFn=null;
  function Image(){}Object.defineProperty(Image.prototype,'src',{get:function(){return this._src;},set:function(v){var im=this;im._src=v;Promise.resolve().then(function(){im.onload();});}});
  Api.call=function(action,payload){apiCalls.push({action:action,ids:payload.items.map(function(i){return i.id;}).sort()});if(offline)return Promise.reject(Object.assign(new Error('Tidak ada sambungan'),{net:true}));var images={};payload.items.forEach(function(it){images[it.id]='data:image/png;base64,'+it.id.replace(/[^A-Za-z0-9]/g,'');});return Promise.resolve({images:images});};
  var URL={createObjectURL:function(b){return 'blob:'+b.id;},revokeObjectURL:function(u){revoked.push(u);}};
  commerceShareDraw=function(m,foto){drawn.push(Object.keys(foto).sort());return {toBlob:function(done){done({id:'b'+(++blobNo)});}};};
  openSheet=function(fn){sheetFn=fn;lastSheet=fn();};refresh=function(){renders++;if(sheetFn)lastSheet=sheetFn();};
  slipCetak=function(models,doc){printed.push(doc);return Promise.resolve();};
  var document={createElement:function(){return {click:function(){clicks.push(this.download);},remove:function(){}};},body:{appendChild:function(){}}};
  function File(parts,name){this.name=name;}var navigator={canShare:function(){return true;},share:function(d){shared.push(d.files[0].name);return Promise.resolve();}};
  S.img['cm.w-olive']={ver:'w-olive000000000',data:'data:image/png;base64,CACHED'};`);
  return h;
}

test('photos that did not load leave a note with Coba lagi, never block sending, and a retry after the network returns draws them',async()=>{
  const h=shareSetup();h.run("commerceShareShow(['o1','o2'],false)");await turn();
  const missing=['p1','p2','w-army','w-hitam'];
  assert.deepEqual(json(h,'apiCalls'),[{action:'getCommerceImages',ids:missing}]);
  assert.deepEqual(json(h,'drawn'),[['w-olive']],'the image is still drawn with the photo kept on this device');
  assert.equal(h.run('S.share.url'),'blob:b1');assert.equal(h.run('S.share.gagal'),'','a missing photo is not a failure');
  assert.deepEqual(json(h,'S.share.kurang').sort(),missing);
  let sheet=h.run('lastSheet');
  assert.match(sheet,/<div data-commerce-share><div class="note warn" role="status">4 foto belum termuat\. Periksa sambungan, lalu tekan Coba lagi\. <button class="btn sm" data-a="commerceShareRetry">Coba lagi<\/button><\/div><img src="blob:b1"/);
  /* Unduh, Bagikan and Cetak still work with the image as it is */
  h.run('A.commerceShareSave()');assert.equal(json(h,'clicks').length,1);assert.equal(json(h,'messages').at(-1).text,'Gambar diunduh.');
  h.run('A.commerceShareSend()');await turn();assert.equal(json(h,'shared').length,1);
  h.run('A.commerceSharePrint(null)');await turn();assert.equal(json(h,'printed').length,1);assert.match(h.run('printed[0]'),/data:image\/png;base64,CACHED/);
  /* still offline: the old image stays while loading, a second tap is ignored, and the note comes back */
  h.run('A.commerceShareRetry()');sheet=h.run('lastSheet');
  assert.match(sheet,/<div class="note warn" role="status">Memuat ulang foto…<\/div><img src="blob:b1"/);assert.doesNotMatch(sheet,/data-a="commerceShareRetry"/);
  h.run('A.commerceShareRetry()');await turn();
  assert.equal(json(h,'apiCalls').length,2,'one request per retry');assert.equal(h.run('S.share.url'),'blob:b2');
  assert.match(h.run('lastSheet'),/4 foto belum termuat\. Periksa sambungan, lalu tekan Coba lagi\. <button class="btn sm" data-a="commerceShareRetry">Coba lagi<\/button>/);
  /* the network is back */
  h.run('offline=false;A.commerceShareRetry()');await turn();
  assert.deepEqual(json(h,'apiCalls').at(-1).ids,missing,'only the photos that did not load are asked again');
  assert.deepEqual(json(h,'drawn').at(-1),['p1','p2','w-army','w-hitam','w-olive']);
  assert.deepEqual(json(h,'S.share.kurang'),[]);assert.equal(h.run('S.share.url'),'blob:b3');assert.equal(h.run('S.share.gagal'),'');
  sheet=h.run('lastSheet');assert.doesNotMatch(sheet,/belum termuat|commerceShareRetry|Memuat ulang/);assert.match(sheet,/<img src="blob:b3"/);
  assert.deepEqual(json(h,'revoked'),['blob:b1','blob:b2']);assert.equal(h.run("kv['cm.w-army']"),'w-army0000000000|data:image/png;base64,warmy');
  h.run('A.commerceSharePrint(null)');await turn();assert.match(h.run('printed[1]'),/data:image\/png;base64,warmy/);
});

test('Coba lagi on a stale or failed image does not fetch and keeps real failures as failures',async()=>{
  const h=shareSetup();h.run("commerceShareShow(['o1','o2'],false)");await turn();
  h.run("commerceData('pembelian').warna[0].revision='9999999999999999rv'");h.run('A.commerceShareRetry()');await turn();
  assert.equal(json(h,'apiCalls').length,1,'a stale image is not rebuilt');assert.match(json(h,'messages').at(-1).text,/Foto produk atau warna berubah/);
  assert.equal(h.run('S.share.url'),'');assert.match(h.run('lastSheet'),/Foto produk atau warna berubah/);assert.doesNotMatch(h.run('lastSheet'),/commerceShareRetry/);
  const k=shareSetup();k.run("commerceShareDraw=function(){return {toBlob:function(done){done(null);}};};commerceShareShow(['o1'],false)");await turn();
  assert.equal(k.run('S.share.url'),'');assert.equal(k.run('S.share.gagal'),'Gambar belum dapat dibuat. Coba lagi.');assert.match(k.run('lastSheet'),/Gambar belum dapat dibuat/);
});

test('the missing-photo note counts only photos the image uses: a product photo behind a loaded colour photo is not missing',async()=>{
  const one=()=>[order('o1',{items:[{id:'a',nama:'Olive L',jumlah:10},{id:'b',nama:'Olive XL',jumlah:5}],totalQty:15,totalHarga:15000,balance:14000})];
  /* offline: the Olive photo is on this device, the product photo cannot load */
  const h=shareSetup(one());h.run("commerceShareShow(['o1'],false)");await turn();
  assert.deepEqual(json(h,'apiCalls'),[{action:'getCommerceImages',ids:['p1']}],'the product photo is still asked for, as the fallback of the main tile');
  assert.deepEqual(json(h,'drawn'),[['w-olive']]);assert.equal(h.run('S.share.url'),'blob:b1');
  assert.deepEqual(json(h,'S.share.kurang'),[],'the drawing uses only the Olive photo, so nothing is missing');
  assert.doesNotMatch(h.run('lastSheet'),/belum termuat|commerceShareRetry/);assert.match(h.run('lastSheet'),/<div data-commerce-share><img src="blob:b1"/);
  /* the Olive photo is missing too: the product photo would be the main tile, so both are reported */
  const k=shareSetup(one());k.run("delete S.img['cm.w-olive'];commerceShareShow(['o1'],false)");await turn();
  assert.deepEqual(json(k,'S.share.kurang').sort(),['p1','w-olive']);assert.match(k.run('lastSheet'),/2 foto belum termuat\. Periksa sambungan, lalu tekan Coba lagi\./);
  /* mixed colours: the product photo is the main tile, so it is reported when it cannot load */
  const m=shareSetup([order('o1',{items:[{id:'a',nama:'Olive L',jumlah:10},{id:'b',nama:'Merah',jumlah:5}],totalQty:15,totalHarga:15000,balance:14000})]);m.run("commerceShareShow(['o1'],false)");await turn();
  assert.deepEqual(json(m,'S.share.kurang'),['p1']);assert.match(m.run('lastSheet'),/1 foto belum termuat/);
});

test('an image that turns stale while Coba lagi is loading shows why, instead of staying on "Memuat ulang foto…"',async()=>{
  /* the photo answer comes after a colour photo changed */
  const h=shareSetup();h.run("commerceShareShow(['o1','o2'],false)");await turn();assert.equal(h.run('S.share.url'),'blob:b1');
  h.run("var tahan=null;Api.call=function(){return new Promise(function(ok){tahan=ok;});};A.commerceShareRetry()");assert.match(h.run('lastSheet'),/Memuat ulang foto…/);await turn();
  h.run("commerceData('pembelian').warna[0].revision='9999999999999999rv';tahan({images:{}})");await turn();
  assert.equal(h.run('S.share.ulang'),false);assert.equal(h.run('S.share.url'),'');assert.equal(json(h,'drawn').length,1,'a stale image is not drawn again');
  let sheet=h.run('lastSheet');assert.match(sheet,/Foto produk atau warna berubah\. Buka kembali gambar supaya fotonya yang terbaru\./);assert.doesNotMatch(sheet,/Memuat ulang foto|blob:b1/);
  /* the product photo changes while the image is being turned into a file */
  const k=shareSetup();k.run("commerceShareShow(['o1','o2'],false)");await turn();
  k.run("commerceShareDraw=function(m,foto){drawn.push(Object.keys(foto).sort());return {toBlob:function(done){commerceData('pembelian').products[0].revision='1234567812345678abcd';done({id:'b'+(++blobNo)});}};};A.commerceShareRetry()");await turn();
  assert.equal(k.run('S.share.ulang'),false);assert.equal(k.run('S.share.url'),'');
  sheet=k.run('lastSheet');assert.match(sheet,/Foto produk atau warna berubah/);assert.doesNotMatch(sheet,/Memuat ulang foto|blob:b/);
  /* a build replaced by a newer one leaves the sheet to the newer build */
  const n=shareSetup();n.run("commerceShareShow(['o1','o2'],false)");await turn();
  n.run("var tahan=[];Api.call=function(){return new Promise(function(ok){tahan.push(ok);});};A.commerceShareRetry();S.share.ulang=false;A.commerceShareRetry();");await turn();assert.equal(n.run('tahan.length'),2);
  n.run("var renders0=renders;tahan[0]({images:{}})");await turn();assert.equal(n.run('renders===renders0'),true,'the older build does not repaint');assert.equal(n.run('S.share.ulang'),true);
  n.run("tahan[1]({images:{'p1':'data:image/png;base64,p1'}})");await turn();assert.equal(n.run('S.share.ulang'),false);assert.equal(n.run('S.share.url'),'blob:b2');
});
