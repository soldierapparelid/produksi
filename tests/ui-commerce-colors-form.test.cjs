'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
// Reuse the commerce UI fixture without registering its unrelated tests.
const fixtureSource=fs.readFileSync(path.join(__dirname,'ui-commerce.test.cjs'),'utf8');
const fixtureContext=vm.createContext({require,__dirname,console,setTimeout,clearTimeout,setImmediate});
vm.runInContext(fixtureSource.slice(0,fixtureSource.indexOf('\ntest('))+'\nglobalThis.fixture=harness;globalThis.pageReply=reply;',fixtureContext);
const harness=fixtureContext.fixture,reply=fixtureContext.pageReply;
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const turn=()=>new Promise(r=>setImmediate(r));

const product={id:'p1',nama:'Topi Rimba',supplierId:'s1',revision:'abcdef0123456789ffff',hasPicture:true,harga:25000};
const plain={id:'p2',nama:'Topi Polos',supplierId:'s1',revision:'p2rev',harga:20000};
const olive={id:'w-olive',produkId:'p1',nama:'Olive',urutan:0,hasPicture:true,revision:'aaaaaaaa11111111xxxx'};
const hitam={id:'w-hitam',produkId:'p1',nama:'Hitam',urutan:1,hasPicture:true,revision:'bbbbbbbb22222222xxxx'};
const merah={id:'w-merah',produkId:'p1',nama:'Merah',urutan:2,hasPicture:true,revision:'cccccccc33333333xxxx',deleted:true,deletedBy:'owner',deletedFromRevision:'old'};
const page=(over={})=>({suppliers:[{id:'s1',nama:'Supplier A'}],products:[product,plain],orders:[],warna:[hitam,olive,merah],...over});

/* A small stand-in for stacked sheets: every openSheet makes a new form node on top, dropForm removes it,
   and $/$$ answer from per-node maps before falling back to the shared fixture. */
const DOM=`
var sheets=[];
function fakeForm(markup){return {markup:markup,values:{},rows:[],note:{hidden:true,innerHTML:''},fields:[],sheet:{buttons:[]},nodes:{},lists:{},getAttribute:function(k){return k==='data-module'?'pembelian':null;},hasAttribute:function(){return false;},setAttribute:function(){},closest:function(){return this.sheet;}};}
function hiddenValues(markup){var v={};markup.replace(/<input name="(id|revision)" value="([^"]*)">/g,function(_,k,x){v[k]=x;});return v;}
openSheet=function(fn){lastSheet=fn();var f=fakeForm(lastSheet);f.values=hiddenValues(lastSheet);sheets.push({node:{forms:[f]}});currentForm=f;};
topForm=function(){var s=sheets[sheets.length-1];return s?s.node.forms[0]:null;};
dropForm=function(f){drops++;sheets=sheets.filter(function(s){return s.node.forms[0]!==f;});currentForm=topForm();};
var base$=$,base$$=$$;
$=function(s,f){if(f&&f.nodes&&Object.prototype.hasOwnProperty.call(f.nodes,s))return f.nodes[s];return base$(s,f);};
$$=function(s,f){if(s==='[data-form]'&&f&&f.forms)return f.forms;if(f&&f.lists&&Object.prototype.hasOwnProperty.call(f.lists,s))return f.lists[s];return base$$(s,f);};
function box(attrs){return {attrs:attrs||{},innerHTML:'',getAttribute:function(k){return Object.prototype.hasOwnProperty.call(this.attrs,k)?this.attrs[k]:null;}};}
function fileToThumb(file){return file.fail?Promise.reject(new Error('Gambar tidak terbaca.')):Promise.resolve('data:image/jpeg;base64,'+file.name);}
function fakeLine(id,nama,qty){var l={id:id,values:{lineName:nama,lineQty:qty},nodes:{},getAttribute:function(k){return k==='data-id'?id:null;}};
  l.nodes['[name="lineName"]']={get value(){return l.values.lineName;},set value(v){l.values.lineName=v;},focus:function(){l.nameFocused=true;}};l.nodes['[name="lineQty"]']={focus:function(){l.focused=true;}};l.nodes['details']={open:false};return l;}
function linesBox(owner){return {insertAdjacentHTML:function(at,markup){var id=markup.match(/data-commerce-line data-id="([^"]+)"/)[1],name=markup.match(/name="lineName" value="([^"]*)"/)[1],qty=markup.match(/name="lineQty" value="([^"]*)"/)[1];owner.lines.push(fakeLine(id,name,qty));owner.added.push(markup);}};}
function orderForm(produkId,lines,original){var f=fakeForm('');f.values={produkId:produkId,hargaSatuan:'25000'};f.lines=lines.map(function(l){return fakeLine(l[0],l[1],l[2]);});f.added=[];f._commerceBatch=false;f._commerceOrderChips=true;f._commerceOriginal=original||{};f._commerceScope=commerceScope();
  f.chips=box();f.nodes['[data-commerce-color-chips]']=f.chips;f.nodes['[data-commerce-lines]']=linesBox(f);f.lists['[data-commerce-line]']=f.lines;return f;}
function batchModel(produkId,lines){var m={values:{produkId:produkId},nodes:{},lists:{},added:[],getAttribute:function(){return 'model-'+produkId;}};m.lines=lines.map(function(l){return fakeLine(l[0],l[1],l[2]);});m.chips=box();m.nodes['[data-commerce-color-chips]']=m.chips;m.nodes['[data-commerce-lines]']=linesBox(m);m.lists['[data-commerce-line]']=m.lines;return m;}
function batchForm(models){var f=fakeForm('');f.values={supplierPick:'s1'};f.models=models;f._commerceBatch=true;f._commerceScope=commerceScope();f.lists['[data-commerce-model]']=models;Object.defineProperty(f.lists,'[data-commerce-line]',{enumerable:true,get:function(){return models.flatMap(function(m){return m.lines;});}});return f;}
function chip(f,nama,model){return {getAttribute:function(k){return k==='data-nama'?nama:null;},closest:function(s){return s==='[data-form]'?f:s==='[data-commerce-model]'?model||null:null;}};}
/* the button with this data-a, taken from painted markup, as the element a tap inside that form would deliver */
function buttonFrom(markup,action,f,model){var tag=(markup.match(new RegExp('<button[^>]*data-a="'+action+'"[^>]*>'))||[])[0];if(!tag)throw new Error('no '+action+' button in '+markup);var attrs={};tag.replace(/([\\w-]+)="([^"]*)"/g,function(_,k,v){attrs[k]=v.replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#39;/g,"'").replace(/&amp;/g,'&');});
  return {attrs:attrs,getAttribute:function(k){return Object.prototype.hasOwnProperty.call(attrs,k)?attrs[k]:null;},closest:function(s){return s==='[data-form]'?f:s==='[data-commerce-model]'?model||null:null;}};}
/* an order or invoice form opened as the first sheet, like A.commerceOrderOpen does */
function openAsSheet(f){sheets.push({node:{forms:[f]}});currentForm=f;return f;}
`;
function setup(data=page(),role='owner'){const h=harness();h.run(DOM+'S.state.me.divisi='+JSON.stringify(role)+';');h.seed('pembelian',data);return h;}
const el=(attrs,form='currentForm')=>`{getAttribute:function(k){return ${JSON.stringify(attrs)}[k]===undefined?null:${JSON.stringify(attrs)}[k];},closest:function(s){return s==='[data-form]'?${form}:null;}}`;
function openProduct(h,id='p1'){h.run(`A.commerceMasterOpen(${el({'data-kind':'products','data-id':id})});var productForm=currentForm;productForm.colors=box({'data-produk':${JSON.stringify(id)}});productForm.lists['[data-commerce-colors]']=[productForm.colors];`);}
function openColor(h,attrs,from){h.run(`A.commerceColorOpen(${from||el(attrs,'productForm')});var colorForm=currentForm;colorForm.status={textContent:''};colorForm.preview={innerHTML:''};colorForm.nodes['[data-commerce-color-status]']=colorForm.status;colorForm.nodes['[data-commerce-color-preview]']=colorForm.preview;`);}
async function pickPhoto(h,name='QUJD'){h.run(`C.commerceColorImage({files:[{type:'image/jpeg',name:${JSON.stringify(name)}}],closest:function(){return colorForm;}})`);await turn();}
const payload=(h,i)=>JSON.parse(JSON.stringify(h.requests[i].payload));
const J=(h,code)=>JSON.parse(h.run('JSON.stringify('+code+')'));
const lastMessage=h=>h.json('messages').at(-1).text;

