"""42 utas baru (3/hari x 14 hari). Jalankan: python3 build/utas_batch3.py  -> antrian_42_utas_3x_sehari.csv"""
import csv
from datetime import date, timedelta

# (kelompok, judul, niche, produk_shopee, kata_kunci, frasa_link, prompt_gambar, u1, u2, u3, u4)
S = []
def add(g, judul, niche, produk, kw, frasa, scene, u1, u2, u3, u4):
    S.append(dict(g=g, judul=judul, niche=niche, produk=produk, kw=kw, frasa=frasa, scene=scene, u=[u1, u2, u3, u4]))

# ---------------- DAPUR & MAKANAN ----------------
add("dapur", "Mi instan lahir dari antrean ramen", "Dapur & Makanan", "Mangkuk mi instan", "mangkuk mie instan tutup", "mangkuk mi instan dengan tutup",
    "a 1950s Japanese street ramen stall with a long queue of people, steam rising",
    "Mi instan lahir dari antrean panjang di depan kedai ramen. 🍜\n\nSeorang pengusaha Jepang bernama Momofuku Ando melihat orang rela berdiri berjam-jam demi semangkuk mi hangat. Dari situ ia bertanya: bagaimana kalau mi bisa disiapkan siapa saja di rumah, hanya dengan air panas?",
    "Jepang tahun 1950-an baru bangkit setelah perang, dan makanan masih sulit didapat. Ando bereksperimen berbulan-bulan di gudang kecil di belakang rumahnya.\n\nMasalah terbesarnya: bagaimana membuat mi yang awet disimpan, tapi cepat matang saat diseduh.",
    "Menurut kisahnya, jawabannya datang dari tempura. Ia melihat minyak panas mengeluarkan air dari adonan dan meninggalkan banyak lubang kecil.\n\nMi yang digoreng sebentar jadi kering dan awet, lalu melunak cepat saat disiram air panas. Chikin Ramen pun diluncurkan tahun 1958.",
    "Tahun 1971 Ando menciptakan Cup Noodles, mi dalam cangkir yang bisa diseduh di mana saja. Dari antrean ramen, lahir makanan yang kini dimakan di seluruh dunia.")
add("dapur", "Cokelat dulu minuman pahit", "Dapur & Makanan", "Dark chocolate", "dark chocolate", "dark chocolate",
    "ancient Maya ceramic cup with frothy dark cacao drink and cacao pods on a wooden table",
    "Cokelat awalnya bukan camilan manis, tapi minuman pahit yang dinikmati bangsa Maya dan Aztek. 🍫\n\nBiji kakao begitu berharga sampai dipakai sebagai alat tukar. Begini perjalanannya sampai jadi batangan yang kamu kenal.",
    "Bangsa Maya dan Aztek mengolah biji kakao menjadi minuman yang sering dicampur cabai, vanili, atau jagung, dan jarang diberi gula.\n\nMinuman ini dinikmati dalam upacara dan oleh kalangan elite, bukan jajanan sehari-hari.",
    "Setelah dibawa ke Eropa pada abad ke-16, cokelat mulai diberi gula dan dinikmati hangat oleh kaum bangsawan.\n\nBaru tahun 1847, perusahaan Fry di Inggris membuat cokelat batangan padat yang bisa digigit, dan bentuk itulah yang akhirnya mendunia.",
    "Jadi cokelat yang kamu makan sekarang menempuh perjalanan ratusan tahun, dari minuman pahit untuk upacara jadi teman santai di sela kerja.")
add("dapur", "Madu dan lukisan gua", "Dapur & Makanan", "Madu murni", "madu murni", "madu murni",
    "prehistoric cave painting of a person climbing a cliff to collect honey from a beehive",
    "Manusia sudah menikmati madu sejak ribuan tahun lalu. 🍯\n\nSisa madu dilaporkan pernah ditemukan pada bejana tanah liat berusia sekitar 5.500 tahun di Georgia, dan itu bukan satu-satunya bukti betapa tuanya hubungan kita dengan lebah.",
    "Lukisan gua di Spanyol yang usianya diperkirakan sekitar 8.000 tahun menggambarkan orang memanjat tebing untuk mengambil madu dari sarang lebah liar.\n\nArtinya, berburu madu sudah jadi kegiatan manusia sejak sangat lama.",
    "Bangsa Mesir kuno memelihara lebah dan memakai madu sebagai pemanis, persembahan, dan bahan ramuan. Madu juga dikenal awet karena kadar airnya rendah dan sifatnya asam.\n\nItu sebabnya madu yang tersimpan rapat bisa bertahan sangat lama.",
    "Dari lukisan gua sampai toples di dapur, madu menemani manusia dalam waktu yang sangat panjang, dan rasanya masih dicari sampai sekarang.")
add("dapur", "Termos tidak dibuat untuk teh", "Dapur & Makanan", "Termos", "termos", "termos dan tumbler",
    "a Victorian scientist in a laboratory holding a double-walled glass vacuum flask",
    "Termos ditemukan oleh seorang ilmuwan yang sebenarnya tidak sedang mencari wadah minuman. 🌡️\n\nNamanya Sir James Dewar. Ia butuh cara menyimpan gas yang sangat dingin tanpa cepat berubah suhu.",
    "Tahun 1892, Dewar membuat botol berdinding ganda dengan ruang hampa udara di antaranya. Ruang hampa itu menghambat panas berpindah masuk atau keluar.\n\nBotol tersebut dipakai untuk eksperimen di laboratorium, bukan untuk membawa teh.",
    "Dewar tidak mematenkan penemuannya. Dua pembuat kaca Jerman kemudian menjual versi untuk umum, dan merek Thermos mulai dikenal sekitar tahun 1904.\n\nSejak itu botol vakum jadi bekal wajib untuk piknik, kantor, dan perjalanan jauh.",
    "Prinsipnya sama sampai sekarang: ruang hampa menahan panas. Dari laboratorium fisika, penemuan itu pindah ke tas kerja kita.")
add("dapur", "Raja Es dari Boston", "Dapur & Makanan", "Cetakan es batu", "cetakan es batu", "cetakan es batu",
    "a 19th century sailing ship loading large blocks of ice from a frozen New England lake",
    "Pernah ada pengusaha yang dianggap gila karena menjual es ke negeri tropis. ❄️\n\nNamanya Frederic Tudor dari Boston, dan ia dijuluki 'Ice King', Raja Es.",
    "Tahun 1806, Tudor mengirim es yang dipotong dari danau beku di New England ke pulau Martinik di Karibia. Banyak orang menertawakan idenya, dan sebagian besar es mencair di perjalanan.\n\nIa rugi di awal, tapi tidak menyerah.",
    "Ia memperbaiki cara menyimpan es dengan serbuk gergaji sebagai isolasi, lalu memperluas pengiriman ke Kuba dan bahkan sampai ke India.\n\nPelan-pelan, es jadi barang dagangan yang diminati di daerah yang panas.",
    "Sebelum ada lemari es listrik, es batu adalah barang mewah yang dikirim lintas samudra. Sekarang kita tinggal membuatnya sendiri di rumah, kapan pun mau.")
add("dapur", "Blender lahir di kedai soda", "Dapur & Makanan", "Blender portable", "blender portable", "blender portable untuk jus dan smoothie",
    "a 1920s soda fountain counter with a vintage mixer blending a milkshake",
    "Blender awalnya dirancang untuk membuat minuman malt susu di kedai soda, bukan untuk jus buah. 🥤\n\nPenemunya, Stephen Poplawski, mematenkan rancangannya sekitar tahun 1922.",
    "Poplawski memasang pisau berputar di dasar wadah supaya bahan tercampur halus. Dengan begitu, minuman malt bisa dibuat lebih cepat dan lebih mulus.\n\nAlat ini awalnya hanya dipakai di tempat usaha, belum di dapur rumah.",
    "Tahun 1930-an, musisi dan pengusaha Fred Waring membantu mengembangkan blender untuk dijual ke rumah tangga dan menamainya Waring Blendor.\n\nDari sana blender merambah dapur rumah dan dipakai untuk jus, sup, dan saus.",
    "Alat yang lahir untuk kedai soda itu kini jadi pembantu dapur harian yang bisa dibawa ke mana-mana.")
