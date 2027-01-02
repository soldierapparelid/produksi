'use strict';
/* Colours of one product (kind 'warna'): each colour is its own small CommerceRecord row,
   parentId = the product, matched to order variants by name. Its photo bytes live in
   CommerceFoto, one row per photo content (id = colour id + '.' + the start of the photo
   hash, warnaId = the colour id); the record keeps only fotoHash. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {harness}=require('./helpers/apps-script-harness.cjs');

const ADMIN='fixture-admin-token-001',CUTTER='fixture-cutter-token-001',OWNER2='fixture-owner2-token-001';
function fixture(){
 const h=harness();for(const name of ['reconcile-legacy','commerce-hpp','slip-models','commerce','commerce-migration'])vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src',name+'.js'),'utf8'),h.context);
 const setup=h.request('setupOwner',{nama:'Fixture Owner',pin:'1234'});assert.equal(setup.ok,true,setup.error);const owner=setup.data.token;
 h.run("pkStore_().lock(function(){pkStore_().appendMany('Pegawai',[{id:'adminfixture',nama:'Fixture Admin',divisi:'admin',aktif:true,token:'fixture-admin-token-001'},{id:'cutterfixture',nama:'Fixture Cutter',divisi:'potong',aktif:true,token:'fixture-cutter-token-001'},{id:'owner2fixture',nama:'Other Owner',divisi:'owner',aktif:true,token:'fixture-owner2-token-001'}]);});void 0;");
 function call(action,p={},token=owner){h.cold();return h.request(action,{token,workflowVersion:2,...p});}
 function good(action,p={},token=owner){const r=call(action,p,token);assert.equal(r.ok,true,r.error);return r.data;}
 function bad(action,p={},regex,token=owner){const r=call(action,p,token);assert.equal(r.ok,false,'must reject');if(regex)assert.match(r.error,regex);return r;}
 function raw(table){h.cold();return h.run('pkStore_().fresh('+JSON.stringify(table)+');pkStore_().read('+JSON.stringify(table)+')');}
 function colors(){return raw('CommerceRecord').filter(r=>r.kind==='warna');}
 function stored(key){const row=colors().find(r=>JSON.parse(r.data).id===key);return row&&{row,data:JSON.parse(row.data)};}
 function photos(){return raw('CommerceFoto');}
 function photoRows(key){return photos().filter(r=>r.warnaId===key);}
 /* After every completed write a colour has one photo row: the one its record points to. */
 function photo(key){const rows=photoRows(key);assert.ok(rows.length<=1,'one photo row per colour: '+rows.map(r=>r.id));return rows[0];}
 function hash(picture){return h.run('coreCommerceHash('+JSON.stringify(picture)+')');}
 function fotoId(key,picture){return h.run('coreCommerceFotoId('+JSON.stringify(key)+',coreCommerceHash('+JSON.stringify(picture)+'))');}
 /* Drops the per-image cache (entries expire after 6 hours), keeping the row cache. */
 function forgetImages(){Object.keys(h.cached).filter(k=>k.startsWith('pkg|')).forEach(k=>delete h.cached[k]);}
 function images(key,revision){return good('getCommerceImages',{items:[{id:key,rev:revision.slice(0,16)}]}).images;}
 function state(module='pembelian'){return good('getCommerceState',{module});}
 function masters(){good('saveCommerceSupplier',{record:{id:'supplier',nama:'Supplier'}});return good('saveCommerceProduct',{record:product()}).record;}
 function writes(){return h.sheets.CommerceRecord.writes;}
 function photoWrites(){return h.sheets.CommerceFoto?h.sheets.CommerceFoto.writes:0;}
 /* Records every table read, to prove a repeated photo is served from the per-image cache. */
 function trackReads(){h.run("var colorBase=pkStore_,colorReads=[];pkStore_=function(){var s=colorBase();if(!s.colorTracked){var read=s.read;s.read=function(n){colorReads.push(n);return read(n);};s.colorTracked=true;}return s;};void 0;");return {reset(){h.run('colorReads.length=0;void 0;');},recordRead(){return h.run('colorReads.indexOf("CommerceRecord")')!==-1;},count(name){return h.run('colorReads.filter(function(n){return n==='+JSON.stringify(name)+';}).length');}};}
 return {h,owner,call,good,bad,raw,colors,stored,photos,photoRows,photo,hash,fotoId,forgetImages,images,state,masters,writes,photoWrites,trackReads};
}
/* The next row write of one sheet throws: before it reaches Sheets (lost), or after it (the answer is lost).
   Returns a function that restores the sheet and tells whether the write was hit. */
function breakWrite(h,name,after=false){const sheet=h.sheets[name],original=sheet.getRange;let thrown=false;
 sheet.getRange=function(...args){const range=original.apply(this,args),write=range.setValues;range.setValues=function(rows){if(thrown||args[0]<2)return write.call(this,rows);thrown=true;if(after)write.call(this,rows);throw Error('simulated '+(after?'interrupted':'lost')+' '+name+' write');};return range;};
 return ()=>{sheet.getRange=original;return thrown;};}
/* The next row removal of one sheet is lost before it reaches Sheets. */
function breakRemoval(h,name){const sheet=h.sheets[name],original=sheet.deleteRow;let thrown=false;
 sheet.deleteRow=function(...args){if(thrown)return original.apply(this,args);thrown=true;throw Error('simulated lost '+name+' removal');};
 return ()=>{sheet.deleteRow=original;return thrown;};}
const PIC='data:image/png;base64,AAAA',PIC2='data:image/jpeg;base64,BBBB',PIC3='data:image/webp;base64,CCCC';
function picture(length,type='jpeg',seed=''){const head='data:image/'+type+';base64,';return head+(String(seed)+'A'.repeat(length)).slice(0,length-head.length);}
function product(extra={}){return {id:'topi',nama:'Topi Fixture',supplierId:'supplier',model:'Baseball',harga:1000,gambar:'data:image/png;base64,PPPP',...extra};}
function color(extra={}){return {id:'w-olive',produkId:'topi',nama:'Olive',urutan:0,gambar:PIC,...extra};}
function edit(saved,extra={},more={}){return {record:{...saved,...extra},expectedRevision:saved.revision,...more};}
function removal(saved,extra={}){return {id:saved.id,expectedRevision:saved.revision,...extra};}
/* Counts physical reads of one sheet (row-cache hits do not open the sheet). */
function physicalReads(h,name){const sheet=h.sheets[name],original=sheet.getDataRange;let n=0;sheet.getDataRange=function(...args){n++;return original.apply(this,args);};return ()=>n;}