test('product form lists each colour photo between the product photo and Status, with change, delete and add buttons',()=>{
 const h=setup();openProduct(h);const form=h.run('lastSheet');
 assert.ok(form.indexOf('data-c="commerceProductImage"')<form.indexOf('Foto per warna'),'after the product photo');assert.ok(form.indexOf('Foto per warna')<form.indexOf('name="aktif"'),'before Status');
 assert.match(form,/data-commerce-colors data-produk="p1"/);
 assert.match(form,/<span class="thumb" data-img="cm\.w-olive" data-ver="aaaaaaaa11111111">O<\/span><span class="grow"><b>Olive<\/b>/);assert.match(form,/data-img="cm\.w-hitam" data-ver="bbbbbbbb22222222"/);
 assert.ok(form.indexOf('Olive')<form.indexOf('Hitam'),'sorted by urutan');assert.doesNotMatch(form,/Merah|w-merah/,'deleted colour is hidden');
 for(const id of ['w-olive','w-hitam']){assert.match(form,new RegExp('data-a="commerceColorOpen" data-id="'+id+'">Ganti'));assert.match(form,new RegExp('data-a="commerceColorDelete" data-id="'+id+'">Hapus'));}
 assert.match(form,/data-a="commerceColorOpen" data-produk="p1">Tambah warna/);assert.equal(h.requests.length,0);
 assert.match(form,/Varian order yang namanya sama dengan warna memakai foto warna itu, juga bila diikuti ukuran \(misalnya Olive L, Olive XL\)\./);
 const admin=setup(page(),'admin');openProduct(admin);assert.match(admin.run('lastSheet'),/data-a="commerceColorOpen" data-produk="p1">Tambah warna/,'admins manage colours too');assert.doesNotMatch(admin.run('lastSheet'),/commerceProductDelete/);
});

test('empty, new and deleted products explain the next step and offer no colour buttons where they cannot work',()=>{
 const h=setup();openProduct(h,'p2');assert.match(h.run('lastSheet'),/Belum ada foto warna\. Tambahkan foto tiap warna, misalnya Olive, Hitam, Hijau Army\./);assert.match(h.run('lastSheet'),/data-a="commerceColorOpen" data-produk="p2">Tambah warna/);
 h.run(`A.commerceMasterOpen(${el({'data-kind':'products'})})`);const fresh=h.run('lastSheet');assert.match(fresh,/Simpan produk dulu, lalu tambahkan foto tiap warna\./);assert.doesNotMatch(fresh,/data-commerce-colors|commerceColorOpen/);
 h.run("var asal=fakeForm('');asal.values={supplierPick:'s1'};asal._commerceBatch=true;A.commerceMasterOpen({getAttribute:function(k){return k==='data-kind'?'products':null;},closest:function(s){return s==='[data-commerce-order]'||s==='[data-form]'?asal:null;}})");
 const fromOrder=h.run('lastSheet');assert.match(fromOrder,/Simpan produk dulu\. Sesudah itu, tambahkan foto tiap warna lewat tombol <b>Tambah foto warna<\/b> di bawah pilihan produk pada order ini\./,'a product made inside an order form points to the chip-box button');assert.doesNotMatch(fromOrder,/lalu tambahkan foto tiap warna|data-commerce-colors|commerceColorOpen/);
 h.run("commerceData('pembelian').products.push({id:'gone',nama:'Lama',supplierId:'s1',deleted:true});commerceData('pembelian').warna.push({id:'w-gone',produkId:'gone',nama:'Biru',hasPicture:true,revision:'dddddddd44444444'});");
 const gone=h.run("commerceColorListHtml('gone')");assert.match(gone,/Biru/);assert.doesNotMatch(gone,/commerceColorOpen|commerceColorDelete/);assert.match(gone,/Produk sudah dihapus/);
 h.run("commerceData('pembelian').warna.push({id:'w-xss',produkId:'p2',nama:'<img src=x onerror=bad>',hasPicture:true,revision:'eeeeeeee55555555'});");const escaped=h.run("commerceColorListHtml('p2')");assert.match(escaped,/&lt;img src=x/);assert.doesNotMatch(escaped,/<img src=x/);
});

test('a new colour needs a name, a unique name and a photo; the save sends one colour record with its photo and position',async()=>{
 const h=setup();openProduct(h);openColor(h,{'data-produk':'p1'});const form=h.run('lastSheet');
 assert.match(form,/Tambah foto warna/);assert.match(form,/name="nama" value="" maxlength="60" required/);assert.match(form,/Nama warna dipakai untuk mencocokkan varian order, misalnya Olive\./);assert.match(form,/type="file" accept="image\/\*" data-c="commerceColorImage"/);assert.match(form,/data-commerce-color-preview/);assert.match(form,/data-commerce-color-status/);
 const id=h.run('colorForm.values.id');assert.ok(id);assert.equal(h.run('colorForm.values.revision'),'');
 for(const [nama,message] of [['   ',/Isi nama warna/],[' olive ',/sudah ada pada produk ini/],['HITAM',/sudah ada/],['Hijau Army',/Pilih foto warna/]]){h.run(`colorForm.values.nama=${JSON.stringify(nama)};A.commerceColorSave(null)`);assert.match(lastMessage(h),message,nama);}
 assert.equal(h.requests.length,0);
 h.run("colorForm._commerceColorImageLoading=true;A.commerceColorSave(null)");assert.match(lastMessage(h),/Tunggu foto selesai/);h.run('colorForm._commerceColorImageLoading=false');
 await pickPhoto(h);assert.equal(h.run('colorForm.status.textContent'),'Foto baru siap disimpan.');assert.match(h.run('colorForm.preview.innerHTML'),/background-image:url\(&quot;data:image\/jpeg;base64,QUJD&quot;\)/);
 h.run("colorForm.values.nama='  Hijau   Army ';");const saving=h.run('A.commerceColorSave(null)');h.run('A.commerceColorSave(null)');assert.equal(h.requests.length,1,'one request while sending');
 assert.equal(h.requests[0].action,'saveCommerceColor');assert.deepEqual(payload(h,0),{record:{id,produkId:'p1',nama:'Hijau Army',urutan:2,gambar:'data:image/jpeg;base64,QUJD'},withState:true});
 const saved={id,produkId:'p1',nama:'Hijau Army',urutan:2,hasPicture:true,revision:'ffffffff66666666zzzz'};
 h.requests[0].resolve({record:saved,commerce:reply('pembelian',page({warna:[hitam,olive,merah,saved]}),11)});await saving;
 assert.deepEqual(J(h,`S.img['cm.${id}']`),{ver:'ffffffff66666666',data:'data:image/jpeg;base64,QUJD'},'photo known under its new revision');assert.equal(h.run(`kv['cm.${id}']`),'ffffffff66666666|data:image/jpeg;base64,QUJD');
 assert.equal(h.run('drops'),1);assert.equal(h.run('currentForm===productForm'),true,'the product form stays open');assert.match(h.run('productForm.colors.innerHTML'),new RegExp('data-img="cm\\.'+id+'" data-ver="ffffffff66666666"[\\s\\S]*Hijau Army'));assert.match(lastMessage(h),/Catatan tersimpan/);assert.equal(h.requests.length,1);
});

