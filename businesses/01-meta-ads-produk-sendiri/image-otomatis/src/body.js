// Node 3 (Code): susun body Gemini dari referensi yang sudah diunduh.
const out = [];
for (let i = 0; i < $input.all().length; i++) {
  const it = $input.all()[i];
  const buf = await this.helpers.getBinaryDataBuffer(i, 'ref');
  const mime = (it.binary && it.binary.ref && it.binary.ref.mimeType) || 'image/jpeg';
  const meta = $('Susun Prompt').all()[i].json;
  out.push({ json: { judul: meta.judul, chatId: meta.chatId, body: { contents: [{ parts: [{ text: meta.prompt }, { inline_data: { mime_type: mime, data: buf.toString('base64') } }] }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '4:5' } } } } });
}
return out;