test('owner and admin add colours; the same request twice writes nothing new and stale revisions are fenced',()=>{
 const f=fixture();f.masters();f.h.events.length=0;
 const create={record:color()},first=f.good('saveCommerceColor',create).record;
 assert.ok(f.h.events.some(e=>e[0]==='lock'),'colour saves run inside the write lock');
 assert.equal(first.id,'w-olive');assert.equal(first.produkId,'topi');assert.equal(first.nama,'Olive');assert.equal(first.urutan,0);assert.equal(first.hasPicture,true);assert.equal(first.gambar,undefined);assert.equal(first.fotoHash,undefined);assert.match(first.revision,/^[a-f0-9]{16,}$/);
 const rows=f.colors();assert.equal(rows.length,1);assert.equal(rows[0].module,'pembelian');assert.equal(rows[0].parentId,'topi');
 const saved=JSON.parse(rows[0].data);assert.equal(saved.gambar,undefined,'the record holds no photo bytes');assert.equal(saved.fotoHash,f.hash(PIC));
 assert.equal(f.fotoId('w-olive',PIC),'w-olive.'+f.hash(PIC).slice(0,24));
 assert.deepEqual(f.photos(),[{id:f.fotoId('w-olive',PIC),warnaId:'w-olive',data:PIC,hash:f.hash(PIC),diubah:rows[0].diubah}]);
 ['_createHash','_createActor','_lastMutation'].forEach(k=>assert.equal(first[k],undefined));
 /* Lost response: the same create again answers with the stored colour and writes nothing. */
 let before=f.writes(),photoBefore=f.photoWrites();assert.deepEqual(f.good('saveCommerceColor',create).record,first);assert.equal(f.writes(),before);assert.equal(f.photoWrites(),photoBefore);assert.equal(f.colors().length,1);
 /* Another account sending the same create, or a different create with the same id, is a conflict. */
 f.bad('saveCommerceColor',create,/berubah/,ADMIN);f.bad('saveCommerceColor',{record:color({nama:'Olive Tua',gambar:PIC2})},/berubah/);f.bad('saveCommerceColor',{record:color({id:'w-new',gambar:PIC3}),expectedRevision:first.revision},/tidak ditemukan/);
 assert.equal(f.photoWrites(),photoBefore,'a refused save writes no photo');assert.deepEqual(f.photos().map(r=>[r.warnaId,r.data]),[['w-olive',PIC]]);
 const hitam=f.good('saveCommerceColor',{record:color({id:'w-hitam',nama:'Hitam',urutan:1,gambar:PIC2})},ADMIN).record;assert.equal(hitam.createdBy,'adminfixture');assert.equal(f.colors().length,2);assert.equal(f.photo('w-hitam').data,PIC2);
 /* Edit: photo kept when omitted, order number saved, revision moves on. */
 photoBefore=f.photoWrites();const change=edit(first,{nama:'Olive Army',urutan:5,gambar:undefined}),renamed=f.good('saveCommerceColor',change).record;
 assert.equal(renamed.nama,'Olive Army');assert.equal(renamed.urutan,5);assert.notEqual(renamed.revision,first.revision);assert.equal(f.stored('w-olive').data.fotoHash,f.hash(PIC));assert.equal(f.photo('w-olive').data,PIC);assert.equal(f.photoWrites(),photoBefore);assert.equal(f.stored('w-olive').row.dibuat,rows[0].dibuat);
 before=f.writes();assert.deepEqual(f.good('saveCommerceColor',change).record,renamed,'exact edit replay answers with the stored colour');assert.equal(f.writes(),before);
 f.bad('saveCommerceColor',edit(first,{nama:'Olive Muda'}),/berubah/);f.bad('saveCommerceColor',{record:{...renamed,nama:'Tanpa revisi'}},/berubah/);f.bad('saveCommerceColor',edit(renamed,{nama:'Stale',gambar:PIC3},{expectedRevision:'stale'}),/berubah/);
 assert.equal(f.photoWrites(),photoBefore,'a stale revision writes no photo');assert.equal(f.photo('w-olive').data,PIC);
 /* An omitted order number keeps the saved one on edit and is 0 on create. */
 const kept=f.good('saveCommerceColor',edit(renamed,{urutan:undefined,nama:'Olive'})).record;assert.equal(kept.urutan,5);
 assert.equal(f.good('saveCommerceColor',{record:{id:'w-hijau',produkId:'topi',nama:'Hijau Army',gambar:PIC3}}).record.urutan,0);
 for(const urutan of [-1,1000,1.5,'x','1e2',true,[5]])f.bad('saveCommerceColor',edit(kept,{urutan}),/Urutan warna/);
 assert.equal(f.good('saveCommerceColor',edit(kept,{urutan:'999'})).record.urutan,999);
 f.bad('saveCommerceColor',{record:color({id:'../x'})},/tidak sah/);f.bad('saveCommerceColor',{record:color({id:'w-x',produkId:'../x'})},/tidak sah/);
 assert.deepEqual(f.photos().map(r=>r.warnaId).sort(),['w-hijau','w-hitam','w-olive']);
});

test('colour names are required, at most 60 characters and unique per product after normalising spaces and case',()=>{
 const f=fixture();f.masters();f.good('saveCommerceProduct',{record:product({id:'kaos',nama:'Kaos Fixture'})});
 for(const nama of ['','   ',undefined,null,42,'x'.repeat(61)])f.bad('saveCommerceColor',{record:color({nama})},/Nama warna/);
 assert.equal(f.colors().length,0);assert.equal(f.photos().length,0);
 assert.equal(f.good('saveCommerceColor',{record:color({id:'w-long',nama:'x'.repeat(60)})}).record.nama,'x'.repeat(60));
 const army=f.good('saveCommerceColor',{record:color({id:'w-army',nama:'  Hijau Army  '})}).record;assert.equal(army.nama,'Hijau Army','stored trimmed, as entered');
 for(const nama of ['hijau army',' HIJAU   ARMY ','Hijau\tArmy'])f.bad('saveCommerceColor',{record:color({id:'w-dup',nama})},/sudah ada/);
 assert.equal(f.photo('w-dup'),undefined,'a refused duplicate leaves no photo row');
 f.good('saveCommerceColor',{record:color({id:'w-kaos-army',produkId:'kaos',nama:'Hijau Army'})});
 const navy=f.good('saveCommerceColor',{record:color({id:'w-navy',nama:'Navy'})}).record;
 f.bad('saveCommerceColor',edit(navy,{nama:'HIJAU ARMY'}),/sudah ada/);
 const recased=f.good('saveCommerceColor',edit(army,{nama:'hijau ARMY'})).record;assert.equal(recased.nama,'hijau ARMY','the colour itself is not a duplicate');
 /* A removed colour frees its name for a new colour. */
 f.good('deleteCommerceColor',removal(recased));f.good('saveCommerceColor',{record:color({id:'w-army2',nama:'Hijau Army'})});
 assert.equal(f.colors().length,5);assert.deepEqual(f.photos().map(r=>r.warnaId).sort(),['w-army2','w-kaos-army','w-long','w-navy']);
});

test('one product holds at most 24 colours; removed colours do not count and other products are separate',()=>{
 const f=fixture();f.masters();f.good('saveCommerceProduct',{record:product({id:'kaos',nama:'Kaos Fixture'})});
 const saved=[];for(let i=0;i<24;i++)saved.push(f.good('saveCommerceColor',{record:color({id:'w'+i,nama:'Warna '+i,urutan:i})}).record);
 f.bad('saveCommerceColor',{record:color({id:'w24',nama:'Warna 24'})},/24/);assert.equal(f.colors().length,24);assert.equal(f.photo('w24'),undefined);
 f.good('saveCommerceColor',edit(saved[3],{nama:'Warna tiga'}));/* an existing colour can still be edited at the limit */
 f.good('saveCommerceColor',{record:color({id:'kaos-w',produkId:'kaos',nama:'Warna 24'})});
 f.good('deleteCommerceColor',removal(saved[0]));f.good('saveCommerceColor',{record:color({id:'w24',nama:'Warna 24'})});
 f.bad('saveCommerceColor',{record:color({id:'w25',nama:'Warna 25'})},/24/);
 assert.equal(f.state().warna.filter(w=>w.produkId==='topi'&&!w.deleted).length,24);
 assert.equal(f.photos().length,25,'24 live colours of topi and one of kaos; the removed colour left no photo');
});

