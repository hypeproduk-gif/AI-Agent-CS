// Node 5 (Code): ambil gambar dari respons Gemini.
const out = [];
for (let i = 0; i < $input.all().length; i++) {
  const r = $input.all()[i].json;
  const meta = $('Susun Body Gemini').all()[i].json;
  const parts = (((r.candidates || [])[0] || {}).content || {}).parts || [];
  const img = parts.find((p) => (p.inlineData || p.inline_data));
  if (!img) { out.push({ json: { ok: false, chatId: meta.chatId, text: `Gagal generate image "${meta.judul}": ${JSON.stringify(r.error || r.promptFeedback || 'tanpa gambar').slice(0, 300)}` } }); continue; }
  const d = img.inlineData || img.inline_data;
  const bin = await this.helpers.prepareBinaryData(Buffer.from(d.data, 'base64'), `salglow-${meta.judul.replace(/\W+/g, '-')}.png`, d.mimeType || d.mime_type || 'image/png');
  out.push({ json: { ok: true, chatId: meta.chatId, caption: `Image SALGLOW seller-POV: ${meta.judul}\nCek label sebelum dipakai di iklan.` }, binary: { data: bin } });
}
return out;