test('editing a colour keeps its photo and position unless a new file is chosen, and refuses a name used by another colour',async()=>{
 const h=setup();h.run("S.img['cm.w-olive']={ver:'aaaaaaaa11111111',data:'data:image/png;base64,OLD'};");openProduct(h);openColor(h,{'data-id':'w-olive'});
 const form=h.run('lastSheet');assert.match(form,/Ganti foto warna/);assert.match(form,/name="nama" value="Olive"/);assert.match(form,/data-img="cm\.w-olive"/);assert.match(form,/Foto lama tetap tersimpan/);assert.deepEqual(J(h,'colorForm.values'),{id:'w-olive',revision:'aaaaaaaa11111111xxxx'});
 h.run("colorForm.values.nama='hitam';A.commerceColorSave(null)");assert.match(lastMessage(h),/sudah ada/);assert.equal(h.requests.length,0);
 h.run("colorForm.values.nama='Olive Tua';");const saving=h.run('A.commerceColorSave(null)');
 assert.deepEqual(payload(h,0),{record:{id:'w-olive',produkId:'p1',nama:'Olive Tua',urutan:0},expectedRevision:'aaaaaaaa11111111xxxx',withState:true},'no photo means keep the old one');
 const saved={...olive,nama:'Olive Tua',revision:'1234567890abcdefzzzz'};h.requests[0].resolve({record:saved,commerce:reply('pembelian',page({warna:[hitam,saved,merah]}),11)});await saving;
 assert.deepEqual(J(h,"S.img['cm.w-olive']"),{ver:'1234567890abcdef',data:'data:image/png;base64,OLD'});assert.match(h.run('productForm.colors.innerHTML'),/Olive Tua/);
 const again=setup();openProduct(again);openColor(again,{'data-id':'w-hitam'});await pickPhoto(again,'TkVX');again.run('colorForm.values.nama="Hitam"');again.run('A.commerceColorSave(null)');assert.equal(payload(again,0).record.gambar,'data:image/jpeg;base64,TkVX');assert.equal(payload(again,0).record.urutan,1);
});

test('photo preparation ignores stale files, recovers from failures and a cancelled choice',async()=>{
 const h=setup();openProduct(h);openColor(h,{'data-produk':'p1'});
 h.run("C.commerceColorImage({files:[{type:'image/jpeg',name:'A',fail:true}],closest:function(){return colorForm;}})");await turn();assert.equal(h.run('colorForm._commerceColorImageLoading'),false);assert.match(h.run('colorForm.status.textContent'),/tidak terbaca/);assert.equal(h.run('colorForm._commerceColorImage'),null);
 h.run("C.commerceColorImage({files:[{type:'image/jpeg',name:'OLD'}],closest:function(){return colorForm;}});C.commerceColorImage({files:[],closest:function(){return colorForm;}})");await turn();
 assert.equal(h.run('colorForm._commerceColorImageLoading'),false,'a cancelled choice never blocks saving');assert.equal(h.run('colorForm._commerceColorImage'),null,'the superseded file is ignored');
 h.run("C.commerceColorImage({files:[{type:'image/jpeg',name:'ONE'}],closest:function(){return colorForm;}});C.commerceColorImage({files:[{type:'image/jpeg',name:'TWO'}],closest:function(){return colorForm;}})");await turn();assert.equal(h.run('colorForm._commerceColorImage'),'data:image/jpeg;base64,TWO');
});

test('a product with 24 colours cannot open or save another one, and deleted colours or products are refused',()=>{
 const many=Array.from({length:24},(_,i)=>({id:'w'+i,produkId:'p1',nama:'Warna '+i,urutan:i,hasPicture:true,revision:'0000000000000000'+i}));
 const h=setup(page({warna:many}));openProduct(h);assert.doesNotMatch(h.run('lastSheet'),/data-produk="p1">Tambah warna/);assert.match(h.run('lastSheet'),/Sudah 24 warna/);
 h.run(`var before=sheets.length;A.commerceColorOpen(${el({'data-produk':'p1'},'productForm')})`);assert.match(lastMessage(h),/Maksimal 24/);assert.equal(h.run('sheets.length===before'),true);
 h.run("commerceData('pembelian').warna=[];");openColor(h,{'data-produk':'p1'});h.run("commerceData('pembelian').warna="+JSON.stringify(many)+";colorForm._commerceColorImage='data:image/jpeg;base64,AAAA';colorForm.values.nama='Baru';A.commerceColorSave(null)");assert.match(lastMessage(h),/Maksimal 24/);assert.equal(h.requests.length,0);
 const x=setup();openProduct(x);x.run(`var before=sheets.length;A.commerceColorOpen(${el({'data-id':'w-merah'},'productForm')})`);assert.match(lastMessage(x),/sudah dihapus/);assert.equal(x.run('sheets.length===before'),true);
 openColor(x,{'data-id':'w-hitam'});x.run("commerceFind('pembelian','products','p1').deleted=true;colorForm.values.nama='Hitam';A.commerceColorSave(null)");assert.match(lastMessage(x),/Produk sudah dihapus/);assert.equal(x.requests.length,0);
 x.run("productForm._commerceLocked=true;var before2=sheets.length;A.commerceColorOpen("+el({'data-produk':'p2'},'productForm')+");A.commerceColorDelete("+el({'data-id':'w-olive'},'productForm')+")");assert.equal(x.run('sheets.length===before2'),true,'a locked product form opens nothing');
});

test('deleting a colour asks first, sends one tombstone request and repaints the product form below',async()=>{
 const h=setup();openProduct(h);h.run(`A.commerceColorDelete(${el({'data-id':'w-olive'},'productForm')});var deleteForm=currentForm;`);
 assert.match(h.run('lastSheet'),/Hapus foto warna <b>Olive<\/b>\?/);assert.match(h.run('lastSheet'),/Order lama tetap tersimpan; varian dengan nama ini kembali memakai foto produk\./);assert.equal(h.requests.length,0);
 h.run('dropForm(deleteForm)');assert.equal(h.run('currentForm===productForm'),true);assert.equal(h.requests.length,0,'cancel sends nothing');
 h.run(`A.commerceColorDelete(${el({'data-id':'w-olive'},'productForm')})`);const saving=h.run('A.commerceColorDeleteSave(null)');h.run('A.commerceColorDeleteSave(null)');
 assert.equal(h.requests.length,1);assert.equal(h.requests[0].action,'deleteCommerceColor');assert.deepEqual(payload(h,0),{id:'w-olive',expectedRevision:'aaaaaaaa11111111xxxx',withState:true});
 const removed={...olive,revision:'9999999999999999zzzz',deleted:true,deletedBy:'owner',deletedFromRevision:olive.revision};h.requests[0].resolve({record:removed,commerce:reply('pembelian',page({warna:[hitam,removed,merah]}),11)});await saving;
 assert.equal(h.run('currentForm===productForm'),true);assert.doesNotMatch(h.run('productForm.colors.innerHTML'),/Olive/);assert.match(h.run('productForm.colors.innerHTML'),/Hitam/);assert.match(lastMessage(h),/Foto warna dihapus/);
});

