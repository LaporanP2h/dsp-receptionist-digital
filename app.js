(() => {
  const cfg=window.DSP_RECEPTIONIST_CONFIG||{};
  const endpoint=(cfg.appsScriptUrl||'').trim(), token=(cfg.accessToken||'').trim();
  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const toast=msg=>{const el=$('#toast');el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),3500)};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const deptList=['GA','HR','SHE','LOGISTIK','OPERATIONAL','MOBILE PLANT','FIXED PLANT','POWER PLANT','INFRA PROJECT'];
  const pages={dashboard:['⌂　Dashboard','Ringkasan kunjungan tamu kantor dan site DSP.'],registrasi:['♙　Registrasi Tamu','Pencatatan identitas dan tujuan kunjungan.'],checkout:['⇥　Tamu Keluar','Proses checkout pengunjung.'],monitoring:['◉　Monitoring Pengunjung','Pantau tamu yang masih berada di lokasi.'],riwayat:['◷　Riwayat Kunjungan','Cari dan telusuri riwayat kunjungan.'],laporan:['▥　Laporan & Analitik','Analisis kunjungan untuk Supervisor GA dan manajemen.'],master:['▤　Master Data','Daftar departemen yang disamakan dengan DSP Request Konsumsi.'],pengaturan:['⚙　Pengaturan','Identitas dan preferensi aplikasi.']};
  let pending=null, dashboardData=null;
  function showPage(key){
    $$('.page').forEach(p=>p.classList.toggle('active',p.id===key));
    $$('.nav').forEach(n=>n.classList.toggle('active',n.dataset.page===key));
    $('#pageTitle').textContent=pages[key][0];$('#pageSub').textContent=pages[key][1];
    $('#sidebar').classList.remove('open');window.scrollTo({top:0,behavior:'smooth'});
    if(['dashboard','monitoring','riwayat','laporan'].includes(key))loadDashboard();
  }
  $$('.nav').forEach(n=>n.addEventListener('click',()=>showPage(n.dataset.page)));
  $('#menuBtn').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
  function ready(){if(!endpoint||!/^https:\/\/script\.google\.com\/macros\/s\//.test(endpoint)){toast('URL Apps Script belum disetel di config.js.');return false;}return true;}
  function setBusy(btn,busy){btn.disabled=busy;btn.dataset.original??=btn.textContent;btn.textContent=busy?'Mengirim data…':btn.dataset.original;}
  function send(form,action,btn){
    if(!ready())return;
    const fd=new FormData(form),payload={action,accessToken:token};
    for(const [k,v] of fd.entries())payload[k]=String(v).trim();
    if(action==='checkin'){payload.visitId='DSP-'+new Date().toISOString().replace(/[-:TZ.]/g,'').slice(0,14)+'-'+Math.random().toString(36).slice(2,6).toUpperCase();payload.clientTime=new Date().toISOString();}
    pending={action,form,btn,visitId:payload.visitId||''};
    const transport=$('#transportForm');transport.innerHTML='';
    Object.entries(payload).forEach(([k,v])=>{const i=document.createElement('input');i.type='hidden';i.name=k;i.value=v;transport.appendChild(i);});
    transport.action=endpoint;setBusy(btn,true);transport.submit();toast('Mengirim data ke database DSP…');
  }
  $('#checkinForm').addEventListener('submit',e=>{e.preventDefault();send(e.currentTarget,'checkin',$('#saveCheckin'));});
  $('#checkoutForm').addEventListener('submit',e=>{e.preventDefault();send(e.currentTarget,'checkout',$('#saveCheckout'));});
  window.addEventListener('message',e=>{
    if(!e.data||e.data.source!=='DSP_RECEPTIONIST'||!pending)return;
    const p=pending;setBusy(p.btn,false);
    if(e.data.ok){
      if(p.action==='checkin'){p.form.reset();toast('Registrasi berhasil. ID: '+(e.data.visitId||p.visitId));}
      else{p.form.reset();toast('Checkout berhasil dicatat.');}
      pending=null;loadDashboard();
      if(p.action==='checkin')showPage('dashboard');
    }else{toast('Gagal: '+(e.data.message||'Periksa koneksi.'));pending=null;}
  });
  function jsonp(action,params={}){
    return new Promise((resolve,reject)=>{
      if(!endpoint)return reject(Error('Endpoint belum diatur'));
      const cb='dsp_'+action.replace(/\W/g,'')+'_'+Math.random().toString(36).slice(2);
      const script=document.createElement('script'),timer=setTimeout(()=>{cleanup();reject(Error('Waktu koneksi habis'));},15000);
      function cleanup(){clearTimeout(timer);delete window[cb];script.remove();}
      window[cb]=data=>{cleanup();resolve(data);};
      const q=new URLSearchParams({action,accessToken:token,callback:cb,...params});
      script.src=endpoint+'?'+q.toString();script.onerror=()=>{cleanup();reject(Error('Gagal menghubungi database'));};
      document.head.appendChild(script);
    });
  }
  function fmtDate(s){return String(s||'');}
  function statusTag(s){return `<span class="status ${s==='SUDAH KELUAR'?'out':''}">${esc(s||'-')}</span>`;}
  function renderMeters(elId,items){
    const el=$(elId);if(!items||!items.length){el.innerHTML='<div class="empty">Belum ada data.</div>';return;}
    const max=Math.max(...items.map(x=>Number(x.count)||0),1);
    el.innerHTML=items.slice(0,7).map(x=>`<div class="meter-row"><span>${esc(x.name)}</span><div class="meter-track"><div class="meter-fill" style="width:${Math.max(2,(x.count/max)*100)}%"></div></div><b>${Number(x.count)||0}</b></div>`).join('');
  }
  function renderDaily(items){
    const el=$('#dailyChart');if(!items||!items.length){el.textContent='Belum ada kunjungan pada periode ini.';return;}
    const max=Math.max(...items.map(x=>x.count),1);
    el.innerHTML='<div class="daily-bars">'+items.map(x=>`<div class="daily-col"><b style="height:${Math.max(3,x.count/max*100)}%" title="${x.count}"></b><small>${esc(x.label)}</small></div>`).join('')+'</div>';
  }
  function renderRows(rows){
    const recent=(rows||[]).slice(0,8);
    $('#recentRows').innerHTML=recent.length?recent.map(r=>`<tr><td>${esc(r.timeIn)}</td><td>${esc(r.visitorName)}</td><td>${esc(r.company)}</td><td>${esc(r.location)}</td><td>${statusTag(r.status)}</td></tr>`).join(''):'<tr><td colspan="5">Belum ada data kunjungan.</td></tr>';
    const active=(rows||[]).filter(r=>r.status==='MASIH DI LOKASI');
    $('#insideBadge').textContent=active.length;$('#activeBadge').textContent=active.length;
    const list=active.slice(0,6).map(r=>`<div class="visitor-item"><span class="building">▦</span><div><b>${esc(r.company||r.visitorName)}</b><small>${esc(r.location)} · ${esc(r.timeIn)} · ${esc(r.department)}</small></div><span class="tag">Berlangsung</span></div>`).join('')||'<div class="empty">Tidak ada tamu yang masih di lokasi.</div>';
    $('#notCheckoutList').innerHTML=list;$('#activeList').innerHTML=list;
    $('#monitorRows').innerHTML=active.length?active.map(r=>`<tr><td>${esc(r.visitId)}</td><td>${esc(r.visitorName)}<br>${esc(r.company)}</td><td>${esc(r.location)}</td><td>${esc(r.department)}</td><td>${esc(r.timeIn)}</td><td>${statusTag(r.status)}</td></tr>`).join(''):'<tr><td colspan="6">Tidak ada pengunjung aktif.</td></tr>';
    applyHistoryFilter(rows||[]);
  }
  function applyHistoryFilter(rows){
    const q=($('#historySearch')?.value||'').toLowerCase(),dep=$('#historyDept')?.value||'',st=$('#historyStatus')?.value||'',date=$('#historyDate')?.value||'';
    const filtered=rows.filter(r=>{
      const hay=[r.visitId,r.visitorName,r.company,r.hostName].join(' ').toLowerCase();
      let dateOk=true;if(date){const [y,m,d]=date.split('-');dateOk=r.date===`${d}/${m}/${y}`;}
      return (!q||hay.includes(q))&&(!dep||r.department===dep)&&(!st||r.status===st)&&dateOk;
    });
    $('#historyRows').innerHTML=filtered.length?filtered.map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.visitId)}</td><td>${esc(r.visitorName)}</td><td>${esc(r.company)}</td><td>${esc(r.location)}</td><td>${esc(r.department)}</td><td>${esc(r.timeIn)}</td><td>${esc(r.timeOut||'-')}</td><td>${statusTag(r.status)}</td></tr>`).join(''):'<tr><td colspan="9">Tidak ada data yang sesuai filter.</td></tr>';
  }
  function loadDashboard(){
    if(!ready())return;
    jsonp('dashboard').then(data=>{
      if(!data.ok)throw Error(data.message||'Gagal membaca data');
      dashboardData=data;
      $('#todayCount').textContent=data.today??0;$('#insideCount').textContent=data.inside??0;$('#checkoutCount').textContent=data.checkedOut??0;$('#monthCount').textContent=data.month??0;
      $('#reportMonth').textContent=data.month??0;$('#reportAverage').textContent=data.average??0;$('#reportLocation').textContent=data.topLocation||'-';
      renderDaily(data.daily||[]);renderMeters('#deptChart',data.byDepartment||[]);renderMeters('#locationChart',data.byLocation||[]);
      renderRows(data.rows||[]);
    }).catch(err=>{
      // Backward compatibility with deployed V1 Apps Script stats endpoint.
      jsonp('stats').then(s=>{if(s.ok){$('#todayCount').textContent=s.today??0;$('#insideCount').textContent=s.inside??0;$('#checkoutCount').textContent=s.checkedOut??0;$('#monthCount').textContent='—';}}
      ).catch(()=>toast('Database belum merespons. Periksa deployment Apps Script.'));
    });
  }
  $('#historyRefresh').addEventListener('click',()=>applyHistoryFilter(dashboardData?.rows||[]));
  ['historySearch','historyDept','historyStatus','historyDate'].forEach(id=>$('#'+id).addEventListener('input',()=>applyHistoryFilter(dashboardData?.rows||[])));
  $('#exportBtn').addEventListener('click',()=>{
    const rows=dashboardData?.rows||[];if(!rows.length){toast('Belum ada data untuk diekspor.');return;}
    const cols=['Tanggal','ID','Nama','Perusahaan','HP','Lokasi','Departemen','Penerima','Keperluan','Masuk','Keluar','Status'];
    const keys=['date','visitId','visitorName','company','phone','location','department','hostName','purpose','timeIn','timeOut','status'];
    const csv=[cols,...rows.map(r=>keys.map(k=>String(r[k]??'')))].map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='DSP_REKAP_KUNJUNGAN.csv';a.click();URL.revokeObjectURL(a.href);
  });
  $('#globalSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){const q=e.currentTarget.value;showPage('riwayat');$('#historySearch').value=q;applyHistoryFilter(dashboardData?.rows||[]);}});
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#globalSearch').focus();}});
  loadDashboard();
  if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();