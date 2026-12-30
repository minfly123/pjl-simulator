'use strict';
/* ===== Lingkungan: rel di sumbu X, jalan di sumbu Z, pos PJL di (+x,-z) ===== */
const TRACK_Z={1:2.3,'-1':-2.3};   /* arah +x memakai z=+2.3, arah -x memakai z=-2.3 */
const RAIL_Y=0.32;
const POS={x0:8.2,x1:13.2,z0:-12.6,z1:-8.4};
const C=(h)=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];

function buildWorld(id){
  setLoc(id);const hw=LOC.hw,dk=hw+1.8;
  const root=new Node3(),W={id:LOC.id,root,walls:[],lamps:[],night:[],parts:{},chimneys:[],shutters:[]};
  const add=(g)=>{const n=new Node3(g.build());root.add(n);return n;};
  const R=rng(99);

  /* tanah, jalan, trotoar */
  let g=new Geo();
  const grass={t:LOC.ground[0],c:C(LOC.ground[1]),r:.95,s:4};
  for(const sx of[-1,1])for(const sz of[-1,1]){
    for(let i=0;i<8;i++)for(let j=0;j<6;j++){const x0=sx*(SX(6.6)+i*22),x1=sx*(SX(6.6)+(i+1)*22),z0=sz*(4.6+j*20),z1=sz*(4.6+(j+1)*20);
      g.quad([Math.min(x0,x1),0,Math.max(z0,z1)],[Math.max(x0,x1),0,Math.max(z0,z1)],[Math.max(x0,x1),0,Math.min(z0,z1)],[Math.min(x0,x1),0,Math.min(z0,z1)],grass);}}
  g.quad([-700,-.06,600],[700,-.06,600],[700,-.06,-600],[-700,-.06,-600],{t:LOC.ground[0],c:C(LOC.ground[1]).map(v=>v*.9),r:1,s:12});
  add(g).shadow=false;
  g=new Geo();
  const asp={t:TEX.asphalt,c:C(0x6c6e73),r:.86,s:3};
  for(let z=-120;z<120;z+=10){g.quad([-hw,.02,z+10],[hw,.02,z+10],[hw,.02,z],[-hw,.02,z],asp);}
  const mark={c:C(0xe9e9e2),r:.6,t:TEX.concrete},yel={c:C(0xf0c41c),r:.6,t:TEX.concrete};
  for(let z=-118;z<118;z+=5){if(Math.abs(z+1.5)<9)continue;g.box(0,.028,z+1.5,.14,.006,2.6,yel);}
  const zn=Math.floor((hw-.5)/.95);
  for(const s of[-1,1]){g.box(s*hw/2,.03,-s*7.75,hw-.3,.006,.35,mark);
    g.box(-hw+.25,.028,s*66,.12,.006,108,mark);g.box(hw-.25,.028,s*66,.12,.006,108,mark);
    for(let i=-zn;i<=zn;i++)g.box(i*.95,.028,s*10.4,.42,.006,2.2,mark);
    for(let k=0;k<3;k++)g.box(s*hw/2,.03,-s*(15+k*1.4),hw-1,.006,.22,mark);}
  /* trotoar paving + kerb */
  for(const sx of[-1,1])for(const sz of[-1,1]){const zc=sz*(4.6+57);
    g.box(sx*(hw+1),.07,zc,2,.14,114,{t:TEX.paving,c:C(0xb9b2a6),r:.9,s:1.6});
    for(let z=5;z<60;z+=1.2)g.box(sx*(hw+.02),.11,sz*z,.14,.2,1.16,{t:TEX.concrete,c:(Math.round(z/1.2)%2?C(0x222222):C(0xe8e8e8)),r:.8});}
  /* dek perlintasan di atas rel */
  for(const s of[-1,1])for(const[dz,w]of[[0,1.02],[-1.22,.75],[1.22,.75]]){for(let k=0,n=Math.ceil(dk*2/1.6);k<n;k++)g.box(-dk+(k+.5)*dk*2/n,RAIL_Y-.17,s*2.3+dz,dk*2/n-.04,.32,w,{t:TEX.concrete,c:C(0x6f6d68),r:.95});}
  g.box(0,.14,0,dk*2,.3,1.1,{t:TEX.asphalt,c:C(0x5f6166),s:3});
  for(const s of[-1,1]){const zz=s*4.45;g.quad([-hw,.02,s>0?zz+.7:zz],[hw,.02,s>0?zz+.7:zz],[hw,s>0?.02:.31,s>0?zz+.7:zz-.7],[-hw,s>0?.02:.31,s>0?zz+.7:zz-.7],asp);}
  g.quad([-hw,.3,4.5],[hw,.3,4.5],[hw,.02,5.2],[-hw,.02,5.2],asp);
  g.quad([-hw,.02,-5.2],[hw,.02,-5.2],[hw,.3,-4.5],[-hw,.3,-4.5],asp);
  g.box(0,.14,3.9,hw*2,.3,1.2,asp);g.box(0,.14,-3.9,hw*2,.3,1.2,asp);
  add(g).shadow=false;

  /* balas, bantalan, rel */
  g=new Geo();
  const bal={t:TEX.ballast,c:C(LOC.bal),r:1,s:2.2};
  for(const s of[-1,1]){const zc=s*2.3;for(let x=-420;x<420;x+=28){
      g.quad([x,.1,zc+1.5],[x+28,.1,zc+1.5],[x+28,.1,zc-1.5],[x,.1,zc-1.5],bal);
      g.quad([x,0,zc+2.1],[x+28,0,zc+2.1],[x+28,.1,zc+1.5],[x,.1,zc+1.5],bal);
      g.quad([x,.1,zc-1.5],[x+28,.1,zc-1.5],[x+28,0,zc-2.1],[x,0,zc-2.1],bal);}
    for(const rz of[-.534,.534]){
      for(const[h,w,y,col]of[[.04,.13,.15,LOC.rail],[.11,.035,.22,LOC.rail],[.045,.07,.297,0xc9ced4]])
        g.box(0,y,zc+rz,840,h,w,{t:TEX.metal,c:C(col),m:.85,r:col===0xc9ced4?.22:.6,s:6});}
  }
  add(g).shadow=false;
  for(let sx=-7;sx<7;sx++){g=new Geo();for(let x=sx*30;x<sx*30+30;x+=.62){if(Math.abs(x)<dk)continue;for(const s of[-1,1]){
        g.box(x,.12,s*2.3,.24,.1,2.15,{t:LOC.sleeper[0],c:C(LOC.sleeper[1]),r:.9,s:1});
        for(const rz of[-.534,.534])g.box(x,.18,s*2.3+rz,.14,.03,.3,{c:C(0x3b2f28),m:.6,r:.6});}}
    const n=add(g);n.shadow=false;n.far=170;}

  /* tiang LAA dan kabel */
  g=new Geo();
  const steel={t:TEX.metal,c:C(0x9aa2a8),m:.7,r:.5};
  for(let x=-396;x<=396;x+=44){const px=x+14;
    for(const s of[-1,1]){g.cyl([px,0,s*5.4],[px,7.4,s*5.4],.17,.13,steel,8);g.box(px,.25,s*5.4,.6,.5,.6,{t:TEX.concrete,c:C(0x9b978f)});
      g.cyl([px,6.9,s*5.4],[px,6.3,s*2.3],.045,.045,steel,5);g.cyl([px,5.95,s*5.4],[px,5.9,s*2.3],.035,.035,steel,5);
      g.ball(px,5.95,s*4.9,.09,.14,.09,{c:C(0x7a3020),r:.3},6,4);}
    g.box(px,7.25,0,.12,.14,10.8,steel);}
  for(const s of[-1,1]){g.box(0,5.76,s*2.3,840,.018,.018,{c:C(0x222222),m:.8,r:.4});g.box(0,6.55,s*2.3,840,.018,.018,{c:C(0x222222),m:.8,r:.4});
    for(let x=-200;x<200;x+=5.5)g.box(x,6.15,s*2.3,.012,.8,.012,{c:C(0x222222)});}
  add(g);
  g=new Geo();   /* tiang listrik kampung */
  for(let z=-90;z<=90;z+=18){if(Math.abs(z)<12)continue;g.cyl([SX(-7.1),0,z],[SX(-7.1),7.5,z],.14,.1,{t:TEX.concrete,c:C(0x8d8a84)},8);g.box(SX(-7.1),7.2,z,1.1,.08,.08,{c:C(0x333333)});
    for(const o of[-.45,0,.45])for(let i=0;i<6;i++){const a=i/6,b=(i+1)/6,sag=t=>7.28-Math.sin(t*Math.PI)*.35;if(z+18<=90&&Math.abs(z+9)>12)g.cyl([SX(-7.1)+o,sag(a),z+18*a],[SX(-7.1)+o,sag(b),z+18*b],.012,.012,{c:C(0x111111)},3,false);}}
  add(g);

  if(LOC.id==='B'){buildHouses(add,W,R);buildVegetation(add,R);}else if(LOC.id==='A')sceneA(add,W,R);else sceneC(add,W,R);
  if(LOC.id!=='B')buildVegetation(add,R,true);
  buildFurniture(add,root,W);
  buildPost(add,root,W);
  buildBarriers(root,W);
  /* warung makan */
  for(const[wx,z,side]of LOC.warung){const x=SX(wx),n=root.add(Models.prop('warung'));n.x=x;n.z=z;n.ry=-side*Math.PI/2;W.walls.push({x0:x-1.45,x1:x+1.45,z0:z-1.45,z1:z+1.45});
    W.lamps.push({p:[x-side*1.3,2.3,z],c:[.75,.55,.25],r:6});}
  return W;
}

