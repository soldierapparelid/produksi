# Soldier Produksi

Aplikasi produksi untuk owner/admin, tukang potong, maklon jahit, dan QC. Alur produksinya: PO → potong → penugasan jahit → setor → hitung/terima → QC → perbaikan bila perlu → stok gudang. Upah mengikuti jumlah yang berhak dibayar dari hitungan/QC; untuk PO stok, tombol OK owner/admin mencatat QC dan masuk BigSeller sekaligus (1.5.76). Stok bahan, gaji harian, kasbon, dan impor backup aplikasi lama berada di aplikasi yang sama.

## Pembaruan tampilan 1.5.77b — Ganti foto warna dari formulir order

Owner salah memasukkan foto warna saat membuat order, lalu meminta ganti foto langsung dari formulir order.

- Di bawah tombol warna di formulir order (Order produk baru dan Edit order), produk yang sudah punya foto warna kini punya tombol **Ganti foto warna** di sebelah Tambah foto warna. Tombol itu membuka daftar warna produk tersebut dengan **Ganti** dan **Hapus**, di atas formulir order. Tanggal, harga, dan varian yang sudah diisi tetap ada di bawahnya.
- Setelah foto diganti atau dihapus, daftar warna dan tombol warna di formulir order langsung memakai foto terbaru. Tutup daftar dengan **Tutup** untuk kembali ke order.
- Tombol tetap ada walau sudah 24 warna (Tambah tidak ada lagi, ganti foto tetap bisa). Produk yang dihapus tidak menampilkan tombol ini.
- Daftar warna dan formulir warna menulis nama produk beserta modelnya (mis. "Topi Tactical · Wing Lama"), karena beberapa produk bernama sama.
- Bila foto warna diubah dari perangkat lain saat daftar terbuka, daftar dan tombol warna order ikut memakai foto terbaru bersama-sama.
- **Pemuat foto:** bila foto yang sama tampil dengan dua versi di layar (lembar lama di bawah, lembar baru di atas), tiap versi diminta ke server sekali saja dan tiap foto tampil dengan foto yang dikirim server untuk versinya (untuk versi lama bisa saja sudah foto terbaru). Foto yang disimpan di perangkat mengikuti versi yang paling baru tampil, jadi foto lama tidak lagi menggeser foto baru, juga lewat gambar untuk supplier, cetak daftar potong, dan simpan produk/warna. Sebelumnya aplikasi bisa meminta foto itu berulang-ulang tanpa henti.
- Rakitan `20270102-ganti-foto-1577b`; server tidak berubah (versi tetap 1.5.77). Build, pemeriksaan hasil build, dan **1.813 tes lulus**; lima putaran pemeriksaan independen.

## Rilis 1.5.77 — Foto per warna di Pembelian produk

Owner ingin satu model menyimpan foto beberapa warna, supaya order ke supplier menampilkan foto sesuai warna yang diinput, dan gambar untuk supplier lebih rapi dan tidak buram.

- **Foto per warna (owner dan admin):** satu produk pembelian bisa menyimpan sampai 24 warna, tiap warna dengan fotonya sendiri. Tambahkan lewat Pembelian produk > Produk > buka produk > **Foto per warna** > Tambah warna, atau langsung dari formulir order lewat tombol **Tambah foto warna** di bawah pilihan produk. Ganti foto dan Hapus ada di daftar warna. Warna yang dihapus tidak dipakai lagi; variannya kembali memakai foto produk.
- **Varian memakai foto warnanya:** varian order yang namanya sama dengan nama warna memakai foto warna itu, juga bila diikuti ukuran saja (mis. Olive L, Olive XL, Olive (L), Olive - XL, Olive Free Size, Olive FS, Olive XXS, Olive 42) atau tanda baca saja (Olive.). Nama lain, misalnya Hijau Army bila yang ada hanya warna Hijau, atau Hitam Oversize (Oversize dipakai sebagai nama model), tidak memakai foto warna. Barisnya tetap tampil tanpa foto warna.
- **Formulir order:** tombol warna di bawah pilihan produk menambah varian. Bila model masih satu baris "Standar" yang belum diubah, baris itu diganti nama menjadi warna yang diketuk dan jumlah yang sudah diisi tetap dipakai, tidak dobel.
- **Tampilan:** rincian invoice, kartu order, dan detail order menampilkan foto kecil per varian.
- **Gambar untuk supplier:** didesain ulang berlatar putih dengan tulisan gelap, dibuat 2× supaya tajam. Tiap model punya foto utama, dan tiap baris varian punya foto warnanya. Cetak A4 / PDF ikut memuat foto warna. Bila ada foto yang belum termuat (sambungan putus), lembar menulis "N foto belum termuat" dengan tombol **Coba lagi**; gambar tetap bisa diunduh, dibagikan, atau dicetak.
- **Server:** catatan warna `kind: 'warna'` di CommerceRecord hanya menyimpan nama, urutan, dan sidik foto (`fotoHash`). Fotonya disimpan di tabel baru **`CommerceFoto`** (`id`, `warnaId`, `data`, `hash`, `diubah`; `id` = id warna + `.` + 24 huruf awal sidik foto) yang tidak ikut cache baris, supaya Pembelian, Nota, dan HPP tetap cepat walau fotonya banyak. Foto baru ditulis sebagai baris baru; foto lama baru dibuang sesudah catatan warna tersimpan, jadi sambungan putus di tengah tidak menghilangkan foto yang sedang dipakai. Hapus warna menulis tanda hapus dulu, baru membuang fotonya. Aksi baru `saveCommerceColor` dan `deleteCommerceColor`. Sheet `CommerceFoto` dibuat otomatis pada permintaan pertama sesudah dipasang.
- **Jawaban server hilang:** bila simpan foto warna belum terkonfirmasi, Periksa data terbaru mencocokkan foto yang tersimpan di server. Foto sama: dianggap tersimpan. Foto lain: formulir meminta dibuka kembali dari daftar. Pemeriksaan gagal: ditawarkan kirim ulang, dan server sendiri yang menolak bila catatan sudah berubah.
- Tidak diubah: foto produk, order lama, pembayaran, penerimaan, upah, dan HPP.

