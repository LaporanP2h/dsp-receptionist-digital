const DB_SHEET = 'DATABASE TAMU';
const DSP_DEPARTMENTS = ['GA','HR','SHE','LOGISTIK','OPERATIONAL','MOBILE PLANT','FIXED PLANT','POWER PLANT','INFRA PROJECT'];

/** API baca/tulis DSP Receptionist V9. Tidak membuat atau menghapus sheet. */
function doPost(e) {
  try {
    const p=(e&&e.parameter)||{}; assertToken_(p.accessToken);
    const sh=getDatabase_();
    if(p.action==='checkin') {
      const required=['visitId','visitorName','company','phone','visitLocation','department','hostName','purpose','receptionist'];
      required.forEach(k=>{if(!String(p[k]||'').trim())throw new Error('Kolom wajib belum lengkap: '+k);});
      if(!DSP_DEPARTMENTS.includes(String(p.department)))throw new Error('Departemen tidak sesuai daftar DSP.');
      const lock=LockService.getScriptLock(); lock.waitLock(15000);
      try {
        const last=sh.getLastRow();
        if(last>1){const ids=sh.getRange(2,1,last-1,1).getDisplayValues().flat();if(ids.includes(String(p.visitId)))return response_({ok:true,action:'checkin',visitId:p.visitId,duplicate:true,message:'ID sudah tersimpan sebelumnya.'});}
        const now=eventDate_(p.clientTime),tz=Session.getScriptTimeZone()||'Asia/Makassar';
        sh.appendRow([safe_(p.visitId),Utilities.formatDate(now,tz,'dd/MM/yyyy'),Utilities.formatDate(now,tz,'HH:mm:ss'),safe_(p.visitorName),safe_(p.company),safe_(p.phone),safe_(p.identityNo),safe_(p.visitLocation),safe_(p.department),safe_(p.hostName),safe_(p.vehicleNo),safe_(p.purpose),Math.max(1,Number(p.visitorCount)||1),safe_(p.receptionist),'','','MASIH DI LOKASI']);
      } finally { lock.releaseLock(); }
      return response_({ok:true,action:'checkin',visitId:p.visitId,message:'Registrasi tersimpan.'});
    }
    if(p.action==='checkout') {
      if(!p.visitId)throw new Error('ID kunjungan wajib diisi.');
      const values=sh.getDataRange().getDisplayValues();let row=-1;
      for(let i=values.length-1;i>=1;i--){if(String(values[i][0])===String(p.visitId)){row=i+1;break;}}
      if(row<0)throw new Error('ID kunjungan tidak ditemukan.');
      if(values[row-1][16]==='SUDAH KELUAR')return response_({ok:true,action:'checkout',visitId:p.visitId,duplicate:true,message:'Checkout sudah tercatat.'});
      const tz=Session.getScriptTimeZone()||'Asia/Makassar';
      sh.getRange(row,15,1,3).setValues([[Utilities.formatDate(eventDate_(p.clientTime),tz,'HH:mm:ss'),safe_(p.receptionist),'SUDAH KELUAR']]);
      return response_({ok:true,action:'checkout',visitId:p.visitId,message:'Checkout tersimpan.'});
    }
    throw new Error('Aksi tidak dikenal.');
  } catch(err) { return response_({ok:false,message:String(err.message||err)}); }
}

function doGet(e) {
  const p=(e&&e.parameter)||{},callback=String(p.callback||'');
  try {
    assertToken_(p.accessToken);
    if(p.action==='dashboard')return jsonp_(getDashboard_(),callback);
    if(p.action==='stats')return jsonp_(getStats_(),callback);
    throw new Error('Aksi tidak dikenal.');
  } catch(err) { return jsonp_({ok:false,message:String(err.message||err)},callback); }
}

