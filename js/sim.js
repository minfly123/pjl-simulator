'use strict';
/* ===== Simulasi: palang, lalu lintas, kereta, kejadian, darurat, penilaian ===== */
const STOP_S=-8.1, EXIT_ARM=6.2, TRAIN_STOP=-30, MIN_GAP=60;
const laneX=dir=>dir*LOC.hw/2;
const rand=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>v<a?a:v>b?b:v;
const roadY=z=>{const a=Math.abs(z);return a<4.5?.32:a<5.2?.02+.3*(5.2-a)/.7:.02;};

const Sim={
  init(W){this.layer=new Node3();this.setWorld(W);this.reset(false);},
  setWorld(W){if(this.W)this.W.root.remove(this.layer);this.W=W;W.root.add(this.layer);},
  reset(shift,opts={}){
    for(const c of[...this.layer.children])this.layer.remove(c);
    for(const t of this.trains||[])Audio3.trainStop(t.snd);
    Audio3.ambStop();Ending.reset();Rekan.reset();Rani.reset();
    Object.assign(this,{shift,t:0,hour:shift?5.5:7.2,vehicles:[],peds:[],trains:[],debris:[],puffs:[],acc:null,over:false,
      bar:0,barCmd:0,barDelay:0,siren:false,sirenAuto:opts.sirenAuto||'selalu',spawnT:[1,3],pedT:2,commT:0,commSide:[0,0],glitch:null,
      radioHold:0,pair:null,next:null,quiet:0,need:35,served:0,pairs:0,queue:[],book:[],pending:[],
      stats:{krl:0,lokal:0,jj:0,barang:0,total:0,handled:0,violations:0,warned:0,emergencies:0,crashes:0,stalls:0,stallsDone:0,late:0,score:0,green:0,onTime:0,sirenOk:0,log:[]}});
    this.duration=(opts.minutes||28)*60;this.schedule=[];this.events=[];
    for(let i=0;i<LOC.maxVeh*.6;i++)this.spawnVehicle(true);
    for(let i=0;i<LOC.maxPed*.7;i++)this.spawnPed(true);
    this.used={};Weather.reset(shift);Radio.reset();Life.reset();
    if(shift)this.makeSchedule();else this.demoT=6;
  },
  makeSchedule(){
    this.fillQueue(true);this.planNext(35);
    const D=this.duration,ev=(type,a,b)=>this.events.push({type,t:rand(a,b)*D});
    const ns=2+(Math.random()<.5?1:0);for(let i=0;i<ns;i++)ev('stall',.07+i*(.82/ns),.07+(i+.8)*(.82/ns));
    for(let i=0;i<4;i++)ev('nekat',.04+i*.23,.2+i*.23);for(let i=0;i<3;i++)ev('dekat',.08+i*.28,.3+i*.28);for(let i=0;i<3;i++)ev('pejalan',.05+i*.3,.28+i*.3);
    ev('glitch',.2,.5);ev('glitch',.6,.85);if(Math.random()<.45)ev('accident',.3,.8);
    this.events.sort((a,b)=>a.t-b.t);
  },
  /* antrean layanan: komposisi kategori diacak ulang tiap dinas, tanpa pembuka yang baku */
  fillQueue(first){
    const shuffle=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
    if(first){this.mix={};let sum=0;for(const[c,w]of Object.entries(LOC.train))sum+=this.mix[c]=w*rand(.35,1.9);for(const c in this.mix)this.mix[c]/=sum;this.bag={};this.lastId=null;}
    const cats=Object.keys(this.mix);
    const take=c=>{if(!this.bag[c]||!this.bag[c].length)this.bag[c]=shuffle(TRAIN_DB.filter(s=>s.cat===c));const l=this.bag[c];if(l.length>1&&l[l.length-1].id===this.lastId)l.unshift(l.pop());return l.pop();};
    const q=[];
    while(q.length<12){let r=Math.random(),c=cats[0];for(const k of cats){r-=this.mix[k];if(r<=0){c=k;break;}}const s=take(c);this.lastId=s.id;q.push(s);}
    this.queue.push(...q);},
  /* jam ramai / renggang: jeda = detik palang terbuka tanpa kereta */
  period(h){return h<8.5?'ramai':h<11?'renggang':h<14?'normal':h<16?'renggang':h<19?'ramai':'renggang';},
  gapFor(h){const p=this.period(h);return p==='ramai'?rand(MIN_GAP,72):p==='normal'?rand(72,95):rand(110,160);},
  clockAt(h){const m=Math.floor(h*60+.001);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');},
  makeTrip(svc,dir){
    const comp=composeTrain(svc),fwd=dir<0,late=this.shift&&Math.random()<.22?Math.round(rand(4,25)):0;
    const jalur=dir<0?1:2;
    return{svc,dir,comp,late,jalur,z:TRACK_Z[jalur===1?-1:1],no:svc.no+(fwd?0:1)+(this.used?.[svc.id]||0)*2,name:svc.name,cat:svc.cat,from:fwd?svc.from:svc.to,to:fwd?svc.to:svc.from,formation:comp.formation,count:comp.count};},
  planNext(gap){
    if(this.queue.length<4)this.fillQueue();
    this.used=this.used||{};const svc=this.queue.shift(),trip=this.makeTrip(svc,Math.random()<.5?1:-1);this.used[svc.id]=(this.used[svc.id]||0)+1;
    /* sesekali operasi jalur sebelah */
    if(this.served>2&&Math.random()<.1){trip.jalur=3-trip.jalur;trip.z=TRACK_Z[trip.jalur===1?-1:1];trip.wrong=true;}
    this.need=gap+(trip.late?Math.min(30,trip.late*1.2):0);this.quiet=0;trip.eta=rand(32,48);
    trip.sched=this.hour+(this.need+trip.eta)*15.5/this.duration-trip.late/60;this.next=trip;},
  trackFree(trip){return !this.trains.some(t=>t.z===trip.z&&(t.dir!==trip.dir||t.head-t.len<120));},
  schedulerUpdate(dt){
    const blocked=this.acc&&this.acc.stage!=='bersih';
    const clear=!this.barCmd&&this.bar<.05&&!blocked&&!this.trains.some(t=>t.head-t.len<10);
    if(this.radioHold>0){this.radioHold-=dt;return;}
    if(clear)this.quiet+=dt;
    if(this.pair){this.pair.t-=dt;if(this.pair.t<=0&&this.trackFree(this.pair.trip)){this.spawnTrain(this.pair.trip);this.pair=null;}else if(this.pair.t<-8)this.pair=null;}
    const t=this.next;if(!t||this.hour>=21)return;
    if(clear&&!t.announced&&this.quiet>=this.need-22){t.announced=true;Radio.announce(t);}
    if(clear&&this.quiet>=this.need&&this.trackFree(t)){
      this.spawnTrain(t);
      /* persilangan: kereta kedua dalam satu penutupan, maksimal 2x per dinas */
      if(this.served>3&&this.pairs<2&&Math.random()<.12&&!t.wrong){this.pairs++;if(this.queue.length<2)this.fillQueue();const s=this.queue.shift(),tr=this.makeTrip(s,-t.dir);tr.late=0;tr.eta=t.eta;tr.sched=this.hour;this.pair={t:rand(6,11),trip:tr};}
      this.planNext(this.gapFor(this.hour));}
  },
  note(msg,kind){this.stats.log.push([this.clockText(),msg]);UI.toast(msg,kind);},
  addScore(n){this.stats.score+=n;},
  clockText(){const h=Math.floor(this.hour),m=Math.floor((this.hour-h)*60);return String(h%24).padStart(2,'0')+':'+String(m).padStart(2,'0');},

  /* ---------- tombol meja ---------- */
  pressClose(){if(this.glitch==='panel'){Audio3.deny();UI.toast('Panel macet. Reset sekring di dinding kanan pos.','bad');return false;}
    if(this.barCmd===1)return true;this.barCmd=1;this.barDelay=1.6;
    if(this.glitch==='sirene'){UI.toast('Sirene mati karena gangguan!','bad');}
    else if(this.sirenAuto==='selalu'||Math.random()<.5){this.siren=true;}else UI.toast('Sirene tidak aktif otomatis — tekan tombol SIRENE.','warn');
    return true;},
  pressOpen(){if(this.glitch==='panel'){Audio3.deny();UI.toast('Panel macet. Reset sekring di dinding kanan pos.','bad');return false;}
    if(this.trains.some(t=>t.head>-45&&t.head-t.len<10&&t.v>.3)){Audio3.deny();UI.toast('Interlok: kereta sedang melintas. Palang tidak boleh dibuka.','bad');return false;}
    const near=this.trains.some(t=>t.head<10&&t.state!=='stopped'&&-t.head/Math.max(t.v,1)<30);
    if(near&&this.barCmd===1){this.addScore(-6);this.note('Palang dibuka saat kereta mendekat (−6).','bad');}
    this.barCmd=0;this.barDelay=0;this.siren=false;return true;},
  pressSiren(){if(this.glitch==='sirene'){Audio3.deny();UI.toast('Sirene tidak merespons. Reset sekring di dinding pos.','bad');return false;}this.siren=!this.siren;return true;},
  resetFuse(){if(!this.glitch){UI.toast('Sekring normal.');return;}this.glitch=null;this.stats.handled++;this.addScore(6);this.note('Peralatan direset dan berfungsi kembali (+6).','good');},

  /* ---------- kendaraan ---------- */
  spawnVehicle(initial,type,dir){
    dir=dir||(Math.random()<.5?1:-1);if(!type){let r=Math.random();for(const[k,w]of Object.entries(LOC.mix)){r-=w;if(r<=0){type=k;break;}}type=type||'motor';}
    const t=VTYPES[type];let s=-115;
    if(initial){s=this.barCmd?rand(-100,-20):rand(-100,95);if(Math.abs(s)<14)s-=30;}
    if(this.vehicles.some(o=>o.dir===dir&&Math.abs(o.s-s)<(o.len+t.len)/2+4))return null;
    const node=makeVehicle(type);this.layer.add(node);
    const v={type,dir,s,len:t.len,w:t.w,vmax:t.v*rand(.85,1.1),v:t.v*.8,node,state:'drive',x:laneX(dir)+rand(-.25,.25)*(type==='motor'?3:1),flag:null,roll:0,hornT:0};
    this.vehicles.push(v);this.placeVehicle(v,0);return v;},
  removeVehicle(v){this.layer.remove(v.node);const i=this.vehicles.indexOf(v);if(i>=0)this.vehicles.splice(i,1);},
  placeVehicle(v,dt){const z=v.s*v.dir,n=v.node,hb=v.len*.35;n.x=v.x;n.z=z;const a=roadY(z+v.dir*hb),b=roadY(z-v.dir*hb);n.y=(a+b)/2;n.ry=v.dir>0?0:Math.PI;n.rx=-Math.atan2(a-b,hb*2);
    v.roll+=v.v*dt/n.wr;for(const w of n.wheels)w.rx=v.roll;},
  updateVehicles(dt){
    const closing=this.barCmd===1;   /* sirene saja tidak menghentikan pengguna jalan */
    for(const v of[...this.vehicles]){
      if(v.state==='wreck'||v.state==='stalled')  {v.v=0;continue;}
      if(v.back!==undefined){v.v=0;const clear=!this.vehicles.some(o=>o!==v&&o.dir===v.dir&&o.s<v.s&&v.s-o.s<(v.len+o.len)/2+.3);
        if(clear&&v.s>v.back){v.s-=1.1*dt;this.placeVehicle(v,-dt);}else delete v.back;continue;}
      const front=v.s+v.len/2;let limit=1e9;
      if(closing&&front<=STOP_S+.6){
        const room=STOP_S-front,canStop=v.v*v.v/(2*6)<=room+.7;
        if(v.flag==='nekat'){if(this.bar>.55&&canStop)limit=STOP_S;}
        else if(canStop||this.bar>.55)limit=STOP_S;
      }
      /* palang fisik */
      if(this.bar>.55){if(front<=-6.35)limit=Math.min(limit,v.flag==='dekat'?-6.5:STOP_S);else if(front<=EXIT_ARM-.25&&v.s-v.len/2<EXIT_ARM)limit=Math.min(limit,EXIT_ARM-.3);}
      if(v.flag==='dekat'&&closing&&front<=-6.35)limit=-6.5;
      /* kereta yang diam di perlintasan tidak bisa ditembus */
      for(const t of this.trains)if(t.v<1&&this.covers(t,v.x,v.w/2)){const edge=t.z*v.dir-1.65;if(front<=edge+.3)limit=Math.min(limit,edge-.2);}
      if(v.stallAt!==undefined&&v.s>=v.stallAt-6)limit=Math.min(limit,v.stallAt+v.len/2);
      /* antrean: jaga jarak & jangan berhenti di atas rel */
      let lead=null;for(const o of this.vehicles)if(o!==v&&o.dir===v.dir&&o.s>v.s&&!(Ending.on&&o.state==='wreck'&&Math.abs(o.x-v.x)>1.2)&&(!lead||o.s<lead.s))lead=o;
      if(lead){const rear=lead.s-lead.len/2;limit=Math.min(limit,rear-(v.type==='motor'?.7:1.3));
        if(front<=STOP_S+.3&&lead.v<1.5&&rear<5.5+v.len+1.3)limit=Math.min(limit,Math.max(front,STOP_S));}
      for(const p of this.peds)if(p.onRoad&&Math.abs(p.x-v.x)<1.6){const ps=p.z*v.dir;if(ps>front-.2&&ps<front+10)limit=Math.min(limit,ps-1);}
      if(Player.ready){const ps=Player.z*v.dir;if(Math.abs(Player.x-v.x)<v.w/2+.5&&ps>front-.3&&ps<front+9){limit=Math.min(limit,ps-.8);v.hornT-=dt;if(v.hornT<0&&v.v<1){v.hornT=rand(3,6);Audio3.carHorn([v.x,1,v.s*v.dir]);}}}
      const room=Math.max(0,limit-front),target=Math.min(v.vmax*(1-Weather.cur.rain*.28)*(v.flag==='nekat'&&closing?1.35:1),Math.sqrt(2*3.2*room));
      v.v=target<v.v?Math.max(target,v.v-9*dt):Math.min(target,v.v+2.6*dt);
      v.s+=Math.min(v.v*dt,room);
      if(v.stallAt!==undefined&&v.s>=v.stallAt-.15){delete v.stallAt;v.state='stalled';v.v=0;v.inspected=false;this.stats.stalls++;Audio3.cough([v.x,1,v.s*v.dir]);
        Book.event('mogok',`${VTYPES[v.type].name} mogok ${Math.abs(v.s)<4.5?'di atas rel':'dekat perlintasan'}`);this.note(`Kejadian: ${VTYPES[v.type].name} mogok ${Math.abs(v.s)<4.5?'DI ATAS REL!':'di dekat perlintasan'}`,'bad');}
      if(v.flag==='nekat'&&closing&&v.v>2&&v.s>-11&&!v.counted){v.counted=true;this.stats.violations++;Book.event('pelanggaran','Pengendara menerobos saat palang menutup');this.note('Pelanggaran: pengendara menerobos saat palang menutup!','bad');v.violT=8;}
      if(v.flag==='dekat'&&closing&&v.v<.1&&v.s+v.len/2>-6.8&&!v.counted){v.counted=true;this.stats.violations++;Book.event('pelanggaran','Pengendara mengantre terlalu dekat rel');this.note('Pelanggaran: pengendara mengantre terlalu dekat rel.','warn');}
      if(v.violT>0){v.violT-=dt;if(v.violT<=0&&!v.warned){this.addScore(-3);}}
      this.placeVehicle(v,dt);
      if(v.s>120)this.removeVehicle(v);
    }
    for(const d of[1,-1]){const i=d>0?0:1;if(Ending.on&&Ending.stage>0)break;this.spawnT[i]-=dt;if(this.spawnT[i]<0){const h=this.hour,busy=(h>6&&h<8.5)||(h>16&&h<18.5)?.65:h>19.5||h<6?1.8:1;this.spawnT[i]=rand(2.5,8)*busy*LOC.spawn;if(this.vehicles.length<LOC.maxVeh)this.spawnVehicle(false,null,d);}}
  },

  /* ---------- pejalan kaki ---------- */
  spawnPed(initial){const dir=Math.random()<.5?1:-1,x=(Math.random()<.5?-1:1)*(LOC.hw+rand(1.45,1.85)),s=initial?(this.barCmd?rand(-45,-12):rand(-45,45)):-45;
    const n=makePerson({hat:Math.random()<.25?pick([0xc0392b,0x2c3e50,0xf1c40f]):0});this.layer.add(n);const p={node:n,dir,x,s,z:s*dir,v:rand(1,1.6),flag:null,onRoad:false};this.peds.push(p);return p;},
  updatePeds(dt){
    for(const p of[...this.peds]){
      if(p.dead)continue;
      let go=true,face=p.dir>0?0:Math.PI,mode='walk';const closing=this.barCmd===1;
      if(this.trains.some(t=>t.v<1&&this.covers(t,p.x,.3)&&p.s<t.z*p.dir-1.6&&p.s>t.z*p.dir-2.4))go=false;
      if(closing&&p.s<=-7.9&&p.s>-8.6&&p.flag!=='pejalan')go=false;
      if(p.flag==='pejalan'&&closing&&p.s>-6.8&&!p.counted){p.counted=true;this.stats.violations++;Book.event('pelanggaran','Pejalan kaki melewati batas aman');this.note('Pelanggaran: pejalan kaki melewati batas aman!','bad');p.violT=9;}
      if(p.flag==='pejalan'&&closing&&p.s>=-4.6)go=false;  /* ragu di tepi rel */
      if(p.flag==='kembali'){p.s-=p.v*1.6*dt;face+=Math.PI;if(p.s<-9.5){p.flag=null;}}
      else if(go)p.s+=p.v*(p.s>-7&&p.s<7?1.35:1)*dt;else mode='idle';
      if(p.violT>0){p.violT-=dt;if(p.violT<=0&&!p.warned)this.addScore(-3);}
      p.z=p.s*p.dir;p.node.x=p.x;p.node.z=p.z;p.node.y=Math.abs(p.z)<5?.3:.14;p.node.ry=face;posePerson(p.node,mode,dt,p.v);
      if(p.s>46){this.layer.remove(p.node);this.peds.splice(this.peds.indexOf(p),1);}
    }
    this.pedT-=dt;if(this.pedT<0&&!Ending.on){this.pedT=rand(3,9);if(this.peds.length<LOC.maxPed&&this.hour<20.5)this.spawnPed(false);}
  },
  /* alat peringatan */
  warn(px,pz,fx,fz){Audio3.whistle();let best=null,bs=.8;
    const test=(o,x,z)=>{const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz);if(d>24||d<.1)return;const dot=(dx*fx+dz*fz)/d;if(dot<bs)return;best=o;bs=dot;};
    for(const v of this.vehicles)if(v.flag==='nekat'||v.flag==='dekat')test(v,v.x,v.s*v.dir);
    for(const p of this.peds)if(p.flag==='pejalan')test(p,p.x,p.z);
    if(!best){UI.toast('Peluit dibunyikan. Arahkan ke pelanggar untuk menegur.');return;}
    const active=this.barCmd===1||this.siren;best.warned=true;
    if(best.type){if(best.flag==='dekat'){best.back=Math.min(best.s,STOP_S-best.len/2);best.v=0;}best.flag=null;}else best.flag=active?'kembali':null;
    this.stats.warned++;this.stats.handled++;this.addScore(active?6:3);this.note('Teguran diterima, pelanggar mematuhi (+'+(active?6:3)+').','good');},

  /* ---------- kereta ---------- */
  spawnTrain(trip,eta){
    const comp=trip.comp,def=TRAINS[trip.cat],v=def.v*rand(.86,1.1)*(Weather.cur.fog>.6?.9:1),sec=eta||trip.eta;
    const t={...trip,type:trip.cat,v,vmax:v,head:-v*sec,len:comp.length,cars:comp.cars,sf:trip.cat==='krl'?comp.count:null,state:'run',node:new Node3(),roll:0,snd:Audio3.trainStart(trip.cat),horns:0,puff:0};
    for(const c of comp.cars)t.node.add(c);this.layer.add(t.node);this.trains.push(t);this.served++;
    this.placeTrain(t,0);
    const left=t.dir<0;this.commT=9;this.commSide[left?0:1]=1;
    Audio3.alarm(left);Audio3.radio();
    t.entry=this.shift?Book.train(t):null;
    if(this.shift){UI.banner(t);this.stats.log.push([this.clockText(),`${t.name} (${t.no}) datang dari ${left?'KIRI':'KANAN'}, jalur ${t.jalur}`]);}
    return t;},
  placeTrain(t,dt){t.roll+=t.v*dt/.45;
    for(const c of t.cars){const s=t.head-c.off;c.x=t.dir*s;c.z=t.z;c.y=RAIL_Y-.01;c.ry=t.dir*Math.PI/2*(c.flip?-1:1);c.visible=Math.abs(c.x)<480;for(const a of c.axles)a.rx=t.roll*(c.flip?-1:1);}},
  covers(t,x,half){const s=x*t.dir;return s<t.head+half&&s>t.head-t.len-half;},
  obstruction(t){const z=t.z;
    for(const v of this.vehicles){const vz=v.s*v.dir;if(Math.abs(v.x)<LOC.hw+.2&&Math.abs(vz-z)<1.55+v.len/2&&(v.v<1||v.state!=='drive'))return{kind:'vehicle',v};}
    for(const p of this.peds)if(!p.dead&&Math.abs(p.z-z)<1.5&&Math.abs(p.x)<LOC.hw+1.9)return{kind:'ped',p};
    if(this.acc&&this.acc.medics&&this.acc.medics.some(m=>Math.abs(m.z-z)<1.7))return{kind:'medis'};
    return null;},
  /* kereta yang bergerak tidak bisa ditembus: siapa pun di ruang bebas akan tertemper */
  collide(t){
    if(!this.shift||t.v<1)return;const open=!this.barCmd&&this.bar<.55;
    for(const v of[...this.vehicles]){if(v.state==='wreck'||Math.abs(v.s*v.dir-t.z)>1.45+v.len*.46||!this.covers(t,v.x,v.w*.45))continue;
      if(Ending.on)Ending.toss(t,v,false);
      else if(open&&!(t.redSeen&&v.state==='stalled')){Ending.toss(t,v,false);Ending.begin(t);}
      else{this.startAccident(v,t);Book.status(t,'Insiden tabrakan');t.state='brake2';t.hard=1.1;}}
    for(const p of this.peds){if(p.dead||Math.abs(p.z-t.z)>1.6||!this.covers(t,p.x,.25))continue;
      if(Ending.on)Ending.toss(t,p,true);
      else if(open){Ending.toss(t,p,true);Ending.begin(t);}
      else{p.s=-8.5;p.flag=null;this.addScore(-10);this.note('Nyaris celaka! Pejalan kaki melompat mundur (−10).','bad');}}},
  updateTrains(dt){
    let held=null;
    for(const t of[...this.trains]){
      const red=Player.signal==='merah',green=Player.signal==='hijau',closed=this.bar>.97,obs=this.obstruction(t);
      const d=TRAIN_STOP-t.head;
      if(t.state==='run'){
        /* masinis hanya berhenti bila melihat semboyan merah, perlu waktu reaksi dan jarak pengereman */
        if((red||t.mustStop)&&!t.redSeen&&t.head<-4&&t.head>-340){t.redSeen=true;t.react=1.4;t.redGood=!closed||!!obs||!!this.acc;}
        if(t.redSeen&&!t.braked){t.react-=dt;const need=d>1?t.v*t.v/(2*d):9;
          if(t.react<=0&&need>=.6){t.braked=true;t.state='brake';t.decel=Math.min(1.15,need);Audio3.brake([t.dir*t.head,1,t.z]);
            this.addScore(t.redGood?8:-4);this.note(t.redGood?'Masinis melihat semboyan MERAH, mengerem (+8).':'Semboyan merah tanpa bahaya: kereta tertahan (−4).',t.redGood?'good':'warn');
            if(need>1.25)this.note('Jarak terlalu dekat! Kereta tidak bisa berhenti sebelum perlintasan.','bad');}}
        /* palang masih terbuka: masinis membunyikan klakson panjang, kereta tetap melaju */
        if(!closed&&!t.warnHorn&&t.head>-170&&t.head<-20){t.warnHorn=true;Audio3.horn(t.type,[t.dir*t.head,3,t.z],2.6);}
        t.v=Math.min(t.vmax,t.v+.4*dt);
      }else if(t.state==='brake'){
        t.v=Math.max(0,t.v-t.decel*dt);
        if(t.v===0){t.state='stopped';t.greenT=0;this.note('Kereta berhenti. Amankan jalur, lalu tunjukkan semboyan HIJAU.','warn');Book.status(t,'Tertahan di sinyal');Radio.driver(t);}
      }else if(t.state==='stopped'){
        held=t;
        if(green){t.greenT+=dt;if(t.greenT>1.2){
            const onX=t.head>-6;   /* sudah berada di perlintasan: boleh maju untuk membebaskan jalan */
            const why=onX?null:!closed?'palang belum tertutup penuh':obs?'jalur masih terhalang':(this.acc&&!this.acc.cleared)?'penanganan kecelakaan belum selesai':null;
            if(why){t.greenT=-3;Audio3.deny();UI.toast('Izin ditolak: '+why+'.','bad');}
            else{t.state='depart';t.depT=0;t.mustStop=false;t.redSeen=false;t.braked=false;this.stats.green++;this.addScore(6);Audio3.horn(t.type,[t.dir*t.head,3,t.z],1.6);this.note('Semboyan hijau diterima. Kereta berjalan perlahan (+6).','good');}}}
        else t.greenT=Math.min(t.greenT,0)+ (t.greenT<0?dt:0);
      }else if(t.state==='depart'){t.depT+=dt;const target=t.depT<7?3:t.vmax;t.v=Math.min(target,t.v+(t.depT<7?.45:.65)*dt);}
      const prev=t.head;t.head+=t.v*dt;
      if(t.state==='brake2'){t.v=Math.max(0,t.v-(t.hard||1.1)*dt);if(t.v===0){t.state='stopped';t.greenT=0;}}
      this.collide(t);
      /* orang di atas rel */
      if(Player.ready&&t.v>2&&Math.abs(Player.z-t.z)<1.7){const s=Player.x*t.dir;if(s<=t.head+1&&s>t.head-t.len){this.addScore(-20);Player.respawn();this.note('Anda terserempet kereta! Selalu berdiri di luar ruang bebas (−20).','bad');}}
      /* klakson semboyan 35 */
      if(t.horns===0&&t.head>-330&&t.v>2){t.horns=1;Audio3.horn(t.type,[t.dir*t.head,3,t.z],1.5);}
      if(t.horns===1&&t.head>-110&&t.v>2){t.horns=2;Audio3.horn(t.type,[t.dir*t.head,3,t.z],.9);}
      /* lewat perlintasan */
      if(!t.graded&&prev<-4.8&&t.head>=-4.8){t.graded=true;if(closed){this.addScore(10);this.stats.onTime++;if(this.siren){this.addScore(2);this.stats.sirenOk++;}}else if(!Ending.on){this.stats.late++;this.addScore(-15);this.note('Kereta melintas saat palang belum tertutup! (−15)','bad');}}
      if(!t.greeted&&green&&t.state==='run'&&closed&&!obs&&t.head>-170&&t.head<-10){t.greeted=true;this.stats.green++;this.addScore(5);this.note('Semboyan hijau untuk kereta lewat (+5).','good');}
      if(!t.counted&&t.head-t.len>5){t.counted=true;const k=t.type==='krl'?'krl':t.type==='lokal'?'lokal':t.type==='jj'?'jj':'barang';this.stats[k]++;this.stats.total++;Book.passed(t);this.note(t.name+' sudah melintas penuh.','');if(this.shift&&Math.random()<.4)Radio.confirm(t);}
      this.placeTrain(t,dt);
      /* suara: ketukan setiap gandar melewati sambungan rel di x=±0 dan x=±12 */
      if(t.v>.3){for(const c of t.cars){const L=c.L;for(const off of[-L*.34-1.05,-L*.34+1.05,L*.34-1.05,L*.34+1.05]){const a=prev-c.off+off,b=t.head-c.off+off;if(a<0&&b>=0)Audio3.clack(t.snd,t.v);}}}
      const nx=clamp(Player.x*t.dir,t.head-t.len,t.head);
      Audio3.trainUpdate(t.snd,[t.dir*nx,1,t.z],[t.dir*(t.head-6),3,t.z],t.v,t.vmax);
      if(t.type!=='krl'&&t.v<t.vmax*.98||t.type!=='krl'){t.puff-=dt;if(t.puff<0&&Math.abs(t.head)<200){t.puff=t.state==='depart'?.12:.35;this.puff(t.dir*(t.head-t.cars[0].off-t.dir*0+(-1.8)),4.4,t.z,.3);}}
      if(t.head-t.len>520){Audio3.trainStop(t.snd);this.layer.remove(t.node);this.trains.splice(this.trains.indexOf(t),1);}
    }
    this.held=held;
  },
  puff(x,y,z,s){if(this.puffs.length>40)return;const n=new Node3(null,x,y,z);n.glass=Actors.mesh('puff',g=>g.ball(0,0,0,1,1,1,{c:[.45,.45,.47],r:1},8,6,.4,3));n.s=s;n.shadow=false;this.layer.add(n);this.puffs.push({n,a:0});},

  /* ---------- kecelakaan & ambulans ---------- */
  startAccident(v,train){
    if(this.acc){this.removeVehicle(v);return;}
    if(!v){const c=this.vehicles.filter(o=>o.type==='motor'&&o.s<-10&&o.s>-60&&o.state==='drive');v=c[0]||this.spawnVehicle(false,'motor')||this.vehicles.find(o=>o.state==='drive');if(!v)return;v.s=-rand(10,13);}
    const side=(v.s*v.dir)>=0?1:-1,px=v.x;Audio3.crash([px,1,v.s*v.dir]);
    if(train){this.stats.crashes++;this.addScore(-40);v.s=(side*rand(9.2,9.8))*v.dir;v.x=px>0?SX(5.9):-SX(5.9);}
    v.state='wreck';v.v=0;delete v.stallAt;this.placeVehicle(v,0);const n=v.node;n.rz=v.type==='motor'?1.45:.18;n.ry+=rand(-.8,.8);n.y+=v.type==='motor'?.3:.05;if(n.driver)n.driver.visible=false;
    const vz=v.s*v.dir,sz=Math.sign(vz)||1;const vic=makePerson({shirt:0x2f6fb0});this.layer.add(vic);
    vic.x=train?(v.x>0?SX(5.7):-SX(5.7)):clamp(v.x+(v.x>0?1:-1)*(v.w/2+1),-SX(5.4),SX(5.4));vic.z=train?sz*7:sz*Math.max(Math.abs(vz),7.2);vic.y=.14;vic.ry=rand(-1,1);posePerson(vic,'lie',.1);
    const acc=this.acc={v,vic,side:sz,stage:'baru',t:0,cleared:false,debris:[]};
    for(let i=0;i<4;i++){const d=new Node3(Actors.mesh('debris'+i,g=>{if(i===0)g.rbox(0,.06,0,.5,.1,.3,.03,{c:C(0xb02020),r:.3});else if(i===1)g.ball(0,.14,0,.16,.14,.16,{c:C(0x222222),r:.2},10,7);else for(let k=0;k<7;k++){const R=rng(k*9+i);g.push((R()-.5),.03,(R()-.5),R()*6);g.box(0,0,0,.06+R()*.2,.04,.05+R()*.12,{c:i===2?C(0x333333):C(0xbfd8e8),r:.2,m:.5});g.pop();}}),
        clamp(v.x+rand(-1.2,1.2),-SX(6.4),SX(6.4)),.04,vz+rand(-1.8,1.8));this.layer.add(d);acc.debris.push(d);}
    for(const p of this.peds)if(Math.abs(p.z-vz)<6)p.s=-9.5;
    this.note(train?'DARURAT! Kendaraan tertemper kereta. Periksa lokasi, lalu telepon bantuan.':'DARURAT! Kecelakaan di jalan dekat perlintasan. Periksa lokasi.','bad');
    this.stats.emergencies++;Book.event('darurat',train?`Kendaraan (${VTYPES[v.type].name}) tertemper kereta`:`Kecelakaan ${VTYPES[v.type].name} di jalan dekat perlintasan`);},
  inspectAccident(){const a=this.acc;if(!a||a.stage!=='baru')return;a.stage='diperiksa';this.addScore(6);this.note('Korban sadar, mengeluh nyeri. Kembali ke pos dan telepon Emergency Call (+6).','warn');},
  callAmbulance(){const a=this.acc;if(!a||(a.stage!=='baru'&&a.stage!=='diperiksa')){UI.toast('Operator: tidak ada laporan korban saat ini.');return;}
    if(a.stage==='baru'){this.addScore(-4);UI.toast('Sebaiknya periksa lokasi dulu sebelum menelepon (−4).','warn');}else this.addScore(8);
    a.stage='menunggu';a.t=rand(6,22);this.note('Operator: ambulans segera meluncur.','good');},
  updateAccident(dt){
    const a=this.acc;if(!a)return;a.t-=dt;const dir=-a.side;   /* datang dari sisi korban */
    const amb=a.amb;
    const move=(o,tx,tz,spd)=>{const dx=tx-o.x,dz=tz-o.z,d=Math.hypot(dx,dz);if(d<.12)return true;const k=Math.min(1,spd*dt/d);o.x+=dx*k;o.z+=dz*k;o.ry=Math.atan2(dx,dz);o.y=Math.abs(o.z)<4.6?.32:.03;return false;};
    const place=()=>{const n=amb.node;n.x=amb.x;n.z=amb.s*dir;n.y=.02;n.ry=dir>0?0:Math.PI;amb.roll+=amb.v*dt/n.wr;for(const w of n.wheels)w.rx=amb.roll;
      n.beacons.forEach((b,i)=>b.emi=(Math.floor(this.t*6)+i)%2?2:.05);};
    if(a.stage==='menunggu'&&a.t<=0){const node=makeVehicle('ambulans');this.layer.add(node);a.amb={node,s:-110,v:14,x:dir*.45,roll:0};a.stage='datang';Audio3.ambStart();this.note('Ambulans terlihat di jalan.','good');}
    else if(a.stage==='datang'){const goal=-11,room=goal-amb.s;amb.v=Math.min(14,Math.max(1.2,Math.sqrt(2*4*Math.max(0,room))));amb.s=Math.min(goal,amb.s+amb.v*dt);
      for(const v of this.vehicles)if(v.dir===dir&&v.state==='drive'&&v.s>amb.s&&v.s<amb.s+14&&Math.abs(v.x)<LOC.hw-1.2)v.x+=(Math.sign(v.x)*(LOC.hw-1.2)-v.x)*Math.min(1,dt*3);
      place();if(amb.s>=goal){amb.v=0;Audio3.ambStop();a.stage='keluar';a.t=1.5;}}
    else if(a.stage==='keluar'&&a.t<=0){const bz=(amb.s-3.1)*dir;a.medics=[-.55,.55].map(o=>{const m=makePerson({shirt:0xf4f4f4,pants:0x1f3a5f,hat:0xffffff,vest:false});m.x=amb.x+o;m.z=bz;this.layer.add(m);return m;});
      a.str=new Node3(Actors.mesh('stretcher',g=>{g.rbox(0,0,0,.62,.07,1.9,.03,{c:C(0xf08018),r:.6});for(const x of[-.33,.33])g.cyl([x,0,-1.15],[x,0,1.15],.025,.025,{c:C(0xcccccc),m:.9},6);}));this.layer.add(a.str);a.stage='menuju';}
    if(a.medics){
      const [m1,m2]=a.medics,v=a.vic;
      const carry=(mode)=>{a.str.visible=true;a.str.x=(m1.x+m2.x)/2;a.str.z=(m1.z+m2.z)/2;a.str.y=m1.y+.78;a.str.ry=Math.atan2(m1.x-m2.x,m1.z-m2.z);for(const m of a.medics)posePerson(m,mode,dt,1.3);};
      if(a.stage==='menuju'){const p=move(m1,v.x+.1,v.z-dir*-1.1,2),q=move(m2,v.x+.1,v.z-dir*1.1,2);carry('carry');if(p&&q){a.stage='tangani';a.t=6;}}
      else if(a.stage==='tangani'){a.str.x=v.x+.85;a.str.z=v.z;a.str.y=.2;a.str.ry=0;m1.x=v.x-.65;m1.z=v.z-.4;m2.x=v.x-.65;m2.z=v.z+.45;m1.ry=m2.ry=Math.PI/2;posePerson(m1,'kneel',dt);posePerson(m2,'kneel',dt);
        if(a.t<=0){a.stage='angkut';m1.x=v.x;m1.z=v.z+1.1*dir;m2.x=v.x;m2.z=v.z-1.1*dir;}}
      else if(a.stage==='angkut'){const bz=(amb.s-3.3)*dir;const p=move(m1,amb.x,bz+dir*1.1,1.6),q=move(m2,amb.x,bz-dir*1.1,1.6);carry('carry');v.x=a.str.x;v.z=a.str.z;v.y=a.str.y+.12;v.ry=a.str.ry;posePerson(v,'lie',dt);v.rig.hips.y=.92;
        /* geser titik putar badan ke tengah tandu */ v.x+=Math.sin(v.ry)*.85;v.z+=Math.cos(v.ry)*.85;
        if(p&&q){a.stage='naik';a.t=2;this.layer.remove(v);this.layer.remove(a.str);}}
      else if(a.stage==='naik'){for(const m of a.medics)posePerson(m,'idle',dt);if(a.t<=0){for(const m of a.medics)this.layer.remove(m);a.medics=null;a.stage='pergi';Audio3.ambStart();this.note('Korban dibawa ambulans ke puskesmas. Bersihkan puing dan kendaraan.','good');}}
    }
    if(a.stage==='pergi'){amb.v=Math.min(13,amb.v+3*dt);amb.s-=amb.v*dt;place();amb.v*=-1;amb.roll+=amb.v*dt/amb.node.wr*2;amb.v*=-1;
      if(amb.s<-115){this.layer.remove(amb.node);Audio3.ambStop();a.amb=null;a.stage='bersih';}}
    if(a.amb&&Audio3.ambu)Audio3.ambUpdate(dt,[a.amb.node.x,2,a.amb.node.z]);
  },
  clearDebris(d){const a=this.acc;this.layer.remove(d);a.debris.splice(a.debris.indexOf(d),1);this.addScore(2);Audio3.click();this.checkCleared();},
  checkCleared(){const a=this.acc;if(!a||a.debris.length||a.v||a.stage!=='bersih')return;a.cleared=true;this.stats.handled++;this.addScore(20);this.note('Lokasi kecelakaan bersih. Penanganan darurat selesai (+20).','good');this.acc=null;for(const t of this.trains)t.mustStop=false;},

  /* ---------- kejadian terjadwal ---------- */
  trigger(type){
    const approaching=f=>{const c=this.vehicles.filter(v=>v.state==='drive'&&!v.flag&&v.stallAt===undefined&&v.s<-13&&v.s>-80&&(!f||f(v))).sort((a,b)=>b.s-a.s);return c[0]||this.spawnVehicle(false,f?'motor':null);};
    const trainNear=this.trains.some(t=>t.state!=='stopped'&&t.head<20&&-t.head/Math.max(t.v,1)<34);
    if(type==='stall'){if(this.barCmd||trainNear||this.acc)return false;const v=approaching();if(!v)return false;v.stallAt=pick([-2.3,2.3,-2.3,-10]);v.flag=null;return true;}
    if(type==='nekat'){const v=approaching(v=>v.type==='motor');if(!v)return false;v.flag='nekat';return true;}
    if(type==='dekat'){const v=approaching(v=>v.type==='motor');if(!v)return false;v.flag='dekat';return true;}
    if(type==='pejalan'){const p=this.peds.find(p=>!p.flag&&p.s<-9)||this.spawnPed(false);if(p.s<-25)p.s=-18;p.flag='pejalan';return true;}
    if(type==='glitch'){if(this.glitch)return false;this.glitch=pick(['panel','sirene','lampu']);Audio3.deny();const m={panel:'Panel palang macet',sirene:'Sirene perlintasan tidak berbunyi',lampu:'Lampu alat pemberitahuan mati'}[this.glitch];if(this.glitch==='sirene')this.siren=false;
      this.note(`Gangguan: ${m}. Reset sekring di pos.`,'warn');Book.event(this.glitch==='panel'?'palang':this.glitch==='sirene'?'sirene':'lainnya',m);return true;}
    if(type==='accident'){if(this.acc||this.barCmd||trainNear)return false;this.startAccident();return true;}
    return false;},

  update(dt){
    this.t+=dt;
    if(this.shift){this.hour=Math.min(23.9,5.5+this.t/this.duration*15.5);
      if(!Ending.on)this.schedulerUpdate(dt);
      const e=Ending.on?null:this.events[0];if(e&&this.t>=e.t){if(this.trigger(e.type))this.events.shift();else{e.t=this.t+5;this.events.sort((a,b)=>a.t-b.t);}}
      if(!this.over&&!Ending.on&&(this.t>=this.duration+300||this.t>=this.duration&&!this.trains.length)){this.over=true;UI.report();}
    }else{ /* latar menu */
      this.demoT-=dt;if(this.demoT<0&&!this.trains.length){this.demoT=rand(20,34);const tr=this.makeTrip(pick(TRAIN_DB.filter(s=>s.cat==='krl'||s.cat==='jj'||s.cat==='lokal')),Math.random()<.5?1:-1);tr.late=0;this.spawnTrain(tr,14);this.barCmd=1;this.siren=true;}
      if(this.barCmd&&(!this.trains.length||this.trains.every(t=>t.head-t.len>25))){this.barCmd=0;this.siren=false;}
    }
    /* palang */
    if(this.barDelay>0)this.barDelay-=dt;
    else{const goal=this.barCmd;let nb=this.bar+clamp(goal-this.bar,-dt/5,dt/5.5);
      if(goal&&nb>.55&&this.bar<=.56){const under=this.vehicles.some(v=>[-6.2,6.2].some(z=>Math.abs(v.s*v.dir-z)<v.len/2+.15)||v.state==='drive'&&v.s+v.len/2>-6.35&&v.s-v.len/2<6.2);if(under){nb=Math.min(nb,.55);this.armHeld=true;}else this.armHeld=false;}else this.armHeld=false;
      this.bar=nb;}
    const flash=Math.floor(this.t*2.6)%2,warn=this.siren||this.barCmd===1;
    for(const b of this.W.barriers){b.pivot.rz=b.d*1.45*(1-this.bar);const k=2*(1+(this.night||0));b.lamps[0].emi=warn?(flash?k:.05):0;b.lamps[1].emi=warn?(flash?.05:k):0;}
    const P=this.W.parts;P.statusLamps[0].emi=this.bar<.02?1.6:0;P.statusLamps[1].emi=this.bar>.98?1.6:(this.bar>.02?(flash?1.6:0):0);
    this.commT-=dt;if(this.commT<=0)this.commSide=[0,0];
    const incoming=[0,0];for(const t of this.trains)if(t.head-t.len<0)incoming[t.dir<0?0:1]=1;
    P.comm.forEach((n,i)=>n.emi=this.glitch==='lampu'?0:incoming[i]?(this.commT>0?(flash?2.2:.1):1.3):0);
    Audio3.updateSiren(this.siren);
    Weather.update(dt,this);Radio.update(dt);Life.update(dt,this);this.updateVehicles(dt);this.updatePeds(dt);this.updateTrains(dt);this.updateAccident(dt);if(!Ending.on){Rekan.update(dt);Rani.update(dt);}Ending.update(dt);
    for(const v of this.vehicles)if(v.state==='stalled'&&Math.random()<dt*3)this.puff(v.x,.8,v.s*v.dir,.15);
    for(const p of[...this.puffs]){p.a+=dt;p.n.y+=dt*1.2;p.n.x+=dt*.3;p.n.s+=dt*.45;if(p.a>1.8){this.layer.remove(p.n);this.puffs.splice(this.puffs.indexOf(p),1);}}
  },
  inZone(){return this.vehicles.filter(v=>Math.abs(v.s*v.dir)<4.2+v.len/2);},
  summary(){const s=this.stats,max=Math.max(1,s.total*12),pct=clamp(Math.round((s.score/max)*100),0,100);
    const safe=s.crashes?'KECELAKAAN TERJADI':s.late?'ADA KELALAIAN':'AMAN';
    let grade=pct>=90?'A':pct>=75?'B':pct>=60?'C':pct>=40?'D':'E';if(s.crashes&&grade<'C')grade='C';
    const text={A:'Sangat baik. Prosedur dijalankan tepat waktu dan disiplin.',B:'Baik. Sedikit lagi menuju sempurna.',C:'Cukup. Tingkatkan ketepatan menutup palang dan semboyan.',D:'Kurang. Perlintasan sempat tidak terjaga dengan benar.',E:'Buruk. Perlu pembinaan ulang prosedur penjagaan.'}[grade];
    return{...s,pct,grade,safe,text,recorded:this.book.filter(e=>e.kind==='ev'&&e.cat!=='lainnya').length,unrecorded:this.pending.length,entries:this.book.length};}
};
