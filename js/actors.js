'use strict';
/* ===== Model: orang, kendaraan jalan, dan rangkaian kereta ===== */
const Actors={cache:{},
  mesh(key,fn){if(!this.cache[key]){const g=new Geo();fn(g);this.cache[key]=g.build();}return this.cache[key];}
};
const SKIN=[0xc68e68,0xa87351,0xd9a57e,0x8f5f42],SHIRT=[0x2f6fb0,0xc0392b,0x2e8b57,0x7d3c98,0xd68910,0x34495e,0xecf0f1,0x16a085,0xb03a5b],PANTS=[0x222a38,0x3a3a3a,0x51412f,0x1f3a5f];
const pick=a=>a[Math.random()*a.length|0];

/* Manusia bersendi: pinggul, lutut, bahu, siku */
function makePerson(opt={}){
  const sk=opt.skin??pick(SKIN),sh=opt.shirt??pick(SHIRT),pa=opt.pants??pick(PANTS),hat=opt.hat||0,key=[sk,sh,pa,hat].join();
  const n=new Node3();n.far=120;
  const hips=n.add(new Node3(null,0,.92,0));
  const body=hips.add(new Node3(Actors.mesh('t'+key,g=>{
    g.loft([[-.1,.14,-.02,.2,.08],[0,.17,-.05,.3,.1],[.1,.13,-.02,.2,.08]],{c:C(pa)});
    g.push(0,.32,0,0,-Math.PI/2);g.loft([[-.24,.14,-.1,.1,.09],[0,.16,-.11,.11,.1],[.18,.21,-.12,.12,.11],[.28,.19,-.09,.09,.09]],{c:C(sh),r:.9});g.pop();
    if(opt.vest){g.loft([[-.125,.165,.15,.45,.05],[.125,.165,.15,.45,.05]],{c:C(0xff7a00),r:.7});g.box(0,.27,.128,.34,.045,.01,{c:C(0xe8ffe0),e:.15});}
  })));
  const head=body.add(new Node3(Actors.mesh('h'+key,g=>{g.push(0,-.66,0);
    g.cyl([0,.56,0],[0,.66,0],.055,.05,{c:C(sk)});g.ball(0,.76,0,.11,.135,.12,{c:C(sk),r:.7},12,9);
    g.ball(0,.8,-.015,.118,.11,.125,{c:hat?C(hat):[.08,.06,.05],r:.6},12,7);if(hat)g.box(0,.81,.11,.16,.02,.1,{c:C(hat)});
    for(const s of[-.04,.04])g.ball(s,.77,.112,.014,.012,.01,{c:[.05,.04,.04]},6,4);
    g.box(0,.73,.118,.025,.04,.02,{c:C(sk)});
    g.pop();}),0,.66,0));
  const limb=(parent,x,y,l,r,col,end,endCol)=>{const up=parent.add(new Node3(Actors.mesh('u'+col+l+r,g=>{g.cyl([0,0,0],[0,-l,0],r,r*.82,{c:C(col),r:.9},8);g.ball(0,0,0,r,r,r,{c:C(col)},8,6);}),x,y,0));
    const lo=up.add(new Node3(Actors.mesh('l'+col+end+endCol+l,g=>{g.cyl([0,0,0],[0,-l,0],r*.8,r*.6,{c:C(end==='hand'?endCol:col),r:.8},8);g.ball(0,0,0,r*.82,r*.82,r*.82,{c:C(col)},8,6);
      if(end==='shoe')g.rbox(0,-l-.02,.05,.11,.08,.22,.03,{c:C(endCol),r:.5});else g.ball(0,-l-.04,0,.042,.055,.042,{c:C(endCol)},8,6);}),0,-l,0));return[up,lo];};
  const legL=limb(hips,.095,0,.42,.075,pa,'shoe',0x1a1a1a),legR=limb(hips,-.095,0,.42,.075,pa,'shoe',0x1a1a1a);
  const armL=limb(body,.235,.52,.28,.055,sh,'hand',sk),armR=limb(body,-.235,.52,.28,.055,sh,'hand',sk);
  n.rig={hips,body,head,legL,legR,armL,armR,phase:Math.random()*6};
  return n;
}
/* pose: walk, idle, sit, push, carry, wave, lie, kneel, point */
function posePerson(p,mode,dt,speed=1){
  const r=p.rig;r.phase+=dt*(mode==='walk'||mode==='carry'||mode==='push'?speed*4.2:2);const s=Math.sin(r.phase),c=Math.cos(r.phase);
  const set=(a,u,l,z=0)=>{a[0].rx=u;a[1].rx=l;a[0].rz=z;};
  r.hips.y=.92;r.body.rx=0;p.rx=0;
  if(mode==='walk'||mode==='carry'||mode==='push'){set(r.legL,s*.6,Math.max(0,c)*.8);set(r.legR,-s*.6,Math.max(0,-c)*.8);r.hips.y=.9+Math.abs(c)*.04;
    if(mode==='walk'){set(r.armL,-s*.45,-.25,.05);set(r.armR,s*.45,-.25,-.05);}
    else if(mode==='carry'){set(r.armL,-.35,-.6,.04);set(r.armR,-.35,-.6,-.04);}
    else{set(r.armL,-1.35,-.25);set(r.armR,-1.35,-.25);r.body.rx=.4;}}
  else if(mode==='sit'){set(r.legL,-1.45,1.45);set(r.legR,-1.45,1.45);set(r.armL,-.9,-.45);set(r.armR,-.9,-.45);r.body.rx=.12;}
  else if(mode==='kneel'){set(r.legL,-1.5,1.6);set(r.legR,.15,1.55);r.hips.y=.52;r.body.rx=.35;set(r.armL,-.9+s*.1,-.5);set(r.armR,-.9-s*.1,-.5);}
  else if(mode==='lie'){set(r.legL,0,.1);set(r.legR,-.2,.35);set(r.armL,0,-.1,.35);set(r.armR,-.15+s*.03,-.4,-.35);p.rx=-Math.PI/2;}
  else if(mode==='wave'){set(r.legL,0,0);set(r.legR,0,0);set(r.armL,0,-.1,.08);set(r.armR,-2.7,-.3+s*.35,-.25);}
  else if(mode==='talk'){set(r.legL,0,0);set(r.legR,0,0);const g=Math.sin(r.phase*2.3);set(r.armL,-.15,-.3,.08);set(r.armR,-.7-g*.3,-1.1+g*.4,-.15);r.head.rx=Math.sin(r.phase*1.7)*.09;r.head.ry=Math.sin(r.phase*.45)*.3;}
  else{r.head.ry=Math.sin(r.phase*.35)*.75;set(r.legL,0,0);set(r.legR,0,0);set(r.armL,s*.04,-.12,.07);set(r.armR,-s*.04,-.12,-.07);r.body.rx=Math.sin(r.phase*.6)*.015;}
}

/* ---------- Kendaraan (depan = +z lokal) ---------- */
const VTYPES={motor:{len:2,w:.8,v:8.5,h:1.7,name:'sepeda motor'},mobil:{len:4.5,w:1.92,v:8,h:1.5,name:'mobil'},angkot:{len:4,w:1.9,v:6.8,h:1.9,name:'angkot'},
  taksi:{len:3.7,w:1.95,v:8,h:1.8,name:'taksi'},bajaj:{len:2.7,w:1.1,v:5.5,h:1.9,name:'bajaj'},
  truk:{len:6.8,w:2.6,v:5.8,h:2.9,name:'truk'},bus:{len:10.5,w:2.5,v:6.2,h:3.1,name:'bus'},ambulans:{len:4.8,w:1.95,v:11,h:2.4,name:'ambulans'}};
function wheelMesh(r,w){return Actors.mesh('wh'+r+w,g=>{g.cyl([-w/2,0,0],[w/2,0,0],r,r,{c:[.06,.06,.065],r:.95},18);
  for(const s of[-1,1]){g.cyl([s*w/2,0,0],[s*(w/2+.012),0,0],r*.62,r*.6,{t:TEX.metal,c:C(0xc4c9ce),m:.85,r:.3},16);for(let i=0;i<5;i++){g.push(s*(w/2+.02),0,0,0,i*1.257);g.box(0,r*.3,0,.012,r*.45,.05,{c:[.25,.26,.28],m:.8,r:.4});g.pop();}
    g.cyl([s*w/2,0,0],[s*(w/2+.035),0,0],r*.13,r*.1,{c:C(0x888888),m:.9},8);}});}
