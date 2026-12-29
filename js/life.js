'use strict';
/* ===== Aktivitas warga: pedagang, pembeli, obrolan, duduk, anak sekolah, motor & mobil lingkungan ===== */
const Life={actors:[],side:[],
  root:null,
  /* [x depan, z, sisi, warung?] */
  shops(){const w=LOC.warung.map(([x,z,s])=>[SX(x)-s*1.3,z,s,true]);
    const rest=LOC.id==='B'?[[SX(9.5),14.5,1]]:LOC.id==='A'?[[SX(9.6),21.4,1],[SX(-9.6),-21.4,-1]]:[];return w.concat(rest);},
  add(role,x,z,opt={}){const n=makePerson(opt);if(opt.scale)n.s=opt.scale;n.far=60;n.x=x;n.z=z;n.y=Math.abs(x)<LOC.hw+2?.14:.05;this.root.add(n);const a={role,node:n,x,z,t:rand(0,5),stage:0,home:[x,z],...opt.extra};this.actors.push(a);return a;},
  reset(){if(this.root)Sim.W.root.remove(this.root);this.root=Sim.W.root.add(new Node3());this.actors=[];this.side=[];
    const low=Settings.quality==='rendah',shops=this.shops();
    shops.forEach(([x,z,side],i)=>{ /* pedagang di depan warung + gerobak */
      const wr=shops[i][3],v=this.add('vendor',wr?x+side*1.45:x+side*.2,wr?z+.25:z+2.3,{shirt:0xd68910,extra:{face:side<0?Math.PI/2:-Math.PI/2,shop:i}});v.node.ry=v.face;
      if(!low||i<2)this.add('buyer',side*(LOC.hw+1.1),z+rand(-6,6),{extra:{shop:i,side}});});
    const gx=SX(-7.9);this.add('chat',gx,8.6,{extra:{face:0}});this.add('chat',gx,9.7,{extra:{face:Math.PI}});
    if(!low){this.add('chat',SX(8.0),-18,{extra:{face:Math.PI/2}});this.add('chat',SX(9.1),-18,{extra:{face:-Math.PI/2}});}
    const s0=shops[0],sit=this.add('sit',s0[0]-s0[2]*.1,s0[1]+.75,{extra:{face:Math.PI/2}});sit.node.y=-.38;
    for(let i=0;i<(low?3:6);i++){const sx=i<3?-1:1,sz=i%2?1:-1;this.add('kid',sx*(LOC.hw+.75),sz*(16+i*5),{shirt:0xf4f4f4,pants:0xa81f24,scale:.72,extra:{dir:-sz,sz}});}
    /* kendaraan keluar masuk gang */
    for(const[type,sx,z]of(LOC.id==='B'?[['motor',-1,-17.6],['mobil',1,18.2]]:[['motor',-1,-17.4],['motor',1,24.8]])){const n=makeVehicle(type);n.far=90;this.root.add(n);
      const s={n,type,sx,z,x:sx*SX(24),t:rand(3,25),stage:'jauh',rider:null};n.visible=false;this.side.push(s);}
    this.shutter=shops.filter(s=>!s[3]).map(([x,z,side])=>{const g=new Geo();g.box(0,1.35,0,.08,2.5,2.6,{t:TEX.zinc,c:C(0x8d949a),m:.6,r:.5,s:1});const m=new Node3(g.build(),x+side*(LOC.id==='A'?.35:.15),0,z);m.visible=false;this.root.add(m);return m;});},
  update(dt,sim){const h=sim.hour,night=h>=19.5||h<5.4,morning=h>=5.8&&h<8.6,rain=Weather.cur.rain>.3;
    const walk=(a,tx,tz,sp)=>{const dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz);if(d<.15)return true;const k=Math.min(1,sp*dt/d);a.x+=dx*k;a.z+=dz*k;a.node.x=a.x;a.node.z=a.z;a.node.ry=Math.atan2(dx,dz);posePerson(a.node,'walk',dt,sp);return false;};
    const shops=this.shops();
    this.shutter.forEach(m=>m.visible=night);
    for(const a of this.actors){const n=a.node;a.t-=dt;
      if(a.role==='vendor'){n.visible=!(night&&a.shop>0);n.ry=a.face;posePerson(n,a.busy>0?'talk':'idle',dt);a.busy=(a.busy||0)-dt;}
      else if(a.role==='chat'){n.visible=!rain&&!(night&&h>21);n.ry=a.face;const talking=Math.floor((sim.t+(a.face>0?0:4))/4)%2;posePerson(n,talking?'talk':'idle',dt);}
      else if(a.role==='sit'){n.ry=a.face;posePerson(n,'sit',dt);n.rig.head.ry=Math.sin(sim.t*.4)*.7;n.rig.armR[0].rx=-.9-Math.max(0,Math.sin(sim.t*.7))*.9;}
      else if(a.role==='kid'){n.visible=morning||h>=12.5&&h<14.5;if(!n.visible)continue;const tz=a.sz*(a.goHome?40:12);
        if(walk(a,n.x,tz,1.25)){a.goHome=!a.goHome;a.t=rand(3,8);}if(Math.floor(sim.t/6+a.home[1])%3===0){a.x=n.x;posePerson(n,'talk',dt);} }
      else if(a.role==='buyer'){const[x,z,side,wr]=shops[a.shop],cx=x-side*(wr?.3:.85),bz=wr?z:z+2.3,open=!(night&&a.shop>0);
        if(a.stage===0){n.visible=false;if(a.t<0&&open){a.stage=1;n.visible=true;a.x=side*(LOC.hw+1.1);a.z=z+rand(-9,9);n.x=a.x;n.z=a.z;}}
        else if(a.stage===1){if(walk(a,cx,bz,1.15)){a.stage=2;a.t=rand(7,14);}}
        else if(a.stage===2){n.ry=side>0?Math.PI/2:-Math.PI/2;posePerson(n,'talk',dt);const v=this.actors.find(q=>q.role==='vendor'&&q.shop===a.shop);if(v)v.busy=.2;if(a.t<0)a.stage=3;}
        else if(walk(a,side*(LOC.hw+1.1),z+(a.shop%2?9:-9),1.15)){a.stage=0;a.t=rand(4,h>16&&h<19?10:28);}}}
    for(const s of this.side){const n=s.n,near=s.sx*(LOC.hw+2.8),far=s.sx*SX(24);s.t-=dt;let v=0;
      if(s.stage==='jauh'){if(s.t<0&&!(night&&Math.random()<.7)){s.stage='keluar';n.visible=true;s.x=far;}else if(s.t<0)s.t=30;}
      else if(s.stage==='keluar'){v=Math.min(3.5,Math.abs(s.x-near)+.4);s.x-=s.sx*v*dt;if(Math.abs(s.x-near)<.2){s.stage='berhenti';s.t=rand(9,18);
          s.rider=makePerson({});s.rider.x=s.x;s.rider.z=s.z+1.1;s.rider.y=.14;this.root.add(s.rider);if(n.driver)n.driver.visible=false;}}
      else if(s.stage==='berhenti'){posePerson(s.rider,'talk',dt);s.rider.ry=s.sx>0?-Math.PI/2:Math.PI/2;if(s.t<0){this.root.remove(s.rider);s.rider=null;if(n.driver)n.driver.visible=true;s.stage='masuk';}}
      else{v=2.6;s.x+=s.sx*v*dt;if(Math.abs(s.x)>=Math.abs(far)){s.stage='jauh';s.t=rand(15,h>16&&h<19?25:55);n.visible=false;}}
      n.x=s.x;n.z=s.z;n.y=.04;n.ry=(s.stage==='masuk'?-s.sx:-s.sx)>0?Math.PI/2:-Math.PI/2;s.roll=(s.roll||0)+v*dt*(s.stage==='masuk'?-1:1)/n.wr;for(const w of n.wheels)w.rx=s.roll;}
  }
};