add("dapur", "Microwave dari cokelat meleleh", "Dapur & Makanan", "Wadah microwave", "wadah microwave", "wadah aman microwave untuk bekal dan pemanasan",
    "a 1940s engineer in a laboratory next to radar equipment, looking surprised at a melted chocolate bar",
    "Oven microwave ditemukan karena sebatang cokelat meleleh di saku seorang insinyur. 🍫\n\nIni kisah Percy Spencer, yang sering diceritakan di dunia teknologi.",
    "Tahun 1945, Spencer bekerja di perusahaan Raytheon, Amerika, yang membuat peralatan radar. Menurut kisahnya, saat berdiri dekat alat pemancar gelombang mikro, cokelat batang di sakunya meleleh.\n\nIa penasaran dan mulai menguji bahan lain.",
    "Konon ia mencoba biji jagung kering, dan biji-biji itu meletup jadi popcorn. Percobaan berikutnya dengan telur membuat telurnya meledak.\n\nDari percobaan sederhana itu, ia melihat gelombang mikro bisa dipakai untuk memasak.",
    "Oven microwave komersial pertama lahir tahun 1947 dan ukurannya setinggi manusia. Kini ukurannya muat di meja dapur, dan hampir semua orang punya.")
add("dapur", "Es lilin dari minuman yang lupa dibereskan", "Dapur & Makanan", "Cetakan es lilin", "cetakan es lilin", "cetakan es lilin",
    "an 11-year-old boy in 1905 finding a frozen soda drink with a wooden stick on a porch at dawn",
    "Es batang ditemukan oleh anak berusia 11 tahun yang lupa membereskan minumannya. 🍧\n\nNamanya Frank Epperson, dan kejadiannya tahun 1905.",
    "Suatu malam yang sangat dingin, Frank mengaduk minuman soda bubuk dengan sebatang kayu lalu meninggalkannya di teras rumah.\n\nPagi harinya, minuman itu sudah membeku dengan batang kayu tegak di tengahnya.",
    "Ia mencicipinya dan menyukainya. Bertahun-tahun kemudian, tahun 1923, Frank mematenkan es batang itu. Konon anak-anaknya menyebutnya 'Pop's 'sicle', dan nama itu melekat jadi Popsicle.\n\nIde sederhana dari kejadian kebetulan jadi jajanan terkenal.",
    "Hari yang panas memang paling enak ditemani es batang. Sekarang kamu bisa membuatnya sendiri di rumah dengan rasa favoritmu.")
add("dapur", "Pizza Margherita dan sang ratu", "Dapur & Makanan", "Loyang pizza", "loyang pizza", "loyang pizza",
    "a 19th century Neapolitan pizzeria with a pizza of tomato, mozzarella and basil being presented to an elegant queen",
    "Pizza Margherita konon dibuat khusus untuk seorang ratu di Italia. 🍕\n\nKisah ini sering diceritakan di Napoli, kota yang dianggap tempat lahirnya pizza.",
    "Tahun 1889, Ratu Margherita dari Savoy berkunjung ke Napoli. Menurut ceritanya, pembuat pizza bernama Raffaele Esposito diminta menyajikan pizza untuk sang ratu.\n\nIa membuat beberapa jenis pizza untuk dicicipi.",
    "Satu jenis yang dikabarkan paling disukai memakai tomat, mozzarella, dan daun basil. Warna merah, putih, dan hijaunya mirip bendera Italia.\n\nPizza itu kemudian diberi nama sesuai nama sang ratu.",
    "Sejarawan masih memperdebatkan seberapa benar kisah itu, tapi perpaduan tomat, keju, dan basilnya memang jadi klasik sampai sekarang.")
add("dapur", "Popcorn yang berumur ribuan tahun", "Dapur & Makanan", "Popcorn maker", "popcorn maker", "alat pembuat popcorn untuk nonton di rumah",
    "an archaeological dig site in coastal Peru showing ancient corn cobs next to modern popped popcorn",
    "Popcorn sudah dimakan manusia sejak ribuan tahun lalu. 🍿\n\nPara peneliti melaporkan temuan sisa jagung letup yang usianya diperkirakan sekitar 6.700 tahun di pesisir Peru.",
    "Dalam catatan para penjelajah Spanyol, bangsa Aztek memakai jagung letup sebagai hiasan dan bagian dari upacara.\n\nPopcorn bukan jajanan bioskop sejak awal. Ia makanan tua yang kebetulan bertahan sampai sekarang.",
    "Popcorn meledak jadi tren di Amerika pada awal abad ke-20 setelah mesin pembuatnya bisa dibawa-bawa. Penjual menjajakannya di pasar malam dan di depan bioskop.\n\nSaat masa Depresi Besar, camilan murah ini makin populer.",
    "Camilan sederhana dari biji jagung, tapi sudah menemani manusia ribuan tahun dan masih jadi teman nonton sampai sekarang.")
add("dapur", "Kulkas dan mesin pendingin pertama", "Dapur & Makanan", "Wadah penyimpan makanan", "wadah penyimpan makanan kulkas", "wadah penyimpan makanan untuk kulkas",
    "a 1920s kitchen with an early white refrigerator with a round compressor on top",
    "Sebelum kulkas ada, orang menyimpan makanan dengan garam, asap, dan es dari danau. 🧊\n\nBegini ceritanya sampai makanan bisa tahan dingin di rumah.",
    "Tahun 1834, Jacob Perkins, penemu Amerika yang tinggal di Inggris, mematenkan mesin pendingin yang memakai uap dan kompresi. Prinsip itu masih dipakai kulkas modern.\n\nNamun mesin awal itu besar dan belum untuk rumah.",
    "Kulkas rumah tangga mulai laris di Amerika pada tahun 1920-an. Model General Electric 'Monitor Top' dari 1927 terkenal dengan mesin bulat di bagian atasnya.\n\nSetelah itu, orang tidak lagi bergantung pada pengiriman es batang.",
    "Dengan kulkas, belanja mingguan dan sisa makanan jadi lebih mudah diatur. Wadah yang rapi membuatnya makin awet dan hemat tempat.")
add("dapur", "Garam dan asal kata gaji", "Dapur & Makanan", "Gilingan garam dan lada", "gilingan garam lada", "gilingan garam dan lada",
    "a Roman road with soldiers and carts carrying sacks of salt",
    "Kata 'salary' dalam bahasa Inggris, yang berarti gaji, konon berasal dari kata Latin untuk garam. 🧂\n\nBenarkah tentara Romawi dibayar dengan garam?",
    "Kata 'salarium' dalam bahasa Latin dikaitkan dengan 'sal', yaitu garam. Garam sangat berharga di dunia kuno karena dipakai untuk mengawetkan makanan.\n\nJalan Romawi bernama Via Salaria disebut-sebut dulu dipakai untuk mengangkut garam.",
    "Sebagian orang bercerita tentara dibayar dengan garam, tapi sejarawan menilai bukti langsungnya lemah. Penjelasan yang lebih masuk akal: tunjangan untuk membeli garam atau uang saku, yang akhirnya disebut salarium.\n\nAsal pastinya masih diperdebatkan.",
    "Terlepas dari benar atau tidaknya, garam memang pernah jadi komoditas yang sangat dihargai. Sekarang ia ada di setiap dapur.")

# ---------------- RUMAH & KEBERSIHAN ----------------
add("rumah", "Penyedot debu yang ditarik kuda", "Rumah & Kebersihan", "Penyedot debu mini", "vacuum cleaner mini", "penyedot debu mini untuk meja, mobil, dan sudut rumah",
    "an early 1900s horse-drawn vacuum cleaning machine parked on a London street with hoses going through a window",
    "Penyedot debu pertama begitu besar sampai harus ditarik kuda dan diparkir di jalan. 🧹\n\nIni kisah Hubert Cecil Booth di London.",
    "Tahun 1901, Booth melihat demonstrasi alat yang meniup debu dari karpet, tapi debunya hanya berpindah tempat. Ia berpikir, bagaimana kalau debu disedot, bukan ditiup?\n\nKonon ia mencobanya dengan menghisap kursi memakai mulutnya.",
    "Mesin penyedot debu Booth, dijuluki 'Puffing Billy', dipasang di atas kereta kuda. Selang panjangnya dimasukkan lewat jendela ke dalam gedung yang dibersihkan.\n\nLayanan itu dipakai di rumah-rumah mewah dan gedung terkenal di London.",
    "Beberapa tahun kemudian muncul versi portabel yang bisa dipakai di rumah, dan sejak itu penyedot debu terus mengecil sampai bisa dipegang satu tangan.")