test('product and colour ids never collide, so both photos can share one image map',()=>{
 const f=fixture();f.masters();const before=JSON.stringify(f.raw('CommerceRecord'));
 f.bad('saveCommerceColor',{record:color({id:'topi'})},/bentrok/);assert.equal(JSON.stringify(f.raw('CommerceRecord')),before);assert.equal(f.photos().length,0);
 f.good('saveCommerceColor',{record:color({id:'shared-id'})});const after=JSON.stringify(f.raw('CommerceRecord'));
 f.bad('saveCommerceProduct',{record:product({id:'shared-id',nama:'Second product'})},/bentrok/);assert.equal(JSON.stringify(f.raw('CommerceRecord')),after);
 /* The existing product still saves under its own id. */
 const p=f.state().products[0];f.good('saveCommerceProduct',{record:{...p,nama:'Topi renamed'},expectedRevision:p.revision});
});

test('a colour needs an existing product that is not deleted and stays with that product',()=>{
 const f=fixture();f.masters();f.good('saveCommerceProduct',{record:product({id:'kaos',nama:'Kaos Fixture'})});
 f.bad('saveCommerceColor',{record:color({produkId:'absent'})},/tidak ditemukan/);f.bad('saveCommerceColor',{record:color({produkId:undefined})},/tidak sah/);assert.equal(f.photos().length,0);
 const olive=f.good('saveCommerceColor',{record:color()}).record;f.bad('saveCommerceColor',edit(olive,{produkId:'kaos'}),/dipindah/);
 const hitam=f.good('saveCommerceColor',{record:color({id:'w-hitam',nama:'Hitam',gambar:PIC2})}).record;
 const p=f.state().products.find(x=>x.id==='topi');f.good('deleteCommerceProduct',{id:'topi',expectedRevision:p.revision});const frozen=JSON.stringify(f.raw('CommerceRecord')),frozenPhotos=JSON.stringify(f.photos());
 f.bad('saveCommerceColor',{record:color({id:'w-new',nama:'Merah'})},/sudah dihapus/);
 f.bad('saveCommerceColor',edit(olive,{nama:'Olive baru',gambar:PIC3}),/sudah dihapus/);
 f.bad('deleteCommerceColor',removal(hitam),/sudah dihapus/);
 assert.equal(JSON.stringify(f.raw('CommerceRecord')),frozen,'the colours of a removed product stay frozen');assert.equal(JSON.stringify(f.photos()),frozenPhotos,'and so do their photos');
 /* A lost-response retry of a save made before the product was removed answers without writing. */
 const before=f.writes();assert.deepEqual(f.good('saveCommerceColor',{record:color()}).record,olive);assert.equal(f.writes(),before);
 const listed=f.state().warna;assert.deepEqual(listed.map(w=>w.id).sort(),['w-hitam','w-olive']);assert.ok(listed.every(w=>!w.deleted&&w.hasPicture));
 assert.deepEqual(f.good('getCommerceImages',{items:[{id:'w-hitam',rev:hitam.revision.slice(0,16)}]}).images,{'w-hitam':PIC2});
});

test('a photo is required on create, kept when left out on edit, and only small JPEG/PNG/WebP data is accepted',()=>{
 const f=fixture();f.masters();
 for(const gambar of [undefined,'',null])f.bad('saveCommerceColor',{record:color({gambar})},/Foto warna wajib/);
 for(const gambar of [picture(48001),'javascript:alert(1)','data:image/gif;base64,AAAA','data:text/html;base64,AAAA','data:image/png;base64,AA<script>','https://example.invalid/x.png',{src:PIC}])f.bad('saveCommerceColor',{record:color({gambar})},/Gambar harus/);
 assert.equal(f.colors().length,0);assert.equal(f.photos().length,0);
 const max=picture(48000),saved=f.good('saveCommerceColor',{record:color({gambar:max})}).record;assert.equal(f.photo('w-olive').data,max);assert.equal(f.stored('w-olive').data.fotoHash,f.hash(max));
 for(const gambar of ['',null])f.bad('saveCommerceColor',edit(saved,{gambar}),/Foto warna wajib/);
 f.bad('saveCommerceColor',edit(saved,{gambar:picture(48001,'png')}),/Gambar harus/);assert.equal(f.photo('w-olive').data,max);
 const kept=f.good('saveCommerceColor',edit(saved,{nama:'Olive Tua',gambar:undefined})).record;assert.equal(f.photo('w-olive').data,max);assert.equal(kept.hasPicture,true);
 const replaced=f.good('saveCommerceColor',edit(kept,{gambar:PIC3})).record;assert.equal(f.photo('w-olive').data,PIC3);assert.equal(f.photo('w-olive').hash,f.hash(PIC3));assert.equal(f.photos().length,1);
 assert.deepEqual(f.good('getCommerceImages',{items:[{id:'w-olive',rev:replaced.revision.slice(0,16)}]}).images,{'w-olive':PIC3});
});

test('colour photo bytes live in CommerceFoto: refused, stale and replayed saves write no photo; edits keep or replace it',()=>{
 const f=fixture();f.masters();
 const create={record:color()},first=f.good('saveCommerceColor',create).record;let count=f.photoWrites();
 assert.equal(f.photo('w-olive').hash,f.stored('w-olive').data.fotoHash);
 f.good('saveCommerceColor',create);assert.equal(f.photoWrites(),count,'an exact create replay writes no photo');
 f.bad('saveCommerceColor',{record:color({gambar:PIC2})},/berubah/);f.bad('saveCommerceColor',edit(first,{gambar:PIC2},{expectedRevision:'stale'}),/berubah/);f.bad('saveCommerceColor',edit(first,{gambar:PIC2},{expectedRevision:undefined}),/berubah/);
 assert.equal(f.photoWrites(),count);assert.equal(f.photo('w-olive').data,PIC);
 /* Left out: no photo write. The same photo sent again: no photo write either. */
 const renamed=f.good('saveCommerceColor',edit(first,{nama:'Olive Tua',gambar:undefined})).record;assert.equal(f.photoWrites(),count);
 const same=f.good('saveCommerceColor',edit(renamed,{urutan:3,gambar:PIC})).record;assert.equal(f.photoWrites(),count);assert.equal(same.urutan,3);assert.equal(f.photo('w-olive').data,PIC);
 /* A new photo is a new row; the old row goes once the record points to the new one. The revision moves on,
    and the whole save reads the photo table from Sheets once. */
 const request=edit(same,{gambar:PIC2}),fotoReads=physicalReads(f.h,'CommerceFoto'),readsBefore=fotoReads(),replaced=f.good('saveCommerceColor',request).record;assert.equal(fotoReads()-readsBefore,1);
 assert.notEqual(replaced.revision,same.revision);assert.equal(f.photos().length,1);assert.equal(f.photo('w-olive').id,f.fotoId('w-olive',PIC2));assert.equal(f.photo('w-olive').data,PIC2);assert.equal(f.photo('w-olive').hash,f.hash(PIC2));assert.equal(f.stored('w-olive').data.fotoHash,f.hash(PIC2));
 count=f.photoWrites();const writes=f.writes();assert.deepEqual(f.good('saveCommerceColor',request).record,replaced,'an exact edit replay answers the stored colour');assert.equal(f.photoWrites(),count);assert.equal(f.writes(),writes);
 assert.deepEqual(f.good('getCommerceImages',{items:[{id:'w-olive',rev:replaced.revision.slice(0,16)}]}).images,{'w-olive':PIC2});
 /* The photo goes first: a record write lost before it reached Sheets is finished by the exact retry, without a second photo write. */
 const restore=breakWrite(f.h,'CommerceRecord');
 const lost={record:color({id:'w-lost',nama:'Lost',gambar:PIC3})};f.bad('saveCommerceColor',lost,/lost CommerceRecord write/);assert.equal(restore(),true);
 assert.equal(f.stored('w-lost'),undefined);assert.equal(f.photo('w-lost').hash,f.hash(PIC3));count=f.photoWrites();
 const healed=f.good('saveCommerceColor',lost).record;assert.equal(f.photoWrites(),count);assert.equal(healed.hasPicture,true);assert.equal(f.stored('w-lost').data.fotoHash,f.hash(PIC3));
 assert.deepEqual(f.good('getCommerceImages',{items:[{id:'w-lost',rev:healed.revision.slice(0,16)}]}).images,{'w-lost':PIC3});
});