test('a lost delete answer closes only on matching tombstone proof, otherwise offers the same request or a fresh start',async()=>{
 for(const [proof,outcome] of [[{deleted:true,deletedBy:'owner',deletedFromRevision:olive.revision,revision:'9999999999999999'},'done'],[{deleted:true,deletedBy:'other',deletedFromRevision:olive.revision,revision:'9999999999999999'},'changed'],[{},'retry']]){
  const h=setup();openProduct(h);h.run(`A.commerceColorDelete(${el({'data-id':'w-olive'},'productForm')})`);const saving=h.run('A.commerceColorDeleteSave(null)');h.requests[0].reject(Object.assign(new Error('lost'),{uncertain:true}));await saving;assert.equal(h.run('currentForm._commerceLocked'),true);
  const check=h.run('A.commerceCheck({closest:function(){return currentForm;}})');assert.equal(h.requests[1].action,'getCommerceState');h.requests[1].resolve(reply('pembelian',page({warna:[hitam,{...olive,...proof},merah]}),11));await check;
  if(outcome==='done'){assert.equal(h.run('drops'),1);assert.equal(h.run('currentForm===productForm'),true);assert.doesNotMatch(h.run('productForm.colors.innerHTML'),/Olive/);}
  else{assert.equal(h.run('drops'),0);assert.equal(h.run('currentForm._commerceRetry'),outcome==='retry');assert.match(h.run('currentForm.note.innerHTML'),outcome==='retry'?/belum menunjukkan/:/Catatan sumber berubah/);}
  if(outcome==='retry'){const retry=h.run('A.commerceRetry({closest:function(){return currentForm;}})');assert.deepEqual(payload(h,2),payload(h,0));h.requests[2].resolve({record:{...olive,deleted:true}});await turn();}
 }
});

test('a lost new-colour answer is confirmed by its own ID; without it only the identical request can be resent',async()=>{
 for(const found of [true,false]){
  const h=setup();openProduct(h);openColor(h,{'data-produk':'p1'});await pickPhoto(h);h.run("colorForm.values.nama='Army';");const saving=h.run('A.commerceColorSave(null)');const id=h.run('colorForm.values.id');h.requests[0].reject(Object.assign(new Error('lost'),{uncertain:true}));await saving;
  const rec={id,produkId:'p1',nama:'Army',urutan:2,hasPicture:true,revision:'7777777777777777'};const check=h.run('A.commerceCheck({closest:function(){return currentForm;}})');h.requests[1].resolve(reply('pembelian',page({warna:found?[hitam,olive,rec]:[hitam,olive]}),11));await check;
  if(found){assert.equal(h.run('drops'),1);assert.match(lastMessage(h),/Foto warna sudah tersimpan/);assert.match(h.run('productForm.colors.innerHTML'),/Army/);}
  else{assert.equal(h.run('drops'),0);assert.equal(h.run('currentForm._commerceRetry'),true);h.run("colorForm.values.nama='Diubah';");h.run('A.commerceRetry({closest:function(){return currentForm;}})');assert.deepEqual(payload(h,2),payload(h,0),'retry keeps the frozen record');}
 }
});

test('order edit form shows colour chips of the chosen product, repaints them on product change, and offers Tambah foto warna also without colours',()=>{
 const h=setup(page({orders:[{id:'o1',revision:'r1',status:'pending',produkId:'p1',productName:'Topi Rimba',supplierSnapshot:{id:'s1'},items:[{id:'i1',nama:'Olive',jumlah:5}],hargaSatuan:25000,tanggalOrder:'2026-10-08',totalQty:5,totalHarga:125000,totalPaid:0,balance:125000,totalReceived:0,events:[],payments:[],receipts:[]}]}));
 h.run(`A.commerceOrderOpen(${el({'data-id':'o1'})})`);assert.match(h.run('lastSheet'),/data-c="commerceOrderProduct"[\s\S]*data-commerce-color-chips[\s\S]*Produk baru/);assert.equal(h.run('currentForm._commerceOrderChips'),true);
 h.run("var f=orderForm('p1',[['l1','Olive','5']]);R.commerce(f);");const chips=h.run('f.chips.innerHTML');
 assert.match(chips,/class="cchips"/);assert.match(chips,/<button type="button" class="btn sm pri" data-a="commerceColorPick" data-nama="Olive" aria-pressed="true"><span class="thumb" data-img="cm\.w-olive" data-ver="aaaaaaaa11111111">O<\/span><span>Olive<\/span><\/button>/);assert.match(chips,/class="btn sm" data-a="commerceColorPick" data-nama="Hitam" aria-pressed="false"/);assert.doesNotMatch(chips,/Merah/);assert.match(chips,/Ketuk warna untuk menambah varian\./);assert.ok(chips.indexOf('Olive')<chips.indexOf('Hitam'));
 assert.ok(chips.indexOf('Ketuk warna untuk menambah varian.')<chips.indexOf('data-a="commerceColorOpen" data-produk="p1"'),'the colour button comes after the chips');assert.match(chips,/<div><button type="button" class="btn ghost sm" data-a="commerceColorOpen" data-produk="p1">Tambah foto warna<\/button><\/div>$/);
 h.run("f.values.produkId='p2';C.commerceOrderProduct({value:'p2',closest:function(){return f;}})");const none=h.run('f.chips.innerHTML');
 assert.doesNotMatch(none,/cchips|commerceColorPick/,'a product without colours has no chips');assert.equal(none,'<p class="xs muted">Belum ada foto warna untuk model ini.</p><div><button type="button" class="btn ghost sm" data-a="commerceColorOpen" data-produk="p2">Tambah foto warna</button></div>');
 h.run("f.values.produkId='p1';R.commerce(f)");assert.match(h.run('f.chips.innerHTML'),/data-nama="Hitam"/);
 h.run(`A.commerceOrderOpen(${el({})})`);assert.match(h.run('lastSheet'),/data-commerce-tiles><\/div><div class="col gap-s" data-commerce-color-chips><\/div>/,'new invoice model has its own chip box');
});

