(() => {
  const cfg = window.DSP_RECEPTIONIST_CONFIG || {};
  const endpoint = (cfg.appsScriptUrl || '').trim();
  const token = (cfg.accessToken || '').trim();
  const $ = (s) => document.querySelector(s);
  const toast = (message) => { const el = $('#toast'); el.textContent = message; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 4200); };
  const setBusy = (button, busy, label) => { button.disabled = busy; button.dataset.original ||= button.innerHTML; button.innerHTML = busy ? 'Mengirim data…' : (label || button.dataset.original); };
  let pendingAction = null;

  document.querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === btn));
    $('#checkinPanel').classList.toggle('hidden', btn.dataset.tab !== 'checkin');
    $('#checkoutPanel').classList.toggle('hidden', btn.dataset.tab !== 'checkout');
  }));

  function ready() {
    if (!endpoint || !/^https:\/\/script\.google\.com\/macros\/s\//.test(endpoint)) {
      toast('Integrasi belum disetel. Isi URL Apps Script di config.js terlebih dahulu.'); return false;
    }
    return true;
  }

  function send(form, action, button) {
    if (!ready()) return;
    const data = new FormData(form);
    const payload = { action, accessToken: token };
    for (const [key, value] of data.entries()) payload[key] = String(value).trim();
    if (action === 'checkin') {
      payload.visitId = 'DSP-' + new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      payload.clientTime = new Date().toISOString();
    }
    pendingAction = { action, button, form, visitId: payload.visitId || '' };
    const transport = $('#transportForm');
    transport.innerHTML = '';
    Object.entries(payload).forEach(([name, value]) => {
      const input = document.createElement('input'); input.type = 'hidden'; input.name = name; input.value = value; transport.appendChild(input);
    });
    transport.action = endpoint;
    setBusy(button, true);
    transport.submit();
    toast('Data sedang dikirim ke database DSP…');
  }

  $('#checkinForm').addEventListener('submit', e => { e.preventDefault(); send(e.currentTarget, 'checkin', $('#saveCheckin')); });
  $('#checkoutForm').addEventListener('submit', e => { e.preventDefault(); send(e.currentTarget, 'checkout', $('#saveCheckout')); });

  window.addEventListener('message', event => {
    if (!event.data || event.data.source !== 'DSP_RECEPTIONIST') return;
    const result = event.data;
    if (!pendingAction) return;
    const current = pendingAction;
    setBusy(current.button, false);
    if (result.ok) {
      if (current.action === 'checkin') {
        current.form.reset();
        const count = $('#todayCount'); if (count.textContent !== '—') count.textContent = String(Number(count.textContent) + 1);
        toast('Registrasi berhasil. ID kunjungan: ' + (result.visitId || current.visitId));
        const checkoutId = $('#checkoutForm [name="visitId"]'); if (checkoutId) checkoutId.value = result.visitId || current.visitId;
      } else {
        current.form.reset();
        toast('Jam keluar berhasil dicatat.');
      }
      loadStats();
    } else {
      toast('Gagal menyimpan: ' + (result.message || 'Periksa koneksi dan konfigurasi.'));
    }
    pendingAction = null;
  });

  function loadStats() {
    if (!endpoint) return;
    const callback = 'dspStats_' + Math.random().toString(36).slice(2);
    window[callback] = data => {
      if (data && data.ok) {
        $('#todayCount').textContent = data.today ?? 0;
        $('#insideCount').textContent = data.inside ?? 0;
        $('#checkoutCount').textContent = data.checkedOut ?? 0;
      }
      delete window[callback]; script.remove();
    };
    const script = document.createElement('script');
    script.src = endpoint + '?action=stats&accessToken=' + encodeURIComponent(token) + '&callback=' + callback;
    script.onerror = () => { delete window[callback]; script.remove(); };
    document.head.appendChild(script);
  }
  loadStats();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