add("rumah", "Setrika dari panci berisi bara", "Rumah & Kebersihan", "Setrika uap", "setrika uap", "setrika uap",
    "an ancient Chinese court scene with a long-handled metal pan filled with hot coals smoothing silk cloth",
    "Sebelum setrika listrik, orang di Tiongkok kuno meratakan kain dengan panci berisi bara api. 👔\n\nKisahnya panjang, dari bara sampai tombol suhu.",
    "Catatan sejarah menyebut orang Tiongkok sudah memakai wadah logam berisi arang panas untuk melicinkan kain sejak ribuan tahun lalu, diperkirakan pada masa dinasti Han.\n\nAlat ini punya gagang panjang supaya tangan tidak terbakar.",
    "Di Eropa, orang memakai setrika besi yang dipanaskan di atas api, dan harus bergantian karena cepat dingin.\n\nPada 1882, Henry W. Seely dari Amerika mematenkan setrika listrik pertama, tapi alat itu berat dan lambat panas.",
    "Seiring waktu, setrika punya pengatur suhu dan uap sehingga kain jadi lebih mudah dirapikan, tanpa bara dan tanpa repot.")
add("rumah", "Mesin cuci dan hari mencuci", "Rumah & Kebersihan", "Keranjang laundry", "keranjang laundry", "keranjang laundry untuk merapikan cucian",
    "a 19th century woman scrubbing clothes on a washboard beside a large tub, next to a 1908 early electric washing machine",
    "Mencuci baju dulu berarti seharian menggosok di sungai atau papan cuci. 🧺\n\nMesin cuci listrik baru muncul awal abad ke-20.",
    "Sebelum itu, orang memakai papan cuci bergerigi dan ember besar. Di banyak keluarga, satu hari dalam seminggu dikhususkan untuk mencuci, karena pekerjaannya melelahkan dan memakan waktu.",
    "Tahun 1908, perusahaan Amerika Hurley Machine Company meluncurkan mesin cuci listrik bermerek Thor, yang dirancang oleh Alva J. Fisher.\n\nMesin awalnya memutar tabung berisi cucian dan air, lalu terus disempurnakan dari tahun ke tahun.",
    "Kini mencuci jadi urusan beberapa menit menekan tombol, dan waktu yang tersisa bisa dipakai untuk hal lain yang lebih kamu sukai.")
add("rumah", "Bantal tertua dari batu", "Rumah & Kebersihan", "Bantal tidur", "bantal tidur", "bantal tidur",
    "an ancient Mesopotamian bedroom with a carved stone headrest used as a pillow",
    "Bantal tertua yang diketahui terbuat dari batu. 🛏️\n\nBayangkan tidur dengan kepala bertumpu pada balok keras.",
    "Catatan arkeologi menyebut bantal di Mesopotamia berusia sekitar 9.000 tahun, dan banyak yang terbuat dari batu.\n\nBantal keras itu dipakai untuk menjaga kepala tetap tinggi dan jauh dari tanah, termasuk dari serangga.",
    "Di Mesir kuno dan Tiongkok, orang memakai penyangga kepala dari kayu, porselen, atau batu. Bangsa Romawi dan Yunani yang lebih mampu mulai mengisi bantal dengan bulu, jerami, atau rumput.\n\nLama-lama bantal empuk jadi umum di rumah-rumah di Eropa.",
    "Dari batu keras sampai busa yang menyesuaikan leher, bantal terus berubah demi satu hal: tidur yang lebih nyaman.")
add("rumah", "Kasur tertua dari rumput", "Rumah & Kebersihan", "Sprei", "sprei", "sprei",
    "an Ice Age cave interior in South Africa with a neat bed of layered grasses and green leaves",
    "Tempat tidur tertua yang pernah ditemukan terbuat dari rumput dan daun. 🌿\n\nUsianya sekitar 77.000 tahun.",
    "Para peneliti menemukan lapisan alas tidur di gua Sibudu, Afrika Selatan. Alasnya disusun dari rumput dan tumbuhan sejenis alang-alang yang ditumpuk rapi.\n\nBerlapis-lapis, seperti kasur sederhana.",
    "Di atasnya ada daun dari pohon yang mengandung zat pengusir serangga. Penghuni gua tampaknya tahu daun itu bisa menjauhkan nyamuk, dan mereka mengganti alasnya secara berkala.\n\nIni bukti bahwa manusia purba sudah mencari tidur yang nyaman.",
    "Dari alas rumput di gua sampai kasur empuk di kamar, manusia selalu mencari tempat tidur yang nyaman dan bersih.")
add("rumah", "Sabun dari Babilonia", "Rumah & Kebersihan", "Sabun batang", "sabun batang", "sabun batang",
    "ancient Babylonian clay cylinders with cuneiform writing next to bars of soap and ash",
    "Sabun sudah ada sejak ribuan tahun lalu. 🧼\n\nBukti tertuanya adalah silinder tanah liat dari Babilonia.",
    "Para arkeolog menemukan silinder tanah liat berusia sekitar 2800 SM di Babilonia yang berisi bahan menyerupai sabun. Tulisan pada silinder itu menyebut lemak yang dimasak dengan abu.\n\nSabun awalnya dipakai untuk membersihkan wol dan kain.",
    "Bangsa Mesir dan Romawi juga mengenal campuran lemak dan abu untuk membersihkan, walau pemakaian sabun untuk mandi baru menyebar luas jauh kemudian.\n\nSabun batang modern mulai dibuat massal pada abad ke-19.",
    "Dari silinder tanah liat sampai batangan wangi di kamar mandi, tujuannya tetap sama: bersih dan segar.")
add("rumah", "Tanaman dalam botol kaca", "Rumah & Kebersihan", "Terrarium kaca", "terrarium kaca", "terrarium kaca untuk tanaman mini",
    "a Victorian doctor examining a sealed glass bottle with a tiny fern growing inside",
    "Tanaman dalam toples kaca ditemukan karena sebuah kecelakaan. 🪴\n\nIni kisah dokter Nathaniel Bagshaw Ward di London.",
    "Sekitar tahun 1829, Ward menyimpan kepompong ngengat dalam botol kaca tertutup untuk diamati. Ternyata benih paku-pakuan tumbuh dari tanah di dalam botol itu.\n\nTanaman itu hidup tanpa disiram selama bertahun-tahun.",
    "Embun menguap dan mengembun di dinding kaca, lalu menetes kembali ke tanah, membentuk siklus air kecil. Penemuan ini lalu dipakai untuk membawa tanaman hidup dalam kotak kaca yang disebut Wardian case.\n\nBerkat kotak itu, banyak tanaman bisa dikirim lintas benua.",
    "Dari kepompong ngengat, lahir cara baru merawat tanaman yang kini jadi dekorasi populer di meja kerja dan ruang tamu.")
add("rumah", "Sikat gigi dari bulu babi", "Rumah & Kebersihan", "Sikat gigi", "sikat gigi", "sikat gigi lembut",
    "a 15th century Chinese toothbrush with a bone handle and bristles on a silk cloth",
    "Sikat gigi modern berawal dari bulu babi dan gagang tulang. 🪥\n\nKisahnya dimulai di Tiongkok.",
    "Catatan menyebut tahun 1498, di masa kaisar Hongzhi, orang Tiongkok sudah memakai sikat dengan gagang bambu atau tulang dan bulu kasar dari babi hutan. Pedagang kemudian membawanya ke Eropa.\n\nSebelum itu, orang membersihkan gigi dengan ranting atau kain.",
    "Pada abad ke-18, William Addis di Inggris disebut mulai membuat sikat gigi secara massal. Tahun 1938 bulu sikat diganti nilon yang lebih lembut dan lebih bersih.\n\nSejak itu bentuknya terus disempurnakan.",
    "Alat sekecil itu punya sejarah panjang demi satu kebiasaan sederhana yang kita lakukan setiap hari: gigi yang bersih.")
