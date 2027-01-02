'use strict';
/* 1.5.77: foto per warna pada tampilan order pembelian dan pada gambar/PDF untuk supplier. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
const ui=html.slice(html.indexOf('/* COMMERCE UI START'),html.indexOf('/* COMMERCE UI END */'));
// Reuse the commerce UI fixture without registering its unrelated tests.
const fixtureSource=fs.readFileSync(path.join(__dirname,'ui-commerce.test.cjs'),'utf8');
const fixtureContext=vm.createContext({require,__dirname,console,setTimeout,clearTimeout,setImmediate});
vm.runInContext(fixtureSource.slice(0,fixtureSource.indexOf('\ntest('))+'\nglobalThis.fixture=harness;',fixtureContext);
const harness=fixtureContext.fixture;
const turn=()=>new Promise(r=>setImmediate(r));
/* values read back in this realm, so strict deep equality compares plain arrays and objects */
const json=(h,code)=>JSON.parse(h.run('JSON.stringify('+code+')'));

const REV={p1:'aaaaaaaaaaaaaaaa1111',p2:'bbbbbbbbbbbbbbbb2222',olive:'cccccccccccccccc0001',hitam:'dddddddddddddddd0002',army:'eeeeeeeeeeeeeeee0003',merah:'ffffffffffffffff0004'};
const products=()=>[{id:'p1',nama:'Topi Rimba',supplierId:'s1',revision:REV.p1,hasPicture:true},{id:'p2',nama:'Kaos Polos',supplierId:'s1',revision:REV.p2,hasPicture:true}];
/* names differ from the variants in case and spacing on purpose; Merah is deleted */
const colours=()=>[{id:'w-army',produkId:'p1',nama:'Hijau  Army',urutan:3,hasPicture:true,revision:REV.army},{id:'w-olive',produkId:'p1',nama:' olive',urutan:1,hasPicture:true,revision:REV.olive},{id:'w-hitam',produkId:'p1',nama:'HITAM',urutan:2,hasPicture:true,revision:REV.hitam},{id:'w-merah',produkId:'p1',nama:'Merah',urutan:4,hasPicture:true,revision:REV.merah,deleted:true,deletedBy:'owner'}];
function order(id,extra={}){return {id,revision:'rev-'+id,invoiceId:'inv-1',supplierSnapshot:{id:'s1'},supplierName:'Supplier A',produkId:'p1',productName:'Topi Rimba',tanggalOrder:'2026-10-11',hargaSatuan:1000,status:'dp',totalPaid:1000,events:[],payments:[{id:'dp-'+id,tanggal:'2026-10-11',jumlah:1000,catatan:'DP'}],receipts:[],receivedByItem:{},totalReceived:0,...extra};}
function orders(){
  const mixed=order('o1',{items:[{id:'a',nama:'Olive',jumlah:10},{id:'b',nama:'Hitam L',jumlah:5},{id:'c',nama:'Hijau Army',jumlah:7},{id:'d',nama:'Merah',jumlah:3}],totalQty:25,totalHarga:25000,balance:24000,receivedByItem:{a:10},totalReceived:10,receipts:[{id:'r1',itemId:'a',tanggal:'2026-10-12',jumlah:10,catatan:'Olive datang'}]});
  const black=order('o2',{items:[{id:'e',nama:'Hitam M',jumlah:4},{id:'f',nama:'hitam  L',jumlah:6}],totalQty:10,totalHarga:10000,balance:9000});
  const plain=order('o3',{produkId:'p2',productName:'Kaos Polos',items:[{id:'g',nama:'M',jumlah:6},{id:'h',nama:'L',jumlah:4}],totalQty:10,totalHarga:10000,balance:9000});
  return [mixed,black,plain];
}
function freeze(value){Object.freeze(value);Object.values(value).forEach(v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v))freeze(v);});return value;}
function seeded(list=orders()){const h=harness();h.seed('pembelian',{suppliers:[{id:'s1',nama:'Supplier A'}],products:products(),warna:colours(),orders:list});return h;}