- Versi **1.5.77**, rakitan `20270102-foto-warna-1577`, dari `main` `ab01be2`. Build, pemeriksaan hasil build, dan **1.795 tes lulus**; dua putaran pemeriksaan independen. Server dan tampilan wajib dipasang bersama (aksi baru + `enforceClientVersion`).
- Server terpasang pada deployment yang sama, **Versi 92**, **2 Januari 2027 pukul 13.24 WIB**; server menjawab `appVersion: 1.5.77`. Tampilan lewat [PR #119](https://github.com/soldierapparelid/produksi/pull/119), `main` `75a5e28`. Upah 819 baris dan HPP 206 item: 0 beda sebelum/sesudah pasang; data Pembelian sama, hanya bertambah daftar warna kosong.

## Rilis 1.5.76 — Tombol "OK, sudah QC & masuk BigSeller"

Owner meminta langkah Input BigSeller yang terpisah dihapus. Sesudah setoran dihitung, lembar PO menulis "Harus catat BigSeller" dan PO berstatus QC. Owner atau admin menekan satu tombol, lalu QC dan BigSeller tercatat bersama.

- **Tombol OK (owner dan admin saja):** per slip hitung di lembar PO. Formulirnya sudah terisi OK sebanyak sisa slip; isian Reject dan Perbaikan tetap ada. Server `qcMasukBigSeller` mencatat QC dengan aturan Input QC. Untuk PO stok, jumlah OK langsung tercatat masuk BigSeller sebagai baris Gudang dengan id `qbs_` turunan id QC, dalam permintaan yang sama. Kirim ulang aman. Pesanan hanya mencatat QC.
- **Upah:** tetap mengikuti OK QC, sama persis dengan Input QC. Baris BigSeller tidak dipakai upah.
- **Daftar di lembar PO:** "Belum masuk BigSeller" (sudah dihitung, menunggu OK), "Sudah QC, belum masuk BigSeller" (OK dari Input QC staf QC, hasil perbaikan, atau catatan lama, dengan tombol Catat masuk BigSeller), dan "Sudah QC & masuk BigSeller". Tombol Input BigSeller yang terpisah dihapus.
- **Hapus QC hasil OK:** baris BigSeller otomatisnya ikut terhapus, supaya OK yang diulang tidak tercatat dua kali.
- **Beranda:** ubin "Belum masuk BigSeller" hanya menghitung PO stok dan membuka daftar PO stok tahap QC. Pesanan yang menunggu OK ditulis terpisah. Tahap PO: "QC · belum masuk BigSeller" (stok) atau "QC · menunggu OK" (pesanan).
- Tidak diubah: divisi QC tetap memakai Input QC; barang offline dan hasil perbaikan tetap lewat Input QC.

- Versi **1.5.76**, rakitan `20261104-ok-bigseller-1576`, dari `main` `02c62b2` (1.5.75b). Build, pemeriksaan hasil build, dan **1.718 tes lulus**.
- Server terpasang pada deployment yang sama, **Versi 91**, **4 November 2026 pukul 20.14 WIB**; server menjawab `appVersion: 1.5.76`. Tampilan lewat [PR #110](https://github.com/soldierapparelid/produksi/pull/110), `main` `650b422`. Upah 567 baris dan HPP 201 baris: 0 beda sebelum/sesudah pasang.

## Pembaruan tampilan 1.5.76h — Stok & PO ulang: batas 0, kurang produksi, barang beli

- **Batas 0** (Stok Peringatan BigSeller 0 atau kosong, atau batas 0 di Atur) berarti ukuran itu **tidak dibuat lagi**: tidak pernah merah. Barang yang semua ukurannya begitu ada di tab **Tidak dibuat lagi**. Dulu batas 0 dianggap 10.
- Ukuran yang **sedang diproduksi** tetap **merah** bila stok ditambah yang sedang dibuat masih di bawah batas; kartunya menulis kurangnya, mis. "Perlu PO: L kurang 23". Ukuran yang baru antre potong tetap kuning.
- Barang yang **masih di penjahit** tetap dihitung **sedang diproduksi** walau lama tidak ada kabar. Kartunya menulis jumlah dan tanggal kabar terakhir (tugas jahit atau setoran terakhir penjahit yang masih memegang barangnya; tanggal QC tidak dihitung), mis. "Masih di penjahit: M 136 · kabar terakhir 12 Sep (PO-2606-005)". Yang belum ke penjahit, menunggu hitung, atau diperbaiki tetap ditulis macet setelah 30 hari.
- Barang yang **dibeli dari supplier** (mis. topi) ditandai sekali dari lembar Hubungkan: "Dibeli dari supplier, tidak diproduksi". Yang tipis ditulis **Perlu pesan** dengan tombol **Pesan ke supplier** ke Pembelian produk.
- Setelah batas di BigSeller diubah, unggah lagi file Rincian Stok supaya batas baru terbaca. Rakitan `20261231-batas-stok-1576h`; server tidak berubah.

## Pembaruan tampilan 1.5.76g — Tanda bahan siap di kartu PO

- Kartu PO yang masih harus dipotong kini bertanda **Bahan siap** (hijau) bila owner sudah menyiapkan bahan, **Bahan ada · lanjut potong** untuk potong lanjutan, dan tetap **Menunggu bahan** bila belum. Judul bagian Harus dipotong menulis jumlah keduanya. Rakitan `20261117-tanda-bahan-1576g`; server tidak berubah.

## Pembaruan tampilan 1.5.76f — Menu Retur paket dihapus

- Atas permintaan owner, menu Lainnya > Admin > Retur paket dihapus untuk semua akun. Retur ditangani di BigSeller (Hasil Retur > Scan to Stock-in, untuk resi lama dan resi pengembalian semua toko). Data Retur di Google Sheet dan bukti di Google Drive tidak dihapus; kode server Retur dibiarkan dan tidak dipakai. Rakitan `20261109-tanpa-retur-1576f`; server tidak berubah.

## Pembaruan tampilan 1.5.76e — PO yang sudah dipotong tetap bisa dicetak kartu jalannya

- Cetak daftar potong, tab Belum dicetak: ukuran yang sudah dipotong tetapi belum semua dikirim ke penjahit, dan belum pernah dicetak, tetap muncul. Barisnya menulis "Sudah dipotong, kartu jalan saja". Ukuran itu hanya dicetak sebagai Kartu jalan PO; tombol Cetak (daftar potong) hanya untuk ukuran yang belum dipotong. Tidak ada batas tanggal. Contoh owner: Polo Ziper Maroon PO-2611-003 dipotong sebelum dicetak. Rakitan `20261106-kartu-dipotong-1576e`; server tidak berubah.

## Pembaruan tampilan 1.5.76d — Pesan sambungan putus di Cetak daftar potong

- Membuka Cetak daftar potong hanya membaca riwayat cetak. Bila internet putus, layar dulu menulis "Sambungan terputus saat menyimpan. Perubahan mungkin sudah tersimpan", seolah ada yang disimpan. `getPrintHistory` kini dihitung sebagai bacaan, jadi pesannya pesan baca biasa. Rakitan `20261106-baca-cetak-1576d`; server tidak berubah.

## Pembaruan tampilan 1.5.76c — Ukuran yang sudah dicetak tidak ikut dicetak lagi

- Cetak daftar potong, tab Belum dicetak: PO yang sudah pernah dicetak hanya muncul lagi dengan ukuran yang belum pernah dicetak (daftar potong atau kartu jalan). Tambahan kain saja tidak memunculkannya lagi. Barisnya menulis "Sudah dicetak: L"; ukuran lama dicetak ulang lewat Riwayat cetak. Contoh owner: Loreng Malvinas PO-2610-037, L dicetak sebelum kain diisi, lalu XL ditambah; sekarang yang muncul hanya XL. Rakitan `20261105-cetak-ukuran-1576c`; server tidak berubah.

## Pembaruan tampilan 1.5.76b — Daftar panjang di lembar bisa digulir

- Lembar "Pilih PO yang dikirim" (Maklon → Tugaskan jahit) dan lembar lain yang daftarnya ada dalam kotak langsung di badan lembar kini bisa digulir. Sebelumnya kotak daftar menyusut setinggi lembar dan memotong isinya. Aturan CSS: anak langsung `.sheet-b` tidak menyusut. Rakitan `20261104-gulir-lembar-1576b`; server tidak berubah.

## Pembaruan tampilan 1.5.75b — Deadline PO sebagai tanda masih diproduksi

- Stok & PO ulang memakai deadline PO yang belum lewat sebagai tanggal acuan, jadi barang di penjahit dihitung "Sedang diproduksi", bukan Macet. Baris Macet memberi petunjuk "Masih dikerjakan? Perpanjang deadline PO-nya". Rakitan `20261104-deadline-1575b`, [PR #109](https://github.com/soldierapparelid/produksi/pull/109), `main` `02c62b2`; server tidak berubah.

## Rilis 1.5.75 — Alur produksi dirapikan dari pemeriksaan data

Owner meminta seluruh alur diperiksa. 30 aturan cek dijalankan hanya-baca ke data asli; kelemahan aplikasi yang ditemukan diperbaiki di sini.

- **Penjagaan:** PO tidak bisa ditutup (batal/selesai) selama ada laporan setor yang menunggu dihitung, dan tidak bisa dibatalkan selama barang masih di penjahit (pakai Tutup sisa PO lama). Divisi pegawai yang sudah punya catatan kerja hanya bisa diganti ke peran yang cocok dengan catatannya. Admin wajib memilih tukang potong saat mencatat potong.
- **Alur:** ukuran yang semua barangnya ditolak saat jahit dianggap beres. Hitungan yang upah jahitnya masih 0 boleh diberi harga pertama walau sudah di-QC, selama belum dibayar dan QC-nya bukan QC gabungan beberapa hitungan; Beranda hanya menawarkan Atur harga yang akan diterima. Stok & PO ulang membaca jahitan PO lama yang tidak punya catatan potong. Kalau barang sudah punya PO yang belum dipotong, ukuran yang tipis ditulis "Belum masuk PO-xxx" dengan tombol "Tambah M ke PO-xxx", bukan "Perlu PO", supaya tidak terbaca harus membuat PO kedua.
- **Data aplikasi lama:** hasil perbaikan untuk QC lama tanpa hitungan asal bisa diisi (QC v0 tidak menambah upah karena setoran lama sudah dihitung penuh). Owner bisa mencocokkan pembayaran lama yang ditahan di menu Upah: "Sudah lunas" (paling banyak sejumlah pcs yang dibayar pembayaran itu) atau "Belum dibayar" (tahanan dilepas); keputusan dicatat di sheet baru `CocokBayarLama`.
- **BigSeller:** Input BigSeller kini pilihan. Tidak lagi dihitung sebagai pekerjaan tertunda; saran Tandai selesai muncul begitu produksi tuntas; ubin Beranda baru "Bisa ditutup".
- Tidak diubah: ukuran di luar daftar PO tetap ditolak, karena di data asli ukuran itu memang ditutup oleh migrasi data lama.

- Versi **1.5.75**, rakitan `20261104-rapi-alur-1575`, dari `main` `8b759cd`. Build, pemeriksaan hasil build, dan **1.701 tes lulus**.
- Server terpasang pada deployment yang sama, **Versi 90**, **4 November 2026 pukul 18.12 WIB**; bootstrap menjawab HTTP 200 dan `appVersion: 1.5.75`. Kode/Maintenance tetap. Sidik Core/Index di editor cocok dengan hasil build setelah dimuat ulang.

## Rilis 1.5.74 — Tutup sisa PO lama, barang sudah jadi di Stok & PO ulang

- Owner mendapat tombol **Tutup sisa PO lama** di lembar PO aktif yang produksinya belum tuntas. Formulir menulis sisa per tahap (belum dipotong, belum ke penjahit, di penjahit, sudah dihitung tanpa QC, dalam perbaikan), meminta alasan dan centang, lalu hanya mengubah status PO menjadi selesai. Potong, penugasan, setoran, QC, BigSeller, slip, dan upah tidak berubah. Alasannya disimpan di kolom baru `tutupSisa` pada baris PO, tampil di lembar PO, dan tidak dikirim ke penjahit, tukang potong, atau QC. Tombol ditolak selama masih ada laporan setor yang menunggu dihitung, bahan potong yang disiapkan, atau upah yang sedang ditahan karena catatan PO itu perlu diperiksa. **Aktifkan lagi** menghapus tandanya, dan sisanya kembali menjadi kerjaan berjalan.
- PO yang ditutup owner bertuliskan "Ditutup owner · sisa dilepas", masih bisa diubah atau diarsipkan lewat formulir Ubah. Lembar penjahit di menu Maklon hanya menghitung sisa di PO aktif.
- Stok & PO ulang memisahkan barang yang sudah dihitung tetapi QC-nya belum dicatat: ditulis **Sudah jadi, cek BigSeller** dan tidak menahan Perlu PO. Yang masih dipotong, di penjahit, menunggu hitung, atau diperbaiki tetap kuning.

- Versi **1.5.74**, rakitan `20261104-tutup-sisa-1574`, dari `main` `3ed320a`. Build, pemeriksaan hasil build, dan **1.662 tes lulus**.
- Server terpasang pada deployment yang sama, **Versi 89**, **4 November 2026 pukul 14.35 WIB**; bootstrap menjawab HTTP 200 dan `appVersion: 1.5.74`. Kode/Maintenance tetap. Sidik Core/Index di editor cocok dengan hasil build setelah dimuat ulang.

## Rilis 1.5.73 — Produksi macet tidak menahan PO ulang

- Di layar Stok & PO ulang, ukuran yang produksinya 30 hari tidak bergerak (potong, tugas jahit, setoran, QC, atau target jahit) tidak lagi dihitung sedang diproduksi. Bila stok BigSeller tipis, ukuran itu merah Perlu PO, dan kartunya menulis "Macet, cek PO" dengan tahap, tanggal, dan nomor PO. Catatan PO tidak diubah.
- Jahitan yang target setornya belum lewat tidak dianggap macet. Setoran yang ditolak tidak dihitung sebagai gerak. QC dihitung dari semua rinciannya (lolos, offline, reject, perbaikan) atau dari ukuran setorannya. Ukuran yang belum dipotong memakai tanggal terbaru dari PO dibuat, PO diubah, atau persiapan bahan.

- Versi **1.5.73**, rakitan `20261104-stok-macet-1573`, dari `main` `4e9898f`. Build, pemeriksaan hasil build, dan **1.647 tes lulus** (5 tes baru).
- Server terpasang pada deployment yang sama, **Versi 88**, **4 November 2026 pukul 12.16 WIB**; bootstrap menjawab HTTP 200 dan `appVersion: 1.5.73`. Kode/Maintenance tetap. Sidik Core/Index di editor cocok dengan hasil build setelah dimuat ulang. Proyek Apps Script kini terbuka di akun Google urutan kedua (`/u/1/`).

## Rilis 1.5.72 — Model offline keluar dari HPP, foto kelompok

- Seri `OFFLINE` tidak lagi muncul di daftar HPP maupun Unduh ringkasan, juga saat Tampilkan aktif. Datanya tetap ada; aturan yang sama sudah dipakai pemilih anggota kelompok. Model offline yang sudah menjadi anggota kelompok tetap ikut kelompoknya.
- Baris kelompok tanpa foto PO kini memakai foto produk anggotanya.

- Versi **1.5.72**, rakitan `20261101-hpp-offline-1572`, dari `main` `f0750ab`. Build, pemeriksaan hasil build, dan **1.642 tes lulus** (4 tes baru).
- Server terpasang pada deployment yang sama, **Versi 87**, **1 November 2026 pukul 18.27 WIB**; bootstrap menjawab HTTP 200 dan `appVersion: 1.5.72`. Kode/Maintenance tetap. Sidik Core/Index di editor cocok dengan hasil build setelah dimuat ulang.

## Rilis 1.5.71 — Angka kain sementara dari potong lama

- Model atau kelompok yang belum punya angka kain menawarkan angka sementara dari hasil potong lamanya sendiri, termasuk PO lama dan arsip. Formulir menulis angka dan sumbernya; tombol **Pakai angka ini** memasukkannya ke Kain / pcs, lalu owner mengisi potong dan jahit dan menyimpan. Tanpa tombol itu tidak ada yang terisi, dan data XL lengkap tetap mengalahkan angka ini.
- Baris potong lama dibaca hati-hati: baris ikut pcs bila melanjutkan potongan (`lanjut`), bila kainnya berberat, atau bila hanya menyebut kain yang berberat di baris lain PO yang sama dan tidak punya rol sendiri. Baris lain tidak ikut pcs: tanpa nama kain, punya rol tanpa berat, atau menyebut kain lain. Ejaan Drayfit, Squba, dan Htam dicocokkan ke nama pembelian. Kain yang harga atau satuannya belum ada disebut namanya di formulir.
- Kelompok yang salah satu anggotanya punya data kain XL, walau masih ditahan, tidak diberi tawaran angka.
- Model yang sudah punya data potong tetapi kain XL belum terpisah kini menulis "Rata-rata semua ukuran" dan menjelaskan pilihannya, bukan "Belum ada data XL lengkap".

- Versi **1.5.71**, rakitan `20261101-kain-riwayat-1571`, dari `main` `b6d5bd5`. Build, pemeriksaan hasil build, dan **1.638 tes lulus** (37 tes baru). Selain tawaran dan angka pratinjau kelompok, hasil HPP sama persis dengan 1.5.70 pada 12.000 kasus acak. Alur tombol dicoba di browser dengan kode server asli di atas data contoh.
- Server terpasang pada deployment yang sama, **Versi 86**, **1 November 2026 pukul 17.41 WIB**; bootstrap menjawab HTTP 200 dan `appVersion: 1.5.71`. Kode/Maintenance tetap. Sidik Core/Index di editor cocok dengan hasil build setelah dimuat ulang.

## Rilis 1.5.70 — Isi manual kain dan potong, daftar kain untuk admin

- Model atau kelompok yang belum punya data XL lengkap boleh dibiarkan kosong, atau diisi Kain / pcs dan Potong / pcs dari catatan offline. Begitu data XL lengkap, HPP otomatis memakai data; isian manual tetap tersimpan tetapi tidak dipakai. Tiap biaya menulis asalnya: Dari data XL, Isi manual, atau Perkiraan.
- Layar HPP menampilkan satu baris per kain: nama, jumlah rol, kg × harga, dan total, lalu dibagi pcs XL. Model yang bahannya sudah disiapkan tetapi belum dipotong menulis "Bahan sudah disiapkan". Rincian tiap rol tetap ada di bagian lipatan.
- Tahanan riwayat tetap berlaku selama sebagian biaya masih berasal dari catatan yang ditahan; catatan PO arsip tidak menahan isian manual. Di kelompok, anggota yang kain XL-nya lengkap mengalahkan isian manual walau tarif potongnya kosong. Unduhan ringkasan menulis asal kain dan potong.

- Versi **1.5.70**, rakitan `20261101-hpp-manual-1570`, dari `main` `ed0cb37`. Build, pemeriksaan hasil build, dan **1.601 tes lulus** (18 tes baru). Tanpa isian manual hasilnya sama persis dengan 1.5.69 pada 6.000 kasus acak. Alur dua kain, isi manual, dan perpindahan otomatis ke data dicoba di browser dengan kode server asli di atas data contoh.
- Server terpasang pada deployment yang sama, **Versi 85**, **1 November 2026 pukul 14.48 WIB**; bootstrap menjawab HTTP 200 dan `appVersion: 1.5.70`. Kode/Maintenance tetap. Sidik Core/Index di editor cocok dengan hasil build setelah dimuat ulang.

## Rilis 1.5.69 — Kain per ukuran terbaca dari persiapan bahan

- Kolom Ukuran tiap rol sekarang ada di semua jalur persiapan: Siapkan bahan potong, Tambah kain, PO baru, dan catat potong langsung oleh owner. Rol yang masih "semua" pada PO berukuran banyak diingatkan sekali sebelum disimpan. Ringkasan persiapan menghitung rol yang belum dibagi, dan detail PO menampilkan "Kain per ukuran" dari semua persiapan.
- Bila semua rol sebuah PO berukuran, HPP menjumlahkan rol XL dari semua persiapan, masing-masing dengan bahan dan harganya sendiri, siapa pun yang mencatat hasil XL-nya. Sebelumnya satu persiapan bisa terbaca sebagai seluruh kain XL dan tetap ditandai lengkap.
- Rol XL di persiapan tanpa hasil XL tidak lagi menghasilkan acuan sebagian. Bila ada rol yang belum berukuran, owner memilih lewat "Tentukan kain XL". Pilihan ini juga terbuka pada PO yang rolnya sudah berukuran, karena ukuran pada persiapan yang sudah dipakai tidak bisa diubah, dan pilihan owner mengalahkan pembacaan otomatis untuk PO itu. Bila kainnya tidak bisa dihitung maupun dipilih, HPP menuliskan sebabnya.
- Rol bertanda XL pada catatan lengkap menggantikan XL lama hanya bila XL lama itu benar-benar tidak punya data kain. XL lama yang punya kain tetap dihitung bersama dan peringatannya tetap menahan. PO batal, PO arsip, dan PO yang masih ditinjau tidak menjadi sumber acuan.

- Versi **1.5.69**, rakitan `20261101-kain-per-ukuran-1569`, dari `main` `2f1d90e`. Build, pemeriksaan hasil build, dan **1.583 tes lulus** (36 tes baru). Dua putaran pemeriksaan independen dengan data contoh menemukan cacat pada rancangan awal; yang terkonfirmasi sudah diperbaiki sebelum pemasangan.
- Server terpasang pada deployment yang sama, **Versi 84**, **1 November 2026 pukul 13.44 WIB**; bootstrap menjawab HTTP 200 dan `appVersion: 1.5.69`. Kode/Maintenance tetap. Sidik Core/Index di editor cocok dengan hasil build setelah dimuat ulang.

## Rilis 1.5.68 — Kain acuan XL dari PO dengan rol campuran

- PO yang hasil XL-nya memakai rol bersama ukuran lain, atau tersebar di dua persiapan, sekarang bisa memakai "Tentukan kain XL": owner memilih rol yang benar-benar dipakai XL, lalu HPP menghitung kain dan potong hanya untuk pcs XL. Sebelum dipilih tidak ada angka yang berubah. Pilihan ini hanya pengaturan HPP; hasil potong, stok, upah, dan pembayaran tidak berubah, dan pilihan dapat dihapus.
- Pilihan owner menggantikan hasil XL lama yang tidak punya rincian bahan, dan PO arsip di model yang sama tidak lagi menahan acuan dari PO lain. Riwayat lamanya tetap tersimpan dan disebut di catatan acuan. Bila hasil potong atau rol PO berubah, pilihan gugur dan HPP meminta pilihan baru.
- Anggota kelompok yang belum pernah di-PO tidak lagi menahan ongkos jahit otomatis kelompok. Anggota yang sudah berproduksi dengan tarif kosong, atau riwayat jahit rusak, tetap menahan.

- Versi **1.5.68**, rakitan `20261101-hpp-xl-rol-1568`, dari `main` `ad3bf4e`. Build, pemeriksaan hasil build, dan **1.547 tes lulus** (11 tes baru).
- Server terpasang pada deployment yang sama, **Versi 83**, **1 November 2026 pukul 11.27 WIB**; bootstrap menjawab HTTP 200 dan `appVersion: 1.5.68`. Kode/Maintenance tetap. Sidik Core/Index di editor cocok dengan hasil build setelah dimuat ulang.

## Rilis 1.5.67 — Penugasan pindah, tarif potong nol, dan riwayat impor di HPP

- Penugasan impor yang dipindah atau diisi ulang tidak lagi terhitung dua kali. Snapshot lama hanya dihitung sebanyak penugasan yang masih hidup di tabel, per maklon, dan hanya bila PO impor itu sudah punya slip baru. Pcs yang benar-benar baru tetap ditambahkan. Tarif rata-rata dan pembagi "÷ pcs" sekarang mengikuti jumlah penugasan yang sebenarnya.
- Tarif potong 0 pada hasil potong dibaca sebagai belum diisi, sama seperti tarif jahit, sehingga model ditahan sampai harga potong diisi lewat Atur harga dan HPP tidak terlalu rendah tanpa peringatan.
- Slip hitung yang seluruhnya reject (total 0, ada reject, identitas dan nomor slip sah) tidak lagi dianggap rusak dan tidak menahan tarif PO/maklon. Slip seperti ini tidak memberi tarif. Slip kosong, ganda, atau tanpa nomor tetap menahan perhitungan.
- Baris `asal=lama` hanya disembunyikan bila snapshot model itu sendiri memuat riwayatnya. PO impor yang diganti nama atau baris katalog tanpa riwayat tetap terlihat dengan peringatan sumber, bukan "Belum ada hasil potong".

- Versi **1.5.67**, rakitan `20261031-hpp-celah-1567`, cabang `rilis-1-5-67` dari `main` `4fff951`. Build, pemeriksaan hasil build, dan **1.536 tes lulus** (24 tes baru). Perbaikan diperiksa pemeriksa independen dengan data contoh; rancangan pertama yang memasukkan baris lama ke hitungan dibatalkan karena menggandakan jahit kelompok dan menghidupkan potongan yang sudah dibatalkan. Baris `asal=lama` tetap di luar hitungan; hanya pesannya yang dibetulkan.
- Server terpasang pada deployment yang sama, **Versi 82**, **31 Oktober 2026 pukul 22.17 WIB**. Kode/Core/Index cocok penuh dengan `main` sebelum pemasangan; Core/Index cocok dengan hasil build setelah dimuat ulang; Kode/Maintenance tetap. Bootstrap menjawab HTTP 200, `ok: true`, `appVersion: 1.5.67`, `needSetup: false`. Pemeriksaan baca sesudah pasang: 174 model, 20 kelompok, 28 HPP, 8 biaya diperiksa, tanda tarif jahit sama dengan sebelumnya; BDU Combatshirt Hijau-Malvinas 757 → 541 pcs dan Polo Ziper Pendek Maroon 249 → 165 pcs dengan tarif per pcs tetap. Tidak mengubah data produksi, stok, upah, pembayaran, atau pengaturan usaha.
- Batas yang diketahui: bila catatan lama memuat penugasan yang tidak pernah masuk tabel Produksi, atau siklus diarsipkan sesudah catatan dibekukan, pcs lama itu ikut terbuang saat PO punya slip baru. Tidak ada tanda kasus ini pada pemeriksaan sesudah pasang.

## Rilis 1.5.66 — Acuan potong dan ongkos jahit HPP

- Baris katalog impor yang belum memiliki riwayat potong tidak lagi membuat hasil potong lengkap dari Produksi terlihat belum tersedia. Catatan yang rusak atau belum memiliki bahan tetap meminta pemeriksaan; acuan XL tetap diperlukan untuk rekomendasi harga.
- Ongkos jahit otomatis menganggap tarif kosong/nol sebagai belum diketahui. Tarif dapat mengikuti penugasan atau slip hitung yang sudah diterima dan diproses bila seluruh tarif positif pada PO dan maklon yang sama seragam. Slip harus mempunyai identitas, jumlah ukuran, dan bukti proses yang sah; tarif konflik atau slip rusak/duplikat tetap menahan perhitungan. Jumlah hasil hitung tidak ditambahkan ke pembagi penugasan. Penugasan dengan tarif positif berbeda tetap dirata-ratakan menurut jumlah pcs; biaya manual nol tetap diperbolehkan.
- Mode otomatis menampilkan rupiah yang mudah dibaca, sumber tarif, dan dasar rata-ratanya. Pembulatan hanya untuk tampilan; hitungan memakai nilai tepat. Isian manual muncul ketika mode manual dipilih, dan draf tidak hilang saat berpindah mode.
- Versi **1.5.66**, rakitan `20261031-hpp-cut-sewing-1566`, cabang `codex/hpp-cut-sewing-sync` dari `main` `cd44a96`. Build, pemeriksaan hasil build, dan **1.512 tes lulus**; alur otomatis/manual diuji di browser dengan data contoh. Perubahan tarif/status slip juga diuji terhadap cache HPP. Pemeriksaan baca langsung di aplikasi memastikan hasil potong terbaca dan tarif otomatis mengikuti slip. Tidak mengubah data produksi, stok, upah, pembayaran, atau pengaturan usaha.
- Server sudah terpasang pada deployment yang sama, **Versi 81**, **31 Oktober 2026 pukul 19.14 WIB**. Seluruh Kode/Core/Index cocok dengan `main` sebelum pemasangan awal; penyempurnaan tarif slip cocok dengan salinan Versi 80 sebelum ditulis dan dengan hasil build setelah dimuat ulang. Kode/Maintenance tetap. Bootstrap **19.15 WIB** menjawab HTTP 200, `ok: true`, `appVersion: 1.5.66`, `needSetup: false`. Peluncuran tampilan melalui [PR #98](https://github.com/soldierapparelid/produksi/pull/98). Rincian pemasangan ada di `CATATAN-KERJA-BERSAMA.md`.

## Rilis 1.5.65 — Hingga 100 kelompok HPP

- Batas jumlah kelompok HPP naik dari 20 menjadi 100 pada penyimpanan dan pembacaan. Kelompok ke-21 sampai ke-100 tetap tampil setelah dimuat ulang.
- Edit dan bubarkan kelompok tetap tersedia saat jumlah kelompok mencapai batas. Pengamanan revisi, hak owner, serta kapasitas data tetap berlaku.
- Rilis ini tidak mengubah anggota, acuan biaya, maupun data produksi yang sudah tersimpan.

## Pembaruan tampilan 31 Oktober 2026 — Buka kelompok HPP setelah data siap

- Tombol kelompok dan acuan XL menunggu pemuatan HPP yang sedang berjalan, lalu membuka formulir pilihan sekali setelah data terbaru siap. Klik berulang memakai permintaan yang sama.
- Pergantian akun, halaman, atau dialog membatalkan pembukaan tertunda. Pemeriksaan revisi saat menyimpan tetap berlaku; tidak ada penyimpanan otomatis.
- Respons dengan versi tidak sah ditolak. Respons sah dapat memulihkan cache lama yang metadatanya rusak, tanpa mengganti data dengan versi lebih rendah.
- Pembaruan tampilan saja, versi tetap **1.5.64**, rakitan `20261031-hpp-refresh-ready-1564`. Tidak mengubah perhitungan HPP maupun data produksi.

## Rilis 1.5.63 — Acuan XL, kecepatan HPP, dan retur admin

- **Cukup satu anggota dengan acuan XL lengkap** untuk HPP kelompok. Anggota lain mengikuti acuan yang sama tanpa menunggu seluruh model dipotong. Bila ada beberapa acuan lengkap, rata-rata memakai total biaya dibagi total hasil XL acuan tersebut. Data yang belum lengkap tidak menurunkan rata-rata dan tetap diberi keterangan.
- Untuk catatan lama yang menggabungkan kain beberapa ukuran, owner dapat memilih **Tentukan kain XL** pada model atau anggota kelompok. Pilih rol yang benar-benar dipakai untuk XL dan centang konfirmasi; aplikasi tidak memilihkannya otomatis. Pilihan hanya menjadi acuan HPP, tanpa mengubah stok, hasil potong, atau upah. Perubahan catatan sumber meminta pemeriksaan ulang.
- Pembacaan HPP mengumpulkan kebutuhan data sekaligus dan melewati perhitungan pembelian yang tidak diperlukan. Setelah menyimpan, halaman terbaru ikut dikirim dalam jawaban yang sama. Pada pengujian cache, jumlah pembacaan turun dari 26 menjadi paling banyak 4; ini pengukuran panggilan data, bukan janji durasi jaringan.
- **Retur paket** dapat dipakai owner dan admin. Tiga tindakan utama: **Terima paket**, **Impor Shopee / TikTok**, dan **Laporan belum kembali**. Cari/scan resi atau nomor pesanan, pilih paket, isi kondisi dan jumlah fisik, lalu unggah bukti langsung di formulir penerimaan. Rincian klaim dibuka bila perlu; akun pekerja produksi tetap tidak mendapat akses retur.
- Data retur yang baru dimuat dipakai kembali selama 30 detik, dengan **Muat ulang** bila diperlukan. Isian dikunci selama unggah; jawaban lama dari sesi lain atau modal yang sudah ditutup tidak menimpa tampilan aktif.
- Versi **1.5.63**, rakitan `20261030-hpp-retur-1563`, cabang `codex/hpp-acuan-xl-siap` dari `main` `107c8a9`. Build, pemeriksaan hasil build, dan **1.465 tes lulus**. Server dipasang pada deployment **Versi 77**, **30 Oktober 2026 pukul 22.25 WIB**; seluruh sumber tersimpan cocok setelah muat ulang, termasuk penjagaan sesi unggah terakhir. Bootstrap **22.26 WIB** mengonfirmasi HTTP 200, `ok: true`, `appVersion: 1.5.63`, `needSetup: false`. **Peluncuran tampilan GitHub Pages melalui [PR #93](https://github.com/soldierapparelid/produksi/pull/93) atas izin pemilik.** Pemilihan kain XL pada data asli belum dilakukan dan menunggu konfirmasi pemilik. Rincian pemasangan ada di `CATATAN-KERJA-BERSAMA.md`.

## Rilis 1.5.62 — Kelompok HPP

- Di **HPP produk → Kelompok baru**, owner memilih minimal dua model dengan bahan, pola, sablon, dan ongkos yang setara. Warna atau motif berbeda dapat memakai satu kelompok; bahan tebal atau pengerjaan berbeda dipilih terpisah.
- Kelompok tampil satu baris. **Atur anggota** menampilkan model yang mengikuti acuan. Kain dan potong memakai **total biaya acuan XL ÷ total hasil XL** dari anggota dengan acuan XL tercatat, lalu berlaku untuk semua anggota dan ukuran. Model tanpa acuan XL mengikuti kelompok; hasil ukuran lain tidak dicampurkan ke rata-rata XL.
- Ongkos jahit, biaya lain, dan margin disimpan sekali melalui **Simpan biaya bersama**. Acuan yang belum lengkap tetap ditandai perkiraan. Mengubah anggota meminta pemeriksaan biaya ulang. Admin dapat membaca kelompok; perubahan kelompok dan biaya bersama khusus owner.
- Pencarian nama anggota menemukan kelompoknya. **Unduh ringkasan** Excel/PNG mengikuti pengelompokan dan memuat nama anggota, tanpa menggandakan model.
- **Bubarkan kelompok** mengembalikan tampilan dan pengaturan biaya individual yang tetap tersimpan. Pengelompokan tidak mengubah PO, stok, hasil potong, upah, atau pembayaran.
- Versi **1.5.62**, rakitan `20261030-kelompok-hpp-1562`. Server sudah dipasang ke deployment **Versi 75** pada **30 Oktober 2026 pukul 20.29 WIB**; sumber tersimpan dan jawaban server versi 1.5.62 sudah diverifikasi. Peluncuran tampilan melalui [PR #92](https://github.com/soldierapparelid/produksi/pull/92) atas izin pemilik. Build dan **1.424 tes lulus**. Rincian pemasangan ada di `CATATAN-KERJA-BERSAMA.md`.

## Pembaruan tampilan 30 Oktober 2026 — Invoice DP dan pelunasan

- Buka **Nota penjualan → pilih nota → Invoice DP**, isi nominal uang muka dan tanggal, lalu **Cetak / Simpan PDF**. Pilih kertas A4 atau Simpan sebagai PDF pada dialog cetak.
- **Invoice pelunasan** pada nota yang sama otomatis memakai seluruh sisa tagihan terbaru. Nominalnya tidak dapat diubah; tanggal dan catatan khusus tetap dapat diisi.
- Dokumen menampilkan **TAGIHAN DP** atau **TAGIHAN PELUNASAN**, nominal yang ditagihkan, pelanggan, referensi nota, dan rincian barang/ukuran tanpa harga. Total pesanan, harga satuan, riwayat pembayaran, dan catatan nota asli tidak disertakan. Catatan tagihan diisi terpisah bila diperlukan.
- Nominal DP wajib berupa rupiah bulat positif dan tidak melebihi sisa tagihan. Pelunasan harus sama persis dengan sisa tagihan. Nota lunas, dibatalkan, atau perlu diperiksa tidak dapat membuat tagihan baru. Perubahan sesi atau data meminta pengguna membuka ulang formulir.
- Mencetak hanya membuat dokumen tagihan: tidak menambah pembayaran atau mengubah total nota. Setelah uang masuk, gunakan **Tambah DP / pembayaran** atau **Lunasi sisa**. Tanda **LUNAS** pada nota dan invoice lengkap mengikuti pembayaran yang benar-benar dicatat.
- Versi tetap **1.5.61**, rakitan `20261030-invoice-dp-pelunasan-1561`; tidak memerlukan pemasangan server Apps Script.

## Pembaruan tampilan 29 Oktober 2026 — Unduh ringkasan HPP

- Di **HPP produk**, pilih **Unduh ringkasan** untuk mengunduh **Excel (.xlsx)** atau **PNG**. Ringkasan mengikuti pencarian dan pilihan menampilkan model arsip; Excel memuat seluruh hasil yang cocok, termasuk yang belum terlihat karena batas 50 baris.
- Berkas memuat nama model, series, ukuran, kain/potong/jahit/biaya lain per pcs, total HPP, status pemeriksaan, acuan ukuran, hasil acuan, dan catatan. Nilai belum lengkap tetap kosong di Excel atau berlabel di PNG; angka nol yang sah tetap nol, dan perkiraan diberi tanda.
- PNG memakai dua kolom, maksimal enam model per gambar, dengan tombol halaman. Excel menyimpan seluruh rincian dalam satu berkas, header tetap terlihat saat menggulir dan kolom dapat disaring.
- Hanya perubahan tampilan: versi tetap **1.5.61**, rakitan `20261029-ringkasan-hpp-1561`. Tidak perlu memasang server Apps Script.

## Rilis 1.5.61 - Pulihkan ukuran riwayat yang tertinggal

- Owner dapat menambahkan ukuran yang belum tercatat pada PO lama aktif melalui **Tambahkan ukuran yang tertinggal**. Catat ukuran, jumlah awal, penjahit, dan alasan; barang masuk antrean **Hitung fisik**.
- Bukti lama tetap tersimpan. Koreksi membuat riwayat pembuka terpisah tanpa mengarang tanggal produksi, pemakaian kain, atau upah. Hasil bagus, reject, dan QC menunggu pemeriksaan.
- Penyimpanan dapat dilanjutkan setelah koneksi terputus tanpa menggandakan catatan. Hitung bertahap dan pembatalan hitungan menjaga sisa yang belum dihitung.
- Acuan HPP yang sudah lengkap tetap memakai produksi dengan biaya diketahui; riwayat pembuka tanpa biaya tidak menurunkan rata-rata.

## Rilis 1.5.60 - Retur paket (owner)

- Menu baru Lainnya > Admin > **Retur paket**, khusus owner. Dipindahkan dari paket "Soldier Retur" (24 Okt 2026) ke aplikasi ini, memakai login PIN dan Google Sheet yang sama; fitur lain tidak berubah.
- Impor ekspor pesanan TikTok Shop (CSV) dan Shopee (Excel .xlsx, pilih lembar), pemetaan kolom, pratinjau kandidat retur. File dibaca di perangkat; yang dikirim hanya kolom operasional paket yang dipilih (nama, telepon, alamat pembeli tidak disimpan). ID panjang tetap teks; impor ulang tidak menggandakan paket dan tidak menimpa penerimaan/bukti (`importRetur`, kunci impor per tahap 200 paket).
- Status operasional: perlu dicek, dalam perjalanan, diterima baik/rusak/kurang, diduga hilang, hilang, tanpa retur fisik, selesai. Status diterima wajib tanggal, penerima, jumlah, dan minimal satu bukti (`saveRetur`, versi per paket).
- Paket tanpa resi (`catatReturTanpaResi`) dan pencocokan manual ke pesanan (`cocokkanRetur`): bukti dan kronologi ikut pindah, catatan asal diarsipkan.
- Bukti JPG/PNG/WebP/MP4/PDF maks. 20 MB (`unggahReturBukti`) disimpan di Google Drive pemilik, folder "Soldier Retur - Bukti", satu sub-folder per paket; foto di atas 4 MB dikecilkan di perangkat. Lihat bukti lewat `getReturBukti`. Folder Drive paket dapat diunduh sekaligus (ZIP) dari Google Drive.
- Laporan cetak A4 / Simpan PDF untuk paket terpilih (data, bukti foto, kronologi) dan ekspor CSV daftar yang tampil.
- Tab Sheet baru: ReturKasus, ReturImpor, ReturEvent, ReturBukti (ikut cadangan owner, tidak bisa dihapus lewat hapus catatan umum).
- Pemasangan server pertama kali meminta izin Google Drive: jalankan `siapkanFolderRetur` sekali dari editor Apps Script sebelum memasang versi baru.

## Rilis 1.5.59 - Riwayat cetak cepat dan cetak pilihan

- Riwayat cetak menampilkan foto barang dan centang pilihan. Pilih beberapa PO atau **Pilih semua**, lalu cetak daftar potong atau kartu jalan per ukuran dalam satu pratinjau A4.
- Menu langsung terbuka. Riwayat yang baru dimuat digunakan kembali selama satu menit; tombol **Muat ulang** tersedia untuk mengambil perubahan dari perangkat lain. Pembacaan server memakai cache yang diperbarui sesuai versi data.
- Foto dimuat bersama sebelum pratinjau dibuka, termasuk ketika mencetak ulang riwayat. Rincian cetakan lama tetap mengikuti data saat dicetak.
- Bila hasil sudah dicetak tetapi belum ditandai, centang PO pada **Belum dicetak** lalu tekan **Sudah dicetak · pindahkan**. Penyimpanan ulang tidak menggandakan riwayat. Menutup atau membatalkan dialog cetak tidak dianggap sudah mencetak.
- Riwayat versi sebelumnya tetap dikenali. Pembaruan tidak mengubah stok atau produksi. Pasang **Core.gs** dan **Index.html** bersama.
## Rilis 1.5.58 - Riwayat cetak, kartu per ukuran, dan gambar supplier

- Gambar invoice supplier menyusun model dalam dua kolom agar lebih ringkas. Rincian varian, tanggal penerimaan, pembayaran, dan tanda lunas tetap tersedia.
- Tombol **Cetak A4 / PDF** membuka dokumen putih untuk kertas A4. Invoice panjang dapat berlanjut ke halaman berikutnya tanpa menghilangkan rincian.
- Daftar potong memiliki **Belum dicetak** dan **Riwayat cetak** yang tersimpan lintas perangkat. Setelah hasilnya tercetak, tekan **Sudah dicetak** di pratinjau; menutup atau membatalkan dialog cetak tidak memindahkan PO. Riwayat menyimpan rincian saat dicetak dan dapat dicetak ulang meski PO sudah diarsipkan.
- Perubahan bahan atau ukuran PO memunculkan pekerjaan baru di daftar cetak. Catatan cetak tidak mengubah stok, hasil potong, penugasan jahit, atau QC.
- Kartu jalan dibuat per barang dan per ukuran, empat kartu per A4, dengan kolom penjahit tersendiri. Tulisan dan garis dibuat lebih hitam dan tebal; bahan yang belum dialokasikan per ukuran ditandai sebagai bahan bersama PO.
- Gambar dan cetakan memakai data invoice yang sama. Perubahan sesi atau invoice harus dimuat ulang sebelum mencetak. Pasang **Core.gs** dan **Index.html** bersama.

## Rilis 1.5.57 - Acuan XL dan penyimpanan biaya HPP

- HPP membaca pembagian rol per ukuran dari persiapan yang cocok dengan hasil potong, termasuk hasil bertahap yang dapat ditelusuri. Biaya kain ukuran XL menjadi acuan untuk ukuran lainnya; kain campuran tanpa pembagian tetap ditandai sementara.
- Pengaturan biaya yang tersimpan dibedakan dari kesiapan acuan XL. Biaya lain dan margin dapat disimpan sambil melengkapi acuan produksi; rekomendasi harga menunggu biaya yang lengkap.
- Kesalahan simulasi satu marketplace tidak menghalangi penyimpanan biaya model. Pasang **Core.gs** dan **Index.html** bersama.

## Rilis 1.5.56 - Kain sejenis dalam satu kartu PO

- Tambahan kain dari tanggal berbeda tampil dalam satu kartu per jenis bahan dan satuan, lengkap dengan total, jumlah rol, dan rincian ukuran. Bahan berbeda tetap terpisah.
- Jumlah siap dipotong dan yang sudah terpakai dibedakan. Riwayat tanggal dan perubahan bahan berada di bagian terlipat, memakai catatan asal yang sama.
- Jika ada beberapa persiapan, **Catat potong** meminta pengguna memilih bagian kain yang dipotong. Aplikasi tidak lagi langsung memilih persiapan pertama.
- Penggabungan tampilan tidak mengubah cadangan, pemakaian stok, atau hasil produksi. Pasang **Core.gs** dan **Index.html** bersama.

## Rilis 1.5.55 - Hapus stok salah dan rol yard

- Owner dapat memakai **Hapus stok** pada satu jenis bahan, satu rol, atau saldo tanpa rincian rol. Pratinjau menyebutkan jumlah yang akan dikurangi sebelum dikonfirmasi. Saldo bahan lain tetap; pembelian dan pemakaian sebelumnya tersimpan.
- Hapus stok berbeda dari **Hapus rincian saja**: hapus rincian mengembalikan rol ke saldo tanpa rincian, sedangkan hapus stok mengurangi saldo fisiknya. Setelah stok salah dihapus, catat kembali bahan yang benar lewat Pembelian.
- Kain kilogram, yard, dan meter dapat dicatat per rol sesuai jumlah sebenarnya. Contoh dua rol masing-masing 100 yard tampil sebagai dua rol dengan total 200 yard dan dapat dipilih untuk PO.
- Stok yard lama tetap utuh. Isi panjang tiap rol lewat **Rinci rol** untuk membuat rincian yang dapat dipilih; aplikasi tidak membagi saldo lama secara perkiraan.
- Cadangan PO dan perubahan dari perangkat lain diperiksa sebelum penghapusan. Pengiriman ulang tidak menggandakan pengurangan stok. Pasang **Core.gs** dan **Index.html** bersama.

## Rilis 1.5.54 - Bahan yard untuk PO

- Memilih bahan yard pada persiapan PO langsung menampilkan jumlah dan stok tersedia, tanpa perlu mencari rol atau beralih ke pilihan saldo lama.
- Bahan yard dapat disiapkan sendiri atau bersama rol kain kg. Ringkasan mempertahankan satuan masing-masing bahan.
- Kain sejenis pada PO yang sama tampil sebagai satu total, dengan jumlah terpakai dan siap dipotong. Tanggal, rol, dan persiapan asal tetap tersimpan di rinciannya.
- Bahan dicadangkan saat persiapan disimpan dan terpakai sekali saat hasil potong dicatat. Sisa stok, perubahan dari perangkat lain, dan penyimpanan ulang tetap diperiksa.
- Pasang **Core.gs** dan **Index.html** bersama. Pembaruan tidak mengubah jumlah stok usaha.

## Rilis 1.5.53 - Tambah kain saat potong sebagian

- PO yang baru dipotong sebagian menampilkan ukuran yang sudah dan belum dipotong, dengan tombol **Tambah kain** di bagian yang sama.
- Kain tambahan memakai persiapan baru dari stok. Catatan bahan dan hasil sebelumnya tetap tersimpan; lanjutan dengan kain lama tidak mengurangi stok lagi.
- Rincian rol dan bahan yang sudah digunakan diringkas dalam bagian yang dapat dibuka. Pengaturan ukuran dan bantuan dipindahkan dari tindakan utama.
- Pasang **Core.gs** dan **Index.html** bersama.

## Rilis 1.5.52 - Tambah kain pada PO aktif

- Owner dapat memilih **Tambah kain** pada rincian PO yang sudah memiliki bahan atau hasil potong. Pilih rol atau saldo bahan yang tersedia, lalu simpan sebagai persiapan potong baru pada PO yang sama.
- Persiapan yang masih siap dipotong tampil lebih dahulu. Riwayat bahan dan hasil potong sebelumnya tetap tersimpan; **Ubah bahan** hanya mengubah persiapan yang belum dipakai.
- Bahan tambahan dicadangkan dari stok dan baru tercatat terpakai saat hasil potong disimpan. Perubahan stok dari perangkat lain diperiksa kembali; pengiriman ulang tidak menggandakan pemakaian.
- Ukuran yang sudah masuk QC tidak ditawarkan untuk potongan tambahan pada siklus yang sama. Pasang **Core.gs** dan **Index.html** bersama.

## Rilis 1.5.51 - Rincian ukuran pada nota dan struk

- Nota penjualan dapat mencatat jumlah setiap ukuran per barang, misalnya M 10 pcs, L 12 pcs, dan XL 10 pcs. Jumlah barang dihitung dari rincian tersebut.
- Rincian yang sama tampil pada detail nota, invoice A4/PDF, serta struk thermal 58 mm dan 80 mm. Harga, diskon, pembayaran, dan status lunas tetap mengikuti nota.
- Nota lama yang hanya berisi rentang ukuran tetap utuh. Lengkapi pembagian ukuran lewat **Edit nota → Rincian jumlah per ukuran**; aplikasi tidak menebak pembagiannya.
- Pasang **Core.gs** dan **Index.html** bersama. Isian lama dari perangkat lain tidak dapat menghapus rincian ukuran tanpa tindakan yang jelas.

## Rilis 1.5.50 - Hapus dari riwayat PO dan nota

- Owner dapat memakai **Hapus dari riwayat** untuk mengeluarkan PO atau nota yang tidak diperlukan dari daftar riwayat. Catatan masuk **Sampah** dan dapat dipulihkan dari sana.
- Menghapus dari riwayat mempertahankan jumlah, pembayaran, penerimaan, dan status sebelumnya. Invoice pembelian dapat dipindahkan sekaligus; pesanan aktif tidak ikut terhapus.
- Perubahan dari perangkat lain diperiksa sebelum simpan. Pengiriman ulang tidak menggandakan catatan; catatan dalam Sampah harus dipulihkan sebelum diedit.
- Pasang **Core.gs** dan **Index.html** bersama. Pembaruan aplikasi tidak menghapus catatan usaha secara otomatis.

## Rilis 1.5.49 - Pelunasan dan riwayat nota penjualan

- Nota penjualan menyediakan **Lunasi sisa** dan tetap menerima DP bertahap. Formulir menampilkan jumlah yang dilunasi sebelum disimpan.
- Tanda **LUNAS** tampil jelas pada rincian nota, invoice cetak/PDF, dan struk thermal. Status memakai jumlah pembayaran yang sah; data yang perlu diperiksa tidak ditandai lunas.
- Nota lunas otomatis masuk **Riwayat nota**. Koreksi pembayaran atau perubahan total yang menyisakan tagihan membuat nota kembali aktif; seluruh catatan pembayaran tetap tersimpan.
- Pasang **Core.gs** dan **Index.html** bersama. Pemasangan tidak menambahkan pembayaran pada nota usaha.

## Rilis 1.5.48 - Pelunasan dan riwayat invoice pembelian

- Invoice menampilkan **LUNAS** dengan jelas dan menyediakan **Lunasi sisa** untuk mengisi jumlah pelunasan. Tambah DP tetap mencatat jumlah pembayaran yang diisi pengguna; pembayaran tidak tersimpan sebelum menekan Simpan.
- Gambar supplier memuat status pembayaran dan riwayat tanggal, varian, serta jumlah barang yang diterima. Penerimaan yang dikoreksi tidak dihitung ulang; tanggal lama yang tidak tercatat tidak ditebak.
- Invoice yang lunas dan semua barangnya diterima lengkap otomatis tampil di **Riwayat PO**. Seluruh model tetap satu invoice. Koreksi pembayaran/penerimaan atau penambahan model membuat invoice kembali aktif bila masih ada kekurangan, tanpa menghapus riwayat atau menandainya batal.
- Pasang **Core.gs** dan **Index.html** bersama. Pemasangan tidak mencatat pembayaran atau penerimaan baru.

## Rilis 1.5.47 - Satu harga untuk satu jenis bahan

- **Koreksi harga** langsung membuka satu isian harga per jenis bahan dan satuan. Tidak perlu memilih atau mengedit rol satu per satu. Semua rol bahan yang sama, termasuk stok lama dan rol yang ditambahkan kemudian, mengikuti harga acuan ini untuk nilai stok dan HPP.
- Harga invoice asli dan koreksi sebelumnya tetap tersimpan sebagai riwayat. Harga per kg, meter, dan yard tidak dicampur. Pembelian berikutnya memakai harga bahan sebagai isian awal yang dapat dicocokkan dengan bon.
- Formulir memeriksa perubahan dari perangkat lain sebelum menyimpan. Pengiriman ulang isian yang sama tidak menggandakan koreksi, dan formulir rol dari versi lama tidak dapat menimpa harga jenis bahan.
- Acuan HPP tetap rata-rata hasil XL dan berlaku untuk seluruh ukuran model. Pasang **Core.gs** dan **Index.html** bersama.

## Rilis 1.5.46 - Koreksi harga bahan dan acuan HPP ukuran XL

- Owner dapat mengisi atau mengoreksi harga bahan dari kartu stok maupun **Cocokkan fisik → Koreksi harga**. Pilih pembelian atau rol, masukkan harga per kg/yard dan alasan. Harga sebelumnya tetap tercatat; jumlah stok, hasil potong, dan pembayaran tidak berubah.
- Harga koreksi memperbarui nilai stok serta acuan kain di HPP, termasuk rincian stok lama. Pembelian dan rincian rol yang sama tidak dihitung dua kali. Formulir lama dari perangkat lain ditolak dan pengiriman ulang tidak membuat koreksi ganda.
- HPP model memakai total biaya kain pada hasil XL yang dapat ditelusuri, dibagi total pcs XL; acuan per pcs ini berlaku juga untuk ukuran lain. Beberapa rol lengan dan badan dijumlahkan sekali. Potongan campuran tanpa pembagian kain per ukuran ditampilkan sebagai perkiraan sementara, bukan acuan XL terverifikasi.
- Rincian HPP menampilkan kiloan terpakai, hasil per ukuran, rol yang terhubung, serta hasil rata-rata per kg dan per rol penuh bila bukti pemakaiannya lengkap. Contoh: Rp88.000/kg × 25 kg ÷ 100 pcs XL = Rp22.000 biaya kain per pcs.
- Pasang **Core.gs** dan **Index.html** bersama. Harga usaha tidak diisi otomatis dari angka contoh.

## Rilis 1.5.45 - Hapus produk pembelian dan gabungkan PO pilihan owner

- Owner dapat memakai **Hapus produk** dari formulir produk pembelian. Produk disembunyikan dari katalog dan pilihan order baru; nama, foto, order, DP, dan riwayat penerimaannya tetap tersimpan. Formulir lama di perangkat lain tidak dapat menghidupkan kembali produk yang sudah dihapus.
- **Gabungkan PO** menggabungkan invoice aktif yang dipilih owner dari supplier yang sama. Pratinjau menampilkan jumlah, total, DP, dan sisa; invoice asal tetap tercatat. Invoice baru tidak otomatis masuk ke pesanan lama. Order yang sedang diarsipkan tidak ikut digabung.
- **Tambah model ke invoice ini** menambahkan model ke invoice tujuan secara eksplisit. Penggabungan memakai satu catatan riwayat, tanpa menulis ulang order, pembayaran, atau penerimaan. Perubahan dari perangkat lain diperiksa sebelum simpan; pengiriman ulang setelah koneksi putus tidak menggandakan catatan.
- Server dan tampilan harus diperbarui bersama (`Core.gs` dan `Index.html`).

## Rilis 1.5.44 - Batalkan hitungan (owner/admin)

- Hitung fisik yang salah dapat dibatalkan owner/admin lewat "Batalkan hitungan" (di baris setoran pada rincian PO dan di slip setoran). Aksi server `batalHitungSetor`: status kembali `diajukan` sehingga laporan penjahit muncul lagi di Hitung fisik; jumlah, nomor slip, harga dan tanggal tetap, tidak ada baris yang dihapus, catatan diberi keterangan siapa yang membatalkan. Ditolak bila sudah di-QC, sudah terikat pembayaran, berasal dari data lama, punya koreksi fisik, atau setoran dicatat langsung oleh QC/owner (untuk itu: Hapus slip lalu catat ulang).
- Tombol pada slip (Hitung & terima, Ubah harga, Batalkan hitungan, Hapus slip) kini di atas pratinjau slip.

### Rakitan 1544b - koreksi owner dari Riwayat PO (tampilan saja, server tidak berubah)

- Riwayat di rincian PO: owner/admin melihat tombol koreksi di setiap baris, termasuk penugasan jahit dan setoran (sebelumnya hanya dari dalam Slip). Baris yang terkunci diberi tanda "Dibayar" atau "Dari persiapan". Konfirmasi hapus menyebut akibatnya. Beranda > Catatan terbaru: "Batalkan hitungan" pada setoran yang bisa dibatalkan. Aturan hapus tetap dijaga server.

### Rakitan 1544c - pilih produk pembelian lewat gambar (tampilan saja, server tidak berubah)

- "Order produk baru": setiap model menampilkan kartu foto produk milik supplier yang dipilih (nama, model, warna); ketuk kartu untuk memilih. Nilainya tetap disimpan di pilihan produk yang sama, jadi harga bawaan dan penyimpanan tidak berubah. Produk tanpa foto tampil dengan inisial.

## Rilis 1.5.43 - invoice nota penjualan, struk thermal, edit/arsip/hapus nota, Hapus PO pembelian

- Nota penjualan: invoice A4 baru untuk pelanggan (logo, nomor, tanggal, pelanggan, tabel barang, subtotal/diskon/ongkir/total, sudah dibayar, sisa, riwayat pembayaran, tanda tangan). "Cetak invoice" memakai pratinjau cetak di perangkat; "Unduh PDF" dibuat server dari susunan yang sama (`coreNotaInvoiceHtml`), logo dikirim perangkat sebagai PNG kecil.
- "Struk thermal": struk sempit untuk kertas 58 mm atau 80 mm (`coreNotaStrukHtml`); tinggi halaman mengikuti panjang struknya.
- Nota buatan aplikasi ini boleh diedit walau sudah ada pembayaran (harga, jumlah, ukuran, barang, diskon, ongkir, pelanggan). Pembayaran tidak disentuh: total baru tidak boleh di bawah yang sudah dibayar dan tanggal nota tidak boleh sesudah pembayarannya. Isi sebelum diubah disimpan bersama notanya (`_notaChanges`, 12 perubahan terakhir). Nota dari data lama tetap terkunci.
- Arsip nota (aksi `arsipCommerceNota`, owner/admin): hanya menyembunyikan nota dari daftar aktif; status dan uangnya tidak berubah. "Hapus nota" (owner): nota dibatalkan, pembayaran yang masih berlaku ikut dikoreksi (`voidAll`), riwayat tetap ada; "Kembalikan nota" lewat `restoreCommerceRecord`. Daftar nota terbuka dengan "Nota aktif"; saringan baru "Arsip" dan "Dihapus / dibatalkan".
- Pembelian: tombol "Hapus PO" tampil langsung di rincian invoice (sebelumnya di dalam "Kelola PO"), alasannya sudah terisi "Salah input". Servernya tidak berubah: PO dipindah ke arsip, riwayat DP dan penerimaan tetap.

### Rakitan 1543b - invoice tanpa latar gelap (nomor versi tetap; server dan tampilan)

- Diperiksa di PDF server asli: pengubah PDF membuang warna latar, sehingga judul tabel dan baris TOTAL (huruf putih di atas latar gelap) tampak pucat. Invoice sekarang memakai huruf gelap dengan garis tebal, jadi sama jelasnya di PDF, di cetak browser, dan di layar.

### Rakitan 1543c - potong lanjutan untuk PO bawaan aplikasi lama (nomor versi tetap; server)

- PO bawaan aplikasi lama yang baru dipotong sebagian ukuran (misalnya M dulu) sekarang bisa dilanjutkan ukuran berikutnya lewat "Lanjut potong", sama seperti PO baru, asalkan potongan pertamanya memakai persiapan bahan yang dibuat di aplikasi ini. Bahannya tidak dihitung lagi. PO lama yang dipotong dari jatah bahan lama (satu ukuran per jatah) tetap menunggu bahan untuk ukuran lainnya.

### Rakitan 1543d - QC bertahap, Progres QC di Beranda, Kartu jalan PO (nomor versi tetap; server dan tampilan)

- QC bertahap: hasil QC boleh disimpan sebagian, baik sebagian ukuran maupun sebagian pcs dari satu ukuran pada satu slip hitung. Yang belum diperiksa tetap di Antrean QC dan bisa diisi nanti. Server menolak hanya bila hasil melebihi sisa hitungan (`prepareQC`, `simpanQCGabungan`); alur produksi menandai masalah hanya bila QC melebihi hitungannya. Upah jahit: pcs yang sudah diperiksa dihitung OK-nya, pcs yang belum diperiksa tetap dihitung penuh seperti sebelum QC.
- Beranda owner/admin: bagian "Progres QC", per PO berapa yang sudah QC dan berapa yang belum, dengan butir per ukuran ("beres" atau "60/100").
- Cetak: tombol "Kartu jalan PO" di lembar "Cetak daftar potong". Empat kartu memanjang per lembar A4; tiap kartu memuat gambar, nomor PO, ukuran, bahan, dan lima kotak isian (Potong, Jahit, Hitung, QC, Gudang) untuk tanggal, jumlah, dan paraf. Hanya tambahan: daftar potong tidak berubah dan tidak ada data yang ditulis.

### Rakitan 1543e - "Atur harga" untuk potongan (tampilan saja, server tidak berubah)

- "Atur harga" pada catatan potong (dari Perlu tindakan > Harga kosong atau Catatan terbaru) gagal dengan "Formulir belum memiliki versi data": `findSlip` tidak mengenal `'potong'` dan mencari di daftar slip upah, sehingga versi catatannya kosong. Sekarang catatan potong ditemukan; formulir harga tidak dibuka bila catatannya belum termuat.

### Rakitan 1543f - Hitung fisik ringkas untuk tukang QC (tampilan saja, server tidak berubah)

- Formulir "Hitung & terima" hanya berisi barang, penjahit, isian jumlah bagus per ukuran, reject (dilipat) dan tanggal. Kotak angka "Laporan ini / Sudah dihitung / Belum dilaporkan" dan "Rincian progres jahit" hanya untuk owner/admin, di dalam satu lipatan. Daftar Hitung fisik: "Jahitan belum lengkap" hanya untuk owner/admin.

## Rilis 1.5.42 - rol per ukuran, hubungan SKU tersimpan di server

- **Rol per ukuran.** Di "Siapkan bahan potong", tiap rol yang dicentang punya pilihan **Ukuran** (ukuran PO yang masih harus dipotong, atau "semua"). Ringkasannya menyebut jumlahnya ("6 rol · 142 kg · M 2 rol · L 1 rol · XL 3 rol"). Server menyimpannya pada `alokasiBahan` (`{stokId, qty, ukuran}`, `coreRollSelection`) dan mengirimnya di `rincianRol`. Di kartu dan formulir tukang potong kiloan rol dikelompokkan per ukuran ("Ukuran M · 2 rol"). Pembagian ini petunjuk untuk tukang: pemakaian stok tidak berubah, seluruh bahan persiapan tetap tercatat terpakai pada potongan pertama.
- **Hubungan SKU tersimpan di server.** Hubungan keluarga SKU BigSeller dengan barang, batas per barang, tanda "lagi laku" dan "sembunyikan" (layar Stok & PO ulang) disimpan di pengaturan `stokJualLink` lewat aksi baru `saveStokJualLink` (owner/admin; hanya dikirim ke owner/admin). Hubungan yang sudah dibuat di perangkat sebelum rilis ini dikirim otomatis saat layar itu dibuka. Angka stok BigSeller tetap di perangkat: unggah ulang file ekspor di perangkat lain.
- Rilis ini mengubah server: pasang `Core.gs` dan `Index.html` di Apps Script, lalu Merge.

### Rakitan 1542b - layar tukang potong lebih ringkas (tampilan saja, server tidak berubah)

- Kartu tukang potong menulis ukuran yang harus dipotong sebagai butir oranye ("Harus dipotong M L XL") pada kartu siap, lanjutan dan menunggu bahan; butir kiloan lebih kecil dan berjajar tanpa satuan di tiap butir, rol per ukuran satu baris per ukuran dengan butir ukurannya di depan, baris "Total N rol" hanya bila bahannya lebih dari satu atau rolnya tidak dirinci (sumber rol tinggal di formulir). Di Stok & PO ulang, ukuran yang sudah masuk PO aktif selalu kuning, bukan hanya yang stoknya tipis.

### Rakitan 1542c - cetak daftar potong (tampilan saja, server tidak berubah)

- Di halaman PO, bagian "Harus dipotong" punya tombol "Cetak daftar potong" (owner/admin). Hasilnya lembar A4 tegak, enam PO per lembar: gambar barang, nomor PO dan seri, ukuran yang harus dipotong, bahan yang disiapkan (kiloan tiap rol, per ukuran bila dibagi), kotak kosong untuk menulis hasil per ukuran, tanggal dan nama pemotong. PO yang bahannya sudah siap dicetak lebih dulu; yang belum ditandai "Menunggu bahan". Pratinjaunya memakai cara yang sama dengan cetak slip; tidak ada data yang dikirim ke server.

### Rakitan 1542d - pilih PO yang dicetak (tampilan saja, server tidak berubah)

- "Cetak daftar potong" sekarang membuka daftar centang dulu: tiap PO yang harus dipotong satu baris (gambar, nomor PO, ukuran, tanda bahan siap atau menunggu), dengan tombol "Pilih semua", "Bahan siap saja" dan "Kosongkan", seperti "Karyawan yang dicetak" di slip gaji. Yang dicetak hanya yang dicentang; jumlah PO dan lembar A4-nya tertulis. Pilihan diingat selama aplikasi terbuka.

## Rilis 1.5.41 - hasil potong disimpan per ukuran (potong lanjutan)

- **Simpan satu ukuran dulu, lanjut besok.** PO baru yang sebagian ukurannya sudah dipotong dari bahan persiapan owner tidak lagi kembali ke "Menunggu bahan dari owner". Di layar tukang potong ia tampil sebagai **"Lanjut potong · bahan sudah ada"** dengan ukuran yang belum dipotong; tukang mengisi ukuran berikutnya lalu menyimpan lagi.
- **Bahan dihitung sekali.** Bahan dan rolnya tercatat pada potongan pertama (yang memakai persiapan). Catatan lanjutan tidak membawa bahan: kolom `asal` berisi `lanjut`, `rencanaId` kosong (`createPotong` dengan `lanjut: true`). Server hanya menerimanya bila PO itu sudah punya potongan dari persiapan owner, tidak ada persiapan baru yang menunggu, dan ukurannya memang belum dipotong (`cutting.lanjut` pada PO, dihitung di `validateWorkers`). Tidak berlaku untuk PO bawaan aplikasi lama.
- **Tiap simpanan langsung masuk upah.** Setiap simpanan adalah catatan potong sendiri dengan tanggalnya, jadi langsung bisa dibayar lewat slip seperti biasa. Catatan lanjutan yang salah bisa dihapus selama belum dibayar dan belum ditugaskan ke penjahit.
- **Satu kartu per PO di "Sudah dipotong".** Catatan potong satu PO digabung dalam satu kartu (jumlah per ukuran dijumlah, tiap tanggal disebut), sehingga potongan hari berikutnya masuk ke kartu yang kemarin.
- **Bila bahannya kurang,** owner tetap bisa menyiapkan bahan baru untuk PO itu; selama persiapan baru menunggu, tukang memakai persiapan itu (bukan lanjutan).
- **HPP.** PO yang punya catatan lanjutan dihitung utuh (seluruh bahan dibagi seluruh pcs) dan potongannya tidak dipakai sebagai acuan XL tersendiri (`commerce-hpp.js`). Sebelum semua ukuran dipotong, HPP kain PO itu masih terlalu tinggi karena bahannya baru dibagi ke ukuran yang sudah dipotong.
- Rilis ini mengubah server: pasang `Core.gs` dan `Index.html` di Apps Script, lalu Merge.

### Rakitan 1541b - layar "Stok & PO ulang" (tampilan saja, server tidak berubah)

- Menu owner baru **Stok & PO ulang** (juga tombol di halaman PO dan di Lainnya). Owner mengunggah ekspor **Rincian Stok** BigSeller (`.xlsx`); file dibaca di perangkat (`sjUnzip`, `sjBaris`, `sjDariBaris`), tidak dikirim ke mana pun.
- Nomor SKU dikelompokkan per barang: bagian terakhir adalah ukuran (`AB-CDE-FGH-HT-L` menjadi keluarga `AB-CDE-FGH-HT`, ukuran L). Tiap keluarga dihubungkan sekali dengan barang di aplikasi ("Hubungkan ke barang").
- Tiap ukuran berwarna: **merah** stok tipis dan belum ada PO stok yang jalan (perlu PO ulang), **kuning** stok tipis tetapi sedang diproduksi (ada pcs yang sudah dipotong dan belum lulus QC, atau ukuran itu antre potong; sejak rakitan `1541c` catatan "Input BigSeller" tidak dipakai, karena ukuran yang sudah selesai QC tetapi BigSeller-nya tidak dicatat dulu tetap tampak "sedang diproduksi"), **hijau** aman. Batas stok tipis mengikuti kolom "Stok Peringatan" BigSeller; bisa diganti per barang lewat "Atur", yang juga menandai "Lagi laku" (tampil paling atas) atau menyembunyikan barang yang tidak diproduksi lagi. PO pesanan pelanggan tidak dihitung sebagai produksi stok.
- Rakitan `1541d`: lembar "Hubungkan ke barang" menampilkan gambar, judul, kode SKU dan warna dari BigSeller; barang BigSeller yang belum ada di aplikasi bisa dibuat dari situ ("Belum ada di aplikasi: buat barang baru", memakai `saveProduk` yang sudah ada) dan langsung terhubung.
- Rakitan `1541e`: kartu diringkas. Judul satu baris, tiap ukuran satu butir kecil (ukuran + stok) berwarna, dan yang harus dilakukan ditulis dengan kata ("Perlu PO: XL", "Antre potong: M · L", "Sedang diproduksi: L 84"; untuk barang yang belum dihubungkan: "Stok tipis: ..."). Angka batas pindah ke "Atur". "Sembunyikan" menjadi satu ketukan di kartu yang belum dihubungkan, "Tampilkan lagi" di tab Disembunyikan. Bila barang itu masih punya PO stok aktif yang belum dipotong, tombolnya "Tambah ke PO-…" (`A.sjTambah`): formulir Ubah PO dibuka dengan ukuran yang perlu sudah dicentang, supaya tidak ada dua PO untuk barang yang sama; kalau tidak ada, tetap "Buat PO". Sejak rakitan `1541f` tawaran itu hanya untuk PO buatan aplikasi ini (punya "Ukuran aktif"); PO bawaan aplikasi lama ukurannya terkunci, jadi tidak ditawarkan.
- Rakitan `1541g`: **satukan PO lama**. Ukuran PO bawaan aplikasi lama terkunci di server. Selama PO seperti itu belum dipotong, belum punya catatan dan belum punya bahan yang disiapkan, formulir Ubah PO-nya menawarkan "Satukan dengan PO-…" (bila barang itu sudah punya PO baru yang belum dipotong) atau "Pindahkan ke PO baru": ukuran yang menunggu masuk ke PO buatan aplikasi ini, lalu PO lama dibatalkan (`poLamaPindah`, `A.poSatukan`; memakai `savePO` yang sudah ada). "Buat PO" di Stok & PO ulang menawarkannya sekaligus dengan ukuran yang perlu, supaya tidak ada dua PO untuk barang yang sama. PO pesanan tidak ikut.
- Rakitan ini menyimpan stok dan hubungan SKU **di perangkat itu saja** (`pk_stokjual`, `pk_stoklink` di localStorage); belum ikut ke perangkat lain. Memindahkannya ke server menunggu rilis server berikutnya.

## Rilis 1.5.40 - owner mengoreksi dari Beranda, PO baru langsung terlihat

- **PO yang harus dipotong tampil paling atas.** Daftar PO disusun per seri, sehingga PO baru dan PO lain yang belum dipotong bisa jatuh jauh di bawah dan dikira tidak tersimpan (pada 12 Okt satu barang sampai dibuatkan dua PO). Tab Aktif dan Semua barang sekarang dibuka dengan bagian **Harus dipotong**: semua PO aktif yang masih punya ukuran untuk dipotong (`poHarusDipotong`), terbaru di atas, sebagai kartu PO biasa; PO buatan 2 hari terakhir diberi keterangan kapan dibuat. Selama berada di sana PO itu **tidak diulang di serinya**, dan baru masuk ke serinya setelah semua ukurannya dipotong. Bagian ini tidak tampil saat mencari atau menyaring tahap/jenis. (Rakitan pertama menampilkan bagian "Baru dibuat" yang mengulang PO di serinya; rakitan `1540b` menghilangkan pengulangan itu; rakitan `1540c` menggantinya dengan "Harus dipotong".)
- **Keterangan bahan potong diringkas** (rakitan `1540d`). Kartu dan formulir tukang potong serta lembar PO menampilkan tiap bahan sebagai satu blok: nama, jumlah rol, total, lalu **kiloan tiap rol** sebagai butir bulat bertitik merah (kelas `kg-rol`, rakitan `1540e`), supaya tukang potong tahu rol berapa kilo yang harus dipotong. Sumber rol disebut sekali; bila lebih dari satu sumber, kiloan dikelompokkan per sumber. Nomor persiapan tidak ditampilkan lagi dan tidak ada rol yang disembunyikan (`rencanaBahanHtml`). Rakitan `1540f` merapikannya lagi: butir kiloan berjajar dalam kolom sama lebar tanpa tulisan "Kiloan rol", jumlah rol dan sumbernya menjadi satu baris ("Total 11 rol · dari ..."), kartu "Menunggu bahan dari owner" tidak mengulang keterangan labelnya, dan formulir Catat potong menyebut aturannya: hasil potong boleh disimpan walau baru satu ukuran, tetapi satu persiapan bahan hanya bisa disimpan sekali (seluruh bahannya tercatat terpakai; ukuran yang belum dipotong menunggu persiapan baru dari owner).
- **Peringatan PO kembar.** Saat owner menyimpan PO baru untuk barang yang masih punya PO aktif tanpa hasil potong dan tanpa penugasan (`poKembarBelumPotong`: produk yang sama, atau nama yang sama bila tanpa produk), aplikasi bertanya dulu dan menyebut nomor PO yang sudah ada. **Tetap buat PO baru** melanjutkan penyimpanan yang sama.
- **Hasil perbaikan QC diisi dari Beranda.** Di Perlu tindakan, tiap perbaikan yang belum diisi hasilnya menjadi satu baris dengan tombol **Isi hasil** (`qcRepairOpen`). Formulirnya memakai kata **Bagus / OK**, **Offline**, dan **Reject (jelek)**; yang belum kembali dikosongkan dan bisa diisi lagi nanti.
- **Perbaikan tidak tertahan setoran baru.** Input QC pada PO yang punya hitungan siap QC sekaligus perbaikan sekarang menawarkan keduanya: **Periksa hitungan baru** (`qcCombinedOpen`) dan **Isi hasil perbaikan**. PO yang hanya punya hitungan baru tetap langsung membuka pemeriksaan gabungan.
- **Owner menghapus catatan salah dari Catatan terbaru.** Baris potong, QC, dan BigSeller di Beranda mendapat tombol hapus untuk owner/admin (aturan server tidak berubah: yang sudah dibayar, potongan dari persiapan owner, atau yang sudah punya tahap berikutnya tetap ditolak). Baris QC menyebut reject, masuk perbaikan, dan offline; hasil perbaikan diberi nama **Hasil perbaikan**. Lembar PO menjelaskan cara membetulkan catatan di atas daftar Riwayat.
- Tidak ada aksi server baru, migrasi, atau perubahan data. Karena server menolak simpan dari versi yang berbeda, perbarui Core.gs dan Index.html pada deployment yang sama dengan penerbitan GitHub Pages.
- **Perbaikan tampilan tanpa memasang ulang server:** bila hanya tampilan yang berubah, nomor versi dibiarkan sama dan hanya tanda rakitan (`window.PK_BUILD` dan `RAKITAN` di `sw.js`) yang diganti, misalnya `…-1540b`. Server tetap menerima simpan (nomor versinya sama) dan tim tidak mengalami jeda. Salinan `apps-script/Index.html` di repo lalu lebih baru daripada yang ada di editor Apps Script sampai pemasangan server berikutnya.

## Rilis 1.5.39 - status PO mengikuti riwayat produksi

- PO yang sudah memiliki hasil potong, penugasan, hitungan, atau QC tidak kembali berlabel **Belum dipotong** ketika tidak ada pekerjaan lanjutan yang siap.
- Riwayat lama yang masih perlu dicocokkan ditandai **Catatan lama perlu diperiksa**. Pekerjaan baru yang sah tetap ditampilkan sesuai tahapnya; status selesai tetap memerlukan bukti lengkap.
- Perbaikan tampilan tidak mengubah jumlah produksi, stok, pembayaran, maupun arsip. Perbarui Core.gs dan Index.html bersama pada deployment yang sama.

## Rilis 1.5.38 - ukuran QC jelas dan bahan PO dapat disiapkan belakangan

- Kartu QC langsung memperlihatkan jumlah siap diperiksa per ukuran (misalnya L 142 pcs dan XL 20 pcs), sehingga total gabungan tidak terlihat seperti duplikasi. Perbaikan dan jumlah tertahan ditampilkan terpisah per ukuran, sesuai sisa sumbernya.
- Hitungan impor lama yang memiliki QC tanpa hubungan slip pasti pada PO, penjahit, dan ukuran yang sama dipisahkan ke **Catatan lama**. Riwayat sumber tetap dapat dibuka; catatan tersebut tidak otomatis dinyatakan lolos QC atau habis.
- Antrean utama hanya memuat hitungan yang masih dapat diproses, hambatan operasional, dan perbaikan. Kartu tanpa sisa pekerjaan tidak ditampilkan. Setoran baru pada PO lama dan ukuran lain yang sah tetap dapat diperiksa.
- Formulir tunggal dan gabungan memakai batas sumber yang sama dengan server. Bukti revisi mencakup QC historis terkait, sehingga perubahan dari perangkat lain tidak memakai keputusan lama. Sumber yang perlu dicocokkan tidak dapat disimpan sebagai QC ulang.
- Owner dapat membuat PO dengan memilih ukuran dahulu melalui **Siapkan bahan nanti**, tanpa mencadangkan stok. PO menunggu bahan sampai owner memilih bahan dan kiloan dari stok lewat **Siapkan bahan potong**. Hasil potong baru dapat dicatat setelah persiapannya tersedia; pengiriman ulang PO memakai identitas dan isi yang sama agar tidak membuat PO ganda.
- Tidak ada migrasi, penghapusan, atau perubahan jumlah produksi, stok, pembayaran, dan upah. Catatan yang belum pasti tetap mencegah penutupan otomatis PO. Perbarui Core.gs dan Index.html bersama pada deployment yang sama.

## Rilis 1.5.37 - hitung fisik ringkas dan QC gabungan per PO

- Hitung fisik menampilkan jumlah laporan, jumlah yang sudah dihitung, dan sisa yang belum dilaporkan di atas isian. Ukuran tanpa laporan serta rincian progres disimpan dalam bagian yang dapat dibuka saat diperlukan, supaya nyaman dipakai di HP.
- Periksa QC langsung membuka hasil hitung satu PO, dijumlahkan per ukuran. Beberapa slip dengan penjahit dan tarif sama dapat diperiksa sekaligus; sumber dengan penjahit atau tarif berbeda tetap dipisahkan. Tombol Semua bagus mempercepat pengisian setelah pemeriksaan.
- Hasil tetap dicatat pada sumber hitung aslinya menurut tanggal dan identitas sumber, dengan alokasi bagus, offline, perbaikan, lalu reject. Riwayat slip, tarif, pembayaran terdahulu, dan hubungan perbaikan tetap dipertahankan.
- Simpan QC gabungan memvalidasi semua sumber dan revisinya sebelum satu penulisan. Pengiriman ulang, perubahan dari perangkat lain, sumber lama yang belum jelas, dan respons simpan terputus diperiksa agar barang tidak terhitung dua kali. Tidak ada migrasi atau penggantian data produksi.

## Rilis 1.5.36 — pencarian dan riwayat slip

- Kolom pencarian dalam pemilih PO/produk mengikuti tinggi input, sehingga ikon tetap di dalam kolom dan tidak menyisakan ruang kosong besar.
- Slip mingguan ditampilkan sebagai riwayat pekerjaan ringkas pada layar admin, maklon, dan tukang potong. Dokumen A4 tersedia melalui Lihat slip; cetak dan PDF tetap memakai pekerja serta periode yang dipilih.
- Catatan yang perlu ditinjau tetap terpisah dari pekerjaan terverifikasi. Perhitungan upah, potongan kasbon, dan catatan pembayaran tidak diubah.

## Rilis 1.5.35 — pesanan dipisah per invoice

- Pesanan supplier ditampilkan per identitas invoice. Model dalam satu invoice tetap bersama; invoice baru tidak bergabung dengan pesanan lama meskipun supplier, nama invoice, atau tanggalnya sama. Riwayat yang memiliki nama grup eksplisit tetap dikelompokkan sesuai catatan lama; order tanpa identitas/nama grup berdiri sendiri.
- Rincian, DP baru, sisa bayar, serta gambar pesanan hanya mencakup invoice yang dibuka. Membuat invoice baru tidak memasukkan order tersebut ke rincian invoice lama.
- Filter status menampilkan invoice lengkap beserta semua model aktifnya, sehingga total tidak terpotong saat hanya sebagian model berstatus DP/lunas. Pembuatan gambar memakai urutan proses agar hasil pilihan lama tidak menimpa pilihan terbaru.
- Pembayaran gabungan lama tetap mempertahankan semua bagiannya. Koreksinya menjelaskan cakupan asli pembayaran agar riwayat lintas invoice tidak terpotong. Tidak ada penggantian data, migrasi pembayaran, atau penghapusan riwayat.

## Rilis 1.5.34 — antrean jahit dan varian pembelian

- Pilihan penugasan jahit hanya memuat PO dan ukuran yang masih memiliki hasil potong sah untuk ditugaskan. Ukuran historis yang sudah tidak aktif dan ukuran yang telah masuk QC tidak ditawarkan kembali. Jumlah nol tidak memenuhi antrean. Perhitungan pilihan, formulir, dan ringkasan memakai aturan ketersediaan yang sama dengan server.
- Varian dengan nama sama dalam satu model pembelian ditolak sebelum penyimpanan, termasuk perbedaan kapital dan spasi. Tambah varian menyediakan baris kosong agar jumlah sebelumnya tidak dihitung lagi tanpa sengaja. Identitas varian dan riwayat penerimaan tetap dipertahankan saat koreksi.
- Tidak ada penghapusan atau migrasi data bisnis. Catatan potong, jahit, QC, pembayaran, dan riwayat order lama tetap tersimpan.

## Rilis 1.5.33 — beberapa model dalam satu invoice pembelian

- **Order baru** menerima beberapa model sekaligus untuk satu supplier. Setiap model memiliki produk, jumlah/varian, dan harga sendiri; tanggal, nama invoice, catatan, dan DP diisi sekali. Ringkasan menghitung total seluruh model dan sisa pembayaran.
- Aksi `saveCommerceOrderBatch` memvalidasi seluruh invoice sebelum satu penulisan kumpulan order. Identitas invoice dan bukti isi permintaan mencegah pengiriman ulang membuat order atau DP ganda. Jika hasil penyimpanan tidak pasti, aplikasi memeriksa seluruh model sebelum menyatakan berhasil.
- DP awal invoice dibagi dalam rupiah bulat menurut nilai model dan tampil sebagai satu pembayaran gabungan. Edit order, koreksi pembayaran/penerimaan, nonaktifkan, dan arsip tetap memakai riwayat yang sama.
- Tidak ada migrasi atau penggantian data order lama. Terbitkan core dan tampilan Apps Script bersama dengan PWA agar versi server dan aplikasi sesuai.

## Rilis 1.5.32 — penggunaan bersama dan status PO supplier

- Formulir menyimpan revisi data saat dibuka. Edit PO, stok, tarif, hitung fisik, target jahit, dan pembayaran upah menolak data yang berubah di perangkat lain. Pengaturan serta aksi administratif umum memakai versi data pusat. Identitas pengiriman ulang terikat pada isi dan pengguna; tidak dipakai untuk menimpa perubahan yang lebih baru.
- Penyimpanan Google Sheets memakai penanda persisten sebelum perubahan bisnis pertama. Kegagalan dan respons yang melintasi perubahan versi memaksa pembacaan ulang. Penggantian isi tabel tidak lagi mengosongkan data sebelum menulis penggantinya. Ini bukan transaksi atomik lintas tabel: proses impor tetap memakai jurnal pemulihannya dan hasil penyimpanan yang belum pasti harus diperiksa, bukan dikirim berulang secara otomatis.
- Cache modul perdagangan ditandai perlu diperbarui saat versi pusat berubah. Pembacaan jaringan dibatasi agar sambungan lambat tidak memulai banyak permintaan serentak. Cache PWA hanya menangani berkas aplikasi miliknya; data perangkat tidak dihapus saat pembaruan.
- Server menolak penyimpanan dari versi aplikasi lama. Pembaruan menunggu formulir dan penyimpanan selesai; aplikasi Apps Script menyediakan tombol menuju alamat versi aktif yang sama. Tidak ada penghapusan jarak jauh terhadap pintasan aplikasi di perangkat tim.
- Pembelian produk menyediakan **Kelola PO → Nonaktifkan PO / Hapus PO ke arsip**. DP, pembayaran, penerimaan dan jejak perubahan tetap tersimpan. Filter Nonaktif serta Dihapus/arsip menyediakan tindakan pemulihan. Riwayat penerimaan tetap dapat mengoreksi tanggal/jumlah, termasuk penerimaan sebagian 290 dari 300.
- Pengujian mencakup dua perangkat, respons terlambat, putus saat menyimpan, perubahan sesi saat gambar diproses, dan revisi formulir yang tertinggal. Jalankan seluruh pengujian dan build sebelum rilis. Deploy `Server.gs`, `Core.gs`, dan `Index.html` bersama; menerbitkan GitHub Pages saja tidak memperbarui server Apps Script.

## Struktur dan build

- `src/core.js`: skema, perhitungan, otorisasi, dan aksi data bersama.
- `src/import-backup.js`: konverter backup aplikasi lama menjadi struktur PO.
- `src/import-legacy-v1.js`: pengulangan konverter historis untuk membuktikan bahwa backup cocok dengan impor yang sudah tersimpan; tidak dipakai untuk impor baru.
- `src/reconcile-legacy.js`: pratinjau pemulihan hubungan sumber dan jembatan bukti pembayaran lama, dengan sidik SHA-256.
- `src/migration-actions.js`: aksi owner untuk pratinjau, penerapan, dan pemulihan cadangan jurnal.
- `src/history-corrections.js`: koreksi jumlah fisik riwayat oleh owner dengan jejak perubahan; sumber pembayaran tetap utuh.
- `src/auto-completion.js`: penutupan otomatis PO setelah tujuh hari sejak produksi terverifikasi tuntas.
- `src/bahan-invoice.js`: pembelian beberapa bahan dalam satu invoice dan pengaman penyimpanan ulang.
- `src/cutting-plans.js`: persiapan kain oleh owner, pencadangan stok, dan validasi hasil potong.
- `src/legacy-cutting.js`: rencana pemulihan tambahan untuk ukuran dan jatah potong yang terbukti cocok dengan sumber impor sebelumnya; tidak mengganti buku produksi atau pembayaran.
- `src/slip-models.js`: rincian slip mingguan dan cetakan/PDF yang sama untuk browser dan server.
- `src/commerce.js`: supplier, produk pembelian, order, nota, buku pembayaran/penerimaan, dan model cetaknya.
- `src/commerce-hpp.js`: biaya per produk dan simulasi harga jual menurut basis biaya aplikasi lama.
- `src/commerce-migration.js`: pratinjau serta pemindahan data perdagangan/HPP lama dengan bukti sumber dan pemulihan pengiriman ulang.
- `index.html`: aplikasi browser, termasuk salinan hasil build core dan konverter. UI tetap diedit di file ini, di luar blok `CORE` sampai sebelum `UI bagian 1`.
- `apps-script/Core.gs`: hasil build core dan konverter yang sama untuk project Google Apps Script.
- `apps-script/Server.gs`: adaptor Google Sheets dari project Apps Script Soldier Produksi yang dibaca pada 8 Oktober 2026; memuat endpoint, pemetaan kolom, lock, cache, dan PDF. Tidak memuat ID spreadsheet, deployment, atau kredensial.
- `apps-script/Index.html`: hasil build UI untuk file `Index.html` pada Apps Script, memakai `PK_DIV`, `<base target="_top">`, dan transport `google.script.run`. Aset PWA tetap dilayani oleh GitHub Pages.
- `sw.js` dan `manifest*.webmanifest`: tampilan PWA dan pintasan per divisi.
- `scripts/build-core.cjs`: menyatukan sumber dan memeriksa kesesuaian output tanpa dependency tambahan.

Gunakan Node.js 22 atau lebih baru. Tidak perlu `npm install`; build dan pengujian hanya memakai modul bawaan Node.

```sh
npm run build
npm run check
npm test
```

`build` memperbarui **file lokal** `index.html`, `apps-script/Core.gs`, dan `apps-script/Index.html`. Build tidak menjalankan aplikasi, tidak menghubungi server, tidak menulis Google Sheets, dan tidak melakukan deployment. Commit hasil build bersama perubahan sumber. Jangan mengedit salinan core atau UI langsung di output Apps Script karena build berikutnya akan menggantinya.

`check` hanya membaca dan memeriksa sintaks/kesesuaian output; perintah keluar dengan status gagal jika output hilang atau tertinggal. `node scripts/build-core.cjs --server-only` membuat `Core.gs` dan `Index.html` di folder `apps-script` tanpa mengubah `index.html` PWA; tambahkan `--check` untuk memeriksa output server saja tanpa menulis. Workflow GitHub Actions menjalankan `check` dan pengujian pada push dan pull request, tanpa melakukan deployment Apps Script.

## Aturan alur produksi

- Setiap PO adalah satu siklus produksi. Ukuran/SKU dihitung terpisah; target kerja bersumber dari hasil potong, atau penugasan untuk data lama yang memenuhi validasi.
- Laporan penjahit berstatus menunggu sampai hitung fisik diterima. Jumlah bagus dan reject harus dirinci per ukuran dan tidak boleh melebihi sisa penugasan pekerja, termasuk laporan yang masih menunggu.
- Setiap hitung fisik yang diterima langsung menghasilkan slip dan masuk **Antrean QC**, termasuk setoran parsial. Antrean menampilkan satu kartu per PO dengan tanggal hitung terakhir, rincian semua slip, jumlah yang sudah dihitung/diperiksa, dan pekerjaan jahit atau hitung yang masih tersisa. PO parsial tetap terlihat setelah batch yang tersedia selesai diperiksa. Pemeriksaan tetap dicatat per slip dan ukuran supaya hubungan sumbernya tepat.
- Satu pemeriksaan menghabiskan seluruh hitungan pada ukuran slip yang dipilih: **OK + offline + perbaikan + reject** harus tepat jumlah sumber. Catatan QC selalu menunjuk slip hitung fisik asal; reject seluruhnya berarti nol hasil OK.
- Sebelum QC, hitungan yang diterima menjadi dasar upah. Sesudah QC, hanya hasil OK yang layak diupah. Hasil perbaikan OK menambah hak upah pada tanggal penyelesaiannya dengan tarif sumber. Snapshot slip pembayaran tetap tersimpan; selisih lebih bayar ditandai untuk diperiksa, bukan dihapus atau dibayar ulang.
- Gudang terbentuk sebagai proyeksi hasil QC dan hasil perbaikan, sehingga pengiriman ulang transaksi tidak menggandakan penerimaan. Pencatatan BigSeller adalah langkah pembukuan berikutnya dan dibatasi stok OK yang belum dicatat. PO dapat selesai ketika produksi/QC/perbaikan tuntas meskipun pencatatan BigSeller belum selesai.
- Riwayat legacy dapat berisi QC manual tanpa tautan hitung fisik dan gudang manual. Keduanya dipertahankan sebagai bukti legacy, tanpa membuat hitungan fisik palsu. Input baru mengikuti kontrak versi 2. Hubungan batch lama hanya dipulihkan bila memenuhi aturan unik dua arah dari aplikasi sumber.
- Catatan BigSeller lama yang melebihi bukti stok ditandai untuk pemeriksaan pembukuan; masalah pembukuan tersebut tidak memblokir hitung fisik atau QC yang sah. Input BigSeller baru tetap dibatasi barang OK yang belum dicatat.
- Data lama yang jumlah atau hubungan sumbernya belum pasti ditahan untuk diperiksa. Pemeriksaan QC ulang atas hitungan baseline yang ambigu tidak dibuka; sumber baru yang berbeda tetap diproses menurut aturan versi 2.

## Memulihkan impor v1 yang sudah dipakai

Owner membuka **Lainnya → Pulihkan hubungan riwayat produksi** dan memilih backup JSON asli. Pratinjau membuktikan hasil pengulangan konverter v1 cocok dengan baris produksi saat ini; gambar, PIN, konfigurasi perangkat, dan modul yang tidak diperlukan tidak dikirim. Pratinjau tidak menulis data.

Nomor PO aktif dipertahankan. Catatan potong tetap sama. Laporan jahit lama yang sudah ditandai lunas disimpan sebagai snapshot dalam `LegacySettlement`, sedangkan `SlipSetor` yang dipulihkan berasal dari bukti hitung fisik asli. `SlipUpah` tidak ditulis ulang; cetakan lama memakai sumber snapshot aslinya. Kredit lunas hanya berlaku pada daftar sumber baseline yang dibekukan. Pemetaan yang belum pasti menahan pembayaran sumber terkait tanpa menganggapnya sudah lunas; input baru dengan identitas lain tidak mewarisi kredit tersebut. Penerimaan kemudian atas laporan pending baseline tetap terikat pada pemeriksaan pembayaran lamanya.

PO aktif yang belum dapat dipulihkan disimpan utuh dengan keterangan pemeriksaan. Arsip selesai dipertahankan sebagai riwayat baca saja. Pemulihan tidak mengarang jumlah, menciptakan pembayaran baru, atau menghapus ketidaksesuaian historis.

Penerapan menghitung ulang rencana di server dan menolak pratinjau kedaluwarsa. Semua tabel divalidasi sebelum penulisan produksi pertama. `MigrasiJournal` menyimpan seluruh baris sebelum perubahan beserta sidiknya. Bila layanan terputus di tengah penerapan, penyimpanan transaksi ditahan sampai owner memilih **Pulihkan data sebelum proses**. Pemulihan jurnal dapat diulang jika layanan kembali terputus. Salinan spreadsheet sebelum rilis tetap diperlukan: jurnal bukan transaksi atomik Google Sheets dan tidak mencegah pengeditan manual langsung pada spreadsheet.

## Koreksi jumlah riwayat oleh owner

Pada PO aktif yang masih ditandai perlu pemeriksaan, owner dapat memilih **Koreksi jumlah lama** di detail PO. Pilih catatan potong atau penugasan jahit, isi jumlah per ukuran berdasarkan catatan asli, lalu jelaskan alasan koreksi. Jumlah awal tetap terlihat dan perubahan disimpan dalam `KoreksiRiwayat` bersama waktu, pengguna, serta nilai sebelum dan sesudah. Penyimpanan menolak isian yang telah kedaluwarsa.

Koreksi mengubah jumlah fisik yang ditampilkan dan diperiksa pada alur produksi. Baris potong/penugasan asli, slip pembayaran, tarif, dan perhitungan upah historis tidak ditulis ulang. Koreksi tidak membuat upah tambahan dan tidak menandai pemeriksaan PO selesai; hubungan hitung fisik atau QC yang masih hilang tetap memerlukan bukti sumber. Jumlah yang belum diketahui dibiarkan seperti semula sampai owner mengisinya.

## Invoice bahan, persiapan potong, dan slip tim

- **Stok bahan → Pembelian** mencatat satu invoice yang berisi beberapa bahan dan berat setiap rol. Contohnya lima rol bahan A dan tiga rol bahan B dengan berat berbeda-beda: delapan rincian rol tetap terhubung ke satu invoice. Total berat dan nilai dihitung dari rinciannya; bahan dengan nama yang sama menurut kapital/spasi masuk ke stok bahan terdaftar yang sama. Satuan bahan tidak dicampur. Nomor invoice, supplier, tanggal, dan sumber bon berlaku untuk seluruh invoice.
- Rincian rol baru mempunyai identitas sumber yang tetap. Persiapan potong menyimpan rol sumber dan jumlah yang dialokasikan, sehingga rol yang sama tidak bisa dicadangkan melebihi sisa. Catatan lama tanpa rincian berat per rol tetap menjadi saldo lama; aplikasi tidak membagi rata atau menebak berat rol lama.
- Filter dan pencarian stok memakai kumpulan baris yang sama untuk kartu serta ringkasan. Saldo fisik dibedakan dari bahan yang dicadangkan untuk PO dan sisa yang tersedia dipakai. Perubahan filter memakai data yang sudah dimuat tanpa mengambil ulang seluruh data server.
- **Cocokkan fisik** dapat memilih satu rol sumber. Koreksi menyimpan saldo sebelum/sesudah dan alasan tanpa mengubah invoice asli atau membagikan selisih ke rol lain. Server memeriksa revisi sumber, riwayat koreksi, dan bahan yang sudah dicadangkan; formulir kedaluwarsa ditolak. Saldo lama tanpa identitas rol dicocokkan terpisah.
- Saat membuat PO, owner memilih barang/seri dan ukuran aktif, lalu menyiapkan bahan dari rol terdaftar atau saldo lama yang jumlahnya diketahui. PO baru tidak meminta target pcs: jumlah produksi berasal dari hasil potong. Pilihan M/L, misalnya, tetap menunggu ukuran L bila baru M yang dipotong; ukuran yang tidak dipilih tidak menambah antrean. Target historis pada PO lama tetap disimpan utuh. Satu persiapan dapat menggabungkan rol terdaftar dan bahan lama, misalnya kain badan dan kerah. Bahan tambahan untuk PO yang sudah ada tetap disiapkan melalui **Siapkan bahan potong** pada detail PO. Persiapan menahan ketersediaan; saldo fisik baru berkurang ketika hasil potong disimpan. Persiapan belum dipakai dapat diubah/dibatalkan, dengan pemeriksaan revisi agar formulir lama tidak menimpa perubahan baru.
- Pembuatan PO beserta persiapannya memakai ID tetap dan memvalidasi keduanya sebelum penulisan pertama. Jika layanan terputus setelah bahan dicadangkan tetapi sebelum PO tersimpan, owner melihat **Persiapan PO belum selesai** untuk melanjutkan atau membatalkan. Persiapan tersebut belum dapat dipotong. Ini pemulihan dua penulisan Sheets, bukan klaim transaksi atomik lintas tabel.
- Tukang potong hanya memilih pekerjaan siap dan mengisi hasil pcs per ukuran. Server mengambil bahan/kiloan/rol dari persiapan owner. Satu persiapan hanya dapat dipakai sekali, termasuk pengiriman ulang setelah respons terputus. Riwayat lama tetap disimpan.
- Admin membagi hasil potong ke maklon beserta jumlah dan target seperti sebelumnya. Form penugasan menampilkan jumlah dipotong, sudah ditugaskan, dan sisa per ukuran; isian awal mengikuti seluruh sisa dan dapat dikurangi untuk pembagian ke beberapa maklon. Antre jahit, sebagian selesai, menunggu hitung fisik, dan selesai memiliki label/warna. Semua setoran pekerja harus diterima melalui hitung fisik sebelum slip terbit dan upah tersedia.
- Tab **Sudah dipotong** memakai catatan potong pekerja, termasuk riwayat sebelum persiapan bahan diperkenalkan. PO yang belum dipotong tetapi belum mempunyai bahan siap tetap terlihat dengan keterangan menunggu owner. Bukti ukuran/rencana lama hanya dipulihkan dari backup yang cocok dengan sumber impor dan data saat ini; rujukan hilang atau pembagian bahan yang belum pasti ditampilkan untuk pemeriksaan, tanpa menebak konsumsi bahan atau menulis ulang pembayaran.
- Slip jahit dan potong mingguan memakai periode Senin–Minggu dengan rincian tanggal, PO, jumlah, tarif, dan hasil perbaikan. Pratinjau dan PDF menggunakan model yang sama; pembayaran historis tetap memakai snapshot. Cetak membuka pratinjau yang dapat dicoba kembali; unduhan PDF menyediakan tautan manual jika unduhan otomatis dibatasi browser.
- PO baru dapat menyertakan desain tersendiri dengan pratinjau. Gambar dikompresi di perangkat dan disimpan khusus pada PO tersebut.
- Koneksi yang terputus saat menyimpan ditampilkan sebagai hasil belum pasti. Aplikasi tidak mengulang perubahan otomatis. Invoice memakai ID baris yang stabil dan pemeriksaan data terbaru sebelum retry, sehingga respons hilang tidak menambah stok lagi.

## HPP, pembelian produk, dan nota penjualan

Owner/admin membuka tiga kartu **Produk dan penjualan** di bagian bawah Beranda, atau melalui menu Lainnya. Setiap halaman mengambil datanya ketika dibuka; data perdagangan tidak ditambahkan ke proses login. Setelah transaksi, hanya modul terkait dimuat ulang. Respons dari akun/sesi sebelumnya diabaikan. Pencarian dan filter memakai data yang sudah dimuat.

- **HPP produk** menampilkan bukti bahan, biaya potong, dan jahit per model. Biaya yang hilang diberi keterangan, bukan dianggap nol. Owner/admin memeriksa biaya, memilih tarif jahit otomatis/manual, biaya lain, serta margin sebelum menyimpan konfigurasi. HPP final dan simulator harga baru tersedia bila konfigurasi lengkap. Fee marketplace, biaya tetap per pcs, dan pajak dapat diatur; rekomendasi harga merupakan perhitungan dari konfigurasi tersebut. Potongan historis yang dikecualikan dari basis biaya tetap terlihat untuk ditinjau.
- **Pembelian produk** memiliki supplier, produk, order dengan variasi, DP awal, cicilan, dan penerimaan per item. DP awal disimpan bersama order; pembayaran dan penerimaan berikutnya menjadi catatan terpisah yang tidak ditimpa. Owner dapat membatalkan peristiwa melalui jejak koreksi; order yang mempunyai peristiwa aktif tidak langsung dibatalkan. Order dapat diedit dengan ID yang sama; DP, cicilan, dan penerimaan tetap terhubung. Edit grup membuka semua model dalam invoice, dengan tombol Edit dan Tambah model. Total baru tidak boleh di bawah pembayaran, dan varian yang sudah diterima tidak boleh dikurangi di bawah penerimaan. Owner dapat memperbaiki harga/tanggal/catatan order impor yang nominal pembayarannya valid; rincian varian yang penerimaan lamanya belum cocok tetap dibatasi tanpa menebak hubungan. Riwayat pembayaran menampilkan transaksi aktif maupun yang dikoreksi; hanya transaksi aktif mengurangi tagihan. Pembelian produk terpisah dari invoice stok bahan.
- **Nota penjualan** memuat pelanggan, barang, warna/ukuran, diskon item, diskon nota, ongkir, pembayaran, dan pelunasan. Nomor nota diterbitkan server dengan penghitung berurutan yang dipertahankan saat impor. Uang tunai yang diterima dan kembalian ditampilkan terpisah dari nilai pelunasan. Nota tidak otomatis mengurangi stok produksi atau menambahkan transaksi Kas.
- Detail order dan nota menyediakan cetak serta PDF dengan isi dari model yang sama. **Cetak gabungan** memilih paling banyak 20 order dari identitas supplier yang sama. Dokumen berisi halaman masing-masing order beserta nomor dan riwayat pembayarannya; tidak menggabungkan atau membagi ulang pembukuan uang. PDF memeriksa revisi order agar pilihan lama tidak mencetak data yang telah berubah.

Jika respons penyimpanan terputus, formulir mempertahankan ID permintaan dan menawarkan pemeriksaan data. Aplikasi tidak mengirim ulang pembayaran otomatis. Periksa hasil lebih dahulu, lalu ulangi permintaan yang sama hanya bila pemeriksaan membolehkannya.

### Memindahkan data perdagangan lama

Owner membuka **Periksa cadangan lama** pada halaman perdagangan, memilih backup utama, dan bila diperlukan backup Firebase sebagai referensi HPP/gambar. Jalankan pratinjau, tinjau jumlah dan peringatannya, baru terapkan. Server memeriksa sidik sumber/rencana dan mempertahankan ID pembayaran serta penerimaan. Proses ini tidak mengganti data produksi. Bila penerapan terputus, gunakan file dan pratinjau yang sama untuk melanjutkan melalui menu impor.

Backup Firebase saja belum tentu memuat semua data lama. Nota aplikasi asal berada pada penyimpanan browser (`notaPenjualan_v1`); foto produk juga dapat berada di IndexedDB perangkat. Ekspor perangkat format `soldier-device-backup-v1` didukung untuk nota. Simpan backup database, ekspor perangkat, gambar, konfigurasi, dan salinan kode sebelum menghentikan aplikasi lama. Data yang tidak terdapat dalam backup tidak dibuat secara perkiraan.

Alur Pesanan Offline yang membuat/menghapus produksi, pembagian pembayaran lintas order, dan modul ROAS belum dipindahkan sebagai transaksi otomatis. Catatan yang sebelumnya dikecualikan dari produksi tidak diaktifkan kembali oleh impor perdagangan. Aplikasi/repository lama baru boleh dihapus setelah hasil impor, angka, gambar, cetakan, dan pemulihan backup diverifikasi; keberhasilan build atau publikasi saja belum membuktikan kelengkapan data.

## Sambungan ke data pusat

### PO tuntas otomatis selesai setelah tujuh hari

PO aktif yang seluruh produksi, QC, dan perbaikannya sudah tuntas mendapat waktu `tuntasPada` dari server. Setelah **7 × 24 jam**, PO pindah ke **Selesai** saat aplikasi mengambil atau menyinkronkan data. Riwayat potong, jahit, QC, gudang, dan pembayaran tetap tersimpan. Pemeriksaan dilakukan kembali dengan data terbaru di dalam lock sebelum status diubah; PO yang tertahan atau sedang dalam pemulihan riwayat tidak ditutup otomatis.

PO lama tanpa waktu tuntas yang dapat dipercaya mulai dihitung saat pertama kali dikenali oleh versi ini. Membuka kembali PO mengulang masa tujuh hari; pekerjaan yang belum tuntas atau masalah sumber membatalkan hitungan sebelumnya. Owner tetap dapat menutup PO secara manual seperti sebelumnya. Kartu dan detail PO memperlihatkan status dengan warna serta tulisan, termasuk tanggal nonaktif otomatis dalam WIB.

### Pemuatan aplikasi

Mulai 1.5.29 (tampilan saja; inti dan server tetap 1.5.27) — **jembatan dipasang sejak aplikasi dibuka.** Di 1.5.27 jembatan baru dipasang setelah `bootstrap` menyatakan boleh, padahal `bootstrap` pertama itu sendiri masih lewat jalur yang terganggu: bukaan pertama sesudah pembaruan tetap lama di "Memuat…" (diukur di aplikasi terpasang: lebih dari 37 detik). Sekarang bingkai jembatan dibuat saat aplikasi dibuka kecuali `pk_jembatan` bernilai `0`, dan permintaan baca yang sudah berjalan lewat jalur biasa ikut dikirim lewat jembatan begitu jembatan siap. Jawaban `bootstrap` tanpa `jembatan: 1` disimpan sebagai `pk_jembatan = 0` (bingkai dilepas, dan tidak dibuat lagi pada bukaan berikutnya); jawaban dengan `jembatan: 1` menyimpannya sebagai `1`. Menyambungkan perangkat ke data pusat lewat link menghapus nilai `0` itu.

Mulai 1.5.28 (tampilan saja; inti dan server tetap 1.5.27) — **"Nota gabungan" seperti di aplikasi sebelumnya.** Satu layar untuk satu invoice ke supplier (`commerceInvoiceHtml`, keadaan di `S.invoice.ids`, lembar hidup yang digambar ulang setiap ada perubahan): ringkasan total, DP yang sudah dibayar, sisa bayar, dan barang yang belum datang; tiap model dengan tombol **Ubah jumlah / harga** (formulir Edit order yang sama; order dari aplikasi lama menampilkan **Jadikan bisa diedit**), **Terima barang**, dan **Rincian**; **Tambah model**; riwayat pembayaran terlama di atas, pembayaran gabungan dijadikan satu baris (`commerceInvoiceBayar`), tiap baris dengan **Ubah** (formulir yang sama dengan rincian order: tanggal, jumlah, metode) dan **Hapus** (`commerceInvoiceHapus`: `voidCommerceEvent`, atau `gantiCommerceGroupPayment` dengan jumlah 0 untuk pembayaran gabungan); **Tambah pembayaran** (Bayar grup bila lebih dari satu order masih punya sisa, selain itu Catat pembayaran); dan **Gambar untuk supplier** (PNG dengan foto produk, varian, pembayaran, dan sisa). Tidak ada aksi server baru. Dibuka dari tombol **Nota gabungan** di kartu grup, dari pemilih "Gambar gabungan", atau dari formulir Bayar grup (formulir itu ditutup dulu supaya angkanya tidak tertinggal). Model yang ditambahkan dari dalam nota langsung masuk ke nota itu, dan order lama yang dijadikan bisa diedit dari dalam nota digantikan salinannya tanpa menutup nota.

Mulai 1.5.27 — **jembatan: jalur kedua ke server yang tidak melewati alamat pengantar jawaban `doPost`.** Pengukuran 11 Okt 2026: langkah pertama `doPost` (POST sampai pengalihan) selalu selesai 1–2 detik, tetapi pengambilan jawabannya dari `script.googleusercontent.com/macros/echo` gagal atau terlambat pada sekitar separuh permintaan, sama saja di server 1.5.24 dan 1.5.25; aplikasi yang dibuka langsung dari Apps Script (memakai `google.script.run`) tetap terbuka normal. Karena itu:
- `doGet` dengan `?jembatan=1` (`pkJembatan_` di `Server.gs`) mengirim halaman kecil tanpa tampilan yang boleh dibingkai. Halaman itu menerima pesan `{pk:'api', id, body}` hanya dari alamat aplikasi (`PK_ASAL_APLIKASI_`), memanggil `google.script.run.api(body)` (fungsi `api()` yang sama dengan aplikasi versi Apps Script), dan membalas `{pk:'api', id, ok, s}` hanya ke alamat itu. Saat siap ia mengirim `{pk:'jembatan-siap'}` ke jendela teratas.
- Jawaban `bootstrap` memuat `jembatan: 1` (`PK_JEMBATAN_`; ubah ke 0 untuk mematikan jembatan di semua perangkat tanpa mengganti tampilan). Aplikasi mengingatnya di `pk_jembatan` dan sejak itu memuat halaman jembatan di bingkai tersembunyi setiap kali dibuka. Jembatan tidak dipakai bila aplikasi sedang dibingkai situs lain, dan pesan hanya dipercaya bila asalnya `n-…-script.googleusercontent.com` **dan** jendelanya berada di dalam bingkai jembatan itu sendiri.
- Jalur kirim: bila jembatan siap, semua permintaan lewat jembatan. Permintaan **baca** yang 8 detik belum dijawab (atau gagal) ikut dicoba lewat jalur biasa (`fetch` dengan pengulangan 1.5.26); jawaban pertama yang sampai dipakai. Permintaan **simpan** tetap satu kali kirim lewat satu jalur: bila jembatan masih dimuat ia ditunggu paling lama 4 detik, lalu jalur biasa; kegagalan jembatan pada permintaan simpan diperlakukan seperti sambungan putus ("mungkin sudah tersimpan"), kecuali bila permintaan pasti belum terkirim (`belum`).
- Halaman jembatan yang tidak menjawab dibuat lagi di belakang layar; yang berumur lebih dari 30 menit diganti sebelum dipakai; setelah 6 kali gagal berturut-turut perangkat itu memakai jalur biasa sampai aplikasi dibuka lagi.

Mulai 1.5.26 (tampilan saja; inti dan server tetap 1.5.25) — **aplikasi tetap terbuka walau sebagian jawaban server hilang di perjalanan.** Pada 11 Okt 2026 sekitar sepertiga jawaban `doPost` tidak sampai ke perangkat walau eksekusinya selesai dalam 1–2 detik: alamat pengantar jawaban Google (`script.googleusercontent.com/macros/echo`) membalas halaman 404 atau menjalankan `doGet` sebagai gantinya, sehingga layar berhenti di "Memuat…" lalu "Server tidak bisa dihubungi". Sekarang permintaan **baca** diulang sendiri: `bootstrap`, `sync`, `getState`, dan `getCommerceState` sampai 6 kali (diulang begitu gagal, dan permintaan susulan dikirim bila 5 detik belum ada jawaban; jawaban pertama yang sampai dipakai, sisanya dilepas), sedangkan gambar dan pratinjau sampai 3 kali dan hanya setelah gagal. Batas waktu keseluruhan tetap 60 detik. Permintaan **simpan**, masuk dengan PIN, pembuatan PDF, dan `hangat` tetap satu kali kirim: bila jawabannya hilang, pesan "mungkin sudah tersimpan" tetap muncul dan data terbaru diperiksa dahulu.

Mulai 1.5.25 — **order pembelian dari aplikasi lama bisa dijadikan order biasa.** Order bawaan data lama (atau yang masih "perlu diperiksa") rinciannya terkunci. Aksi baru `salinCommerceOrderLama` (owner; `id` order baru, `orderId` order lama, `expectedRevision`, opsional `grupNama`) menyalin produk, varian, harga, tanggal, dan nama invoice ke order baru buatan aplikasi ini, menyalin pembayaran dan penerimaan yang masih berlaku dengan tanggal aslinya sebagai catatan biasa (penerimaan yang variannya tidak dikenali tidak disalin; jumlahnya dikembalikan di `penerimaanDilewati`), lalu mengarsipkan order lamanya utuh (`cancelKeepsEvents`; bisa dikembalikan). Aman dikirim ulang. Di tampilan: tombol "Jadikan bisa diedit" di kartu dan di rincian order lama; sesudah tersimpan, order barunya langsung terbuka dan bisa diubah (Edit, Ubah pembayaran, Terima, Bayar grup).

Mulai 1.5.24 (tampilan; aturan server tidak berubah): (1) **Antrean QC per PO.** Satu kartu untuk satu PO; tiap hitungan fisik yang belum diperiksa menjadi satu baris (tanggal hitung, penjahit, nomor slip, ukuran, tombol Periksa), dan kartunya menulis berapa pcs yang sudah dihitung dari yang ditugaskan, yang menunggu dihitung, dan yang masih dijahit. Pemeriksaan tetap dicatat per slip. (2) **HPP produk:** model yang biayanya sudah disimpan terbuka dengan centang pemeriksaan terisi sehingga bisa langsung dikoreksi, dan HPP dihitung langsung saat angka diketik (kain + potong + jahit + biaya lain). (3) **Pembelian produk:** total, sudah dibayar (DP), dan sisa ditulis di kartu grup, di formulir Bayar grup (juga per model), dan di formulir Catat pembayaran. (4) Tab **Riwayat bayar** berisi semua pembayaran pembelian yang masih berlaku, terbaru di atas; pembayaran gabungan menjadi satu baris dengan jumlah utuhnya.

Mulai 1.5.23 — **salah catat DP / pembayaran pembelian mudah dibetulkan.** (1) Formulir "Ubah" pada pembayaran atau penerimaan menerima angka 0: setelah ditanya sekali, catatan itu dihapus (dikoreksi lewat `voidCommerceEvent`, riwayatnya tetap ada). (2) Pembayaran yang berasal dari bayar gabungan dibuka sebagai "Ubah pembayaran gabungan": bagian per order ditampilkan, lalu totalnya diubah atau dihapus (0) sekali untuk semua order. Aksi baru `gantiCommerceGroupPayment` (owner; `groupId`, `jumlah`, `expectedRevisions`, opsional `tanggal` / `metode` / `catatan`): semua bagian yang masih berlaku dikoreksi, lalu total baru dibagi ulang menurut sisa tagihan tiap order (dihitung seolah pembayaran lama belum ada) dengan `groupId` baru; aman dikirim ulang. (3) **Satu invoice berisi beberapa model.** Formulir order punya kolom "Nama invoice / grup" (`grupNama`, sudah diterima server sejak dulu): model dengan nama yang sama tampil sebagai satu grup walau tanggal ordernya berbeda, dan grup bernama sudah tampil sebagai grup sejak model pertama. Tombol "Tambah model" ada di kartu grup, di kartu order yang berdiri sendiri, dan di lembar "Order tersimpan"; formulirnya terbuka dengan supplier dan nama invoice terisi (order tanpa nama invoice memakai tanggal yang sama, karena digabung menurut supplier dan tanggal). DP grup, gambar gabungan untuk supplier, edit per model, dan unduh ulang setelah selesai memakai tombol yang sudah ada di kartu grup. (4) Pemilih "Gambar gabungan" tidak lagi menampilkan order yang sudah dihapus / dibatalkan.

Mulai 1.5.22: (1) **PO bawaan aplikasi lama tidak lagi terkunci oleh catatan lamanya.** `coreWorkflow` menandai PO lama (`lama`: `asal = "lama"`, punya `imporReview`, atau `imporSumber.skuId`) dan mengisi `blockingIssues`: untuk PO yang dibuat di aplikasi ini isinya sama dengan `issues` (PO tetap berhenti bila catatannya tidak cocok), untuk PO lama kosong. Penugasan, setoran, hitung & terima, QC, BigSeller, persiapan bahan, dan catat potong hanya ditolak oleh `blockingIssues`; batas jumlah tiap langkah (hasil potong, sisa penugasan penjahit, hitungan per slip, OK QC) tetap berlaku. `issues` tetap ditampilkan di detail PO sebagai "Catatan lama ... belum rapi" dan tetap menahan upah yang bersumber dari catatan lama (baris `asal = "lama"`, `imporSumber`, `workflowVersion 1`, QC lama, gudang lama); hasil kerja baru di PO itu dibayar seperti biasa. Tidak ada baris data yang diubah. (2) **Hapus penugasan jahit diperiksa per ukuran:** penugasan boleh dihapus selama laporan/setoran penjahit itu pada ukuran yang sama masih tertampung penugasannya yang lain, sehingga ukuran yang belum disetor bisa dipindahkan ke penjahit lain walau ukuran lain sudah disetor. (3) Daftar penerimaan barang di rincian order pembelian menulis nama varian, bukan kodenya.

Mulai 1.5.21: (1) **Pembelian produk.** Pembayaran, penerimaan, dan pembayaran grup untuk pembelian tidak lagi ditolak bila tanggalnya sebelum tanggal order (DP boleh dibayar dulu); tanggal order juga boleh digeser melewati pembayaran pertama. Nota penjualan tetap tidak boleh dibayar sebelum tanggal notanya. Aksi baru `gantiCommerceEvent` (owner) mengubah satu pembayaran atau penerimaan dalam satu langkah: catatan lama dikoreksi (void) dan penggantinya ditulis sekaligus; di rincian order ada tombol "Ubah" di samping "Koreksi". (2) **HPP produk.** Bila sebuah model punya potongan yang hanya berisi ukuran XL, biaya kain dan ongkos potong per pcs dihitung dari potongan XL itu saja dan mewakili semua ukuran model (`basis.ukuran = "XL"`); tanpa potongan XL, semua potongan dihitung seperti sebelumnya. Daftar HPP tidak menampilkan model yang PO-nya sudah dihapus (atau hanya ada di Arsip tanpa hasil potong), dan menulis perkiraan HPP (kain + potong + jahit + biaya lain) sebelum biaya diperiksa.

Mulai 1.5.20: (1) **Ukuran yang belum dipotong bisa dilepas dari PO.** Pengaturan `poUkuranLepas` (id PO -> daftar ukuran) dan aksi `lepasUkuranPotong` (owner/admin; `poId`, `ukuran` opsional, `lepas:false` untuk mengaktifkan lagi). `coreCuttingProjection` menerima daftar itu: ukuran yang dilepas keluar dari `pendingUkuran` dan masuk `lepasUkuran`, sehingga PO tidak lagi menunggu tukang potong untuk ukuran itu dan tidak tertahan penyelesaiannya. Tidak ada baris PO, potong, atau persiapan yang diubah. Di detail PO ada tombol "Tidak jadi dipotong: ..." dan "Aktifkan lagi ukuran ..."; kartu PO menulis "Tidak jadi dipotong"; daftar "Perlu dipotong" tukang potong tidak memuat PO yang sisa ukurannya dilepas. "Mulai dari nol" kini juga melepas ukuran yang belum dipotong pada PO yang sedang berjalan, dan PO yang hanya punya catatan input BigSeller (tanpa potong, jahit, atau QC) ikut diarsipkan. (2) **Pembelian produk:** pemilih gabungan punya tombol "Bayar DP" untuk order yang dicentang (satu pembayaran dibagi menurut sisa tagihan lewat `appendCommerceGroupPayment`; sesudah tersimpan gambar gabungannya langsung tampil), yang dicentang otomatis hanya order yang masih punya sisa bayar dan tidak perlu diperiksa, dan tiap baris menulis varian serta sisa bayar, bukan kode order.

Mulai 1.5.19: (1) **Target jahit bisa diubah.** Aksi `ubahTargetJahit` (owner/admin; `poId`, `maklonId`, `target` atau kosong untuk tanpa target) mengganti tanggal target paling akhir di antara penugasan penjahit itu pada PO tersebut dan menyamakan penugasan yang targetnya lebih akhir; jumlah, harga, dan upah tidak disentuh. Di Beranda, baris "Telat" punya tombol "Ubah target" (dan "Lihat"); pesanan yang jatuh tempo punya "Ubah deadline"; tabel Per maklon di detail PO punya tombol yang sama. (2) **Pembelian produk:** tombol atas menjadi "Gambar gabungan" dan sejajar dengan pilihan status; pemilihnya langsung mencentang order supplier yang belum selesai, tombol utamanya "Buat gambar" (PNG untuk supplier: foto model, varian dan jumlah, tanggal order, "DP / sudah dibayar", sisa bayar), "Unduh PDF" tetap ada; tombol di kartu grup ikut bernama "Gambar gabungan"; tanggal di gambar ditulis seperti 10 Okt 2026.

Mulai 1.5.18 — **Mulai dari nol (stok bahan).** Owner bisa mengosongkan seluruh stok sebelum mengisi stok gudang yang sebenarnya: Stok bahan > Pengaturan > "Mulai dari nol". Aksi `getPratinjauNol` (hanya menghitung) dan `mulaiDariNol` (wajib `yakin: "MULAI DARI NOL"`, hanya owner): (1) persiapan potong berstatus siap yang belum dipakai dibatalkan; (2) `stokMulai` dipindah ke hari itu, lalu tiap rol dan tiap saldo bahan dikoreksi menjadi 0 dengan baris koreksi `stok_opname` (hasilnya diperiksa nol sebelum ditulis) dan semua nama bahan masuk `bahanSembunyi`; (3) PO aktif tanpa catatan Potong / SlipKirim / SlipSetor / QC / Gudang dijadikan batal dan masuk Arsip (`poSembunyi`). Tidak ada baris riwayat yang dihapus atau diubah; aman diulang, dan daftar panjang dikerjakan 25 baris per panggilan (`selesai: false` berarti panggil lagi). Bahan tersembunyi tampil lagi sendiri saat stoknya diisi (`saveInvoiceBahan`, `saveStok` pembelian atau koreksi tambah, `cocokkanStok` di atas nol).

Mulai 1.5.17 (hanya tampilan Beranda owner/admin): di paling atas ada baris siaga yang menyebut jumlah masalah dan jenisnya (harga kosong, belum dihitung, telat, perbaikan QC, belum ditugaskan, stok bahan, akun, bisa ditutup, upah barang); ketuk jenisnya untuk langsung ke daftarnya. "Laporan divisi" menampilkan hasil Potong, Jahit maklon, QC, dan BigSeller untuk Hari ini / Minggu ini / Bulan ini (pilihan diingat di perangkat, kunci `pk_beranda_periode`), posisi barang sekarang, dan masalah tiap divisi. "Perlu tindakan" memuat semua hal dengan saringan dan "Tampilkan semua" (tidak lagi "N hal lain ada di tab PO"); potongan dan slip tanpa harga berada paling atas dan hanya yang belum dibayar; laporan setor lama berada di bawah laporan baru; tambahan: perbaikan QC yang belum kembali, PO tuntas yang bisa ditandai selesai, dan barang di PO aktif yang upah per pcs-nya kosong. "Catatan terbaru" bisa disaring per divisi dan tiap baris punya tombolnya (Harga / Atur harga, Hitung, Slip).

Mulai 1.5.16 — **Input QC per setoran yang sudah dihitung.** Penjahit menyetor bertahap, jadi QC tidak lagi menunggu seluruh PO selesai dijahit dan dihitung: `createQC` menerima slip mana pun yang sudah diterima (tetap satu kali per slip dan ukuran, dan harus mencakup seluruh hitungan slip itu). Di alur produksi, `readyQC` per ukuran kini berarti "ada hitungan yang boleh diperiksa"; "seluruh ukuran sudah kembali dan dihitung" pindah ke `countComplete`, yang tetap menjadi syarat `complete` dan penutupan PO. Persiapan potong yang masih menunggu tidak lagi menahan QC. Upah tidak berubah: sebelum QC mengikuti hitungan slip, sesudah QC mengikuti barang OK slip itu. Layar QC dan PO tidak lagi menulis "menunggu seluruh PO"; daftar "Jahitan belum lengkap" menunjukkan berapa yang sudah dihitung dan berapa yang masih dijahit.

Mulai 1.5.15 (hanya tampilan, formulir "Hitung & terima"): kotak Reject dilipat di balik "Ada barang reject (rusak)?" supaya tidak terisi tanpa sengaja; ada tabel "Jahitan <penjahit> di PO ini" (ditugaskan, sudah dihitung, menunggu dihitung, masih dijahit per ukuran, dari alur produksi server); untuk laporan lama ada ringkasan langsung "laporan · dihitung · reject · sisa menunggu"; pesan salah isi menyebut angkanya (dihitung + reject melebihi laporan).

Mulai 1.5.14:

- **Kasbon mengurangi total slip gaji:** cicilan karyawan harian dipotong di slip yang rentangnya memuat tanggal potong (`coreCicilanPeriode`). Sebelumnya cicilan hanya cocok kalau nama periodenya sama persis, sehingga gaji yang dicatat dengan rentang (mis. 5–10 Okt) tidak terpotong oleh cicilan yang tersimpan sebagai minggu "2026-W41". Cicilan dari aplikasi lama tetap di periode asalnya. Formulir potong kasbon kini hanya jumlah, tanggal, keterangan.
- **Ubah kasbon dan cicilan:** aksi `ubahKasbon` (owner/admin) mengubah jumlah, tanggal, keterangan tanpa menghapus. Kasbon tidak boleh kurang dari yang sudah dicicil, cicilan tidak boleh melebihi sisa, baris penyesuaian dari aplikasi lama tidak bisa diubah, dan cicilan pada minggu gaji yang sudah ditandai dibayar terkunci.
- **Kasbon di slip upah tukang:** slip mingguan jahit/potong menulis "Potongan kasbon periode ini", "Upah bersih setelah potongan kasbon", dan sisa kasbon pada akhir periode. Di layar Upah > Slip mingguan ada tombol "Potong kasbon" dan keterangan sisa kasbon; formulir Bayar upah mengusulkan potongan sebesar potongan kasbon minggu berjalan (sekali saja).
- **Ukuran selesai QC:** kartu dan rincian PO memisahkan ukuran yang produksinya sudah selesai (dihitung, di-QC, tanpa perbaikan tertinggal) sebagai "Selesai QC"; ukuran itu tidak lagi bertanda aktif. Tombol "PO baru untuk barang ini" dari 1.5.13 dicabut.

Mulai 1.5.13:

- **Hitung fisik bertahap untuk laporan jahit lama:** laporan jahit dari aplikasi lama yang belum dihitung (baris "Sisa laporan jahit belum dihitung") boleh dihitung sebagian. Yang dihitung diterima dan slipnya terbit; sisanya otomatis menjadi baris menunggu baru (id asal + `s`, `imporSumber.sisaDari` menunjuk laporan asal) dengan tanggal laporan semula. Jumlah per ukuran tetap utuh: diterima + reject + sisa = laporan semula; hitungan yang melebihi laporan tetap ditolak. Sisa mewarisi ikatan pembayaran lama (`sourceInLegacySettlement`, tanda tahan di `corePayroll`), jadi perlakuan upahnya sama persis dengan sebelum perubahan ini. Laporan baru dari maklon tidak berubah: kalau dihitung lebih sedikit, tidak ada baris sisa.
- **Tanggal hitung:** formulir "Hitung & terima" punya isian tanggal (bawaan hari ini) dan `prosesSetor` menerima `tanggal`; tanpa isian itu tanggal laporan dipertahankan seperti sebelumnya.
- **PO baru untuk barang yang sama:** di rincian PO aktif, owner melihat tombol "PO baru untuk barang ini" untuk kasus satu ukuran sudah habis terjual sementara ukuran lain masih berjalan. PO lama tidak perlu diarsipkan; dua PO aktif untuk satu barang memang diperbolehkan server.

Mulai 1.5.12 (hanya tampilan): tab **Aktif** hanya berisi PO aktif; barang yang belum di-PO tampil di "Semua barang" saja. Kartu dan rincian PO menulis **"Harus dipotong"** untuk ukuran aktif yang belum ada hasil potongnya dan "Sudah dipotong" untuk sisanya, dan tabel per ukuran memberi tanda "harus dipotong". Ukuran aktif kini dibaca dari proyeksi potong server (`po.cutting`), sehingga PO yang ukurannya berasal dari data lama ikut terbaca; 1.5.11 hanya membaca `ukuranAktif` dan target.

Mulai 1.5.11:

- **Ukuran aktif terlihat:** kartu PO dan rincian PO menampilkan "Ukuran aktif" (ukuran yang dicentang saat PO dibuat; PO lama memakai ukuran yang punya target), dan baris ukuran itu diberi tanda "aktif" di tabel per ukuran.
- **Penugasan jahit tanpa slip:** setelah menyimpan penugasan, slip tidak lagi dibuka; slip untuk penjahit terbit setelah setorannya dihitung. Kalau masih ada pcs yang belum ditugaskan, formulir dibuka lagi untuk sisa itu supaya bisa langsung memilih penjahit berikutnya (satu ukuran untuk satu penjahit). Slip penugasan tetap tercatat dan bisa dibuka dari Maklon > Slip penugasan.
- **Hapus PO:** di tab Arsip ada tombol Hapus (`buangPO`). PO yang belum punya catatan produksi dihapus barisnya. PO yang sudah punya catatan potong, jahit, QC, atau upah tidak dibuang barisnya, karena upah dan stok yang sudah tercatat bergantung padanya; id-nya masuk pengaturan `poBuang` dan PO itu tidak tampil lagi di tab mana pun. Bisa dikembalikan lewat "Lihat" di bawah tab Arsip.

Mulai 1.5.10, rol hasil "Rinci rol" yang salah ketik bisa dibetulkan langsung: di kartu Stok bahan, owner mengetuk rolnya lalu mengubah berat (`ubahRinciRol`) atau menghapusnya. Ini hanya untuk rol rincian yang belum dipakai, dicadangkan, atau dikoreksi; selisihnya kembali ke, atau diambil dari, stok yang belum dirinci, sehingga total stok tetap. Rol dari invoice pembelian dan rol yang sudah dipakai tidak berubah lewat jalur ini.

Mulai 1.5.9:

- **Rol terlihat di Stok bahan, dan stok lama bisa dirinci per rol:** kartu bahan menampilkan rol yang tercatat beserta sisa kilonya, dan berapa kg yang belum punya rincian berat tiap rol. Stok dari aplikasi lama hanya mencatat total kg, jadi owner mengisi berat tiap rol lewat **Rinci rol** (`rinciStokRol`). Baris barunya berjenis `rinci`: tidak dihitung sebagai pembelian, sehingga saldo, pembelian, harga rata-rata, dan nilai bahan tidak berubah; yang dirinci hanya berpindah dari saldo lama ke rol yang bisa dipilih di PO dan Catat potong. Pemilih rol menawarkan "Isi berat tiap rol" langsung untuk bahan yang belum dirinci. Rincian yang belum dipakai bisa dihapus; yang sudah dipakai atau dicadangkan tetap.
- **Arsip PO:** "Hapus dari daftar" 1.5.8 menjadi **Arsipkan**. Ada tab **Arsip** di jajaran Semua barang / Aktif / Selesai / Batal, pilihan status "Arsipkan" di formulir Ubah PO, dan "Kembalikan dari arsip". Aksi `arsipPO` menambah atau mengeluarkan id dari pengaturan `poSembunyi` secara utuh; tidak ada baris yang dihapus, dan barang yang PO-nya diarsipkan kembali tampil "Belum PO".
- **Cadangan (backup):** Lainnya > Unduh cadangan menyalin semua tabel ke satu berkas JSON di perangkat owner (`getCadangan`, hanya membaca, per tabel dan dipotong per bagian). PIN, token, dan penghitung salah PIN tidak ikut. Berkas ini salinan pengaman; aplikasi tidak menyediakan pemulihan otomatis dari berkas tersebut.

Mulai 1.5.8:

- **Catat potong mengikuti stok rol:** tombol "Catat potong" pada PO yang bahannya sudah disiapkan langsung membuka persiapan itu (rol dan kilo tidak diketik ulang). Tanpa persiapan, owner memilih rol dari Stok bahan di formulir yang sama: kilo tiap rol terisi dari sisa rol, boleh dikurangi bila hanya dipakai sebagian, dan sisa kiloan / saldo lama bisa ditambahkan. `createPotong` menerima `potong.rencana` dari owner dan menulis persiapan bersama hasil potongnya (id tetap, kiriman ulang tidak menggandakan); "Ketik sendiri" tetap ada untuk bahan di luar stok.
- **Hapus PO selesai/batal:** PO yang sudah punya catatan produksi tidak dibuang; id-nya masuk pengaturan `poSembunyi` sehingga hilang dari daftar, bisa dikembalikan lewat "Yang dihapus". Catatan potong, jahit, QC, dan upah tidak berubah. PO tanpa catatan tetap dihapus sepenuhnya; PO aktif yang sudah berjalan ditolak.
- **Daftar PO:** tombol "Semua barang" di jajaran Aktif / Selesai / Batal memuat seluruh PO dan barang yang belum di-PO. Daftar dikelompokkan per seri, barang di daftar produk yang belum punya PO aktif ikut tampil dengan tombol "Buat PO", dan tiap tahap punya warna sendiri (belum dipotong, sudah dipotong, di penjahit, dihitung, QC, selesai, perlu diperiksa, batal).
- **Pembelian produk:** owner bisa menghapus order dari data lama atau yang masih "Perlu diperiksa" dari daftar (`cancelCommerceRecord` dengan `arsip`). Pembayaran dan penerimaan lamanya tidak dikoreksi atau dihitung ulang; order bisa dikembalikan dengan `restoreCommerceRecord` dari saringan "Dibatalkan".

Mulai 1.5.7:

- **Order pembelian bisa dikoreksi dan dihapus dari daftar.** Order yang dibuat di aplikasi ini boleh diedit walau sudah ada pembayaran atau penerimaan, dengan penjagaan di server: produk tidak boleh diganti, varian yang sudah diterima tidak boleh dihapus atau dikurangi di bawah jumlah yang diterima, total tidak boleh di bawah yang sudah dibayar, dan tanggal order tidak boleh sesudah transaksi pertama. Identitas produk dan supplier yang dibekukan saat order terbit dipertahankan. **Hapus** (owner) adalah pembatalan: dengan `voidAll: true` server mengoreksi semua pembayaran dan penerimaan yang masih berlaku dengan alasan yang sama (termasuk DP awal), lalu membatalkan order dalam satu kunci. Tidak ada baris yang dihapus dari Sheets; order yang dibatalkan hanya tampil lewat saringan status "Dibatalkan". Order dari data lama atau yang masih perlu diperiksa tetap tidak bisa diedit, dan hanya bisa dihapus selama belum ada pembayaran dan penerimaan. Nota penjualan tidak berubah.
- **Stok bahan:** kartu bahan yang habis ditaruh paling bawah; yang perlu diperiksa, kritis, dan menipis tetap di atas yang tersedia.
- **Slip upah:** bahan yang sama dari beberapa rol ditulis satu kali dengan jumlah total dan banyaknya rol; ukuran dan bahan menjadi rincian kecil di bawah nama barang (layar, cetak, dan PDF); lebar kolom disesuaikan. Angka tidak berubah.
- **Penugasan jahit:** tombol "Tugaskan hanya ukuran" mengisi satu ukuran dan mengosongkan ukuran lain, supaya tiap ukuran bisa diberikan ke penjahit yang berbeda. Aksi server tidak berubah.

Mulai 1.5.6, aplikasi **langsung terbuka setelah PIN** pada perangkat yang pernah dipakai akun itu. Perubahan ini hanya di tampilan; server tetap satu-satunya penentu sah-tidaknya PIN.

- **Salinan terkunci.** Selain salinan biasa (yang tetap dihapus saat keluar), data terakhir tiap akun disimpan terenkripsi di IndexedDB dengan kunci `pkl_<divisi>_<id pegawai>`. Isinya dienkripsi AES-GCM dengan kunci acak; kunci acak itu dibungkus kunci publik RSA-OAEP 2048 milik gembok; kunci pribadi gembok dibungkus kunci AES yang diturunkan dari PIN (PBKDF2-SHA256, 150.000 putaran, salt acak). PIN tidak disimpan. Gembok dibuat ulang setiap kali server menerima PIN (termasuk setelah ganti PIN di perangkat itu), dan salinan diperbarui setiap kali salinan biasa ditulis, cukup dengan kunci publik.
- **Saat PIN dikirim.** Permintaan `login` ke server tetap dikirim seperti biasa. Bersamaan dengan itu salinan terkunci dicoba dibuka dengan PIN yang sama; kalau terbuka, data terakhir ditampilkan dengan keterangan "Memeriksa PIN…". Selama itu tidak ada sesi: `req()` menolak semua permintaan, sinkron tidak berjalan, dan salinan tidak ditulis. Jawaban "diterima" memasang sesi lalu menyegarkan data di belakang layar; jawaban lain apa pun menutup tampilan itu, dan tanpa jawaban tampilan ditutup sendiri setelah 20 detik.
- **Kapan salinan dihapus.** PIN yang ditolak server tetapi membuka salinan (artinya PIN sudah diganti), akun dinonaktifkan atau sesi diakhiri server, dan perangkat disambungkan ke data pusat lain. Salah ketik tidak menghapus apa pun. Salinan dari versi tampilan lain atau lebih tua dari 14 hari tidak dipakai. Mode coba tidak menyimpan salinan.
- **Batas yang diketahui.** Orang yang memegang perangkat dan mengetahui PIN lama (setelah PIN diganti dari perangkat lain) dapat melihat data terakhir di perangkat itu sampai server menjawab, paling lama 20 detik per percobaan, dan percobaan pertama yang dijawab server menghapus salinannya. PIN 4–6 angka juga dapat ditebak di luar jaringan oleh orang yang menyalin isi penyimpanan perangkat; pakai PIN 6 angka dan kunci layar perangkat. Dengan sambungan terputus, salinan terkunci tidak membuka aplikasi.
- Ukuran di browser dengan server tiruan lokal berjeda 2,2 detik (data sintetis): masuk pertama 2,2 detik; masuk berikutnya setelah keluar, layar utama tampil sekitar 0,1 detik setelah PIN dikirim dan konfirmasi server datang 2,2 detik kemudian.

Mulai 1.5.5, **Pembelian produk** mengikuti cara kerja aplikasi sebelumnya.

- **Daftar order per supplier.** Order dengan supplier dan tanggal order yang sama (atau nama grup yang sama) tampil dalam satu kelompok dengan jumlah model, pcs, total, yang sudah dibayar, yang sudah diterima, dan sisa bayar. Order tunggal tampil seperti biasa.
- **Bayar grup.** Aksi `appendCommerceGroupPayment` mencatat satu pembayaran untuk 2–40 order sekaligus. Jumlahnya dibagi menurut sisa tagihan tiap order dalam rupiah bulat (`coreCommerceSplit`): jumlah bagian selalu sama dengan jumlah yang dibayar dan tidak ada bagian yang melebihi sisa ordernya. Tiap bagian adalah event pembayaran biasa dengan `groupId` yang sama, ditulis dalam satu penulisan, sehingga koreksi owner per order tetap berlaku. Permintaan membawa revisi setiap order; pengiriman ulang dengan ID yang sama tidak menambah pembayaran. Order yang riwayat nominalnya masih perlu diperiksa atau sudah dibatalkan tidak ikut.
- **Formulir Order baru** berurutan: supplier, produk dan harga, varian, lalu detail order. Supplier dan produk baru (dengan foto) ditambahkan dari formulir itu tanpa menutupnya; pilihan produk dibatasi pada supplier yang dipilih.
- **Gambar untuk supplier.** Dibuat di perangkat dengan kanvas (tanpa permintaan PDF ke server), untuk satu order, satu kelompok ("Nota gabungan"), atau semua order supplier itu yang belum selesai. Isinya kop, supplier, foto produk, varian dengan jumlah order / diterima / sisa, total, yang dibayar, sisa bayar, dan riwayat pembayaran. Varian yang hubungan penerimaannya masih perlu diperiksa ditulis "—", tidak ditebak. Setelah order baru disimpan, gambar ini langsung ditampilkan. Cetak dan PDF tetap ada.
- **Dibuka tanpa menunggu.** Sekitar 2,5 detik setelah data utama tampil, halaman pembelian dan nota diambil diam-diam satu kali per sesi masuk (hanya owner/admin). Keterangan di kepala halaman menulis "Memuat…" untuk permintaan baca dan "Menyimpan…" hanya untuk penulisan.
- **HPP produk.** Daftar model menampilkan foto (dari foto PO atau produk produksi yang sama) dan biaya kain, potong, dan jahit per pcs yang sudah diketahui. Aturan pemeriksaan biaya tidak berubah.
- **Potong.** "Perlu dipotong" hanya memuat PO yang masih ada sisanya (ukuran yang belum, belum ada potongan, atau belum sampai target). PO yang sudah habis dipotong tetapi catatannya sedang diperiksa owner pindah ke "Sudah dipotong".

Mulai 1.5.4, halaman **Pembelian produk** dan **Nota penjualan** tidak lagi membawa foto di dalam daftar dan tidak memuat ulang setelah setiap penyimpanan.

- **Foto produk pembelian.** Foto tetap disimpan utuh di catatan produk (`CommerceRecord.data.gambar`); tidak ada data yang dipindah. `getCommerceState` dan jawaban penyimpanan hanya membawa tanda `hasPicture`. UI menampilkan foto di daftar produk, daftar order, rincian order, dan formulir produk; fotonya diambil lewat `getCommerceImages` (paling banyak 12 produk per permintaan, hanya yang sedang tampil) lalu disimpan di IndexedDB perangkat dengan kunci `cm.<id>` dan nomor revisi produk. Server menyimpan tiap foto di cache per-gambar (`cm.<id>.<revisi>`), sehingga permintaan berulang tidak membaca tabel catatan. Produk yang disunting mendapat revisi baru, sehingga foto lama tidak pernah tampil untuk isi yang baru.
- **Daftar order seperti aplikasi sebelumnya.** Di atas daftar ada empat angka (order aktif, belum bayar, sudah diterima, belum diterima); order yang dibatalkan tidak dihitung dan tagihan yang masih perlu diperiksa tidak dijumlahkan. Tiap order menampilkan foto, model/warna, varian dengan jumlahnya, jumlah diterima, dan jumlah dibayar, dengan tombol **Bayar** dan **Terima** langsung di daftar. Tombol itu memakai formulir dan aturan yang sama dengan rincian order, dan tidak muncul bila tindakannya tidak diizinkan.
- **Simpan satu kali jalan.** Formulir mengirim `withState: true`; jawaban penyimpanan supplier, produk, order, nota, pembayaran, penerimaan, koreksi, dan pembatalan langsung memuat daftar terbaru (`commerce`). Kalau jawaban itu tidak ada atau tidak cocok dengan akun yang masuk, UI kembali mengambil daftar seperti 1.5.2. Identitas permintaan (ID, revisi, hash isi) tidak berubah, jadi pengiriman ulang tetap aman. HPP tidak memakai jalur ini.
- **Hitungan daftar.** Nama produk dan supplier setiap order dicari lewat satu indeks per permintaan (`coreCommerceLookup`). Sebelumnya setiap order mengurai ulang semua produk berikut fotonya.
- **Pemeriksaan akun.** Penulisan dan impor tetap membaca baris akun fisik. Daftar, foto, dan PDF memakai pemeriksaan akun yang sama dengan halaman lain (cache akun berversi dan daftar sesi), dengan batas 30 menit yang sama seperti dijelaskan pada 1.5.3 untuk perubahan sheet yang tidak diumumkan.
- **Buka seketika.** Daftar pembelian dan nota terakhir (tanpa foto) disimpan di IndexedDB perangkat dengan kunci `pks_cm_<modul>_<divisi>`, hanya dipakai untuk sesi masuk, akun, dan versi tampilan yang sama, dan dihapus bersama salinan data utama saat keluar. Salinan itu ditampilkan dengan keterangan sampai jawaban server datang; jawaban server selalu menggantikannya. Formulir tetap membawa nomor revisi, sehingga isian dari daftar lama ditolak server bila catatannya sudah berubah.
- Ukuran dengan data sintetis di Node (60 produk berfoto ±45 KB, 300 order, 600 transaksi): hitungan daftar turun dari ±600 ms menjadi ±50 ms dan jawaban dari ±3,0 MB menjadi ±0,44 MB; setelah menyimpan tidak ada permintaan kedua. Angka ini bukan pengukuran server langsung.

Mulai 1.5.3, jalur yang paling sering dipakai tidak lagi membuka spreadsheet. Paragraf 1.4.4–1.4.6 di bawah tetap berlaku kecuali bagian yang disebut di sini.

- **Status pemulihan riwayat.** Adaptor menyimpan petunjuk tahan lama di properti script `mig`. Nilai `0` berarti pembacaan fisik terakhir yang dilakukan *sambil memegang kunci* tidak menemukan pemulihan tertunda, dan sejak itu tab `Pengaturan` belum ditulis. Selama `0`, `getMigrationStatusFresh` tidak membaca Sheets, sehingga sinkron berkala, `getState`, dan transaksi biasa tidak membuka spreadsheet hanya untuk pemeriksaan ini. Setiap penulisan ke `Pengaturan` (append, update, remove, replace) menaikkan petunjuk menjadi `1` **sebelum** penulisan fisik pertama, dan penulisan dibatalkan bila properti tidak bisa ditulis. Pembaca tanpa kunci tidak pernah menurunkannya kembali; `onEdit` pada tab `Pengaturan` dan menu **Siapkan tab data** juga menaikkannya. Pemulihan yang terhenti di tengah jalan karena itu selalu meninggalkan petunjuk tidak pasti, dan permintaan berikutnya kembali membaca Sheets seperti sebelumnya. `checkpoint` tetap tanpa syarat.
- **Sesi masuk.** Sesi baru dicatat di properti script `s_<id pegawai>` (token acak saja, bukan PIN), bukan lagi di kolom `token`. Masuk dan keluar tidak menulis ke tab `Pegawai` dan tidak mengubah versi tabel maupun versi bisnis. Sesi lama yang masih ada di kolom `token` tetap berlaku sampai orangnya keluar. Penggantian PIN oleh owner, penonaktifan, dan perpindahan divisi menghapus semua sesi orang itu; batas `MAX_SESI` per orang tetap berlaku. Setiap permintaan tetap memeriksa token ke daftar sesi terkini. Menu spreadsheet **Aplikasi Produksi → Keluarkan semua perangkat** menghapus semua sesi tanpa mengubah PIN.
- **Pemeriksaan PIN.** PIN yang cocok dengan cache akun berversi langsung diterima tanpa membuka spreadsheet. Semua hasil lain — PIN tidak cocok, akun tidak ditemukan atau nonaktif, ada hitungan salah PIN atau kunci — diputuskan dari baris fisik, dan penghitung salah PIN tetap ditulis ke baris itu. Perubahan akun lewat aplikasi dan suntingan manual yang memicu `onEdit` menaikkan versi tabel akun sehingga cache lama tidak dipakai. **Batas yang diketahui:** perubahan sheet yang tidak diumumkan Google (misalnya menghapus baris akun secara langsung) baru berlaku setelah cache akun habis, paling lama 30 menit. Nonaktifkan akun dari aplikasi, atau jalankan menu **Siapkan tab data** bila sheet diubah langsung.
- **Satu kali jalan.** UI mengirim `stateIfWarm: true` bersama `deferState: true`. Kalau semua tabel untuk akun itu sudah ada di cache, jawaban `login` atau `bootstrap` langsung memuat `state`; kalau belum, jawabannya tetap bertahap seperti 1.4.4 sehingga pemeriksaan PIN tidak pernah menunggu pembacaan Sheets penuh. Klien yang tidak mengirim `stateIfWarm` tidak berubah.
- **Pemanasan.** Aksi `hangat` tidak memerlukan sesi dan hanya mengembalikan `{siap:true}`. Aksi ini mengisi cache tabel yang hilang. UI memanggilnya saat layar masuk tampil atau nama dipilih, paling sering empat menit sekali, dan tidak pernah saat sudah masuk.
- Pengukuran server langsung pada 8 Oktober 2026 sebelum perubahan ini (catatan eksekusi Apps Script, versi 1.5.2): permintaan tanpa pekerjaan sekitar 1,3–1,7 detik, sinkron "tidak ada perubahan" 2–3,5 detik, pemeriksaan sesi bertahap 3,8 detik, `getState` owner 2,3–2,4 detik dengan jawaban 1,5 MB. Lantai 1,3–1,7 detik berasal dari pemuatan kode setiap eksekusi dan tidak berubah oleh rilis ini.

Mulai 1.4.7, pemuatan seluruh riwayat memeriksa bahwa server benar-benar mengirim data lengkap. Respons terlambat tidak boleh menimpa versi yang lebih baru, mengganti kembali peran akun, atau mengganti riwayat lengkap dengan respons ringkas versi yang sama. Jika transaksi baru mengembalikan data ringkas, sinkron berikutnya mengambil riwayat lengkap kembali. Pratinjau dan proses cetak yang tertunda dibersihkan saat keluar atau berganti akun.

Pembelian saldo lama yang sudah dipakai atau dicadangkan untuk PO dilindungi saat edit, hapus, dan impor. Validasi dilakukan terhadap keseluruhan saldo yang diusulkan sebelum penulisan, termasuk perubahan satuan; saldo rol beridentitas tidak dapat dipakai untuk menutup kekurangan saldo lama. Kekurangan historis boleh tetap atau membaik, tetapi tidak boleh diperburuk. Pengiriman ulang setoran memeriksa peran dan kepemilikan sebelum mengembalikan catatan yang sudah ada.

Mulai 1.4.6, perubahan versi kode yang tidak mengubah kolom tidak memeriksa ulang seluruh header Sheets pada jalur masuk. Perubahan sesi, penghitung PIN salah, dan kunci akun tetap tersimpan serta memperbarui cache akun, tetapi tidak memaksa perangkat lain mengunduh ulang seluruh data produksi. Penggantian PIN, peran, status aktif, profil, dan perubahan produksi tetap memperbarui versi sinkronisasi. Pembacaan akun terbaru dan pemeriksaan token tetap diwajibkan.

Mulai 1.4.4, UI meminta login bertahap (`deferState: true`). Server memeriksa akun/PIN dari Sheets dan menyimpan sesi sebelum mengembalikan identitas terverifikasi, tanpa membaca tabel produksi di jalur login. Pemulihan sesi juga dapat memakai respons ringan yang memeriksa akun terbaru. Browser lalu meminta data satu kali dengan token tersebut; saat menunggu, halaman menunjukkan akun yang sudah masuk tanpa angka stok/upah kosong atau tombol transaksi. Jika pembacaan gagal, pengguna mencoba memuat data kembali tanpa mengirim PIN ulang. Respons yang terlambat setelah keluar/ganti akun diabaikan. Klien lama yang tidak meminta tahap ini tetap mendapatkan respons login lengkap.

Cache tabel produksi yang memakai versi data dipertahankan hingga enam jam agar jeda kerja tidak selalu memicu pembacaan ulang semua Sheets; umur cache akun tetap 30 menit. Perubahan melalui aplikasi, pengeditan Sheets yang memicu `onEdit`, dan checkpoint pemulihan tetap membatalkan versi lama. Cache dapat dibuang lebih awal oleh Google, sehingga pembacaan pertama dan latensi jaringan tetap memerlukan waktu. Pengujian hitungan panggilan atau akun sintetis tidak menjamin waktu masuk tertentu pada perangkat pengguna.

Proses masuk tidak lagi membaca ulang pengaturan dan cache tabel yang sama berkali-kali. PIN dan status akun dibaca langsung sekali dari Sheets; pengisian cache beberapa tabel digabung setelah permintaan selesai. Cache transaksi tetap mengikuti versi data yang berhasil disimpan. Perhitungan workflow dipakai bersama oleh ringkasan PO. Salinan sesi lokal juga dipakai saat membuka ulang aplikasi Apps Script, dengan pemeriksaan sesi/versi/divisi dan sinkronisasi ke server. Pembacaan penyimpanan lokal mempunyai batas waktu agar aplikasi tetap membuka layar masuk bila penyimpanan perangkat macet. PIN tetap diperiksa di server sebelum sesi baru dapat membuka data.

Browser dapat memakai `google.script.run.api(...)` saat disajikan oleh Apps Script, atau mengirim aksi ke web app Google Apps Script berakhiran `/exec`. Data pusat dirancang disimpan di Google Sheets oleh adaptor server yang sudah ada. Mode coba memakai penyimpanan perangkat.

`Server.gs` mempertahankan adaptor yang diamati pada project asli. Perubahan penyimpanan yang ditambahkan: nilai lebih dari 49.000 karakter ditolak sebelum penulisan baris (JSON snapshot tidak dipotong), patch divalidasi sebelum mengubah cache, dan cache dipisahkan menurut versi aplikasi serta fingerprint nama/tipe kolom. Impor memvalidasi kapasitas seluruh tabel dan pengaturan yang akan ditulis sebelum perubahan pertama, termasuk saat pratinjau. Kolom dibaca berdasarkan header; kolom baru ditambahkan di kanan tanpa memindahkan kolom lama, dan nilai pada kolom tambahan pengguna dipertahankan saat update/replace baris yang ID-nya sama.

Tes integrasi memakai adaptor asli dengan mock Sheets yang meniru rentang fisik, header yang berpindah, kolom tambahan, properties, cache, dan lock. Tes mencakup round-trip JSON, penolakan snapshot terlalu panjang, impor yang gagal validasi tanpa perubahan sebagian, siklus hitung/QC/pembayaran, serta baca ulang antar-request. Ini bukan bukti bahwa deployment aktif sudah diperbarui atau seluruh perilaku layanan Google telah diuji langsung; preflight juga bukan transaksi atomik untuk gangguan layanan di tengah penulisan beberapa tabel.

## Memperbarui project Apps Script yang sudah ada

1. Simpan salinan project Apps Script, konfigurasi/deployment, dan spreadsheet yang sedang dipakai. Catat deployment aktif agar versi sebelumnya dapat dipulihkan. Gunakan salinan spreadsheet dan project uji untuk validasi awal.
2. Jalankan `npm run build`, `npm run check`, dan `npm test`. Periksa tiga file dalam `apps-script` yang akan dipasang. Bandingkan dengan project tujuan bila kode server di sana telah berubah sejak source dibaca.
3. Pada project uji yang sebelumnya menaruh core dan adaptor sekaligus dalam `Kode.gs`, **ganti seluruh isi `Kode.gs` dengan isi `apps-script/Server.gs`**. Nama file di editor boleh tetap `Kode.gs`. Tambahkan satu file `Core.gs` berisi hasil `apps-script/Core.gs`, lalu ganti isi file HTML `Index.html` dengan `apps-script/Index.html`. Jangan menyisakan core lama atau membuat `Server.gs` kedua di samping `Kode.gs` yang sudah memuat fungsi adaptor yang sama: semua `.gs` berbagi namespace. Hasil akhirnya satu adaptor, satu core, dan satu UI.
4. Pertahankan binding spreadsheet, properties, izin akses, serta konfigurasi deployment yang sudah sesuai. Adaptor menggunakan spreadsheet terikat melalui `getActiveSpreadsheet()`, bukan spreadsheet ID baru. Pada request pertama, `pkSetup_` menambahkan tab/kolom schema yang belum ada; uji terlebih dahulu pada salinan data.
5. Uji round-trip baca/tulis pada **salinan data**, login/otorisasi tiap divisi, hitung fisik parsial, QC per ukuran, reject penuh, perbaikan, pembayaran sebelum/sesudah QC, dan pengiriman ulang transaksi. Pastikan slip pembayaran lama tetap terbaca serta BigSeller tidak menggandakan gudang.
6. Periksa pratinjau konverter terhadap backup yang hendak dipindahkan. Tidak ada impor otomatis saat build atau deployment. Bila ada hubungan sumber yang ambigu, selesaikan pemeriksaan data sebelum menerapkan impor.
7. Setelah validasi project uji selesai, pasang tiga file yang sama ke project tujuan menggunakan prosedur deployment yang berlaku. Perbarui versi deployment Apps Script yang memang dipakai link `/exec`; menyimpan kode editor saja belum memperbarui deployment versi tetap. Pastikan respons state memuat `workflowVersion: 2` dan UI/PWA memakai versi yang sesuai. Publikasi GitHub Pages hanya memperbarui halaman/PWA; publikasi itu tidak memperbarui project Apps Script.

Pemasangan kode tidak menjalankan impor atau memindahkan catatan aplikasi lama secara otomatis. Penyesuaian schema saat aplikasi diakses dapat menambahkan tab/kolom; karena itu backup dan pengujian salinan dilakukan lebih dahulu. Jangan mengasumsikan data aplikasi lama tersinkron langsung dengan aplikasi ini.

## Rilis 1.5.31 — pesanan supplier dan penerimaan

Pembelian ditampilkan satu kartu per identitas supplier, meliputi tanggal dan invoice berbeda. Buka pesanan untuk menambah order atau DP, mengedit rincian jumlah/harga/tanggal, dan melihat riwayat pembayaran. Tanggal serta catatan setiap order tetap tersimpan.

Riwayat barang menampilkan penerimaan bertahap, jumlah yang masih kurang, serta koreksi oleh owner. Contoh: diterima 290 dari 300 berarti sisa 10; penerimaan berikutnya dicatat sebagai tambahan, bukan total ulang. Koreksi menyimpan bukti sebelumnya tanpa mengubah pembayaran. Pembayaran grup dibatasi pada supplier yang sama; pengiriman ulang koreksi dengan isi berbeda ditolak.
