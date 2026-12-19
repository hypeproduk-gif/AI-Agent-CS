// Bangun optimizer.workflow.json. Jalankan: node businesses/01-meta-ads-produk-sendiri/optimizer/build.js
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const code = (id, name, file, pos) => ({ parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: read(file) }, type: 'n8n-nodes-base.code', typeVersion: 2, position: pos, id, name });
const http = (id, name, method, pos) => ({ parameters: { method, url: '={{ $json.url }}', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', options: { response: { response: { neverError: true } } } }, type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: pos, id, name, onError: 'continueRegularOutput' });
const jalan = http('opt-jalankan', 'Jalankan', '={{ $json.method }}', [1040, 0]);
const atur = http('opt-atur', 'Atur Salinan', '={{ $json.method }}', [1560, 0]);
const atur2 = http('opt-atur2', 'Atur Iklan', '={{ $json.method }}', [2080, 0]);
const atur3 = http('opt-atur3', 'Atur Akhir', '={{ $json.method }}', [2600, 0]);
const atur4 = http('opt-atur4', 'Atur Penutup', '={{ $json.method }}', [3120, 0]);
const wf = {
  name: 'Optimizer Meta - PARENTING',
  nodes: [
    { parameters: { rule: { interval: [{ field: 'days', daysInterval: 1, triggerAtHour: 23, triggerAtMinute: 30 }] } }, type: 'n8n-nodes-base.scheduleTrigger', typeVersion: 1.2, position: [0, 0], id: 'opt-jadwal', name: 'Jadwal 23:30' },
    code('opt-permintaan', 'Susun Permintaan', 'permintaan.js', [260, 0]),
    { parameters: { method: 'GET', url: '={{ $json.url }}', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', options: { response: { response: { neverError: true } } } }, type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [520, 0], id: 'opt-ambil', name: 'Ambil Data Meta', onError: 'continueRegularOutput' },
    code('opt-putusan', 'Putusan', 'putusan.js', [780, 0]),
    jalan,
    code('opt-lanjutan', 'Aksi Lanjutan', 'lanjutan.js', [1300, 0]),
    atur,
    code('opt-lanj2', 'Lanjutan Iklan', 'lanjutan2.js', [1820, 0]),
    atur2,
    code('opt-lanj3', 'Aktifkan Iklan', 'lanjutan3.js', [2340, 0]),
    atur3,
    code('opt-lanj4', 'Jeda Iklan Lama', 'lanjutan4.js', [2860, 0]),
    atur4,
    code('opt-laporan', 'Laporan', 'laporan.js', [3380, 0]),
    { parameters: { chatId: '={{ $json.chatId }}', text: '={{ $json.text }}', additionalFields: { appendAttribution: false } }, type: 'n8n-nodes-base.telegram', typeVersion: 1.2, position: [3640, 0], id: 'opt-kirim', name: 'Kirim' },
  ],
  pinData: {},
  connections: {
    'Jadwal 23:30': { main: [[{ node: 'Susun Permintaan', type: 'main', index: 0 }]] },
    'Susun Permintaan': { main: [[{ node: 'Ambil Data Meta', type: 'main', index: 0 }]] },
    'Ambil Data Meta': { main: [[{ node: 'Putusan', type: 'main', index: 0 }]] },
    Putusan: { main: [[{ node: 'Jalankan', type: 'main', index: 0 }]] },
    Jalankan: { main: [[{ node: 'Aksi Lanjutan', type: 'main', index: 0 }]] },
    'Aksi Lanjutan': { main: [[{ node: 'Atur Salinan', type: 'main', index: 0 }]] },
    'Atur Salinan': { main: [[{ node: 'Lanjutan Iklan', type: 'main', index: 0 }]] },
    'Lanjutan Iklan': { main: [[{ node: 'Atur Iklan', type: 'main', index: 0 }]] },
    'Atur Iklan': { main: [[{ node: 'Aktifkan Iklan', type: 'main', index: 0 }]] },
    'Aktifkan Iklan': { main: [[{ node: 'Atur Akhir', type: 'main', index: 0 }]] },
    'Atur Akhir': { main: [[{ node: 'Jeda Iklan Lama', type: 'main', index: 0 }]] },
    'Jeda Iklan Lama': { main: [[{ node: 'Atur Penutup', type: 'main', index: 0 }]] },
    'Atur Penutup': { main: [[{ node: 'Laporan', type: 'main', index: 0 }]] },
    Laporan: { main: [[{ node: 'Kirim', type: 'main', index: 0 }]] },
  },
  active: false,
  settings: { executionOrder: 'v1', timezone: 'Asia/Jakarta' },
  tags: [],
};
fs.writeFileSync(path.join(__dirname, 'optimizer.workflow.json'), JSON.stringify(wf, null, 2) + '\n');
console.log('optimizer.workflow.json dibangun:', wf.nodes.length, 'node');