test('a photo replacement whose record write is lost keeps the old photo served, and the exact retry finishes it',()=>{
 const f=fixture();f.masters();const saved=f.good('saveCommerceColor',{record:color()}).record,request=edit(saved,{gambar:PIC2});
 const restore=breakWrite(f.h,'CommerceRecord'),lost=f.bad('saveCommerceColor',request,/lost CommerceRecord write/);assert.equal(lost.uncertain,true);assert.equal(restore(),true);
 /* The record still points at the old photo, whose row is untouched; the new photo waits beside it. */
 assert.equal(f.state().warna[0].revision,saved.revision);assert.equal(f.stored('w-olive').data.fotoHash,f.hash(PIC));
 assert.deepEqual(f.photoRows('w-olive').map(r=>[r.id,r.data]).sort(),[[f.fotoId('w-olive',PIC),PIC],[f.fotoId('w-olive',PIC2),PIC2]].sort());
 f.forgetImages();assert.deepEqual(f.images('w-olive',saved.revision),{'w-olive':PIC});
 /* The same request again writes only the record, then removes the old photo row. */
 const writes=f.writes(),photoWrites=f.photoWrites(),done=f.good('saveCommerceColor',request).record;
 assert.equal(f.writes(),writes+1);assert.equal(f.photoWrites(),photoWrites+1,'one removal, no second photo write');assert.notEqual(done.revision,saved.revision);
 assert.deepEqual(f.photos().map(r=>[r.id,r.data]),[[f.fotoId('w-olive',PIC2),PIC2]]);assert.deepEqual(f.images('w-olive',done.revision),{'w-olive':PIC2});
});

test('after a lost photo replacement, a photo-less edit by someone else keeps the old photo and the stale retry writes no photo',()=>{
 const f=fixture();f.masters();const saved=f.good('saveCommerceColor',{record:color()}).record,request=edit(saved,{gambar:PIC2});
 assert.deepEqual(f.images('w-olive',saved.revision),{'w-olive':PIC});
 const restore=breakWrite(f.h,'CommerceRecord');f.bad('saveCommerceColor',request,/lost CommerceRecord write/);assert.equal(restore(),true);assert.equal(f.photoRows('w-olive').length,2);
 /* Another account renames the colour from the same revision without sending a photo. */
 const renamed=f.good('saveCommerceColor',edit(saved,{nama:'Olive Army',gambar:undefined}),ADMIN).record;assert.equal(renamed.hasPicture,true);assert.notEqual(renamed.revision,saved.revision);
 assert.equal(f.stored('w-olive').data.fotoHash,f.hash(PIC));assert.deepEqual(f.images('w-olive',renamed.revision),{'w-olive':PIC},'the old photo is served for the new revision');
 f.forgetImages();assert.deepEqual(f.images('w-olive',renamed.revision),{'w-olive':PIC},'also once the per-image cache is gone');
 assert.deepEqual(f.photos().map(r=>r.id),[f.fotoId('w-olive',PIC)],'the rename removed the photo no record points to');
 /* The exact retry of the lost replacement is now stale: refused, no photo written. */
 const writes=f.writes(),photoWrites=f.photoWrites();f.bad('saveCommerceColor',request,/berubah/);assert.equal(f.writes(),writes);assert.equal(f.photoWrites(),photoWrites);
 assert.deepEqual(f.photos().map(r=>[r.id,r.data]),[[f.fotoId('w-olive',PIC),PIC]]);f.forgetImages();assert.deepEqual(f.images('w-olive',renamed.revision),{'w-olive':PIC});
 /* The owner picks the new photo again from the current revision: it is saved and the old row goes. */
 const again=f.good('saveCommerceColor',edit(renamed,{gambar:PIC2})).record;assert.deepEqual(f.photos().map(r=>[r.id,r.data]),[[f.fotoId('w-olive',PIC2),PIC2]]);assert.deepEqual(f.images('w-olive',again.revision),{'w-olive':PIC2});
});

test('a photo replacement whose old-row removal is lost serves only the new photo, and the next write removes the old row',()=>{
 const f=fixture();f.masters();const saved=f.good('saveCommerceColor',{record:color()}).record,request=edit(saved,{gambar:PIC2});
 let restore=breakRemoval(f.h,'CommerceFoto');const lost=f.bad('saveCommerceColor',request,/lost CommerceFoto removal/);assert.equal(lost.uncertain,true);assert.equal(restore(),true);
 /* The record moved on to the new photo before the removal was tried. */
 const live=f.state().warna[0];assert.notEqual(live.revision,saved.revision);assert.equal(f.stored('w-olive').data.fotoHash,f.hash(PIC2));
 assert.deepEqual(f.photoRows('w-olive').map(r=>r.id).sort(),[f.fotoId('w-olive',PIC),f.fotoId('w-olive',PIC2)].sort());
 f.forgetImages();assert.deepEqual(f.images('w-olive',live.revision),{'w-olive':PIC2});assert.deepEqual(f.images('w-olive',saved.revision),{'w-olive':PIC2},'an old revision gets the current photo, never the old row');
 assert.equal(Object.keys(f.h.cached).some(k=>k.endsWith('cm.w-olive.'+saved.revision.slice(0,16))),false,'and it is not cached under the old revision');
 /* The exact retry answers the saved colour without a record write and removes the old row. */
 const writes=f.writes(),done=f.good('saveCommerceColor',request).record;assert.equal(done.revision,live.revision);assert.equal(f.writes(),writes);assert.deepEqual(f.photos().map(r=>r.id),[f.fotoId('w-olive',PIC2)]);
 /* The same once more, finished this time by someone else's photo-less edit. */
 restore=breakRemoval(f.h,'CommerceFoto');f.bad('saveCommerceColor',edit(done,{gambar:PIC3}),/lost CommerceFoto removal/);assert.equal(restore(),true);assert.equal(f.photoRows('w-olive').length,2);
 const current=f.state().warna[0],renamed=f.good('saveCommerceColor',edit(current,{nama:'Olive Tua',gambar:undefined}),ADMIN).record;
 assert.deepEqual(f.photos().map(r=>[r.id,r.data]),[[f.fotoId('w-olive',PIC3),PIC3]]);f.forgetImages();assert.deepEqual(f.images('w-olive',renamed.revision),{'w-olive':PIC3});
});