function addWheels(n,list,r,w){n.wheels=[];for(const[x,z]of list){const wm=n.add(new Node3(wheelMesh(r,w),x,r,z));wm.far=70;n.wheels.push(wm);}n.wr=r;}
function lightsMesh(key,fr,rr){return Actors.mesh('lt'+key,g=>{for(const[x,y,z]of fr)g.ball(x,y,z,.1,.07,.04,{c:C(0xfff4cf),e:.9,r:.15},10,6);for(const[x,y,z]of rr)g.box(x,y,z,.16,.1,.04,{c:C(0xd01010),e:.5,r:.25});});}
function makeVehicle(type){
  const n=new Node3();n.type=type;const cols={mobil:[0xc0c4c8,0x1c1e22,0xb51d1d,0x1f4f9a,0xf2f2f2,0x6d7175],motor:[0xc21b1b,0x151515,0x1c4fa8,0xdddddd,0x2a7d4f],angkot:[0x1e8ad6,0x2ea84a,0xd8262c,0xf08a18],truk:[0xd9a514,0x2a7a3b,0xc4561c,0x3461a8],bus:[0xd22f27,0x1b5fa8,0x178a5a,0x6b2d8c],ambulans:[0xf5f6f4],taksi:[0x1f6fd0],bajaj:[0x1e5fbf]};
  const col=pick(cols[type]),paint={c:C(col),r:.22,m:.35},dark={c:[.07,.07,.08],r:.7},chrome={t:TEX.metal,c:C(0xd0d4d8),m:.9,r:.25},glassC={c:C(0x9fc3d8),r:.03,m:.5};
  const driver=(x,y,z)=>{const d=makePerson({});d.x=x;d.y=y-.92;d.z=z;posePerson(d,'sit',0);d.rig.legL[0].visible=d.rig.legR[0].visible=false;d.far=45;n.add(d);n.driver=d;return d;};
  const model={mobil:'mobil',angkot:'angkot',truk:'truck',motor:'sonic',bus:'bus',taksi:'taxi',bajaj:'bajaj'}[type];
  if(model&&(window.MODELS||{})[model]){
    const paint=type==='motor'?pick([[.95,.95,.95],[.76,.08,.08],[.1,.1,.11],[.11,.31,.66],[.95,.95,.95]]):type==='mobil'?pick([[.93,.94,.95],[.06,.06,.07],[.62,.64,.68],[.7,.05,.07],[.07,.2,.55],[.3,.32,.35],[.1,.35,.22],[.85,.5,.05]]):null;
    const m=n.body=n.add(Models.prop(model,paint,.65));n.wheels=m.axles;n.wr=m.wr;
    if(type==='motor'){const d=driver(0,.85,-.24);d.rig.legL[0].visible=d.rig.legR[0].visible=true;d.rig.legL[0].rx=d.rig.legR[0].rx=-1.3;d.rig.legL[1].rx=d.rig.legR[1].rx=1.35;d.rig.armL[0].rx=d.rig.armR[0].rx=-1.05;d.far=110;
      d.rig.body.add(new Node3(Actors.mesh('helm'+paint,g=>{g.ball(0,.8,0,.15,.15,.16,{c:paint,r:.15,m:.3},14,10);g.box(0,.77,.135,.2,.07,.04,{c:[.05,.07,.1],r:.05,m:.6});})));
      n.lamps=n.add(new Node3(lightsMesh('sn',[[0,.88,.73]],[[0,.82,-.9]])));}
    else if(type==='bajaj'){driver(0,.95,.42);n.lamps=n.add(new Node3(lightsMesh('bj',[[.3,.85,1.2],[-.3,.85,1.2]],[[.4,.72,-1.32],[-.4,.72,-1.32]])));}
    else if(type==='taksi'){driver(-.38,.82,-.1);n.lamps=n.add(new Node3(lightsMesh('tx',[[.62,.75,1.78],[-.62,.75,1.78]],[[.72,.95,-1.82],[-.72,.95,-1.82]])));}
    else if(type==='mobil'){driver(-.38,.62,.1);n.lamps=n.add(new Node3(lightsMesh('sk',[[.66,.66,2.2],[-.66,.66,2.2]],[[.7,.82,-2.22],[-.7,.82,-2.22]])));}
    else if(type==='angkot'){driver(-.4,.85,.95);n.lamps=n.add(new Node3(lightsMesh('ak',[[.66,.82,1.96],[-.66,.82,1.96]],[[.74,.9,-1.98],[-.74,.9,-1.98]])));}
    else if(type==='truk'){driver(-.55,1.55,2.35);n.lamps=n.add(new Node3(lightsMesh('tk',[[.85,.95,3.36],[-.85,.95,3.36]],[[.9,.85,-3.4],[-.9,.85,-3.4]])));}
    else{driver(-.6,1.55,4.2);n.lamps=n.add(new Node3(lightsMesh('b2',[[.9,.85,5.24],[-.9,.85,5.24]],[[.95,1.15,-5.27],[-.95,1.15,-5.27]])));}
  }else if(type==='motor'){
    n.body=n.add(new Node3(Actors.mesh('motor'+col,g=>{
      g.loft([[-.8,.07,.62,.78,.05],[-.5,.14,.55,.86,.09],[-.05,.13,.45,.8,.08],[.2,.1,.4,.68,.06]],paint);
      g.loft([[.3,.16,.45,.95,.1],[.55,.17,.55,1.02,.11],[.68,.08,.7,.98,.06]],paint);
      g.rbox(0,.86,-.3,.22,.09,.7,.04,dark);g.rbox(0,.38,.02,.24,.24,.42,.06,{t:TEX.metal,c:C(0x777b80),m:.8,r:.45});
      g.cyl([0,.3,.72],[0,1.05,.5],.035,.035,chrome,8);g.cyl([-.34,1.1,.5],[.34,1.1,.5],.022,.022,dark,6);
      g.cyl([.14,.34,-.1],[.15,.4,-.82],.05,.07,chrome,10);g.rbox(0,.62,.72,.14,.06,.34,.03,paint);g.rbox(0,.66,-.7,.16,.06,.34,.03,paint);
      for(const s of[-.3,.3]){g.cyl([s,1.1,.5],[s*1.25,1.24,.46],.008,.008,dark,4);g.ball(s*1.3,1.26,.46,.055,.04,.02,chrome,8,5);}
      g.box(0,.55,-.92,.22,.14,.02,{c:[.92,.92,.92]});})));
    addWheels(n,[[0,.66],[0,-.66]],.29,.1);
    const d=driver(0,.9,-.22);d.rig.legL[0].visible=d.rig.legR[0].visible=true;d.rig.legL[0].rx=d.rig.legR[0].rx=-1.3;d.rig.legL[1].rx=d.rig.legR[1].rx=1.35;d.rig.armL[0].rx=d.rig.armR[0].rx=-1.05;d.far=110;
    d.rig.body.add(new Node3(Actors.mesh('helm'+col,g=>{g.ball(0,.8,0,.15,.15,.16,{c:C(col),r:.15,m:.3},14,10);g.box(0,.77,.135,.2,.07,.04,{c:[.05,.07,.1],r:.05,m:.6});})));
    n.lamps=n.add(new Node3(lightsMesh('m',[[0,.95,.69]],[[0,.74,-.83]])));
  }else if(type==='mobil'||type==='angkot'||type==='ambulans'){
    const van=type!=='mobil',L=VTYPES[type].len/2,W=type==='mobil'?.88:type==='angkot'?.82:.95,top=type==='mobil'?1.48:type==='angkot'?1.9:2.3;
    n.body=n.add(new Node3(Actors.mesh(type+col,g=>{
      g.loft([[-L,W*.82,.48,.88,.16],[-L+.2,W*.97,.34,1.02,.2],[-L*.45,W,.3,1.06,.2],[L*.45,W,.3,1.04,.2],[L-.5,W*.97,.32,.96,.22],[L-.1,W*.86,.38,.8,.2],[L,W*.7,.45,.68,.12]],{...paint,seg:5});
      const b=-L+.12,f=van?L-.75:L*.28,ws=van?L-1.35:L*-.02+.0;
      g.loft([[van?b:b+.3,W*.84,top-.1,top,.1],[b+.55,W*.86,top-.09,top+.03,.09],[ws,W*.86,top-.09,top+.02,.09],[ws+.12,W*.82,top-.12,top-.04,.06]],paint);
      /* pilar */
      for(const s of[-1,1]){const x=s*W*.86;g.cyl([s*W*.95,1,f],[x*.97,top-.06,ws],.04,.035,paint,6);g.cyl([s*W*.95,1,b+(van?0:.1)],[x*.97,top-.06,b+(van?.08:.5)],.06,.05,paint,6);
        g.cyl([s*W*.97,1.02,-.25],[x*.97,top-.07,-.3],.04,.035,dark,6);g.ball(s*(W+.09),1.12,f-.12,.09,.07,.06,paint,8,6);
        g.box(s*(W+.004),.78,-.2,.008,.05,.22,chrome);g.box(s*(W+.001),.66,0,.006,.45,.012,dark);
        for(const z of[L*.62,-L*.62])g.cyl([s*(W-.18),.34,z],[s*(W+.012),.34,z],.41,.41,dark,18);}
      g.rbox(0,.45,L-.04,W*1.6,.2,.14,.05,dark);g.rbox(0,.47,-L+.03,W*1.65,.2,.12,.05,dark);
      g.box(0,.66,L+.005,W*.8,.14,.02,{c:[.05,.05,.05],m:.6,r:.3});for(let i=0;i<3;i++)g.box(0,.62+i*.04,L+.02,W*.75,.01,.01,chrome);
      for(const z of[L+.04,-L-.04])g.box(0,.5,z,.42,.12,.01,{c:[.93,.93,.93]});
      g.box(0,1.02,(f+b)/2,W*1.6,.06,f-b,dark);
      if(type==='angkot'){g.box(0,top+.12,0,.5,.18,.3,{c:C(0xf4f4f4),e:.1});g.box(0,1.25,-.1,.06,.06,2,dark);for(const s of[-1,1])g.box(s*(W+.008),.9,0,.01,.1,L*1.7,{c:C(0xffe23a)});}
      if(type==='ambulans'){for(const s of[-1,1]){g.box(s*(W+.008),.86,0,.01,.14,L*1.85,{c:C(0xd8202a)});g.box(s*(W*.9),1.55,-L*.55,.14,.9,1.2,paint);g.box(s*(W*.9+.08),1.6,-L*.55,.01,.45,.13,{c:C(0xd8202a)});g.box(s*(W*.9+.08),1.6,-L*.55,.01,.13,.45,{c:C(0xd8202a)});}
        g.box(0,1.45,-L+.1,W*1.7,1.1,.1,paint);}
    })));
    n.glass=null;
    const gm=n.add(new Node3());gm.glass=Actors.mesh('g'+type,g=>{const b=-L+.14,f=van?L-.75:L*.28,ws=van?L-1.35:0;
      g.loft([[b,W*.93,.98,top-.35,.14],[b+(van?.08:.55),W*.86,.98,top-.07,.1],[ws,W*.86,.98,top-.07,.1],[f,W*.93,.98,1.08,.04]],{...glassC});});
    addWheels(n,[[W-.1,L*.62],[-(W-.1),L*.62],[W-.1,-L*.62],[-(W-.1),-L*.62]],.33,.22);
    driver(-.38,.82,van?L-1.55:-.15);
    n.lamps=n.add(new Node3(lightsMesh(type,[[W*.58,.74,L-.03],[-W*.58,.74,L-.03]],[[W*.7,.82,-L+.01],[-W*.7,.82,-L+.01]])));
    if(type==='ambulans'){n.beacons=[[-.4,0x2060ff],[.4,0xff2020]].map(([x,c])=>{const b=n.add(new Node3(Actors.mesh('bc'+c,g=>g.rbox(0,0,0,.34,.14,.24,.05,{c:C(c),e:1,r:.2})),x,top+.12,L-1.8));return b;});}
  }else if(type==='truk'){
    n.body=n.add(new Node3(Actors.mesh('truk'+col,g=>{
      g.loft([[1.5,1.08,.75,2.55,.18],[2.9,1.1,.7,2.5,.2],[3.3,1.05,.7,1.75,.18],[3.4,1,.75,1.4,.1]],paint);
      g.box(0,2.02,3.19,1.85,.6,.06,glassC);for(const s of[-1,1]){g.box(s*1.1,1.95,2.4,.02,.6,.9,glassC);g.cyl([s*1.12,1.7,3.2],[s*1.35,1.9,3.3],.02,.02,dark);g.rbox(s*1.37,1.9,3.3,.06,.35,.14,.02,dark);}
      g.box(0,.72,-.2,1.2,.22,6.4,dark);g.rbox(0,.72,3.42,2.3,.26,.14,.04,dark);
      g.box(0,1.2,-1.1,2.35,.12,4.6,{t:TEX.wood,c:C(0x6b4a2c)});
      for(const s of[-1,1])for(let z=-3.3;z<1.1;z+=.45)g.box(s*1.16,1.75,z+.22,.09,1,.4,{t:TEX.wood,c:C(0x9b6b3c)});
      g.box(0,1.75,1.2,2.35,1,.1,{t:TEX.wood,c:C(0x9b6b3c)});g.box(0,1.75,-3.38,2.35,1,.08,{t:TEX.wood,c:C(0x9b6b3c)});
      g.loft([[-3.25,.9,1.3,2.35,.5],[-1.2,1.08,1.3,2.75,.6],[1.05,.95,1.3,2.45,.55]],{t:TEX.grime,c:C(0x3f6f8f),r:.9});
      for(const s of[-.7,.7])g.box(s,2.1,-1.1,.05,1.35,4.5,{c:C(0xe0c060)});
      g.box(0,.55,3.48,.5,.14,.01,{c:[.05,.05,.05]});})));
    addWheels(n,[[.98,2.6],[-.98,2.6],[.98,-1.5],[-.98,-1.5],[.98,-2.6],[-.98,-2.6]],.48,.34);driver(-.5,1.75,2.55);
    n.lamps=n.add(new Node3(lightsMesh('t',[[.75,1.05,3.42],[-.75,1.05,3.42]],[[.9,1,-3.45],[-.9,1,-3.45]])));
  }else if(type==='bus'){
    n.body=n.add(new Node3(Actors.mesh('bus'+col,g=>{
      g.loft([[-4.75,1.15,.55,1.5,.25],[-4.5,1.25,.45,1.5,.2],[4.4,1.25,.45,1.5,.2],[4.75,1.15,.55,1.5,.25]],paint);
      g.loft([[-4.7,1.15,2.65,3,.18],[-4.4,1.24,2.65,3.1,.2],[4.2,1.24,2.65,3.1,.2],[4.65,1.14,2.65,2.95,.18]],paint);
      for(let z=-4.6;z<=4.6;z+=1.15)for(const s of[-1,1])g.box(s*1.21,2.08,z,.07,1.2,.12,dark);
      g.box(0,3.2,-.5,1.6,.2,3,{c:C(0xdddddd),r:.5});g.box(0,2.85,4.66,1.7,.25,.02,{c:C(0xffb020),e:.5});
      for(const s of[-1,1]){g.box(s*1.258,1.15,0,.01,.22,9,{c:[.95,.95,.95]});g.box(s*1.258,.92,0,.01,.1,9,{c:C(0xffd21a)});g.rbox(s*1.45,2.1,4.7,.08,.4,.16,.03,dark);
        for(const z of[3.1,-2.9])g.cyl([s*.95,.5,z],[s*1.262,.5,z],.6,.6,dark,18);}
      g.rbox(0,.6,4.8,2.4,.3,.12,.05,dark);g.box(0,.75,4.86,.5,.14,.01,{c:[.95,.95,.95]});
      for(let z=-4;z<3.4;z+=1)for(const x of[-.75,.75])g.rbox(x,1.75,z,.45,.7,.14,.06,{c:C(0x35485e)});})));
    const gm=n.add(new Node3());gm.glass=Actors.mesh('gbus',g=>g.loft([[-4.68,1.14,1.5,2.66,.1],[4.55,1.2,1.5,2.66,.1],[4.72,1.14,1.45,2.66,.15]],glassC));
    for(let i=0;i<5;i++){const p=makePerson({});p.x=i%2?.75:-.75;p.y=1.55-.92;p.z=-3.6+i*1.4;posePerson(p,'sit',0);p.rig.legL[0].visible=p.rig.legR[0].visible=false;p.far=35;n.add(p);}
    addWheels(n,[[1.08,3.1],[-1.08,3.1],[1.08,-2.9],[-1.08,-2.9]],.52,.3);driver(-.6,1.55,3.9);
    n.lamps=n.add(new Node3(lightsMesh('b',[[.85,1,4.76],[-.85,1,4.76]],[[.95,1,-4.77],[-.95,1,-4.77]])));
  }
  /* bayangan kontak (AO) */
  const t=VTYPES[type],aw=t.w*({motor:.16,bajaj:.34,taksi:.34}[type]||.42);const ao=n.add(new Node3(Actors.mesh('ao'+type,g=>g.loft([[-t.len/2*.82,aw,.035,.045,.004],[t.len/2*.82,aw,.035,.045,.004]],{c:[.05,.05,.05],r:1}))));ao.shadow=false;ao.far=60;
  return n;
}

