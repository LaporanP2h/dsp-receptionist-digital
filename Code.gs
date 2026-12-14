/**
 * DSP RECEPTIONIST DIGITAL - BACKEND V9 CONNECTED
 * Terhubung ke spreadsheet aktif yang memiliki header DATABASE TAMU A:Q.
 * Tidak membuat spreadsheet baru, tidak menghapus baris, dan tidak mengubah header.
 * Deploy sebagai Web App: Execute as Me, Access Anyone.
 */
const DSP = {
  timezone: 'Asia/Makassar',
  active: ['MASIH DI LOKASI','MASIH DILOKASI','BERLANGSUNG','AKTIF'],
  closed: ['SUDAH KELUAR','SELESAI','CHECKOUT','CHECKED OUT']
};

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    const action = String(p.action || 'ping').toLowerCase();
    let result;
    if (action === 'ping') {
      result = {ok:true, message:'DSP Receptionist API aktif', timestamp:new Date().toISOString()};
    } else if (action === 'dashboard' || action === 'stats') {
      result = {ok:true, data: dashboardData_(readVisits_())};
    } else if (action === 'history' || action === 'visits') {
      let rows = readVisits_();
      if (p.date) rows = rows.filter(r => r.dateKey === normalizeDate_(p.date));
      if (p.from) rows = rows.filter(r => r.dateKey >= normalizeDate_(p.from));
      if (p.to) rows = rows.filter(r => r.dateKey <= normalizeDate_(p.to));
      if (p.status) rows = rows.filter(r => norm_(r.status) === norm_(p.status));
      result = {ok:true, data:rows.sort(sortNewest_)};
    } else if (action === 'monitoring' || action === 'active') {
      result = {ok:true, data:readVisits_().filter(r => isActive_(r.status)).sort(sortNewest_)};
    } else {
      result = {ok:false, error:'Aksi tidak dikenal: ' + action};
    }
    return jsonOutput_(result, p.callback);
  } catch (err) {
    return jsonOutput_({ok:false,error:String(err.message || err)}, p.callback);
  }
}

/** POST dari form HTML tersembunyi/iframe. */
function doPost(e) {
  try {
    const p = postParams_(e);
    const action = String(p.action || '').toLowerCase();
    let result;
    if (action === 'register' || action === 'checkin' || action === 'create') {
      result = registerVisit_(p);
    } else if (action === 'checkout') {
      result = checkoutVisit_(p);
    } else {
      result = {ok:false,message:'Aksi POST tidak dikenal.'};
    }
    return postMessageOutput_(result);
  } catch (err) {
    return postMessageOutput_({ok:false,message:String(err.message || err)});
  }
}

function postParams_(e) {
  if (e && e.parameter && Object.keys(e.parameter).length) return e.parameter;
  if (e && e.postData && e.postData.contents) {
    const type = String(e.postData.type || '').toLowerCase();
    if (type.indexOf('json') >= 0) return JSON.parse(e.postData.contents);
    return e.parameter || {};
  }
  throw new Error('Data POST kosong.');
}

function databaseSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Apps Script tidak terikat ke spreadsheet DSP. Buka dari Ekstensi > Apps Script.');
  for (const sh of ss.getSheets()) {
    if (sh.getLastRow() < 1 || sh.getLastColumn() < 17) continue;
    const h = sh.getRange(1,1,1,17).getDisplayValues()[0].map(norm_);
    if (h[0] === 'ID KUNJUNGAN' && h[1] === 'TANGGAL' && h[16] === 'STATUS') return sh;
  }
  throw new Error('Tab DATABASE TAMU dengan header A:Q tidak ditemukan. Tidak ada data yang diubah.');
}

function readVisits_() {
  const sh = databaseSheet_();
  const last = sh.getLastRow();
  if (last < 2) return [];
  const rg = sh.getRange(2,1,last-1,17);
  const values = rg.getValues();
  const shown = rg.getDisplayValues();
  const out = [];
  values.forEach((r,i) => {
    if (!r[0] && !r[3]) return;
    out.push({
      id:String(r[0] || ''), date:String(shown[i][1] || ''),
      dateKey:dateKey_(r[1],shown[i][1]), timeIn:String(shown[i][2] || ''),
      name:String(r[3] || ''), company:String(r[4] || ''), phone:String(r[5] || ''),
      identity:String(r[6] || ''), location:String(r[7] || ''), department:String(r[8] || ''),
      employee:String(r[9] || ''), vehicle:String(r[10] || ''), purpose:String(r[11] || ''),
      visitorCount:Number(r[12] || 1), receptionistIn:String(r[13] || ''),
      timeOut:String(shown[i][14] || ''), receptionistOut:String(r[15] || ''),
      status:String(r[16] || ''), _row:i+2
    });
  });
  return out;
}

function dashboardData_(rows) {
  const today = Utilities.formatDate(new Date(), DSP.timezone, 'yyyy-MM-dd');
  const month = today.slice(0,7);
  const todayRows = rows.filter(r => r.dateKey === today);
  const monthRows = rows.filter(r => r.dateKey.slice(0,7) === month);
  const activeRows = rows.filter(r => isActive_(r.status));
  const closedRows = todayRows.filter(r => isClosed_(r.status));
  const dailyMap = {}, locMap = {}, deptMap = {}, catMap = {};
  monthRows.forEach(r => {
    const n = r.visitorCount || 1;
    dailyMap[r.dateKey] = (dailyMap[r.dateKey] || 0) + n;
    const loc = r.location || 'Tidak disebutkan'; locMap[loc] = (locMap[loc] || 0) + n;
    const dep = r.department || 'Tidak disebutkan'; deptMap[dep] = (deptMap[dep] || 0) + 1;
    const cat = category_(r); catMap[cat] = (catMap[cat] || 0) + 1;
  });
  return {
    date:today,
    totalToday:sumVisitors_(todayRows),
    activeCount:sumVisitors_(activeRows),
    checkedOutToday:sumVisitors_(closedRows),
    totalMonth:sumVisitors_(monthRows),
    daily:Object.keys(dailyMap).sort().map(k => ({date:k,count:dailyMap[k]})),
    locations:series_(locMap), departments:series_(deptMap), categories:series_(catMap),
    active:activeRows.sort(sortNewest_).slice(0,8),
    latest:rows.slice().sort(sortNewest_).slice(0,8)
  };
}

