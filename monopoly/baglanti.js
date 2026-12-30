// İki telefon arasındaki anlık bağlantı (Supabase Realtime yayını). Veritabanına bir şey yazılmaz.
// Kasa ve zar aynı kodla aynı kanala girer; kanal kopunca kendiliğinden yeniden bağlanır.
(function (g) {
  'use strict';
  const ADRES = 'wss://zfflnrerdevnflchscqe.supabase.co/realtime/v1/websocket?vsn=1.0.0&apikey=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpmZmxucmVyZGV2bmZsY2hzY3FlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA4MzQ3MjUsImV4cCI6MjA5NjQxMDcyNX0.uby8MidaKpnsceel5E_zTJm3LTYwoMrbKUryr5ZszcI';
  // on: konu öneki; masa oyunu ve Online ayrı kanal kullanır
  function kanal(on) {
  let ws = null, konu = null, alici = null, ref = 0, kalp = null, tekrar = null, cevapsiz = false, hazir = false, deneme = 0;
  const yolla = (topic, event, payload) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref), join_ref: topic === 'phoenix' ? null : '1' })); };
  function baglan() {
    clearTimeout(tekrar); if (!konu || ws) return;
    let w; try { w = new WebSocket(ADRES); } catch (e) { return; }
    ws = w; hazir = cevapsiz = false;
    w.onopen = () => {
      ref = 0; yolla(konu, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false } });
      clearInterval(kalp); kalp = setInterval(() => { if (cevapsiz) return w.close(); cevapsiz = true; yolla('phoenix', 'heartbeat', {}); }, 10000);
    };
    w.onmessage = m => {
      let d; try { d = JSON.parse(m.data); } catch (e) { return; }
      if (d.topic === 'phoenix') cevapsiz = false;
      else if (d.topic !== konu) return;
      else if (d.event === 'phx_reply' && d.ref === '1') { if (d.payload && d.payload.status === 'ok') { hazir = true; deneme = 0; alici('baglandi', {}); } else w.close(); }
      else if (d.event === 'broadcast' && d.payload) alici(String(d.payload.event), d.payload.payload || {});
      else if (d.event === 'phx_close' || d.event === 'phx_error') w.close();
    };
    w.onclose = () => { if (ws !== w) return; ws = null; hazir = false; clearInterval(kalp); clearTimeout(tekrar); if (konu) tekrar = setTimeout(baglan, Math.min(1000 * 2 ** deneme++, 5000)); };
    w.onerror = () => { try { w.close(); } catch (e) {} };
  }
  function kapat() { konu = null; clearTimeout(tekrar); clearInterval(kalp); const w = ws; ws = null; hazir = false; if (w) try { w.close(); } catch (e) {} }
  function ac(kod, fn) { const k = 'realtime:' + on + kod; if (konu === k) { alici = fn; return; } kapat(); konu = k; alici = fn; deneme = 0; baglan(); }
  const uyandir = () => { if (konu && !ws) { deneme = 0; baglan(); } };
  addEventListener('online', uyandir);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') uyandir(); });
  const yenile = () => { if (!konu) return; clearTimeout(tekrar); clearInterval(kalp); const w = ws; ws = null; hazir = false; deneme = 0; if (w) try { w.close(); } catch (e) {} baglan(); };
  return { ac, kapat, yenile, hazir: () => hazir, gonder: (tip, veri) => { if (hazir) yolla(konu, 'broadcast', { type: 'broadcast', event: tip, payload: veri || {} }); } };
  }
  g.KANAL = kanal; g.BAG = kanal('monopoly-'); g.BAGM = kanal('masa-');
})(window);
