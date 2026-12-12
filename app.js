(() => {
  const cfg = window.DSP_RECEPTIONIST_CONFIG || {};
  const endpoint = (cfg.appsScriptUrl || '').trim();
  const token = (cfg.accessToken || '').trim();
  const $ = (s) => document.querySelector(s);
  let pendingAction = null;
  let pendingTimer = null;

  const toast = (message, kind='info') => {
    const el = $('#toast');
    el.textContent = message;
    el.dataset.kind = kind;
    el.classList.add('show');
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => el.classList.remove('show'), 5200);
  };
  const setBusy = (button, busy, label) => {
    button.disabled = busy;
    button.dataset.original ||= button.innerHTML;
    button.innerHTML = busy ? '⏳ Mengirim data…' : (label || button.dataset.original);
  };

  document.querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === btn));
    $('#checkinPanel').classList.toggle('hidden', btn.dataset.tab !== 'checkin');
    $('#checkoutPanel').classList.toggle('hidden', btn.dataset.tab !== 'checkout');
  }));

  function ready() {
    if (!endpoint || !/^https:\/\/script\.google\.com\/macros\/s\//.test(endpoint)) {
      toast('Integrasi belum disetel. Periksa config.js.', 'error'); return false;
    }
    return true;
  }

  function send(form, action, button) {
    if (!ready() || pendingAction) return;
    const data = new FormData(form);
    const payload = { action, accessToken: token };
    for (const [key, value] of data.entries()) payload[key] = String(value).trim();
    if (action === 'checkin') {
      payload.visitId = 'DSP-' + new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    }
    pendingAction = { action, button, form, visitId: payload.visitId || '' };
    const transport = $('#transportForm');
    transport.innerHTML = '';
    Object.entries(payload).forEach(([name, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden'; input.name = name; input.value = value;
      transport.appendChild(input);
    });
    transport.action = endpoint;
    setBusy(button, true);
    toast('Mengirim data ke database DSP…');
    transport.submit();

    // If Apps Script saves the row but its browser response is delayed, never claim success.
    pendingTimer = setTimeout(() => {
      if (!pendingAction) return;
      const current = pendingAction;
      setBusy(current.button, false);
      pendingAction = null;
      toast('Belum ada konfirmasi dari server. Periksa DATABASE TAMU sebelum mencoba kirim ulang agar tidak tercatat ganda.', 'warning');
      loadStats();
    }, 25000);
  }

  $('#checkinForm').addEventListener('submit', e => { e.preventDefault(); send(e.currentTarget, 'checkin', $('#saveCheckin')); });
  $('#checkoutForm').addEventListener('submit', e => { e.preventDefault(); send(e.currentTarget, 'checkout', $('#saveCheckout')); });

  window.addEventListener('message', event => {
    if (!event.data || event.data.source !== 'DSP_RECEPTIONIST' || !pendingAction) return;
    clearTimeout(pendingTimer);
    const result = event.data;
    const current = pendingAction;
    setBusy(current.button, false);
    if (result.ok) {
      current.form.reset();
      if (current.action === 'checkin') {
        const checkoutId = $('#checkoutForm [name="visitId"]');
        if (checkoutId) checkoutId.value = result.visitId || current.visitId;
        current.button.innerHTML = '✓ Berhasil Disimpan';
        toast('Tamu berhasil didaftarkan. ID: ' + (result.visitId || current.visitId), 'success');
      } else {
        current.button.innerHTML = '✓ Berhasil Dicatat';
        toast('Jam keluar berhasil dicatat.', 'success');
      }
      setTimeout(() => { current.button.innerHTML = current.button.dataset.original; }, 3500);
      pendingAction = null;
      loadStats();
    } else {
      pendingAction = null;
      toast('Gagal menyimpan: ' + (result.message || 'Periksa koneksi dan konfigurasi.'), 'error');
    }
  });

  function loadStats() {
    if (!endpoint) return;
    const callback = 'dspStats_' + Math.random().toString(36).slice(2);
    const script = document.createElement('script');
    window[callback] = data => {
      if (data && data.ok) {
        $('#todayCount').textContent = data.today ?? 0;
        $('#insideCount').textContent = data.inside ?? 0;
        $('#checkoutCount').textContent = data.checkedOut ?? 0;
      } else if (data && !data.ok) {
        toast('Dashboard belum dapat membaca data: ' + (data.message || 'Periksa koneksi.'), 'warning');
      }
      delete window[callback];
      script.remove();
    };
    script.onerror = () => { delete window[callback]; script.remove(); };
    script.src = endpoint + '?action=stats&accessToken=' + encodeURIComponent(token) + '&callback=' + callback + '&_=' + Date.now();
    document.head.appendChild(script);
  }

  loadStats();
  // Keep dashboard fresh while the receptionist page remains open.
  setInterval(loadStats, 30000);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();