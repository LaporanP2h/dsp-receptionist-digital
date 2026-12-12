const DB_SHEET = 'DATABASE TAMU';
const HEADERS = [
  'ID KUNJUNGAN','TANGGAL','JAM MASUK','NAMA PENGUNJUNG','INSTANSI / PERUSAHAAN','NOMOR HP','NOMOR IDENTITAS',
  'LOKASI KUNJUNGAN','DEPARTEMEN TUJUAN','KARYAWAN YANG DIKUNJUNGI','NOMOR KENDARAAN','KEPERLUAN KUNJUNGAN',
  'JUMLAH PENGUNJUNG','RECEPTIONIST MASUK','JAM KELUAR','RECEPTIONIST KELUAR','STATUS'
];

// Jalankan fungsi setup() satu kali dari editor Apps Script.
function setup() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('DSP_SPREADSHEET_ID');
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create('DSP RECEPTIONIST DIGITAL - DATABASE TAMU');
    props.setProperty('DSP_SPREADSHEET_ID', ss.getId());
  }
  let sh = ss.getSheetByName(DB_SHEET) || ss.insertSheet(DB_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#145b91').setFontColor('#ffffff');
    sh.autoResizeColumns(1, HEADERS.length);
  }
  let master = ss.getSheetByName('MASTER DEPARTEMEN') || ss.insertSheet('MASTER DEPARTEMEN');
  if (master.getLastRow() === 0) {
    master.getRange(1,1,10,1).setValues([['DEPARTEMEN'],['General Affair'],['HR / Human Resources'],['HSE / K3'],['Operational'],['Engineering / Maintenance'],['Finance'],['Procurement'],['Management'],['Lainnya']]);
    master.setFrozenRows(1);
  }
  let recap = ss.getSheetByName('REKAP HARIAN') || ss.insertSheet('REKAP HARIAN');
  if (recap.getLastRow() === 0) {
    recap.getRange('A1:D1').setValues([['TANGGAL','TOTAL TAMU','MASIH DI LOKASI','SUDAH KELUAR']]);
    recap.getRange('A2').setFormula('=SORT(UNIQUE(FILTER(\''+DB_SHEET+'\'!B2:B,\''+DB_SHEET+'\'!B2:B<>"")),1,FALSE)');
    recap.getRange('B2').setFormula('=ARRAYFORMULA(IF(A2:A="","",COUNTIF(\''+DB_SHEET+'\'!B:B,A2:A)))');
    recap.getRange('C2').setFormula('=ARRAYFORMULA(IF(A2:A="","",COUNTIFS(\''+DB_SHEET+'\'!B:B,A2:A,\''+DB_SHEET+'\'!Q:Q,"MASIH DI LOKASI")))');
    recap.getRange('D2').setFormula('=ARRAYFORMULA(IF(A2:A="","",COUNTIFS(\''+DB_SHEET+'\'!B:B,A2:A,\''+DB_SHEET+'\'!Q:Q,"SUDAH KELUAR")))');
    recap.setFrozenRows(1);
  }
  Logger.log('Spreadsheet siap: ' + ss.getUrl());
  return ss.getUrl();
}

function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    assertToken_(p.accessToken);
    const ss = getSpreadsheet_();
    const sh = ss.getSheetByName(DB_SHEET);
    if (!sh) throw new Error('Sheet database belum tersedia. Jalankan setup() terlebih dahulu.');
    if (p.action === 'checkin') {
      const required = ['visitId','visitorName','company','phone','visitLocation','department','hostName','purpose','receptionist'];
      required.forEach(k => { if (!String(p[k] || '').trim()) throw new Error('Kolom wajib belum lengkap: ' + k); });
      const now = new Date();
      const tz = 'Asia/Makassar';
      sh.appendRow([
        safe_(p.visitId), Utilities.formatDate(now, tz, 'dd/MM/yyyy'), Utilities.formatDate(now, tz, 'HH:mm:ss'),
        safe_(p.visitorName), safe_(p.company), safe_(p.phone), safe_(p.identityNo), safe_(p.visitLocation),
        safe_(p.department), safe_(p.hostName), safe_(p.vehicleNo), safe_(p.purpose),
        Math.max(1, Number(p.visitorCount) || 1), safe_(p.receptionist), '', '', 'MASIH DI LOKASI'
      ]);
      return response_({ok:true, action:'checkin', visitId:p.visitId, message:'Registrasi tersimpan.'});
    }
    if (p.action === 'checkout') {
      if (!p.visitId) throw new Error('ID kunjungan wajib diisi.');
      const values = sh.getDataRange().getValues();
      let found = -1;
      for (let i = values.length - 1; i >= 1; i--) {
        if (String(values[i][0]) === String(p.visitId)) { found = i + 1; break; }
      }
      if (found < 0) throw new Error('ID kunjungan tidak ditemukan.');
      if (String(sh.getRange(found, 17).getValue()) === 'SUDAH KELUAR') throw new Error('Kunjungan ini sudah ditutup sebelumnya.');
      const tz = Session.getScriptTimeZone() || 'Asia/Makassar';
      sh.getRange(found, 15, 1, 3).setValues([[Utilities.formatDate(new Date(), tz, 'HH:mm:ss'), safe_(p.receptionist), 'SUDAH KELUAR']]);
      return response_({ok:true, action:'checkout', visitId:p.visitId, message:'Jam keluar tersimpan.'});
    }
    throw new Error('Aksi tidak dikenal.');
  } catch (err) {
    return response_({ok:false, message:String(err.message || err)});
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  const callback = String(p.callback || '');
  try {
    assertToken_(p.accessToken);
    if (p.action !== 'stats') throw new Error('Aksi tidak dikenal.');
    const sh = getSpreadsheet_().getSheetByName(DB_SHEET);
    const rows = sh.getDataRange().getDisplayValues();
    const today = Utilities.formatDate(new Date(), 'Asia/Makassar', 'dd/MM/yyyy');
    let total = 0, inside = 0, checkedOut = 0;
    for (let i=1; i<rows.length; i++) {
      const rowDate = String(rows[i][1] || '').trim();
      const status = String(rows[i][16] || '').trim().toUpperCase();
      if (rowDate === today) {
        total++;
        if (status === 'MASIH DI LOKASI') inside++;
        if (status === 'SUDAH KELUAR') checkedOut++;
      }
    }
    return jsonp_({ok:true,today:total,inside:inside,checkedOut:checkedOut}, callback);
  } catch (err) {
    return jsonp_({ok:false,message:String(err.message || err)}, callback);
  }
}

function getSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('DSP_SPREADSHEET_ID');
  if (!id) throw new Error('Database belum dibuat. Jalankan setup() terlebih dahulu.');
  return SpreadsheetApp.openById(id);
}
function assertToken_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('DSP_ACCESS_TOKEN');
  if (!expected) throw new Error('Token belum disetel pada Script Properties.');
  if (String(token || '') !== expected) throw new Error('Token akses tidak sesuai.');
}
function safe_(v) {
  const s = String(v || '').trim();
  return /^[=+@]/.test(s) ? "'" + s : s;
}
function response_(data) {
  data.source = 'DSP_RECEPTIONIST';
  const payload = JSON.stringify(data).replace(/</g, '\\u003c');
  return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><script>parent.postMessage(' + payload + ', "*");</script>');
}
function jsonp_(data, callback) {
  if (!/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
  return ContentService.createTextOutput(callback + '(' + JSON.stringify(data) + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
}