test('cutters, old workflows and old app versions cannot save or delete colours',()=>{
 const f=fixture();f.masters();const saved=f.good('saveCommerceColor',{record:color()}).record,before=JSON.stringify(f.raw('CommerceRecord')),photos=JSON.stringify(f.photos());
 f.bad('saveCommerceColor',{record:color({id:'w-cut',nama:'Cut'})},/owner|admin/,CUTTER);f.bad('deleteCommerceColor',removal(saved),/owner|admin/,CUTTER);
 f.bad('getCommerceImages',{items:[{id:saved.id,rev:saved.revision.slice(0,16)}]},/owner|admin/,CUTTER);f.bad('getCommerceState',{module:'pembelian'},/owner|admin/,CUTTER);
 for(const [action,p] of [['saveCommerceColor',{record:color({id:'w-old',nama:'Old'})}],['deleteCommerceColor',removal(saved)]]){
  f.bad(action,{...p,workflowVersion:1},/Versi/);f.bad(action,{...p,workflowVersion:undefined},/Versi/);
  f.bad(action,{...p,clientVersion:'1.5.32'},/versi|Muat|muat/);
 }
 assert.equal(JSON.stringify(f.raw('CommerceRecord')),before);assert.equal(JSON.stringify(f.photos()),photos);
 f.h.run("pkStore_().lock(function(){pkStore_().update('Pegawai','adminfixture',{aktif:false});});void 0;");f.bad('saveCommerceColor',{record:color({id:'w-off',nama:'Off'})},/aktif|sesi|masuk/i,ADMIN);
 assert.equal(JSON.stringify(f.raw('CommerceRecord')),before);assert.equal(JSON.stringify(f.photos()),photos);
});

test('the purchase page lists colours without photos, and every withState reply carries them',()=>{
 const f=fixture();f.masters();const big=picture(4000);
 const saved=f.good('saveCommerceColor',{record:color({gambar:big}),withState:true});
 assert.equal(saved.record.hasPicture,true);assert.equal(saved.record.gambar,undefined);assert.equal(saved.record.fotoHash,undefined);assert.equal(saved.commerce.module,'pembelian');
 assert.equal(saved.commerce.warna.length,1);assert.equal(saved.commerce.warna[0].revision,saved.record.revision);assert.equal(saved.commerce.warna[0].hasPicture,true);assert.equal(saved.commerce.warna[0].gambar,undefined);assert.equal(saved.commerce.warna[0].fotoHash,undefined);
 assert.equal(JSON.stringify(saved).includes(big),false);
 const listed=f.state();assert.deepEqual(listed.warna,saved.commerce.warna);assert.equal(JSON.stringify(listed).includes(big),false);assert.deepEqual(Object.keys(listed).sort(),['actor','module','orders','products','suppliers','version','warna']);
 assert.equal(listed.products.length,1);assert.equal(listed.products[0].id,'topi');assert.equal(listed.products[0].hasPicture,true);
 assert.equal(f.good('saveCommerceColor',{record:color({id:'w-two',nama:'Hitam'})}).commerce,undefined,'no page unless asked');
 const p=listed.products[0],productReply=f.good('saveCommerceProduct',{record:{...p,nama:'Topi renamed'},expectedRevision:p.revision,withState:true});assert.equal(productReply.commerce.warna.length,2);
 const w=f.state().warna.find(x=>x.id==='w-two'),removed=f.good('deleteCommerceColor',removal(w,{withState:true}));assert.equal(removed.record.deleted,true);assert.equal(removed.record.hasPicture,undefined);
 const tomb=removed.commerce.warna.find(x=>x.id==='w-two');assert.equal(tomb.deleted,true);assert.equal(tomb.hasPicture,undefined,'a removed colour has no photo');assert.equal(JSON.stringify(removed).includes(big),false);
 assert.equal(f.state('nota').warna,undefined);f.good('getCommerceState',{module:'hpp'});
});

test('colour photos come by id and revision with product photos, and a repeated request is served from the cache',()=>{
 const f=fixture(),p=f.masters(),olive=f.good('saveCommerceColor',{record:color()}).record,hitam=f.good('saveCommerceColor',{record:color({id:'w-hitam',nama:'Hitam',gambar:PIC2})}).record;
 const wanted={items:[{id:'topi',rev:p.revision.slice(0,16)},{id:'w-olive',rev:olive.revision.slice(0,16)},{id:'w-hitam',rev:hitam.revision.slice(0,16)}]},reads=f.trackReads();
 assert.deepEqual(f.good('getCommerceImages',wanted).images,{topi:'data:image/png;base64,PPPP','w-olive':PIC,'w-hitam':PIC2});assert.equal(reads.recordRead(),true);assert.equal(reads.count('CommerceFoto'),1,'one read of the photo table serves every colour');
 reads.reset();assert.deepEqual(f.good('getCommerceImages',wanted).images,{topi:'data:image/png;base64,PPPP','w-olive':PIC,'w-hitam':PIC2});assert.equal(reads.recordRead(),false,'a repeated photo comes from the per-image cache');assert.equal(reads.count('CommerceFoto'),0);
 assert.ok(Object.keys(f.h.cached).some(k=>k.endsWith('cm.w-olive.'+olive.revision.slice(0,16))));
 /* Only products asked: the photo table is not read. */
 const renamed=f.good('saveCommerceProduct',{record:{...f.state().products[0],nama:'Topi baru'},expectedRevision:f.state().products[0].revision}).record;
 reads.reset();assert.deepEqual(f.good('getCommerceImages',{items:[{id:'topi',rev:renamed.revision.slice(0,16)}]}).images,{topi:'data:image/png;base64,PPPP'});assert.equal(reads.count('CommerceFoto'),0);
 /* A new photo has a new revision, so it gets its own cache entry. */
 const changed=f.good('saveCommerceColor',edit(olive,{gambar:PIC3})).record;
 reads.reset();assert.deepEqual(f.good('getCommerceImages',{items:[{id:'w-olive',rev:changed.revision.slice(0,16)}]}).images,{'w-olive':PIC3});assert.equal(reads.recordRead(),true);assert.equal(reads.count('CommerceFoto'),1);
 reads.reset();assert.deepEqual(f.good('getCommerceImages',{items:[{id:'w-olive',rev:changed.revision.slice(0,16)}]}).images,{'w-olive':PIC3});assert.equal(reads.recordRead(),false);assert.equal(reads.count('CommerceFoto'),0);
 assert.deepEqual(f.good('getCommerceImages',{items:[{id:'w-absent',rev:'abcdef0123456789'}]}).images,{});
 f.bad('getCommerceImages',{items:[{id:'w-olive',rev:'../x'}]},/tidak sah/);
 /* A photo row whose hash does not match the record is not served, nor cached. */
 const merah=f.good('saveCommerceColor',{record:color({id:'w-merah',nama:'Merah',gambar:PIC2})}).record,ask={items:[{id:'w-merah',rev:merah.revision.slice(0,16)}]};
 const merahFoto=JSON.stringify(f.fotoId('w-merah',PIC2)),row=id=>"{id:"+id+",warnaId:'w-merah',data:"+JSON.stringify(PIC2)+",hash:coreCommerceHash("+JSON.stringify(PIC2)+"),diubah:''}";
 f.h.run("pkStore_().lock(function(){pkStore_().update('CommerceFoto',"+merahFoto+",{hash:'bukan-hash-foto'});});void 0;");
 assert.deepEqual(f.good('getCommerceImages',ask).images,{});assert.equal(Object.keys(f.h.cached).some(k=>k.endsWith('cm.w-merah.'+merah.revision.slice(0,16))),false);
 f.h.run("pkStore_().lock(function(){pkStore_().remove('CommerceFoto',"+merahFoto+");});void 0;");assert.deepEqual(f.good('getCommerceImages',ask).images,{},'a missing photo row is not served either');
 /* Only the row the record's fotoHash addresses is served, not another row of the colour with the same bytes. */
 f.h.run("pkStore_().lock(function(){pkStore_().append('CommerceFoto',"+row("'w-merah'")+");});void 0;");assert.deepEqual(f.good('getCommerceImages',ask).images,{});
 f.h.run("pkStore_().lock(function(){pkStore_().remove('CommerceFoto','w-merah');pkStore_().append('CommerceFoto',"+row(merahFoto)+");});void 0;");
 assert.deepEqual(f.good('getCommerceImages',ask).images,{'w-merah':PIC2});
});