/* ---------- Kereta (rangka lokal: panjang sepanjang z, depan = +z) ---------- */
function bogieMesh(){return Actors.mesh('bogie',g=>{const d={t:TEX.grime,c:C(0x2e2f31),m:.6,r:.6};for(const s of[-1,1]){g.rbox(s*.92,.62,0,.14,.28,2.9,.05,d);for(const z of[-1.05,1.05]){g.rbox(s*.98,.45,z,.12,.24,.3,.04,d);}
    for(const z of[-.35,.35])g.cyl([s*.98,.6,z],[s*.98,.95,z],.12,.12,{c:C(0x555555),m:.7},8);}g.box(0,.72,0,1.9,.18,.55,d);
  for(const s of[-1,1]){for(const z of[-1.05,1.05]){g.box(s*1.07,.45,z,.07,.2,.2,{c:C(0x8a8d90),m:.8,r:.35});for(const k of[-.3,.3])for(let i=0;i<4;i++)g.cyl([s*.98,.55+i*.07,z+k],[s*.98,.58+i*.07,z+k],.085,.085,{c:C(0x1b1b1b),m:.7},8);
        for(const k of[-.5,.5])g.box(s*.72,.43,z+k,.12,.3,.08,{c:C(0x3b332c),m:.6});}
      g.cyl([s*1.08,.45,-.55],[s*1.08,.95,-.2],.035,.035,{c:C(0xb4b8ba),m:.9,r:.3},6);g.cyl([s*1.08,.66,.15],[s*1.08,.66,.7],.09,.09,{c:C(0x44484c),m:.7},8);}});}