function registerVisit_(p) {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = databaseSheet_();
    const id = String(p.id || p.visitId || makeId_());
    const existing = findId_(sh,id);
    if (existing) return {ok:true,duplicate:true,visitId:id,message:'ID kunjungan sudah tercatat.'};
    const date = p.date || Utilities.formatDate(new Date(),DSP.timezone,'yyyy-MM-dd');
    const timeIn = p.timeIn || Utilities.formatDate(new Date(),DSP.timezone,'HH:mm:ss');
    const row = [
      id,date,timeIn,p.name || p.visitorName || '',p.company || '',p.phone || '',
      p.identity || p.identityNo || '',p.location || p.visitLocation || '',
      p.department || '',p.employee || p.hostName || '',p.vehicle || p.vehicleNo || '',
      p.purpose || '',Math.max(1,Number(p.visitorCount || 1)),
      p.receptionistIn || p.receptionist || '', '', '', 'MASIH DI LOKASI'
    ];
    sh.appendRow(row);
    return {ok:true,visitId:id,message:'Registrasi berhasil disimpan.'};
  } finally { lock.releaseLock(); }
}

function checkoutVisit_(p) {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = databaseSheet_();
    const id = String(p.visitId || p.id || '').trim();
    if (!id) throw new Error('ID kunjungan wajib diisi.');
    const row = findId_(sh,id);
    if (!row) throw new Error('ID kunjungan tidak ditemukan: ' + id);
    const status = String(sh.getRange(row,17).getDisplayValue() || '');
    if (isClosed_(status)) return {ok:true,alreadyClosed:true,visitId:id,message:'Tamu sudah checkout.'};
    sh.getRange(row,15).setValue(p.timeOut || Utilities.formatDate(new Date(),DSP.timezone,'HH:mm:ss'));
    sh.getRange(row,16).setValue(p.receptionistOut || p.receptionist || '');
    sh.getRange(row,17).setValue('SUDAH KELUAR');
    return {ok:true,visitId:id,message:'Checkout berhasil dicatat.'};
  } finally { lock.releaseLock(); }
}

function findId_(sh,id) {
  if (sh.getLastRow() < 2) return 0;
  const cell = sh.getRange(2,1,sh.getLastRow()-1,1).createTextFinder(id).matchEntireCell(true).findNext();
  return cell ? cell.getRow() : 0;
}
function sumVisitors_(rows) { return rows.reduce((n,r) => n + (r.visitorCount || 1),0); }
function isActive_(s) { return DSP.active.indexOf(norm_(s)) >= 0; }
function isClosed_(s) { return DSP.closed.indexOf(norm_(s)) >= 0; }
function category_(r) {
  const s = (r.company+' '+r.purpose).toLowerCase();
  if (/vendor|kontraktor/.test(s)) return 'Vendor / Kontraktor';
  if (/audit|pemeriksa|inspekt/.test(s)) return 'Audit / Pemeriksa';
  if (/dinas|instansi pemerintah|polisi|tni/.test(s)) return 'Instansi Pemerintah';
  if (/internal|karyawan|pegawai|staff/.test(s)) return 'Tamu Internal';
  return 'Lainnya';
}
function series_(o) { return Object.keys(o).map(k=>({label:k,count:o[k]})).sort((a,b)=>b.count-a.count); }
function sortNewest_(a,b) { return (b.dateKey+b.timeIn).localeCompare(a.dateKey+a.timeIn); }
function dateKey_(v,shown) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v,DSP.timezone,'yyyy-MM-dd');
  return normalizeDate_(shown || v);
}
function normalizeDate_(v) {
  const s=String(v || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2) : s;
}
function norm_(v) { return String(v == null ? '' : v).trim().toUpperCase().replace(/\s+/g,' '); }
function makeId_() { return 'DSP-'+Utilities.formatDate(new Date(),DSP.timezone,'yyyyMMddHHmmss')+'-'+Utilities.getUuid().slice(0,4).toUpperCase(); }
function jsonOutput_(obj,callback) {
  const json=JSON.stringify(obj);
  if (callback && /^[A-Za-z_$][\w.$]*$/.test(callback)) return ContentService.createTextOutput(callback+'('+json+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
function postMessageOutput_(obj) {
  const json=JSON.stringify(obj).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
  const html='<!doctype html><html><body><script>window.parent.postMessage(Object.assign({source:"DSP_RECEPTIONIST"},'+json+'),"*");</script></body></html>';
  return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Tes baca database tanpa mengubah data. */
function testConnection() {
  const ss=SpreadsheetApp.getActiveSpreadsheet(), sh=databaseSheet_(), rows=readVisits_();
  Logger.log('Spreadsheet: '+ss.getName());
  Logger.log('Tab database: '+sh.getName());
  Logger.log('Jumlah baris data: '+Math.max(0,sh.getLastRow()-1));
  Logger.log('Tes baca: '+JSON.stringify({ok:true,count:rows.length}));
}