test('invoice detail shows every variant as a chip with its own colour photo, and unmatched names as plain chips',()=>{
  const h=seeded();h.run("commerceInvoiceShow(['o1','o2','o3'])");const sheet=h.run('lastSheet');
  assert.match(sheet,/<span class="cwarna"><span class="thumb xs" data-img="cm\.w-olive" data-ver="cccccccccccccccc">[^<]*<\/span><span>Olive <span class="muted">\(10\)<\/span><\/span><\/span>/);
  assert.match(sheet,/data-img="cm\.w-hitam" data-ver="dddddddddddddddd">[^<]*<\/span><span>Hitam L <span class="muted">\(5\)<\/span>/,'"Hitam L" uses the Hitam colour');
  assert.match(sheet,/data-img="cm\.w-army"[^>]*>[^<]*<\/span><span>Hijau Army <span class="muted">\(7\)<\/span>/,'spacing and case are ignored');
  assert.match(sheet,/<span class="cwarna teks">Merah <span class="muted">\(3\)<\/span><\/span>/,'a deleted colour is not offered');assert.doesNotMatch(sheet,/cm\.w-merah/);
  assert.match(sheet,/<span class="cwarna teks">M <span class="muted">\(6\)<\/span><\/span><span class="cwarna teks">L <span class="muted">\(4\)<\/span><\/span>/,'a product without colours keeps text chips');
  const main=[...sheet.matchAll(/<div class="corder"><div class="item"><span class="thumb" data-img="cm\.([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(main,['p1','w-hitam','p2'],'mixed colours keep the product photo; one shared colour uses that colour photo');
  assert.equal(h.requests.length,0);
});

test('variant names are escaped inside chips and the order detail list shows a photo per variant',()=>{
  const list=orders();list[0].items[3].nama='<img src=x onerror=bad()>';const h=seeded(list);h.run("commerceInvoiceShow(['o1','o2','o3'])");
  const sheet=h.run('lastSheet');assert.match(sheet,/<span class="cwarna teks">&lt;img src=x onerror=bad\(\)&gt; <span class="muted">\(3\)<\/span>/);assert.doesNotMatch(sheet,/<img src=x/);
  const detail=h.run("commerceDetail('pembelian','o1')");
  assert.match(detail,/<span class="thumb l" data-img="cm\.p1"/,'header keeps the product photo for mixed colours');
  for(const [id,name] of [['w-olive','Olive'],['w-hitam','Hitam L'],['w-army','Hijau Army']])assert.match(detail,new RegExp('<div class="item"><span class="thumb" data-img="cm\\.'+id+'" data-ver="[a-f0-9]{16}">[^<]*</span><span class="grow">'+name+'</span><b>'));
  assert.match(detail,/<div class="item"><span class="thumb">&lt;<\/span><span class="grow">&lt;img src=x/,'an unmatched variant gets an empty placeholder, never the product photo');
  assert.match(h.run("commerceDetail('pembelian','o2')"),/<span class="thumb l" data-img="cm\.w-hitam"/);
  const plain=h.run("commerceDetail('pembelian','o3')");assert.match(plain,/<span class="thumb l" data-img="cm\.p2"/);assert.match(plain,/<div class="item"><span class="grow">M<\/span><b>6 pcs<\/b>/,'no colours: list unchanged');
});

test('closed order cards use chips only for products with colours',()=>{
  const h=seeded(),card=id=>h.run("commerceOrderCard(commerceFind('pembelian','orders',"+JSON.stringify(id)+"))");
  const mixed=card('o1');assert.match(mixed,/<span class="cwarna-list"><span class="cwarna"><span class="thumb xs" data-img="cm\.w-olive"/);assert.match(mixed,/<span class="cwarna teks">Merah/);assert.match(mixed,/<button class="item" data-a="commerceOrderDetail" data-id="o1"><span class="thumb" data-img="cm\.p1"/);
  assert.match(card('o2'),/data-id="o2"><span class="thumb" data-img="cm\.w-hitam"/);
  const plain=card('o3');assert.match(plain,/M \(6\), L \(4\)/);assert.doesNotMatch(plain,/cwarna/);
});

test('the supplier model adds a photo key per variant row without changing rows or inputs',()=>{
  const h=seeded(),source=freeze(orders()),before=JSON.stringify(source),stored=JSON.stringify(json(h,"commerceData('pembelian').warna"));
  h.context.input=source;const m=JSON.parse(h.run('JSON.stringify(commerceShareModel(input))'));
  assert.equal(JSON.stringify(source),before);assert.equal(JSON.stringify(json(h,"commerceData('pembelian').warna")),stored);
  assert.deepEqual(m.orders.map(o=>o.fotoBaris),[['w-olive','w-hitam','w-army',''],['w-hitam','w-hitam'],['','']]);
  assert.deepEqual(m.orders.map(o=>o.foto),['p1','w-hitam','p2']);
  assert.deepEqual(m.orders[0].baris[0],{nama:'Olive',jumlah:10,diterima:10,sisa:0,subtotal:10000},'row objects keep their exact keys');
  assert.deepEqual(m.orders.map(o=>o.baris.length),[4,2,2]);
  /* a colour without a picture is not used as a photo */
  h.run("commerceData('pembelian').warna[2].hasPicture=false");const again=JSON.parse(h.run('JSON.stringify(commerceShareModel(input))'));
  assert.deepEqual(again.orders[1].fotoBaris,['','']);assert.equal(again.orders[1].foto,'p1');
});

function photoStubs(h,answer){
  h.run(`var apiCalls=[],loaded=[];function Image(){}Object.defineProperty(Image.prototype,'src',{get:function(){return this._src;},set:function(v){var im=this;im._src=v;loaded.push(v);Promise.resolve().then(function(){im.onload();});}});
  Api.call=function(action,payload){apiCalls.push({action:action,payload:JSON.parse(JSON.stringify(payload))});var images={};payload.items.forEach(function(it){images[it.id]=${JSON.stringify(answer)}+it.id;});return Promise.resolve({images:images});};`);
}
test('supplier photos load the product and every matched colour, from the device first, in chunks of twelve',async()=>{
  const h=seeded();photoStubs(h,'data:image/png;base64,QQ');
  h.run("S.img['cm.w-olive']={ver:'cccccccccccccccc',data:'data:image/png;base64,CACHED'};S.img['cm.p2']={ver:'old-version-0000',data:'data:image/png;base64,STALE'};");
  const result=h.run("var done=null;commerceSharePhotos(commerceData('pembelian').orders).then(function(r){done=r;})");await result;await turn();
  const calls=json(h,'apiCalls');assert.equal(calls.length,1);assert.equal(calls[0].action,'getCommerceImages');
  assert.deepEqual(calls[0].payload.items.map(i=>i.id).sort(),['p1','p2','w-army','w-hitam']);
  assert.deepEqual(calls[0].payload.items.find(i=>i.id==='w-hitam'),{id:'w-hitam',rev:'dddddddddddddddd'});
  assert.deepEqual(json(h,'Object.keys(done.foto).sort()'),['p1','p2','w-army','w-hitam','w-olive']);assert.deepEqual(json(h,'done.kurang'),[],'every needed photo loaded');
  assert.equal(h.run("done.foto['w-olive'].src"),'data:image/png;base64,CACHED');assert.equal(h.run("kv['cm.w-army']"),'eeeeeeeeeeeeeeee|data:image/png;base64,QQw-army');
  assert.ok(!json(h,'loaded').some(s=>/merah/.test(s)),'a deleted colour is never loaded');
  /* fourteen colour variants need two requests of at most twelve */
  const many=Array.from({length:14},(_,i)=>({id:'wm'+i,produkId:'p9',nama:'Warna '+i,urutan:i,hasPicture:true,revision:(i.toString(16)+'0'.repeat(16)).slice(0,16)+'zz'}));
  const k=harness();k.seed('pembelian',{suppliers:[],products:[],warna:many,orders:[order('big',{produkId:'p9',items:many.map((w,i)=>({id:'i'+i,nama:w.nama,jumlah:1}))})]});photoStubs(k,'data:image/png;base64,RR');
  await k.run("commerceSharePhotos(commerceData('pembelian').orders)");
  assert.deepEqual(json(k,'apiCalls.map(function(c){return c.payload.items.length;})'),[12,2]);
});
test('1.5.77b: a slow supplier-photo answer for the revision it started with never pushes out a newer photo the screen already keeps',async()=>{
  const h=seeded(),NEW='9999999999999999',LAMA='data:image/png;base64,LAMA',BARU='data:image/png;base64,BARU';
  h.run(`var pending=[];function Image(){}Object.defineProperty(Image.prototype,'src',{get:function(){return this._src;},set:function(v){var im=this;im._src=v;Promise.resolve().then(function(){im.onload();});}});
  Api.call=function(action,payload){return new Promise(function(ok){pending.push({payload:JSON.parse(JSON.stringify(payload)),ok:ok});});};`);
  h.run("var done=null;commerceSharePhotos([commerceFind('pembelian','orders','o2')]).then(function(r){done=r;})");await turn();
  assert.ok(json(h,'pending[0].payload.items').some(i=>i.id==='w-hitam'&&i.rev==='dddddddddddddddd'));
  /* meanwhile another device changed Hitam; the page drew the new revision and its photo was kept */
  h.run(`fotoTerbaru['cm.w-hitam']='${NEW}';fotoSimpan('cm.w-hitam','${NEW}','${BARU}');`);
  h.run(`pending[0].ok({images:{p1:'data:image/png;base64,P1','w-hitam':'${LAMA}'}})`);for(let i=0;i<4;i++)await turn();
  assert.equal(h.run("done.foto['w-hitam'].src"),LAMA,'the supplier picture uses the photo of the revision it asked for');
  assert.deepEqual(json(h,"S.img['cm.w-hitam']"),{ver:NEW,data:BARU},'the newer photo stays kept');assert.equal(h.run("kv['cm.w-hitam']"),NEW+'|'+BARU);
  assert.equal(h.run("fotoData('cm.w-hitam','dddddddddddddddd')"),LAMA,'the older revision is still known for elements drawn with it');
  /* the list still holds the older revision: a second picture reuses the photo kept for it, with no new request */
  h.run("var again=null;commerceSharePhotos([commerceFind('pembelian','orders','o2')]).then(function(r){again=r;})");await turn();
  assert.equal(h.run('pending.length'),1,'nothing is asked again');for(let i=0;i<4;i++)await turn();
  assert.equal(h.run("again.foto['w-hitam'].src"),LAMA);
});

function shareStubs(h){
  h.run("var URL={createObjectURL:function(b){return 'blob:'+b.id;},revokeObjectURL:function(){}},blobNo=0;commerceSharePhotos=function(){return Promise.resolve({foto:{},kurang:[]});};commerceShareDraw=function(){return {toBlob:function(done){done({id:'b'+(++blobNo)});}};};");
}
test('an open supplier image becomes stale when a product or colour photo it uses changes',async()=>{
  for(const change of ["commerceData('pembelian').warna[1].revision='9999999999999999cccc'","commerceData('pembelian').products[0].revision='1234567812345678abcd'","commerceData('pembelian').warna.push({id:'w-merah-2',produkId:'p1',nama:'Merah',hasPicture:true,revision:'abababababababab0000'})","commerceData('pembelian').warna[3].deleted=false","commerceData('pembelian').warna[2].nama='Hitam Pekat'"]){
    const h=seeded();shareStubs(h);h.run("commerceShareShow(['o1','o2','o3'],false)");await turn();
    assert.equal(h.run('S.share.url'),'blob:b1',change);assert.equal(h.run('commerceShareCurrent(S.share)'),true,change);
    h.run(change);assert.equal(h.run('commerceShareCurrent(S.share)'),false,change);assert.equal(h.run('S.share.url'),'',change);assert.match(h.run('S.share.gagal'),/Foto produk atau warna berubah/,change);
  }
  const h=seeded();shareStubs(h);h.run("commerceShareShow(['o1','o2','o3'],false)");await turn();
  h.run("commerceData('pembelian').warna.push({id:'other',produkId:'p2-other',nama:'Olive',hasPicture:true,revision:'0000000000000000'});commerceData('pembelian').suppliers[0].kontak='baru';");
  assert.equal(h.run('commerceShareCurrent(S.share)'),true,'colours of another product and other records do not matter');
  h.run("commerceData('pembelian').warna[0].revision='7777777777777777eeee';A.commerceShareSave()");assert.match(json(h,'messages').at(-1).text,/Foto produk atau warna berubah/);
});

/* ---------- canvas and print, with colour records in the page data ---------- */
function drawHarness(){
  const canvases=[];
  const document={createElement(type){assert.equal(type,'canvas');const canvas={width:300,height:150,texts:[],rects:[],images:[],scale:1};const ctx={font:'',textAlign:'left',fillStyle:'',imageSmoothingEnabled:false,imageSmoothingQuality:'low',measureText(s){return {width:String(s).length*(parseFloat(this.font.match(/(\d+)px/)?.[1])||12)*.52};},scale(x,y){assert.equal(x,y);canvas.scale=x;},fillText(text,x,y){canvas.texts.push({text,x:x*canvas.scale,y:y*canvas.scale,font:this.font,align:this.textAlign,color:this.fillStyle});},fillRect(x,y,w,h){canvas.rects.push({x:x*canvas.scale,y:y*canvas.scale,w:w*canvas.scale,h:h*canvas.scale,color:this.fillStyle});},setLineDash(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},save(){},rect(){},clip(){},drawImage(im,x,y,w,h){canvas.images.push({id:im.id,x:x*canvas.scale,y:y*canvas.scale,w:w*canvas.scale,h:h*canvas.scale,smooth:this.imageSmoothingEnabled,quality:this.imageSmoothingQuality});},restore(){}};canvas.getContext=()=>ctx;canvases.push(canvas);return canvas;}};
  const context=vm.createContext({console,document});
  vm.runInContext(`var A={},C={},R={},VIEWS={},S={token:'t',state:{settings:{kopSlip:'Soldier Apparel'},me:{id:'owner',divisi:'owner'}},f:{},sub:{},img:{}},IMG_TOKO='cm.',Api={mode:function(){return 'gas';}};function todayYmd(){return '2026-10-17';}function tglSlip(v){return v;}function me(){return S.state.me;}function isAdmin(){return true;}`,context);
  vm.runInContext(ui,context);
  vm.runInContext(`commerceEntry('pembelian').data={suppliers:[],products:[],orders:[],warna:${JSON.stringify(colours())}};commerceFind=function(m,k,id){return k==='suppliers'?{id:'sup',nama:'Supplier Contoh',kontak:'0800',alamat:'Bandung'}:null;};commerceOrderSupplierId=function(){return 'sup';};commerceInvoiceLabel=function(o){return o.invoiceId||'INV';};`,context);
  const run=code=>vm.runInContext(code,context);
  const model=list=>JSON.parse(run('JSON.stringify(commerceShareModel('+JSON.stringify(list)+'))'));
  const draw=(m,photos)=>{context.model=m;context.photos=photos;return run('commerceShareDraw(model,photos)');};
  const print=(m,photos)=>{context.model=m;context.photos=photos;return run('commerceSharePrintHtml(model,photos)');};
  return {run,model,draw,print,canvases};
}
const image=(id,w=800,h=600)=>({id,naturalWidth:w,naturalHeight:h});
const allPhotos=()=>({p1:image('p1'),p2:image('p2',600,900),'w-olive':image('w-olive'),'w-hitam':image('w-hitam',500,500),'w-army':image('w-army',600,800)});

test('the supplier image draws each coloured variant photo in its own row and column, whole and smooth',()=>{
  const h=drawHarness(),m=h.model(orders()),before=JSON.stringify(m),c=h.draw(m,allPhotos());
  assert.equal(JSON.stringify(m),before,'drawing never changes the model');
  assert.equal(c.scale,2,'a typical three-model invoice keeps full sharpness');assert.equal(c.width,2080);
  assert.deepEqual(c.images.map(i=>i.id),['p1','w-olive','w-hitam','w-army','w-hitam','w-hitam','w-hitam','p2'],'main photo, then one photo per coloured variant; Merah and the plain product have none');
  assert.ok(c.images.every(i=>i.smooth===true&&i.quality==='high'),'high quality smoothing');
  const columns=[[38,498],[542,1002]].map(([a,b])=>[a*c.scale,b*c.scale]);
  for(const i of c.images)assert.ok(columns.some(([a,b])=>i.x>=a-.01&&i.x+i.w<=b+.01),'image stays inside its card column: '+i.id);
  const main=c.images[0],rowPhotos=c.images.slice(1,4),third=c.images[7];
  assert.ok(main.w/c.scale>=90&&main.w/c.scale<=96,'main photo about 96 px');assert.ok(Math.abs(main.w/main.h-800/600)<.01,'contain keeps the whole photo');
  assert.ok(Math.abs(third.h/c.scale-92)<.01&&third.w<third.h,'a tall photo is fitted by its height, not cropped');
  for(const p of rowPhotos)assert.ok(Math.max(p.w,p.h)/c.scale>=38&&Math.max(p.w,p.h)/c.scale<=44,'variant photo about 44 px: '+p.id);
  const text=t=>c.texts.find(x=>x.text===t);
  for(const [name,photo] of [['Olive',rowPhotos[0]],['Hitam L',rowPhotos[1]],['Hijau Army',rowPhotos[2]]]){const t=text(name);assert.ok(t,name);assert.ok(t.x>photo.x+photo.w,'name is right of its photo: '+name);assert.ok(t.y>photo.y&&t.y<photo.y+photo.h+6*c.scale,'name sits beside its photo: '+name);}
  assert.equal(text('Merah').x,text('Olive').x,'an unmatched variant stays aligned with the coloured rows');
  assert.equal(text('M').x,(38+8)*c.scale,'the third model (left column, no colour photos) keeps the name at the column edge');
  const innerLeft=38*c.scale,innerRight=498*c.scale,rightStart=542*c.scale,rightEnd=1002*c.scale,first=text('1. Topi Rimba'),grand=c.texts.find(t=>t.text.startsWith('GRAND TOTAL'));
  for(const t of c.texts.filter(t=>t.y>=first.y&&t.y<grand.y)){
    const size=Number(t.font.match(/(\d+)px/)[1]),w=t.text.length*size*.52*c.scale,lo=t.align==='right'?t.x-w:t.align==='center'?t.x-w/2:t.x,hi=t.align==='right'?t.x:t.align==='center'?t.x+w/2:t.x+w;
    assert.ok((lo>=innerLeft-.01&&hi<=innerRight+.01)||(lo>=rightStart-.01&&hi<=rightEnd+.01),'text fits its column: '+t.text);
  }
});

test('the supplier image is light, high contrast and uses readable type',()=>{
  const h=drawHarness(),c=h.draw(h.model(orders()),allPhotos());
  assert.deepEqual(c.rects[0],{x:0,y:0,w:c.width,h:c.height,color:'#ffffff'},'white background');
  const ink=new Set(['#111827','#4b5563','#4d5b2a','#15803d','#b91c1c','#b45309']);
  for(const t of c.texts){assert.ok(ink.has(t.color),'dark readable colour: '+t.text+' '+t.color);assert.ok(Number(t.font.match(/(\d+)px/)[1])>=13,'at least 13 px: '+t.text);assert.match(t.font,/"Segoe UI", Roboto, Arial, sans-serif/);}
  assert.ok(!c.rects.some(r=>/^#(1a1d23|23272e|20242a|173c36)$/i.test(r.color)),'no dark panels left');
  assert.match(c.texts.find(t=>t.text==='1. Topi Rimba').font,/^bold (1[6-9]|20)px/);assert.equal(c.texts.find(t=>t.text==='1. Topi Rimba').color,'#111827');
  const badge=c.texts.find(t=>t.text==='DP / BELUM LUNAS');assert.equal(badge.color,'#b45309');assert.match(badge.font,/bold 21px/);
  assert.ok(c.rects.some(r=>r.color==='#fef3c7'),'DP badge sits on an amber tint');
  const unpaid=h.draw(h.model([order('u',{items:[{id:'a',nama:'Olive',jumlah:1}],totalQty:1,totalHarga:1000,totalPaid:0,balance:1000,payments:[]})]),{});
  assert.equal(unpaid.texts.find(t=>t.text==='BELUM DIBAYAR').color,'#b91c1c');assert.ok(unpaid.rects.some(r=>r.color==='#fee2e2'));
  const paid=h.draw(h.model([order('l',{items:[{id:'a',nama:'Olive',jumlah:1}],totalQty:1,totalHarga:1000,totalPaid:1000,balance:0})]),{});
  assert.equal(paid.texts.find(t=>t.text==='LUNAS').color,'#15803d');assert.ok(paid.rects.some(r=>r.color==='#dcfce7'));
});

test('missing or unusable photos fall back to the product photo or an honest empty tile',()=>{
  const h=drawHarness(),m=h.model(orders());
  const onlyProducts=h.draw(m,{p1:image('p1'),p2:image('p2')});assert.deepEqual(onlyProducts.images.map(i=>i.id),['p1','p1','p2'],'a colour photo that did not load falls back to the product photo for the main tile');
  assert.equal(onlyProducts.texts.find(t=>t.text==='Olive').x,(38+8)*onlyProducts.scale,'no colour photo loaded: names keep the column edge');
  const none=h.draw(m,{});assert.equal(none.images.length,0);assert.equal(none.texts.filter(t=>t.text==='Tanpa foto').length,3);
  const broken=h.draw(m,{p1:{id:'p1'},'w-olive':{id:'w-olive',naturalWidth:0,naturalHeight:0}});assert.equal(broken.images.length,0,'an image without a size is skipped');
});

test('A4 print shows colour photos only in rows that have one and keeps other rows unchanged',()=>{
  const h=drawHarness(),m=freeze(h.model(orders())),snapshot=JSON.stringify(m);
  const photos={p1:{src:'data:image/png;base64,PRODUK'},p2:{src:'data:image/png;base64,KAOS'},'w-olive':{src:'data:image/png;base64,OLIVE'},'w-hitam':{currentSrc:'https://example.test/hitam.png'},'w-army':{src:'javascript:alert(1)'}};
  const doc=h.print(m,photos);assert.equal(JSON.stringify(m),snapshot);
  assert.match(doc,/<td><span class="supplier-color"><img class="supplier-color-photo" src="data:image\/png;base64,OLIVE" alt="Olive"><span>Olive<\/span><\/span><\/td><td>10<\/td><td>10<\/td><td>0<\/td><td>Rp 10\.000<\/td>/);
  assert.match(doc,/<img class="supplier-color-photo" src="https:\/\/example\.test\/hitam\.png" alt="Hitam L">/);
  assert.match(doc,/<td>Hijau Army<\/td><td>7<\/td>/,'an unsafe colour photo never enters the document');assert.ok(!doc.includes('javascript:'));
  assert.match(doc,/<td>Merah<\/td><td>3<\/td><td>0<\/td><td>3<\/td><td>Rp 3\.000<\/td>/);assert.match(doc,/<td>M<\/td><td>6<\/td>/);
  assert.match(doc,/<img class="supplier-photo" src="https:\/\/example\.test\/hitam\.png" alt="Topi Rimba">/,'one shared colour is the main photo');
  assert.equal((doc.match(/<img class="supplier-photo" src="data:image\/png;base64,PRODUK"/g)||[]).length,1);assert.equal((doc.match(/<img class="supplier-photo" src="data:image\/png;base64,KAOS"/g)||[]).length,1);
  assert.equal((doc.match(/<table class="supplier-variants supplier-colors"><colgroup><col style="width:41%">/g)||[]).length,2,'wider, centred name column only for models with colour photos');
  assert.equal((doc.match(/<table class="supplier-variants"><colgroup><col style="width:29%">/g)||[]).length,1,'a model without colour photos keeps its table as before');
  assert.doesNotMatch(doc,/overflow\s*:\s*hidden|line-clamp|max-height|height\s*:\s*\d+mm[^}]*supplier-card/);
  assert.match(h.print(m,{...photos,'w-hitam':undefined}),/<img class="supplier-photo" src="data:image\/png;base64,PRODUK"[\s\S]*<img class="supplier-photo" src="data:image\/png;base64,PRODUK"/,'a missing colour photo falls back to the product photo');
});
