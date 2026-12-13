const DB_SHEET = 'DATABASE TAMU';
const HEADERS = [
  'ID KUNJUNGAN','TANGGAL','JAM MASUK','NAMA PENGUNJUNG','INSTANSI / PERUSAHAAN','NOMOR HP','NOMOR IDENTITAS',
  'LOKASI KUNJUNGAN','DEPARTEMEN TUJUAN','KARYAWAN YANG DIKUNJUNGI','NOMOR KENDARAAN','KEPERLUAN KUNJUNGAN',
  'JUMLAH PENGUNJUNG','RECEPTIONIST MASUK','JAM KELUAR','RECEPTIONIST KELUAR','STATUS'
];
const DSP_DEPARTMENTS = ['GA','HR','SHE','LOGISTIK','OPERATIONAL','MOBILE PLANT','FIXED PLANT','POWER PLANT','INFRA PROJECT'];

// Jalankan setup() hanya jika database belum pernah disiapkan.
// Fungsi ini membuat sheet awal dan master departemen sesuai Request Konsumsi.
function setup() {
  const props=PropertiesService.getScriptProperties();
  let id=props.getProperty('DSP_SPREADSHEET_ID'),ss;
  if(id) ss=SpreadsheetApp.openById(id);
  else {ss=SpreadsheetApp.create('DSP RECEPTIONIST DIGITAL - DATABASE TAMU');props.setProperty('DSP_SPREADSHEET_ID',ss.getId());}
  let sh=ss.getSheetByName(DB_SHEET)||ss.insertSheet(DB_SHEET);
  if(sh.getLastRow()===0){sh.getRange(1,1,1,HEADERS.length).setValues([HEADERS]);sh.setFrozenRows(1);sh.getRange(1,1,1,HEADERS.length).setFontWeight('bold').setBackground('#145b91').setFontColor('#ffffff');}
  let master=ss.getSheetByName('MASTER DEPARTEMEN')||ss.insertSheet('MASTER DEPARTEMEN');
  master.clearContents();master.getRange(1,1,DSP_DEPARTMENTS.length+1,1).setValues([['DEPARTEMEN'],...DSP_DEPARTMENTS.map(x=>[x])]);master.setFrozenRows(1);
  let recap=ss.getSheetByName('REKAP HARIAN')||ss.insertSheet('REKAP HARIAN');
  if(recap.getLastRow()===0){recap.getRange('A1:D1').setValues([['TANGGAL','TOTAL TAMU','MASIH DI LOKASI','SUDAH KELUAR']]);recap.setFrozenRows(1);}
  Logger.log('Spreadsheet siap: '+ss.getUrl());return ss.getUrl();
}

function doPost(e){
  try{
    const p=(e&&e.parameter)||{};assertToken_(p.accessToken);
    const ss=getSpreadsheet_(),sh=ss.getSheetByName(DB_SHEET);
    if(!sh)throw new Error('Sheet database belum tersedia. Jalankan setup() terlebih dahulu.');
    if(p.action==='checkin'){
      const required=['visitId','visitorName','company','phone','visitLocation','department','hostName','purpose','receptionist'];
      required.forEach(k=>{if(!String(p[k]||'').trim())throw new Error('Kolom wajib belum lengkap: '+k);});
      if(DSP_DEPARTMENTS.indexOf(String(p.department))<0)throw new Error('Departemen tidak sesuai master DSP Request Konsumsi.');
      const now=new Date(),tz=Session.getScriptTimeZone()||'Asia/Makassar';
      sh.appendRow([safe_(p.visitId),Utilities.formatDate(now,tz,'dd/MM/yyyy'),Utilities.formatDate(now,tz,'HH:mm:ss'),
        safe_(p.visitorName),safe_(p.company),safe_(p.phone),safe_(p.identityNo),safe_(p.visitLocation),safe_(p.department),
        safe_(p.hostName),safe_(p.vehicleNo),safe_(p.purpose),Math.max(1,Number(p.visitorCount)||1),safe_(p.receptionist),'','','MASIH DI LOKASI']);
      return response_({ok:true,action:'checkin',visitId:p.visitId,message:'Registrasi tersimpan.'});
    }
    if(p.action==='checkout'){
      if(!p.visitId)throw new Error('ID kunjungan wajib diisi.');
      const values=sh.getDataRange().getValues();let found=-1;
      for(let i=values.length-1;i>=1;i--){if(String(values[i][0])===String(p.visitId)){found=i+1;break;}}
      if(found<0)throw new Error('ID kunjungan tidak ditemukan.');
      if(String(sh.getRange(found,17).getValue())==='SUDAH KELUAR')throw new Error('Kunjungan ini sudah ditutup sebelumnya.');
      const tz=Session.getScriptTimeZone()||'Asia/Makassar';
      sh.getRange(found,15,1,3).setValues([[Utilities.formatDate(new Date(),tz,'HH:mm:ss'),safe_(p.receptionist),'SUDAH KELUAR']]);
      return response_({ok:true,action:'checkout',visitId:p.visitId,message:'Jam keluar tersimpan.'});
    }
    throw new Error('Aksi tidak dikenal.');
  }catch(err){return response_({ok:false,message:String(err.message||err)});}
}