test('colour delete keeps a metadata tombstone, removes its photo row, replays without a write and is fenced by revision',()=>{
 const f=fixture();f.masters();let olive=f.good('saveCommerceColor',{record:color()}).record;const source=f.stored('w-olive').row;f.good('saveCommerceColor',{record:color({id:'w-hitam',nama:'Hitam',gambar:PIC2})});
 f.bad('deleteCommerceColor',{id:'w-absent',expectedRevision:olive.revision},/tidak ditemukan/);
 for(const expectedRevision of ['',undefined,'stale'])f.bad('deleteCommerceColor',removal(olive,{expectedRevision}),/berubah/);
 const edited=f.good('saveCommerceColor',edit(olive,{nama:'Olive Tua'})).record;f.bad('deleteCommerceColor',removal(olive),/berubah/);/* an edit on another device fences the delete */
 assert.equal(f.photo('w-olive').data,PIC,'a refused delete keeps the photo');
 const request=removal(edited),out=f.good('deleteCommerceColor',request,ADMIN).record;
 assert.equal(out.deleted,true);assert.equal(out.deletedBy,'adminfixture');assert.equal(out.deletedFromRevision,edited.revision);assert.ok(out.deletedAt);assert.notEqual(out.revision,edited.revision);assert.equal(out.hasPicture,undefined);assert.equal(out.gambar,undefined);assert.equal(out.nama,'Olive Tua');
 const kept=f.stored('w-olive');assert.equal(kept.row.id,source.id);assert.equal(kept.row.parentId,'topi');assert.equal(kept.row.dibuat,source.dibuat);assert.equal(kept.row.dibuatOleh,source.dibuatOleh);assert.equal(kept.data.gambar,undefined);assert.equal(kept.data.fotoHash,undefined);assert.equal(kept.data.deleted,true);assert.equal(f.colors().length,2);
 assert.equal(f.photo('w-olive'),undefined,'no photo stays behind');assert.deepEqual(f.photos().map(r=>r.warnaId),['w-hitam'],'other colours keep their photo');
 const listed=f.state().warna.find(w=>w.id==='w-olive');assert.equal(listed.deleted,true);assert.equal(listed.revision,out.revision);assert.equal(listed.hasPicture,undefined);
 assert.deepEqual(f.good('getCommerceImages',{items:[{id:'w-olive',rev:out.revision.slice(0,16)},{id:'w-olive',rev:edited.revision.slice(0,16)}]}).images,{});
 /* The same request again (lost response) answers the tombstone without a write; anyone else is told it is gone. */
 const before=f.writes(),photoBefore=f.photoWrites(),again=f.good('deleteCommerceColor',request,ADMIN);assert.deepEqual(again.record,out);assert.equal(f.writes(),before);assert.equal(f.photoWrites(),photoBefore);
 f.bad('deleteCommerceColor',request,/sudah dihapus/);f.bad('deleteCommerceColor',removal(out),/sudah dihapus/,ADMIN);
 /* A deleted colour cannot be revived by a stale edit, an edit of the tombstone or a create replay. */
 for(const input of [{record:color()},edit(edited,{nama:'Olive'}),edit(out,{deleted:false,gambar:PIC3})])f.bad('saveCommerceColor',input,/sudah dihapus/);
 assert.equal(f.writes(),before);assert.equal(f.photoWrites(),photoBefore);assert.equal(f.photo('w-olive'),undefined);assert.equal(f.raw('CommerceEvent').length,0);
});

test('a lost delete answer: the tombstone stands, and the exact retry removes the photo row without a second record write',()=>{
 const f=fixture();f.masters();const saved=f.good('saveCommerceColor',{record:color()}).record,sheet=f.h.sheets.CommerceRecord,restore=breakWrite(f.h,'CommerceRecord',true);
 const intent=removal(saved);f.bad('deleteCommerceColor',intent,/interrupted CommerceRecord write/);assert.equal(restore(),true);const writes=sheet.writes,photoWrites=f.photoWrites();
 /* The tombstone went first; the photo row it did not reach has no record pointing to it and is not served. */
 const tomb=f.stored('w-olive');assert.equal(tomb.data.deleted,true);assert.equal(tomb.data.fotoHash,undefined);assert.equal(f.photoRows('w-olive').length,1);
 f.forgetImages();assert.deepEqual(f.images('w-olive',saved.revision),{});assert.deepEqual(f.images('w-olive',f.state().warna[0].revision),{});
 const out=f.good('deleteCommerceColor',intent);assert.equal(out.record.deleted,true);assert.equal(sheet.writes,writes,'no second record write');assert.equal(f.photoWrites(),photoWrites+1,'the retry removes the photo row');assert.equal(f.photos().length,0);
 f.good('deleteCommerceColor',intent);assert.equal(sheet.writes,writes);assert.equal(f.photoWrites(),photoWrites+1,'a further retry writes nothing');
});

test('a delete whose record write is lost before Sheets keeps the colour live with its photo, and the exact retry finishes it',()=>{
 const f=fixture();f.masters();const saved=f.good('saveCommerceColor',{record:color()}).record,restore=breakWrite(f.h,'CommerceRecord'),photoWrites=f.photoWrites();
 const intent=removal(saved);const lost=f.bad('deleteCommerceColor',intent,/lost CommerceRecord write/);assert.equal(lost.uncertain,true);assert.equal(restore(),true);
 assert.equal(f.stored('w-olive').data.deleted,undefined,'the colour is still live');assert.equal(f.photo('w-olive').data,PIC,'and keeps its photo: the tombstone goes first');assert.equal(f.photoWrites(),photoWrites);
 f.forgetImages();assert.deepEqual(f.images('w-olive',saved.revision),{'w-olive':PIC});
 const out=f.good('deleteCommerceColor',intent).record;assert.equal(out.deleted,true);assert.equal(f.stored('w-olive').data.deleted,true);assert.equal(f.photos().length,0);
});