function axleMesh(){return Actors.mesh('axle',g=>{g.cyl([-.75,0,0],[.75,0,0],.075,.075,{c:C(0x444444),m:.8,r:.4},8);for(const s of[-1,1]){g.cyl([s*.5,0,0],[s*.62,0,0],.43,.43,{t:TEX.metal,c:C(0x5a5550),m:.85,r:.35},18);g.cyl([s*.49,0,0],[s*.52,0,0],.47,.47,{c:C(0x3a3632),m:.8,r:.5},18);
      g.box(s*.63,.2,0,.02,.3,.09,{c:C(0xb8b8b8),m:.8});g.box(s*.63,-.2,0,.02,.3,.09,{c:C(0x222222),m:.8});}});}
const UF={t:TEX.grime,c:C(0x34363a),m:.5,r:.7};
function underframe(g,L){g.box(0,1.08,0,2.6,.2,L,UF);g.rbox(.55,.72,.5,.8,.5,2.6,.08,UF);g.rbox(-.6,.74,-1,.75,.45,2,.08,UF);g.cyl([.9,.8,-3],[.9,.8,-1.2],.22,.22,UF,10);
  for(const s of[-1,1]){g.box(0,1.05,s*(L/2+.22),.45,.22,.5,{c:C(0x222222),m:.7});for(const x of[-.85,.85])g.cyl([x,1.08,s*L/2],[x,1.08,s*(L/2+.28)],.14,.14,{c:C(0x555555),m:.8},10);}}
function gangway(g,L){for(const s of[-1,1]){const z=s*(L/2+.2);g.box(0,2.45,z,2.05,2.35,.42,{c:[.07,.07,.08],r:.9});for(const k of[-.15,0,.15])g.box(0,2.45,z+k,2.3,2.52,.06,{c:[.12,.12,.13],r:.85});
    g.box(0,1.3,z,1.9,.08,.46,{t:TEX.metal,c:C(0x55585c),m:.8});g.box(0,.98,s*(L/2+.36),.22,.18,.34,{c:C(0x202224),m:.8});for(const x of[-.45,.45])g.cyl([x,1.25,s*L/2],[x,.8,s*(L/2+.4)],.028,.028,{c:C(0x111111)},5);}}
