'use strict';
/* ===== Ending "Ditahan Polisi": palang tidak ditutup dan pengguna jalan tertemper kereta ===== */
const Ending={on:false,
  reset(){Object.assign(this,{on:false,t:0,stage:0,vehicles:0,people:0,tossed:[],car:null,cops:null,me:null,cuffs:null,done:false});$('endHud').hidden=true;},
  /* lempar kendaraan/orang keluar dari ruang bebas rel (tanpa adegan berdarah) */
  toss(train,o,isPed){
    const n=o.node,z0=n.z,x0=n.x,side=Math.sign(z0)||-o.dir;
    const x=clamp(x0+train.dir*rand(2,7),-SX(6.4),SX(6.4)),z=side*rand(5,9.5);
    const spin=(Math.random()<.5?-1:1),lean=isPed?0:o.type==='motor'?1.45:o.type==='mobil'||o.type==='taksi'?rand(.2,1.55):rand(.12,.4);
    this.tossed.push({o,isPed,t:0,dur:rand(.6,1),x0,z0,y0:n.y,x,z,ry0:n.ry,ry1:n.ry+spin*rand(1.5,4),rz:spin*lean,h:isPed?1.4:rand(.5,1.8)});
    if(isPed){o.dead=true;this.people++;}
    else{o.state='wreck';o.v=0;o.x=x;o.s=z*o.dir;delete o.stallAt;delete o.back;this.vehicles++;this.people+=o.type==='bus'?12:o.type==='angkot'?5:o.type==='motor'?1:2;if(n.driver)n.driver.visible=false;}
    Audio3.crash([x0,1,z0]);Sim.puff(x0,1,z0,.6);
    for(let i=0;i<5;i++){const d=new Node3(Actors.mesh('serpih'+i%3,g=>g.rbox(0,0,0,.22,.05,.14,.02,{c:C([0x333333,0xb02020,0xbfd8e8][i%3]),r:.3,m:.4})),clamp(x0+rand(-2.5,2.5),-SX(6.4),SX(6.4)),.34,side*rand(3.9,8));d.ry=rand(0,6);Sim.layer.add(d);}},
  begin(train){
    this.on=true;this.t=0;this.stage=0;App.speed=1;Sim.siren=true;train.state='brake2';train.hard=1.1;
    if(train.entry)Book.status(train,'Kecelakaan massal');
    Input.release();if(document.pointerLockElement)document.exitPointerLock();UI.show(null);$('hud').hidden=true;$('banner').hidden=true;$('toasts').innerHTML='';
    /* pengendara lain tetap melaju karena palang terbuka */
    for(const dir of[1,-1])for(const s of[-8,-14,-21]){const v=Sim.spawnVehicle(false,pick(['motor','motor','mobil','angkot','bajaj','taksi']),dir);if(!v)continue;
      if(Sim.vehicles.some(o=>o!==v&&o.dir===dir&&Math.abs(o.s-s)<(o.len+v.len)/2+.6)){Sim.removeVehicle(v);continue;}v.s=s;v.v=v.vmax;Sim.placeVehicle(v,0);}
    App.state='ending';Player.ready=false;Player.signal=null;Hand.root.visible=false;this.caption('KECELAKAAN! Palang tidak ditutup.');$('endHud').hidden=false;$('endSkip').hidden=true;},
  caption(t){$('endText').textContent=t;},
  police(){
    const g=new Geo(),white={c:C(0xe9ecef),r:.25,m:.3},blue={c:C(0x14245a),r:.3,m:.35},glass={c:[.03,.05,.08],r:.04,m:.7};
    g.rbox(0,.72,0,1.8,.6,4.3,.18,white);g.box(0,.72,0,1.82,.2,3.2,blue);g.rbox(0,1.24,-.25,1.66,.58,2.3,.24,white);
    g.box(0,1.27,.91,1.45,.38,.04,glass);g.box(0,1.27,-1.41,1.45,.36,.04,glass);for(const s of[-.84,.84])g.box(s,1.27,-.25,.02,.36,1.9,glass);
    for(const s of[-.82,.82])for(const z of[-1.4,1.4])g.cyl([s,.34,z],[s*1.12,.34,z],.34,.34,{c:C(0x151515),r:.8},16);
    for(const s of[-.55,.55]){g.ball(s,.75,2.15,.16,.09,.05,{c:C(0xfff6d8),e:1,r:.1},10,6);g.ball(s,.8,-2.15,.14,.08,.05,{c:C(0xd01810),e:.5},10,6);}
    const n=new Node3(g.build());
    n.beacons=[[-.34,0x2060ff],[.34,0xff2020]].map(([x,c])=>n.add(new Node3(Actors.mesh('pl'+c,q=>q.rbox(0,0,0,.6,.14,.26,.05,{c:C(c),e:1,r:.2})),x,1.6,-.2)));
    return n;},
  setScene(){
    const hw=LOC.hw;this.px=hw+1.7;this.pz=-10.6;this.lane=hw/2;
    for(const v of[...Sim.vehicles])if(v.state!=='wreck'&&v.x>-1&&v.s*v.dir<-4)Sim.removeVehicle(v);
    for(const p of[...Sim.peds])if(!p.dead&&p.x>0&&p.z<-3){Sim.layer.remove(p.node);Sim.peds.splice(Sim.peds.indexOf(p),1);}
    this.me=makePerson({shirt:0x2f6fb0,pants:0x222a38,vest:true,hat:0xffc21a});this.me.x=this.px;this.me.z=this.pz;this.me.y=.16;this.me.ry=-1.2;Sim.layer.add(this.me);
    this.car=this.police();this.car.x=this.lane;this.car.z=-42;this.car.y=.02;Sim.layer.add(this.car);
    Audio3.ambStart();this.caption('Polisi datang ke pos perlintasan…');},
  walk(p,tx,tz,dt,spd=1.5){const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d<.06){return true;}const k=Math.min(1,spd*dt/d);p.x+=dx*k;p.z+=dz*k;p.y=.16;p.ry=Math.atan2(dx,dz);posePerson(p,'walk',dt,spd);return false;},
  cuffPose(dt){posePerson(this.me,'idle',dt);const r=this.me.rig;for(const[a,s]of[[r.armL,1],[r.armR,-1]]){a[0].rx=.5;a[0].rz=-s*.34;a[1].rx=-.15;}r.head.rx=.3;r.head.ry=0;},
  update(dt){
    if(!this.on||this.done)return;this.t+=dt;
    for(const a of this.tossed){if(a.t>=1)continue;a.t=Math.min(1,a.t+dt/a.dur);const k=a.t,n=a.o.node;
      n.x=a.x0+(a.x-a.x0)*k;n.z=a.z0+(a.z-a.z0)*k;n.y=a.y0+(.18-a.y0)*k+Math.sin(k*Math.PI)*a.h;n.ry=a.ry0+(a.ry1-a.ry0)*k;
      if(a.isPed)posePerson(n,'lie',dt);else{n.rz=a.rz*k;n.rx=0;}}
    if(this.t>1.5)$('endSkip').hidden=false;
    if(this.stage===0){if(this.t>2.5)this.caption(`${this.vehicles} kendaraan tertemper · ±${this.people} orang jadi korban`);if(this.t>7){this.stage=1;this.t=0;this.setScene();}return;}
    const car=this.car,me=this.me;car.beacons.forEach((b,i)=>b.emi=(Math.floor(this.t*6)+i)%2?2.2:.05);
    if(this.stage===1){car.z=Math.min(-13.6,car.z+Math.max(1.5,Math.min(12,(-13.6-car.z)*1.2))*dt);posePerson(me,'idle',dt);
      if(car.z>=-13.65){this.stage=2;this.t=0;Audio3.ambStop();
        this.cops=[0,1].map(i=>{const p=makePerson({shirt:0x7a6238,pants:0x3d3018,hat:0x2b2418,skin:0xa87351});p.x=this.lane+1.15;p.z=-13.8-i*.9;p.y=.16;Sim.layer.add(p);return p;});this.caption('“Jangan bergerak. Ikut kami.”');}}
    else if(this.stage===2){const a=this.walk(this.cops[0],this.px-.15,this.pz-.62,dt),b=this.walk(this.cops[1],this.px+.15,this.pz+.72,dt);
      me.ry=-1.9;posePerson(me,'idle',dt);
      if(a&&b){this.stage=3;this.t=0;me.ry=1.2;this.cops[0].ry=Math.atan2(me.x-this.cops[0].x,me.z-this.cops[0].z);this.cops[1].ry=Math.atan2(me.x-this.cops[1].x,me.z-this.cops[1].z);this.caption('Tangan Anda diborgol.');}}
    else if(this.stage===3){this.cuffPose(dt);posePerson(this.cops[0],'push',0);const r=this.cops[0].rig;r.legL[0].rx=r.legR[0].rx=r.legL[1].rx=r.legR[1].rx=0;r.body.rx=.15;posePerson(this.cops[1],'talk',dt);
      if(this.t>1&&!this.cuffs){Audio3.click();setTimeout(()=>Audio3.click(),250);
        this.cuffs=new Node3(Actors.mesh('borgol',g=>{const m={c:C(0xd7dde2),m:.95,r:.2};for(const s of[-.09,.09])for(let i=0;i<10;i++){const a=i/10*6.283,b=(i+1)/10*6.283;g.cyl([s+Math.cos(a)*.055,0,Math.sin(a)*.055],[s+Math.cos(b)*.055,0,Math.sin(b)*.055],.014,.014,m,5);}g.box(0,0,0,.08,.016,.016,m);}),0,.93,-.27);me.add(this.cuffs);}
      if(this.t>3.5){this.stage=4;this.t=0;this.caption('Anda ditangkap karena kelalaian yang mencelakai banyak orang.');}}
    else if(this.stage===4){const tx=this.lane+1.05,tz=-13.6;const a=this.walk(me,tx,tz,dt,1.3);if(!a){const r=me.rig;for(const[arm,s]of[[r.armL,1],[r.armR,-1]]){arm[0].rx=.5;arm[0].rz=-s*.34;arm[1].rx=-.15;}}
      this.walk(this.cops[0],tx+.1,tz+.65,dt,1.35);this.walk(this.cops[1],tx+.7,tz-.2,dt,1.35);
      if(a||this.t>6){this.stage=5;this.t=0;me.visible=false;}}
    else if(this.stage===5){for(const c of this.cops)c.visible=false;car.z+=Math.min(5,this.t*2)*dt;if(this.t>2.5)this.finish();}},
  cam(){
    if(this.stage===0){const w=this.tossed[0],side=Math.sign(w.z)||1,sway=Math.sin(this.t*.25)*3;return{pos:[LOC.hw*.4+sway,4.6,side*14],target:[w.x*.7,.5,w.z*.6],fov:1};}
    const hw=LOC.hw;if(this.stage===1){return{pos:[hw-2.6,2.3,-5.2],target:[hw*.7,.9,-14],fov:1};}
    if(this.stage===3)return{pos:[this.px-2,1.75,this.pz+.5],target:[this.px,1.05,this.pz],fov:.8};
    if(this.stage>=4)return{pos:[hw-3.4,2.5,-7.4],target:[hw*.8,.9,-13],fov:.95};
    return{pos:[hw-1.6,1.9,-8.3],target:[hw+1.2,1,-11],fov:.85};},
  finish(){
    if(this.done)return;this.done=true;Audio3.ambStop();
    const s=Sim.summary();Object.assign(s,{grade:'E',pct:0,safe:'KECELAKAAN MASSAL — DITAHAN'});Sim.over=true;Book.save(s);
    $('arrestInfo').textContent=`Pukul ${Sim.clockText()} di ${LOC.post}, palang tidak ditutup saat kereta melintas. ${this.vehicles} kendaraan tertemper, ±${this.people} orang menjadi korban.`;
    $('endHud').hidden=true;App.state='report';UI.show('arrest');Audio3.suspend(true);}
};
