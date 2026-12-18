// Bangun komando.workflow.json dari src/*.js. Jalankan: node businesses/03-laporan-komando/build.js
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const code = (id, name, file, pos) => ({
  parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [].concat(file).map(read).join('\n') },
  type: 'n8n-nodes-base.code', typeVersion: 2, position: pos, id, name,
});
const wf = {
  name: 'Komando - Telegram',
  nodes: [
    { parameters: { updates: ['message', 'callback_query'], additionalFields: {} }, type: 'n8n-nodes-base.telegramTrigger', typeVersion: 1.1, position: [0, 0], id: 'komando-trigger', name: 'Telegram Trigger', webhookId: '5b1e0d6e-7c1a-4f0e-9a52-3c8f7d2a1b10' },
    { parameters: { rule: { interval: [{ field: 'days', daysInterval: 1, triggerAtHour: 3 }] } }, type: 'n8n-nodes-base.scheduleTrigger', typeVersion: 1.2, position: [0, 220], id: 'komando-jadwal', name: 'Jadwal 03:00' },
    code('komando-router', 'Router', 'router.js', [260, 100]),
    { parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' }, conditions: [{ id: 'c1', leftValue: '={{ $json.action }}', rightValue: 'laporan|kerja', operator: { type: 'string', operation: 'regex' } }], combinator: 'and' }, options: {} }, type: 'n8n-nodes-base.if', typeVersion: 2.2, position: [520, 100], id: 'komando-if', name: 'Laporan?' },
    code('komando-permintaan', 'Susun Permintaan', 'permintaan.js', [780, 0]),
    { parameters: { method: 'GET', url: '={{ $json.url }}', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', options: { response: { response: { neverError: true } } } }, type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [1040, 0], id: 'komando-meta', name: 'Ambil Data Meta', onError: 'continueRegularOutput' },
    code('komando-laporan', 'Susun Laporan', ['kerja.js', 'laporan.js'], [1300, 0]),
    { parameters: { chatId: '={{ $json.chatId }}', text: '={{ $json.text }}', additionalFields: { appendAttribution: false, disable_notification: '={{ $json.silent === true }}' } }, type: 'n8n-nodes-base.telegram', typeVersion: 1.2, position: [1560, 100], id: 'komando-kirim', name: 'Kirim' },
  ],
  pinData: {},
  connections: {
    'Telegram Trigger': { main: [[{ node: 'Router', type: 'main', index: 0 }]] },
    'Jadwal 03:00': { main: [[{ node: 'Router', type: 'main', index: 0 }]] },
    Router: { main: [[{ node: 'Laporan?', type: 'main', index: 0 }]] },
    'Laporan?': { main: [[{ node: 'Susun Permintaan', type: 'main', index: 0 }], [{ node: 'Kirim', type: 'main', index: 0 }]] },
    'Susun Permintaan': { main: [[{ node: 'Ambil Data Meta', type: 'main', index: 0 }]] },
    'Ambil Data Meta': { main: [[{ node: 'Susun Laporan', type: 'main', index: 0 }]] },
    'Susun Laporan': { main: [[{ node: 'Kirim', type: 'main', index: 0 }]] },
  },
  active: false,
  settings: { executionOrder: 'v1', timezone: 'Asia/Jakarta' },
  tags: [],
};
fs.writeFileSync(path.join(__dirname, 'komando.workflow.json'), JSON.stringify(wf, null, 2) + '\n');
console.log('komando.workflow.json dibangun:', wf.nodes.length, 'node');
