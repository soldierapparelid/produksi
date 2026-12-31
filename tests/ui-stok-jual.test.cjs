'use strict';
/* Layar "Stok & PO ulang" (rakitan 1541b): ekspor Rincian Stok BigSeller dibaca di perangkat dan dicocokkan dengan PO
   yang sedang jalan. Semua data di sini buatan. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function part(a,b){const p=html.indexOf(a),q=html.indexOf(b,p+a.length);assert.ok(p>=0&&q>p,a);return html.slice(p,q);}
function ui(){
  const c=vm.createContext({console,TextDecoder,DataView,Uint8Array,ArrayBuffer,Response,Blob,DecompressionStream,Promise,Date,setTimeout});
  vm.runInContext(fs.readFileSync(path.join(root,'src/core.js'),'utf8'),c);
  vm.runInContext(`
    var A={},C={},VIEWS={},messages=[],rendered=0,opened=null,closed=0,sheet='',store={},form={values:{}};
    var S={state:{po:[],produk:[],settings:{ukuran:['M','L','XL','XXL']}},f:{q:''},sub:{}},D={po:{},produk:{}};
    var LS={get:function(k){return store[k]===undefined?null:store[k];},set:function(k,v){store[k]=String(v);return true;}};
    var PO_PITA={potong:'Belum potong',maklon:'Di penjahit'};
    function esc(s){return String(s===undefined?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');}
    function nf(n){return String(n||0);}function ic(){return '';}function inisial(s){return String(s||'?').charAt(0);}function lalu(){return 'baru saja';}
    function toast(s,e){messages.push([s,!!e]);}function render(){rendered++;}function emptyBox(s){return s;}function searchBox(){return '';}
    function cocok(q,parts){q=String(q||'').toLowerCase();return !q||parts.join(' ').toLowerCase().indexOf(q)>=0;}
    function seg(k,o,cur){return o.map(function(x){return '['+x[1]+(x[0]===cur?'*':'')+']';}).join('');}
    function poUkuranPotong(po){return po._belum||[];}function poWarna(po){return po._tahap||'maklon';}function T(po){diproyeksi++;return {};}function workflowFor(po){return po.workflow||{ukuran:{}};}var diproyeksi=0;
    function openPO(id,p){opened=p;openedId=id;}var openedId=null,dibuka=null;function $(sel,f){return f&&f.nodes&&f.nodes[sel]||null;}A.poOpen=function(el){dibuka=el.getAttribute('data-id');};function openSheet(fn){sheet=fn();}function sheetHtml(t,b,f){return t+b+(f||'');}function pickList(){return '';}
    function hid(k,v){return '<input name="'+k+'" value="'+esc(v)+'">';}function fNum(l,n,v){return '<input name="'+n+'" value="'+esc(v)+'">';}function footSave(a){return a;}
    function topForm(){return form;}function formVals(){return Object.assign({},form.values);}function dropForm(){closed++;}
    var calls=[],sheetsClosed=0;function closeSheet(){sheetsClosed++;}function newId(){return 'id-baru';}function act(el,p){return p;}function quiet(e){messages.push([e&&e.message,true]);}
    function req(action,payload){return new Promise(function(resolve,reject){calls.push({action:action,payload:payload,resolve:resolve,reject:reject});});}
  `,c);
  vm.runInContext(part('/* ---------------- STOK JUAL & PO ULANG ---------------- */','/* ---------------- TUKANG POTONG ---------------- */'),c);
  return c;
}
function run(c,s){return vm.runInContext(s,c);}
function zip(files){
  const local=[],central=[];let offset=0;
  for(const [name,text,deflate] of files){
    const nb=Buffer.from(name),raw=Buffer.from(text,'utf8'),data=deflate?zlib.deflateRawSync(raw):raw,lh=Buffer.alloc(30),ch=Buffer.alloc(46);
    lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt16LE(deflate?8:0,8);lh.writeUInt32LE(data.length,18);lh.writeUInt32LE(raw.length,22);lh.writeUInt16LE(nb.length,26);
    ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt16LE(deflate?8:0,10);ch.writeUInt32LE(data.length,20);ch.writeUInt32LE(raw.length,24);ch.writeUInt16LE(nb.length,28);ch.writeUInt32LE(offset,42);
    local.push(lh,nb,data);central.push(ch,nb);offset+=30+nb.length+data.length;
  }
  const cd=Buffer.concat(central),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(offset,16);
  const all=Buffer.concat([...local,cd,e]);return all.buffer.slice(all.byteOffset,all.byteOffset+all.length);
}
const headers=['Tautan Gambar','Nomor SKU','Judul','Total Stok','Stok Dialokasikan Pesanan','Stok Tersedia Seluruh Gudang','Stok Peringatan'];
const rows=[
  ['https://img.example.test/sku/a.jpg?imageView2/1/w/300/h/300','SA-UJI-KBD-HJ-M','Kaos uji &amp;#8211; adem','5.0','0.0','5.0','20.0'],
  ['https://img.example.test/sku/a.jpg?imageView2/1/w/300/h/300','SA-UJI-KBD-HJ-L','Kaos uji','100.0','2.0','98.0','20.0'],
  ['https://img.example.test/sku/a.jpg?imageView2/1/w/300/h/300','SA-UJI-KBD-HJ-XL','Kaos uji','0.0','0.0','0.0','10.0'],
  ['javascript:alert(1)','SA-UJI-TOP-HT-58','Topi uji','3.0','0.0','3.0','10.0'],
  ['','TANPAUKURAN','Barang satuan','50.0','0.0','50.0','10.0']
];
function sheetXml(isi=rows){
  const cols='ABCDEFG',cell=(ref,v,num)=>num?`<c r="${ref}" s="2" t="n"><v>${v}</v></c>`:`<c r="${ref}" s="1" t="inlineStr"><is><t>${v}</t></is></c>`;
  return '<?xml version="1.0"?><worksheet><sheetData>'+[headers].concat(isi).map((r,i)=>`<row r="${i+1}" ht="30.0">`+r.map((v,j)=>cell(cols[j]+(i+1),v,i>0&&j>=3)).join('')+'</row>').join('\n')+'</sheetData></worksheet>';
}
function seed(c){
  c.xml=sheetXml();run(c,"S.sj={stok:sjDariBaris(sjBaris(xml,[])),link:{'SA-UJI-KBD-HJ':{p:'p1'}}};");
  run(c,"D.produk.p1={id:'p1',nama:'Kaos Uji Hijau',series:'UJI',aktif:true};S.state.produk=[D.produk.p1];S.state.po=[{id:'po1',status:'aktif',jenis:'stok',produkId:'p1',noPO:'PO-1',agg:{ukuran:{M:{potong:30,bigseller:0},L:{potong:10,qcOk:10}}}}];");
}
function plain(x){return JSON.parse(JSON.stringify(x));}

