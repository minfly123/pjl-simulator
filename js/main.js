'use strict';
/* ===== Pemain, kontrol, antarmuka, kamera, CCTV, loop utama ===== */
const $=id=>document.getElementById(id);
const TOUCH=('ontouchstart'in window)||navigator.maxTouchPoints>0;
/* Layar lanskap: fullscreen + kunci orientasi; bila peramban menolak, tampilan diputar lewat CSS. */
const View={force:false,
  on(){return this.force&&innerHeight>innerWidth;},
  w(){return this.on()?innerHeight:innerWidth;},h(){return this.on()?innerWidth:innerHeight;},
  x(e){return this.on()?e.clientY:e.clientX;},y(e){return this.on()?innerWidth-e.clientX:e.clientY;},
  apply(){const r=this.on(),b=document.body,root=document.documentElement;
    b.classList.toggle('rot90',r);
    b.style.width=r?innerHeight+'px':'';b.style.height=r?innerWidth+'px':'';b.style.transform=r?`translate(${innerWidth}px,0) rotate(90deg)`:'';
    root.style.setProperty('--vw',this.w()/100+'px');root.style.setProperty('--vh',this.h()/100+'px');
    for(const sh of document.styleSheets){let rules;try{rules=sh.cssRules;}catch(e){continue;}
      for(const m of rules){if(!m.media)continue;if(m.orig===undefined)m.orig=m.media.mediaText;const q=/max-height:\s*(\d+)px/.exec(m.orig);if(q)m.media.mediaText=r?(this.h()<=+q[1]?'all':'not all'):m.orig;}}
    const el=document.getElementById('rotate');el.hidden=!(TOUCH&&innerHeight>innerWidth&&!this.force);},
  async landscape(){const el=document.documentElement,limit=p=>Promise.race([p,new Promise(res=>setTimeout(res,800))]);
    try{const f=el.requestFullscreen||el.webkitRequestFullscreen;if(f&&!document.fullscreenElement&&!document.webkitFullscreenElement)await limit(f.call(el,{navigationUI:'hide'}));}catch(e){}
    try{await limit(screen.orientation.lock('landscape'));}catch(e){}
    this.force=true;this.apply();dispatchEvent(new Event('resize'));}
};
const Settings={volume:80,quality:TOUCH?'sedang':'tinggi',sens:100,minutes:48,sirenAuto:'selalu',voice:'ya',location:'B'};
try{Object.assign(Settings,JSON.parse(localStorage.getItem('pjl-settings')||'{}'));}catch(e){}
if(![25,48,65].includes(+Settings.minutes))Settings.minutes=48;
const saveSettings=()=>{try{localStorage.setItem('pjl-settings',JSON.stringify(Settings));}catch(e){}};

const Player={x:10.6,z:-10.4,y:.18,yaw:0,pitch:-.3,signal:null,slot:0,ready:false,bob:0,stepT:0,busy:null,
  reset(){Object.assign(this,{x:POS.x0+2.4,z:-10.3,y:.18,yaw:.05,pitch:-.33,slot:0,signal:null,busy:null});UI.hotbar();},
  respawn(){this.x=POS.x0+2.4;this.z=-10.3;this.yaw=0;this.pitch=-.2;UI.flash();},
  fwd(){const cp=Math.cos(this.pitch);return[Math.sin(this.yaw)*cp,Math.sin(this.pitch),Math.cos(this.yaw)*cp];},
  eye(){return[this.x,this.y+1.62+Math.sin(this.bob)*.025,this.z];},
  inside(){return this.x>POS.x0&&this.x<POS.x1&&this.z>POS.z0&&this.z<POS.z1;},
  boxes(){const b=Sim.W.walls.slice();for(const v of Sim.vehicles)if(Math.abs(v.s*v.dir-this.z)<8&&v.state!=='wreck')b.push({x0:v.x-v.w/2,x1:v.x+v.w/2,z0:v.s*v.dir-v.len/2,z1:v.s*v.dir+v.len/2});
    for(const t of Sim.trains){const tz=t.z;if(Math.abs(this.z-tz)<3&&t.v<=2){const a=t.dir*t.head,c=t.dir*(t.head-t.len);b.push({x0:Math.min(a,c),x1:Math.max(a,c),z0:tz-1.55,z1:tz+1.55});}}
    return b;},
  move(dt){
    let mx=Input.mx,mz=Input.my;const k=Input.keys;if(k.KeyW||k.ArrowUp)mz+=1;if(k.KeyS||k.ArrowDown)mz-=1;if(k.KeyD||k.ArrowRight)mx+=1;if(k.KeyA||k.ArrowLeft)mx-=1;
    const l=Math.hypot(mx,mz);if(l<.1)return;if(l>1){mx/=l;mz/=l;}
    const run=k.ShiftLeft||k.ShiftRight||Input.run,sp=(run?5.6:2.9)*dt;const s=Math.sin(this.yaw),c=Math.cos(this.yaw);
    const nx=this.x+(s*mz-c*mx)*sp,nz=this.z+(c*mz+s*mx)*sp,R=.28,boxes=this.boxes();
    const hit=(x,z)=>boxes.some(b=>x>b.x0-R&&x<b.x1+R&&z>b.z0-R&&z<b.z1+R);
    const stuck=hit(this.x,this.z);
    if(stuck||!hit(nx,this.z))this.x=clamp(nx,-45,45);if(stuck||!hit(this.x,nz))this.z=clamp(nz,-45,45);
    this.bob+=dt*(run?13:9);this.stepT-=dt;if(this.stepT<0){this.stepT=run?.3:.46;Audio3.step(run);}
    const fy=this.inside()?.18:Math.abs(this.x)<LOC.hw?roadY(this.z):Math.abs(this.z)<3.9?.2:.08;this.y+=(fy-this.y)*Math.min(1,dt*12);}
};

