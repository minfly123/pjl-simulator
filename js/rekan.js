'use strict';
/* ===== Mas Bagas: petugas cadangan (dewasa) yang datang siang/sore, bisa diajak ngobrol dan menjaga palang ===== */
const Rekan={
  JAM:[[11,14],[15,18.5]],AKRAB:3,
  CERITA:['Saya dulu jaga di perlintasan dekat sawah. Sepi, tapi keretanya kencang-kencang. Sejak itu saya tidak pernah meremehkan bunyi genta.',
    'Kopi warung sebelah enak, lho. Tapi jangan ditinggal ngopi kalau lampu indikator sudah menyala.',
    'Kereta berat tidak bisa berhenti mendadak. Makanya semboyan merah harus dikibarkan sejauh mungkin.',
    'Anak saya cita-citanya jadi masinis. Saya bilang, belajar yang rajin, dan jangan pernah terobos palang.',
    'Sore begini pengendara suka buru-buru pulang. Peluitnya disiapkan, ya.'],
  reset(){const keep=this.akrab;Object.assign(this,{node:null,state:'pergi',auto:false,iClosed:false,wait:0,warned:false,x:0,z:0,i:0,forced:0});
    if(keep===undefined){try{this.akrab=+localStorage.getItem('pjl_akrab')||0;}catch(e){this.akrab=0;}}else this.akrab=keep;},
  jamDinas(h){return this.JAM.some(([a,b])=>h>=a&&h<b);},
  keretaDekat(){return Sim.trains.some(t=>t.head-t.len<10);},
  come(){if(this.node)return;const n=this.node=makePerson({shirt:0x2b4f7a,pants:0x1f2a3a,vest:true,hat:0xffffff});
    this.x=n.x=LOC.hw+1.8;this.z=n.z=-34;n.y=.16;Sim.layer.add(n);this.state='datang';Sim.note('Mas Bagas, petugas cadangan, datang ke pos.','good');},
  step(tz,dt){const d=tz-this.z,s=1.7*dt;this.z+=clamp(d,-s,s);const n=this.node;n.z=this.z;n.ry=d>0?0:Math.PI;posePerson(n,'walk',dt,1.6);return Math.abs(d)<.05;},
  update(dt){
    if(!Sim.shift)return;if(this.forced>0)this.forced-=dt;
    const here=this.jamDinas(Sim.hour)||this.forced>0;
    if(!this.node){if(here)this.come();return;}
    const n=this.node;
    if(this.state==='datang'){if(this.step(-10.4,dt)){this.state='diam';n.ry=-Math.PI/2;Sim.note('Mas Bagas menunggu di depan pos. Dekati untuk mengobrol.','');}return;}
    if(this.state==='pulang'){if(this.step(-40,dt)){Sim.layer.remove(n);this.node=null;this.state='pergi';}return;}
    /* pamit hanya setelah perlintasan aman */
    if(!here&&!this.keretaDekat()&&!Sim.barCmd){if(this.auto)Sim.note('Mas Bagas: "Jam bantu saya habis. Palang kamu pegang lagi, ya!"','warn');else Sim.note('Mas Bagas pamit pulang.','');this.auto=false;this.state='pulang';return;}
    posePerson(n,App.state==='talk'&&Talk.who===this?'talk':this.auto?'point':'idle',dt);
    if(this.auto)this.jaga(dt);},
  /* mode otomatis: tutup saat ada kereta, buka setelah semua lewat */
  jaga(dt){
    const need=this.keretaDekat();
    if(Sim.glitch==='panel'){if(!this.warned&&(need||Sim.barCmd)){this.warned=true;Sim.note('Mas Bagas: "Panel macet! Cepat reset sekring di dinding pos!"','bad');}return;}
    this.warned=false;
    if(need&&!Sim.barCmd){this.wait+=dt;if(this.wait>2.5){this.wait=0;const t=Sim.trains.find(t=>t.head-t.len<10);if(Sim.pressClose()){this.iClosed=true;if(!Sim.siren)Sim.pressSiren();Sim.note(`Mas Bagas menutup palang untuk ${t.name}.`,'good');}}}
    else if(!need&&Sim.barCmd&&this.iClosed){this.wait+=dt;if(this.wait>2){this.wait=0;if(Sim.pressOpen()){this.iClosed=false;Sim.note('Mas Bagas membuka palang. Kereta sudah lewat.','good');}}}
    else this.wait=0;},
  jadwal(){const t=Sim.trains.find(t=>t.head<0);if(t)return`${t.name} sedang menuju ke sini dari ${t.dir<0?'kiri':'kanan'}, kira-kira ${Math.max(0,Math.round(-t.head/Math.max(t.v,1)))} detik lagi.`;
    const x=Sim.next;return x&&Sim.hour<21?`Berikutnya ${x.name} No. ${x.no}, dari ${x.dir<0?'kiri':'kanan'} di jalur ${x.jalur}, sekitar pukul ${Sim.clockAt(x.sched)}.`:'Jadwal hari ini sudah habis.';},
  /* ---------- dialog teks dengan efek ketik (tanpa suara orang) ---------- */
  say(text){clearInterval(this.typing);const el=$('talkText');let k=0;el.textContent='';
    const done=()=>{clearInterval(this.typing);el.textContent=text;};el.onclick=done;
    this.typing=setInterval(()=>{el.textContent=text.slice(0,++k);if(k%2===0)Audio3.tone({f:700+Math.random()*250,type:'square',v:.025,d:.025});if(k>=text.length)clearInterval(this.typing);},28);},
  menu(){const list=[
      ['Ngobrol',()=>{this.say(this.CERITA[this.i++%this.CERITA.length]);if(this.akrab<this.AKRAB){this.akrab++;try{localStorage.setItem('pjl_akrab',this.akrab);}catch(e){}if(this.akrab===this.AKRAB)UI.toast('Kalian sudah akrab. Mas Bagas sekarang bisa dimintai tolong.','good');}}],
      ['Jadwal kereta?',()=>this.say(this.jadwal())],
      this.auto?['Palang saya pegang lagi',()=>{this.auto=false;this.say('Siap. Palang di tanganmu. Hati-hati, ya.');this.menu();},true]
      :['Tolong jaga palang',()=>{if(this.akrab<this.AKRAB){this.say(`Kita ngobrol dulu, biar saya paham kebiasaan di pos ini. (Akrab ${this.akrab}/${this.AKRAB})`);return;}
        this.auto=true;this.iClosed=!!Sim.barCmd;this.say('Siap! Palang saya yang urus. Kamu awasi rel, beri semboyan, dan bantu kalau ada yang mogok atau celaka.');this.menu();},true]];
    Talk.options(list);},
  open(){Talk.open(this,'Mas Bagas',this.auto?'Aman, palang saya awasi.':this.akrab?'Halo lagi! Bagaimana perlintasan hari ini?':'Halo, saya Bagas, petugas cadangan. Siang dan sore saya bantu-bantu di pos ini.');}
};