test('a delete whose photo removal is lost keeps the tombstone, serves nothing, and the same delete again removes the row',()=>{
 const f=fixture();f.masters();const saved=f.good('saveCommerceColor',{record:color()}).record,hitam=f.good('saveCommerceColor',{record:color({id:'w-hitam',nama:'Hitam',gambar:PIC2})}).record;
 assert.deepEqual(f.images('w-olive',saved.revision),{'w-olive':PIC});
 const intent=removal(saved),restore=breakRemoval(f.h,'CommerceFoto'),lost=f.bad('deleteCommerceColor',intent,/lost CommerceFoto removal/);assert.equal(lost.uncertain,true);assert.equal(restore(),true);
 const tomb=f.stored('w-olive');assert.equal(tomb.data.deleted,true);assert.equal(tomb.data.fotoHash,undefined);assert.deepEqual(f.photoRows('w-olive').map(r=>r.id),[f.fotoId('w-olive',PIC)],'the orphan row is still there');
 const listed=f.state().warna.find(w=>w.id==='w-olive');assert.equal(listed.deleted,true);assert.equal(listed.hasPicture,undefined);
 f.forgetImages();assert.deepEqual(f.images('w-olive',listed.revision),{});assert.deepEqual(f.images('w-olive',saved.revision),{},'the old revision is not served either');
 /* Someone else is told the colour is gone and writes nothing; the same delete again finishes the cleanup. */
 const writes=f.writes(),photoWrites=f.photoWrites();f.bad('deleteCommerceColor',intent,/sudah dihapus/,ADMIN);assert.equal(f.photoWrites(),photoWrites);
 const out=f.good('deleteCommerceColor',intent).record;assert.equal(out.revision,listed.revision);assert.equal(f.writes(),writes,'no second record write');
 assert.deepEqual(f.photos().map(r=>r.warnaId),['w-hitam'],'only the live colour keeps a photo');assert.deepEqual(f.images('w-hitam',hitam.revision),{'w-hitam':PIC2});
});

test('colour writes never change the product row, its revision or the orders that use it',()=>{
 const f=fixture();f.masters();const productRow=()=>JSON.stringify(f.raw('CommerceRecord').find(r=>r.kind==='product')),before=productRow(),listed=JSON.stringify(f.state().products);
 const order=f.good('saveCommerceOrder',{record:{id:'order',produkId:'topi',items:[{id:'i1',nama:'Olive',jumlah:10},{id:'i2',nama:'Hitam',jumlah:5},{id:'i3',nama:'Hijau Army',jumlah:3}],hargaSatuan:1000,tanggalOrder:'2026-12-01'}}).record;
 const a=f.good('saveCommerceColor',{record:color()}).record,b=f.good('saveCommerceColor',{record:color({id:'w-hitam',nama:'Hitam',gambar:PIC2})}).record;
 f.good('saveCommerceColor',{record:color({id:'w-army',nama:'Hijau Army',gambar:PIC3})});f.good('saveCommerceColor',edit(a,{nama:'Olive',urutan:2}));f.good('deleteCommerceColor',removal(b));
 assert.equal(productRow(),before);assert.equal(JSON.stringify(f.state().products),listed);
 const now=f.state();assert.deepEqual(now.orders[0],order);assert.equal(now.orders[0].productName,'Topi Fixture');assert.deepEqual(now.orders[0].items.map(i=>i.nama),['Olive','Hitam','Hijau Army']);
 const again=f.good('saveCommerceOrder',{record:{...order,catatan:'Catatan'},expectedRevision:order.revision}).record;assert.equal(again.productName,'Topi Fixture');
});

test('the colour record stays under 2,000 characters with the largest photo, after edits and delete, without growing',()=>{
 const f=fixture();f.masters();const photo=picture(48000,'webp');let saved=f.good('saveCommerceColor',{record:color({nama:'Warna 0',gambar:photo})}).record;
 const sizes=[f.stored('w-olive').row.data.length];assert.equal(f.photo('w-olive').data.length,48000);
 for(let i=1;i<=5;i++){saved=f.good('saveCommerceColor',edit(saved,{nama:'Warna '+i})).record;sizes.push(f.stored('w-olive').row.data.length);}
 saved=f.good('saveCommerceColor',edit(saved,{nama:'Warna 5',gambar:picture(47000)})).record;sizes.push(f.stored('w-olive').row.data.length);
 assert.ok(sizes.every(n=>n<2000),String(sizes));assert.equal(new Set(sizes.slice(1,6)).size,1,'edits keep no history inside the row');
 assert.ok(Object.values(f.stored('w-olive').row).every(v=>String(v).length<2000),'no cell of the colour row holds photo bytes');
 f.good('deleteCommerceColor',removal(saved));const tomb=f.stored('w-olive');assert.ok(tomb.row.data.length<2000,String(tomb.row.data.length));assert.equal(tomb.data.gambar,undefined);assert.equal(f.photos().length,0);
 /* The photo cell itself fits the 49,000-character Sheets cell. */
 f.good('saveCommerceColor',{record:color({id:'w-max',nama:'Maks',gambar:picture(48000,'webp')})});const row=f.photo('w-max');assert.ok(Object.values(row).every(v=>String(v).length<49000));assert.ok(f.stored('w-max').row.data.length<2000);
});

