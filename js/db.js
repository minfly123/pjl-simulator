'use strict';
/* ===== Database kereta terpusat. Nama & relasi sebagai referensi; NOMOR, JADWAL, dan FORMASI adalah
   skenario simulasi fiktif, dan livery adalah representasi (bukan replika resmi). ===== */
const TRAIN_DB=(()=>{
  /* id, kategori, nama, nomor dasar, asal, tujuan, kelas, jumlah gerbong, lokomotif, livery */
  const jj=(id,name,no,from,to,cls,n,loco,lv,o={})=>({id,cat:'jj',name,no,from,to,cls,n,loco,lv,...o});
  const L=(body,roof,a,b,door,seat,pattern,win)=>({body,roof,a,b,door,seat,pattern,win});
  const DB=[
    {id:'merak',cat:'lokal',name:'KA LOKAL MERAK',no:301,from:'Rangkasbitung',to:'Merak',cls:'Ekonomi Lokal',n:6,loco:['hood',0xe8a21a,0x2d3640],lv:L(0xf0ead8,0x8d9296,0xe8781a,0x2d3640,0xe8781a,0xc4621a,'sabuk','eko')},
    {id:'pangrango',cat:'lokal',name:'KA PANGRANGO',no:221,from:'Bogor',to:'Sukabumi',cls:'Eksekutif & Ekonomi',n:5,loco:['aero',0xf2f4f5,0x1f7a4d],lv:L(0xdfe6e2,0x7f8a86,0x1f7a4d,0x8cc63f,0x1f7a4d,0x23674a,'gelombang','eks')},
    {id:'siliwangi',cat:'lokal',name:'KA SILIWANGI',no:241,from:'Sukabumi',to:'Cipatat',cls:'Ekonomi',n:4,loco:['hood',0x1d5fa8,0xf4f4f4],lv:L(0xe9eef4,0x8d9296,0x1d5fa8,0xf2c21a,0x1d5fa8,0x1d4f8f,'dua','eko')},
    jj('bromo','ARGO BROMO ANGGREK',1,'Gambir','Surabaya Pasarturi','Eksekutif & Luxury',12,['modern',0xf4f4f4,0x14315f],L(0xc9ced3,0x6d7378,0x14315f,0xb8860b,0x14315f,0x14315f,'sabuk','suite'),{extra:['luxury','makan']}),
    jj('lawu','ARGO LAWU',11,'Gambir','Solo Balapan','Eksekutif',10,['modern',0xf4f4f4,0xa81f24],L(0xd5d8db,0x8d9296,0xa81f24,0x2b2d30,0xa81f24,0x8a2028,'gelombang','eks'),{extra:['makan']}),
    jj('dwipangga','ARGO DWIPANGGA',13,'Gambir','Solo Balapan','Eksekutif',11,['aero',0xf4f4f4,0x6b2d8c],L(0xd9d6de,0x8d9296,0x6b2d8c,0xd4af37,0x6b2d8c,0x5b2a78,'diagonal','eks'),{extra:['luxury','makan']}),
    jj('semeru','ARGO SEMERU',17,'Gambir','Surabaya Gubeng','Eksekutif',11,['modern',0xe9edf0,0x0f6e78],L(0xcfd8da,0x7c8488,0x0f6e78,0x9fd3d8,0x0f6e78,0x0f5f68,'blok','eks'),{extra:['makan']}),
    jj('bima','BIMA',49,'Gambir','Surabaya Gubeng','Eksekutif & Suite',12,['modern',0x1b2a55,0xc9a227],L(0x1f2e5c,0x555b66,0xc9a227,0xf4f4f4,0xc9a227,0x6e5718,'dua','suite'),{extra:['luxury','makan']}),
    jj('gajayana','GAJAYANA',51,'Gambir','Malang','Eksekutif',11,['aero',0xf2f2f2,0x2a7a3b],L(0xe5e2d3,0x7a7f70,0x2a7a3b,0xc9a227,0x2a7a3b,0x276a36,'sabuk','eks'),{extra:['makan']}),
    jj('taksaka','TAKSAKA',67,'Gambir','Yogyakarta','Eksekutif',9,['hood',0xc0392b,0xf4f4f4],L(0xf2f2f0,0x8d9296,0xc0392b,0x1c1e22,0xc0392b,0xa8322a,'diagonal','eks'),{extra:['makan']}),
    jj('turangga','TURANGGA',79,'Bandung','Surabaya Gubeng','Eksekutif',10,['modern',0xf4f4f4,0x8a5a2b],L(0xd8cfc0,0x80776a,0x6e431f,0xd9a514,0x6e431f,0x70451f,'gelombang','eks'),{extra:['makan']}),
    jj('lodaya','LODAYA',81,'Bandung','Solo Balapan','Eksekutif & Ekonomi',9,['hood',0x1e8ad6,0xf4f4f4],L(0xc9ced3,0x8d9296,0x1e8ad6,0xf07818,0x1e8ad6,0x1d6fb0,'blok','mix'),{extra:['makan']}),
    jj('matarmaja','MATARMAJA',271,'Pasar Senen','Malang','Ekonomi',9,['hood',0x34607a,0xf2c21a],L(0xb8bdc2,0x70757a,0xf07818,0x34607a,0x34607a,0x34607a,'sabuk','eko')),
    jj('brantas','BRANTAS',117,'Pasar Senen','Blitar','Ekonomi',10,['aero',0xe8a21a,0x333333],L(0xe8e3d0,0x8d9296,0xd9a514,0x333333,0xd9a514,0x8a6a14,'dua','eko')),
    jj('kertajaya','KERTAJAYA',253,'Pasar Senen','Surabaya Pasarturi','Ekonomi',12,['modern',0xf07818,0xf4f4f4],L(0xf0f1f2,0x8d9296,0xf07818,0x1d3f8f,0xf07818,0x1d3f8f,'gelombang','eko')),
    jj('jayabaya','JAYABAYA',91,'Pasar Senen','Malang','Eksekutif & Ekonomi',11,['aero',0x178a5a,0xf4f4f4],L(0xc9ced3,0x6d7378,0x178a5a,0xf2c21a,0x178a5a,0x1a6b4a,'diagonal','mix'),{extra:['makan']}),
    jj('dharmawangsa','DHARMAWANGSA',131,'Pasar Senen','Surabaya Pasarturi','Eksekutif & Ekonomi',10,['hood',0x7d2248,0xf4f4f4],L(0xe8dfe2,0x8d9296,0x7d2248,0xc9a227,0x7d2248,0x6e1f40,'blok','mix'),{extra:['makan']}),
    jj('fajar','FAJAR UTAMA YOGYA',111,'Pasar Senen','Yogyakarta','Eksekutif & Ekonomi',9,['modern',0x20a0b8,0xffd21a],L(0xf2efe4,0x8d9296,0x20a0b8,0xf05a28,0x20a0b8,0x1c7f92,'dua','mix'),{extra:['makan']}),
    {id:'krl8',cat:'krl',name:'COMMUTER LINE BOGOR',no:1001,from:'Jakarta Kota',to:'Bogor',cls:'Komuter',n:8,set:'TM-08',lv:{stripe:0xd21f26,stripe2:0xffd21a,face:0xd21f26}},
    {id:'krl10',cat:'krl',name:'COMMUTER LINE CIKARANG',no:1401,from:'Angke',to:'Cikarang',cls:'Komuter',n:10,set:'TM-10',lv:{stripe:0x1b75bc,stripe2:0x7fd0f0,face:0x1b75bc}},
    {id:'krl12',cat:'krl',name:'COMMUTER LINE BOGOR',no:1201,from:'Jakarta Kota',to:'Bogor',cls:'Komuter',n:12,set:'TM-12',lv:{stripe:0xd21f26,stripe2:0xffd21a,face:0xd21f26}},
    {id:'bara',cat:'batubara',name:'KA BARANG BATUBARA',no:3001,from:'Terminal Muatan',to:'PLTU Pesisir',cls:'Angkutan Batubara',n:[30,40]},
    {id:'peti',cat:'datar',name:'KA PETI KEMAS',no:2501,from:'Depo Kontainer',to:'Pelabuhan',cls:'Angkutan Gerbong Datar',n:[16,24]},
    {id:'aneka',cat:'campuran',name:'KA BARANG CAMPURAN',no:2701,from:'Kawasan Industri',to:'Pelabuhan',cls:'Angkutan Campuran',n:[14,20]}
  ];
  /* lokomotif model 3D per layanan (konfigurasi dunia game fiktif). Layanan tanpa entri memakai model lama. */
  const ENG={cc201:'fajar merak pangrango siliwangi bara peti',cc206:'bromo lawu dwipangga semeru bima gajayana taksaka turangga lodaya matarmaja brantas kertajaya jayabaya dharmawangsa'};
  for(const[e,ids]of Object.entries(ENG))for(const id of ids.split(' ')){const s=DB.find(x=>x.id===id);if(s)s.eng=e;}
  /* varian gerbong: ekonomi generasi baru dan bisnis */
  for(const id of['kertajaya','jayabaya','dharmawangsa'])DB.find(x=>x.id===id).ng=true;
  Object.assign(DB.find(x=>x.id==='fajar'),{biz:true,cls:'Eksekutif & Bisnis'});
  return DB;
})();
const dbById=id=>TRAIN_DB.find(s=>s.id===id);
const plateList=TRAIN_DB.filter(s=>s.lv);