add("rumah", "Parfum tertua dari Siprus", "Rumah & Kebersihan", "Parfum", "parfum", "parfum",
    "ancient Cypriot clay perfume bottles and stone grinding tools with dried flowers and herbs",
    "Pabrik parfum tertua yang diketahui ditemukan di Siprus. 🌸\n\nUsianya sekitar 4.000 tahun.",
    "Sekitar tahun 2003, arkeolog menemukan reruntuhan di Pyrgos, Siprus, berisi puluhan bejana dan alat untuk mengolah minyak wangi. Dugaannya, ruang itu dipakai untuk meracik parfum dalam jumlah besar.\n\nBahannya berasal dari bunga, rempah, dan minyak.",
    "Bahan aromanya antara lain tanaman dan rempah lokal. Dugaan para peneliti, parfum dipakai untuk upacara, perawatan tubuh, dan pengobatan.\n\nWangi-wangian sudah jadi bagian hidup manusia sejak masa itu.",
    "Dari ruang peracikan kuno sampai botol kecil di meja rias, wangi tetap jadi cara orang meninggalkan kesan.")

# ---------------- FASHION & AKSESORI ----------------
add("fashion", "Jeans dan paku keling", "Fashion & Aksesori", "Celana jeans", "celana jeans", "celana jeans",
    "an 1870s American miner wearing rugged work pants with copper rivets at the pockets",
    "Celana jeans lahir dari paku keling logam di ujung saku. 👖\n\nIni kisah Levi Strauss dan Jacob Davis.",
    "Tahun 1870-an, penjahit Jacob Davis di Nevada sering mendapat keluhan: saku celana kerja mudah robek. Ia mencoba menguatkan ujung saku dengan paku keling dari logam.\n\nIde itu berhasil, tapi ia tidak punya modal untuk mematenkannya.",
    "Ia menulis surat kepada Levi Strauss, pemasok kain, dan mengajaknya mematenkan celana berpaku keling bersama. Paten itu diberikan tahun 1873.\n\nCelana tahan banting itu laris di kalangan pekerja tambang dan peternak.",
    "Dari celana kerja, jeans berubah jadi pakaian sehari-hari di seluruh dunia karena kuat dan tidak lekang oleh waktu.")
add("fashion", "Resleting untuk sepatu bot", "Fashion & Aksesori", "Tas ransel", "tas ransel", "tas ransel dengan resleting kuat",
    "a 1913 workshop table with an early metal zipper prototype and a leather boot",
    "Resleting perlu waktu lebih dari 20 tahun dari ide sampai jadi seperti yang kita kenal sekarang. 🧥\n\nAwalnya alat ini dibuat untuk sepatu bot.",
    "Tahun 1893, Whitcomb Judson dari Amerika memperkenalkan 'clasp locker', pengait untuk sepatu bot yang menggantikan tali dan kancing. Alatnya sering macet dan belum laku.\n\nPerusahaan yang ia dirikan terus mencoba memperbaikinya.",
    "Insinyur Gideon Sundback menyempurnakannya dan mematenkan resleting modern sekitar tahun 1913. Nama 'zipper' dipakai sebuah perusahaan karet untuk sepatu bot sekitar 1923, karena bunyinya saat ditarik.\n\nSetelah itu resleting menyebar ke tas dan pakaian.",
    "Sekarang resleting ada di jaket, celana, dan tas yang kita pakai tiap hari, bekerja diam-diam sampai suatu saat macet.")
add("fashion", "Velcro dari biji berduri", "Fashion & Aksesori", "Pengikat kabel velcro", "velcro cable tie", "pengikat kabel velcro yang praktis",
    "a Swiss engineer in 1941 looking at burdock burs stuck to a dog's fur through a microscope",
    "Velcro terinspirasi dari biji berduri yang menempel di baju dan bulu anjing. 🐕\n\nPenemunya adalah insinyur Swiss bernama George de Mestral.",
    "Suatu hari tahun 1941, de Mestral pulang berburu dan menemukan biji tanaman burdock menempel di celana dan bulu anjingnya. Ia penasaran dan mengamatinya di bawah mikroskop.\n\nTernyata biji itu punya banyak kait kecil yang mencengkeram serat kain.",
    "Ia butuh bertahun-tahun untuk meniru kait dan lingkaran kecil itu memakai kain dan nilon. Velcro dipatenkan tahun 1955.\n\nNama Velcro gabungan dari kata Prancis untuk beludru dan kait.",
    "Ide dari alam itu sekarang dipakai di sepatu, tas, sampai perapi kabel di meja kerja yang membuat semuanya lebih rapi.")
add("fashion", "Sandal jepit berusia 4.000 tahun", "Fashion & Aksesori", "Sandal jepit", "sandal jepit", "sandal jepit nyaman",
    "ancient Egyptian papyrus sandals with toe straps displayed beside modern rubber flip-flops",
    "Sandal jepit sudah ada sejak ribuan tahun lalu. 🩴\n\nPara arkeolog menemukan sandal berbentuk mirip di Mesir kuno.",
    "Sandal Mesir kuno dibuat dari daun papirus atau palem dan punya tali yang diselipkan di antara jari kaki. Beberapa yang ditemukan berusia sekitar 4.000 tahun.\n\nDi Jepang, bentuk serupa bernama zori dipakai sejak lama.",
    "Pada 1950-an, prajurit Amerika yang bertugas di Jepang membawa pulang zori. Pembuat sandal di berbagai negara kemudian membuat versi karet.\n\nDi Brasil, merek Havaianas diperkenalkan tahun 1962 dan jadi ikon.",
    "Alas kaki sederhana ini bertahan karena ringan, murah, dan gampang dipakai ke mana saja, dari kamar mandi sampai pantai.")
add("fashion", "Kaus kaki tertua punya jari terpisah", "Fashion & Aksesori", "Kaos kaki", "kaos kaki", "kaos kaki nyaman",
    "a museum display of an ancient Egyptian knitted sock with a separate big toe next to a sandal",
    "Kaus kaki rajut tertua yang ditemukan berasal dari Mesir dan punya bentuk yang unik. 🧦\n\nSatu jari terpisah, supaya bisa dipakai dengan sandal.",
    "Arkeolog menemukan kaus kaki rajut dari Mesir yang diperkirakan berasal dari abad ke-11 sampai ke-14. Bagian ibu jarinya dibuat terpisah, sehingga bisa dipakai bersama sandal.\n\nBentuk itu mirip kaus kaki 'tabi' di Jepang.",
    "Sebelum itu, orang Yunani kuno membungkus kaki dengan potongan kulit atau bulu. Rajutan baru populer di Eropa pada abad pertengahan.\n\nTahun 1589 muncul mesin rajut untuk kaus kaki di Inggris.",
    "Dari bungkus kulit sampai katun lembut, kaus kaki tetap punya tugas utama: menjaga kaki hangat dan nyaman sepanjang hari.")
add("fashion", "Kacamata hitam untuk hakim", "Fashion & Aksesori", "Kacamata hitam", "kacamata hitam", "kacamata hitam",
    "a 12th century Chinese judge wearing smoky quartz lenses in a courtroom",
    "Kacamata hitam konon pertama dipakai untuk menyembunyikan ekspresi, bukan melindungi mata. 🕶️\n\nKisahnya berawal dari ruang sidang di Tiongkok kuno.",
    "Catatan dari Tiongkok sekitar abad ke-12 menyebut hakim memakai lensa kuarsa berasap di ruang sidang. Tujuannya konon supaya ekspresi mereka tidak terbaca saat mendengar kesaksian.\n\nSumbernya masih diperdebatkan sejarawan.",
    "Tahun 1929, Sam Foster mulai menjual kacamata pelindung sinar matahari di pantai Atlantic City, Amerika. Sekitar 1937, Ray-Ban memperkenalkan lensa untuk pilot yang mengurangi silau.\n\nSejak itu kacamata hitam jadi aksesori dan perlengkapan harian.",
    "Dari ruang sidang kuno sampai jalan raya yang silau, kacamata hitam melindungi mata sekaligus menambah gaya.")
