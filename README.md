# PJL Simulator 2.7

Game 3D penjaga perlintasan kereta api, berjalan di browser tanpa instalasi dan tanpa proses build.

## Menjalankan
Buka `index.html`, atau unggah isi folder ini ke GitHub lalu impor di Vercel (Framework Preset: **Other**, tanpa build command). `index.html` harus berada di akar repositori.

## Kontrol
- Desktop: WASD berjalan, mouse melihat, E interaksi, F pakai, 1-3 inventory, R radio, B buku laporan, C CCTV (di dalam pos), Esc jeda.
- HP: geser sisi kiri untuk berjalan, sisi kanan untuk melihat, ketuk tombol. Tombol **Putar Layar** masuk layar penuh dan mendatar.

## Baru di 2.0 / 2.1
- Radio antarpetugas, buku laporan dinas, cuaca dinamis, siklus pagi sampai malam.
- Tiga lokasi: Perkotaan, Pinggiran Kota, Kawasan Industri.
- Database kereta (`js/db.js`): KA lokal, jarak jauh, KRL 8/10/12 SF, batubara, peti kemas, barang campuran.
- Jadwal berjeda: minimal 60 detik palang terbuka sebelum kereta berikutnya diumumkan, dengan jam ramai dan renggang. Sesekali (maksimal 2 per dinas) ada persilangan dua kereta dalam satu penutupan palang.

## Baru di 2.7
- Rani, NPC spesial (karakter fiksi dewasa) dengan animasi jalan dan melambai. Menyapa dan bisa diajak ngobrol.

## Baru di 2.6
- Mobil pribadi diganti model Nissan Skyline dengan beberapa warna.
- Mas Bagas, petugas cadangan yang datang siang dan sore. Bisa diajak ngobrol, memberi info jadwal, dan setelah akrab menjaga palang secara otomatis.

## Baru di 2.5
- Model angkot dan truk diganti dengan model 3D baru.

## Baru di 2.4
- Ketuk label cuaca di layar (atau tombol T) untuk memilih cuaca, atau kembali ke Otomatis.
- Urutan dan komposisi kereta diacak di setiap dinas, jumlah gerbong juga bervariasi.
- Kereta tidak berhenti sendiri saat palang terbuka. Semboyan merah butuh waktu reaksi dan jarak pengereman.
- Kereta tidak bisa ditembus. Jika palang tidak ditutup dan ada yang tertemper: ending "Ditahan Polisi".
- Tombol "Join saluran" di halaman awal.

## Baru di 2.3
- Warung makan khas Indonesia di tiap lokasi, lengkap dengan pedagang dan pembeli.
- Honda Sonic 150R menggantikan model motor lama (pengendara tetap ada).
- Model bus baru, ditambah taksi dan bajaj di lalu lintas.
- Model disederhanakan agar ringan di ponsel. Ambulans masih model lama.

## Kredit model & lisensi (baca sebelum membagikan)
| Model | Pembuat | Lisensi Sketchfab |
|---|---|---|
| CC 201 | hafi3D | CC-BY-4.0 |
| CC 206 | pucohensap | CC-BY-4.0 |
| Warung | reihan219 | CC-BY-4.0 |
| Bus | Jean-llace cars / JeanWallace10 | CC-BY-4.0 |
| Taksi | asian3dmodel | CC-BY-4.0 |
| Angkot | ArtDha | CC-BY-4.0 |
| Truk | Cubic Studio | CC-BY-4.0 |
| Mobil Skyline | ilvskf | CC-BY-4.0 |
| Karakter Rani (“Meshy AI Idol Character”) | tidak tercantum | tidak tercantum, cek sumbernya |
| Honda Sonic 150R | RevArtworks | Sketchfab Standard |
| Bajaj | Batrish | Sketchfab Standard |

CC-BY mewajibkan atribusi. Lisensi Sketchfab Standard tidak mengizinkan file modelnya dibagikan ulang secara terbuka
(misalnya repo GitHub publik). Untuk rilis publik, pastikan hakmu atas Sonic dan bajaj, atau hapus `js/model_sonic.js`
dan `js/model_bajaj.js` beserta baris `<script>`-nya di `index.html` (motor kembali ke model lama; hapus juga `bajaj` dari `mix` di `js/locations.js`).

## Baru di 2.2
- Lokomotif CC 201 dan CC 206 dari model 3D (GLB) yang disederhanakan untuk HP: `js/model_cc201.js`, `js/model_cc206.js`. Roda berputar, lampu depan putih, lampu belakang merah.
- CC 201: Fajar Utama, Lokal Merak, Pangrango, Siliwangi, batu bara, flat wagon (peti kemas). CC 206: 14 KA jarak jauh lainnya. KA barang campuran belum punya konfigurasi dan tetap memakai lokomotif lama.
- Sambungan lokomotif-gerbong dirapatkan, detail gerbong ditambah, ekonomi generasi baru dan bisnis. Fajar Utama kini Eksekutif & Bisnis.
- Pilihan grafis Ultra.

## Catatan
Model, warna, nomor, dan jadwal kereta bersifat fiktif/representasi, bukan replika resmi. Semua suara disintesis di browser. iPhone tidak mendukung layar penuh dan kunci orientasi di Safari; di sana tampilan hanya diputar.