function doGet(e){
  const p=(e&&e.parameter)||{},callback=String(p.callback||'');
  try{
    assertToken_(p.accessToken);
    if(p.action==='stats')return jsonp_(getStats_(),callback);
    if(p.action==='dashboard')return jsonp_(getDashboard_(),callback);
    throw new Error('Aksi tidak dikenal.');
  }catch(err){return jsonp_({ok:false,message:String(err.message||err)},callback);}
}

function getStats_(){
  const data=getRows_(),tz=Session.getScriptTimeZone()||'Asia/Makassar',today=Utilities.formatDate(new Date(),tz,'dd/MM/yyyy');
  const todays=data.filter(r=>r.date===today);
  return {ok:true,today:todays.length,inside:todays.filter(r=>r.status==='MASIH DI LOKASI').length,checkedOut:todays.filter(r=>r.status==='SUDAH KELUAR').length};
}
function getDashboard_(){
  const rows=getRows_(),tz=Session.getScriptTimeZone()||'Asia/Makassar';
  const today=Utilities.formatDate(new Date(),tz,'dd/MM/yyyy'),monthPrefix=Utilities.formatDate(new Date(),tz,'MM/yyyy');
  const todays=rows.filter(r=>r.date===today),monthly=rows.filter(r=>r.date&&r.date.slice(3)===monthPrefix);
  const inside=rows.filter(r=>r.status==='MASIH DI LOKASI');
  const loc={},dep={},daily={};
  monthly.forEach(r=>{const l=r.location||'Tidak diisi',d=r.department||'Tidak diisi';loc[l]=(loc[l]||0)+1;dep[d]=(dep[d]||0)+1;});
  todays.forEach(r=>{const day=(r.timeIn||'').slice(0,5)||'--:--';daily[day]=(daily[day]||0)+1;});
  const byCount=o=>Object.keys(o).map(k=>({name:k,count:o[k]})).sort((a,b)=>b.count-a.count);
  const sorted=Object.keys(daily).sort();
  const topLocation=byCount(loc)[0]?.name||'-';
  return {ok:true,today:todays.length,inside:todays.filter(r=>r.status==='MASIH DI LOKASI').length,
    checkedOut:todays.filter(r=>r.status==='SUDAH KELUAR').length,month:monthly.length,
    average:Math.round(monthly.length/Math.max(1,new Date().getDate())),topLocation,
    byLocation:byCount(loc),byDepartment:byCount(dep),
    daily:sorted.map(k=>({label:k,count:daily[k]})),
    rows:rows.slice(-500).reverse()};
}
function getRows_(){
  const sh=getSpreadsheet_().getSheetByName(DB_SHEET);if(!sh)throw new Error('Sheet DATABASE TAMU tidak ditemukan.');
  const values=sh.getDataRange().getValues();const out=[];
  for(let i=1;i<values.length;i++){
    const r=values[i];if(!r[0])continue;
    out.push({visitId:String(r[0]),date:String(r[1]),timeIn:String(r[2]),visitorName:String(r[3]),company:String(r[4]),
      phone:String(r[5]),identityNo:String(r[6]),location:String(r[7]),department:String(r[8]),hostName:String(r[9]),
      vehicleNo:String(r[10]),purpose:String(r[11]),visitorCount:Number(r[12])||1,receptionist:String(r[13]),
      timeOut:String(r[14]),checkoutReceptionist:String(r[15]),status:String(r[16])});
  }
  return out;
}
function getSpreadsheet_(){
  const id=PropertiesService.getScriptProperties().getProperty('DSP_SPREADSHEET_ID');
  if(!id)throw new Error('Database belum dibuat. Jalankan setup() terlebih dahulu.');
  return SpreadsheetApp.openById(id);
}
function assertToken_(token){
  const expected=PropertiesService.getScriptProperties().getProperty('DSP_ACCESS_TOKEN');
  if(!expected)throw new Error('Token belum disetel pada Script Properties.');
  if(String(token||'')!==expected)throw new Error('Token akses tidak sesuai.');
}
function safe_(v){const s=String(v||'').trim();return /^[=+@]/.test(s)?"'"+s:s;}
function response_(data){
  data.source='DSP_RECEPTIONIST';const payload=JSON.stringify(data).replace(/</g,'\\\\u003c');
  return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><script>parent.postMessage('+payload+', "*");</script>');
}
function jsonp_(data,callback){
  if(!/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback))return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
  return ContentService.createTextOutput(callback+'('+JSON.stringify(data)+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
}