add("fashion", "Payung untuk menahan panas", "Fashion & Aksesori", "Payung lipat", "payung lipat", "payung lipat",
    "ancient Egyptian and Chinese attendants holding parasols over a royal figure under a hot sun",
    "Payung awalnya dipakai untuk menahan panas, bukan hujan. ☂️\n\nDi banyak tempat, payung bahkan jadi tanda status.",
    "Catatan sejarah menyebut payung digunakan di Mesir, Mesopotamia, dan Tiongkok ribuan tahun lalu. Di banyak tempat, payung menandakan kedudukan; hanya bangsawan atau raja yang boleh dipayungi.\n\nFungsinya awalnya sebagai peneduh dari terik.",
    "Di Tiongkok, payung kertas yang dilapisi lilin atau minyak juga dipakai untuk menahan hujan. Pada abad ke-17 dan 18, payung hujan mulai dipakai di Eropa, dan sempat dianggap aneh bagi laki-laki.\n\nJonas Hanway di Inggris disebut ikut mempopulerkannya.",
    "Dari simbol kemewahan jadi barang harian, payung tetap berguna, di panas maupun hujan, dan sekarang bisa dilipat masuk tas.")

# ---------------- GADGET & KANTOR ----------------
add("gadget", "Baterai dari tumpukan koin", "Gadget & Kantor", "Powerbank", "powerbank", "powerbank",
    "Alessandro Volta in 1800 beside a tall pile of alternating zinc and silver discs separated by wet cloth",
    "Baterai pertama dibuat dari tumpukan koin dan kain basah. ⚡\n\nPenemunya adalah ilmuwan Italia, Alessandro Volta.",
    "Tahun 1800, Volta menumpuk lempeng seng dan perak bergantian dengan kain atau kertas yang direndam air garam. Tumpukan itu menghasilkan arus listrik yang stabil.\n\nAlat itu disebut 'tumpukan volta'.",
    "Penemuan ini membuka jalan bagi percobaan listrik berikutnya. Satuan tegangan listrik, 'volt', diambil dari namanya.\n\nKini prinsip yang sama bekerja di baterai kecil pada ponsel dan perangkat kita.",
    "Dari tumpukan koin dan kain basah, kini listrik bisa dibawa ke mana saja dalam kotak sebesar telapak tangan, supaya ponselmu tidak mati di tengah jalan.")
add("gadget", "Susunan huruf QWERTY", "Gadget & Kantor", "Keyboard", "keyboard", "keyboard",
    "an 1870s mechanical typewriter with the QWERTY key layout and typebars",
    "Susunan huruf QWERTY yang kamu ketik sekarang berasal dari mesin ketik tahun 1870-an. ⌨️\n\nKenapa hurufnya tidak urut dari A?",
    "Penemu mesin ketik Christopher Latham Sholes awalnya menyusun huruf berurutan. Tapi tuts yang sering berdekatan cepat macet karena batang tulisnya saling beradu.\n\nIa mengubah susunannya berulang kali.",
    "Menurut cerita yang paling populer, susunan QWERTY dibuat supaya huruf yang sering dipakai berurutan tidak berdekatan, sehingga mesin tidak macet. Sebagian ahli menilai penjelasan ini terlalu sederhana.\n\nYang pasti, susunan itu terlanjur dipakai banyak orang dan bertahan sampai sekarang.",
    "Meski mesin ketiknya sudah lama hilang, kebiasaan jari kita masih mengikuti susunan lama itu setiap hari.")
add("gadget", "Mouse pertama dari kayu", "Gadget & Kantor", "Mouse wireless", "mouse wireless", "mouse wireless",
    "a 1964 wooden computer mouse prototype with two metal wheels and a cable tail on a desk",
    "Mouse komputer pertama terbuat dari kayu. 🖱️\n\nIni karya Douglas Engelbart, tahun 1960-an.",
    "Di tahun 1964, Engelbart bersama timnya di Stanford Research Institute membuat alat penunjuk berbentuk kotak kayu dengan dua roda logam di bawahnya. Kabelnya mirip ekor tikus, jadi disebut 'mouse'.\n\nAlat ini bisa menggerakkan penunjuk di layar.",
    "Pada 1968, Engelbart mendemonstrasikan mouse, jendela, dan teks yang saling terhubung di depan ratusan orang. Demo itu kemudian dijuluki 'The Mother of All Demos'.\n\nButuh bertahun-tahun sampai mouse umum dipakai di komputer rumahan.",
    "Dari kotak kayu berkabel, mouse kini berbentuk ramping dan tanpa kabel, tapi cara kerjanya masih mewarisi ide yang sama.")
add("gadget", "Kalkulator pertama untuk ayah", "Gadget & Kantor", "Kalkulator", "kalkulator", "kalkulator",
    "a 17th century teenager building a brass gear-driven calculating machine on a workshop table",
    "Kalkulator mekanik pertama dibuat oleh remaja untuk membantu ayahnya yang bekerja mengurus pajak. ➕\n\nIni kisah Blaise Pascal.",
    "Pascal, dari Prancis, mulai merancangnya tahun 1642 saat masih berusia sekitar 19 tahun. Ayahnya bertugas mengurus pajak di Rouen dan setiap hari harus menjumlah angka yang panjang.\n\nAlat bernama Pascaline itu memakai roda gigi.",
    "Setiap roda mewakili satu digit angka. Saat roda berputar sepuluh kali, roda di sebelahnya otomatis maju satu. Prinsip itu jadi dasar banyak mesin hitung sesudahnya.\n\nPascal membuat puluhan unit, tapi harganya mahal.",
    "Kini kalkulator muat di saku dan bekerja tanpa roda gigi, tapi idenya masih sama: menghitung lebih cepat dan lebih sedikit salah.")
add("gadget", "Kamera instan dari pertanyaan anak", "Gadget & Kantor", "Kamera instan", "kamera instan", "kamera instan",
    "a 1940s man photographing his young daughter at a desert town, with a vintage instant camera on a table",
    "Kamera instan lahir dari pertanyaan seorang anak berumur tiga tahun. 📸\n\nPertanyaan itu mengubah cara orang memotret.",
    "Tahun 1943, Edwin Land sedang berlibur di Santa Fe dan memotret putrinya. Sang anak bertanya, kenapa ia tidak bisa langsung melihat hasil fotonya?\n\nLand lalu memikirkan cara membuat foto yang jadi sendiri.",
    "Ia menggabungkan proses cetak film dan kertas dalam satu alat. Pada 1947 ia mendemonstrasikannya, dan kamera Polaroid pertama dijual tahun 1948.\n\nFoto jadi dalam hitungan menit, tanpa perlu ke studio cuci cetak.",
    "Sampai sekarang foto yang langsung jadi di tangan masih punya daya tarik tersendiri, dan banyak orang menyimpannya sebagai kenang-kenangan.")
add("gadget", "Post-it dari lem yang gagal", "Gadget & Kantor", "Sticky notes", "sticky notes", "sticky notes",
    "a 1970s office desk with the first yellow sticky notes attached to a hymnal and a notebook",
    "Sticky notes lahir dari lem yang gagal. 📝\n\nIni kisah Spencer Silver dan Art Fry di perusahaan 3M.",
    "Tahun 1968, ilmuwan Spencer Silver mencoba membuat lem super kuat, tapi hasilnya justru lem yang lemah dan bisa dilepas tanpa meninggalkan bekas. Awalnya tidak ada yang tahu gunanya.\n\nIa mempromosikannya di perusahaan selama bertahun-tahun.",
    "Tahun 1974, rekannya Art Fry kesal karena penanda halaman di buku nyanyian gerejanya selalu jatuh. Ia ingat lem Silver dan memakainya pada kertas kecil.\n\nPost-it dijual luas di Amerika pada 1980.",
    "Lem yang dianggap gagal ternyata cocok untuk satu hal yang dibutuhkan banyak orang: catatan kecil yang bisa ditempel dan dipindah.")
