// Bangun image-salglow.workflow.json. Jalankan: node businesses/01-meta-ads-produk-sendiri/image-otomatis/build.js
const fs = require('fs'); const path = require('path');
const P = require('./src/prompts.js');
const read = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const susun = read('susun.js').replace('__SCENES__', JSON.stringify(P.SCENES, null, 2)).replace('__PRODUCT__', JSON.stringify(P.PRODUCT)).replace('__RULES__', JSON.stringify(P.RULES)).replace('__CHAT_ID__', JSON.stringify(P.CHAT_ID));
const code = (id, name, js, pos) => ({ parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: js }, type: 'n8n-nodes-base.code', typeVersion: 2, position: pos, id, name });
const wf = {
  name: 'Image Otomatis - SALGLOW',
  nodes: [
    { parameters: { rule: { interval: [{ field: 'weeks', weeksInterval: 1, triggerAtDay: [1], triggerAtHour: 4, triggerAtMinute: 20 }] } }, type: 'n8n-nodes-base.scheduleTrigger', typeVersion: 1.2, position: [0, -120], id: 'img-jadwal', name: 'Senin 04:20' },
    { parameters: {}, type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [0, 120], id: 'img-manual', name: 'Jalankan manual' },
    code('img-susun', 'Susun Prompt', susun, [260, 0]),
    { parameters: { method: 'GET', url: '={{ $json.refUrl }}', options: { response: { response: { responseFormat: 'file', outputPropertyName: 'ref' } }, redirect: { redirect: { followRedirects: true } } } }, type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [520, 0], id: 'img-unduh', name: 'Unduh Referensi' },
    code('img-body', 'Susun Body Gemini', read('body.js'), [780, 0]),
    { parameters: { method: 'POST', url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image:generateContent', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.body) }}', options: { timeout: 120000, response: { response: { neverError: true } } } }, type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [1040, 0], id: 'img-gemini', name: 'Gemini Image', onError: 'continueRegularOutput' },
    code('img-ambil', 'Ambil Gambar', read('ambil.js'), [1300, 0]),
    { parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' }, conditions: [{ id: 'ok', leftValue: '={{ $json.ok }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' } }, type: 'n8n-nodes-base.if', typeVersion: 2.2, position: [1560, 0], id: 'img-if', name: 'Ada gambar?' },
    { parameters: { operation: 'sendPhoto', chatId: '={{ $json.chatId }}', binaryData: true, binaryPropertyName: 'data', additionalFields: { caption: '={{ $json.caption }}' } }, type: 'n8n-nodes-base.telegram', typeVersion: 1.2, position: [1820, -100], id: 'img-foto', name: 'Kirim Foto' },
    { parameters: { chatId: '={{ $json.chatId }}', text: '={{ $json.text }}', additionalFields: { appendAttribution: false } }, type: 'n8n-nodes-base.telegram', typeVersion: 1.2, position: [1820, 100], id: 'img-gagal', name: 'Kirim Gagal' },
  ],
  pinData: {},
  connections: {
    'Senin 04:20': { main: [[{ node: 'Susun Prompt', type: 'main', index: 0 }]] },
    'Jalankan manual': { main: [[{ node: 'Susun Prompt', type: 'main', index: 0 }]] },
    'Susun Prompt': { main: [[{ node: 'Unduh Referensi', type: 'main', index: 0 }]] },
    'Unduh Referensi': { main: [[{ node: 'Susun Body Gemini', type: 'main', index: 0 }]] },
    'Susun Body Gemini': { main: [[{ node: 'Gemini Image', type: 'main', index: 0 }]] },
    'Gemini Image': { main: [[{ node: 'Ambil Gambar', type: 'main', index: 0 }]] },
    'Ambil Gambar': { main: [[{ node: 'Ada gambar?', type: 'main', index: 0 }]] },
    'Ada gambar?': { main: [[{ node: 'Kirim Foto', type: 'main', index: 0 }], [{ node: 'Kirim Gagal', type: 'main', index: 0 }]] },
  },
  active: false,
  settings: { executionOrder: 'v1', timezone: 'Asia/Jakarta' },
  tags: [],
};
fs.writeFileSync(path.join(__dirname, 'image-salglow.workflow.json'), JSON.stringify(wf, null, 2) + '\n');
console.log('image-salglow.workflow.json dibangun:', wf.nodes.length, 'node');