/* gerbong penumpang: kaca asli + siluet penumpang */
function coach(g,gg,o){const L=o.L,W=1.48,body={t:TEX.grime,c:C(o.body),r:o.rough??.35,m:o.metal??.3},h=L/2;
  underframe(g,L);gangway(g,L);
  g.loft([[-h,W,1.18,2.15,.12],[h,W,1.18,2.15,.12]],{...body,s:4});g.loft([[-h,W,3.2,3.5,.1],[h,W,3.2,3.5,.1]],{...body,s:4});
  g.loft([[-h,W*.96,3.42,3.8,.36],[-h+.3,W*.98,3.42,3.95,.45],[h-.3,W*.98,3.42,3.95,.45],[h,W*.96,3.42,3.8,.36]],{t:TEX.metal,c:C(o.roof),m:.6,r:.55});
  for(const s of[-1,1]){
    for(const e of[-h+.06,h-.06])g.box(s*(W-.04),2.67,e,.08,1.1,.12,body);
    const doors=o.doors.map(f=>f*L);
    const[sp,pw]=o.win==='eks'?[2.3,.22]:o.win==='suite'?[3.1,.75]:o.win==='eko'?[1.05,.34]:o.win==='ekong'?[1.9,.1]:o.win==='bisnis'?[1.45,.46]:[1.55,.3];for(let z=-h+1.25;z<h-.8;z+=sp)g.box(s*(W-.04),2.67,z,.08,1.1,pw,body);
    { const fr={c:C(o.win==='ekong'?0x0c0e10:o.win==='bisnis'?0x8d9296:0x2a2d30),m:.6,r:.35},len=o.win==='ekong'?L-2.4:L-1.9;
      for(const y of[2.14,3.21])g.box(s*(W+.004),y,0,.012,o.win==='ekong'?.11:.05,len,fr);
      if(o.win==='bisnis'||o.win==='eko')g.box(s*(W-.02),o.win==='bisnis'?2.9:2.74,0,.03,.05,len,fr); }
    for(const z of doors){for(const k of[-.76,.76])g.cyl([s*(W+.07),1.5,z+k],[s*(W+.07),2.9,z+k],.022,.022,{c:C(0xd8d8d8),m:.9,r:.3},6);
      for(let i=0;i<2;i++)g.box(s*(W-.06+i*.08),1.02-i*.24,z,.26,.05,1.3,{t:TEX.metal,c:C(0x5b5e62),m:.8});}
    if(o.win==='suite')for(const y of[2.12,3.22])g.box(s*(W+.007),y,0,.014,.07,L-1.6,{c:C(0xc9a227),m:.8,r:.3});
    for(const z of doors){g.box(s*(W+.012),2.22,z,.03,2.06,1.35,{t:TEX.metal,c:C(o.door),m:.55,r:.35});g.box(s*(W+.032),2.22,z,.01,2.04,.03,{c:[.05,.05,.05]});
      for(const k of[-.33,.33])g.box(s*(W+.032),2.65,z+k,.012,.85,.44,{c:C(0x1c2a36),r:.05,m:.6});}
    for(const[y,hh,col]of o.stripes||[])g.box(s*(W+.006),y,0,.012,hh,L-.05,{c:C(col),r:.3});
    if(o.pattern){const x=s*(W+.007),A={c:C(o.a),r:.3},B={c:C(o.b),r:.3},q=(z0,z1,y0,y1,z2,z3,c)=>{const p=[[x,y0,z0],[x,y0,z1],[x,y1,z3],[x,y1,z2]];if(s>0)p.reverse();g.quad(p[0],p[1],p[2],p[3],c);};
      if(o.pattern==='sabuk'){g.box(x,1.72,0,.012,.5,L-.05,A);g.box(x,2.04,0,.012,.07,L-.05,B);g.box(x,3.34,0,.012,.12,L-.05,A);}
      else if(o.pattern==='dua'){g.box(x,1.95,0,.012,.18,L-.05,A);g.box(x,1.6,0,.012,.3,L-.05,B);g.box(x,3.36,0,.012,.09,L-.05,A);}
      else if(o.pattern==='gelombang'){const n=28;for(let i=0;i<n;i++){const z0=-h+i*L/n,z1=z0+L/n,y=t=>1.75+Math.sin(t/L*12.6)*.25;q(z0,z1,1.22,y(z0),z0,z1,A);q(z0,z1,y(z0)+.02,y(z0)+.12,z0,z1,B);}g.box(x,3.34,0,.012,.1,L-.05,A);}
      else if(o.pattern==='diagonal'){g.box(x,1.62,0,.012,.34,L-.05,A);for(const e of[-1,1])for(let k=0;k<3;k++){const z=e*(h-1.3-k*.85);q(z-.25,z+.25,1.22,3.4,z-.25+e*1.1,z+.25+e*1.1,k===1?B:A);}}
      else if(o.pattern==='blok'){g.box(x,1.7,0,.012,.12,L-.05,B);for(const e of[-1,1])g.box(x,2.33,e*(h-1.4),.011,2.2,2.3,A);g.box(x,1.42,0,.012,.34,L-.05,A);}}
    if(o.plate!==undefined){const x=s*(W+.03),w=o.plateW||3.2,y=o.plateY||1.48,z=o.plateZ||0;const p=s>0?[[x,y-.21,z+w/2],[x,y-.21,z-w/2],[x,y+.21,z-w/2],[x,y+.21,z+w/2]]:[[x,y-.21,z-w/2],[x,y-.21,z+w/2],[x,y+.21,z+w/2],[x,y+.21,z-w/2]];
      g.quad(p[0],p[1],p[2],p[3],{t:o.plate,r:.4,e:.12},[[0,1],[1,1],[1,0],[0,0]]);}
    g.box(s*(W+.02),3.02,-h*.45,.012,.2,1.3,{c:[.03,.03,.04],r:.2});g.box(s*(W+.028),3.02,-h*.45,.008,.07,1.05,{c:C(0xffa21a),e:.8});
    for(let z=-h+1;z<h;z+=2.4)g.box(s*.9,3.93,z,.08,.05,1.4,{c:C(0x777777),m:.7});
  }
  if(o.win==='eko'){for(let z=-h+1.6;z<h-1;z+=2.1){g.cyl([0,3.92,z],[0,4.08,z],.28,.34,{t:TEX.metal,c:C(0x9da2a6),m:.7},12);g.cyl([0,4.08,z],[0,4.12,z],.34,.1,{c:C(0x6d7175),m:.7},12);}
      for(const x of[-.8,.8])g.box(x,3.93,0,.12,.07,L-1.2,{c:C(0x6d7175),m:.7});}
  else if(o.win==='bisnis'){g.rbox(0,4.02,-L*.2,1.7,.22,4,.08,{t:TEX.metal,c:C(0xbfc4c8),m:.5,r:.5});for(let z=0;z<h-1.5;z+=1.8)g.rbox(0,4,z,.7,.2,.9,.09,{t:TEX.metal,c:C(0x8f9498),m:.7});}
  else if(o.win==='ekong'){g.rbox(0,3.99,0,2.05,.18,L-3,.08,{t:TEX.metal,c:C(0xd4d8db),m:.45,r:.45});for(const z of[-L*.3,0,L*.3])for(const x of[-.45,.45])g.cyl([x,4.08,z],[x,4.11,z],.32,.32,{c:C(0x3a3d40),m:.7},14);}
  else for(const z of[-L*.25,L*.22]){g.rbox(0,4.03,z,1.9,.26,3.2,.09,{t:TEX.metal,c:C(0xbfc4c8),m:.5,r:.5});for(let k=-1.2;k<=1.2;k+=.3)g.box(0,4.17,z+k,1.3,.02,.08,{c:C(0x55595d),m:.7});}
  for(let z=-h+1.2;z<h-1;z+=1.6)g.box(0,3.955,z,1.5,.012,.05,{c:C(0x6a6e72),m:.6});
  g.box(0,1.2,0,2.7,.06,L-.2,{c:C(0x55504a)});g.box(0,3.22,0,.5,.04,L-1,{c:C(0xfffbe8),e:.35});
  for(const s of[-1,1])g.box(s*1.15,1.7,0,.45,.45,L-2.6,{c:C(o.seat),r:.9});
  const R=rng(o.body%997+3);for(let z=-h+1;z<h-1;z+=.85)for(const s of[-1,1]){if(R()<.45)continue;const sk=C(SKIN[R()*4|0]),sh=C(SHIRT[R()*9|0]);g.rbox(s*1.08,2.28,z,.3,.55,.42,.12,{c:sh});g.ball(s*1.08,2.72,z,.13,.15,.13,{c:sk},8,6);g.ball(s*1.08,2.8,z,.135,.1,.135,{c:[.08,.06,.05]},8,4);}
  gg.loft([[-h+.02,W-.02,2.13,3.22,.02],[h-.02,W-.02,2.13,3.22,.02]],{c:C(o.glass||0x6f93a8),r:.02,m:.6});
}
function pantograph(g,z){const m={c:C(0x8a2a20),m:.7,r:.4};g.box(0,4.06,z,1.4,.1,1.6,{c:C(0x555555),m:.7});g.cyl([0,4.1,z+.6],[0,4.75,z-.35],.035,.035,m,6);g.cyl([0,4.75,z-.35],[0,5.38,z+.15],.028,.028,m,6);g.box(0,5.4,z+.15,1.7,.04,.09,{c:C(0x333333),m:.8});g.box(0,5.38,z-.1,1.7,.04,.07,{c:C(0x333333),m:.8});
  for(const x of[-.55,.55])g.cyl([x,4.02,z-.6],[x,4.2,z-.6],.08,.06,{c:C(0x8a3a20),r:.3},8);}
/* kabin KRL: muka rata membulat */
function krlCab(g,L,face=0xd21f26){const h=L/2;g.loft([[h-.1,1.48,1.15,3.75,.4],[h+.45,1.45,1.15,3.7,.45],[h+.62,1.36,1.25,3.55,.4]],{c:C(face),r:.25,m:.3});
  g.rbox(0,2.85,h+.64,2.35,.95,.05,.04,{c:[.02,.04,.06],r:.03,m:.7});g.box(0,2.85,h+.68,.05,.95,.02,{c:C(0x888888),m:.8});
  g.box(0,3.48,h+.6,1.3,.2,.04,{c:[.02,.02,.02]});g.box(0,3.48,h+.63,1,.08,.02,{c:C(0xffa21a),e:.9});
  g.box(0,2.12,h+.64,2.5,.12,.03,{c:C(0xffd21a),r:.3});g.box(0,1.75,h+.63,1.9,.35,.04,{c:C(0xe9eaec),r:.3});
  for(const x of[-.95,.95]){g.ball(x,1.75,h+.66,.14,.11,.06,{c:C(0xfff6d8),e:1,r:.1},10,6);g.ball(x*.7,1.75,h+.66,.07,.06,.04,{c:C(0xff2018),e:.6},8,5);}
  g.rbox(0,1.02,h+.45,2.6,.4,.3,.1,{c:C(0x2b2d30),m:.5});}