add("gadget", "Pulpen dari tinta koran", "Gadget & Kantor", "Pulpen gel", "pulpen gel", "pulpen gel",
    "a 1930s Hungarian journalist with a newspaper printing press and a ballpoint pen prototype",
    "Pulpen bolpoin ditemukan oleh wartawan yang kesal pada tinta yang menetes. 🖊️\n\nNamanya László Bíró.",
    "Bíró, wartawan asal Hungaria, melihat tinta koran cepat kering dan tidak meleleh. Ia ingin tinta serupa untuk penanya, tapi tinta kental itu tidak mengalir di pena biasa.\n\nIa dan saudaranya, seorang ahli kimia, mencari solusinya.",
    "Mereka merancang ujung pena dengan bola kecil yang berputar dan menarik tinta saat digeser. Paten dikeluarkan tahun 1938, dan pulpen itu kemudian dipakai pilot Inggris karena tidak bocor di ketinggian.\n\nDi beberapa negara, pulpen bolpoin kadang disebut 'biro'.",
    "Dari kekesalan seorang wartawan, lahir pena yang tinggal dipakai tanpa perlu dicelup tinta lagi, dan sampai sekarang ada di hampir setiap tas.")
add("gadget", "Pensil dan batu hitam dari badai", "Gadget & Kantor", "Pensil 2B", "pensil 2B", "pensil 2B",
    "a 16th century English shepherd marking a sheep with a black graphite stone beneath an uprooted tree",
    "Isi pensil sebenarnya bukan timah. ✏️\n\nIsinya grafit, dan penemuannya berawal dari badai di Inggris.",
    "Sekitar tahun 1564, badai merobohkan pohon di Borrowdale, Inggris. Di bawah akarnya orang menemukan batu hitam mengilap yang ternyata grafit murni.\n\nPara gembala memakainya untuk menandai domba.",
    "Grafit itu begitu berharga hingga dijaga ketat. Orang membungkusnya dengan tali atau kayu supaya tidak mengotori tangan, dan dari situlah pensil mulai dibuat.\n\nTahun 1795, Nicolas-Jacques Conté mencampur grafit dengan tanah liat sehingga kekerasannya bisa diatur.",
    "Dari batu hitam penanda domba, pensil jadi alat tulis yang dipakai anak sekolah sampai arsitek, dan masih punya banyak penggemar.")
add("gadget", "Kertas dan pejabat istana", "Gadget & Kantor", "Buku catatan", "buku catatan", "buku catatan",
    "an ancient Chinese Han dynasty court official making paper from pulped bark and rags in a workshop",
    "Kertas dikreditkan kepada seorang pejabat istana Tiongkok bernama Cai Lun. 📄\n\nKisahnya mengubah cara manusia menyimpan tulisan.",
    "Tahun 105 Masehi, pejabat istana Dinasti Han bernama Cai Lun melaporkan cara membuat kertas dari serat kulit pohon, kain bekas, dan jaring ikan. Bahannya dihaluskan, dicampur air, lalu disaring dan dikeringkan.\n\nSebelumnya orang menulis di bambu dan sutra.",
    "Teknik membuat kertas menyebar ke Asia, lalu lewat dunia Islam sampai Eropa. Pabrik kertas di Baghdad muncul sekitar abad ke-8.\n\nBerkat itu, buku dan catatan bisa dibuat lebih murah dan lebih banyak.",
    "Dari serat kulit pohon dan kain bekas, kertas jadi bahan catatan, buku, dan ide, yang sampai sekarang masih setia menemani kita.")

# ---------------- HOBI, OLAHRAGA & ANAK ----------------
add("hobi", "Bola basket dari keranjang buah", "Hobi & Anak", "Bola basket", "bola basket", "bola basket",
    "a gymnasium in 1891 with a peach basket nailed to a balcony wall and students playing with a soccer ball",
    "Bola basket dimulai dari keranjang buah persik. 🏀\n\nGuru olahraga James Naismith menciptakannya tahun 1891.",
    "Naismith diminta membuat olahraga ruangan untuk murid yang bosan di musim dingin di Massachusetts. Ia menempelkan dua keranjang buah persik di dinding gimnasium.\n\nBola sepak dipakai karena belum ada bola basket.",
    "Naismith menulis 13 aturan dasar, dan murid-muridnya bermain pertama kali pada Desember 1891. Setiap kali bola masuk keranjang, seseorang harus memanjat tangga untuk mengambilnya.\n\nKemudian bagian bawah keranjang dilubangi.",
    "Dari keranjang buah, kini bola basket dimainkan di jutaan lapangan di seluruh dunia oleh anak-anak sampai atlet profesional.")
add("hobi", "Frisbee dari loyang kue", "Hobi & Anak", "Frisbee", "frisbee", "frisbee",
    "college students in the 1940s throwing metal pie tins on a green lawn",
    "Frisbee berawal dari loyang kue. 🥏",
    "Mahasiswa di Amerika dulu suka melempar loyang kue dari Frisbie Baking Company di Connecticut untuk bermain. Dari situlah ide cakram terbang muncul.\n\nWalter Frederick Morrison kemudian membuat versi plastik bernama 'Flying Saucer'.",
    "Pada akhir 1950-an, perusahaan mainan Wham-O membelinya dan menamainya Frisbee. Permainannya berkembang jadi olahraga yang punya liga dan pemain.\n\nSampai kini cakram ini juga dipakai untuk bermain dengan anjing.",
    "Dari loyang kue yang dilempar iseng, lahir mainan yang mengajak orang keluar rumah, berlari, dan bermain bersama.")
add("hobi", "Lego berarti bermain dengan baik", "Hobi & Anak", "Balok susun", "balok susun anak", "balok susun untuk anak",
    "a 1930s Danish carpenter workshop with wooden toys, and early plastic interlocking bricks on a table",
    "Nama Lego berasal dari dua kata bahasa Denmark yang berarti 'bermain dengan baik'. 🧱\n\nAwalnya perusahaannya hanya membuat mainan dari kayu.",
    "Pendirinya, tukang kayu Ole Kirk Kristiansen, mulai membuat mainan kayu di Denmark tahun 1932. Nama 'Lego' diambil dari 'leg godt', yang berarti 'bermainlah dengan baik'.\n\nBengkelnya sempat terbakar tahun 1942, tapi ia membangunnya kembali.",
    "Sekitar 1949, perusahaan mulai membuat balok plastik yang bisa disusun, dan tahun 1958 mereka menyempurnakan sistem kancing dan tabung yang membuat balok menempel kuat.\n\nBalok lama dan baru tetap bisa dipasang bersama.",
    "Dari bengkel kayu kecil, balok susun jadi mainan yang melatih imajinasi dan kesabaran anak, dan masih dimainkan lintas generasi.")
add("hobi", "Boneka Teddy dan presiden Amerika", "Hobi & Anak", "Boneka beruang", "boneka beruang", "boneka beruang",
    "a 1902 hunting scene where a US president lowers his rifle in front of a young bear, drawn in newspaper cartoon style",
    "Boneka beruang bernama 'Teddy' diambil dari nama presiden Amerika. 🧸",
    "Tahun 1902, Presiden Theodore 'Teddy' Roosevelt berburu di Mississippi. Rekan-rekannya menangkap seekor beruang dan mengikatnya agar sang presiden bisa menembaknya, tapi Roosevelt menolak.\n\nKisah itu dimuat di koran.",
    "Kartunis Clifford Berryman menggambar kejadian itu, dan seorang pemilik toko mainan di Brooklyn, Morris Michtom, membuat boneka beruang lalu menyebutnya 'Teddy's Bear'.\n\nBoneka itu laris dan jadi mainan klasik anak-anak.",
    "Dari satu keputusan untuk tidak menembak, lahir boneka yang sampai sekarang jadi teman tidur dan hadiah favorit.")