function getStats_(){
  const rows=getRows_(),today=today_(),todays=rows.filter(r=>r.date===today);
  return {ok:true,today:todays.length,inside:todays.filter(r=>r.status==='MASIH DI LOKASI').length,checkedOut:todays.filter(r=>r.status==='SUDAH KELUAR').length};
}
function getDashboard_(){
  const rows=getRows_(),today=today_(),now=new Date(),monthKey=Utilities.formatDate(now,tz_(),'MM/yyyy');
  const todays=rows.filter(r=>r.date===today),monthly=rows.filter(r=>r.date.slice(3)===monthKey);
  const active=rows.filter(r=>r.status==='MASIH DI LOKASI');
  const byLocation=countBy_(monthly,'location'),byDepartment=countBy_(monthly,'department');
  const dayMap={}; monthly.forEach(r=>{const d=r.date.split('/')[0];dayMap[d]=(dayMap[d]||0)+1;});
  const daily=[]; const daysInMonth=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();
  for(let d=1;d<=daysInMonth;d++)daily.push({label:String(d),count:dayMap[String(d).padStart(2,'0')]||0});
  const monthMap={}; rows.forEach(r=>{if(!r.date) return;const a=r.date.split('/');const k=a[1]+'/'+a[2];monthMap[k]=(monthMap[k]||0)+1;});
  const monthlySeries=[];for(let i=5;i>=0;i--){const dt=new Date(now.getFullYear(),now.getMonth()-i,1);const k=Utilities.formatDate(dt,tz_(),'MM/yyyy');monthlySeries.push({label:Utilities.formatDate(dt,tz_(),'MMM'),count:monthMap[k]||0});}
  return {ok:true,today:todays.length,inside:active.length,insideToday:todays.filter(r=>r.status==='MASIH DI LOKASI').length,checkedOut:todays.filter(r=>r.status==='SUDAH KELUAR').length,month:monthly.length,average:Math.round(monthly.length/Math.max(1,now.getDate())),topLocation:byLocation[0]?.name||'-',byLocation,byDepartment,daily,monthlySeries,rows:rows.slice(-5000).reverse()};
}
function getRows_(){
  const sh=getDatabase_(),values=sh.getDataRange().getDisplayValues(),out=[];
  for(let i=1;i<values.length;i++){const r=values[i];if(!r[0])continue;out.push({visitId:r[0],date:normalizeDate_(r[1]),timeIn:r[2],visitorName:r[3],company:r[4],phone:r[5],identityNo:r[6],location:r[7],department:r[8],hostName:r[9],vehicleNo:r[10],purpose:r[11],visitorCount:Number(r[12])||1,receptionist:r[13],timeOut:r[14],checkoutReceptionist:r[15],status:r[16]||'MASIH DI LOKASI'});}
  return out;
}
function countBy_(rows,key){const o={};rows.forEach(r=>{const k=String(r[key]||'Tidak diisi');o[k]=(o[k]||0)+1;});return Object.keys(o).map(name=>({name,count:o[name]})).sort((a,b)=>b.count-a.count);}
function normalizeDate_(s){s=String(s||'').trim();if(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)){const a=s.split('/');return a[0].padStart(2,'0')+'/'+a[1].padStart(2,'0')+'/'+a[2];}return s;}
function today_(){return Utilities.formatDate(new Date(),tz_(),'dd/MM/yyyy');}
function eventDate_(value){if(value){const d=new Date(value);if(!isNaN(d.getTime()))return d;}return new Date();}
function tz_(){return Session.getScriptTimeZone()||'Asia/Makassar';}
function getDatabase_(){const id=PropertiesService.getScriptProperties().getProperty('DSP_SPREADSHEET_ID');if(!id)throw new Error('DSP_SPREADSHEET_ID belum tersedia di Script Properties.');const ss=SpreadsheetApp.openById(id),sh=ss.getSheetByName(DB_SHEET);if(!sh)throw new Error('Tab DATABASE TAMU tidak ditemukan.');return sh;}
function assertToken_(token){const expected=PropertiesService.getScriptProperties().getProperty('DSP_ACCESS_TOKEN');if(!expected)throw new Error('DSP_ACCESS_TOKEN belum disetel.');if(String(token||'')!==expected)throw new Error('Token akses tidak sesuai.');}
function safe_(v){const s=String(v||'').trim();return /^[=+@]/.test(s)?"'"+s:s;}
function response_(data){data.source='DSP_RECEPTIONIST';const payload=JSON.stringify(data).replace(/</g,'\\u003c');return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><script>parent.postMessage('+payload+',"*");</script>');}
function jsonp_(data,callback){if(!/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback))return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);return ContentService.createTextOutput(callback+'('+JSON.stringify(data)+');').setMimeType(ContentService.MimeType.JAVASCRIPT);}
