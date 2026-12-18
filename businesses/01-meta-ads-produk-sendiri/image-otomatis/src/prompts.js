// Konfigurasi + daftar prompt image SALGLOW seller-POV. Edit REF_* dengan link foto label BARU (Drive: bagikan "siapa saja dengan link", pakai format https://drive.google.com/uc?export=download&id=FILE_ID).
const REF_POT = 'GANTI_LINK_FOTO_POT_LABEL_BARU';
const REF_RAK = 'GANTI_LINK_FOTO_RAK_STOK';
const REF_KARTON = 'GANTI_LINK_FOTO_KARDUS_48_POT';
const REF_PAKET = 'GANTI_LINK_FOTO_PAKET_KARDUS_COKELAT';
const CHAT_ID = '198044928';

const PRODUCT = 'PRODUCT: a tiny round jar about 3 cm wide and 2 cm tall, clear acrylic body, white ribbed cap, round pink label on top with the text FILOMALL BEAUTY, Salep Glowing and a gold F crest, pale butter-yellow cream inside, no label on the side. COPY THE LABEL EXACTLY from the reference photo, letter for letter, do not invent, change or add any text, do not write any expiry date unless it is already in the reference. Scale: the jar is smaller than a matchbox, about the size of a coin cell battery pack.';
const RULES = 'Vertical 4:5. One hand at most, no face. Ordinary phone photo, candid, slightly uneven light, a little noise, real room, not AI-looking, no studio look, no filter or colour grading. No logos of other brands, no readable names, addresses, numbers or chat messages anywhere.';

const SCENES = [
  { judul: '1 Rak stok', ref: REF_RAK, scene: 'A warehouse shelf with rows of plastic trays, each tray packed neatly with many of these jars standing in lines, one jar in the foreground sharp, rest slightly out of focus. Real small home warehouse, white wall, daylight from a side window.' },
  { judul: '2 Cek kualitas', ref: REF_POT, scene: 'A clean desk, one hand holding an open jar with the cap placed beside it, showing smooth pale-yellow cream inside, a tray of closed jars waiting behind. Close-up, jar label facing the camera.' },
  { judul: '4 Stok baru', ref: REF_KARTON, scene: 'A large opened cardboard carton on a tiled floor, filled with rows of these jars standing upright, packing paper at the edges. Top-down angle, jar labels readable.' },
  { judul: '5 Paket siap jemput', ref: REF_PAKET, scene: 'A neat stack of brown kraft mailer boxes sealed with plain tape on a packing table, with two jars and a white sunscreen tube placed on top of the front box, address labels blurred and unreadable. Late afternoon light.' },
];

module.exports = { CHAT_ID, PRODUCT, RULES, SCENES };