test('the BigSeller stock export is grouped per item: the last part of the SKU is the size',()=>{
  const c=ui();c.xml=sheetXml();const snap=plain(run(c,'sjDariBaris(sjBaris(xml,[]))'));
  assert.equal(snap.n,5);assert.deepEqual(Object.keys(snap.fam),['SA-UJI-KBD-HJ','SA-UJI-TOP-HT','TANPAUKURAN']);
  assert.deepEqual(snap.fam['SA-UJI-KBD-HJ'],{j:'Kaos uji – adem',g:'https://img.example.test/sku/a.jpg?imageView2/1/w/300/h/300',u:{M:[5,20,0],L:[98,20,2],XL:[0,10,0]}},'available stock, warning level, allocated');
  assert.deepEqual(snap.fam['SA-UJI-TOP-HT'],{j:'Topi uji',g:'',u:{58:[3,10,0]}},'a numeric size groups too; a link that is not a plain https picture is dropped');
  assert.deepEqual(snap.fam.TANPAUKURAN.u,{'-':[50,10,0]});
  assert.throws(()=>run(c,"sjDariBaris([{A:'Nama'},{A:'x'}])"),/Rincian Stok/);
  /* shared strings are read as well */
  c.bersama='<row r="1"><c r="A1" t="s"><v>1</v></c><c r="B1"><v>7</v></c><c r="C1"/></row>';assert.deepEqual(plain(run(c,"sjBaris(bersama,['nol','satu &amp; dua'])")),[{A:'satu & dua',B:'7',C:''}]);
});
test('an .xlsx is opened without a library, deflated or stored',async()=>{
  const c=ui(),xml=sheetXml();c.buf=zip([['xl/sharedStrings.xml','<sst/>',false],['xl/worksheets/sheet1.xml',xml,true]]);
  assert.equal(await run(c,"sjUnzip(buf,'xl/worksheets/sheet1.xml')"),xml);assert.equal(await run(c,"sjUnzip(buf,'xl/sharedStrings.xml')"),'<sst/>');assert.equal(await run(c,"sjUnzip(buf,'xl/tidak-ada.xml')"),'');
  c.bukan=new Uint8Array(64).buffer;await assert.rejects(run(c,'sjUnzip(bukan,"x")'),/bukan Excel/);
  /* choosing the file stores the stock on this device and repaints */
  c.el={files:[{name:'Rincian_Stok.xlsx',arrayBuffer:()=>Promise.resolve(c.buf)}]};run(c,'C.sjFile(el)');await new Promise(r=>setTimeout(r,80));
  assert.deepEqual(plain(c.messages.slice(-1)),[['5 SKU terbaca.',false]]);assert.equal(JSON.parse(c.store.pk_stokjual).n,5);assert.equal(JSON.parse(c.store.pk_stokjual).file,'Rincian_Stok.xlsx');assert.ok(c.rendered>=1);
  assert.deepEqual(Object.keys(c.store),['pk_stokjual'],'nothing else is written');
});
test('each size is red, yellow or green from the stock, the warning level and the production that is running',()=>{
  const c=ui();seed(c);
  const lihat=()=>Object.fromEntries(plain(run(c,'sjHitung()')).map(r=>[r.k,[r.kelas,r.uk.map(u=>u.s+':'+u.st+':'+u.batas).join(' ')]]));
  assert.deepEqual(lihat(),{'SA-UJI-KBD-HJ':['perlu','M:jalan:20 L:aman:20 XL:perlu:10'],'SA-UJI-TOP-HT':['perlu','58:perlu:10'],TANPAUKURAN:['aman','-:aman:10']},'thin and being produced enough is yellow; thin with nothing running is red; the level comes from BigSeller');
  run(c,"S.state.po[0]._belum=['XL']");assert.equal(lihat()['SA-UJI-KBD-HJ'][0],'jalan','a size that waits to be cut counts as running');
  run(c,"S.state.po[0].jenis='pesanan'");assert.equal(lihat()['SA-UJI-KBD-HJ'][1],'M:perlu:20 L:aman:20 XL:perlu:10','a customer order is not stock production');
  run(c,"S.state.po[0].jenis='stok';S.state.po[0].status='selesai'");assert.equal(lihat()['SA-UJI-KBD-HJ'][0],'perlu','a finished PO no longer counts');
  run(c,"S.state.po[0].status='aktif';S.sj.link['SA-UJI-KBD-HJ'].batas=200");assert.equal(lihat()['SA-UJI-KBD-HJ'][1],'M:perlu:200 L:perlu:200 XL:jalan:200','the owner sets another level for the item; 1.5.76h: 5 in stock and 30 being made stay under 200, so M is red; a size waiting to be cut stays yellow; pieces that passed QC are not counted as running');
  /* running = cut and not through QC yet; the BigSeller note plays no part, and a size whose QC is finished is not running */
  run(c,"S.state.po[0].agg.ukuran.L={potong:10,qcOk:4,qcOffline:1,qcReject:1,reject:1,bigseller:0}");assert.equal(plain(run(c,"sjProduksi('p1')")).uk.L.jalan,3);
  run(c,"S.state.po[0].agg.ukuran.L={potong:10,qcOk:0,bigseller:10}");assert.equal(plain(run(c,"sjProduksi('p1')")).uk.L.jalan,10,'a BigSeller note without QC does not finish the size');
  run(c,"S.state.po[0].workflow={ukuran:{L:{complete:true},M:{complete:false}}}");assert.deepEqual(Object.keys(plain(run(c,"sjProduksi('p1')")).uk),['XL','M'],'a size that finished QC is no longer in production');assert.ok(c.diproyeksi>0,'the PO figures are projected before they are read');
  run(c,"S.state.po[0].agg.ukuran.L={potong:10,qcOk:10};delete S.state.po[0].workflow");
  /* a PO without a product id is matched by the item name */
  run(c,"delete S.sj.link['SA-UJI-KBD-HJ'].batas;S.state.po[0].produkId='';S.state.po[0].nama=' kaos uji hijau '");assert.equal(lihat()['SA-UJI-KBD-HJ'][0],'jalan');
});
test('the screen lists what needs a new PO first in short cards, and the owner links, hides, tunes and starts a PO from a card',()=>{
  const c=ui();assert.match(run(c,'VIEWS.stokjual()'),/Belum ada data stok[\s\S]*Rincian Stok/);assert.match(run(c,'VIEWS.stokjual()'),/Unggah stok BigSeller<input type="file" accept="\.xlsx" data-c="sjFile" hidden>/);
  seed(c);let view=run(c,'VIEWS.stokjual()');
  assert.match(view,/\[Perlu PO 2\*\]\[Diproduksi 0\]\[Aman 1\]\[Belum dihubungkan 2\]\[Semua\]/);assert.match(view,/Stok BigSeller baru saja · 3 barang · stok tersimpan di perangkat ini · hubungan barang di perangkat ini/);
  assert.ok(view.indexOf('Kaos Uji Hijau')>0&&view.indexOf('Kaos Uji Hijau')<view.indexOf('Topi uji'),'the item with more thin sizes comes first');
  /* one small pill per size: size and stock; the colour says the rest */
  assert.match(view,/<span class="sj-sel jalan"><b>M<\/b><span class="sj-n">5<\/span><\/span><span class="sj-sel aman"><b>L<\/b><span class="sj-n">98<\/span><\/span><span class="sj-sel perlu"><b>XL<\/b><span class="sj-n">0<\/span><\/span><\/div>/);
  /* what to do, in words */
  assert.match(view,/<div class="small sj-perlu"><b>Perlu PO:<\/b> XL<\/div><div class="small muted"><b>Sedang diproduksi:<\/b> M 30<\/div>/);
  assert.doesNotMatch(view,/batas \d|Hubungkan dulu ke barangnya|class="chip|Antre potong/,'no level under every size, no helper paragraph, no chips');
  assert.match(view,/background-image:url\(&quot;https:\/\/img\.example\.test\/sku\/a\.jpg\?imageView2\/1\/w\/300\/h\/300&quot;\)/);
  assert.match(view,/class="btn sm pri" data-a="sjPO" data-k="SA-UJI-KBD-HJ">Buat PO<\/button><button class="btn sm ghost" data-a="poOpen" data-id="po1" title="di penjahit">PO-1<\/button><button class="btn sm ghost" data-a="sjAtur" data-k="SA-UJI-KBD-HJ">Atur/);assert.match(html,/qc: 'menunggu QC'/);
  /* an item that is not linked yet: the stock is known, the production is not */
  assert.match(view,/Topi uji<\/div><div class="xs muted">SA-UJI-TOP-HT · warna HT<\/div>[\s\S]*<div class="small sj-perlu"><b>Stok tipis:<\/b> 58<\/div><div class="row wrap gap-s"><button class="btn sm pri" data-a="sjHubung" data-k="SA-UJI-TOP-HT">Hubungkan<\/button><button class="btn sm ghost" data-a="sjSembunyi" data-k="SA-UJI-TOP-HT">Sembunyikan<\/button>/);
  assert.doesNotMatch(view,/Barang satuan|javascript:/);
  run(c,"S.state.po[0]._belum=['XL']");view=run(c,'VIEWS.stokjual()');assert.match(view,/\[Perlu PO 1\*\]\[Diproduksi 1\]/);run(c,"S.sub.sj='jalan'");view=run(c,'VIEWS.stokjual()');
  assert.match(view,/<div class="small muted"><b>Antre potong:<\/b> XL<\/div><div class="small muted"><b>Sedang diproduksi:<\/b> M 30<\/div>/);assert.doesNotMatch(view,/Perlu PO:|data-a="sjPO"/,'nothing to order: no order button');run(c,"delete S.state.po[0]._belum");
  run(c,"S.sub.sj='aman'");view=run(c,'VIEWS.stokjual()');assert.match(view,/Barang satuan[\s\S]*<b>Stok<\/b><span class="sj-n">50<\/span><\/span><\/div><div class="small muted">Stok aman<\/div>/);assert.doesNotMatch(view,/warna /,'a SKU without the usual parts has no colour');
  /* hide with one tap, show again from the hidden tab */
  run(c,"S.sub.sj='perlu';A.sjSembunyi({getAttribute:function(){return 'SA-UJI-TOP-HT';}})");assert.deepEqual(JSON.parse(c.store.pk_stoklink)['SA-UJI-TOP-HT'],{sembunyi:1});assert.match(c.messages.slice(-1)[0][0],/Disembunyikan/);
  view=run(c,'VIEWS.stokjual()');assert.doesNotMatch(view,/data-k="SA-UJI-TOP-HT"/);assert.match(view,/\[Perlu PO 1\*\][\s\S]*\[Disembunyikan 1\]/);
  run(c,"S.sub.sj='sembunyi'");assert.match(run(c,'VIEWS.stokjual()'),/<div class="row wrap gap-s"><button class="btn sm" data-a="sjSembunyi" data-k="SA-UJI-TOP-HT">Tampilkan lagi<\/button><\/div>/);
  run(c,"A.sjSembunyi({getAttribute:function(){return 'SA-UJI-TOP-HT';}});S.sub.sj='perlu'");assert.deepEqual(JSON.parse(c.store.pk_stoklink)['SA-UJI-TOP-HT'],{});assert.match(run(c,'VIEWS.stokjual()'),/data-k="SA-UJI-TOP-HT">Hubungkan/);
  /* start a PO for the linked item */
  run(c,"A.sjPO({getAttribute:function(){return 'SA-UJI-KBD-HJ';}})");assert.equal(c.opened,'p1');assert.deepEqual(plain(c.messages.slice(-1)),[['Ukuran yang perlu: XL',false]]);
  run(c,"opened=null;A.sjPO({getAttribute:function(){return 'SA-UJI-TOP-HT';}})");assert.equal(c.opened,null);assert.equal(c.messages.slice(-1)[0][1],true);
  /* link an item: the choice is stored on this device */
  run(c,"A.sjHubung({getAttribute:function(){return 'SA-UJI-TOP-HT';}});S.pick.cb('p1')");assert.equal(JSON.parse(c.store.pk_stoklink)['SA-UJI-TOP-HT'].p,'p1');
  assert.match(c.sheet,/Barang untuk SA-UJI-TOP-HT[\s\S]*Topi uji<\/div><div class="xs muted">SA-UJI-TOP-HT · warna HT<\/div>[\s\S]*data-a="sjBarangBaru" data-k="SA-UJI-TOP-HT">Belum ada di aplikasi: buat barang baru/,'the sheet shows what BigSeller knows about the item and offers to create it');
  /* tune: the levels in use are shown there; own level, selling well, hidden */
  run(c,"A.sjAtur({getAttribute:function(){return 'SA-UJI-KBD-HJ';}})");assert.match(c.sheet,/Atur SA-UJI-KBD-HJ[\s\S]*Kaos Uji Hijau<\/div><div class="xs muted">Batas sekarang: M 20 · L 20 · XL 10<\/div>[\s\S]*name="laku"[\s\S]*name="sembunyi"[\s\S]*data-a="sjLepas"/);
  run(c,"form.values={k:'SA-UJI-KBD-HJ',batas:'30',laku:true,sembunyi:false};A.sjAturSave()");assert.deepEqual(JSON.parse(c.store.pk_stoklink)['SA-UJI-KBD-HJ'],{p:'p1',batas:30,laku:1});
  run(c,"S.sub.sj='semua'");view=run(c,'VIEWS.stokjual()');assert.match(view,/SA-UJI-KBD-HJ · UJI · lagi laku<\/div>/);assert.match(view,/<b>M<\/b><span class="sj-n">5<\/span>/);
  run(c,"form.values={k:'SA-UJI-KBD-HJ',batas:'',laku:false,sembunyi:true};A.sjAturSave()");assert.deepEqual(JSON.parse(c.store.pk_stoklink)['SA-UJI-KBD-HJ'],{p:'p1',sembunyi:1});
  view=run(c,'VIEWS.stokjual()');assert.doesNotMatch(view,/data-k="SA-UJI-KBD-HJ"/,'a hidden item leaves every list');assert.match(view,/\[Disembunyikan 1\]/);run(c,"S.sub.sj='sembunyi'");assert.match(run(c,'VIEWS.stokjual()'),/data-k="SA-UJI-KBD-HJ">Tampilkan lagi/);
  run(c,"A.sjLepas({getAttribute:function(){return 'SA-UJI-KBD-HJ';},closest:function(){return null;}})");assert.equal(JSON.parse(c.store.pk_stoklink)['SA-UJI-KBD-HJ'].p,undefined);
});
test('the screen is reachable from the owner menu, the PO page and Lainnya; the server is not involved',()=>{
  assert.match(html,/\{ id: 'stokjual', label: 'Stok & PO ulang', icon: 'box', lebih: true \},/);
  assert.match(html,/<button class="btn" data-a="tab" data-id="stokjual">Stok &amp; PO ulang<\/button>/);assert.match(html,/item\('tab', 'box', 'Stok & PO ulang', [^)]*'data-id="stokjual"'\)/);
  const blok=part('/* ---------------- STOK JUAL & PO ULANG ---------------- */','/* ---------------- TUKANG POTONG ---------------- */');
  assert.deepEqual(blok.match(/\breq\('\w+'/g).sort(),["req('saveProduk'","req('saveStokJualLink'"],'only creating a missing item and keeping the links reach the server');assert.doesNotMatch(blok,/Api\.|fetch\(/,'the file and the links stay on the device');assert.deepEqual([...new Set(blok.match(/'pk_[a-z]+'/g))].sort(),["'pk_stokjual'","'pk_stoklink'"]);
});
test('an item that BigSeller has and the app does not is created from the link sheet and linked at once',async()=>{
  const c=ui();seed(c);run(c,"A.sjBarangBaru({getAttribute:function(){return 'SA-UJI-TOP-HT';}})");
  assert.equal(c.sheetsClosed,1,'the product list sheet closes first');assert.match(c.sheet,/Barang baru untuk SA-UJI-TOP-HT[\s\S]*name="newId" value="id-baru"[\s\S]*name="nama"[\s\S]*name="series" list="dl-sj-seri" value="UJI"[\s\S]*<option value="UJI">[\s\S]*sjBarangSave/,'the series is guessed from an item already linked under the same series code');
  run(c,"form.values={k:'SA-UJI-TOP-HT',newId:'id-baru',nama:'  ',series:''};A.sjBarangSave({})");assert.equal(c.calls.length,0);assert.equal(c.messages.slice(-1)[0][1],true);
  run(c,"form.values={k:'SA-UJI-TOP-HT',newId:'id-baru',nama:'Topi Rimba Hitam',series:'UJI'};A.sjBarangSave({});A.sjBarangSave({})");
  assert.equal(c.calls.length,1,'a second tap while saving is ignored');assert.deepEqual(plain(c.calls[0]),{action:'saveProduk',payload:{produk:{newId:'id-baru',nama:'Topi Rimba Hitam',series:'UJI',tarifPotong:0,tarifJahit:0,catatan:''}}});
  run(c,"D.produk['id-baru']={id:'id-baru',nama:'TOPI RIMBA HITAM',series:'UJI',aktif:true};S.state.produk.push(D.produk['id-baru'])");c.calls[0].resolve({id:'id-baru'});await new Promise(r=>setTimeout(r,10));
  assert.equal(JSON.parse(c.store.pk_stoklink)['SA-UJI-TOP-HT'].p,'id-baru');assert.equal(c.closed,1);assert.deepEqual(plain(c.messages.slice(-1)),[['Barang dibuat dan terhubung.',false]]);
  run(c,"S.sub.sj='semua'");assert.match(run(c,'VIEWS.stokjual()'),/TOPI RIMBA HITAM<\/div><div class="xs muted">SA-UJI-TOP-HT · UJI/);
  run(c,"A.sjBarangBaru({getAttribute:function(){return 'SA-XYZ-LAIN-HT';}})");assert.match(c.sheet,/name="series" list="dl-sj-seri" value=""/,'no guess for a series code that was never linked');
  /* a refused save keeps the form and links nothing */
  const g=ui();seed(g);run(g,"form.values={k:'SA-UJI-TOP-HT',newId:'x',nama:'Kaos Uji Hijau',series:'UJI'};A.sjBarangSave({})");g.calls[0].reject(new Error('Produk KAOS UJI HIJAU (UJI) sudah ada.'));await new Promise(r=>setTimeout(r,10));
  assert.equal(g.store.pk_stoklink,undefined);assert.equal(g.closed,0);assert.match(g.messages.slice(-1)[0][0],/sudah ada/);run(g,"A.sjBarangSave({})");assert.equal(g.calls.length,2,'the owner can try again');
});
test('thin sizes join a PO of the same item that is not cut yet instead of becoming a second PO',async()=>{
  const c=ui();seed(c);run(c,"D.po.po1=S.state.po[0];S.state.po[0].agg={ukuran:{}};S.state.po[0]._belum=['M','L']");
  /* a PO that came from the old app keeps its sizes: there is nothing to add to, so the button stays "Buat PO" */
  assert.match(run(c,'VIEWS.stokjual()'),/data-a="sjPO" data-k="SA-UJI-KBD-HJ">Buat PO/);assert.doesNotMatch(run(c,'VIEWS.stokjual()'),/sjTambah/,'no active-size list: sizes cannot be added');
  run(c,"S.state.po[0].ukuranAktif='[\"M\",\"L\"]';S.state.po[0].asal='lama'");assert.doesNotMatch(run(c,'VIEWS.stokjual()'),/sjTambah/,'an old-app PO is never offered');
  run(c,"S.state.po[0].asal=''");
  let view=run(c,'VIEWS.stokjual()');
  assert.match(view,/<b>Belum masuk PO-1:<\/b> XL<\/div><div class="small muted"><b>Antre potong:<\/b> M · L<\/div>/,'1.5.75: the thin size is named as not yet in the uncut PO, not as a second PO');
  assert.match(view,/class="btn sm pri" data-a="sjTambah" data-k="SA-UJI-KBD-HJ" data-id="po1">Tambah XL ke PO-1<\/button>/);assert.doesNotMatch(view,/data-a="sjPO"/,'one button: no second PO for the same item');
  const el="{getAttribute:function(a){return a==='data-k'?'SA-UJI-KBD-HJ':'po1';}}";
  run(c,"form.nodes={'[data-po-active-size=\"XL\"]':{checked:false},'[data-po-active-size=\"M\"]':{checked:true}};A.sjTambah("+el+")");await new Promise(r=>setTimeout(r,120));
  assert.equal(c.openedId,'po1','the edit form of that PO opens');assert.equal(c.opened,'');assert.equal(c.form.nodes['[data-po-active-size="XL"]'].checked,true,'the size is ticked for the owner to check and save');
  assert.deepEqual(plain(c.messages.slice(-1)),[['Ukuran XL sudah dicentang. Periksa, lalu Simpan.',false]]);
  /* a size that was released from that PO is switched back on from the PO sheet */
  run(c,"S.state.po[0].cutting={lepasUkuran:['XL']};openedId=null;A.sjTambah("+el+")");assert.equal(c.dibuka,'po1');assert.equal(c.openedId,null);assert.match(c.messages.slice(-1)[0][0],/pernah dilepas dari PO ini\. Klik "Aktifkan lagi ukuran XL"/);
  run(c,"A.sjTambah({getAttribute:function(a){return a==='data-k'?'SA-UJI-KBD-HJ':'hilang';}})");assert.equal(c.messages.slice(-1)[0][1],true);
  /* once the PO has been cut, a new PO is the way */
  run(c,"delete S.state.po[0].cutting;S.state.po[0].agg={ukuran:{M:{potong:30}}};S.state.po[0]._belum=[]");view=run(c,'VIEWS.stokjual()');assert.match(view,/data-a="sjPO" data-k="SA-UJI-KBD-HJ">Buat PO/);assert.doesNotMatch(view,/sjTambah/);
});
test('1541g: when the only uncut PO of the item is an old-app PO, the order button offers to join it together with the thin sizes',()=>{
  const c=ui();seed(c);run(c,"var disatukan=null;function poLamaPindah(p){return p._lama?{ke:null,ukuran:['M','L']}:null;}A.poSatukan=function(el){disatukan=[el.getAttribute('data-id'),el.getAttribute('data-tambah')];};");
  run(c,"A.sjPO({getAttribute:function(){return 'SA-UJI-KBD-HJ';}})");assert.equal(c.disatukan,null);assert.equal(c.opened,'p1','no old-app PO: the ordinary new-PO form');
  run(c,"opened=null;S.state.po[0]._lama=true;A.sjPO({getAttribute:function(){return 'SA-UJI-KBD-HJ';}})");assert.deepEqual(plain(c.disatukan),['po1','XL']);assert.equal(c.opened,null,'the join question comes instead of a second PO');
});

test('1.5.42: the links follow the server; a change on this device is sent, and links made before this release are sent once',async()=>{
  /* the server copy is used and mirrored on the device */
  const c=ui();seed(c);run(c,"SJ_TUNDA=0;function isAdmin(){return true;}S.sj=null;store.pk_stoklink='{\"LAMA-1\":{\"p\":\"x\"}}';S.state.settings.stokJualLink={'SA-UJI-KBD-HJ':{p:'p1',laku:1}};S.sj={stok:sjDariBaris(sjBaris(xml,[])),link:JSON.parse(store.pk_stoklink),srv:''}");
  assert.deepEqual(plain(run(c,'sjData().link')),{'SA-UJI-KBD-HJ':{p:'p1',laku:1}});assert.equal(c.store.pk_stoklink,'{"SA-UJI-KBD-HJ":{"p":"p1","laku":1}}');
  assert.match(run(c,'VIEWS.stokjual()'),/hubungan barang tersimpan di server/);await new Promise(r=>setTimeout(r,20));assert.equal(c.calls.length,0,'nothing to send');
  /* a change is sent as the whole list; the screen says so until the server has it */
  run(c,"A.sjSembunyi({getAttribute:function(){return 'SA-UJI-TOP-HT';}})");assert.match(run(c,'VIEWS.stokjual()'),/hubungan barang sedang dikirim ke server/);await new Promise(r=>setTimeout(r,20));
  assert.deepEqual(plain(c.calls),[{action:'saveStokJualLink',payload:{link:{'SA-UJI-KBD-HJ':{p:'p1',laku:1},'SA-UJI-TOP-HT':{sembunyi:1}}}}]);
  /* a newer server copy does not overwrite what is still being sent */
  run(c,"S.state.settings.stokJualLink={'LAIN':{p:'z'}}");assert.equal(plain(run(c,'sjData().link'))['SA-UJI-TOP-HT'].sembunyi,1);
  c.calls[0].resolve({ok:true,jumlah:2});await new Promise(r=>setTimeout(r,20));
  assert.equal(run(c,'S.sj.kotor'),false);assert.deepEqual(plain(run(c,'S.state.settings.stokJualLink')),{'SA-UJI-KBD-HJ':{p:'p1',laku:1},'SA-UJI-TOP-HT':{sembunyi:1}});assert.match(run(c,'VIEWS.stokjual()'),/hubungan barang tersimpan di server/);
  /* a failed send keeps the change on the device and is tried again when the screen opens */
  run(c,"A.sjSembunyi({getAttribute:function(){return 'SA-UJI-TOP-HT';}})");await new Promise(r=>setTimeout(r,20));c.calls[1].reject(new Error('jaringan'));await new Promise(r=>setTimeout(r,20));
  assert.equal(run(c,'S.sj.kotor'),true);assert.equal(JSON.parse(c.store.pk_stoklink)['SA-UJI-TOP-HT'].sembunyi,undefined);run(c,'VIEWS.stokjual()');await new Promise(r=>setTimeout(r,20));assert.equal(c.calls.length,3);
  /* links made on this device before the server kept them are sent the first time the screen opens */
  const d=ui();seed(d);run(d,"SJ_TUNDA=0;function isAdmin(){return true;}");assert.match(run(d,'VIEWS.stokjual()'),/sedang dikirim ke server/);await new Promise(r=>setTimeout(r,20));
  assert.deepEqual(plain(d.calls),[{action:'saveStokJualLink',payload:{link:{'SA-UJI-KBD-HJ':{p:'p1'}}}}]);
  /* someone who is not owner or admin never sends */
  const e=ui();seed(e);run(e,"SJ_TUNDA=0;function isAdmin(){return false;}");run(e,'VIEWS.stokjual()');run(e,"A.sjSembunyi({getAttribute:function(){return 'SA-UJI-TOP-HT';}})");await new Promise(r=>setTimeout(r,20));assert.equal(e.calls.length,0);
});

test('1542b: a size that is already in an active PO is yellow whatever its stock, so the whole PO shows on the card',()=>{
  const c=ui();seed(c);run(c,"S.state.po[0].agg.ukuran.L={};S.state.po[0]._belum=['L']");run(c,"S.sub.sj='semua'");const view=run(c,'VIEWS.stokjual()');
  assert.match(view,/<span class="sj-sel jalan"><b>M<\/b><span class="sj-n">5<\/span><\/span><span class="sj-sel jalan"><b>L<\/b><span class="sj-n">98<\/span><\/span><span class="sj-sel perlu"><b>XL<\/b><span class="sj-n">0<\/span><\/span>/,'L has plenty of stock but waits to be cut in the PO: yellow like M');
  assert.match(view,/<b>Perlu PO:<\/b> XL<\/div><div class="small muted"><b>Antre potong:<\/b> L<\/div><div class="small muted"><b>Sedang diproduksi:<\/b> M 30<\/div>/);
  assert.equal(plain(run(c,'sjHitung()')).filter(r=>r.k==='SA-UJI-KBD-HJ')[0].kelas,'perlu','the colour of a pill does not change what still needs a PO');
  assert.match(view,/Kuning: ukuran itu sudah di-PO atau sedang diproduksi/);
});
test('1542b: a second BigSeller file only replaces the stock numbers; links, own levels and hidden items stay',async()=>{
  const c=ui();seed(c);run(c,"S.sj.link={'SA-UJI-KBD-HJ':{p:'p1',batas:7,laku:1},'SA-UJI-TOP-HT':{sembunyi:1}};sjSimpan('link');S.sub.sj='semua'");
  const sebelum=c.store.pk_stoklink,url='https://img.example.test/sku/a.jpg';
  const kedua=[[url,'SA-UJI-KBD-HJ-M','Kaos uji','200.0','0.0','200.0','20.0'],[url,'SA-UJI-KBD-HJ-L','Kaos uji','3.0','0.0','3.0','20.0'],[url,'SA-UJI-KBD-HJ-XL','Kaos uji','0.0','0.0','0.0','0.0'],['','SA-UJI-TOP-HT-58','Topi uji','90.0','0.0','90.0','10.0'],['','SA-UJI-BRU-HT-M','Barang baru','1.0','0.0','1.0','10.0']];
  c.buf=zip([['xl/worksheets/sheet1.xml',sheetXml(kedua),true]]);c.el={files:[{name:'kedua.xlsx',arrayBuffer:()=>Promise.resolve(c.buf)}]};run(c,'C.sjFile(el)');await new Promise(r=>setTimeout(r,80));
  assert.equal(c.store.pk_stoklink,sebelum,'the links are not touched by a new file');assert.equal(JSON.parse(c.store.pk_stokjual).file,'kedua.xlsx');
  const hasil=Object.fromEntries(plain(run(c,'sjHitung()')).map(r=>[r.k,[r.pr?r.pr.nama:'',r.l.sembunyi||0,r.uk.map(u=>u.s+':'+u.stok+':'+u.st+':'+u.batas).join(' ')]]));
  assert.deepEqual(hasil,{'SA-UJI-KBD-HJ':['Kaos Uji Hijau',0,'M:200:aman:7 L:3:perlu:7 XL:0:perlu:7'],'SA-UJI-TOP-HT':['',1,'58:90:aman:10'],'SA-UJI-BRU-HT':['',0,'M:1:perlu:10']},'still linked to the same item with its own level; only the numbers are new; an item that left the file is gone and a new one waits to be linked');
  const view=run(c,'VIEWS.stokjual()');assert.match(view,/Kaos Uji Hijau<\/div><div class="xs muted">SA-UJI-KBD-HJ · UJI · lagi laku/);assert.match(view,/\[Belum dihubungkan 1\]/);assert.match(view,/\[Disembunyikan 1\]/);assert.doesNotMatch(view,/Barang satuan/);
});

/* 1.5.73: production that has not moved for 30 days no longer holds back "Perlu PO". */
const hariLalu=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
function waktu(c){run(c,"function selisihHari(ymd){var m=String(ymd||'').match(/^(\\d{4})-(\\d{2})-(\\d{2})/);if(!m)return null;var a=new Date(+m[1],+m[2]-1,+m[3]),n=new Date(),b=new Date(n.getFullYear(),n.getMonth(),n.getDate());return Math.round((a-b)/86400000);}function tgl(s){return 'tgl:'+s;}");}
const ukuranM=c=>plain(run(c,'sjHitung()')).filter(r=>r.k==='SA-UJI-KBD-HJ')[0].uk.filter(u=>u.s==='M')[0];
test('production that has not moved for 30 days no longer holds back a new PO, and the card says where it stopped',()=>{
  const c=ui();waktu(c);seed(c);c.lama=hariLalu(45);run(c,"S.state.potong=[{poId:'po1',tanggal:lama,ukuran:{M:30}}]");
  let m=ukuranM(c);assert.equal(m.st,'perlu');assert.equal(m.p,null);assert.equal(m.m.length,1);assert.equal(m.m[0].pcs,30);assert.equal(m.m[0].tahap,'belum ke penjahit');
  const view=run(c,'VIEWS.stokjual()');assert.match(view,new RegExp('Macet, cek PO:</b> M 30 belum ke penjahit sejak tgl:'+c.lama+' \\(PO-1\\)'));assert.match(view,/data-a="poOpen" data-id="po1"/,'the stuck PO stays one tap away');assert.match(view,/Perlu PO:<\/b> M · XL/);
  c.baru=hariLalu(29);run(c,"S.state.potong[0].tanggal=baru");m=ukuranM(c);assert.equal(m.st,'jalan');assert.equal(m.m,null);assert.doesNotMatch(run(c,'VIEWS.stokjual()'),/Macet/);
  c.batas=hariLalu(30);run(c,"S.state.potong[0].tanggal=batas");assert.equal(ukuranM(c).st,'perlu','thirty days is stuck');
  run(c,"S.state.potong[0].tanggal='';S.state.potong[0].dibuat=batas+'T08:00:00.000Z'");assert.equal(ukuranM(c).st,'perlu','the creation date counts when the row has no date');
  run(c,"S.state.potong=[]");assert.equal(ukuranM(c).st,'jalan','no date at all keeps the earlier reading');
});
test('a sewing job whose target has not passed is not stuck, and a refused count is no movement',()=>{
  const c=ui();waktu(c);seed(c);c.potong=hariLalu(60);c.kirim=hariLalu(45);c.target=hariLalu(-10);
  run(c,"S.state.po[0].agg.ukuran.M={potong:30,kirim:30,sisaMaklon:30};S.state.potong=[{poId:'po1',tanggal:potong,ukuran:{M:30}}];S.state.kirim=[{poId:'po1',tanggal:kirim,target:target,ukuran:{M:30}}]");
  let m=ukuranM(c);assert.equal(m.st,'jalan');assert.equal(m.lm,null);
  /* 1.5.76h (owner): pieces at a tailor stay in production however long they wait; the card writes the last news instead */
  c.target=hariLalu(40);run(c,"S.state.kirim[0].target=target");m=ukuranM(c);assert.equal(m.st,'jalan');assert.equal(m.m,null);assert.deepEqual(m.lm.map(x=>[x.pcs,x.kabar]),[[30,c.kirim]],'the last news is the job date, not its target');
  c.setor=hariLalu(2);run(c,"S.state.setor=[{poId:'po1',tanggal:setor,status:'ditolak',ukuran:{M:30}}]");assert.equal(ukuranM(c).lm[0].kabar,c.kirim,'a refused count is not news');
  run(c,"S.state.setor[0].status='diterima'");m=ukuranM(c);assert.equal(m.st,'jalan');assert.equal(m.lm,null,'a count two days ago is recent');
  run(c,"S.state.setor=[];S.state.qc=[{poId:'po1',tanggal:setor,ukuran:{},rejectUkuran:{M:2}}]");assert.equal(ukuranM(c).lm,null,'a QC that only rejected still moved the size');
});
test('a size ordered but never cut uses the PO date, and the new PO button covers stuck sizes',()=>{
  const c=ui();waktu(c);seed(c);c.lama=hariLalu(40);run(c,"S.state.po[0]._belum=['XL'];S.state.po[0].tanggal=lama;S.state.potong=[{poId:'po1',tanggal:lama,ukuran:{M:30}}]");
  const r=plain(run(c,'sjHitung()')).filter(x=>x.k==='SA-UJI-KBD-HJ')[0],xl=r.uk.filter(u=>u.s==='XL')[0];
  assert.equal(xl.st,'perlu');assert.equal(xl.m[0].tahap,'belum dipotong');assert.equal(xl.m[0].pcs,0);assert.equal(r.kelas,'perlu');
  assert.match(run(c,'VIEWS.stokjual()'),new RegExp('XL belum dipotong sejak tgl:'+c.lama),'no pcs are written for a size that was never cut');
  c.baru=hariLalu(3);run(c,"S.state.po[0].tanggal=baru");assert.equal(plain(run(c,'sjHitung()')).filter(x=>x.k==='SA-UJI-KBD-HJ')[0].uk.filter(u=>u.s==='XL')[0].st,'jalan');
});
test('every QC detail counts as movement, and a QC row without sizes takes the sizes of its count',()=>{
  const c=ui();waktu(c);seed(c);c.lama=hariLalu(60);c.setor=hariLalu(40);c.qc=hariLalu(2);
  run(c,"S.state.po[0].agg.ukuran.M={potong:30,kirim:30,terima:30,qcPerbaikan:30};S.state.potong=[{poId:'po1',tanggal:lama,ukuran:{M:30}}];S.state.setor=[{id:'ss1',poId:'po1',tanggal:setor,status:'diterima',ukuran:{M:30}}]");
  assert.equal(ukuranM(c).st,'perlu');
  run(c,"S.state.qc=[{poId:'po1',setorId:'ss1',tanggal:qc,ukuran:'{}',offlineUkuran:'{\"M\":10}'}]");assert.equal(ukuranM(c).st,'jalan','an offline-only QC moved the size');
  run(c,"S.state.qc=[{poId:'po1',setorId:'ss1',tanggal:qc,ukuran:{},perbaikanUkuran:{M:-4}}]");assert.equal(ukuranM(c).st,'jalan','a repair QC that took pieces back moved the size');
  run(c,"S.state.qc=[{poId:'po1',setorId:'ss1',tanggal:qc,total:10}]");assert.equal(ukuranM(c).st,'jalan','a QC row with only a total uses the sizes of its count');
  run(c,"S.state.qc=[{poId:'po1',setorId:'tidak-ada',tanggal:qc,total:10}]");assert.equal(ukuranM(c).st,'perlu','a QC row that names no size and no known count moves nothing');
});
/* 1.5.74: counted pieces whose QC was never entered are finished goods (they usually go straight into BigSeller). */
test('counted pieces without a QC record are listed as finished goods to check in BigSeller and do not hold back a new PO',()=>{
  const c=ui();waktu(c);seed(c);c.baru=hariLalu(2);
  run(c,"S.state.po[0].agg.ukuran.M={potong:30,kirim:30,terima:30};S.state.setor=[{id:'ss1',poId:'po1',tanggal:baru,status:'diterima',ukuran:{M:30}}]");
  let m=ukuranM(c);assert.equal(m.st,'perlu','stock is thin and nothing is being made any more');assert.equal(m.p,null);assert.equal(m.j.length,1);assert.equal(m.j[0].pcs,30);
  let view=run(c,'VIEWS.stokjual()');assert.match(view,/<b>Perlu PO:<\/b> M · XL<\/div><div class="small muted"><b>Sudah jadi, cek BigSeller:<\/b> M 30 \(PO-1\)<\/div>/);assert.match(view,/data-a="poOpen" data-id="po1"/,'the PO stays one tap away to record its QC');
  /* part counted, part still at the tailor: only the tailor part is production */
  run(c,"S.state.po[0].agg.ukuran.M={potong:30,kirim:30,terima:12}");m=ukuranM(c);assert.equal(m.st,'jalan');assert.equal(m.p.jalan,18);assert.equal(m.j[0].pcs,12);
  assert.match(run(c,'VIEWS.stokjual()'),/<b>Sedang diproduksi:<\/b> M 18<\/div><div class="small muted"><b>Sudah jadi, cek BigSeller:<\/b> M 12 \(PO-1\)<\/div>/);
  /* pieces sent back for repair are still being made; recorded QC finishes the rest */
  run(c,"S.state.po[0].agg.ukuran.M={potong:30,kirim:30,terima:30,qcOk:20,qcPerbaikan:4}");m=ukuranM(c);assert.equal(m.st,'perlu','1.5.76h: 5 in stock and 4 in repair stay under the level of 20');assert.equal(m.kurangPcs,11);assert.equal(m.p.jalan,4);assert.equal(m.j[0].pcs,6);
  run(c,"S.state.po[0].agg.ukuran.M={potong:30,kirim:30,terima:30,qcOk:30}");m=ukuranM(c);assert.equal(m.j,null);assert.equal(m.p,null);
  /* plenty of stock: the finished goods are still mentioned instead of "Stok aman" */
  run(c,"S.state.po[0].agg.ukuran.M={potong:30,kirim:30,terima:30};S.sj.link['SA-UJI-KBD-HJ'].batas=1;S.state.po[0]._belum=[];S.sub.sj='semua'");view=run(c,'VIEWS.stokjual()');
  assert.match(view,/Kaos Uji Hijau[\s\S]*Sudah jadi, cek BigSeller:<\/b> M 30 \(PO-1\)/);assert.match(view,/Keduanya tidak menahan Perlu PO/);
});
test('a stuck size names the stages that are really left once the counted pieces are split off',()=>{
  const c=ui();waktu(c);seed(c);c.lama=hariLalu(60);
  run(c,"S.state.po[0].agg.ukuran.M={potong:100,kirim:80,terima:80,sisaMaklon:0};S.state.potong=[{poId:'po1',tanggal:lama,ukuran:{M:100}}];S.state.setor=[{id:'ss1',poId:'po1',tanggal:lama,status:'diterima',ukuran:{M:80}}]");
  let m=ukuranM(c);assert.equal(m.j[0].pcs,80);assert.equal(m.m[0].pcs,20);assert.equal(m.m[0].tahap,'belum ke penjahit','the twenty pieces were cut and never given to a tailor');
  run(c,"S.state.po[0].agg.ukuran.M={potong:100,kirim:100,terima:60,sisaMaklon:30,diajukan:10}");m=ukuranM(c);assert.equal(m.m[0].tahap,'menunggu hitung');assert.equal(m.m[0].pcs,10);assert.equal(m.lm[0].pcs,30,'1.5.76h: the thirty at the tailor stay in production');
  run(c,"S.state.po[0].agg.ukuran.M={potong:100,kirim:100,terima:100,qcOk:90,qcPerbaikan:10}");m=ukuranM(c);assert.equal(m.m[0].tahap,'diperbaiki');
});
/* 1.5.75b: the owner extended the PO deadline to keep goods at a tailor in production. 1.5.76h (owner, 31 Dec: "itu masih
   produksi"): pieces at a tailor stay in production however long they wait; the deadline hint is left for the other stages. */
test('pieces at a tailor are in production however long they wait, with the last news written; other stages still get stuck',()=>{
  const c=ui();waktu(c);seed(c);c.lama=hariLalu(84);c.depan=hariLalu(-38);c.lewat=hariLalu(40);
  run(c,"S.state.po[0].agg.ukuran.M={potong:30,kirim:30,sisaMaklon:30};S.state.potong=[{poId:'po1',tanggal:lama,ukuran:{M:30}}];S.state.kirim=[{poId:'po1',tanggal:lama,target:lama,ukuran:{M:30}}];S.sub.sj='semua'");
  let m=ukuranM(c);assert.equal(m.st,'jalan');assert.equal(m.m,null);assert.equal(m.p.jalan,30);assert.deepEqual(m.lm.map(x=>[x.po.noPO,x.pcs,x.kabar]),[['PO-1',30,c.lama]]);
  let view=run(c,'VIEWS.stokjual()');assert.match(view,new RegExp('<b>Masih di penjahit:</b> M 30 · kabar terakhir tgl:'+c.lama+' \\(PO-1\\)'));
  assert.doesNotMatch(view,/Sedang diproduksi:<\/b> M/,'the same pieces are not written twice');assert.doesNotMatch(view,/Macet|Perpanjang deadline/);
  run(c,"S.state.po[0].deadline=depan");m=ukuranM(c);assert.equal(m.st,'jalan');assert.equal(m.lm,null,'a deadline ahead: ordinary production');assert.equal(m.p.jalan,30);
  run(c,"S.state.po[0].deadline=lewat");m=ukuranM(c);assert.equal(m.st,'jalan');assert.equal(m.lm[0].kabar,c.lama,'the news date is the last job, not the deadline');
  /* pieces cut and never given to a tailor still get stuck, with the deadline hint */
  run(c,"delete S.state.po[0].deadline;S.state.po[0].agg.ukuran.M={potong:30,kirim:0,sisaMaklon:0};S.state.kirim=[]");m=ukuranM(c);assert.equal(m.st,'perlu');assert.equal(m.lm,null);assert.equal(m.m[0].tahap,'belum ke penjahit');
  assert.match(run(c,'VIEWS.stokjual()'),/Masih dikerjakan\? Perpanjang deadline PO-nya, nanti tidak dihitung macet\./);
});
test('1.5.76h: fresh and long-waiting pieces at tailors are written apart and both count toward the level',()=>{
  const c=ui();waktu(c);seed(c);c.baru=hariLalu(2);c.lama=hariLalu(50);
  run(c,"S.state.po=[{id:'po1',status:'aktif',jenis:'stok',produkId:'p1',noPO:'PO-1',agg:{ukuran:{M:{potong:10,kirim:10,sisaMaklon:10}}}},{id:'po2',status:'aktif',jenis:'stok',produkId:'p1',noPO:'PO-2',agg:{ukuran:{M:{potong:30,kirim:30,sisaMaklon:30}}}}];S.state.potong=[];S.state.kirim=[{poId:'po1',tanggal:baru,ukuran:{M:10}},{poId:'po2',tanggal:lama,ukuran:{M:30}}];S.sub.sj='semua'");
  const m=ukuranM(c);assert.equal(m.p.jalan,40);assert.equal(m.p.lama,30);assert.equal(m.st,'jalan');assert.equal(m.m,null);
  assert.match(run(c,'VIEWS.stokjual()'),new RegExp('<b>Sedang diproduksi:</b> M 10</div><div class="small muted"><b>Masih di penjahit:</b> M 30 · kabar terakhir tgl:'+c.lama+' \\(PO-2\\)</div>'));
});
test('1.5.76h: the last news comes from the tailor still holding the pieces, never from QC or another tailor',()=>{
  const c=ui();waktu(c);seed(c);c.k=hariLalu(90);c.s=hariLalu(60);c.q=hariLalu(40);c.s2=hariLalu(35);
  /* one tailor: the QC of the sixty already back is not news about the forty still out */
  run(c,"S.state.po[0].agg.ukuran.M={potong:100,kirim:100,terima:60,qcOk:60,sisaMaklon:40};S.state.po[0].workflow={ukuran:{M:{maklon:{w1:{kirim:100,diterima:60,reject:0,diajukan:0}}}}};S.state.potong=[];S.state.kirim=[{poId:'po1',maklonId:'w1',tanggal:k,ukuran:{M:100}}];S.state.setor=[{id:'ss1',poId:'po1',maklonId:'w1',tanggal:s,status:'diterima',ukuran:{M:60}}];S.state.qc=[{poId:'po1',setorId:'ss1',maklonId:'w1',tanggal:q,ukuran:{M:60}}]");
  let m=ukuranM(c);assert.equal(m.m,null);assert.deepEqual(m.lm.map(x=>[x.pcs,x.kabar]),[[40,c.s]],'the QC date is not news from the tailor');
  run(c,"delete S.state.po[0].workflow");assert.equal(ukuranM(c).lm[0].kabar,c.s,'without per-tailor detail the size date is used, still without QC');
  /* two tailors: the one who returned everything does not hide how long the other has been silent */
  run(c,"S.state.po[0].agg.ukuran.M={potong:100,kirim:100,terima:50,qcOk:50,sisaMaklon:50};S.state.po[0].workflow={ukuran:{M:{maklon:{w1:{kirim:50,diterima:0,reject:0,diajukan:0},w2:{kirim:50,diterima:50,reject:0,diajukan:0}}}}};S.state.kirim=[{poId:'po1',maklonId:'w1',tanggal:k,ukuran:{M:50}},{poId:'po1',maklonId:'w2',tanggal:k,ukuran:{M:50}}];S.state.setor=[{id:'ss2',poId:'po1',maklonId:'w2',tanggal:s2,status:'diterima',ukuran:{M:50}}];S.state.qc=[]");
  m=ukuranM(c);assert.deepEqual(m.lm.map(x=>[x.pcs,x.kabar]),[[50,c.k]],'the silent tailor sets the date');
  /* both still hold pieces: the one silent longest is written */
  run(c,"S.state.po[0].workflow.ukuran.M.maklon.w2.diterima=20;S.state.po[0].agg.ukuran.M={potong:100,kirim:100,terima:20,qcOk:20,sisaMaklon:80};S.state.setor[0].ukuran={M:20}");
  m=ukuranM(c);assert.deepEqual(m.lm.map(x=>[x.pcs,x.kabar]),[[80,c.k]]);
  assert.match(run(c,'VIEWS.stokjual()'),new RegExp('<b>Masih di penjahit:</b> M 80 · kabar terakhir tgl:'+c.k+' \\(PO-1\\)'));
});
test('a size not cut yet is dated by the latest PO edit or cloth preparation, so adding it to a PO does not leave it stuck',()=>{
  const c=ui();waktu(c);seed(c);c.lama=hariLalu(40);c.baru=hariLalu(1);
  run(c,"S.state.po[0]._belum=['XL'];S.state.po[0].dibuat=lama+'T08:00:00.000Z';S.state.potong=[{poId:'po1',tanggal:lama,ukuran:{M:30}}]");
  const xl=()=>plain(run(c,'sjHitung()')).filter(x=>x.k==='SA-UJI-KBD-HJ')[0].uk.filter(u=>u.s==='XL')[0];
  assert.equal(xl().st,'perlu');
  run(c,"S.state.po[0].diubah=baru+'T09:00:00.000Z'");assert.equal(xl().st,'jalan','a size added to the PO yesterday is not stuck');
  run(c,"delete S.state.po[0].diubah;S.state.rencanaPotong=[{poId:'po1',status:'batal',dibuat:baru+'T09:00:00.000Z'}]");assert.equal(xl().st,'perlu','a cancelled preparation is no movement');
  run(c,"S.state.rencanaPotong[0].status='siap'");assert.equal(xl().st,'jalan','cloth prepared yesterday is movement');
  assert.equal(ukuranM(c).st,'perlu','preparing cloth does not move a size that was already cut');
});

/* 1.5.76h: owner via KETUA, 31 Des 2026 */
test('1.5.76h: a warning level of 0 (or none) in BigSeller means the size is not made again: never red, own tab',()=>{
  const c=ui();c.xml=sheetXml([
    ['','SA-UJI-STP-HT-M','Kaos stop','0.0','0.0','0.0','0.0'],
    ['','SA-UJI-STP-HT-L','Kaos stop','2.0','0.0','2.0',''],
    ['','SA-UJI-CMP-HT-M','Kaos campur','1.0','0.0','1.0','10.0'],
    ['','SA-UJI-CMP-HT-XXL','Kaos campur','0.0','0.0','0.0','0.0']]);
  run(c,"S.sj={stok:sjDariBaris(sjBaris(xml,[])),link:{}};");
  const lihat=()=>Object.fromEntries(plain(run(c,'sjHitung()')).map(r=>[r.k,[r.kelas,r.uk.map(u=>u.s+':'+u.st+':'+u.batas).join(' ')]]));
  assert.deepEqual(lihat(),{'SA-UJI-STP-HT':['stop','M:stop:0 L:stop:0'],'SA-UJI-CMP-HT':['perlu','M:perlu:10 XXL:stop:0']},'an empty cell and 0 read the same');
  let view=run(c,'VIEWS.stokjual()');
  assert.match(view,/\[Perlu PO 1\*\]\[Diproduksi 0\]\[Aman 0\]\[Tidak dibuat lagi 1\]\[Belum dihubungkan 2\]\[Semua\]/);
  assert.doesNotMatch(view,/Kaos stop/,'an item that is not made again is not in Perlu PO');
  assert.match(view,/<b>Stok tipis:<\/b> M<\/div><div class="small muted"><b>Tidak dibuat lagi:<\/b> XXL \(batas 0\)<\/div>/);
  assert.match(view,/<span class="sj-sel stop"><b>XXL<\/b>/);
  run(c,"S.sub.sj='stop'");view=run(c,'VIEWS.stokjual()');assert.match(view,/Kaos stop[\s\S]*<b>Tidak dibuat lagi<\/b> \(batas stok 0 di BigSeller\)/);assert.doesNotMatch(view,/Kaos campur/);
  /* the owner's own level wins, and 0 there also means not made again */
  run(c,"S.sj.link['SA-UJI-STP-HT']={batas:5}");assert.equal(lihat()['SA-UJI-STP-HT'][1],'M:perlu:5 L:perlu:5');
  run(c,"S.sj.link['SA-UJI-CMP-HT']={batas:0}");assert.equal(lihat()['SA-UJI-CMP-HT'][0],'stop');
  run(c,"S.sub.sj='stop'");assert.match(run(c,'VIEWS.stokjual()'),/Kaos campur[\s\S]*<b>Tidak dibuat lagi<\/b> \(batas stok 0 di Atur\)/,'a 0 set in Atur is named as such');
  /* a level of 0 does not hide production that is running: the item stays under Diproduksi */
  run(c,"S.sj.link['SA-UJI-STP-HT']={p:'p1'};D.produk.p1={id:'p1',nama:'Kaos Stop',series:'UJI',aktif:true};S.state.produk=[D.produk.p1];S.state.po=[{id:'po7',status:'aktif',jenis:'stok',produkId:'p1',noPO:'PO-7',agg:{ukuran:{M:{potong:40,kirim:40,sisaMaklon:40}}}}]");
  assert.equal(plain(run(c,'sjHitung()')).filter(r=>r.k==='SA-UJI-STP-HT')[0].kelas,'jalan');
  /* a file without the warning column is refused instead of marking every item as not made again */
  assert.throws(()=>run(c,"sjDariBaris([{A:'Nomor SKU',B:'Stok Tersedia Seluruh Gudang'},{A:'SA-UJI-X-HT-M',B:'3'}])"),/Stok Peringatan/);
  run(c,"A.sjAtur({getAttribute:function(){return 'SA-UJI-CMP-HT';}})");assert.match(c.sheet,/Batas sekarang: M 0 · XXL 0/);
  const blok=part('/* ---------------- STOK JUAL & PO ULANG ---------------- */','/* ---------------- TUKANG POTONG ---------------- */');
  assert.match(blok,/'Kosongkan untuk mengikuti "Stok Peringatan" di BigSeller\. Batas 0 berarti ukuran itu tidak dibuat lagi\.'/);assert.doesNotMatch(blok,/SJ_BATAS/,'no hidden default level any more');
});
test('1.5.76h: a size in production stays red while stock plus what is being made is under the level, and the card says how many are short',()=>{
  const c=ui();c.xml=sheetXml([['','SA-UJI-PDL-DR-L','Kaos PDL','0.0','0.0','0.0','115.0'],['','SA-UJI-PDL-DR-M','Kaos PDL','20.0','0.0','20.0','30.0']]);
  run(c,"S.sj={stok:sjDariBaris(sjBaris(xml,[])),link:{'SA-UJI-PDL-DR':{p:'p1'}}};D.produk.p1={id:'p1',nama:'Kaos PDL Darat',series:'UJI',aktif:true};S.state.produk=[D.produk.p1];");
  run(c,"S.state.po=[{id:'po9',status:'aktif',jenis:'stok',produkId:'p1',noPO:'PO-9',agg:{ukuran:{L:{potong:92,kirim:92,sisaMaklon:92},M:{potong:10,kirim:10,sisaMaklon:10}}}}]");
  const uk=s=>plain(run(c,'sjHitung()'))[0].uk.filter(u=>u.s===s)[0];
  assert.equal(uk('L').st,'perlu');assert.equal(uk('L').kurangPcs,23,'115 - 0 - 92');
  assert.equal(uk('M').st,'jalan','20 in stock and 10 being made reach the level of 30');assert.equal(uk('M').kurangPcs,0);
  const view=run(c,'VIEWS.stokjual()');
  assert.match(view,/<span class="sj-sel jalan"><b>M<\/b><span class="sj-n">20<\/span><\/span><span class="sj-sel perlu"><b>L<\/b><span class="sj-n">0<\/span><\/span>/);
  assert.match(view,/<b>Perlu PO:<\/b> L kurang 23<\/div><div class="small muted"><b>Sedang diproduksi:<\/b> M 10 · L 92<\/div>/);
  assert.match(view,/data-a="sjPO" data-k="SA-UJI-PDL-DR">Buat PO/);
  run(c,"A.sjPO({getAttribute:function(){return 'SA-UJI-PDL-DR';}})");assert.deepEqual(plain(c.messages.slice(-1)),[['Ukuran yang perlu: L',false]]);
  run(c,"S.state.po[0].agg.ukuran.L={potong:120,kirim:120,sisaMaklon:120}");assert.equal(uk('L').st,'jalan','enough is being made');
  run(c,"S.state.po[0].agg.ukuran.L={};S.state.po[0]._belum=['L']");assert.equal(uk('L').st,'jalan','a size waiting to be cut stays yellow: how many is not known yet');
});
test('1.5.76h: an item bought from a supplier is marked once, and its thin sizes point to Pembelian produk instead of a PO',()=>{
  const c=ui();seed(c);run(c,"A.sjHubung({getAttribute:function(){return 'SA-UJI-TOP-HT';}})");
  assert.match(c.sheet,/data-a="sjBeli" data-k="SA-UJI-TOP-HT">Dibeli dari supplier, tidak diproduksi<\/button>/);
  run(c,"A.sjBeli({getAttribute:function(){return 'SA-UJI-TOP-HT';}})");assert.deepEqual(JSON.parse(c.store.pk_stoklink)['SA-UJI-TOP-HT'],{p:'beli'});assert.equal(c.sheetsClosed,1);
  const r=plain(run(c,'sjHitung()')).filter(x=>x.k==='SA-UJI-TOP-HT')[0];assert.equal(r.beli,true);assert.equal(r.pr,null);assert.equal(r.kelas,'perlu');
  const view=run(c,'VIEWS.stokjual()');
  assert.match(view,/\[Belum dihubungkan 1\]/,'a bought item counts as linked');
  assert.match(view,/Topi uji<\/div><div class="xs muted">SA-UJI-TOP-HT · warna HT · dibeli dari supplier<\/div>[\s\S]*<b>Perlu pesan:<\/b> 58<\/div><div class="row wrap gap-s"><button class="btn sm pri" data-a="commerceGo" data-m="pembelian">Pesan ke supplier<\/button><button class="btn sm ghost" data-a="sjAtur" data-k="SA-UJI-TOP-HT">Atur<\/button><\/div>/);
  assert.doesNotMatch(view,/data-a="sjHubung" data-k="SA-UJI-TOP-HT"|data-a="sjPO" data-k="SA-UJI-TOP-HT"/);
  run(c,"A.sjAtur({getAttribute:function(){return 'SA-UJI-TOP-HT';}})");assert.match(c.sheet,/Topi uji · dibeli dari supplier<\/div>[\s\S]*data-a="sjLepas" data-k="SA-UJI-TOP-HT"/);
  run(c,"A.sjLepas({getAttribute:function(){return 'SA-UJI-TOP-HT';},closest:function(){return null;}})");assert.equal(JSON.parse(c.store.pk_stoklink)['SA-UJI-TOP-HT'].p,undefined);
  run(c,"A.sjPO({getAttribute:function(){return 'SA-UJI-TOP-HT';}})");assert.equal(c.messages.slice(-1)[0][1],true,'no PO for an unlinked item');
});
