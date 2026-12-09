const CATALOG_SHEET_ID = '1tZc3hcyBMOF44sX3JDUPveCvEDixtpSkZ7-wGDPyCVE';
const PRODUCT_HEADERS = ['ID Produk','Merek','Nama Produk','Harga (IDR)','Diskon (%)','Kategori','Label','Spesifikasi','Foto 1 URL','Foto 2 URL','Foto 3 URL'];
const SPONSOR_HEADERS = ['ID','Nama','Kategori','Deskripsi','Alamat','Emoji','Gambar','Tautan'];
const DEFAULT_SETTINGS = {
  phone:'6287835369249', phone2:'6281392399300', telegram:'6285165437950',
  courierOrigin:'Mendungan UMS', logo:'assets/lm-logo-whitebg.png',
  message:'Halo, saya tertarik dengan',
  deliveryPricing:{local:{base:8000,includedKm:3.05,perKm:2100},intercity:{base:8000,includedKm:2,perKm:3000}},
  deliveryTypes:{surakarta:'local',sukoharjo:'local',karanganyar:'intercity',boyolali:'intercity',sragen:'intercity',wonogiri:'intercity',klaten:'intercity'}
};
const DEFAULT_SPONSORS = [
  {id:'local-cekopi',name:'Cekopi',category:'Kopi · Mendungan',description:'Contoh tempat ngopi di sekitar Mendungan dan kampus UMS.',address:'Jl. Mendungan No. 13, Pabelan, Kartasura',emoji:'☕',image:'assets/sponsors/cekopi.jpg',link:'https://www.google.com/maps/search/?api=1&query=Cekopi+Mendungan+Pabelan+Kartasura'},
  {id:'local-lightspace',name:'LIGHTSPACE Coffee & Eatery',category:'Kafe · Mendungan',description:'Contoh kafe untuk ngopi, makan, atau nugas dekat UMS.',address:'Jl. Al Ikhlas, Mendungan, Pabelan, Kartasura',emoji:'🍰',image:'assets/sponsors/lightspace.png',link:'https://www.google.com/maps/search/?api=1&query=Lightspace+Coffee+Eatery+Mendungan+Kartasura'}
];

// Public, read-only JSON endpoint. Deploy as a web app executing as the owner,
// with access set to Anyone. The Sheet itself remains private.
function doGet(e) {
  e=e||{};const q=e.parameter||{};const book=SpreadsheetApp.openById(CATALOG_SHEET_ID);
  if(q.action==='setLike')return setGlobalLike_(book,q,e);
  const stats=readLikeStats_(book,hashVisitor_(q.visitor||''));
  const payload={updatedAt:new Date().toISOString(),products:readProducts_(book),sponsors:readSponsors_(book),settings:readSettings_(book),likes:stats.counts,myLikes:stats.mine};
  return respond_(payload,e);
}
function likeSheet_(book){let s=book.getSheetByName('Likes');if(!s){s=book.insertSheet('Likes');s.appendRow(['Product ID','Visitor Hash','Liked','Updated At']);}else if(s.getLastRow()===0)s.appendRow(['Product ID','Visitor Hash','Liked','Updated At']);return s;}
function hashVisitor_(visitor){visitor=String(visitor||'');if(!/^[A-Fa-f0-9]{32,100}$/.test(visitor))return '';const bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,visitor);return bytes.map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');}
function readLikeStats_(book,visitorHash){const s=likeSheet_(book),rows=s.getLastRow()>1?s.getRange(2,1,s.getLastRow()-1,4).getValues():[],counts={},mine=[];rows.forEach(r=>{const id=String(r[0]||'');if(!id||r[2]!==true)return;counts[id]=(counts[id]||0)+1;if(visitorHash&&String(r[1])===visitorHash)mine.push(id);});return {counts:counts,mine:mine};}
function setGlobalLike_(book,q,e){
  const visitorHash=hashVisitor_(q.visitor),product=String(q.product||''),want=q.liked==='1';
  if(!visitorHash)return respond_({error:'Identitas pengunjung tidak valid.'},e);
  if(!/^[A-Za-z0-9_-]{1,100}$/.test(product))return respond_({error:'ID produk tidak valid.'},e);
  const cache=CacheService.getScriptCache(),rateKey='like-rate-'+visitorHash;let used=Number(cache.get(rateKey)||0);if(used>=120)return respond_({error:'Batas perubahan suka harian tercapai. Silakan coba besok.'},e);
  const lock=LockService.getScriptLock();lock.waitLock(12000);
  try{
    const s=likeSheet_(book),last=s.getLastRow(),rows=last>1?s.getRange(2,1,last-1,4).getValues():[];let rowIndex=-1;
    for(let i=0;i<rows.length;i++)if(String(rows[i][0])===product&&String(rows[i][1])===visitorHash){rowIndex=i+2;break;}
    if(rowIndex<0){s.appendRow([product,visitorHash,want,new Date()]);}else{s.getRange(rowIndex,3,1,2).setValues([[want,new Date()]]);}
    SpreadsheetApp.flush();used++;cache.put(rateKey,String(used),86400);
    const stats=readLikeStats_(book,visitorHash);
    return respond_({ok:true,likes:{[product]:Number(stats.counts[product]||0)},active:stats.mine.includes(product)},e);
  }finally{lock.releaseLock();}
}

function readProducts_(book) {
  const sheet = book.getSheetByName('Products') || book.getSheets()[0];
  const rows = sheet.getDataRange().getValues();
  if (rows.length < 2) return [];
  return rows.slice(1).filter(r=>String(r[0]||'').trim()).map(r=>{
    const images=[r[8],r[9],r[10]].map(v=>String(v||'').trim()).filter(Boolean);
    const p={id:String(r[0]),brand:String(r[1]||''),name:String(r[2]||''),price:Number(r[3])||0,discount:Number(r[4])||0,category:String(r[5]||''),badge:String(r[6]||''),specs:String(r[7]||''),images:images};
    if(images.length)p.image=images[0];
    return p;
  });
}
function readSponsors_(book) {
  const sheet=book.getSheetByName('Sponsors');
  if(!sheet)return DEFAULT_SPONSORS;
  if(sheet.getLastRow()<2)return [];
  return sheet.getDataRange().getValues().slice(1).filter(r=>String(r[0]||'').trim()).map(r=>({id:String(r[0]),name:String(r[1]||''),category:String(r[2]||''),description:String(r[3]||''),address:String(r[4]||''),emoji:String(r[5]||''),image:String(r[6]||''),link:String(r[7]||'')}));
}
function readSettings_(book) {
  const sheet=book.getSheetByName('Settings');
  if(!sheet||!sheet.getRange(2,1).getValue())return DEFAULT_SETTINGS;
  try{return Object.assign({},DEFAULT_SETTINGS,JSON.parse(String(sheet.getRange(2,1).getValue())));}catch(e){return DEFAULT_SETTINGS;}
}
function respond_(data,e) {
  const json=JSON.stringify(data), callback=String((e&&e.parameter&&e.parameter.callback)||'');
  if(callback){if(!/^[A-Za-z_$][0-9A-Za-z_$]{0,80}$/.test(callback))return ContentService.createTextOutput('Invalid callback').setMimeType(ContentService.MimeType.TEXT);return ContentService.createTextOutput(callback+'('+json+');').setMimeType(ContentService.MimeType.JAVASCRIPT);}
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
