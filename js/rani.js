'use strict';
/* ===== Rani: NPC spesial fiksi (dewasa), datang siang/sore, menyapa dan bisa diajak ngobrol ===== */
const Rani={
  JAM:[[11.5,13.5],[15.5,18.2]],meshes:null,img:null,
  preload(){return new Promise((ok,no)=>{if(!window.RANI_MODEL)return ok();const im=this.img=new Image();im.onload=ok;im.onerror=()=>no(new Error('Tekstur NPC gagal dimuat'));im.src=RANI_MODEL.tex;});},
  build(){
    if(this.meshes)return;const M=RANI_MODEL,raw=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;};
    const uv=new Uint16Array(raw(M.uv)),idx=new Uint16Array(raw(M.idx)),tex=GFX.texture2D(this.img);
    this.meshes=M.frames.map(f=>{const p=new Int16Array(raw(f.p)),n=new Int8Array(raw(f.n)),v=new Float32Array(M.n*15);
      for(let i=0;i<M.n;i++){const q=i*15;for(let k=0;k<3;k++){v[q+k]=p[i*3+k]/1000;v[q+3+k]=n[i*3+k]/127;v[q+8+k]=.86;}v[q+6]=uv[i*2]/65535;v[q+7]=uv[i*2+1]/65535;v[q+11]=-1;v[q+12]=.75;}
      const m=GFX.mesh(v,idx);m.tex2=tex;return m;});},
  reset(){Object.assign(this,{node:null,state:'pergi',t:0,greeted:false,forced:0,x:0,z:0,home:10.5,strollT:12,q:0});},
  jamMain(h){return this.JAM.some(([a,b])=>h>=a&&h<b);},
  come(){if(this.node||!window.RANI_MODEL)return;this.build();this.node=new Node3(this.meshes[0]);this.node.far=150;
    this.x=LOC.hw+1.75;this.z=34;Sim.layer.add(this.node);this.state='datang';this.greeted=false;},
  step(tz,dt){const d=tz-this.z,s=1.25*dt;this.z+=clamp(d,-s,s);if(Math.abs(d)>.05)this.ry=d>0?0:Math.PI;return Math.abs(d)<=.05;},
  update(dt){
    if(!Sim.shift)return;if(this.forced>0)this.forced-=dt;
    const here=this.jamMain(Sim.hour)||this.forced>0;
    if(!this.node){if(here)this.come();return;}
    this.t+=dt;let anim='idle';const dx=Player.x-this.x,dz=Player.z-this.z,dist=Math.hypot(dx,dz);
    const talking=App.state==='talk'&&Talk.who===this,face=()=>{this.ry=Math.atan2(dx,dz);};
    if(!here&&!talking&&this.state!=='pulang')this.state='pulang';
    if(this.state==='datang'){anim='walk';if(this.step(this.home,dt)){this.state='santai';this.ry=-Math.PI/2;}}
    else if(this.state==='pulang'){anim='walk';if(this.step(38,dt)){Sim.layer.remove(this.node);this.node=null;this.state='pergi';return;}}
    else if(this.state==='menyapa'){anim='wave';face();this.waveT-=dt;if(this.waveT<=0)this.state='santai';}
    else if(this.state==='jalan'){anim='walk';if(talking||dist<3.2){this.state='santai';}else if(this.step(this.goal,dt)){this.state='santai';this.ry=-Math.PI/2;}}
    else{if(talking||dist<5){face();if(!this.greeted&&dist<7.5){this.greeted=true;this.state='menyapa';this.waveT=2.6;UI.toast('Rani: “Halo, Kak! Rani di sini, mampir bawa semangat!”','good');}}
      else{this.strollT-=dt;if(this.strollT<0){this.strollT=rand(14,28);this.goal=rand(9,15);this.state='jalan';}}}
    const n=this.node;n.x=this.x;n.z=this.z;n.y=.14;n.ry=this.ry||0;
    n.mesh=this.meshes[anim==='walk'?4+Math.floor(this.t*15)%16:anim==='wave'?20+Math.floor(this.t*10)%8:Math.floor(this.t*2.2)%4];},
  bisaBicara(){return this.node&&this.state!=='datang'&&this.state!=='pulang';},
  open(){this.greeted=true;Talk.open(this,'Rani',this.q?'Eh, ketemu lagi! Mau tanya apa?':'Halo! Aku Rani, 22 tahun. Sering lewat sini kalau siang atau sore.');},
  menu(){Talk.options([
    ['Lagi ngapain?',()=>this.acak(['Habis dari warung, beli es teh. Panasnya minta ampun.','Jalan sore sambil lihat kereta lewat. Seru, lho.','Nunggu teman, sekalian cari angin di dekat pos.'])],
    ['Cerita soal kamu',()=>this.acak(['Aku kuliah desain, sambil sesekali nyanyi di kafe.','Aku suka menggambar stasiun tua. Bangunannya cantik-cantik.','Dulu aku takut suara klakson lokomotif. Sekarang malah ditunggu.'])],
    ['Kereta berikutnya?',()=>Talk.say(Rekan.jadwal().replace('Jadwal hari ini sudah habis.','Sepertinya sudah tidak ada jadwal lagi hari ini.'))],
    ['Tips di perlintasan',()=>this.acak(['Kalau sirene bunyi, berhenti. Lima menit menunggu jauh lebih murah daripada celaka.','Jangan berhenti di atas rel, walaupun antrean macet.','Lihat kanan kiri. Bisa saja ada kereta kedua dari arah lain.'])],
    ['Semangati aku',()=>this.acak(['Semangat, Kak! Banyak orang pulang selamat karena palangmu.','Kerjamu penting. Jangan lupa minum, ya.','Satu shift lagi selesai. Kamu pasti bisa!'])]]);this.q++;},
  acak(l){Talk.say(l[Math.floor(Math.random()*l.length)]);}
};
/* dialog teks bersama untuk NPC (efek ketik, tanpa suara orang) */
const Talk={who:null,
  open(who,name,hello){this.who=who;UI.open('talk','talk');$('talkName').textContent=name;who.menu();this.say(hello);},
  say(text){Rekan.say(text);},
  options(list){const box=$('talkOpts');box.innerHTML='';for(const[label,fn,main]of[...list,['Sampai nanti',()=>UI.close()]]){const b=document.createElement('button');b.className='btn small'+(main?' primary':'');b.textContent=label;b.onclick=()=>{Audio3.click();fn();};box.appendChild(b);}}
};