test('the browser bundle and its demo store keep colour photos in CommerceFoto; a full browser storage drops them like Gambar',()=>{
 const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),start=html.search(/^\/\* =+\r?\n[ \t]+CORE\b/m),end=html.search(/^\/\* =+\r?\n[ \t]+UI bagian 1\b/m);
 assert.ok(start>=0&&end>start,'the generated CORE block of index.html');
 const c=vm.createContext({console});vm.runInContext(html.slice(start,end),c);
 vm.runInContext('var saved={},seq=0,limit=Infinity;var LS={get:function(k){return saved[k]||null;},set:function(k,v){if(v.length>limit)return false;saved[k]=v;return true;},del:function(k){delete saved[k];}};',c);
 vm.runInContext(html.slice(html.indexOf('function createLocalStore('),html.indexOf('/* aplikasi per divisi:')),c);
 vm.runInContext("function demoCore(){var s=createLocalStore('test-db');return {store:s,core:createCore(s,{now:function(){return new Date();},id:function(){return 'demoid'+(++seq);}})};}var demo=demoCore();",c);
 const call=(action,p)=>JSON.parse(JSON.stringify(vm.runInContext('demo.core.handle('+JSON.stringify(action)+','+JSON.stringify(p)+')',c)));
 const read=table=>JSON.parse(vm.runInContext('JSON.stringify(demo.store.read('+JSON.stringify(table)+'))',c));
 const token=call('setupOwner',{nama:'Owner',pin:'1234'}).token,w={token,workflowVersion:2};assert.ok(token);
 call('saveCommerceSupplier',{...w,record:{id:'supplier',nama:'Supplier'}});const p=call('saveCommerceProduct',{...w,record:product()}).record;
 const big=picture(30000),olive=call('saveCommerceColor',{...w,record:color({gambar:big})}).record;assert.equal(olive.hasPicture,true);
 const record=read('CommerceRecord').find(r=>r.kind==='warna'),data=JSON.parse(record.data);assert.equal(data.gambar,undefined);assert.ok(data.fotoHash);assert.ok(record.data.length<2000);
 assert.deepEqual(read('CommerceFoto').map(r=>[r.id,r.warnaId,r.data,r.hash]),[['w-olive.'+data.fotoHash.slice(0,24),'w-olive',big,data.fotoHash]]);
 const ask={...w,items:[{id:'topi',rev:p.revision.slice(0,16)},{id:'w-olive',rev:olive.revision.slice(0,16)}]};
 assert.deepEqual(call('getCommerceImages',ask).images,{topi:'data:image/png;base64,PPPP','w-olive':big});
 /* Browser storage full: the records are kept, photo bytes are not, as for Gambar. A reload then shows no colour photo. */
 vm.runInContext('limit=saved["test-db"].length+2000;',c);
 const hitam=call('saveCommerceColor',{...w,record:color({id:'w-hitam',nama:'Hitam',gambar:picture(30000,'png')})}).record;
 assert.deepEqual(read('CommerceFoto').map(r=>r.warnaId),['w-olive','w-hitam'],'this page still has both photos in memory');
 vm.runInContext('demo=demoCore();',c);assert.deepEqual(read('CommerceFoto'),[]);assert.equal(read('CommerceRecord').filter(r=>r.kind==='warna').length,2);
 assert.deepEqual(call('getCommerceImages',{...ask,items:[...ask.items,{id:'w-hitam',rev:hitam.revision.slice(0,16)}]}).images,{topi:'data:image/png;base64,PPPP'});
 /* A new photo in the demo replaces the colour's row; deleting a colour removes its photo row too. */
 vm.runInContext('limit=Infinity;',c);const again=call('saveCommerceColor',{...w,record:{...olive,gambar:big},expectedRevision:olive.revision}).record;assert.equal(read('CommerceFoto').length,1);
 const other=picture(30000,'webp'),swapped=call('saveCommerceColor',{...w,record:{...again,gambar:other},expectedRevision:again.revision}).record;
 assert.deepEqual(read('CommerceFoto').map(r=>[r.id,r.data]),[['w-olive.'+vm.runInContext('coreCommerceHash('+JSON.stringify(other)+')',c).slice(0,24),other]]);
 assert.equal(call('getCommerceImages',{...w,items:[{id:'w-olive',rev:swapped.revision.slice(0,16)}]}).images['w-olive'],other);
 assert.equal(call('deleteCommerceColor',{...w,id:'w-olive',expectedRevision:swapped.revision}).record.deleted,true);assert.deepEqual(read('CommerceFoto'),[]);
});

/* 88 colour photos near the real size limit. Kept inside CommerceRecord they would make it about 4.2 million
   characters, over the 40 cache parts of 80,000 characters, so every page load would read Sheets again. */
test('a realistic catalogue keeps CommerceRecord in the row cache whatever the colour photo size, and colour photos are never row-cached',()=>{
 const f=fixture();f.good('saveCommerceSupplier',{record:{id:'supplier',nama:'Supplier'}});
 const names=['Hitam','Olive','Navy','Abu-abu'],warna=[],size=40000;
 for(let i=0;i<22;i++)f.good('saveCommerceProduct',{record:product({id:'model'+i,nama:'Model '+i,gambar:picture(21000,'jpeg',i)})});
 for(let i=0;i<22;i++)names.forEach((nama,j)=>warna.push(f.good('saveCommerceColor',{record:{id:'w'+i+'x'+j,produkId:'model'+i,nama,urutan:j,gambar:picture(size,'jpeg',1000+i*4+j)}}).record));
 for(let n=0;n<150;n++)f.good('saveCommerceOrder',{record:{id:'order'+n,produkId:'model'+(n%22),items:names.map((nama,j)=>({id:'v'+j,nama,jumlah:12+j})),hargaSatuan:45000,tanggalOrder:'2026-12-01',grupNama:'Invoice '+Math.floor(n/4),catatan:'Pesanan ke-'+n}});
 assert.equal(f.photos().length,88);assert.ok(f.photos().every(r=>r.data.length===size));
 const table=f.raw('CommerceRecord'),chars=JSON.stringify(table).length;
 assert.equal(table.length,1+22+88+150);assert.ok(chars<88*size,'colour photo bytes stay out of CommerceRecord: '+chars+' characters');
 assert.ok(table.filter(r=>r.kind==='warna').every(r=>r.data.length<2000));
 assert.equal(Object.keys(f.h.cached).some(k=>k.includes('|CommerceFoto|')),false,'writes never publish the photo table to the row cache');
 /* The row cache is evicted. One cold page load publishes CommerceRecord again, within the 40-part limit. */
 const evict=()=>Object.keys(f.h.cached).forEach(k=>delete f.h.cached[k]);
 const recordParts=()=>{const meta='|'+(f.h.properties.ve||'0')+'|CommerceRecord|'+f.h.properties.v_CommerceRecord,key=Object.keys(f.h.cached).find(k=>k.startsWith('pk3|')&&k.endsWith(meta));assert.ok(key,'CommerceRecord has a row-cache entry');const parts=Number(f.h.cached[key]);for(let i=0;i<parts;i++)assert.equal(typeof f.h.cached[key+'|'+i],'string');return parts;};
 evict();
 const recordReads=physicalReads(f.h,'CommerceRecord'),photoReads=physicalReads(f.h,'CommerceFoto');
 assert.equal(f.state().warna.length,88);
 const parts=recordParts();assert.ok(parts>=1&&parts<=40,'parts: '+parts);
 assert.equal(recordReads(),1);
 f.state();f.state('nota');f.good('getCommerceState',{module:'hpp'});
 assert.equal(recordReads(),1,'later cold page loads come from the row cache');assert.equal(photoReads(),0,'page loads never read colour photos');
 /* Colour photos come from CommerceFoto, read from Sheets each time (never from the row cache). */
 const ask=list=>({items:list.map(w=>({id:w.id,rev:w.revision.slice(0,16)}))});
 const first=f.good('getCommerceImages',ask(warna.slice(0,12))).images;assert.equal(Object.keys(first).length,12);assert.equal(first[warna[0].id],picture(size,'jpeg',1000));assert.equal(photoReads(),1);
 assert.equal(Object.keys(f.good('getCommerceImages',ask(warna.slice(12,24))).images).length,12);assert.equal(photoReads(),2);
 assert.equal(Object.keys(f.good('getCommerceImages',ask(warna.slice(0,12))).images).length,12);assert.equal(photoReads(),2,'a repeated batch comes from the per-image cache');
 assert.equal(recordReads(),1);assert.equal(Object.keys(f.h.cached).some(k=>k.includes('|CommerceFoto|')),false);
 /* The photo size does not reach CommerceRecord: 12 colours get 1,000-character photos, and the table keeps
    exactly the same length and the same number of cache parts. */
 const smaller=warna.slice(0,12).map((w,k)=>f.good('saveCommerceColor',edit(w,{gambar:picture(1000,'png',k)})).record);
 assert.equal(f.photos().length,88,'each replaced photo took the place of the old one');assert.equal(JSON.stringify(f.raw('CommerceRecord')).length,chars);
 evict();assert.equal(f.state().warna.length,88);assert.equal(recordParts(),parts);
 assert.equal(f.good('getCommerceImages',ask(smaller)).images[smaller[0].id],picture(1000,'png',0));
});
