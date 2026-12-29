'use strict';
/* ===== Aset 3D dari GLB (CC 201 & CC 206) yang sudah disederhanakan; data ada di model_*.js ===== */
const Models={
  images:[],base:{},cache:{},
  /* tekstur model dimuat lebih dulu supaya bisa masuk ke atlas mesin */
  preload(){const jobs=[];this.images=[];this.img2={};
    const load=(src,k)=>{const im=new Image();jobs.push(new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(new Error('Tekstur model '+k+' gagal dimuat'));im.src=src;}));return im;};for(const[k,m]of Object.entries(window.MODELS||{})){this.base[k]=this.images.length;
      for(const src of m.texs)this.images.push(load(src,k));this.img2[k]=(m.texs2||[]).map(src=>load(src,k));}
    return Promise.all(jobs);},
  mesh(key,part,texStart,paint){const M=MODELS[key],bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));const raw=bin(part.v),dv=new DataView(raw.buffer),n=raw.length/14,v=new Float32Array(n*15);
    for(let i=0;i<n;i++){const o=i*14,q=i*15,mat=M.mats[dv.getUint8(o+9)],col=paint&&mat.n==='cat'?paint:mat.c,loco=key.startsWith('cc');
      for(let k=0;k<3;k++){v[q+k]=dv.getInt16(o+k*2,true)/1000;v[q+3+k]=dv.getInt8(o+6+k)/127;v[q+8+k]=col[k];}
      v[q+6]=dv.getInt16(o+10,true)/4096;v[q+7]=dv.getInt16(o+12,true)/4096;
      if(loco&&part.name!=='axle'&&v[q+1]>.9)v[q+1]=.9+(v[q+1]-.9)*1.13; // badan ditinggikan setara gerbong; roda tetap bulat
      v[q+11]=mat.tx2!==undefined?-1:mat.tx===undefined?0:texStart+this.base[key]+mat.tx;v[q+12]=mat.r;v[q+13]=mat.m;v[q+14]=mat.e;}
    const ib=bin(part.i);const m=GFX.mesh(v,part.w32?new Uint32Array(ib.buffer):new Uint16Array(ib.buffer));if(part.tex>=0)m.tex2=this.tex2(key,part.tex);return m;},
  tex2(key,i){const id=key+i;this.t2=this.t2||{};return this.t2[id]||(this.t2[id]=GFX.texture2D(this.img2[key][i]));},
  data(key,paint){const id=key+(paint?paint.join():'');if(!this.cache[id]){const M=MODELS[key];this.cache[id]={L:M.L,parts:M.parts.map(p=>({...p,v:null,i:null,mesh:this.mesh(key,p,GFX.modelTex,paint)}))};}return this.cache[id];},
  /* model benda & kendaraan: badan dua tingkat detail + roda (axle) yang bisa diputar */
  prop(key,paint,lodK=1){const d=this.data(key,paint),n=new Node3();n.axles=[];n.lods=[];n.lodK=lodK;n.wr=.3;
    for(const p of d.parts){const c=new Node3(p.mesh,...p.pivot);if(p.name==='body'){c.lod=p.lod;n.lods.push(c);}else{c.far=70;n.axles.push(c);n.wr=p.rad;}n.add(c);}
    this.lod(n);return n;},
  /* jarak pergantian detail mengikuti kualitas grafis */
  lodDist(){return{rendah:14,sedang:34,tinggi:65,ultra:150}[GFX.quality]||34;},
  marks(hx){return Actors.mesh('spoke'+hx.toFixed(2),g=>{for(const s of[-1,1]){g.box(s*(hx+.012),.19,0,.012,.2,.07,{c:C(0xc9c9c9),m:.7});g.box(s*(hx+.012),-.19,0,.012,.2,.07,{c:C(0x6a6a6a),m:.7});}});},
  loco(key){const d=this.data(key),n=new Node3();n.axles=[];n.lamps={};n.L=d.L;n.model=key;n.lods=[];
    for(const p of d.parts){const c=new Node3(p.mesh,...p.pivot);
      if(p.name==='body'){c.lod=p.lod;n.lods.push(c);}
      else if(p.name==='axle'){c.far=110;n.axles.push(c);const m=c.add(new Node3(this.marks(p.hx)));m.far=40;m.shadow=false;}
      else{n.lamps[p.name]=c;c.shadow=false;}
      n.add(c);}
    this.setLamps(n,true);this.lod(n);return n;},
  lod(n){const d=this.lodDist()*(n.lodK||1);for(const c of n.lods){if(c.lod===0){c.far=d;c.near=0;}else{c.near=d;c.far=0;}}},
  /* lead=true: lampu depan putih menyala, belakang merah. Lokomotif kedua pada traksi ganda: padam. */
  setLamps(n,lead){const L=n.lamps;if(!L.whiteF)return;L.whiteF.emi=lead?1:0;L.whiteB.emi=0;L.redF.emi=0;L.redB.emi=lead?1:0;
    if(n.model==='cc201'){L.redF.visible=false;L.redB.visible=lead;}},
  /* sambungan dari bordes belakang lokomotif ke rangkaian: karet penghubung (penumpang) atau coupler (barang) */
  link(key,pax){return Actors.mesh('link'+key+pax,g=>{const end=this.data(key).L/2,body=key==='cc201'?7.8:7.7,z0=-end-.34,z1=-body+.06,zc=(z0+z1)/2,len=z1-z0;
    g.box(0,1.12,zc,.34,.24,len,{c:C(0x1d1f22),m:.8});
    for(const x of[-.62,.62])g.cyl([x,1.3,z1],[x,1.02,(z0+z1)/2],.04,.04,{c:C(0x101010)},6);
    if(!pax)return;
    g.box(0,2.45,zc,1.85,2.2,len,{c:[.07,.07,.08],r:.9});for(let z=z0+.08;z<z1;z+=.22)g.box(0,2.45,z,2.05,2.38,.07,{c:[.12,.12,.13],r:.85});
    g.box(0,1.3,zc,1.7,.08,len,{t:TEX.metal,c:C(0x55585c),m:.8});});},
  tail(){return Actors.mesh('tail',g=>{for(const x of[-1.05,1.05]){g.box(x,1.75,0,.3,.3,.08,{c:[.08,.08,.08],m:.4});g.ball(x,1.75,-.05,.1,.1,.05,{c:[1,.07,.04],e:1},8,6);}});}
};
const LOCO_NAME={cc201:'CC 201',cc206:'CC 206'};
