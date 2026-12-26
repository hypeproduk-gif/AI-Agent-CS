// Router Komando Midha: perintah Telegram + pemicu jadwal 03:00 WIB.
const OWNER_CHAT_ID = '198044928';

const item = $input.first().json;
const isTelegram = !!(item.message || item.callback_query);
const jkt = (opt) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: 'Asia/Jakarta' }, opt)).format(new Date());

// Jadwal harian 03:00: harian; Senin +7 hari; tanggal kelipatan 3 +3 hari. Dengan notifikasi.
if (!isTelegram) {
  const periods = [1];
  if (new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'short' }).format(new Date()) === 'Mon') periods.push(7);
  if (parseInt(jkt({ day: 'numeric' }), 10) % 3 === 0) periods.push(3);
  return [{ json: { chatId: OWNER_CHAT_ID, action: 'laporan', periods, silent: false } }];
}

const msg = item.message || item.callback_query.message;
const chatId = String(msg.chat.id);
const text = ((item.message && item.message.text) || '').trim();
const cmd = text.split(/\s+/)[0].split('@')[0].toLowerCase();

if (!OWNER_CHAT_ID) {
  if (cmd === '/id' || cmd === '/start') {
    return [{ json: { chatId, action: 'balas', text: 'Chat ID kamu: ' + chatId } }];
  }
  return [{ json: { chatId, action: 'balas', text: 'Bot belum dikunci ke pemilik. Kirim /id.' } }];
}
if (chatId !== OWNER_CHAT_ID) return [];

const kj = /^\/kerja(\d{1,2})?$/.exec(cmd);
if (kj) {
  const arg = text.split(/\s+/)[1];
  const n = parseInt(kj[1] || (/^\d{1,2}$/.test(arg || '') ? arg : '7'), 10);
  if (n >= 1 && n <= 90) return [{ json: { chatId, action: 'kerja', days: n, silent: false } }];
}

switch (cmd) {
  case '/ping':
    return [{ json: { chatId, action: 'balas', text: 'Komando aktif. ' + new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB' } }];
  case '/laporan':
    if (/^\d{1,2}$/.test(text.split(/\s+/)[1] || '')) { const n = parseInt(text.split(/\s+/)[1], 10); if (n >= 1 && n <= 90) return [{ json: { chatId, action: 'laporan', periods: [n], silent: false } }]; }
    return [{ json: { chatId, action: 'laporan', periods: [1], silent: false } }];
  case '/laporan3':
    return [{ json: { chatId, action: 'laporan', periods: [3], silent: false } }];
  case '/laporan7':
    return [{ json: { chatId, action: 'laporan', periods: [7], silent: false } }];
  default: {
    const m = /^\/laporan(\d{1,2})$/.exec(cmd) || (cmd === '/laporan' && /^\d{1,2}$/.test(text.split(/\s+/)[1] || '') ? [0, text.split(/\s+/)[1]] : null);
    const n = m ? parseInt(m[1], 10) : 0;
    if (n >= 1 && n <= 90) return [{ json: { chatId, action: 'laporan', periods: [n], silent: false } }];
    return [{ json: { chatId, action: 'balas', text: 'Perintah:\n/ping - cek bot aktif\n/laporan - kemarin\n/laporan3 - 3 hari terakhir\n/laporan7 - 7 hari terakhir\n/laporan 14 atau /laporan14 - N hari terakhir (1-90)\n/kerja7 (atau /kerja3, /kerja 14) - apa yang dikerjakan agen: OFF, naik/turun budget dan bid, duplikat\n/id - chat ID' } }];
  }
}
