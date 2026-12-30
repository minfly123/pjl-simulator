'use strict';
/* ===== Tiga lokasi perlintasan: parameter dan pemandangan A (kota) & C (industri). B = lokasi utama. ===== */
const LOCS={
  A:{id:'A',name:'Perlintasan Perkotaan',post:'PJL 12',desc:'Ruko, gedung, warung, dan jalan yang padat.',hw:4.6,maxVeh:32,spawn:.65,maxPed:18,
    mix:{motor:.48,mobil:.2,angkot:.1,truk:.02,bus:.06,taksi:.08,bajaj:.06},
    warung:[[-8.3,15.6,-1],[8.3,-26.5,1]],train:{krl:.45,lokal:.15,jj:.28,batubara:.03,datar:.04,campuran:.05},
    ground:[TEX.paving,0x9b968c],bal:0x8a8580,sleeper:[TEX.concrete,0xa8a298],rail:0x5d4638,fog:[1,.96,.94],haze:1.25},
  B:{id:'B',name:'Perlintasan Pinggiran Kota',post:'PJL 27',desc:'Lokasi utama: jalan lebar, permukiman, pepohonan.',hw:5.6,maxVeh:24,spawn:1.05,maxPed:11,
    mix:{motor:.43,mobil:.2,angkot:.1,truk:.08,bus:.08,taksi:.07,bajaj:.04},
    warung:[[-10.7,-13,-1],[-10.7,13,-1]],train:{krl:.36,lokal:.18,jj:.3,batubara:.05,datar:.05,campuran:.06},
    ground:[TEX.grass,0x8fa668],bal:0x8d857c,sleeper:[TEX.concrete,0x9a948a],rail:0x4a3a30,fog:[1,1,1],haze:1},
  C:{id:'C',name:'Perlintasan Kawasan Industri',post:'PJL 41',desc:'Gudang, pabrik, banyak truk dan kereta barang.',hw:5.2,maxVeh:22,spawn:1.15,maxPed:6,
    mix:{motor:.32,mobil:.12,angkot:.04,truk:.42,bus:.04,taksi:.03,bajaj:.03},
    warung:[[-7.9,-13.4,-1],[-7.9,14.4,-1]],train:{krl:.14,lokal:.08,jj:.14,batubara:.24,datar:.24,campuran:.16},
    ground:[TEX.dirt,0x9c8a70],bal:0x5f5752,sleeper:[TEX.wood,0x6a5140],rail:0x6e3a22,fog:[1.06,.97,.86],haze:1.35}
};
let LOC=LOCS.B;
const SX=v=>v+Math.sign(v)*(LOC.hw-4.6);
function setLoc(id){LOC=LOCS[id]||LOCS.B;POS.x0=SX(8.2);POS.x1=SX(13.2);}