function house(g,x,z,ry,w,d,h,wall,roof,sign,R){
  g.push(x,0,z,ry);
  const wl={t:TEX.plaster,c:wall,r:.92,s:3,ao:1.4};
  g.box(0,h/2,0,w,h,d,wl);
  g.box(0,.25,0,w+.08,.5,d+.08,{t:TEX.concrete,c:C(0x6e675e)});
  const o=.55,top=h+1.45,rf={t:TEX.genteng,c:roof,r:.75,s:1.6};
  g.quad([-w/2-o,h-.05,d/2+o],[w/2+o,h-.05,d/2+o],[w/2+o,top,0],[-w/2-o,top,0],rf);
  g.quad([w/2+o,h-.05,-d/2-o],[-w/2-o,h-.05,-d/2-o],[-w/2-o,top,0],[w/2+o,top,0],rf);
  for(const s of[-1,1]){const gx=s*w/2,n=[s,0,0],a=[gx,h,d/2],b=[gx,h,-d/2],c=[gx,top-.12,0];g.tri(a,b,c,n,n,n,[0,0],[2,0],[1,1],wl);}
  g.cyl([-w/2-o,top,0],[w/2+o,top,0],.09,.09,{c:roof,r:.6},6);
  const fz=d/2+.02,frame={t:TEX.wood,c:C(0x7b4a2a)};
  g.box(-w*.12,1.07,fz,1,2.15,.08,frame);g.ball(-w*.12+.34,1.05,fz+.07,.05,.05,.05,{c:C(0xd4b25a),m:.9,r:.3},6,4);
  for(const wx of[-w*.36,w*.22,w*.38]){g.box(wx,1.55,fz,.85,1.05,.05,{c:C(0x22303c),r:.08,m:.5,e:R()<.6?.001:0});
    g.box(wx,2.12,fz+.03,1,.08,.1,frame);g.box(wx,1,fz+.04,1,.08,.14,frame);g.box(wx,1.55,fz+.03,.05,1.05,.04,frame);g.box(wx-.45,1.55,fz+.03,.07,1.1,.06,frame);g.box(wx+.45,1.55,fz+.03,.07,1.1,.06,frame);}
  /* teras beratap seng */
  g.quad([-w/2,2.4,d/2+1.5],[w/2,2.4,d/2+1.5],[w/2,2.85,d/2],[-w/2,2.85,d/2],{t:TEX.zinc,c:C(0xaab0b4),m:.6,r:.5});
  for(const s of[-1,1])g.cyl([s*(w/2-.15),0,d/2+1.35],[s*(w/2-.15),2.42,d/2+1.35],.06,.06,frame,6);
  g.box(0,.06,d/2+.8,w,.12,1.6,{t:TEX.paving,c:C(0xc3a995),s:1});
  if(sign){g.box(0,3.05,d/2+1.45,2.6,.85,.07,{c:C(0x555555)});g.box(0,3.05,d/2+1.5,2.5,.78,.02,{t:sign,fit:true,r:.6,e:.0})}
  g.pop();
}
function buildHouses(add,W,R){
  const walls=[0xe8dcc0,0xcfe3d4,0xf0c9a8,0xd6dbe8,0xf3eee0,0xe6c4c4,0xc8d8a8],roofs=[0xa8452f,0x8d3b28,0x6b4a3a,0x4d6a72,0x9a5a34];
  let g=new Geo(),n=0;
  const put=(x,z,ry,sign,w=4.6+R()*2.4,d=4.4+R()*1.6)=>{if(Math.abs(x)<20)x=SX(x);house(g,x,z,ry,w,d,2.9+R()*.5,C(walls[R()*walls.length|0]),C(roofs[R()*roofs.length|0]),sign,R);
    const sw=Math.abs(Math.sin(ry))>.5;W.walls.push({x0:x-(sw?d:w)/2,x1:x+(sw?d:w)/2,z0:z-(sw?w:d)/2,z1:z+(sw?w:d)/2});if(++n%4===0){add(g).far=260;g=new Geo();}};
  /* warung & toko dekat perlintasan */
  put(11.8,14.5,-Math.PI/2,TEX.signBengkel,5.4,4.4);
  for(const sx of[-1,1])for(const sz of[-1,1])for(let i=0;i<6;i++){const z=sz*(21+i*10.5+R()*2);put(sx*(12+R()*1.5),z,sx<0?Math.PI/2:-Math.PI/2,null);}
  for(const sz of[-1,1])for(const sx of[-1,1])for(let i=0;i<8;i++){const x=sx*(24+i*11+R()*3);put(x,sz*(14+R()*4),sz>0?Math.PI:0,null);if(i%2===0)put(x+4*sx,sz*(30+R()*8),sz>0?Math.PI:0,null);}
  add(g).far=260;
  /* masjid kampung di kejauhan */
  g=new Geo();g.push(-42,0,46,.4);g.box(0,2.4,0,9,4.8,9,{t:TEX.plaster,c:C(0xf4f1e6),ao:2});g.ball(0,4.8,0,3,2.6,3,{t:TEX.metal,c:C(0x2f8a63),m:.7,r:.3},16,10);g.cyl([0,7.3,0],[0,8.6,0],.08,.02,{c:C(0xd9b24a),m:.9,r:.3});
  g.cyl([5.6,0,4],[5.6,11,4],.7,.6,{t:TEX.plaster,c:C(0xf4f1e6)},10);g.ball(5.6,11.4,4,.85,.9,.85,{c:C(0x2f8a63),m:.7,r:.3},10,7);g.pop();add(g);
  W.walls.push({x0:-47,x1:-35,z0:41,z1:52});
}
function tree(g,x,z,s,R,kind){
  const bark={t:TEX.wood,c:C(0x7a5b41),r:1,s:1};
  if(kind==='palm'){let p=[x,0,z];for(let i=1;i<=5;i++){const q=[x+i*i*.05*s,i*1.25*s,z];g.cyl(p,q,.17*s*(1-i*.08),.17*s*(1-(i+1)*.08),bark,7,false);p=q;}
    for(let k=0;k<8;k++){const a=k/8*Math.PI*2+R();g.push(p[0],p[1],p[2],a);let prev=[0,0,0];for(let i=1;i<=4;i++){const t=i/4,cur=[0,Math.sin(t*2.4)*.8*s,t*2.8*s],w=(1-t*.8)*.55*s,pw=(1-(t-.25)*.8)*.55*s,o={t:TEX.leaf,c:C(0x5c9a3c),r:.8,s:1};
        g.quad([-pw,prev[1]-.15,prev[2]],[0,prev[1],prev[2]],[0,cur[1],cur[2]],[-w,cur[1]-.15,cur[2]],o);g.quad([0,prev[1],prev[2]],[pw,prev[1]-.15,prev[2]],[w,cur[1]-.15,cur[2]],[0,cur[1],cur[2]],o);prev=cur;}g.pop();}
    g.ball(p[0],p[1]-.25,p[2],.3*s,.3*s,.3*s,{c:C(0x7d8a2a)},8,5);return;}
  if(kind==='banana'){for(let k=0;k<3;k++){const px=x+R()*.8-.4,pz=z+R()*.8-.4;g.cyl([px,0,pz],[px,1.6*s,pz],.09,.06,{c:C(0x7f9a48)},6);
      for(let j=0;j<5;j++){g.push(px,1.6*s,pz,j*1.3+R(),-.5-R()*.6);g.quad([-.05,0,0],[.05,0,0],[.35,.05,1*s],[-.35,.05,1*s],{t:TEX.leaf,c:C(0x86bd4a),s:.8});g.quad([-.35,.05,1*s],[.35,.05,1*s],[.02,-.25,1.8*s],[-.02,-.25,1.8*s],{t:TEX.leaf,c:C(0x78ad42),s:.8});g.pop();}}return;}
  g.cyl([x,0,z],[x,2.3*s,z],.22*s,.14*s,bark,8);
  const hue=[0x55823a,0x679544,0x477232,0x739c46][R()*4|0];
  for(let i=0;i<6;i++){const a=R()*6.28,d=i?R()*1.3*s:0;const cx=x+Math.cos(a)*d,cz=z+Math.sin(a)*d,cy=(2.7+R()*1.3)*s;if(i)g.cyl([x,2*s,z],[cx,cy,cz],.07*s,.04*s,bark,5,false);
    g.ball(cx,cy,cz,(.9+R()*.6)*s,(.7+R()*.4)*s,(.9+R()*.6)*s,{t:TEX.leaf,c:C(hue),r:.9},11,8,.5,i*31+(x*7|0));}
}
function buildVegetation(add,R,farOnly){
  let g=new Geo(),n=0;const put=(x,z,s,k)=>{if(Math.abs(x)<20)x=SX(x);tree(g,x,z,s,R,k);if(++n%6===0){add(g).far=230;g=new Geo();}};
  if(!farOnly){for(const[x,z,k]of[[-8.3,-20,'tree'],[-8.4,9,'banana'],[8.6,20,'tree'],[15.5,-13,'palm'],[-16,-7.5,'palm'],[16,8,'tree'],[-18,9,'tree'],[8,-20,'tree'],[18,-9,'banana'],[-9,-7.4,'banana']])put(x,z,1+R()*.2,k);
  for(let i=0;i<150;i++){const sx=R()<.5?-1:1,sz=R()<.5?-1:1;const x=sx*(17+R()*150),z=sz*(7.5+(R()<.4?R()*4:14+R()*85));if(Math.abs(z)<19&&Math.abs(z)>11&&Math.abs(x)<115)continue;put(x,z,.85+R()*.8,R()<.2?'palm':R()<.3?'banana':'tree');}
  add(g).far=230;}
  g=new Geo();  /* rumput liar tepi rel */
  for(let i=0;i<700;i++){const x=(R()-.5)*120,z=(R()<.5?-1:1)*(4.7+R()*2.6);if(Math.abs(x)<SX(7.4)||(x>POS.x0-.5&&x<POS.x1+.5&&z<-7))continue;
    for(let k=0;k<4;k++){g.push(x+R()*.3,0,z+R()*.3,R()*3,R()*.6-.3);const h=.15+R()*.3;g.tri([-.03,0,0],[.03,0,0],[0,h,0],[0,.6,.8],[0,.6,.8],[0,.6,.8],[0,0],[1,0],[.5,1],{c:C(0x6c9440),r:.9});g.pop();}}
  const n2=add(g);n2.far=110;n2.shadow=false;
  g=new Geo();  /* bukit jauh */
  for(let i=0;i<30;i++){const a=i/30*6.283,d=430+R()*80;if(Math.abs(Math.sin(a))<.16)continue;g.ball(Math.cos(a)*d,-8,Math.sin(a)*d,70+R()*50,30+R()*35,70+R()*50,{t:TEX.leaf,c:C(0x56755a),r:1},14,9,.25,i);}
  add(g).shadow=false;
}
function signPost(g,x,z,ry,tex,w,h,y){g.push(x,0,z,ry);g.cyl([0,0,0],[0,y,0],.05,.05,{c:C(0xb9bec2),m:.8,r:.4},8);g.box(0,y+h/2-.1,.06,w+.06,h+.06,.04,{c:C(0x666a6e),m:.6});g.box(0,y+h/2-.1,.09,w,h,.02,{t:tex,fit:true,r:.45});g.pop();}
function buildFurniture(add,root,W){
  let g=new Geo();
  /* rambu */
  signPost(g,SX(5.4),-13,Math.PI,TEX.signXing,.95,.95,2.3);signPost(g,SX(-5.4),13,0,TEX.signXing,.95,.95,2.3);
  signPost(g,SX(5.4),-9,Math.PI,TEX.signStop,.9,.9,1.9);signPost(g,SX(-5.4),9,0,TEX.signStop,.9,.9,1.9);
  signPost(g,SX(6.3),10.5,Math.PI/2+.4,TEX.signAwas,1,1,2);signPost(g,SX(-6.3),-10.5,-Math.PI/2+.4,TEX.signAwas,1,1,2);
  /* lampu jalan */
  for(let[x,z]of[[6.7,-16],[-6.7,16],[6.7,34],[-6.7,-34],[6.7,8.6],[-6.7,-8.6],[6.7,-54],[-6.7,54]]){x=SX(x);const s=x>0?-1:1;
    g.cyl([x,0,z],[x,5.6,z],.09,.07,{t:TEX.metal,c:C(0x6d757c),m:.7,r:.5},8);g.cyl([x,5.6,z],[x+s*1.3,5.9,z],.05,.05,{c:C(0x6d757c),m:.7},6);
    g.rbox(x+s*1.5,5.85,z,.6,.18,.3,.06,{c:C(0x4a5056),m:.6});W.lamps.push({p:[x+s*1.5,5.4,z],c:[1.5,1.05,.55],r:15});}
  /* bangku, gerobak, pot, tong */
  g.box(SX(-8.2),.45,-12,.5,.08,2,{t:TEX.wood,c:C(0x9a6a3c)});for(const dz of[-.8,.8])g.box(SX(-8.2),.22,-12+dz,.45,.44,.1,{c:C(0x444444)});
  g.push(SX(-7.8),0,LOC.id==='A'?11.5:19,.2);g.rbox(0,.95,0,1,.7,1.7,.05,{t:TEX.wood,c:C(0x2f7fb0)});g.box(0,1.55,0,.96,.5,1.66,{c:C(0x9fc4d4),r:.05,m:.6});g.box(0,2,0,1.2,.08,2,{t:TEX.zinc,c:C(0xc8452f)});for(const s of[-.7,.7])g.cyl([-.55,.35,s],[-.45,.35,s],.35,.35,{c:C(0x222222)},14);g.pop();
  for(let[x,z]of[[7.6,-7.6],[14,-9],[-7.6,7.4]]){x=SX(x);g.cyl([x,0,z],[x,.85,z],.3,.33,{t:TEX.metal,c:C(0x2f6b4a),m:.4,r:.6},12);}
  /* pagar pembatas sisi rel */
  for(const sx of[-1,1])for(const sz of[-1,1])for(let x=14;x<60;x+=2){g.box(sx*x,.5,sz*6.6,.08,1,.08,{t:TEX.concrete,c:C(0xd8d5cc)});for(const y of[.55,.9])g.box(sx*(x+1),y,sz*6.6,2,.07,.05,{t:TEX.metal,c:C(0xd8d5cc)});}
  add(g);
  /* bola lampu (menyala malam) */
  g=new Geo();for(const l of W.lamps)g.box(l.p[0],5.74,l.p[2],.46,.05,.22,{c:C(0xffe2a0),e:1});
  const b=add(g);b.shadow=false;W.night.push(b);
}
function buildBarriers(root,W){
  /* dua tiang palang: arm menutup seluruh lebar jalan */
  W.barriers=[];
  for(const[z,sx]of[[6.2,-1],[-6.2,1]]){
    let g=new Geo();const hw=LOC.hw,px=sx*(hw+.65);
    g.box(px,.15,z,.8,.3,.8,{t:TEX.concrete,c:C(0x99958c)});g.rbox(px,.75,z,.45,1,.5,.08,{t:TEX.grime,c:C(0xe8b820),r:.5,m:.2});
    g.box(px,1.2,z,.55,.18,.55,{c:C(0x33383d),m:.6});root.add(new Node3(g.build()));
    const pivot=new Node3(null,px,1.2,z);root.add(pivot);
    g=new Geo();const d=-sx;
    g.box(d*(hw+.5),0,0,hw*2+1,.14,.11,{t:TEX.stripes,c:C(0xffffff),r:.45,s:1.6});
    g.box(-d*.6,0,0,1,.34,.3,{c:C(0x2b2f33),m:.7,r:.5});
    for(let x=1.2;x<hw*2+.8;x+=.42)g.box(d*x,-.33,0,.03,.55,.03,{c:C(0xc8141b),r:.5});
    g.box(d*(hw+.8),-.6,0,hw*2-.4,.04,.04,{c:C(0xe8e8e8)});
    for(const x of[hw*.65,hw*1.4,hw*2+.8])g.box(d*x,.1,0,.14,.08,.15,{c:C(0xff3020),e:.5});
    const arm=new Node3(g.build());pivot.add(arm);
    W.barriers.push({pivot,d,z});
    /* lampu flip-flop perlintasan */
    g=new Geo();const lx=sx*(hw+.9),lz=z+(z>0?.9:-.9),face=z>0?1:-1;
    g.cyl([lx,0,lz],[lx,3.1,lz],.08,.08,{t:TEX.stripes,s:.8},8);g.box(lx,2.8,lz,1.05,.46,.16,{c:C(0x15171a),r:.6});
    g.push(lx,3.45,lz,face>0?0:Math.PI,0,.785);g.box(0,0,0,1.3,.2,.05,{c:C(0xf4f4f4)});g.box(0,0,0,.2,1.3,.05,{c:C(0xf4f4f4)});g.pop();
    for(const k of[-1,1]){g.cyl([lx+k*.28,3.02,lz+face*.09],[lx+k*.28,3.02,lz+face*.24],.19,.21,{c:C(0x111111)},12,false);}
    g.ball(lx,3.95,lz,.18,.2,.18,{c:C(0x888d92),m:.8,r:.3},10,6); /* corong sirene */
    g.cyl([lx,3.1,lz],[lx,3.9,lz],.05,.05,{c:C(0x666666)},6);
    root.add(new Node3(g.build()));
    const lamps=[-1,1].map(k=>{const q=new Geo();q.ball(0,0,0,.16,.16,.06,{c:C(0xff1a10),e:1,r:.2},12,8);const n=new Node3(q.build(),lx+k*.28,2.8,lz+face*.1);n.emi=0;n.shadow=false;root.add(n);return n;});
    W.barriers[W.barriers.length-1].lamps=lamps;
  }
}
function buildPost(add,root,W){
  const{x0,x1,z0,z1}=POS,cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,d=z1-z0,T=.14;
  let g=new Geo();
  const wall={t:TEX.plaster,c:C(0xf1ead6),r:.9,s:2.5},blue={t:TEX.plaster,c:C(0x1f4f8f),r:.8,s:2.5},wood={t:TEX.wood,c:C(0x6f4526),r:.6,s:1};
  g.box(cx,.09,cz,w,.18,d,{t:TEX.paving,c:C(0xd9d2c4),s:.9,r:.4});g.box(cx,.04,cz,w+1,.08,d+1,{t:TEX.concrete,c:C(0x97928a)});
  const solid=(x,y,z,a,b,c,o)=>{g.box(x,y,z,a,b,c,o);};
  const wallSeg=(ax,az,bx,bz)=>W.walls.push({x0:Math.min(ax,bx),x1:Math.max(ax,bx),z0:Math.min(az,bz),z1:Math.max(az,bz)});
  /* depan (+z) & sisi jalan (-x): jendela besar */
  solid(cx,.6,z1-T/2,w,1,T,blue);solid(cx,2.82,z1-T/2,w,.5,T,wall);
  for(const x of[x0+.07,x0+1.7,x0+3.35,x1-.07])g.box(x,1.85,z1-T/2,.12,1.5,T,wood);
  solid(x0+T/2,.6,cz,T,1,d,blue);solid(x0+T/2,2.82,cz,T,.5,d,wall);
  for(const z of[z0+.07,cz,z1-.07])g.box(x0+T/2,1.85,z,T,1.5,.12,wood);
  g.box(cx,1.12,z1-T/2,w,.07,T+.08,wood);g.box(x0+T/2,1.12,cz,T+.08,.07,d,wood);
  /* kanan penuh */
  solid(x1-T/2,1.55,cz,T,2.95,d,wall);
  /* belakang dengan pintu terbuka (x0+.6 .. x0+1.9) */
  solid(x0+.3,1.55,z0+T/2,.6,2.95,T,wall);solid((x0+1.9+x1)/2,1.55,z0+T/2,x1-x0-1.9,2.95,T,wall);solid(x0+1.25,2.75,z0+T/2,1.3,.55,T,wall);
  g.box(x0+.63,1.3,z0-.55,.07,2.2,1.15,wood);
  wallSeg(x0,z1-T,x1,z1);wallSeg(x0,z0,x0+T,z1);wallSeg(x1-T,z0,x1,z1);wallSeg(x0,z0,x0+.6,z0+T);wallSeg(x0+1.9,z0,x1,z0+T);
  /* plafon & atap */
  g.box(cx,3.1,cz,w,.08,d,{t:TEX.plaster,c:C(0xfaf8f0),s:2});
  const rf={t:TEX.genteng,c:C(0x9c3f2a),r:.7,s:1.4},o=.7,top=4.35;
  g.quad([x0-o,3.1,z1+o],[x1+o,3.1,z1+o],[x1-.6,top,cz],[x0+.6,top,cz],rf);g.quad([x1+o,3.1,z0-o],[x0-o,3.1,z0-o],[x0+.6,top,cz],[x1-.6,top,cz],rf);
  g.quad([x0-o,3.1,z0-o],[x0-o,3.1,z1+o],[x0+.6,top,cz],[x0+.6,top,cz],rf);g.quad([x1+o,3.1,z1+o],[x1+o,3.1,z0-o],[x1-.6,top,cz],[x1-.6,top,cz],rf);
  g.box(cx+.5,3.02,z1+.32,2,.62,.05,{t:TEX.signPjl,fit:true});
  /* meja panjang di bawah jendela depan */
  const mz=z1-.55;
  g.box(cx+.35,.98,mz,3.9,.07,.78,wood);for(const x of[x0+.85,x1-.45])for(const z of[mz-.3,mz+.3])g.box(x,.57,z,.08,.78,.08,{c:C(0x3a3f44),m:.6});
  g.box(x1-.9,.7,mz,.7,.45,.6,{t:TEX.wood,c:C(0x5b381f)});
  /* kursi */
  g.push(cx+1.6,0,z1-1.75,.35);g.rbox(0,.62,0,.5,.09,.5,.04,{c:C(0x1e3a5c),r:.7});g.rbox(0,1.02,-.24,.48,.55,.07,.03,{c:C(0x1e3a5c),r:.7});
  for(const x of[-.2,.2])for(const z of[-.2,.2])g.cyl([x,.18,z],[x,.6,z],.025,.025,{c:C(0x999999),m:.9,r:.3},6);g.pop();
  /* lemari arsip, jadwal, jam, kipas, APAR */
  g.box(x1-.45,1.05,z0+.55,.55,1.75,.7,{t:TEX.metal,c:C(0x6e7f8a),m:.5,r:.5});
  for(const y of[.6,1.1,1.6])g.box(x1-.73,y,z0+.55,.02,.03,.25,{c:C(0xdddddd),m:.9});
  g.box(x1-.15,1.9,cz-.3,.02,.9,.7,{t:TEX.poster,fit:true});
  g.cyl([x1-.3,.18,cz+.7],[x1-.3,.75,cz+.7],.11,.11,{c:C(0xc8141b),r:.3,m:.4},12);
  g.cyl([x1-.15,2.6,cz+.4],[x1-.2,2.6,cz+.4],.25,.25,{c:C(0xf4f4f4)},20);g.box(x1-.21,2.66,cz+.4,.01,.15,.02,{c:C(0x111111)});g.box(x1-.21,2.6,cz+.46,.01,.02,.12,{c:C(0x111111)});
  g.cyl([x1-.35,1.02,mz-.2],[x1-.35,1.12,mz-.2],.045,.05,{c:C(0xe8e4da),r:.2},10);
  add(g);
  /* kaca jendela */
  g=new Geo();g.box(cx,1.86,z1-T/2,w-.2,1.42,.01,{c:C(0xbfe0ef),r:.02,m:.3});g.box(x0+T/2,1.86,cz,.01,1.42,d-.2,{c:C(0xbfe0ef),r:.02,m:.3});
  const gl=new Node3(null);gl.glass=g.build();root.add(gl);

  /* ---- panel palang: tiga tombol fisik ---- */
  const P=W.parts;
  g=new Geo();g.push(cx-.15,1.02,mz-.02);
  g.rbox(0,.05,0,.86,.1,.42,.03,{t:TEX.metal,c:C(0x9aa0a6),m:.7,r:.4});g.pop();add(g);
  P.buttons={};
  [['tutup',.27,0xd81b1b],['buka',0,0x17a849],['sirene',-.27,0xf2b90c]].forEach(([k,dx,col])=>{
    let q=new Geo();q.cyl([0,0,0],[0,.02,0],.095,.095,{c:C(0x222428),m:.6,r:.4},20);const base=new Node3(q.build(),cx-.15+dx,1.12,mz-.02);root.add(base);
    q=new Geo();q.cyl([0,.02,0],[0,.075,0],.072,.066,{c:C(col),r:.25,e:.18},20);q.ball(0,.074,0,.064,.018,.064,{c:C(col),r:.25,e:.18},16,6);
    const cap=new Node3(q.build(),0,0,0);base.add(cap);P.buttons[k]={base,cap,t:0,pos:[base.x,1.17,base.z]};});
  /* label tombol */
  g=new Geo();[['tutup',.27],['buka',0],['sirene',-.27]].forEach(([k,dx])=>{labelMesh(g,k==='tutup'?'TUTUP PALANG':k==='buka'?'BUKA PALANG':'SIRENE',cx-.15+dx,1.07,mz-.242,.245,.045);});add(g);
  /* indikator status palang */
  P.statusLamps=[[-.1,0x22ff55],[.1,0xff2a1a]].map(([dx,col])=>{const q=new Geo();q.ball(0,0,0,.032,.032,.032,{c:C(col),e:1},8,6);const n=new Node3(q.build(),cx-.15+dx,1.145,mz+.15);n.emi=0;root.add(n);return n;});
  /* alat pemberitahuan kereta: di kiri panel (arah +x = kiri petugas) */
  const ax=cx+.75;g=new Geo();g.rbox(ax,1.19,mz+.08,.52,.34,.2,.03,{t:TEX.metal,c:C(0x2d4a63),m:.6,r:.45});
  for(let i=0;i<5;i++)g.box(ax,1.09+i*.022,mz-.025,.22,.008,.01,{c:C(0x0c0c0c)});
  labelMesh(g,'KIRI',ax+.16,1.21,mz-.03,.12,.04);labelMesh(g,'KANAN',ax-.16,1.21,mz-.03,.12,.04);add(g);
  P.comm=[[.16],[-.16]].map(([dx])=>{const q=new Geo();q.ball(0,0,0,.048,.048,.03,{c:C(0xff9a10),e:1,r:.2},12,8);const n=new Node3(q.build(),ax+dx,1.29,mz-.035);n.emi=0;root.add(n);return n;});
  P.commPos=[ax,1.25,mz];
  /* telepon */
  const tx=x0+1.0;g=new Geo();g.rbox(tx+.55,1.05,mz-.05,.3,.07,.26,.02,{c:C(0xb5271e),r:.25});g.rbox(tx+.55,1.115,mz+.02,.34,.05,.07,.02,{c:C(0x8f1d16),r:.25});
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)g.box(tx+.5+i*.05,1.09,mz-.15+j*.045,.032,.012,.03,{c:C(0xeeeeee)});add(g);
  P.phonePos=[tx+.55,1.1,mz];
  /* perangkat radio komunikasi operasional */
  g=new Geo();g.rbox(cx+1.22,1.12,mz+.1,.34,.18,.24,.03,{c:C(0x1b1f24),r:.35,m:.5});g.box(cx+1.28,1.15,mz-.025,.14,.06,.012,{c:C(0x35e08a),e:.7});
  for(const k of[-.1,-.02])g.cyl([cx+1.22+k,1.09,mz-.01],[cx+1.22+k,1.09,mz-.05],.025,.022,{c:C(0x9aa0a6),m:.8},10);g.cyl([cx+1.34,1.2,mz+.15],[cx+1.34,1.55,mz+.15],.008,.006,{c:C(0x111111)},5);
  g.rbox(cx+1.2,1.04,mz-.22,.09,.06,.17,.025,{c:C(0x111111),r:.3});add(g);P.radioPos=[cx+1.24,1.13,mz];
  /* buku laporan dinas */
  g=new Geo();g.push(cx-1.38,1.025,mz-.14,-.1);for(const k of[-1,1]){g.box(k*.135,.012,0,.26,.022,.34,{c:C(0x5a1f1f),r:.7});g.box(k*.128,.028,0,.245,.012,.32,{t:TEX.poster,c:C(0xfff6dc),fit:true,r:.9});}
  g.box(0,.022,0,.02,.02,.34,{c:C(0x2a0d0d)});g.cyl([.14,.045,-.12],[.22,.045,.1],.007,.007,{c:C(0x1d3f8f),r:.2},6);g.pop();add(g);P.bookPos=[cx-1.38,1.05,mz-.14];
  /* monitor CCTV */
  const sx=x1-.6;g=new Geo();g.push(sx,1.38,mz+.14,Math.PI-.22);g.rbox(0,0,0,.8,.48,.06,.02,{c:C(0x121316),r:.35});g.pop();g.cyl([sx,1.02,mz+.17],[sx,1.15,mz+.17],.03,.03,{c:C(0x222222)},8);g.box(sx,1.025,mz+.14,.3,.02,.18,{c:C(0x222222)});
  g.box(sx,1.025,mz-.22,.42,.02,.15,{t:TEX.keyboard,fit:true});add(g);
  g=new Geo();g.push(0,0,0);g.quad([-.37,-.21,0],[.37,-.21,0],[.37,.21,0],[-.37,.21,0],{},[[0,0],[1,0],[1,1],[0,1]]);g.pop();
  const scr=new Node3(g.build(),sx-.007,1.38,mz+.14-.033);scr.ry=Math.PI-.22;scr.screen=true;scr.shadow=false;root.add(scr);P.screenPos=[sx,1.38,mz];
  /* kotak sekring */
  g=new Geo();g.rbox(x1-.2,1.6,z1-1.6,.1,.5,.4,.02,{t:TEX.metal,c:C(0x8a9298),m:.6});g.box(x1-.26,1.6,z1-1.6,.01,.14,.14,{c:C(0xf2c200)});add(g);P.fusePos=[x1-.3,1.6,z1-1.6];
  /* lampu neon pos */
  g=new Geo();g.box(cx,3.03,cz,1.3,.05,.14,{c:C(0xfaffff),e:1});const lamp=new Node3(g.build());lamp.shadow=false;root.add(lamp);W.night.push(lamp);
  W.lamps.push({p:[cx,2.8,cz],c:[.9,.92,.85],r:6.5});
}
const labelCache={};
function labelMesh(g,text,x,y,z,w,h){ /* huruf titik 5x7 di bidang menghadap -z */
  const F={A:'01110100011000111111100011000110001',B:'11110100011111010001100011000111110',E:'11111100001111010000100001000011111',I:'11111001000010000100001000010011111',K:'10001100101010011000101001001010001',L:'10000100001000010000100001000011111',N:'10001110011010110011100011000110001',P:'11110100011000111110100001000010000',G:'01110100011000010111100011000101111',R:'11110100011000111110101001001010001',S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',U:'10001100011000110001100011000101110'};
  const cw=w/(text.length*6),ch=h/7;g.box(x,y,z+.006,w+.02,h+.014,.008,{c:[.9,.9,.86],r:.6});
  [...text].forEach((c,i)=>{const b=F[c];if(!b)return;for(let r=0;r<7;r++)for(let k=0;k<5;k++)if(b[r*5+k]==='1')g.box(x+w/2-(i*6+k+.5)*cw,y+h/2-(r+.5)*ch,z,cw,ch,.004,{c:[.05,.05,.07]});});
}

/* ---------- Waktu & pencahayaan ---------- */
function envAt(hour,time){
  const K=[ /* jam, zenit, horizon, sinar, ambien langit, ambien tanah, malam */
    [0,[.004,.007,.022],[.012,.018,.04],[.10,.13,.22],[.07,.09,.16],[.03,.035,.05],1],
    [4.8,[.02,.03,.09],[.14,.09,.11],[.12,.12,.2],[.1,.11,.19],[.05,.045,.05],.85],
    [5.9,[.13,.24,.52],[.95,.48,.26],[2.0,1.05,.55],[.3,.34,.5],[.17,.12,.09],.15],
    [7.5,[.13,.33,.75],[.58,.72,.9],[2.9,2.4,1.85],[.42,.52,.74],[.22,.19,.14],0],
    [12,[.08,.27,.72],[.5,.69,.92],[3.3,3.1,2.8],[.48,.58,.8],[.27,.23,.17],0],
    [16,[.11,.3,.68],[.66,.7,.8],[3.0,2.4,1.7],[.42,.5,.68],[.24,.19,.13],0],
    [17.7,[.1,.16,.42],[1.05,.42,.16],[2.3,.9,.35],[.28,.26,.4],[.18,.11,.07],.2],
    [18.6,[.02,.04,.13],[.22,.1,.13],[.25,.14,.18],[.13,.13,.23],[.06,.05,.06],.8],
    [20,[.004,.008,.028],[.018,.026,.055],[.14,.18,.3],[.085,.11,.19],[.04,.045,.06],1],
    [24,[.004,.007,.022],[.012,.018,.04],[.10,.13,.22],[.07,.09,.16],[.03,.035,.05],1]];
  const h=((hour%24)+24)%24;let i=0;while(i<K.length-2&&h>=K[i+1][0])i++;const a=K[i],b=K[i+1],t=(h-a[0])/(b[0]-a[0]);
  const L=k=>a[k].map((v,j)=>v+(b[k][j]-v)*t);const night=a[6]+(b[6]-a[6])*t;
  const ang=(h-5.7)/12.4*Math.PI;let s=[Math.cos(ang)*.85,Math.sin(ang),.42];const day=h>5.7&&h<18.1;
  if(!day)s=[-.4,.75,.5];else s[1]=Math.max(s[1],.14);
  const l=Math.hypot(...s);s=s.map(v=>v/l);const hor=L(2);
  return{zen:L(1),hor,sunC:L(3),skyA:L(4),gndA:L(5),night,sunD:s,discD:day?s:[-.4,.6,.5],discC:day?L(3).map(v=>v*.55):[.14,.16,.2],fog:hor.map((v,j)=>v*.8+L(4)[j]*.2),fogD:(h<7.2&&h>4.5)?.0052:.0027,shadows:true,lights:[],time};
}

/* area tabrakan furnitur di dalam pos */
function postFurnitureWalls(W){W.walls.push({x0:POS.x0+.75,x1:POS.x1-.4,z0:POS.z1-.98,z1:POS.z1},{x0:POS.x1-.75,x1:POS.x1,z0:POS.z0,z1:POS.z0+.95});}
