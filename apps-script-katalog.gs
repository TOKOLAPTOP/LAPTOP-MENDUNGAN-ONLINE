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
  const book = SpreadsheetApp.openById(CATALOG_SHEET_ID);
  const products = readProducts_(book);
  const sponsors = readSponsors_(book);
  const settings = readSettings_(book);
  return respond_({updatedAt:new Date().toISOString(),products:products,sponsors:sponsors,settings:settings}, e);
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