function loco(g,o){ /* lokomotif diesel elektrik */
  const L=o.L,h=L/2,p={t:TEX.grime,c:C(o.body),r:.35,m:.3},st={c:C(o.stripe),r:.3};
  g.box(0,1.28,0,2.85,.3,L,{t:TEX.grime,c:C(0x2b2d31),m:.6,r:.55});g.rbox(0,.72,0,2,.7,3.8,.25,UF);
  for(const s of[-1,1]){const c=s*(h-.3);g.push(0,0,0,s>0?0:Math.PI);const e=h-.15;
    g.loft([[e-2.7,1.45,1.43,3.95,.3],[e-.75,1.45,1.43,3.95,.3],[e-.45,1.42,1.43,3.0,.25],[e,1.28,1.43,2.65,.2]],{...p,c:C(o.cab)});
    g.push(0,3.4,e-.62,0,-.3);g.box(-.66,0,0,1.15,.72,.05,{c:[.02,.04,.07],r:.03,m:.7});g.box(.66,0,0,1.15,.72,.05,{c:[.02,.04,.07],r:.03,m:.7});g.pop();
    for(const x of[-1.462,1.462]){g.box(x,3.2,e-1.5,.02,.62,.8,{c:[.03,.05,.08],r:.04,m:.7});g.box(x,2.3,e-2.35,.02,1.55,.6,{...p,c:C(o.stripe)});}
    for(const x of[-.75,.75]){g.ball(x,2.05,e+.02,.13,.13,.07,{c:C(0xfff6d8),e:1,r:.1},10,7);g.ball(x*1.3,1.75,e+.02,.07,.07,.04,{c:C(0xff2018),e:.6},8,5);}
    g.ball(0,3.9,e-.72,.16,.12,.1,{c:C(0xfff6d8),e:1},10,6);
    g.box(0,2.45,e-.02,2.5,.18,.06,st);g.rbox(0,1.2,h+.02,2.9,.36,.22,.07,{t:TEX.stripes,c:C(0xffd21a),s:.5});
    g.box(0,1.05,h+.3,.45,.22,.4,{c:C(0x222222),m:.7});g.rbox(0,.62,h-.15,2.5,.45,.15,.05,{c:C(0x222222),m:.6});
    for(const x of[-1.25,-.45,.45,1.25])g.cyl([x,1.45,e+.3],[x,2.35,e+.3],.025,.025,{c:C(0xf0f0f0),m:.8},6);g.cyl([-1.25,2.35,e+.3],[1.25,2.35,e+.3],.025,.025,{c:C(0xf0f0f0),m:.8},6);
    g.pop();}
  const hl=h-2.85;
  g.loft([[-hl,1.18,1.43,3.7,.25],[hl,1.18,1.43,3.7,.25]],p);
  for(const s of[-1,1]){g.box(s*1.19,2.3,0,.02,.36,hl*2,st);g.box(s*1.19,1.95,0,.02,.12,hl*2,{c:C(o.stripe2),r:.3});
    for(let z=-hl+.5;z<hl;z+=.95){g.box(s*1.2,3.05,z,.015,.8,.7,{t:TEX.metal,c:C(o.body),m:.5,r:.5});g.box(s*1.21,1.75,z,.015,.45,.04,{c:[.1,.1,.1]});}
    for(let z=-hl;z<=hl;z+=1.6)g.cyl([s*1.4,1.43,z],[s*1.4,2.4,z],.022,.022,{c:C(0xf0f0f0),m:.8},6);g.cyl([s*1.4,2.4,-hl],[s*1.4,2.4,hl],.022,.022,{c:C(0xf0f0f0),m:.8},6);}
  for(const z of[-2.6,-.9]){g.cyl([0,3.7,z],[0,3.86,z],.62,.62,{c:C(0x3a3c40),m:.6},18);for(let i=0;i<6;i++){g.push(0,3.88,z,i*1.047);g.box(.28,0,0,.5,.015,.12,{c:[.1,.1,.11]});g.pop();}}
  g.rbox(0,3.82,1.8,1.1,.25,1.6,.08,{c:C(0x3a3c40),m:.6});g.cyl([0,3.75,1.8],[0,4.15,1.8],.18,.2,{c:C(0x222222),m:.7},10);
  g.cyl([.4,3.95,3.4],[.4,4.08,3.75],.05,.13,{c:C(0xaaaaaa),m:.9,r:.3},10);g.cyl([-.4,3.95,3.4],[-.4,4.08,3.75],.05,.11,{c:C(0xaaaaaa),m:.9,r:.3},10);
}
function hoodLoco(g,o){ /* lokomotif kap sempit: kabin tinggi dekat satu ujung, hidung pendek */
  const L=o.L,h=L/2,p={t:TEX.grime,c:C(o.body),r:.4,m:.3},q={...p,c:C(o.trim)},glass={c:[.02,.04,.07],r:.03,m:.7},rail={c:C(0xf0f0f0),m:.8};
  g.box(0,1.28,0,2.85,.3,L,{t:TEX.grime,c:C(0x2b2d31),m:.6,r:.55});g.rbox(0,.72,0,2,.7,3.8,.25,UF);
  const c=h-3.6;g.loft([[c-1.2,1.45,1.43,4.05,.22],[c+1.2,1.45,1.43,4.05,.22]],p);for(const x of[-.7,.7])for(const z of[c-1.23,c+1.23])g.box(x,3.35,z,1,.65,.04,glass);
  for(const s of[-1,1]){g.box(s*1.462,3.3,c,.02,.7,1.5,glass);g.box(s*1.464,2.3,c,.02,.5,2.3,q);}
  g.loft([[c+1.2,.95,1.43,3.0,.2],[h-.9,.95,1.43,2.95,.2],[h-.6,.85,1.43,2.7,.2]],q);g.loft([[-h+.8,.95,1.43,3.4,.22],[c-1.2,.95,1.43,3.4,.22]],p);
  for(const s of[-1,1]){g.box(s*.962,2.3,(-h+.8+c-1.2)/2,.02,.3,c-1.2+h-.8,q);for(let z=-h+1.3;z<c-1.6;z+=1.1)g.box(s*.965,2.9,z,.015,.6,.8,{t:TEX.metal,c:C(o.body),m:.5});
    for(let z=-h+.2;z<=h;z+=1.7)g.cyl([s*1.4,1.43,z],[s*1.4,2.4,z],.022,.022,rail,6);g.cyl([s*1.4,2.4,-h],[s*1.4,2.4,h],.022,.022,rail,6);}
  for(const z of[-h+2.2,-h+4.2]){g.cyl([0,3.4,z],[0,3.55,z],.6,.6,{c:C(0x3a3c40),m:.6},18);}g.cyl([0,3.3,c-2.4],[0,3.9,c-2.4],.2,.22,{c:C(0x222222),m:.7},10);
  for(const s of[-1,1]){g.push(0,0,0,s>0?0:Math.PI);for(const x of[-.55,.55]){g.ball(x,s>0?2.35:2.7,(s>0?h-.6:h-.8)+.03,.13,.13,.07,{c:C(0xfff6d8),e:1,r:.1},10,7);}
    for(const x of[-1.15,1.15])g.ball(x,1.62,h+.12,.08,.08,.05,{c:C(0xff2018),e:.6},8,5);g.rbox(0,1.2,h+.02,2.9,.36,.22,.07,{t:TEX.stripes,c:C(0xffd21a),s:.5});g.box(0,1.05,h+.3,.45,.22,.4,{c:C(0x222222),m:.7});g.rbox(0,.62,h-.15,2.5,.45,.15,.05,{c:C(0x222222),m:.6});g.pop();}
  g.cyl([.4,4.1,c],[.4,4.22,c+.35],.05,.13,{c:C(0xaaaaaa),m:.9,r:.3},10);
}
function aeroLoco(g,o){ /* lokomotif berhidung miring */
  const L=o.L,h=L/2,p={t:TEX.grime,c:C(o.body),r:.3,m:.35},q={c:C(o.trim),r:.3},glass={c:[.02,.04,.07],r:.03,m:.7};
  g.box(0,1.28,0,2.85,.3,L,{t:TEX.grime,c:C(0x2b2d31),m:.6,r:.55});g.rbox(0,.72,0,2,.7,3.8,.25,UF);
  g.loft([[-h+.2,1.3,1.43,3.5,.35],[-h+.8,1.45,1.43,3.85,.4],[h-3.2,1.45,1.43,3.85,.4],[h-2.2,1.45,1.43,3.95,.5],[h-1.2,1.4,1.43,3.55,.5],[h-.45,1.3,1.43,2.75,.45],[h,1.05,1.45,2.2,.3]],{...p,seg:6});
  g.push(0,3.27,h-.95,0,-.72);g.box(-.6,0,0,1.05,.82,.05,glass);g.box(.6,0,0,1.05,.82,.05,glass);g.pop();
  for(const s of[-1,1]){g.box(s*1.46,3.1,h-2.6,.02,.65,.8,glass);g.box(s*1.462,2.1,-.3,.02,.42,L-3.6,q);g.box(s*1.464,1.72,-.3,.02,.12,L-3.6,{c:C(0xf07818),r:.3});
    for(let z=-h+1.6;z<h-4;z+=1.2)g.box(s*1.462,2.95,z,.015,.75,.85,{t:TEX.metal,c:C(o.body),m:.5});g.ball(s*.6,2.0,h-.1,.15,.13,.08,{c:C(0xfff6d8),e:1,r:.1},10,7);g.ball(s*.9,1.7,h-.06,.08,.07,.05,{c:C(0xff2018),e:.6},8,5);g.ball(s*.6,2,-h+.18,.1,.09,.05,{c:C(0xff2018),e:.6},8,5);}
  g.box(0,1.75,h+.02,1.7,.2,.05,q);for(const e of[-1,1])g.rbox(0,1.2,e*(h+.02),2.9,.36,.22,.07,{t:TEX.stripes,c:C(0xffd21a),s:.5});
  for(const z of[-3,0])g.cyl([0,3.85,z],[0,3.99,z],.62,.62,{c:C(0x3a3c40),m:.6},18);
}
function coalWagon(g){const L=13,h=L/2,p={t:TEX.grime,c:C(0x6a3b28),m:.45,r:.65};
  for(const s of[-1,1]){for(const z of[-3.2,0,3.2])g.rbox(s*.75,.8,z,.7,.55,1.5,.12,{t:TEX.grime,c:C(0x4a2a1e),m:.5});g.box(s*1.52,2.1,0,.03,.3,1.6,{c:C(0xd8d8d0)});g.cyl([0,1.6,s*(h+.04)],[0,2.2,s*(h+.04)],.02,.02,{c:C(0xbbbbbb),m:.8},6);g.push(0,2.2,s*(h+.06),Math.PI/2);g.cyl([-.02,0,0],[.02,0,0],.2,.2,{c:C(0x8a8d90),m:.8},12);g.pop();}
  g.box(0,1.1,0,2.5,.22,L,UF);for(const s of[-1,1]){g.quad([s*1.2,1.2,h*s],[s*1.2,1.2,-h*s],[s*1.5,2.75,-h*s],[s*1.5,2.75,h*s],p);g.box(s*1.5,2.78,0,.14,.14,L,p);for(let z=-h+.1;z<=h;z+=1.6){g.cyl([s*1.24,1.2,z],[s*1.53,2.75,z],.07,.07,p,5);}g.box(0,1.05,s*(h+.3),.35,.2,.6,UF);}
  for(const s of[-1,1])g.quad([-1.2*s,1.2,s*h],[1.2*s,1.2,s*h],[1.5*s,2.75,s*h],[-1.5*s,2.75,s*h],p);
  const coal={t:TEX.ballast,c:C(0x2a2a2e),r:.55,m:.2,s:1};g.loft([[-h+.1,1.38,2.3,2.7,.2],[-h+1.4,1.42,2.3,3.15,.5],[-1.5,1.42,2.3,2.9,.4],[1.2,1.42,2.3,3.25,.55],[h-1.3,1.42,2.3,3,.45],[h-.1,1.38,2.3,2.7,.2]],coal);
  for(let i=0;i<40;i++){const R=rng(i*37+5);g.ball((R()-.5)*2.3,2.82+R()*.25,(R()-.5)*L*.85,.2+R()*.2,.14+R()*.12,.2+R()*.2,coal,6,4,.7,i);}}