test('tapping a chip in the order form names an untouched line, focuses an existing one, or adds one, without duplicates',()=>{
 const h=setup();h.run("var f=orderForm('p1',[['l1','','']]);R.commerce(f);A.commerceColorPick(chip(f,'Olive'));");
 assert.deepEqual(J(h,'f.lines.map(function(l){return [l.id,l.values.lineName,l.values.lineQty];})'),[['l1','Olive','']]);assert.equal(h.run('f.lines[0].focused'),true);assert.match(h.run('f.chips.innerHTML'),/class="btn sm pri" data-a="commerceColorPick" data-nama="Olive"/);
 h.run("f.lines[0].focused=false;f.lines[0].values.lineQty='4';A.commerceColorPick(chip(f,'Olive'))");assert.equal(h.run('f.lines.length'),1,'same colour is never added twice');assert.equal(h.run('f.lines[0].focused'),true);
 h.run("A.commerceColorPick(chip(f,'Hitam'))");assert.equal(h.run('f.lines.length'),2);assert.deepEqual(J(h,'[f.lines[1].values.lineName,f.lines[1].values.lineQty]'),['Hitam','']);assert.match(h.run('f.added[0]'),/data-commerce-line data-id="new_\d+"[\s\S]*name="lineName" value="Hitam"/);assert.equal(h.run('f.lines[1].focused'),true);assert.match(h.run('f.chips.innerHTML'),/class="btn sm pri" data-a="commerceColorPick" data-nama="Hitam"/);
 const spaced=setup();spaced.run("var f=orderForm('p1',[['l1',' oLIVE ','3']]);A.commerceColorPick(chip(f,'Olive'))");assert.equal(spaced.run('f.lines.length'),1);assert.equal(spaced.run('f.lines[0].focused'),true);
 const saved=setup();saved.run("var f=orderForm('p1',[['kept','Standar','']],{id:'o1',items:[{id:'kept',nama:'Standar',jumlah:5}]});A.commerceColorPick(chip(f,'Olive'))");assert.deepEqual(J(saved,'f.lines.map(function(l){return l.values.lineName;})'),['Standar','Olive'],'a saved variant is never renamed by a chip');
 assert.equal(h.requests.length,0);
});