/* ---------- model di tangan ---------- */
const Hand={use(h){this.root=h.root;this.items=h.items;},
  create(parent){const prev=[this.root,this.items];this.root=parent.add(new Node3());this.items={};
    const flag=col=>{const g=new Geo();g.cyl([0,-.35,0],[0,.25,0],.012,.012,{t:TEX.wood,c:C(0x8a6a44)},8);g.box(.13,.15,0,.25,.19,.008,{c:C(col),r:.9,e:.22});g.ball(0,-.2,0,.042,.06,.045,{c:C(0xc68e68)},10,7);g.cyl([0,-.22,0],[.02,-.45,-.12],.035,.045,{c:C(0x2f4a6a)},8);return new Node3(g.build(),-.27,-.17,.55);};
    this.items.merah=flag(0xe01818);this.items.hijau=flag(0x14b83c);
    let g=new Geo();g.cyl([0,-.22,0],[0,0,0],.02,.02,{c:C(0x222222)},10);g.cyl([0,0,0],[0,.26,0],.03,.028,{t:TEX.stripes,c:C(0xff7a10),e:.5,s:.12},12);g.ball(0,-.13,0,.042,.06,.045,{c:C(0xc68e68)},10,7);g.cyl([0,-.16,0],[.02,-.4,-.14],.035,.045,{c:C(0x2f4a6a)},8);
    this.items.alat=new Node3(g.build(),-.25,-.19,.5);this.items.alat.rz=-.25;
    g=new Geo();for(const x of[-.17,.17]){g.cyl([x*1.5,-.4,.3],[x,-.22,.62],.045,.035,{c:C(0x2f4a6a)},8);g.rbox(x,-.2,.66,.075,.11,.04,.02,{c:C(0xc68e68)});}this.items.dorong=new Node3(g.build());
    for(const n of Object.values(this.items)){n.shadow=false;this.root.add(n);}const made={root:this.root,items:this.items};[this.root,this.items]=prev;return made;},
  update(show,pushing){const e=Player.eye(),r=this.root;r.x=e[0];r.y=e[1];r.z=e[2];r.ry=Player.yaw;r.rx=-Player.pitch;r.visible=show;
    const names=[null,'merah','hijau','alat'];for(const[k,n]of Object.entries(this.items))n.visible=pushing?k==='dorong':k===names[Player.slot];}
};

/* ---------- input ---------- */
const Input={keys:{},mx:0,my:0,run:false,act:false,
  init(cv){
    addEventListener('keydown',e=>{if(App.state==='menu')return;if(e.code==='Escape'){UI.escape();return;}
      this.keys[e.code]=true;if(e.repeat)return;if((e.code==='KeyR'&&App.state==='radio')||(e.code==='KeyB'&&App.state==='book')||(e.code==='KeyT'&&App.state==='wx')){UI.close();return;}if(App.state!=='play')return;if(e.code==='KeyT'){UI.weather();return;}
      if(e.code==='KeyE'){this.act=true;Interact.press();}
      if(e.code==='KeyF')App.use();if(e.code==='KeyR')UI.radio();if(e.code==='KeyB')UI.book();if(e.code==='KeyC'){if(Player.inside())UI.cctv();else UI.toast('CCTV hanya bisa dilihat dari dalam pos.','warn');}
      if(/^(Digit|Numpad)[123]$/.test(e.code))App.select(+e.code.slice(-1));
      if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();});
    addEventListener('keyup',e=>{this.keys[e.code]=false;if(e.code==='KeyE')this.act=false;});
    addEventListener('blur',()=>{this.keys={};this.act=false;});
    let drag=null,joy=null;const look=(dx,dy,k)=>{const s=k*Settings.sens/100;Player.yaw-=dx*s;Player.pitch=clamp(Player.pitch-dy*s,-1.35,1.3);};
    cv.addEventListener('pointerdown',e=>{if(App.state!=='play')return;e.preventDefault();
      if(e.pointerType==='mouse'){if(document.pointerLockElement===cv){App.use();return;}drag={id:e.pointerId,x:View.x(e),y:View.y(e),sx:View.x(e),sy:View.y(e),t:performance.now(),mouse:true};
        try{const p=cv.requestPointerLock?.();p?.catch?.(()=>{});}catch(_){}return;}
      if(View.x(e)<View.w()*.42&&!joy){joy={id:e.pointerId,x:View.x(e),y:View.y(e)};const j=$('joy');j.style.left=View.x(e)+'px';j.style.top=View.y(e)+'px';j.style.bottom='auto';j.classList.add('on');}
      else if(!drag)drag={id:e.pointerId,x:View.x(e),y:View.y(e),sx:View.x(e),sy:View.y(e),t:performance.now()};
      try{cv.setPointerCapture(e.pointerId);}catch(_){}});
    addEventListener('mousemove',e=>{if(document.pointerLockElement===cv&&App.state==='play')look(e.movementX,e.movementY,.0024);});
    addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){const dx=View.x(e)-joy.x,dy=View.y(e)-joy.y,d=Math.hypot(dx,dy),k=Math.min(1,d/55)/(d||1);this.mx=dx*k;this.my=-dy*k;$('knob').style.transform=`translate(${dx*k*40}px,${dy*k*40}px)`;}
      if(drag&&e.pointerId===drag.id&&document.pointerLockElement!==cv){look(View.x(e)-drag.x,View.y(e)-drag.y,drag.mouse?.004:.0052);drag.x=View.x(e);drag.y=View.y(e);}});
    const up=e=>{if(joy&&e.pointerId===joy.id){joy=null;this.mx=this.my=0;$('joy').classList.remove('on');$('joy').removeAttribute('style');$('knob').style.transform='';}
      if(drag&&e.pointerId===drag.id){if(App.state==='play'&&!drag.mouse&&performance.now()-drag.t<300&&Math.hypot(View.x(e)-drag.sx,View.y(e)-drag.sy)<12)Interact.tap(View.x(e),View.y(e));drag=null;}};
    addEventListener('pointerup',up);addEventListener('pointercancel',up);
    this.release=()=>{joy=null;drag=null;this.mx=this.my=0;this.act=false;this.keys={};this.run=false;$('joy').classList.remove('on');$('joy').removeAttribute('style');$('knob').style.transform='';$('bRun').classList.remove('on');};
    const b=$('bAct');b.addEventListener('pointerdown',e=>{e.preventDefault();this.act=true;Interact.press();});for(const ev of['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,()=>this.act=false);
    $('bRun').addEventListener('pointerdown',e=>{e.preventDefault();this.run=!this.run;$('bRun').classList.toggle('on',this.run);});
    $('bUse').addEventListener('pointerdown',e=>{e.preventDefault();App.use();});
  }
};