function flatWagon(g,cargo){const L=15,h=L/2;g.box(0,1.12,0,2.7,.26,L,{t:TEX.grime,c:C(0x3b4f63),m:.6,r:.55});g.box(0,1.28,0,2.6,.07,L-.2,{t:TEX.wood,c:C(0x6b5138),s:1});
  for(let z=-h+1;z<h;z+=1.5)for(const s of[-1,1]){g.box(s*1.36,1.04,z,.04,.26,.18,{c:C(0x24313d),m:.6});g.box(s*1.2,1.36,z,.14,.09,.14,{c:C(0xe0a21a),m:.7});}
  for(const s of[-1,1]){g.box(0,1.45,s*(h-.06),2.6,.3,.1,{c:C(0x3b4f63),m:.6});g.box(s*1.36,1.06,0,.02,.1,3,{c:C(0xf2f2ee)});}
  for(const s of[-1,1]){g.box(0,1.05,s*(h+.3),.35,.2,.6,UF);for(let z=-h+.5;z<h;z+=2)g.box(s*1.37,1.2,z,.07,.3,.12,{c:C(0xd8c020)});g.cyl([1.2,1.3,s*(h-.15)],[1.2,2,s*(h-.15)],.025,.025,{c:C(0x999999),m:.8});}
  const cont=(z,len,col)=>{const p={t:TEX.zinc,c:C(col),m:.35,r:.55,s:2.2};g.box(0,2.6,z,2.44,2.55,len,p);for(const sx of[-1.24,1.24])for(const sz of[-len/2,len/2])g.box(sx,2.6,z+sz,.1,2.6,.12,{c:C(col),m:.5});for(const y of[1.34,3.9])g.box(0,y,z,2.52,.09,len+.04,{c:C(col),m:.5});g.box(0,2.6,z-len/2-.012,.05,2.4,.01,{c:[.2,.2,.2]});for(const x of[-.55,.55])g.cyl([x,1.45,z-len/2-.03],[x,3.75,z-len/2-.03],.025,.025,{c:C(0xbbbbbb),m:.8},5);};
  if(cargo===1){cont(-3.55,6.8,0x9a2d24);cont(3.55,6.8,0x1f5f8a);}else if(cargo===2)cont(0,12.6,0x2f7a4a);
  else if(cargo===3){for(let i=0;i<3;i++)for(let j=0;j<3-i;j++)g.cyl([-.8+j*.8+i*.4,1.65+i*.65,-6],[-.8+j*.8+i*.4,1.65+i*.65,6],.38,.38,{t:TEX.metal,c:C(0x8a5a48),m:.7,r:.45},12);for(const z of[-5,0,5])for(const x of[-1.25,1.25])g.box(x,2.1,z,.1,1.6,.14,{c:C(0x333333)});}}
function tankWagon(g){const L=13,h=L/2;g.box(0,1.1,0,2.4,.22,L,UF);g.push(0,0,0);g.loft([[-h+.5,.7,1.55,2.95,.7],[-h+1,1.3,1.25,3.45,1.1],[h-1,1.3,1.25,3.45,1.1],[h-.5,.7,1.55,2.95,.7]],{t:TEX.grime,c:C(0xc9ced2),m:.55,r:.35,seg:7});g.pop();
  for(const z of[-3,3])g.box(0,2.35,z,2.64,.12,.2,{c:C(0x333333),m:.7});g.cyl([0,3.4,0],[0,3.75,0],.4,.4,{c:C(0x888888),m:.8},14);for(const x of[-.22,.22])g.cyl([1.36,1.2,x],[1.1,3.5,x],.025,.025,{c:C(0x333333)},5);
  for(const s of[-1,1]){g.box(s*1.31,2.45,-1.8,.02,.45,2.4,{c:C(0xc8141b)});g.box(0,1.05,s*(h+.3),.35,.2,.6,UF);}}
function boxWagon(g){const L=13,h=L/2,p={t:TEX.zinc,c:C(0x7a6a52),m:.35,r:.6,s:1.6};g.box(0,1.1,0,2.6,.22,L,UF);g.box(0,2.45,0,2.75,2.45,L,p);g.loft([[-h,1.42,3.6,3.95,.34],[h,1.42,3.6,3.95,.34]],{t:TEX.metal,c:C(0x8a8d90),m:.6,r:.55});
  for(const s of[-1,1]){g.box(s*1.39,2.35,0,.04,2.2,2.6,{t:TEX.metal,c:C(0x5c5044),m:.5});for(let z=-h+.3;z<h;z+=2.1)if(Math.abs(z)>1.5)g.box(s*1.39,2.45,z,.05,2.4,.1,{c:C(0x5c5044),m:.5});g.box(0,1.05,s*(h+.3),.35,.2,.6,UF);}}
function hopperWagon(g){const L=12,h=L/2,p={t:TEX.grime,c:C(0x8c7a2a),m:.45,r:.6};g.box(0,1.15,0,2.3,.18,L,UF);
  g.loft([[-h+.9,.8,1.55,2.9,.2],[-h+.3,1.42,2.1,3.1,.2],[h-.3,1.42,2.1,3.1,.2],[h-.9,.8,1.55,2.9,.2]],p);g.loft([[-h+.6,1.2,2.9,3.3,.4],[0,1.25,2.9,3.55,.5],[h-.6,1.2,2.9,3.3,.4]],{t:TEX.ballast,c:C(0xa09488),s:1});
  for(const z of[-2.5,0,2.5])g.box(0,1.4,z,1.2,.5,1.2,p);for(const s of[-1,1])g.box(0,1.05,s*(h+.3),.35,.2,.6,UF);}

/* definisi jenis rangkaian */
const TRAINS={
  krl:{name:'KRL Commuter Line',v:21},lokal:{name:'KA Lokal',v:19},jj:{name:'KA Jarak Jauh',v:25},
  batubara:{name:'KA Barang Batubara',v:15},datar:{name:'KA Barang Gerbong Datar',v:16},campuran:{name:'KA Barang Campuran',v:15}};