test('batch chips rename the untouched Standar line, keep a quantity already typed, and add lines for later colours',()=>{
 const h=setup();h.run("var m=batchModel('p1',[['first','Standar','']]),f=batchForm([m]);commerceBatchPaint(f);");assert.match(h.run('m.chips.innerHTML'),/data-nama="Olive"[\s\S]*data-nama="Hitam"/);
 h.run("A.commerceColorPick(chip(f,'Olive',m))");assert.deepEqual(J(h,'m.lines.map(function(l){return l.values.lineName;})'),['Olive']);assert.equal(h.run('m.lines[0].nodes.details.open'),true);assert.equal(h.run('m.lines[0].focused'),true);assert.match(h.run('m.chips.innerHTML'),/btn sm pri" data-a="commerceColorPick" data-nama="Olive"/);
 const typed=setup();typed.run("var m=batchModel('p1',[['first','Standar','100']]),f=batchForm([m]);A.commerceColorPick(chip(f,'Hitam',m));");
 assert.deepEqual(J(typed,'m.lines.map(function(l){return [l.id,l.values.lineName,l.values.lineQty];})'),[['first','Hitam','100']],'quantity typed first, colour tapped after: still one line of 100');assert.equal(typed.run('m.added.length'),0);assert.equal(typed.run('m.lines[0].nodes.details.open'),true,'details open so the renamed line is visible');assert.equal(typed.run('m.lines[0].focused'),true);
 assert.deepEqual(J(typed,'commerceOrderValues(m)'),[{id:'first',nama:'Hitam',jumlah:100}],'the invoice counts 100 pcs, not 200');
 typed.run("m.lines[0].focused=false;A.commerceColorPick(chip(f,'Olive',m))");assert.deepEqual(J(typed,'m.lines.map(function(l){return [l.values.lineName,l.values.lineQty];})'),[['Hitam','100'],['Olive','']],'a second colour adds its own empty line');assert.match(typed.run('m.added[0]'),/data-commerce-line data-id="new_\d+"[\s\S]*name="lineName" value="Olive"/);assert.equal(typed.run('m.lines[1].focused'),true);
 assert.match(typed.run('m.chips.innerHTML'),/btn sm pri" data-a="commerceColorPick" data-nama="Olive"[\s\S]*btn sm pri" data-a="commerceColorPick" data-nama="Hitam"/);
 const empty=setup();empty.run("var m=batchModel('p1',[['first','','7']]),f=batchForm([m]);A.commerceColorPick(chip(f,'Olive',m));");assert.deepEqual(J(empty,'m.lines.map(function(l){return [l.values.lineName,l.values.lineQty];})'),[['Olive','7']],'an empty name counts as the default too');
 const named=setup();named.run("var m=batchModel('p1',[['first','Hijau','100']]),f=batchForm([m]);A.commerceColorPick(chip(f,'Olive',m));");assert.deepEqual(J(named,'m.lines.map(function(l){return [l.values.lineName,l.values.lineQty];})'),[['Hijau','100'],['Olive','']],'a name the owner typed is never replaced');
 const two=setup();two.run("var m=batchModel('p1',[['first','Standar','100'],['second','XL','5']]),f=batchForm([m]);A.commerceColorPick(chip(f,'Olive',m));");assert.deepEqual(J(two,'m.lines.map(function(l){return [l.values.lineName,l.values.lineQty];})'),[['Standar','100'],['XL','5'],['Olive','']],'only a single default line is renamed with its quantity');
 const order=setup();order.run("var f=orderForm('p1',[['l1','','12']]);A.commerceColorPick(chip(f,'Olive'));");assert.deepEqual(J(order,'f.lines.map(function(l){return [l.id,l.values.lineName,l.values.lineQty];})'),[['l1','Olive','12']],'the single-order edit form names its one untouched line the same way');
 const product=setup();product.run("var m=batchModel('',[['first','Standar','']]),f=batchForm([m]);commerceBatchPaint(f);");assert.equal(product.run('m.chips.innerHTML'),'');
 product.run("m.values.produkId='p1';C.commerceBatchProduct({value:'p1',closest:function(s){return s==='[data-form]'?f:m;}})");assert.match(product.run('m.chips.innerHTML'),/data-nama="Olive"/,'chips follow the product choice');
});

test('chips respect the variant limits, a locked form and a colour that changed since the chips were drawn',()=>{
 const rows=n=>Array.from({length:n},(_,i)=>['l'+i,'Ukuran '+i,'1']);
 const order=setup();order.run(`var f=orderForm('p1',${JSON.stringify(rows(100))});A.commerceColorPick(chip(f,'Olive'))`);assert.equal(order.run('f.lines.length'),100);assert.match(lastMessage(order),/Maksimal 100 varian/);
 const model=setup();model.run(`var m=batchModel('p1',${JSON.stringify(rows(100))}),f=batchForm([m]);A.commerceColorPick(chip(f,'Olive',m))`);assert.equal(model.run('m.lines.length'),100);assert.match(lastMessage(model),/Batas 100 varian per model dan 200 per invoice/);
 const invoice=setup();invoice.run(`var a=batchModel('p1',${JSON.stringify(rows(99))}),b=batchModel('p2',${JSON.stringify(rows(100))}),c=batchModel('p2',[['x','Extra','1']]),f=batchForm([a,b,c]);A.commerceColorPick(chip(f,'Olive',a))`);assert.equal(invoice.run('a.lines.length'),99);assert.match(lastMessage(invoice),/200 per invoice/);
 const room=setup();room.run(`var f=orderForm('p1',${JSON.stringify(rows(99).concat([['blank','','']]))});A.commerceColorPick(chip(f,'Olive'))`);assert.equal(room.run('f.lines.length'),100);assert.equal(room.run('f.lines[99].values.lineName'),'Olive','an untouched line is still used at the limit');
 const locked=setup();locked.run("var f=orderForm('p1',[['l1','','']]);f._commerceLocked=true;A.commerceColorPick(chip(f,'Olive'))");assert.equal(locked.run('f.lines[0].values.lineName'),'');
 const stale=setup();stale.run("var f=orderForm('p1',[['l1','','']]);A.commerceColorPick(chip(f,'Merah'))");assert.equal(stale.run('f.lines[0].values.lineName'),'');assert.match(lastMessage(stale),/sudah berubah/);
});

test('Tambah foto warna in the chip box of an open order form opens the colour form on top; after saving, the chips repaint and the new colour can be tapped',async()=>{
 const h=setup();h.run("var f=openAsSheet(orderForm('p1',[['l1','','']]));R.commerce(f);");assert.doesNotMatch(h.run('f.chips.innerHTML'),/Army/);
 openColor(h,null,"buttonFrom(f.chips.innerHTML,'commerceColorOpen',f)");assert.equal(h.run('sheets.length'),2,'the colour form is stacked over the order form');assert.equal(h.run('colorForm!==f'),true);
 assert.match(h.run('lastSheet'),/Tambah foto warna[\s\S]*Produk: <b>Topi Rimba<\/b>/);assert.deepEqual(J(h,'colorForm._commerceColor'),{produkId:'p1',edit:false,urutan:2});
 await pickPhoto(h);h.run("colorForm.values.nama='Army';");const saving=h.run('A.commerceColorSave(null)'),id=h.run('colorForm.values.id');assert.equal(h.requests[0].action,'saveCommerceColor');assert.equal(payload(h,0).record.produkId,'p1');
 const rec={id,produkId:'p1',nama:'Army',urutan:2,hasPicture:true,revision:'7777777777777777'};h.requests[0].resolve({record:rec,commerce:reply('pembelian',page({warna:[hitam,olive,rec]}),11)});await saving;
 assert.equal(h.run('sheets.length'),1,'only the colour form closed');assert.equal(h.run('currentForm===f'),true);assert.match(lastMessage(h),/Catatan tersimpan/);
 assert.match(h.run('f.chips.innerHTML'),new RegExp('data-nama="Army"[^>]*><span class="thumb" data-img="cm\\.'+id+'"'));
 h.run("A.commerceColorPick(chip(f,'Army'))");assert.deepEqual(J(h,'f.lines.map(function(l){return [l.id,l.values.lineName];})'),[['l1','Army']]);assert.match(h.run('f.chips.innerHTML'),/btn sm pri" data-a="commerceColorPick" data-nama="Army"/);
 const b=setup();b.run("var m=batchModel('p2',[['first','Standar','100']]),f=openAsSheet(batchForm([m]));commerceBatchPaint(f);");assert.match(b.run('m.chips.innerHTML'),/Belum ada foto warna untuk model ini\./);
 openColor(b,null,"buttonFrom(m.chips.innerHTML,'commerceColorOpen',f,m)");assert.equal(b.run('sheets.length'),2);assert.match(b.run('lastSheet'),/Produk: <b>Topi Polos<\/b>/);await pickPhoto(b,'UE9M');b.run("colorForm.values.nama='Krem';");
 const first=b.run('A.commerceColorSave(null)'),wid=b.run('colorForm.values.id');assert.deepEqual(payload(b,0),{record:{id:wid,produkId:'p2',nama:'Krem',urutan:0,gambar:'data:image/jpeg;base64,UE9M'},withState:true});
 const krem={id:wid,produkId:'p2',nama:'Krem',urutan:0,hasPicture:true,revision:'8888888888888888'};b.requests[0].resolve({record:krem,commerce:reply('pembelian',page({warna:[hitam,olive,merah,krem]}),11)});await first;
 assert.equal(b.run('sheets.length'),1);const painted=b.run('m.chips.innerHTML');assert.match(painted,/class="cchips"[\s\S]*data-nama="Krem"/);assert.doesNotMatch(painted,/Belum ada foto warna/);assert.match(painted,/data-a="commerceColorOpen" data-produk="p2"/);
 b.run("A.commerceColorPick(chip(f,'Krem',m))");assert.deepEqual(J(b,'m.lines.map(function(l){return [l.values.lineName,l.values.lineQty];})'),[['Krem','100']],'the new colour names the default line and keeps its 100 pcs');
 const locked=setup();locked.run("var f=openAsSheet(orderForm('p1',[['l1','','']]));R.commerce(f);f._commerceLocked=true;A.commerceColorOpen(buttonFrom(f.chips.innerHTML,'commerceColorOpen',f));");assert.equal(locked.run('sheets.length'),1,'a locked order form opens nothing');
});

test('the chip box offers Tambah foto warna only for a chosen product that is not deleted and below 24 colours',()=>{
 const h=setup();h.run("var m=batchModel('',[['first','Standar','']]),f=batchForm([m]);commerceBatchPaint(f);");assert.equal(h.run('m.chips.innerHTML'),'','no product chosen yet');
 h.run("commerceData('pembelian').products.push({id:'gone',nama:'Lama',supplierId:'s1',deleted:true});commerceData('pembelian').warna.push({id:'w-gone',produkId:'gone',nama:'Biru',hasPicture:true,revision:'dddddddd44444444'});m.values.produkId='gone';commerceBatchPaint(f);");
 const gone=h.run('m.chips.innerHTML');assert.match(gone,/data-nama="Biru"/,'old chips stay for a deleted product');assert.doesNotMatch(gone,/commerceColorOpen|Belum ada foto warna/);
 h.run("m.values.produkId='unknown';commerceBatchPaint(f);");assert.equal(h.run('m.chips.innerHTML'),'');
 h.run("m.values.produkId='p2';commerceBatchPaint(f);");assert.match(h.run('m.chips.innerHTML'),/data-produk="p2">Tambah foto warna/);
 h.run("commerceFind('pembelian','products','p2').deleted=true;commerceBatchPaint(f);");assert.equal(h.run('m.chips.innerHTML'),'','the cache key follows a product that was deleted since');
 const many=Array.from({length:24},(_,i)=>({id:'w'+i,produkId:'p1',nama:'Warna '+i,urutan:i,hasPicture:true,revision:'0000000000000000'+i}));
 const full=setup(page({warna:many}));full.run("var f=orderForm('p1',[['l1','','']]);R.commerce(f);");assert.match(full.run('f.chips.innerHTML'),/data-nama="Warna 23"/);assert.doesNotMatch(full.run('f.chips.innerHTML'),/commerceColorOpen/,'no button at the limit of one product');
 const quoted=setup();quoted.run("commerceData('pembelian').products.push({id:'p\"x',nama:'Kutip',supplierId:'s1'});var f=orderForm('p\"x',[['l1','','']]);R.commerce(f);");assert.match(quoted.run('f.chips.innerHTML'),/data-produk="p&quot;x"/);
});

test('a chip lights up for lines with a size after the colour; tapping it adds "Olive " and focuses the name so the size can be typed',()=>{
 const h=setup();h.run("var f=orderForm('p1',[['l1','Olive L','20'],['l2','Olive XL','10']]);R.commerce(f);");const chips=h.run('f.chips.innerHTML');
 assert.match(chips,/class="btn sm pri" data-a="commerceColorPick" data-nama="Olive" aria-pressed="true"/,'Olive L and Olive XL use the Olive photo');assert.match(chips,/class="btn sm" data-a="commerceColorPick" data-nama="Hitam" aria-pressed="false"/);
 h.run("A.commerceColorPick(chip(f,'Olive'))");assert.deepEqual(J(h,'f.lines.map(function(l){return [l.values.lineName,l.values.lineQty];})'),[['Olive L','20'],['Olive XL','10'],['Olive ','']]);
 assert.match(h.run('f.added[0]'),/name="lineName" value="Olive "/);assert.equal(h.run('f.lines[2].nameFocused'),true,'the owner types the size next');assert.notEqual(h.run('f.lines[2].focused'),true);
 h.run("A.commerceColorPick(chip(f,'Olive'))");assert.equal(h.run('f.lines.length'),3,'a second tap adds no bare duplicate');assert.equal(h.run('f.lines[2].focused'),true);
 h.run("A.commerceColorPick(chip(f,'Hitam'))");assert.deepEqual(J(h,'f.lines[3].values'),{lineName:'Hitam',lineQty:''});assert.equal(h.run('f.lines[3].focused'),true);assert.notEqual(h.run('f.lines[3].nameFocused'),true);
 const reuse=setup();reuse.run("var f=orderForm('p1',[['l1','Olive L','20'],['l2','','']]);A.commerceColorPick(chip(f,'Olive'));");assert.deepEqual(J(reuse,'f.lines.map(function(l){return l.values.lineName;})'),['Olive L','Olive '],'an untouched empty line is used for it');assert.equal(reuse.run('f.lines[1].nameFocused'),true);
 const exact=setup();exact.run("var f=orderForm('p1',[['l1','Olive','5'],['l2','Olive L','3']]);A.commerceColorPick(chip(f,'Olive'));");assert.equal(exact.run('f.lines.length'),2);assert.equal(exact.run('f.lines[0].focused'),true,'an exact line still just gets its quantity focused');
 const batch=setup();batch.run("var m=batchModel('p1',[['first','Olive L','20']]),f=batchForm([m]);commerceBatchPaint(f);");assert.match(batch.run('m.chips.innerHTML'),/data-nama="Olive" aria-pressed="true"/);
 batch.run("A.commerceColorPick(chip(f,'Olive',m))");assert.deepEqual(J(batch,'m.lines.map(function(l){return l.values.lineName;})'),['Olive L','Olive ']);assert.equal(batch.run('m.lines[1].nameFocused'),true);assert.equal(batch.run('m.lines[0].nodes.details.open'),true);
});

test('chips count Free Size as a size and treat a colour followed only by a separator as that colour line',()=>{
 const h=setup();h.run("var f=orderForm('p1',[['l1','Olive Free Size','50'],['l2','Hitam.','4']]);R.commerce(f);");const chips=h.run('f.chips.innerHTML');
 assert.match(chips,/class="btn sm pri" data-a="commerceColorPick" data-nama="Olive" aria-pressed="true"/,'Olive Free Size uses the Olive photo');assert.match(chips,/class="btn sm pri" data-a="commerceColorPick" data-nama="Hitam" aria-pressed="true"/,'"Hitam." uses the Hitam photo');
 h.run("A.commerceColorPick(chip(f,'Olive'))");assert.deepEqual(J(h,'f.lines.map(function(l){return [l.values.lineName,l.values.lineQty];})'),[['Olive Free Size','50'],['Hitam.','4'],['Olive ','']],'no bare second Olive line: the next one starts with "Olive " for its size');assert.equal(h.run('f.lines[2].nameFocused'),true);
 h.run("A.commerceColorPick(chip(f,'Hitam'))");assert.equal(h.run('f.lines.length'),3,'"Hitam." is the Hitam line itself');assert.equal(h.run('f.lines[1].focused'),true,'its quantity is focused');assert.notEqual(h.run('f.lines[1].nameFocused'),true);
 const dash=setup();dash.run("var f=orderForm('p1',[['l1','Olive -','3']]);A.commerceColorPick(chip(f,'Olive'));");assert.equal(dash.run('f.lines.length'),1,'"Olive -" behaves the same as "Olive."');assert.equal(dash.run('f.lines[0].focused'),true);
 const model=setup();model.run("var f=orderForm('p1',[['l1','Hitam Oversize','3']]);R.commerce(f);");assert.match(model.run('f.chips.innerHTML'),/data-nama="Hitam" aria-pressed="false"/,'Oversize is a model name, not a size');
 assert.equal(h.requests.length,0);
});

/* getCommerceImages calls stay pending until the test answers them (ok) or fails them (no) */
function imageStub(h){h.run("var imageCalls=[];Api.call=function(action,payload){var c={action:action,payload:JSON.parse(JSON.stringify(payload))};imageCalls.push(c);return new Promise(function(ok,no){c.ok=ok;c.no=no;});};");}
const imageAsks=h=>J(h,'imageCalls.map(function(c){return [c.action,c.payload];})');

test('a lost answer for a colour edit is confirmed when the record already carries the new name, otherwise the product form below still shows the latest colours',async()=>{
 const cases=[
  ['renamed','Olive Tua',false,{nama:'Olive Tua',revision:'1234567890abcdefzzzz'},'done'],
  ['photo-unchanged','Olive',true,{},'retry'],
  ['rename-not-landed','Olive Tua',false,{},'retry'],
  ['someone-else','Olive Tua',false,{nama:'Zaitun',revision:'1234567890abcdefzzzz'},'changed'],
  ['deleted','Olive Tua',false,{nama:'Olive Tua',deleted:true,revision:'1234567890abcdefzzzz'},'changed']];
 for(const [label,nama,photo,server,outcome] of cases){
  const h=setup();imageStub(h);openProduct(h);openColor(h,{'data-id':'w-olive'});if(photo)await pickPhoto(h,'TkVX');h.run(`colorForm.values.nama=${JSON.stringify(nama)};`);
  const saving=h.run('A.commerceColorSave(null)');assert.equal(payload(h,0).expectedRevision,olive.revision,label);h.requests[0].reject(Object.assign(new Error('lost'),{uncertain:true}));await saving;assert.equal(h.run('currentForm._commerceLocked'),true,label);
  const check=h.run('A.commerceCheck({closest:function(){return currentForm;}})');h.requests[1].resolve(reply('pembelian',page({warna:[hitam,{...olive,...server},merah]}),11));await check;
  assert.deepEqual(imageAsks(h),[],label+': the stored photo is only checked for a photo edit whose revision moved');
  const shown=server.deleted?null:server.nama||'Olive';
  if(outcome==='done'){assert.equal(h.run('drops'),1,label);assert.equal(h.run('currentForm===productForm'),true,label);assert.match(lastMessage(h),/Foto warna sudah tersimpan\./,label);}
  else{assert.equal(h.run('drops'),0,label);assert.equal(h.run('currentForm._commerceRetry'),outcome==='retry',label);assert.match(h.run('currentForm.note.innerHTML'),outcome==='retry'?/belum menunjukkan/:/Catatan sumber berubah/,label);}
  const list=h.run('productForm.colors.innerHTML');assert.match(list,/Hitam/,label+': product form repainted');
  if(shown)assert.match(list,new RegExp('<b>'+shown+'</b>'),label);else assert.doesNotMatch(list,/Olive/,label);
 }
});

test('a lost colour photo answer with a moved revision is confirmed only when the stored photo is the one this device sent',async()=>{
 const SENT='data:image/jpeg;base64,TkVX',OLD='data:image/png;base64,OLD',moved='1234567890abcdefzzzz';
 const cases=[
  ['own write landed',{images:{'w-olive':SENT}},'done'],
  ['another device saved a different photo',{images:{'w-olive':'data:image/webp;base64,CCCC'}},'changed'],
  ['another device saved without changing the photo',{images:{'w-olive':OLD}},'changed'],
  ['no photo served for the colour',{images:{}},'changed'],
  ['the check request fails','fail','retry']];
 for(const [label,answer,outcome] of cases){
  const h=setup();imageStub(h);h.run(`S.img['cm.w-olive']={ver:'aaaaaaaa11111111',data:${JSON.stringify(OLD)}};`);openProduct(h);openColor(h,{'data-id':'w-olive'});await pickPhoto(h,'TkVX');h.run("colorForm.values.nama='Olive';");
  const saving=h.run('A.commerceColorSave(null)');assert.equal(payload(h,0).record.gambar,SENT,label);h.requests[0].reject(Object.assign(new Error('lost'),{uncertain:true}));await saving;
  const check=h.run('A.commerceCheck({closest:function(){return colorForm;}})');h.requests[1].resolve(reply('pembelian',page({warna:[hitam,{...olive,revision:moved},merah]}),11));await turn();
  assert.deepEqual(imageAsks(h),[['getCommerceImages',{token:'session-one',workflowVersion:2,items:[{id:'w-olive',rev:'1234567890abcdef'}]}]],label+': the stored photo of the new revision is asked for');
  /* while the check runs the form stays locked: nothing closes, a second check and a resend do nothing */
  assert.equal(h.run('currentForm===colorForm'),true,label);assert.equal(h.run('colorForm._commerceLocked'),true,label);assert.equal(h.run('drops'),0,label);
  h.run('A.commerceCheck({closest:function(){return colorForm;}});A.commerceRetry({closest:function(){return colorForm;}})');await turn();assert.equal(h.requests.length,2,label+': no second fetch and no resend while checking');assert.equal(h.run('imageCalls.length'),1,label);
  if(answer==='fail')h.run("imageCalls[0].no(Object.assign(new Error('Tidak ada sambungan'),{net:true}))");else h.run('imageCalls[0].ok('+JSON.stringify(answer)+')');
  await check;
  const said=J(h,'messages.map(function(m){return m.text;})');
  if(outcome==='done'){
   assert.equal(h.run('drops'),1,label);assert.equal(h.run('currentForm===productForm'),true,label);assert.equal(lastMessage(h),'Foto warna sudah tersimpan.',label);
   assert.deepEqual(J(h,"S.img['cm.w-olive']"),{ver:'1234567890abcdef',data:SENT},label+': the sent photo is known under the new revision');assert.equal(h.run("kv['cm.w-olive']"),'1234567890abcdef|'+SENT,label);
   assert.match(h.run('productForm.colors.innerHTML'),/data-img="cm\.w-olive" data-ver="1234567890abcdef"/,label);
   continue;
  }
  assert.equal(h.run('drops'),0,label);assert.ok(!said.includes('Foto warna sudah tersimpan.'),label+': no false success');
  assert.deepEqual(J(h,"S.img['cm.w-olive']"),{ver:'aaaaaaaa11111111',data:OLD},label+': the device copy is not replaced');
  assert.match(h.run('productForm.colors.innerHTML'),/data-img="cm\.w-olive" data-ver="1234567890abcdef"/,label+': product form repainted with the latest colour');
  const note=h.run('colorForm.note.innerHTML');
  if(outcome==='changed'){assert.equal(h.run('colorForm._commerceRetry'),false,label);assert.match(note,/Catatan sumber berubah\.[\s\S]*buka kembali dari daftar/,label);assert.doesNotMatch(note,/commerceRetry/,label);h.run('A.commerceRetry({closest:function(){return colorForm;}})');assert.equal(h.requests.length,2,label+': nothing to resend');continue;}
  assert.equal(h.run('colorForm._commerceRetry'),true,label);assert.match(note,/belum menunjukkan permintaan ini/,label);assert.match(note,/data-a="commerceRetry"/,label);
  const resend=h.run('A.commerceRetry({closest:function(){return colorForm;}})');assert.equal(h.requests[2].action,'saveCommerceColor');assert.deepEqual(payload(h,2),payload(h,0),label+': the exact same request is sent again');
  const saved={...olive,revision:moved};h.requests[2].resolve({record:saved,commerce:reply('pembelian',page({warna:[hitam,saved,merah]}),12)});await resend;
  assert.equal(h.run('drops'),1,label);assert.equal(lastMessage(h),'Catatan tersimpan.',label);assert.deepEqual(J(h,"S.img['cm.w-olive']"),{ver:'1234567890abcdef',data:SENT},label);
 }
});

test('the stored-photo check does nothing when the session changed or the colour form was closed meanwhile',async()=>{
 for(const change of ["S.token='session-two'","colorForm.isConnected=false"]){
  const h=setup();imageStub(h);openProduct(h);openColor(h,{'data-id':'w-olive'});await pickPhoto(h,'TkVX');h.run("colorForm.values.nama='Olive';");
  const saving=h.run('A.commerceColorSave(null)');h.requests[0].reject(Object.assign(new Error('lost'),{uncertain:true}));await saving;const before=h.run('colorForm.note.innerHTML');
  const check=h.run('A.commerceCheck({closest:function(){return colorForm;}})');h.requests[1].resolve(reply('pembelian',page({warna:[hitam,{...olive,revision:'1234567890abcdefzzzz'},merah]}),11));await turn();
  h.run(change);h.run("imageCalls[0].ok({images:{'w-olive':'data:image/jpeg;base64,TkVX'}})");await check;
  assert.equal(h.run('drops'),0,change);assert.ok(!J(h,'messages.map(function(m){return m.text;})').includes('Foto warna sudah tersimpan.'),change);
  assert.equal(h.run("S.img['cm.w-olive']"),undefined,change+': nothing is stored for a form that no longer applies');assert.equal(h.run('colorForm.note.innerHTML'),before,change);assert.equal(h.run('colorForm._commerceChecking'),false,change);
 }
});

test('colour writes are workflow writes, never reads, and the lost-answer check knows their collection',()=>{
 const workflow=html.match(/var workflowWrite = \/\^\(([^\n]+)\)\$\//);assert.ok(workflow);for(const action of ['saveCommerceColor','deleteCommerceColor'])assert.ok(workflow[1].split('|').includes(action),action);
 const readOnly=html.match(/var readOnly = \/\^\(([^)]+)\)\$\//),again=html.match(/var BACA_ULANG = \/\^\(([^)]+)\)\$\//),follow=html.match(/var BACA_SUSUL = \/\^\(([^)]+)\)\$\//);
 for(const list of [readOnly,again,follow]){assert.ok(list);assert.ok(!/CommerceColor/.test(list[1]));}
 const block=html.slice(html.indexOf('A.commerceCheck = function'),html.indexOf('A.commerceRetry = function'));assert.match(block,/intent\.action === 'saveCommerceColor' \|\| intent\.action === 'deleteCommerceColor'\) collection = 'warna'/);
 const h=setup();h.run("currentForm._commerceIntent={action:'saveCommerceColor',payload:{record:{id:'w-new',gambar:'data:image/jpeg;base64,NEW'}}};currentForm._commerceOriginal={};commerceKeepPicture(currentForm,{record:{id:'w-new',revision:'4444444444444444aaaa',hasPicture:true}});");assert.deepEqual(J(h,"S.img['cm.w-new']"),{ver:'4444444444444444',data:'data:image/jpeg;base64,NEW'});
 h.run("currentForm._commerceIntent={action:'deleteCommerceColor',payload:{id:'w-x'}};commerceKeepPicture(currentForm,{record:{id:'w-x',revision:'5555555555555555',hasPicture:true}});");assert.equal(h.run("S.img['cm.w-x']"),undefined);
});