add("hobi", "Puzzle dari peta", "Hobi & Anak", "Puzzle", "puzzle", "puzzle",
    "a 1760s London mapmaker cutting a wooden-mounted map into interlocking pieces on a workbench",
    "Puzzle pertama dibuat dari peta yang dipotong-potong. 🧩\n\nIde itu muncul untuk mengajar pelajaran geografi.",
    "Sekitar tahun 1760-an, pembuat peta John Spilsbury di London menempelkan peta pada papan kayu, lalu memotongnya mengikuti batas negara.\n\nMurid-murid menyusunnya kembali untuk belajar letak negara.",
    "Puzzle itu dikenal sebagai 'dissected map'. Lama-lama topiknya meluas ke gambar lain, dan abad ke-20 membawa puzzle karton yang dipotong dengan mesin.\n\nKini puzzle jadi hiburan sekaligus latihan fokus bagi anak dan dewasa.",
    "Dari alat belajar geografi, puzzle berubah jadi hobi tenang yang bisa dikerjakan sendirian atau bersama keluarga.")

EXT1 = {
 "Baterai dari tumpukan koin": "Dua abad kemudian, penerusnya kini muat di saku dan jadi alasan kita selalu mencari colokan. Begini awalnya. 👇",
 "Penyedot debu yang ditarik kuda": "Bayangkan mesin sebesar gerobak berdengung di depan rumah, lengkap dengan selang panjang yang masuk lewat jendela. Begini ceritanya. 👇",
 "Jeans dan paku keling": "Siapa sangka celana yang kamu pakai hampir setiap minggu bermula dari keluhan soal saku yang gampang sobek. Begini ceritanya. 👇",
 "Bola basket dari keranjang buah": "Awalnya hanya ide untuk mengusir bosan murid di musim dingin, tanpa seorang pun membayangkan olahraga ini akan dimainkan di seluruh dunia. 👇",
 "Susunan huruf QWERTY": "Padahal huruf berurutan terdengar lebih masuk akal, dan hampir semua orang mengetik tanpa pernah bertanya kenapa susunannya begini. Ini ceritanya. 👇",
 "Setrika dari panci berisi bara": "Bayangkan harus melicinkan seragam dengan panci panas bergagang panjang, tanpa tombol suhu dan tanpa listrik. Begini perjalanannya. 👇",
 "Resleting untuk sepatu bot": "Banyak penemuan butuh puluhan tahun dan beberapa kali gagal sebelum akhirnya dipakai semua orang. Resleting salah satunya. 👇",
 "Frisbee dari loyang kue": "Bayangkan sekelompok mahasiswa melempar loyang kue kosong di halaman kampus, lalu iseng memperhatikan bagaimana benda itu melayang. Dari kejadian santai itu lahir mainan yang dikenal di seluruh dunia. Begini kisahnya. 👇",
 "Mouse pertama dari kayu": "Bentuknya masih kotak dan berkabel panjang, jauh dari mouse ramping yang kita pegang sekarang, tapi idenya mengubah cara orang memakai komputer. 👇",
 "Mesin cuci dan hari mencuci": "Pekerjaan yang dulu memakan separuh hari itu kini bisa ditinggal sambil mengerjakan hal lain. Begini sejarahnya. 👇",
 "Velcro dari biji berduri": "Kadang ide terbaik datang dari hal yang bikin kesal, seperti biji menyebalkan yang susah dilepas dari baju. Begini ceritanya. 👇",
 "Lego berarti bermain dengan baik": "Dari bengkel kayu kecil di Denmark, nama itu kini dikenal anak-anak dan orang dewasa di seluruh dunia. Begini perjalanannya. 👇",
 "Kalkulator pertama untuk ayah": "Bukan untuk gaya-gayaan, tapi karena sang anak tidak tega melihat ayahnya menghitung angka berjam-jam setiap hari. Begini ceritanya. 👇",
 "Bantal tertua dari batu": "Rasanya pasti tidak seempuk bantal yang kamu pakai malam ini, tapi alasan orang dulu memakainya ternyata masuk akal. Begini ceritanya. 👇",
 "Sandal jepit berusia 4.000 tahun": "Modelnya hampir sama dengan yang kamu pakai ke warung, hanya bahannya dari daun. Begini perjalanannya dari Mesir sampai ke pantai. 👇",
 "Boneka Teddy dan presiden Amerika": "Satu keputusan kecil seorang presiden saat berburu ternyata melahirkan mainan yang dipeluk anak-anak di seluruh dunia sampai sekarang. Begini kisahnya. 👇",
 "Raja Es dari Boston": "Idenya dianggap mustahil, tapi justru dari situ lahir bisnis yang mengubah cara orang menyimpan makanan. 👇",
 "Kamera instan dari pertanyaan anak": "Pertanyaan polos yang terdengar sepele itu membuat seorang ilmuwan terus memikirkannya sampai berhasil menciptakan sesuatu yang baru. Begini ceritanya. 👇",
 "Kasur tertua dari rumput": "Itu zaman ketika manusia belum mengenal pertanian, tapi mereka sudah peduli pada tempat tidur yang bersih dan nyaman. Begini ceritanya. 👇",
 "Kaus kaki tertua punya jari terpisah": "Bentuknya aneh untuk ukuran kita, tapi para peneliti menilai itu solusi cerdas untuk orang yang memakai sandal sepanjang hari. 👇",
 "Puzzle dari peta": "Sekarang puzzle jadi hobi untuk menenangkan pikiran, padahal awalnya dibuat supaya pelajaran terasa lebih seru. Begini ceritanya. 👇",
 "Blender lahir di kedai soda": "Begini perjalanannya sampai pindah ke dapur rumah. 👇",
 "Post-it dari lem yang gagal": "Selama bertahun-tahun lem itu dianggap tidak berguna, sampai seseorang menemukan masalah yang cocok untuk dipecahkan olehnya. 👇",
 "Sabun dari Babilonia": "Usianya jauh lebih tua dari yang banyak orang kira, dan resep awalnya sederhana: lemak dan abu. Begini ceritanya. 👇",
 "Kacamata hitam untuk hakim": "Fungsinya baru bergeser ke perlindungan dari silau berabad-abad kemudian. 👇",
 "Microwave dari cokelat meleleh": "Kisahnya sering diceritakan sebagai contoh penemuan kebetulan, dan bagian akhirnya yang paling seru. 👇",
 "Pulpen dari tinta koran": "Bukannya menyerah, ia menjadikan kekesalannya itu bahan penelitian bersama saudaranya. Begini hasilnya. 👇",
 "Tanaman dalam botol kaca": "Penemuan sederhana itu bukan hanya mengubah hobi berkebun, tapi juga cara tanaman dikirim ke seluruh dunia. Begini ceritanya. 👇",
 "Payung untuk menahan panas": "Baru belakangan ia dipakai untuk menahan hujan, dan sempat jadi bahan olok-olok di Eropa. Begini ceritanya. 👇",
 "Es lilin dari minuman yang lupa dibereskan": "Begini ceritanya sampai jadi jajanan yang dikenal di mana-mana. 👇",
 "Pensil dan batu hitam dari badai": "Batu hitam yang awalnya hanya dipakai menandai domba itu ternyata sangat berharga. Begini ceritanya. 👇",
 "Sikat gigi dari bulu babi": "Dari alat sederhana abad pertengahan sampai sikat bernilon yang kamu pegang tiap pagi, ini perjalanannya. 👇",
 "Pizza Margherita dan sang ratu": "Apakah kisahnya benar-benar terjadi? Begini versi yang paling sering diceritakan. 👇",
 "Kertas dan pejabat istana": "Sebelum kertas ada, orang menulis di bambu yang berat dan sutra yang mahal. Begini ceritanya. 👇",
 "Parfum tertua dari Siprus": "Bayangkan ruangan penuh bejana dan alat peracik yang aromanya bertahan sampai ribuan tahun, setidaknya dalam bayangan para peneliti. Begini ceritanya. 👇",
 "Popcorn yang berumur ribuan tahun": "Begini ceritanya sampai jadi camilan favorit saat nonton. 👇",
 "Kulkas dan mesin pendingin pertama": "Bayangkan hidup tanpa lemari pendingin: beli, masak, dan habiskan dalam sehari. 👇",
 "Garam dan asal kata gaji": "Jawabannya ternyata lebih rumit dari yang sering kamu baca di internet. 👇",
}
EXT4 = {
 "Bola basket dari keranjang buah": "Dari lapangan sekolah sampai arena besar, permainan ini tetap mengajarkan hal yang sama: kerja sama dan semangat tidak menyerah.",
 "Cokelat dulu minuman pahit": "Rasanya boleh berubah ribuan kali, tapi alasan orang menyukainya tetap sama.",
 "Susunan huruf QWERTY": "Kamu mungkin mengetik ratusan huruf setiap hari tanpa sadar sedang mengikuti keputusan seorang penemu lebih dari seratus lima puluh tahun lalu.",
 "Setrika dari panci berisi bara": "Prinsipnya tetap sama: panas dan tekanan meratakan serat kain, hanya sekarang tanpa bara dan jauh lebih aman.",
 "Resleting untuk sepatu bot": "Hal kecil yang jarang diperhatikan itu baru terasa pentingnya saat ia macet di waktu yang salah.",
 "Frisbee dari loyang kue": "Dari iseng melempar loyang kue, lahir hiburan murah yang bisa dimainkan siapa saja, di mana saja, dan kapan saja.",
 "Madu dan lukisan gua": "Rasa manisnya sederhana, tapi sejarahnya ternyata sepanjang itu.",
 "Mouse pertama dari kayu": "Penemuan yang dulu terlihat aneh itu kini terasa begitu biasa sampai kita lupa bahwa ia pernah jadi kejutan besar.",
 "Termos tidak dibuat untuk teh": "Satu penemuan laboratorium yang akhirnya paling sering kita pakai untuk menjaga kopi dan teh tetap hangat.",
 "Velcro dari biji berduri": "Alam sering punya jawaban lebih dulu, kita hanya perlu memperhatikannya lebih lama.",
 "Lego berarti bermain dengan baik": "Dari balok kecil bisa jadi apa saja, dan itu yang membuatnya tidak pernah ketinggalan zaman.",
 "Kalkulator pertama untuk ayah": "Alat hitung memang makin kecil dan cepat, tapi alasan orang membuatnya tidak berubah: supaya hitungan jadi lebih mudah dan lebih sedikit salah.",
 "Bantal tertua dari batu": "Tidur nyenyak memang dicari sejak dulu, hanya caranya yang makin nyaman.",
 "Sandal jepit berusia 4.000 tahun": "Murah, ringan, dan nyaman, itu alasan ia tidak pernah hilang dari rak sepatu siapa pun.",
 "Boneka Teddy dan presiden Amerika": "Boneka sederhana itu menemani banyak anak tumbuh, dan kadang tetap disimpan sampai mereka dewasa.",
 "Kamera instan dari pertanyaan anak": "Menunggu foto muncul pelan-pelan itu rasanya selalu seperti sulap kecil.",
 "Kasur tertua dari rumput": "Rasa ingin tidur nyaman ternyata setua manusia itu sendiri.",
 "Kaus kaki tertua punya jari terpisah": "Perlengkapan kecil yang jarang dipuji, tapi hari terasa kurang tanpanya.",
 "Puzzle dari peta": "Kepingan yang pas satu per satu memberi rasa puas yang sulit dijelaskan, dan itu mungkin alasan hobi ini terus bertahan.",
 "Blender lahir di kedai soda": "Dari satu ide untuk kedai soda, kini ia ada di banyak dapur, membantu dari jus pagi sampai saus makan malam.",
 "Post-it dari lem yang gagal": "Penemuan terbaik kadang menunggu masalah yang tepat, bukan sebaliknya.",
 "Sabun dari Babilonia": "Kebiasaan sederhana itu ternyata sudah dijaga manusia sejak ribuan tahun lalu.",
 "Kacamata hitam untuk hakim": "Entah karena silau atau gaya, banyak orang tetap merasa lebih nyaman bepergian dengannya.",
 "Pulpen dari tinta koran": "Dari kekesalan kecil seorang wartawan, lahir alat tulis yang hampir selalu ada di tas dan saku kita.",
 "Tanaman dalam botol kaca": "Ruang sekecil botol ternyata cukup untuk membuat sesuatu tumbuh.",
 "Payung untuk menahan panas": "Fungsi dan bentuknya berubah, tapi alasannya tetap: kita ingin terlindung dari cuaca.",
 "Es lilin dari minuman yang lupa dibereskan": "Siapa sangka kejadian lupa membereskan gelas bisa berakhir jadi camilan favorit anak-anak.",
 "Pensil dan batu hitam dari badai": "Sederhana, murah, dan gampang dihapus, mungkin itu sebabnya ia tidak pernah benar-benar tergantikan.",
 "Sikat gigi dari bulu babi": "Dari bulu babi hingga nilon, menyikat gigi tetap jadi kebiasaan yang kita ulang setiap hari.",
 "Pizza Margherita dan sang ratu": "Resepnya sederhana, mungkin itu sebabnya ia mudah dicintai di mana pun.",
 "Kertas dan pejabat istana": "Setiap kali kamu mencatat sesuatu di atas kertas, kamu memakai penemuan yang usianya hampir dua ribu tahun.",
 "Parfum tertua dari Siprus": "Ribuan tahun berlalu, tapi alasannya tak berubah: orang ingin harum dan meninggalkan kesan.",
 "Garam dan asal kata gaji": "Dari komoditas bernilai tinggi, kini ia terasa sepele sampai kamu lupa menaruhnya di masakan.",
 "Jeans dan paku keling": "Celana kerja yang dulu dibuat untuk bertahan dari kerja keras itu kini jadi favorit semua kalangan.",
 "Baterai dari tumpukan koin": "Dari tumpukan koin dan kain basah, kini listrik bisa dibawa ke mana saja dalam kotak sebesar telapak tangan.",
}