const d0loco=(kind,v)=>kind==='loco'&&!!(window.MODELS||{})[v];
function makeCar(kind,variant,svc){
  if(d0loco(kind,variant))return Models.loco(variant);
  const key='car_'+kind+'_'+variant+'_'+(svc&&svc.lv?svc.id:'');
  if(!Actors.cache[key]){const g=new Geo(),gg=new Geo();let L=20,bog=6.8;const lv=svc&&svc.lv;
    if(kind==='krl'){coach(g,gg,{L,body:0xd9dde0,metal:.65,rough:.28,roof:0xaeb3b7,door:0xc9cdd1,seat:0x2b5a9a,doors:[-.36,-.12,.12,.36],stripes:[[2.02,.17,lv.stripe],[1.85,.07,lv.stripe2],[3.34,.14,lv.stripe]],plate:svc.tex,plateW:3,plateY:1.45});
      if(variant==='head')krlCab(g,L,lv.face);if(variant==='panto'||variant==='head')pantograph(g,variant==='head'?-6:2);}
    else if(kind==='coach'){
      if(variant==='pembangkit'){underframe(g,L);gangway(g,L);g.loft([[-10,1.47,1.18,3.55,.15],[10,1.47,1.18,3.55,.15]],{t:TEX.grime,c:C(lv.body),m:.5,r:.35});g.loft([[-10,1.4,3.45,3.9,.4],[10,1.4,3.45,3.9,.4]],{t:TEX.metal,c:C(lv.roof),m:.6});
        for(const s of[-1,1]){for(let z=-7;z<7;z+=1.4)g.box(s*1.475,2.6,z,.012,1.2,1,{t:TEX.zinc,c:C(0x777c82),m:.6});g.box(s*1.48,1.72,0,.012,.28,19.9,{c:C(lv.a)});g.box(s*1.48,1.95,0,.012,.09,19.9,{c:C(lv.b)});
          for(let z=-6.8;z<7;z+=1.4)for(let y=2.15;y<3.15;y+=.16)g.box(s*1.485,y,z,.012,.035,.86,{c:[.12,.13,.14],m:.6});for(const z of[-8.7,8.7]){g.box(s*1.478,2.35,z,.02,2.1,.95,{t:TEX.metal,c:C(lv.door),m:.6});g.box(s*1.492,2.8,z,.012,.6,.5,{c:C(0x1c2a36),m:.6,r:.1});}}
        for(const z of[-4,-1.5,4]){g.cyl([0,3.85,z],[0,4.02,z],.6,.6,{c:C(0x3a3c40),m:.6},16);for(let i=0;i<5;i++){g.push(0,4.04,z,i*.63);g.box(0,0,0,1.05,.012,.05,{c:[.5,.5,.52],m:.7});g.pop();}}
        for(const x of[-.35,.35])g.cyl([x,3.85,6.8],[x,4.3,6.8],.16,.16,{c:C(0x2a2a2a),m:.7},10);}
      else{const lux=variant==='luxury',din=variant==='makan',ng=variant==='ekong',biz=variant==='bisnis',eko=variant==='eko';
        coach(g,gg,{L,body:lv.body,metal:.6,rough:.28,roof:lv.roof,door:lv.door,a:lv.a,b:din?0xf0c020:lv.b,pattern:din?'sabuk':lv.pattern,seat:din?0xa8322a:lux?0x5a4310:biz?0x7a2230:ng?0x1f6d8c:lv.seat,doors:[-.44,.44],
          win:lux?'suite':ng?'ekong':biz?'bisnis':eko?'eko':lv.win==='mix'||lv.win==='eko'?'eks':lv.win,plate:svc.tex,glass:lux?0x3a4450:undefined});
        if(lux)for(const s of[-1,1])g.box(s*1.49,3.36,4,.012,.12,4,{c:C(0xc9a227),m:.9,r:.2,e:.2});
        if(din){g.box(0,4.12,-2,1.2,.16,2.4,{t:TEX.metal,c:C(0x9aa0a6),m:.7});g.cyl([.5,4,3],[.5,4.35,3],.14,.14,{c:C(0x333333),m:.7},10);
          for(const s of[-1,1])for(let z=-6;z<=6;z+=2.3){g.box(s*.95,2.1,z,.55,.06,.55,{t:TEX.wood,c:C(0x8a5a34)});g.box(s*.95,2.3,z,.08,.16,.08,{c:C(0xf2f2f2),e:.25});}}}}
    else{if(kind==='coal'){coalWagon(g);L=13;bog=4.4;}else if(kind==='flat'){flatWagon(g,variant);L=15;bog=5.2;}else if(kind==='tank'){tankWagon(g);L=13;bog=4.4;}else if(kind==='box'){boxWagon(g);L=13;bog=4.4;}else if(kind==='hopper'){hopperWagon(g);L=12;bog=4;}
      else if(kind==='loco'){L=16.5;bog=5;const[model,body,trim]=variant.split(',').map((v,i)=>i?+v:v);
        if(model==='hood')hoodLoco(g,{L,body,trim});else if(model==='aero')aeroLoco(g,{L,body,trim});else loco(g,{L,body,cab:body,stripe:trim,stripe2:0xf07818});}}
    Actors.cache[key]={mesh:g.build(),glass:gg.v.length?gg.build():null,L,bog};
  }
  const d=Actors.cache[key],n=new Node3(d.mesh);n.glass=d.glass;n.axles=[];n.L=d.L;
  for(const s of[-1,1]){n.add(new Node3(bogieMesh(),0,0,s*d.bog)).far=160;for(const a of[-1.05,1.05]){const w=n.add(new Node3(axleMesh(),0,.43,s*d.bog+a));w.far=110;n.axles.push(w);}}
  return n;
}
function composeTrain(svc){
  const r=(a,b)=>a+Math.floor(Math.random()*(b-a+1));let c=[];const t=svc.cat;
  if(t==='krl'){c.push(['krl','head']);for(let i=1;i<svc.n-1;i++)c.push(['krl',i%3===1?'panto':'mid']);c.push(['krl','head']);}
  else if(t==='lokal'||t==='jj'){c.push(['loco',svc.eng||svc.loco.join()]);const ex=svc.extra||[],n=Math.max(4,svc.n+r(-2,1));
    for(let i=0;i<n;i++){let v='eks';const eko=svc.lv.win==='eko'||svc.lv.win==='mix'&&i>=n/2,low=svc.biz?'bisnis':svc.ng?'ekong':'eko';
      if(t==='jj'&&i===n-1)v='pembangkit';else if(ex.includes('makan')&&i===Math.floor(n/2))v='makan';else if(ex.includes('luxury')&&i===0)v='luxury';else if(eko)v=low;c.push(['coach',v]);}}
  else if(t==='batubara'){const l=['loco',svc.eng||'hood,'+0x2d3640+','+0xe8a21a];c.push(l);if(Math.random()<.5)c.push(l);for(let i=r(...svc.n);i>0;i--)c.push(['coal',0]);}
  else if(t==='datar'){c.push(['loco',svc.eng||'modern,'+0xe8a21a+','+0x2d3640]);for(let i=r(...svc.n);i>0;i--)c.push(['flat',pick([0,1,1,2,3])]);}
  else{c.push(['loco','aero,'+0x2b4f7a+','+0xf4f4f4]);let n=r(...svc.n);while(n>0){const k=pick(['tank','box','hopper','flat']);for(let j=r(2,5);j>0&&n>0;j--,n--)c.push([k,k==='flat'?pick([0,1,3]):0]);}}
  const cars=[];let off=0;
  c.forEach(([k,v],i)=>{const car=makeCar(k,v,svc);car.flip=(k==='krl'&&v==='head'&&i===c.length-1);car.kind=k;car.off=off+car.L/2;
    const nx=c[i+1]&&c[i+1][0],gap=k==='krl'||k==='coach'?.62:k==='loco'?(nx==='loco'?.12:nx==='coach'?.42:.5):.55;
    if(car.model&&nx)car.add(new Node3(Models.link(car.model,nx==='coach'))).far=160;
    if(k!=='krl'&&k!=='coach'&&k!=='loco'){const cp=car.add(new Node3(Actors.mesh('coupler'+car.L,g=>{for(const s of[-1,1]){g.box(0,1.02,s*(car.L/2+.14),.26,.2,.44,{c:C(0x1d1f22),m:.8});g.cyl([.4,1.1,s*car.L/2],[.4,.85,s*(car.L/2+.3)],.03,.03,{c:C(0x111111)},5);}})));cp.far=120;}
    off+=car.L+gap;cars.push(car);});
  const units=c.filter(x=>x[0]!=='loco').length;
  const locos=cars.filter(x=>x.kind==='loco');locos.forEach((l,i)=>{if(l.model)Models.setLamps(l,i===0);});
  if(locos.length){const last=cars[cars.length-1],tl=last.add(new Node3(Models.tail(),0,0,-last.L/2-.32));tl.shadow=false;}
  return{cars,length:off,count:units,formation:t==='krl'?units+' SF':(svc.eng?(c.length-units>1?(c.length-units)+' × ':'')+LOCO_NAME[svc.eng]+' + ':(c.length-units)+' lok + ')+units+(t==='jj'||t==='lokal'?' kereta':' gerbong')};
}