/* ---------- interaksi ---------- */
const Interact={current:null,prog:0,
  list(){
    const P=Sim.W.parts,L=[],add=(id,p,range,label,fn,hold=0,cone=.9)=>L.push({id,p,range,label,fn,hold,cone});
    const press=(k,fn)=>()=>{P.buttons[k].t=.35;Audio3.click();fn();};
    add('tutup',P.buttons.tutup.pos,2.4,'TUTUP PALANG',press('tutup',()=>Sim.pressClose()),0,.975);
    add('buka',P.buttons.buka.pos,2.4,'BUKA PALANG',press('buka',()=>Sim.pressOpen()),0,.975);
    add('sirene',P.buttons.sirene.pos,2.4,Sim.siren?'Matikan SIRENE':'Bunyikan SIRENE',press('sirene',()=>Sim.pressSiren()),0,.975);
    add('radio',P.radioPos,2.4,'Gunakan radio petugas',()=>UI.radio(),0,.975);
    add('book',P.bookPos,2.4,'Buka buku laporan',()=>UI.book(),0,.965);
    add('comm',P.commPos,2.4,'Periksa alat pemberitahuan',()=>{Audio3.radio();const t=Sim.trains.filter(t=>t.head-t.len<0);UI.toast(t.length?t.map(t=>`${t.name} dari ${t.dir<0?'KIRI':'KANAN'}${t.state==='stopped'?' (berhenti)':' ±'+Math.max(0,Math.round(-t.head/Math.max(t.v,1)))+' dtk'}`).join(' • '):'Belum ada kereta yang dilaporkan.','train');},0,.965);
    add('phone',P.phonePos,2.4,'Angkat telepon',()=>UI.phone(),0,.965);
    add('cctv',P.screenPos,2.6,'Lihat CCTV',()=>UI.cctv(),0,.965);
    add('fuse',P.fusePos,2.2,'Reset sekring',()=>{Audio3.click();Sim.resetFuse();},0,.93);
    for(const v of Sim.vehicles)if(v.state==='stalled'){const p=[v.x,1,v.s*v.dir];
      if(!v.inspected)add('cek',p,v.len/2+2.4,`Periksa ${VTYPES[v.type].name} mogok`,()=>{v.inspected=true;Audio3.click();UI.toast(pick(['Busi basah, mesin tidak mau hidup.','Rantai lepas. Harus didorong.','Aki tekor. Bantu dorong ke tempat aman.','Kehabisan bensin di tengah jalan.'])+' Tahan tombol interaksi untuk mendorong.','warn');},0,.55);
      else add('push',p,v.len/2+2.4,'TAHAN untuk mendorong',null,-1,.55),L[L.length-1].v=v;}
    if(Rekan.node&&Rekan.state==='diam')add('rekan',[Rekan.x,1.3,Rekan.z],4.6,'Bicara dengan Mas Bagas',()=>Rekan.open(),0,.85);
    if(Rani.bisaBicara())add('rani',[Rani.x,1.25,Rani.z],4,'Ngobrol dengan Rani',()=>Rani.open(),0,.85);
    const a=Sim.acc;
    if(a){if(a.stage==='baru')add('korban',[a.vic.x,.3,a.vic.z],3,'Periksa korban',()=>Sim.inspectAccident(),0,.6);
      if(a.stage==='bersih'){for(const d of a.debris)add('puing',[d.x,.1,d.z],2.8,'Tahan: bersihkan puing',()=>Sim.clearDebris(d),1.2,.85);
        if(a.v)add('bangkai',[a.v.node.x,.6,a.v.node.z],a.v.len/2+2.2,'TAHAN: geser kendaraan ke tepi',null,-2,.6);}}
    return L;},
  pick(){const e=Player.eye(),f=Player.fwd();let best=null,bs=-1;
    for(const it of this.list()){const dx=it.p[0]-e[0],dy=it.p[1]-e[1],dz=it.p[2]-e[2],d=Math.hypot(dx,dy,dz);if(Math.hypot(dx,dz)>it.range)continue;const dot=(dx*f[0]+dy*f[1]+dz*f[2])/d;
      if(dot>it.cone){const score=(dot-it.cone)/(1-it.cone);if(score>bs){bs=score;best=it;}}}
    return best;},
  press(){if(App.state!=='play')return;const it=this.pick();if(it&&it.hold===0&&it.fn)it.fn();},
  tap(x,y){if(!App.VP)return;const m=App.VP,e=Player.eye();let best=null,bd=56;
    for(const it of this.list()){if(it.hold!==0||Math.hypot(it.p[0]-e[0],it.p[2]-e[2])>it.range)continue;const[a,b,c]=it.p;const w=m[3]*a+m[7]*b+m[11]*c+m[15];if(w<=0)continue;
      const sx=((m[0]*a+m[4]*b+m[8]*c+m[12])/w*.5+.5)*View.w(),sy=(.5-(m[1]*a+m[5]*b+m[9]*c+m[13])/w*.5)*View.h();const d=Math.hypot(sx-x,sy-y);if(d<bd){bd=d;best=it;}}
    best?.fn?.();},
  update(dt){const it=this.pick();this.current=it;let pushing=false,progress=0;
    if(it&&Input.act){
      if(it.hold>0){if(this.holdId!==it.label+it.p[0]){this.holdId=it.label+it.p[0];this.prog=0;}this.prog+=dt;progress=this.prog/it.hold;if(this.prog>=it.hold){this.prog=0;this.holdId=null;it.fn();}}
      else if(it.hold===-1){pushing=true;progress=App.push(it.v,dt);}
      else if(it.hold===-2){pushing=true;progress=App.dragWreck(dt);}
    }else{this.prog=0;this.holdId=null;}
    const pr=$('prompt');if(it){pr.hidden=false;$('promptText').textContent=(TOUCH?'':'[E] ')+it.label;$('promptBar').style.width=clamp(progress,0,1)*100+'%';}else pr.hidden=true;
    $('cross').classList.toggle('on',!!it);return pushing;}
};