# ---------------- susun: selang-seling kelompok ----------------
groups = {}
for s in S:
    groups.setdefault(s["g"], []).append(s)
order = []
while any(groups.values()):
    for g in ("dapur", "gadget", "rumah", "fashion", "hobi"):
        if groups.get(g):
            order.append(groups[g].pop(0))
assert len(order) == 42, len(order)

d0 = date(2027, 1, 1)
slots = ["08:00", "13:00", "19:00"]
rows = []
for n, s in enumerate(order):
    u1, u2, u3, u4 = s["u"]
    if len(u1) < 190 and s["judul"] in EXT1:
        u1 = u1.rstrip() + "\n\n" + EXT1[s["judul"]]
    if len(u4) < 200 and s["judul"] in EXT4:
        u4 = u4.rstrip() + " " + EXT4[s["judul"]]
    u4 = f"{u4}\n\nIzin ya, ini link affiliate {s['frasa']}: [LINK]"
    img = f"utas{31 + n}.jpg"
    prompt = (f"Warm vintage editorial illustration, {s['scene']}, soft natural light, muted warm color palette, "
              "clean composition, square 1:1, no text, no letters, no logos, no watermark")
    jadwal = f"{(d0 + timedelta(days=n // 3)).isoformat()} {slots[n % 3]}"
    rows.append([n + 31, jadwal, s["judul"], s["niche"], s["produk"], s["kw"], img, u1, u2, u3, u4, "", prompt])

head = ["no", "jadwal_wib", "judul", "niche", "produk_shopee", "kata_kunci_shopee", "gambar_utas1",
        "utas_1", "utas_2", "utas_3", "utas_4", "link_affiliate", "prompt_gambar"]
with open("antrian_42_utas_3x_sehari.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(head)
    w.writerows(rows)

# pemeriksaan panjang
for r in rows:
    for i, name in ((7, "utas_1"), (8, "utas_2"), (9, "utas_3"), (10, "utas_4")):
        L = len(r[i])
        if L > 500 or L < 170:
            print(f"PERIKSA no {r[0]} {name}: {L} karakter")
for i, name in ((7, "utas_1"), (8, "utas_2"), (9, "utas_3"), (10, "utas_4")):
    L = [len(r[i]) for r in rows]
    print(name, "min", min(L), "maks", max(L), "rata2", sum(L) // len(L))
print(len(rows), "utas |", rows[0][1], "->", rows[-1][1])