function ruko(g,x,z,face,w,floors,col,sign,R){
  g.push(x,0,z,face);const d=5.5,h=floors*3,wl={t:TEX.plaster,c:C(col),r:.85,s:3,ao:2};
  g.box(0,h/2,0,w,h,d,wl);g.box(0,h+.2,0,w+.2,.4,d+.2,{t:TEX.concrete,c:C(0x8a867e)});
  g.box(0,1.3,d/2+.02,w-.7,2.5,.04,{c:C(0x1c2a36),r:.08,m:.55,e:.001});for(let k=-w/2+.6;k<w/2-.3;k+=1.1)g.box(k,1.3,d/2+.06,.07,2.5,.04,{t:TEX.metal,c:C(0x9aa0a6),m:.6});
  for(let f=1;f<floors;f++){for(let k=-w/2+.9;k<w/2-.5;k+=1.5){g.box(k,f*3+1.5,d/2+.02,1,1.3,.04,{c:C(0x243442),r:.08,m:.5,e:R()<.55?.001:0});g.box(k,f*3+.82,d/2+.08,1.15,.08,.18,{c:C(0xdddddd)});}
    g.box(0,f*3+.05,d/2+.15,w,.14,.35,{c:C(0xd9d5ca)});if(R()<.7)g.rbox(R()*w*.6-w*.3,f*3+.6,d/2+.3,.8,.5,.3,.05,{c:C(0xeeeeee),m:.3});}
  g.quad([-w/2+.1,2.65,d/2+1.3],[w/2-.1,2.65,d/2+1.3],[w/2-.1,3,d/2],[-w/2+.1,3,d/2],{t:TEX.zinc,c:C([0x3f7fbf,0xc0473a,0x3c9a62,0xd99a2a][R()*4|0]),r:.5,m:.4});
  if(sign){g.box(0,3.45,d/2+.14,w-.4,.95,.08,{c:C(0x333333)});g.box(0,3.45,d/2+.19,w-.5,.86,.02,{t:sign,fit:true,r:.5,e:.0015});}
  g.pop();
}
function sceneA(add,W,R){
  const signs=[TEX.signToko,TEX.signRuko,TEX.signApotek,TEX.signWarung,TEX.signBengkel],cols=[0xe9e2cf,0xc8dbe6,0xf0cdb0,0xd9e8d0,0xe6d3e6,0xf4f1ea];
  const wall=(x0,x1,z0,z1)=>W.walls.push({x0,x1,z0,z1});let g=new Geo(),n=0;
  for(const sx of[-1,1])for(const sz of[-1,1]){
    for(let i=0;i<9;i++){const z=sz*(14+i*7.4),x=sx*SX(12.6);if(sx>0&&sz<0&&i<1)continue;ruko(g,x,z,sx<0?Math.PI/2:-Math.PI/2,6.8,2+(R()*2|0),cols[R()*6|0],signs[(i+(sx>0?2:0)+(sz>0?1:0))%5],R);wall(x-2.75,x+2.75,z-3.4,z+3.4);if(++n%4===0){add(g).far=260;g=new Geo();}}
    for(let i=0;i<8;i++){const x=sx*(27+i*12),z=sz*(16+R()*3);ruko(g,x,z,sz>0?Math.PI:0,8,2+(R()*3|0),cols[R()*6|0],i%2?signs[R()*5|0]:null,R);}
    add(g).far=280;g=new Geo();
    for(let i=0;i<6;i++){const x=sx*(34+i*27+R()*8),z=sz*(48+R()*40),h=16+R()*26,w=9+R()*6;g.box(x,h/2,z,w,h,w,{t:TEX.plaster,c:C([0xb9c4cc,0xd8cfc0,0x8fa4b4][R()*3|0]),r:.6,s:4});
      for(let y=3;y<h-1;y+=3)for(const f of[-1,1]){g.box(x,y,z+f*(w/2+.03),w-1,1.4,.04,{c:C(0x2a4052),r:.06,m:.6,e:R()<.5?.001:0});g.box(x+f*(w/2+.03),y,z,.04,1.4,w-1,{c:C(0x2a4052),r:.06,m:.6,e:R()<.5?.001:0});}}
    add(g).far=420;g=new Geo();}
  /* papan reklame, gerobak kaki lima, pohon dalam pot */
  for(const[x,z,f]of[[14,-9.6,-Math.PI/2],[-15,9.5,Math.PI/2]]){g.push(SX(x)+Math.sign(x)*4,0,z*1.25,f);for(const s of[-1.6,1.6])g.cyl([s,0,0],[s,5,0],.1,.1,{c:C(0x666666),m:.7},8);g.box(0,6,0,4.4,2.4,.16,{c:C(0x2b2d30)});g.box(0,6,.1,4.2,2.2,.02,{t:TEX.billboard,fit:true,e:.0015});g.pop();}
  for(const[x,z,col]of[[-8.1,19,0x2f7fb0],[8.1,19.5,0xc8452f],[8.1,-19,0x2e8b57],[-8.1,-21,0xd99a2a]]){g.push(SX(x),0,z,x<0?Math.PI/2:-Math.PI/2);g.rbox(0,.9,0,1.5,.65,.8,.05,{t:TEX.wood,c:C(col)});g.box(0,1.45,0,1.45,.45,.75,{c:C(0xaecbd8),r:.05,m:.6});g.box(0,2.05,0,1.8,.07,1.1,{t:TEX.zinc,c:C(col)});for(const s of[-.6,.6]){g.cyl([s,.35,.42],[s,.35,.5],.33,.33,{c:C(0x222222)},12);g.cyl([s,1.2,0],[s,2.05,0],.025,.025,{c:C(0x999999),m:.8},5);}g.pop();}
  for(const sx of[-1,1])for(let z=13;z<70;z+=9)for(const sz of[-1,1]){const x=sx*SX(7.2);g.box(x,.25,sz*z,.7,.5,.7,{t:TEX.concrete,c:C(0x99958c)});tree(g,x,sz*z,.62,R,'tree');}
  add(g).far=240;
}
function sceneC(add,W,R){
  const wall=(x0,x1,z0,z1)=>W.walls.push({x0,x1,z0,z1});let g=new Geo();
  const shed=(x,z,w,d,h,col,ry)=>{g.push(x,0,z,ry);g.box(0,h/2,0,w,h,d,{t:TEX.zinc,c:C(col),m:.4,r:.6,s:2.5,ao:2.5});g.loft([[-d/2-.2,w/2+.2,h-.1,h+1.5,1.2],[d/2+.2,w/2+.2,h-.1,h+1.5,1.2]],{t:TEX.zinc,c:C(0x8d949a),m:.6,r:.5,s:3});
    g.box(0,1.8,d/2+.03,3.6,3.6,.06,{t:TEX.zinc,c:C(0x3f5468),m:.5});for(let k=-w/2+1.2;k<w/2;k+=2.4)g.box(k,h-.9,d/2+.03,1.2,.6,.05,{c:C(0x9fc4d4),r:.1,m:.5,e:.001});g.pop();
    const sw=Math.abs(Math.sin(ry))>.5;wall(x-(sw?d:w)/2,x+(sw?d:w)/2,z-(sw?w:d)/2,z+(sw?w:d)/2);};
  for(const sx of[-1,1])for(const sz of[-1,1]){
    for(let i=0;i<4;i++){const x=sx*SX(20+R()*2),z=sz*(22+i*19);if(!(sx<0&&sz>0&&i===1))shed(x,z,13,13,5.5+R()*2,[0x9aa6b0,0xb7a27a,0x7f99a8,0xa8776a][R()*4|0],sx<0?Math.PI/2:-Math.PI/2);}
    g.box(sx*SX(12.6),3,sz*22+0,.15,1.2,4,{c:C(0x444444)});g.box(sx*SX(12.5),3,sz*22,.05,1.1,3.8,{t:TEX.signPabrik,fit:true,e:.001});for(const k of[-1.8,1.8])g.cyl([sx*SX(12.6),0,sz*22+k],[sx*SX(12.6),2.4,sz*22+k],.07,.07,{c:C(0x555555),m:.7},6);
    for(let i=0;i<7;i++){const x=sx*(34+i*13),z=sz*(13+R()*4);for(let k=0;k<1+(R()*3|0);k++)g.box(x,1.3+k*2.6,z,6.1,2.55,2.45,{t:TEX.zinc,c:C([0x9a2d24,0x1f5f8a,0x2f7a4a,0xd9a514,0x7a7f85][R()*5|0]),m:.4,r:.55,s:2.2});}
    for(let z=6.8;z<70;z+=2.6){const x=sx*SX(9.4);if(sx>0&&sz<0&&z<16)continue;if(Math.abs(z-17)<3)continue;g.cyl([x,0,sz*z],[x,1.7,sz*z],.035,.035,{c:C(0x777d82),m:.8},5);for(const y of[.6,1.1,1.6])g.box(x,y,sz*(z+1.3),.015,.015,2.6,{c:C(0x8d9398),m:.8});}
    add(g).far=300;g=new Geo();}
  for(const[x,z]of[[-52,40],[-60,48],[55,-44],[63,-36]]){g.cyl([x,0,z],[x,13,z],4,4,{t:TEX.metal,c:C(0xc9cdd1),m:.7,r:.4},18);g.ball(x,13,z,4,1.3,4,{c:C(0xb0b5ba),m:.7,r:.4},18,6);}
  for(const[x,z]of[[48,52],[57,55],[-46,-60]]){g.cyl([x,0,z],[x,28,z],1.7,1.1,{t:TEX.stripes,c:C(0xffffff),s:3.5},14);W.chimneys.push([x,29,z]);}
  for(let z=-70;z<=70;z+=10)if(Math.abs(z)>8){g.cyl([SX(8.6),0,z],[SX(8.6),3.4,z],.08,.08,{c:C(0x666666),m:.7},6);}
  for(const s of[-1,1])g.cyl([SX(8.6),3.45,s*8],[SX(8.6),3.45,s*70],.22,.22,{t:TEX.metal,c:C(0xd9a514),m:.6,r:.45},10);
  for(const[x,z]of[[-14,-9],[16,9],[-30,-9],[30,10],[-44,9],[22,-10]])tree(g,SX(x),z,.8,R,'tree');
  add(g).far=420;
}