/* ---------- antarmuka ---------- */
const UI={
  toast(msg,kind=''){if(App.state==='menu')return;const box=$('toasts');const d=document.createElement('div');d.className='toast '+kind;d.textContent=msg;box.prepend(d);while(box.children.length>4)box.lastChild.remove();setTimeout(()=>d.remove(),kind==='bad'?8000:5500);},
  flash(){const f=$('flash');f.classList.add('on');setTimeout(()=>f.classList.remove('on'),600);},
  show(id){for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!==id;},
  hotbar(){document.querySelectorAll('.slot').forEach(s=>s.classList.toggle('sel',+s.dataset.slot===Player.slot));$('bUse').hidden=!TOUCH||Player.slot!==3;},
  open(state,id){App.state=state;Input.release();this.show(id);$('hud').hidden=state!=='cctv'?false:true;if(document.pointerLockElement)document.exitPointerLock();},
  close(){App.state='play';this.show(null);$('hud').hidden=false;},
  escape(){if(App.state==='play')this.pause();else if(['pause','cctv','phone','radio','book','wx','talk'].includes(App.state))this.close(),Audio3.suspend(false);else if(App.state==='menu')this.show('menu');},
  radio(){if(App.state!=='play')return;this.open('radio','radio');Radio.render();Audio3.radio();},
  book(){if(App.state!=='play')return;Book.tab=Sim.pending.length?'new':'ka';this.open('book','book');Book.render();Audio3.click();},
  banner(t){const b=$('banner');$('bName').textContent=(t.cat==='krl'?'':'PERHATIAN: ')+t.name;$('bInfo').textContent=`No. ${t.no} • ${t.from} – ${t.to}`;$('bInfo2').textContent=`Arah ${t.dir<0?'KIRI':'KANAN'} • Jalur ${t.jalur} • ${t.formation}${t.late?' • terlambat '+t.late+' mnt':''}`;b.hidden=false;clearTimeout(this.bannerT);this.bannerT=setTimeout(()=>b.hidden=true,9000);},
  weather(){if(App.state!=='play')return;this.open('wx','wxp');Audio3.click();this.wxList();},
  wxList(){const box=$('wxList');box.innerHTML='';for(const[k,w]of[[null,{icon:'🔄',label:'Otomatis'}],...Object.entries(WEATHER)]){const b=document.createElement('button');b.className='btn small'+((k?Weather.manual&&Weather.name===k:!Weather.manual)?' primary':'');b.textContent=w.icon+' '+w.label;b.dataset.wx=k||'auto';
    b.addEventListener('click',()=>{Weather.choose(k);Audio3.click();this.close();this.toast(k?'Cuaca dipilih: '+w.label:'Cuaca kembali otomatis.');this.hudNow();});box.appendChild(b);}},
  hudNow(){App.hudT=0;},
  pause(){this.open('pause','pause');Audio3.suspend(true);},
  cctv(){this.open('cctv','cctv');App.zoom=-1;this.cctvLayout();Audio3.click();},
  cctvLayout(){document.querySelectorAll('.cam').forEach((c,i)=>{const z=App.zoom;c.hidden=z>=0&&z!==i;const r=App.camRect(i);c.style.left=r[0]*100+'%';c.style.top=r[1]*100+'%';c.style.width=r[2]*100+'%';c.style.height=r[3]*100+'%';});$('camGrid').hidden=App.zoom<0;$('camPrev').hidden=$('camNext').hidden=App.zoom<0;},
  phone(){this.open('phone','phone');$('phoneMain').hidden=false;$('phoneEmg').hidden=true;Audio3.radio();},
  settingsFrom:'menu',
  settings(){this.settingsFrom=App.state;$('sVol').value=Settings.volume;$('sQual').value=Settings.quality;$('sSens').value=Settings.sens;$('sDur').value=Settings.minutes;$('sSir').value=Settings.sirenAuto;$('sVoice').value=Settings.voice;this.show('settings');},
  report(){const s=Sim.summary();const rows=[['Total kereta lewat',s.total],['KRL',s.krl],['KA Lokal',s.lokal],['KA Jarak Jauh',s.jj],['KA Barang',s.barang],['Kejadian berhasil ditangani',s.handled],['Pelanggaran',s.violations],['Kejadian darurat',s.emergencies],['Palang tertutup tepat waktu',s.onTime+' / '+s.total],['Catatan di buku laporan',s.entries],['Kejadian dicatat manual',s.recorded+' (belum: '+s.unrecorded+')'],['Lokasi',LOC.name],['Status keselamatan',s.safe]];
    $('repRows').innerHTML=rows.map(r=>`<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('');$('grade').textContent=s.grade;$('repScore').textContent=`Nilai ${s.pct}/100`;$('repText').textContent=s.text;
    Book.save(s);$('banner').hidden=true;$('repLog').textContent=s.log.filter(l=>!l[1].includes('melintas penuh')).map(l=>l.join('  ')).join('\n');this.open('report','report');$('hud').hidden=true;Audio3.suspend(true);},
  hud(){const h=Sim.hour;$('clock').textContent=Sim.clockText();$('wx').textContent=WEATHER[Weather.name].icon+' '+WEATHER[Weather.name].label;Book.badge();Radio.badge();$('shiftName').textContent=h<11?'DINAS PAGI':h<15?'DINAS SIANG':h<18.5?'DINAS SORE':'DINAS MALAM';
    const st=Sim.bar>.98?['TERTUTUP','red']:Sim.bar<.02&&!Sim.barCmd?['TERBUKA','green']:['BERGERAK','amber'];const e=$('barState');e.textContent='PALANG '+st[0];e.className='chip '+st[1];
    $('sirState').hidden=!Sim.siren;
    const inc=Sim.trains.filter(t=>t.head-t.len<0);const l=inc.some(t=>t.dir<0),r=inc.some(t=>t.dir>0);$('indL').classList.toggle('on',l&&Sim.glitch!=='lampu');$('indR').classList.toggle('on',r&&Sim.glitch!=='lampu');
    $('trainInfo').textContent=inc.length?inc.map(t=>`${t.name} ${t.no} • J${t.jalur} • ${t.state==='stopped'?'BERHENTI':t.head<-4?'±'+Math.round(-t.head/Math.max(t.v,1))+' dtk':'melintas'}`).join('\n'):'Jalur aman';
    let hint='';const a=Sim.acc,stall=Sim.vehicles.find(v=>v.state==='stalled');
    if(a)hint=a.stage==='baru'?'Datangi lokasi kecelakaan dan periksa korban':a.stage==='diperiksa'?'Kembali ke pos → telepon → Emergency Call → Ambulance':a.stage==='bersih'?'Bersihkan puing dan geser kendaraan':'Ambulans sedang menangani korban';
    else if(stall)hint=Math.abs(stall.s)<6?'Ada kendaraan mogok di rel! Dorong keluar atau angkat SEMBOYAN MERAH (1)':'Bantu kendaraan yang mogok';
    else if(Sim.held&&Sim.bar>.6&&Sim.obstruction(Sim.held)?.kind==='vehicle')hint='Kendaraan terjebak di rel: tekan BUKA PALANG agar bisa keluar';
    else if(Sim.armHeld)hint='Palang tertahan: menunggu kendaraan keluar dari area rel';
    else if(Sim.held)hint=Sim.bar<.98?'Kereta tertahan: tutup palang':'Kereta tertahan: angkat SEMBOYAN HIJAU (2) saat jalur aman';
    else if(Sim.glitch)hint='Reset kotak sekring di dinding pos';
    else if(inc.length&&Sim.bar<.02&&!Sim.barCmd)hint='Kereta datang: tekan TUTUP PALANG di meja';
    else if(inc.length&&Sim.bar>.98)hint='Awasi perlintasan. Angkat SEMBOYAN HIJAU (2) untuk kereta';
    else if(!inc.length&&Sim.barCmd)hint='Kereta sudah lewat: tekan BUKA PALANG';
    else if(Sim.pending.length)hint='Catat kejadian di buku laporan (ikon buku)';
    if(Sim.shift&&!Sim.barCmd&&Sim.trains.some(t=>t.state!=='stopped'&&t.head<-4&&-t.head/Math.max(t.v,1)<18))hint='⚠ KERETA MENDEKAT! TUTUP PALANG SEKARANG!';
    $('hint').classList.toggle('danger',hint.startsWith('⚠'));
    if(Rekan.auto&&hint.startsWith('Kereta datang'))hint='Mas Bagas menjaga palang. Awasi rel dan beri semboyan.';
    $('hint').textContent=hint;$('hint').hidden=!hint;}
};

/* ---------- aplikasi ---------- */
let CAMS=[];const makeCams=()=>CAMS=[{pos:[SX(6.6),6,19],target:[-1,0,7]},{pos:[-SX(6.6),6,-19],target:[1,0,-7]},{pos:[-SX(11),6.4,-6],target:[2,0,2.4]},{pos:[SX(11),6.4,6],target:[-2,0,-2.4]}];
const App={state:'menu',zoom:-1,scale:1,time:0,speed:1,scrT:0,scrI:0,VP:null,
  camRect(i){if(this.zoom>=0)return[.03,.13,.94,.72];return[.02+(i%2)*.485,.12+(i>>1)*.375,.475,.365];},
  select(n){Player.slot=Player.slot===n?0:n;UI.hotbar();Audio3.click();if(Player.slot===2)UI.toast('Semboyan HIJAU: izin jalan bagi kereta.','good');if(Player.slot===1)UI.toast('Semboyan MERAH: perintah BERHENTI.','bad');if(Player.slot===3)UI.toast('Tongkat & peluit: arahkan ke pelanggar lalu tekan '+(TOUCH?'PAKAI':'F / klik')+'.');},
  use(){if(this.state!=='play')return;if(Player.slot===3){const f=Player.fwd(),l=Math.hypot(f[0],f[2]);Sim.warn(Player.x,Player.z,f[0]/l,f[2]/l);}else if(!TOUCH&&!Player.slot)Interact.press();else if(!TOUCH&&Interact.current?.hold===0)Interact.press();},
  owner(v){if(!v.owner){v.owner=makePerson({});Sim.layer.add(v.owner);if(v.node.driver)v.node.driver.visible=false;}return v.owner;},
  push(v,dt){if(v.state!=='stalled')return 1;if(v.from===undefined){v.from=v.s;v.goal=v.s<-6?v.s+3.5:EXIT_ARM+v.len/2+1;}
    if(Sim.bar>.55&&v.from<EXIT_ARM&&v.s+v.len/2>=EXIT_ARM-.35){UI.toast('Tertahan palang. Buka palang dulu (pastikan kereta ditahan semboyan merah).','warn');Input.act=false;return 0;}
    v.s+=1.25*dt;v.v=0;Sim.placeVehicle(v,dt);v.roll+=1.25*dt/v.node.wr;
    const back=(v.s-v.len/2-.55)*v.dir;Player.x+=(v.x+.35-Player.x)*Math.min(1,dt*5);Player.z+=(back-v.dir*.35-Player.z)*Math.min(1,dt*5);Player.yaw=v.dir>0?0:Math.PI;Player.pitch=-.25;
    const o=this.owner(v);o.x=v.x-.4;o.z=back;o.y=roadY(back);o.ry=v.dir>0?0:Math.PI;posePerson(o,'push',dt,.8);v.pushing=.2;
    if(v.s>=v.goal){v.state='drive';v.x+=0;v.v=1;delete v.from;Sim.layer.remove(v.owner);v.owner=null;if(v.node.driver)v.node.driver.visible=true;Sim.stats.stallsDone++;Sim.stats.handled++;Sim.addScore(15);Audio3.ok();Sim.note('Mesin hidup kembali. Kendaraan sudah aman (+15).','good');Input.act=false;return 1;}
    return(v.s-v.from)/(v.goal-v.from);},
  dragWreck(dt){const a=Sim.acc;if(!a||!a.v)return 0;const n=a.v.node,side=a.v.x>0?7.3:-7.3;if(a.from===undefined)a.from=n.x;n.x+=Math.sign(side-n.x)*.9*dt;a.v.x=n.x;
    Player.yaw=Math.atan2(n.x-Player.x,n.z-Player.z);const d=Math.hypot(n.x-Player.x,n.z-Player.z),want=a.v.len/2+.7;if(d>want){Player.x+=(n.x-Player.x)/d*dt*1.4;Player.z+=(n.z-Player.z)/d*dt*1.4;}
    if(Math.abs(n.x-side)<.1){const i=Sim.vehicles.indexOf(a.v);if(i>=0)Sim.vehicles.splice(i,1);a.v=null;Audio3.ok();Sim.addScore(5);Sim.checkCleared();Input.act=false;return 1;}
    return 1-Math.abs(side-n.x)/Math.max(.2,Math.abs(side-a.from));},
  startShift(){Audio3.start();this.loadLocation(Settings.location);Audio3.suspend(false);Sim.reset(true,{minutes:+Settings.minutes,sirenAuto:Settings.sirenAuto});Player.ready=true;Player.reset();UI.close();$('toasts').innerHTML='';
    UI.toast('Dinas dimulai 05:30. Anda berada di pos '+LOC.post+'.','good');$('banner').hidden=true;UI.toast(TOUCH?'Geser kiri untuk berjalan, kanan untuk melihat. Ketuk tombol di meja.':'WASD berjalan • mouse melihat • E interaksi • 1–3 inventory • F pakai • Esc jeda');},
  worlds:{},
  loadLocation(id){id=LOCS[id]?id:'B';setLoc(id);let W=this.worlds[id];if(W&&Sim.W===W)return;
    if(!W){W=this.worlds[id]=buildWorld(id);postFurnitureWalls(W);W.hand=Hand.create(W.root);Weather.build(W.root);W.rain=Weather.holder;}
    for(const t of Sim.trains||[])Audio3.trainStop(t.snd);Sim.trains=[];
    Sim.setWorld(W);Weather.holder=W.rain;Hand.use(W.hand);makeCams();Audio3.placeSirens();$('camTitle').textContent='MONITOR CCTV '+LOC.post;},
  toMenu(){Player.ready=false;Player.signal=null;App.state='menu';Sim.reset(false);UI.show('menu');$('hud').hidden=true;Audio3.suspend(false);},
  resize(){const q=Settings.quality,dpr=Math.min(devicePixelRatio||1,q==='ultra'?2:q==='tinggi'?1.5:q==='sedang'?1.1:.8);const cv=GFX.cv;const w=Math.max(2,Math.round(View.w()*dpr*this.scale)),h=Math.max(2,Math.round(View.h()*dpr*this.scale));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}},
  applyQuality(){GFX.quality=Settings.quality;GFX.makeShadow(Settings.quality==='tinggi'||Settings.quality==='ultra'?2048:1024);for(const t of Sim.trains||[])for(const c of t.cars)if(c.model)Models.lod(c);this.scale=1;Audio3.setVol(Settings.volume/100);},
  env(){const env=Weather.apply(envAt(Sim.hour,this.time)),W=Sim.W,rain=env.rain;Sim.night=env.night;
    const dark=env.night>.25||rain>.6||Weather.cur.fog>.7;
    for(const v of Sim.vehicles){if(v.node.lamps)v.node.lamps.emi=dark?1.9:.12;}
    for(const s of Life.side)if(s.n.lamps)s.n.lamps.emi=dark&&s.stage!=='berhenti'?1.9:.12;
    for(const t of Sim.trains){const k=dark?2.6:1;if(t.lit!==k){t.lit=k;for(const c of t.cars)if(c.kind==='coach'||c.kind==='krl')c.emi=k;}}
    if(env.night>.25||env.cloud>.93){const nk=Math.max(env.night,.55);for(const l of W.lamps)env.lights.push({p:l.p,r:l.r,c:l.c.map(v=>v*nk)});
      for(const v of Sim.vehicles){const z=v.s*v.dir;if(Math.abs(z)<28&&v.state==='drive')env.lights.push({p:[v.x,.9,z+v.dir*(v.len/2+3)],r:8,c:[.75*nk,.68*nk,.5*nk]});}
      for(const t of Sim.trains){const hx=t.dir*(t.head+9);if(Math.abs(hx)<120)env.lights.push({p:[hx,2.2,t.z],r:22,c:[1.9,1.75,1.4]});}}
    else env.lights.push({p:W.lamps[W.lamps.length-1].p,r:5,c:[.35,.35,.32]});
    for(const n of W.night)n.emi=env.night>.25||env.cloud>.93?1.3:.12;
    if(W.chimneys.length&&Math.random()<.12){const c=pick(W.chimneys);Sim.puff(c[0],c[1],c[2],1.1);}
    return env;},
  frame(dt){
    this.time+=dt;this.resize();const cv=GFX.cv,gl=GFX.gl;
    const running=['play','menu','cctv','phone','radio','book','wx','talk','ending'].includes(this.state);
    if(running){const k=this.state==='menu'?1:this.speed;for(let i=0;i<k;i++)Sim.update(dt);}
    let pushing=false;
    if(this.state==='play'){Player.move(dt);pushing=Interact.update(dt);}
    if(Player.ready){Player.signal=(Math.abs(Player.z)<24&&Math.abs(Player.x)<34)?(Player.slot===1?'merah':Player.slot===2?'hijau':null):null;}
    for(const b of Object.values(Sim.W.parts.buttons)){b.t=Math.max(0,b.t-dt);b.cap.y=b.t>0?-.03*Math.sin(b.t/.35*Math.PI):0;}
    /* pemilik kendaraan mogok melambaikan tangan */
    for(const v of Sim.vehicles){if(v.state==='stalled'){const o=this.owner(v);v.pushing=(v.pushing||0)-dt;if(v.pushing<=0){o.x=v.x+(v.x>0?1:-1)*(v.w/2+.45);o.z=v.s*v.dir;o.y=roadY(o.z);o.ry=v.dir>0?Math.PI:0;posePerson(o,'wave',dt);}}else if(v.owner){Sim.layer.remove(v.owner);v.owner=null;if(v.node.driver&&v.state==='drive')v.node.driver.visible=true;}}
    if(this.state==='report')return;
    const eye=Player.eye(),f=Player.fwd();let cam;
    if(this.state==='menu'){const a=this.time*.045+2.4;cam={pos:[Math.sin(a)*19,6.5+Math.sin(a*.7)*1.5,Math.cos(a)*19],target:[0,1,0],fov:1.0};}
    else if(this.state==='ending')cam=Ending.cam();
    else cam={pos:eye,target:[eye[0]+f[0],eye[1]+f[1],eye[2]+f[2]],fov:clamp(2*Math.atan(Math.tan(.6)*Math.max(1,1.6/(View.w()/View.h()))),1.1,1.6)};
    Audio3.listener(cam.pos,this.state==='menu'?[-cam.pos[0]/20,0,-cam.pos[2]/20]:f);
    if(Audio3.ctx){const near=Sim.vehicles.map(v=>({type:v.type,v:v.v,off:v.state!=='drive',p:[v.x,.8,v.s*v.dir],d:Math.hypot(v.x-cam.pos[0],v.s*v.dir-cam.pos[2])})).sort((a,b)=>a.d-b.d).slice(0,4);Audio3.traffic(near);Audio3.ambient(dt,Sim.hour,this.state!=='menu'&&Player.inside());Audio3.weather(Weather.cur.rain,this.state!=='menu'&&Player.inside());}
    Hand.update(this.state==='play'&&(Player.slot>0||pushing),pushing);
    const env=this.env();GFX.draws=0;Weather.place(this.state==='cctv'?[0,0,0]:cam.pos,this.time);
    this.fc=(this.fc||0)+1;if(Settings.quality!=='rendah'||this.fc%2||!GFX.sm){Hand.root.visible&&(Hand.root.shadow=false);GFX.shadowPass(Sim.W.root,env,this.state==='cctv'?[0,0,0]:cam.pos);}
    if(this.state==='cctv'){Hand.root.visible=false;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.SCISSOR_TEST);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(.02,.03,.03,1);gl.clear(gl.COLOR_BUFFER_BIT);
      CAMS.forEach((c,i)=>{if(this.zoom>=0&&this.zoom!==i)return;const[x,y,w,h]=this.camRect(i);GFX.render(Sim.W.root,{pos:c.pos,target:c.target,fov:.75},env,[Math.round(x*cv.width),Math.round((1-y-h)*cv.height),Math.round(w*cv.width),Math.round(h*cv.height)]);});}
    else{
      this.scrT-=dt;const nearPost=Math.hypot(Player.x-POS.x0-2.4,Player.z+9)<9;
      if(this.state!=='menu'&&nearPost&&this.scrT<0){this.scrT=Settings.quality==='rendah'?1.2:.3;const i=this.scrI=(this.scrI+1)%4,w=GFX.scrW/2,h=GFX.scrH/2;const vis=Hand.root.visible;Hand.root.visible=false;GFX.render(Sim.W.root,{pos:CAMS[i].pos,target:CAMS[i].target,fov:.75},env,[(i%2)*w,(1-(i>>1))*h,w,h],GFX.scrFB);Hand.root.visible=vis;}
      this.VP=GFX.render(Sim.W.root,cam,env,[0,0,cv.width,cv.height]);}
    this.hudT=(this.hudT||0)-dt;if(this.hudT<0){this.hudT=.2;if(Player.ready){UI.hud();
        if(this.state==='cctv'){const z=Sim.inZone().length;const d=new Date();const stamp=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${Sim.clockText()}:${String(Math.floor(this.time%60)).padStart(2,'0')}`;document.querySelectorAll('.cam .ts').forEach(e=>e.textContent=stamp);$('camStatus').textContent=z?`⚠ TERDETEKSI ${z} kendaraan di area rel: ${Sim.inZone().map(v=>VTYPES[v.type].name).join(', ')}`:'Area rel: tidak ada kendaraan';$('camStatus').classList.toggle('warn',!!z);}}}
  },
  boot(){
    try{GFX.init($('gl'));for(const k in window.MODELS)Models.data(k);}catch(e){$('err').hidden=false;$('err').textContent='Game tidak bisa dimulai: '+e.message;return;}
    setLoc(Settings.location);const W=buildWorld(LOC.id);postFurnitureWalls(W);this.worlds[W.id]=W;makeCams();Weather.build(W.root);W.rain=Weather.holder;Sim.init(W);W.hand=Hand.create(W.root);Hand.use(W.hand);Input.init($('gl'));this.applyQuality();$('camTitle').textContent='MONITOR CCTV '+LOC.post;
    const click=(id,fn)=>$(id).addEventListener('click',()=>{Audio3.start();Audio3.click();fn();});
    const dinas=()=>{$('dinasInfo').textContent=`${LOC.name} • ${LOC.post} • kereta datang berjeda, ada jam ramai dan renggang • 05:30 sampai malam`;UI.show('dinas');};
    click('play',()=>UI.show('lokasi'));click('dinas1',()=>this.startShift());click('backDinas',()=>UI.show('lokasi'));click('backLoc',()=>UI.show('menu'));
    document.querySelectorAll('[data-loc]').forEach(b=>b.addEventListener('click',()=>{Audio3.start();Audio3.click();Settings.location=b.dataset.loc;saveSettings();this.loadLocation(b.dataset.loc);Sim.reset(false);dinas();}));
    click('wx',()=>UI.weather());click('wxClose',()=>UI.close());
    click('endSkip',()=>Ending.finish());click('arrestMenu',()=>this.toMenu());click('arrestRetry',()=>this.startShift());
    click('bRadio',()=>UI.radio());click('bBook',()=>UI.book());click('radioClose',()=>UI.close());click('bookClose',()=>UI.close());
    click('rInfo',()=>{Radio.request('info');Radio.render();});click('rKendala',()=>{Radio.request('kendala');Radio.render();});click('rCheck',()=>{Radio.request('check');Radio.render();});
    document.querySelectorAll('#book .tab').forEach(b=>b.addEventListener('click',()=>{Book.tab=b.dataset.tab;Book.render();Audio3.click();}));
    click('openSettings',()=>UI.settings());click('openAbout',()=>UI.show('about'));click('backAbout',()=>UI.show('menu'));
    click('backSettings',()=>{Object.assign(Settings,{volume:+$('sVol').value,quality:$('sQual').value,sens:+$('sSens').value,minutes:+$('sDur').value,sirenAuto:$('sSir').value,voice:$('sVoice').value});saveSettings();this.applyQuality();UI.show(UI.settingsFrom==='pause'?'pause':'menu');});
    $('sVol').addEventListener('input',e=>Audio3.setVol(e.target.value/100));
    click('bPause',()=>UI.pause());click('resume',()=>{UI.close();Audio3.suspend(false);});click('pSettings',()=>UI.settings());click('quit',()=>this.toMenu());click('endShift',()=>UI.report());click('again',()=>this.toMenu());
    const test=(id,fn,msg)=>click(id,()=>{UI.close();Audio3.suspend(false);if(fn()===false)UI.toast(msg,'warn');});
    test('tTrain',()=>{const list=[1,-1].map(d=>Sim.makeTrip(pick(TRAIN_DB),d)).filter(t=>Sim.trackFree(t));if(!list.length)return false;Sim.spawnTrain(pick(list));},'Kedua jalur sedang terisi.');
    test('tRekan',()=>{if(Rekan.node)return false;Rekan.forced=240;},'Mas Bagas sudah ada di sini.');
    test('tRani',()=>{if(Rani.node)return false;Rani.forced=200;},'Rani sudah ada di sini.');
    test('tWx',()=>{const k=Object.keys(WEATHER);Weather.set(k[(k.indexOf(Weather.name)+1)%k.length]);Weather.timer=240;},'');
    test('tStall',()=>Sim.trigger('stall'),'Uji mogok butuh palang terbuka dan tidak ada kereta dekat.');
    test('tViol',()=>{Sim.trigger(pick(['nekat','dekat','pejalan']));},'');
    test('tAcc',()=>Sim.trigger('accident'),'Uji kecelakaan butuh palang terbuka dan tidak ada kereta dekat.');
    test('tGlitch',()=>Sim.trigger('glitch'),'Sudah ada gangguan aktif.');
    test('tNight',()=>{Sim.t=Sim.duration*(Sim.hour<17?.85:0);},'');
    document.querySelectorAll('.slot').forEach(s=>s.addEventListener('pointerdown',e=>{e.preventDefault();if(this.state==='play')this.select(+s.dataset.slot);}));
    document.querySelectorAll('.cam').forEach((c,i)=>c.addEventListener('click',()=>{this.zoom=this.zoom===i?-1:i;UI.cctvLayout();Audio3.click();}));
    click('camGrid',()=>{this.zoom=-1;UI.cctvLayout();});click('camPrev',()=>{this.zoom=(this.zoom+3)%4;UI.cctvLayout();});click('camNext',()=>{this.zoom=(this.zoom+1)%4;UI.cctvLayout();});click('camClose',()=>UI.close());
    click('emg',()=>{$('phoneMain').hidden=true;$('phoneEmg').hidden=false;});click('callAmb',()=>{UI.close();Audio3.phoneDial();setTimeout(()=>Sim.callAmbulance(),1500);});
    click('callPPKA',()=>{UI.close();Audio3.phoneDial();setTimeout(()=>{Audio3.radio();const t=Sim.trains.find(t=>t.head<0);UI.toast(t?`PPKA: ${TRAINS[t.type].name} sedang menuju perlintasan Anda.`:'PPKA: belum ada kereta di petak jalan Anda.','train');},1500);});
    click('phoneClose',()=>UI.close());
    if(TOUCH)document.body.classList.add('touch');
    const rot=()=>View.apply();addEventListener('resize',rot);document.addEventListener('fullscreenchange',rot);rot();click('rotOk',()=>View.landscape());
    if(TOUCH)$('play').addEventListener('click',()=>View.landscape());
    document.addEventListener('visibilitychange',()=>{if(document.hidden){if(['play','cctv','phone','radio','book','wx','talk'].includes(this.state))UI.pause();else Audio3.suspend(true);}else if(this.state==='menu'||this.state==='ending')Audio3.suspend(false);});
    let last=performance.now(),acc=0,n=0;
    const loop=now=>{const dt=Math.min(.05,(now-last)/1000);acc+=now-last;last=now;n++;
      if(n>=90){const fps=1000/(acc/n);this.fps=fps;if(fps<27&&this.scale>.55)this.scale-=.1;else if(fps>52&&this.scale<1)this.scale+=.1;acc=0;n=0;}
      this.frame(dt);requestAnimationFrame(loop);};
    requestAnimationFrame(loop);$('loading').remove();
  }
};
window.PJL={Weather,Radio,Book,Life,Settings,App,Sim,Player,UI,Audio3,GFX,Interact,Input};
addEventListener('load',()=>setTimeout(()=>Promise.all([Models.preload(),Rani.preload()]).then(()=>App.boot()).catch(e=>{$('err').hidden=false;$('err').textContent='Game tidak bisa dimulai: '+e.message;}),30));
