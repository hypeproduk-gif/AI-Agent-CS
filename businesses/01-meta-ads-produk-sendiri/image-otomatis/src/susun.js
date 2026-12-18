// Node 1 (Code): satu item per image. Tanpa input; dari Config.
const SCENES = __SCENES__;
const PRODUCT = __PRODUCT__;
const RULES = __RULES__;
const CHAT_ID = __CHAT_ID__;
const sisa = SCENES.filter((s) => /GANTI_/.test(s.ref));
if (sisa.length === SCENES.length) throw new Error('Isi dulu link foto referensi (GANTI_...) di node "Susun Prompt". Pakai foto pot dengan label BARU (Desember 2028).');
return SCENES.filter((s) => !/GANTI_/.test(s.ref)).map((s) => ({ json: { judul: s.judul, refUrl: s.ref, chatId: CHAT_ID, prompt: `${RULES}\n\n${PRODUCT}\n\nScene: ${s.scene}` } }));
