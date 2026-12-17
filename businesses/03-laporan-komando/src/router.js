// Router Komando Midha: perintah Telegram + pemicu jadwal 03:00 WIB.
const OWNER_CHAT_ID = '198044928';

const item = $input.first().json;
const isTelegram = !!(item.message || item.callback_query);
const jkt = (opt) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: 'Asia/Jakarta' }, opt)).format(new Date());

// Jadwal harian 03:00: harian; Senin +7 hari; tanggal kelipatan 3 +3 hari. Senyap.
if (!isTelegram) {
  const periods = [1];
  if (new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'short' }).format(new Date()) === 'Mon') periods.push(7);
  if (parseInt(jkt({ day: 'numeric' }), 10) % 3 === 0) periods.push(3);
  return [{ json: { chatId: OWNER_CHAT_ID, action: 'laporan', periods, silent: true } }];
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

switch (cmd) {
  case '/ping':
    return [{ json: { chatId, action: 'balas', text: 'Komando aktif. ' + new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB' } }];
  case '/laporan':
    return [{ json: { chatId, action: 'laporan', periods: [1], silent: false } }];
  case '/laporan3':
    return [{ json: { chatId, action: 'laporan', periods: [3], silent: false } }];
  case '/laporan7':
    return [{ json: { chatId, action: 'laporan', periods: [7], silent: false } }];
  default:
    return [{ json: { chatId, action: 'balas', text: 'Perintah:\n/ping - cek bot aktif\n/laporan - kemarin\n/laporan3 - 3 hari terakhir\n/laporan7 - 7 hari terakhir\n/id - chat ID' } }];
}
