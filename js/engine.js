'use strict';
/* ===== Mesin render WebGL2 kecil: satu shader, atlas tekstur prosedural, bayangan ===== */
const M4={
  ident(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);},
  mul(a,b,o){o=o||new Float32Array(16);for(let c=0;c<4;c++){const b0=b[c*4],b1=b[c*4+1],b2=b[c*4+2],b3=b[c*4+3];for(let r=0;r<4;r++)o[c*4+r]=a[r]*b0+a[4+r]*b1+a[8+r]*b2+a[12+r]*b3;}return o;},
  persp(fov,as,n,f){const t=1/Math.tan(fov/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o;},
  ortho(l,r,b,t,n,f){const o=this.ident();o[0]=2/(r-l);o[5]=2/(t-b);o[10]=-2/(f-n);o[12]=-(r+l)/(r-l);o[13]=-(t+b)/(t-b);o[14]=-(f+n)/(f-n);return o;},
  look(e,c,u){let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2],l=Math.hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;l=Math.hypot(xx,xy,xz)||1;xx/=l;xy/=l;xz/=l;const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
    return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1]);},
  /* T * Ry * Rx * Rz * S */
  trs(o,x,y,z,ry,rx,rz,s){const cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx),cz=Math.cos(rz),sz=Math.sin(rz);
    o[0]=(cy*cz+sy*sx*sz)*s;o[1]=cx*sz*s;o[2]=(-sy*cz+cy*sx*sz)*s;o[3]=0;
    o[4]=(-cy*sz+sy*sx*cz)*s;o[5]=cx*cz*s;o[6]=(sy*sz+cy*sx*cz)*s;o[7]=0;
    o[8]=sy*cx*s;o[9]=-sx*s;o[10]=cy*cx*s;o[11]=0;o[12]=x;o[13]=y;o[14]=z;o[15]=1;return o;}
};

/* ---------- Tekstur prosedural ---------- */
const TEX={white:0,asphalt:1,concrete:2,ballast:3,metal:4,wood:5,genteng:6,plaster:7,grass:8,dirt:9,grime:10,zinc:11,leaf:12,paving:13,signXing:14,signStop:15,signPjl:16,signWarung:17,signToko:18,signAwas:19,signBengkel:20,stripes:21,keyboard:22,poster:23,signRuko:24,billboard:25,signPabrik:26,signApotek:27};
function rng(seed){return function(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};}
function makeTextures(){
  const S=256,base=Object.keys(TEX).length,n=base+plateList.length,out=[];GFX.modelTex=n;
  for(let i=0;i<n;i++){
    const cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d');const r=rng(1234+i*77);
    const fill=c=>{g.fillStyle=c;g.fillRect(0,0,S,S);};
    const speck=(num,min,max,sz,a)=>{for(let k=0;k<num;k++){const v=min+r()*(max-min)|0;g.fillStyle=`rgba(${v},${v},${v},${a})`;const s=1+r()*sz;g.fillRect(r()*S,r()*S,s,s);}};
    const text=(t,y,size,col)=>{g.fillStyle=col;g.font=`bold ${size}px Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,S/2,y,S-12);};
    fill('#fff');
    switch(i){
      case 1:fill('#8c8c8e');speck(9000,70,200,2,.6);g.strokeStyle='rgba(40,40,40,.35)';for(let k=0;k<5;k++){g.beginPath();let x=r()*S,y=r()*S;g.moveTo(x,y);for(let j=0;j<5;j++){x+=r()*30-15;y+=r()*30;g.lineTo(x,y);}g.stroke();}break;
      case 2:fill('#d6d4cf');speck(5000,140,250,3,.45);break;
      case 3:fill('#77706a');for(let k=0;k<900;k++){const v=70+r()*150|0;g.fillStyle=`rgb(${v+8},${v},${v-8})`;const x=r()*S,y=r()*S,s=5+r()*9;g.beginPath();for(let j=0;j<6;j++){const a=j+r()*.5,d=s*(.6+r()*.5);g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}g.fill();}break;
      case 4:fill('#e0e0e0');for(let y=0;y<S;y+=2){const v=200+r()*55|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,y,S,1);}break;
      case 5:fill('#b59a80');for(let k=0;k<120;k++){g.strokeStyle=`rgba(70,45,25,${.15+r()*.35})`;g.lineWidth=1+r()*2;g.beginPath();const y=r()*S;g.moveTo(0,y);g.bezierCurveTo(80,y+r()*10-5,170,y+r()*10-5,S,y);g.stroke();}break;
      case 6:fill('#c9c9c9');for(let y=0;y<8;y++)for(let x=0;x<9;x++){const px=x*32-(y%2)*16,v=170+r()*80|0;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.moveTo(px,y*32);g.lineTo(px+30,y*32);g.lineTo(px+30,y*32+22);g.quadraticCurveTo(px+15,y*32+36,px,y*32+22);g.fill();}break;
      case 7:fill('#ececea');speck(3000,190,255,3,.5);for(let k=0;k<14;k++){const x=r()*S,y=S-r()*70,gr=g.createRadialGradient(x,y,0,x,y,40);gr.addColorStop(0,'rgba(90,80,60,.16)');gr.addColorStop(1,'rgba(90,80,60,0)');g.fillStyle=gr;g.fillRect(x-40,y-40,80,80);}break;
      case 8:fill('#a9b98c');for(let k=0;k<6000;k++){const v=r();g.strokeStyle=`rgb(${90+v*120|0},${130+v*110|0},${60+v*60|0})`;const x=r()*S,y=r()*S;g.beginPath();g.moveTo(x,y);g.lineTo(x+r()*4-2,y-3-r()*5);g.stroke();}break;
      case 9:fill('#b7a58c');speck(4000,90,210,4,.35);break;
      case 10:fill('#f4f4f4');for(let k=0;k<90;k++){g.fillStyle=`rgba(80,70,55,${r()*.09})`;g.fillRect(r()*S,r()*S,1+r()*3,20+r()*80);}speck(1500,150,255,2,.3);g.fillStyle='rgba(90,75,55,.18)';g.fillRect(0,S-22,S,22);break;
      case 11:for(let x=0;x<S;x+=16){const gr=g.createLinearGradient(x,0,x+16,0);gr.addColorStop(0,'#888');gr.addColorStop(.5,'#fff');gr.addColorStop(1,'#888');g.fillStyle=gr;g.fillRect(x,0,16,S);}for(let k=0;k<30;k++){g.fillStyle=`rgba(140,70,30,${r()*.25})`;g.fillRect(r()*S,r()*S,4+r()*20,4+r()*50);}break;
      case 12:fill('#7d8f62');for(let k=0;k<1400;k++){const v=r();g.fillStyle=`rgb(${60+v*150|0},${100+v*150|0},${40+v*80|0})`;g.beginPath();g.ellipse(r()*S,r()*S,3+r()*7,2+r()*3,r()*3.1,0,7);g.fill();}break;
      case 13:fill('#777');for(let y=0;y<8;y++)for(let x=0;x<9;x++){const v=170+r()*70|0;g.fillStyle=`rgb(${v},${v-6},${v-12})`;g.fillRect(x*32-(y%2)*16+1,y*32+1,30,30);}break;
      case 14:fill('#ffd21a');g.strokeStyle='#111';g.lineWidth=14;g.strokeRect(10,10,S-20,S-20);g.lineWidth=20;g.beginPath();g.moveTo(50,50);g.lineTo(206,206);g.moveTo(206,50);g.lineTo(50,206);g.stroke();break;
      case 15:fill('#c8141b');g.strokeStyle='#fff';g.lineWidth=10;g.strokeRect(12,12,S-24,S-24);text('BERHENTI',82,42,'#fff');text('LIHAT KANAN KIRI',136,25,'#fff');text('UU 23/2007',190,26,'#fff');break;
      case 16:fill('#f4f4ee');g.fillStyle='#143d7a';g.fillRect(0,0,S,70);text('POS JAGA PERLINTASAN',36,22,'#fff');text('PJL 27',132,64,'#143d7a');text('KM 14+350',210,34,'#222');break;
      case 17:fill('#1d7a46');text('WARUNG',70,52,'#ffe75a');text('BU SRI',130,56,'#fff');text('Kopi - Mie - Gorengan',200,23,'#fff');break;
      case 18:fill('#d83a2e');text('TOKO BERKAH',96,34,'#fff');text('PULSA • SEMBAKO',160,26,'#ffe75a');break;
      case 19:fill('#fff');g.strokeStyle='#c8141b';g.lineWidth=16;g.strokeRect(8,8,S-16,S-16);text('AWAS',62,56,'#c8141b');text('KERETA API',128,38,'#111');text('PALANG BUKAN',182,27,'#111');text('PENJAMIN AMAN',214,27,'#111');break;
      case 20:fill('#203050');text('BENGKEL MOTOR',96,31,'#fff');text('TAMBAL BAN',160,36,'#ffd21a');break;
      case 21:fill('#fff');g.fillStyle='#c8141b';for(let x=0;x<S;x+=128)g.fillRect(x,0,64,S);break;
      case 22:fill('#222');for(let y=0;y<6;y++)for(let x=0;x<10;x++){g.fillStyle='#555';g.fillRect(x*25+4,y*40+8,20,30);}break;
      case 23:fill('#e9e2cf');text('JADWAL DINAS',30,28,'#222');g.fillStyle='#555';for(let y=60;y<240;y+=20){g.fillRect(20,y,90,6);g.fillRect(130,y,50,6);g.fillRect(200,y,36,6);}break;
      case 24:fill('#1d3f8f');text('FOTOKOPI JAYA',96,30,'#fff');text('ATK • PRINT • JILID',160,22,'#ffd21a');break;
      case 25:{const gr=g.createLinearGradient(0,0,S,S);gr.addColorStop(0,'#0f6e78');gr.addColorStop(1,'#f07818');g.fillStyle=gr;g.fillRect(0,0,S,S);text('KOTA MAJU',90,42,'#fff');text('TERTIB DI PERLINTASAN',150,20,'#fff');text('Dahulukan Kereta Api',190,20,'#ffe75a');}break;
      case 26:fill('#e8e8e2');g.fillStyle='#b02a22';g.fillRect(0,0,S,60);text('PT BAJA NUSANTARA',30,24,'#fff');text('GUDANG 07',132,46,'#222');text('AWAS TRUK KELUAR',205,23,'#b02a22');break;
      case 27:fill('#fff');g.fillStyle='#178a5a';g.fillRect(100,30,56,150);g.fillRect(53,77,150,56);text('APOTEK SEHAT',215,30,'#178a5a');break;
    }
    if(i>=base){ /* papan nama kereta, digambar pipih lalu diregangkan di bodi */
      const s=plateList[i-base],hex=v=>'#'+v.toString(16).padStart(6,'0'),krl=s.cat==='krl';
      fill(krl?'#101216':hex(s.lv.a));g.fillStyle=krl?'#ffa21a':'#fff';g.fillRect(0,0,S,10);g.fillRect(0,S-10,S,10);
      g.save();g.scale(1,5.6);g.textAlign='center';g.textBaseline='middle';g.fillStyle=krl?'#ffb52a':'#fff';g.font='bold 24px Arial';g.fillText(s.name,S/2,17,S-14);
      g.font='bold 13px Arial';g.fillStyle=krl?'#fff':'#ffe9a0';g.fillText(krl?`${s.set} • ${s.n} SF`:`${s.from} – ${s.to}`,S/2,34,S-14);g.restore();
      s.tex=i;
    }
    out.push(cv);
  }
  for(const im of Models.images){const cv=document.createElement('canvas');cv.width=cv.height=S;cv.getContext('2d').drawImage(im,0,0,S,S);out.push(cv);}
  return out;
}

/* ---------- Pembangun geometri ---------- */
class Geo{
  constructor(){this.v=[];this.m=M4.ident();this.st=[];}
  push(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){this.st.push(this.m);this.m=M4.mul(this.m,M4.trs(new Float32Array(16),x,y,z,ry,rx,rz,s));return this;}
  pop(){this.m=this.st.pop();return this;}
  vert(p,n,u,v,o){const m=this.m;const x=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],z=m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14];
    let nx=m[0]*n[0]+m[4]*n[1]+m[8]*n[2],ny=m[1]*n[0]+m[5]*n[1]+m[9]*n[2],nz=m[2]*n[0]+m[6]*n[1]+m[10]*n[2];const l=Math.hypot(nx,ny,nz)||1;
    let c=o.c||[1,1,1],ao=1;if(o.ao){ao=Math.min(1,.55+.45*Math.max(0,y)/o.ao);}
    this.v.push(x,y,z,nx/l,ny/l,nz/l,u,v,c[0]*ao,c[1]*ao,c[2]*ao,o.t||0,o.r===undefined?.8:o.r,o.m||0,o.e||0);}
  tri(a,b,c,na,nb,nc,ua,ub,uc,o){this.vert(a,na,ua[0],ua[1],o);this.vert(b,nb,ub[0],ub[1],o);this.vert(c,nc,uc[0],uc[1],o);}
  quad(a,b,c,d,o,uv){const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];const n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];
    if(!uv){const w=Math.hypot(...e)/(o.s||2),h=Math.hypot(...f)/(o.s||2);uv=[[0,h],[w,h],[w,0],[0,0]];}
    this.tri(a,b,c,n,n,n,uv[0],uv[1],uv[2],o);this.tri(a,c,d,n,n,n,uv[0],uv[2],uv[3],o);return this;}
  /* kotak; pusat (x,y,z) */
  box(x,y,z,w,h,d,o={}){const X=w/2,Y=h/2,Z=d/2,P=(i,j,k)=>[x+i*X,y+j*Y,z+k*Z];const fit=o.fit?[[0,1],[1,1],[1,0],[0,0]]:null;
    this.quad(P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),o,fit);this.quad(P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),o,fit);
    this.quad(P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),o,fit);this.quad(P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),o,fit);
    this.quad(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),o,fit);this.quad(P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1),o,fit);return this;}
  /* loft bersudut bulat sepanjang sumbu Z. st: [z, setengahLebar, yBawah, yAtas, radius] */
  loft(st,o={}){const seg=o.seg||3;const ring=s=>{const[z,w,y0,y1,r0]=s;const r=Math.min(r0,w*.99,(y1-y0)/2*.99);const pts=[];const cs=[[w-r,y1-r,0],[-(w-r),y1-r,1],[-(w-r),y0+r,2],[w-r,y0+r,3]];
      for(const[cx,cy,q]of cs)for(let i=0;i<=seg;i++){const a=(q+i/seg)*Math.PI/2;pts.push({p:[cx+Math.cos(a)*r,cy+Math.sin(a)*r,z],n:[Math.cos(a),Math.sin(a),0]});}return pts;};
    const R=st.map(ring);
    for(let i=0;i<R.length-1;i++){const A=R[i],B=R[i+1],N=A.length,z0=st[i][0],z1=st[i+1][0];
      for(let j=0;j<N;j++){const k=(j+1)%N;const a=A[j],b=A[k],c=B[k],d=B[j];const dz=(z1-z0)||.001;
        const nz=(p,q)=>{const sl=((q.p[0]-p.p[0])*p.n[0]+(q.p[1]-p.p[1])*p.n[1])/dz;return[p.n[0],p.n[1],-sl];};
        const na=nz(a,d),nb=nz(b,c),s=o.s||2;const u0=j/N*4,u1=(j+1)/N*4;
        this.tri(a.p,b.p,c.p,na,nb,nb,[z0/s,u0],[z0/s,u1],[z1/s,u1],o);this.tri(a.p,c.p,d.p,na,nb,na,[z0/s,u0],[z1/s,u1],[z1/s,u0],o);}}
    for(const[ri,dir]of[[0,-1],[R.length-1,1]]){const A=R[ri],s=st[ri],c=[0,(s[2]+s[3])/2,s[0]],n=[0,0,dir];
      for(let j=0;j<A.length;j++){const a=A[j].p,b=A[(j+1)%A.length].p;const p=dir>0?[c,a,b]:[c,b,a];this.tri(p[0],p[1],p[2],n,n,n,[0,0],[1,0],[1,1],o);}}
    return this;}
  /* kotak membulat */
  rbox(x,y,z,w,h,d,r,o={}){const k=Math.min(r,d/2.01);this.push(x,y,z);this.loft([[-d/2,w/2-k,-h/2+k,h/2-k,r],[-d/2+k,w/2,-h/2,h/2,r],[d/2-k,w/2,-h/2,h/2,r],[d/2,w/2-k,-h/2+k,h/2-k,r]],o);return this.pop();}
  /* silinder/kerucut antara dua titik */
  cyl(a,b,r0,r1,o={},n=10,cap=true){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d)||1,w=d.map(v=>v/L);let u=Math.abs(w[1])<.9?[w[2],0,-w[0]]:[0,-w[2],w[1]];const ul=Math.hypot(...u);u=u.map(v=>v/ul);
    const v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];const nr=i=>{const t=i/n*Math.PI*2,c=Math.cos(t),s=Math.sin(t);return[u[0]*c+v[0]*s,u[1]*c+v[1]*s,u[2]*c+v[2]*s];};
    const at=(p,nn,r)=>[p[0]+nn[0]*r,p[1]+nn[1]*r,p[2]+nn[2]*r];
    for(let i=0;i<n;i++){const n0=nr(i),n1=nr(i+1),A=at(a,n0,r0),B=at(a,n1,r0),C=at(b,n1,r1),D=at(b,n0,r1),s=o.s||2,u0=i/n*2,u1=(i+1)/n*2;
      this.tri(A,B,C,n0,n1,n1,[u0,0],[u1,0],[u1,L/s],o);this.tri(A,C,D,n0,n1,n0,[u0,0],[u1,L/s],[u0,L/s],o);
      if(cap){const wm=w.map(v=>-v);if(r0>0)this.tri(a,B,A,wm,wm,wm,[0,0],[1,0],[1,1],o);if(r1>0)this.tri(b,D,C,w,w,w,[0,0],[1,0],[1,1],o);}}
    return this;}
  ball(x,y,z,rx,ry,rz,o={},n=10,m=7,jit=0,seed=1){const R=rng(seed+5),J=[];for(let j=0;j<=m;j++){J[j]=[];for(let i=0;i<n;i++)J[j][i]=1+(R()-.5)*jit;}
    const P=(i,j)=>{const a=i/n*Math.PI*2,b=j/m*Math.PI-Math.PI/2,k=(j===0||j===m)?1:J[j][i%n];const nn=[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];return{p:[x+nn[0]*rx*k,y+nn[1]*ry*k,z+nn[2]*rz*k],n:[nn[0]/rx,nn[1]/ry,nn[2]/rz]};};
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1),u0=i/n*3,u1=(i+1)/n*3,v0=j/m*2,v1=(j+1)/m*2;
      this.tri(a.p,c.p,b.p,a.n,c.n,b.n,[u0,v0],[u1,v1],[u1,v0],o);this.tri(a.p,d.p,c.p,a.n,d.n,c.n,[u0,v0],[u0,v1],[u1,v1],o);}
    return this;}
  build(){return GFX.mesh(new Float32Array(this.v));}
}

/* ---------- Node & renderer ---------- */
class Node3{
  constructor(mesh=null,x=0,y=0,z=0){this.mesh=mesh;this.glass=null;this.x=x;this.y=y;this.z=z;this.ry=0;this.rx=0;this.rz=0;this.s=1;this.children=[];this.visible=true;this.emi=1;this.w=new Float32Array(16);this._l=new Float32Array(16);this.far=0;this.shadow=true;}
  add(c){this.children.push(c);return c;}
  remove(c){const i=this.children.indexOf(c);if(i>=0)this.children.splice(i,1);}
}

const VS=`#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in vec3 aC;layout(location=4) in vec4 aM;
uniform mat4 uM,uVP,uSM;out vec3 vP,vN,vC;out vec2 vU;out vec4 vM,vS;
void main(){vec4 w=uM*vec4(aP,1.);vP=w.xyz;vN=mat3(uM)*aN;vU=aU;vC=aC;vM=aM;vS=uSM*w;gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DArray;precision highp sampler2DShadow;
in vec3 vP,vN,vC;in vec2 vU;in vec4 vM,vS;out vec4 o;
uniform sampler2DArray uTex;uniform sampler2D uModel;uniform sampler2DShadow uShadow;uniform sampler2D uScr;
uniform vec3 uCam,uSunD,uSunC,uSkyA,uGndA,uFogC;uniform float uFogD,uEmi,uAlpha,uShTx,uScreen,uNight;uniform int uNL,uSh;
uniform vec4 uLP[10];uniform vec3 uLC[10];uniform float uWet,uRainMesh,uTime,uRainI;uniform vec4 uPost;
float hn(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hn(i),hn(i+vec2(1,0)),f.x),mix(hn(i+vec2(0,1)),hn(i+1.),f.x),f.y);}
void main(){
 vec4 tx=vM.x<-.5?texture(uModel,vU):texture(uTex,vec3(vU,floor(vM.x+.5)));
 vec3 alb=pow(tx.rgb*vC,vec3(2.2));float rough=clamp(vM.y,.06,1.),met=vM.z;
 vec3 N=normalize(vN);vec3 V=normalize(uCam-vP);if(!gl_FrontFacing)N=-N;
 bool inPost=vP.x>uPost.x&&vP.x<uPost.y&&vP.z>uPost.z&&vP.z<uPost.w&&vP.y<3.2;
 if(uRainMesh>.5&&(inPost||vP.y<0.))discard;
 float pud=0.,wet=0.;
 if(uWet>0.&&!inPost&&vP.y<.45&&N.y>.6){float lay=floor(vM.x+.5);bool road=lay==1.||lay==2.||lay==13.||lay==9.;wet=uWet*(road?1.:.45);
   alb*=1.-.45*wet;rough=mix(rough,.16,wet);
   if(road){pud=smoothstep(.6,.7,vn(vP.xz*.45)*.75+vn(vP.xz*1.7)*.25)*smoothstep(.15,.8,uWet);rough=mix(rough,.04,pud);alb*=1.-.45*pud;
     vec2 r=vec2(vn(vP.xz*9.+uTime*3.),vn(vP.zx*9.-uTime*2.7))-.5;N=normalize(N+vec3(r.x,0,r.y)*uRainI*.22);}}
 float sh=1.;
 if(uSh>0){vec3 p=vS.xyz/vS.w*.5+.5;if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.&&p.z<1.){float b=.0008+.0022*(1.-max(dot(N,uSunD),0.));sh=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)sh+=texture(uShadow,vec3(p.xy+vec2(i,j)*uShTx,p.z-b));sh/=9.;}}
 vec3 amb=mix(uGndA,uSkyA,N.y*.5+.5);
 float ndl=max(dot(N,uSunD),0.);vec3 H=normalize(uSunD+V);float ndh=max(dot(N,H),0.);
 float pw=2./(rough*rough*rough+.002);vec3 F0=mix(vec3(.04),alb,met);
 vec3 col=alb*(1.-met*.75)*(amb+uSunC*ndl*sh);
 col+=F0*uSunC*sh*ndl*pow(ndh,pw)*(pw+2.)*.03;
 vec3 R=reflect(-V,N);vec3 env=mix(uGndA*1.3,uSkyA*1.5,smoothstep(-.15,.5,R.y));
 float fr=pow(1.-max(dot(N,V),0.),5.);col+=env*(F0+(1.-F0)*fr*.5)*(1.-rough)*(1.-rough);
 if(wet>0.){float fv=pow(1.-max(dot(N,V),0.),3.);col+=env*(wet*.05+pud*.22)*(.35+fv*2.);}
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-vP;float d=length(L);L/=d;float a=clamp(1.-d/uLP[i].w,0.,1.);col+=alb*uLC[i]*a*a*(max(dot(N,L),0.)*.85+.15);
   if(wet>0.){float s=pow(max(dot(N,normalize(L+V)),0.),90.);col+=uLC[i]*a*s*(wet*.5+pud*1.4);}}
 col+=pow(tx.rgb*vC,vec3(2.2))*vM.w*uEmi*2.2;
 col+=step(.0005,vM.w)*step(vM.w,.0015)*uNight*vec3(.55,.34,.13);
 if(uScreen>.5){col=pow(texture(uScr,vU).rgb,vec3(2.2))*1.1;}
 float d=length(uCam-vP);float f=1.-exp(-pow(d*uFogD,2.));col=mix(col,uFogC,f);
 col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
 o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),uRainMesh>.5?.3:uAlpha);
}`;
const DVS=`#version 300 es
layout(location=0) in vec3 aP;uniform mat4 uM,uVP;void main(){gl_Position=uVP*uM*vec4(aP,1.);}`;
const DFS=`#version 300 es
precision mediump float;void main(){}`;
const SVS=`#version 300 es
out vec2 p;void main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);p=v*2.-1.;gl_Position=vec4(p,.99999,1.);}`;
const SFS=`#version 300 es
precision highp float;in vec2 p;out vec4 o;uniform mat4 uIVP;uniform vec3 uZen,uHor,uSunD,uSunC,uFogC;uniform float uNight,uTime,uCloud;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec4 a=uIVP*vec4(p,-1,1),b=uIVP*vec4(p,1,1);vec3 d=normalize(b.xyz/b.w-a.xyz/a.w);
 float y=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(y,.55));
 float s=max(dot(d,uSunD),0.);c+=uSunC*(pow(s,900.)*6.+pow(s,8.)*.12)*(1.-uCloud*.85);
 if(d.y>0.){vec2 q=d.xz/(d.y+.12)*1.6+vec2(uTime*.006,0);float k=n(q)*.55+n(q*2.3)*.28+n(q*5.1)*.17;k=smoothstep(mix(.62,.16,uCloud),mix(.86,.62,uCloud),k)*smoothstep(0.,.18,d.y);vec3 cc=mix(uHor*1.15+uSunC*.12,uHor*.62+uZen*.25,smoothstep(.55,1.,uCloud)*n(q*1.7+4.));c=mix(c,cc,k*.85);
  vec2 g=floor(d.xz/(d.y+.3)*220.);c+=vec3(step(.9972,h(g)))*uNight*(1.-k)*(1.-uCloud);}
 c=mix(uFogC,c,smoothstep(-.02,.14,d.y));
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`;

const GFX={
  quality:'tinggi',draws:0,
  texture2D(img){const gl=this.gl,t=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.activeTexture(gl.TEXTURE0);return t;},
  init(cv){
    const gl=this.gl=cv.getContext('webgl2',{antialias:!/Android|iPhone/i.test(navigator.userAgent),powerPreference:'high-performance'});
    if(!gl)throw new Error('Perangkat ini tidak mendukung WebGL2.');this.cv=cv;
    const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x;};
    const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
      const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const nm=gl.getActiveUniform(p,i).name;u[nm.replace('[0]','')]=gl.getUniformLocation(p,nm);}return{p,u};};
    this.main=prog(VS,FS);this.depth=prog(DVS,DFS);this.sky=prog(SVS,SFS);
    const tex=makeTextures();const t=this.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY,9,gl.RGBA8,256,256,tex.length);
    tex.forEach((c,i)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,256,256,1,gl.RGBA,gl.UNSIGNED_BYTE,c));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
    this.makeShadow(2048);this.makeScreen(512,288);
  },
  makeShadow(sz){const gl=this.gl;if(this.shadowTex){gl.deleteTexture(this.shadowTex);gl.deleteFramebuffer(this.shadowFB);}this.shSize=sz;
    const t=this.shadowTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,sz,sz);
    for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    const f=this.shadowFB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);},
  makeScreen(w,h){const gl=this.gl;this.scrW=w;this.scrH=h;const t=this.scrTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    const d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
    const f=this.scrFB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);gl.bindFramebuffer(gl.FRAMEBUFFER,null);},
  mesh(data,index){const gl=this.gl,vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const S=60;[[0,3,0],[1,3,12],[2,2,24],[3,3,32],[4,4,44]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,S,o);});
    let ib=null;if(index){ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);}gl.bindVertexArray(null);
    let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let i=0;i<data.length;i+=15){const x=data[i],y=data[i+1],z=data[i+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;}
    return{vao,buf,n:index?index.length:data.length/15,it:index?(index.BYTES_PER_ELEMENT===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT):0,c:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],r:Math.hypot(x1-x0,y1-y0,z1-z0)/2,free(){gl.deleteBuffer(buf);if(ib)gl.deleteBuffer(ib);gl.deleteVertexArray(vao);}};},
  /* kumpulkan node terlihat */
  collect(node,parent,cam,list){if(!node.visible)return;M4.trs(node._l,node.x,node.y,node.z,node.ry,node.rx,node.rz,node.s);
    if(parent)M4.mul(parent,node._l,node.w);else node.w.set(node._l);
    if(node.far||node.near){const d=Math.hypot(node.w[12]-cam[0],node.w[14]-cam[2]);if(node.far&&d>node.far||node.near&&d<=node.near)return;}
    if(node.mesh||node.glass)list.push(node);for(const c of node.children)this.collect(c,node.w,cam,list);},
  planes(m){const p=[];for(const[i,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const a=m[3]+s*m[i],b=m[7]+s*m[4+i],c=m[11]+s*m[8+i],d=m[15]+s*m[12+i],l=Math.hypot(a,b,c);p.push([a/l,b/l,c/l,d/l]);}return p;},
  visibleIn(node,mesh,pl){const m=node.w,c=mesh.c;const x=m[0]*c[0]+m[4]*c[1]+m[8]*c[2]+m[12],y=m[1]*c[0]+m[5]*c[1]+m[9]*c[2]+m[13],z=m[2]*c[0]+m[6]*c[1]+m[10]*c[2]+m[14],r=mesh.r*node.s;
    for(const p of pl)if(p[0]*x+p[1]*y+p[2]*z+p[3]<-r)return false;return true;},
  drawList(list,pl,u,isDepth,glass){const gl=this.gl;for(const n of list){const m=glass?n.glass:n.mesh;if(!m||(isDepth&&!n.shadow)||!this.visibleIn(n,m,pl))continue;
      gl.uniformMatrix4fv(u.uM,false,n.w);if(!isDepth){gl.uniform1f(u.uEmi,n.emi);gl.uniform1f(u.uScreen,n.screen?1:0);gl.uniform1f(u.uRainMesh,n.rain?1:0);}gl.bindVertexArray(m.vao);if(m.tex2){gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,m.tex2);}if(m.it)gl.drawElements(gl.TRIANGLES,m.n,m.it,0);else gl.drawArrays(gl.TRIANGLES,0,m.n);this.draws++;}},
  shadowPass(root,env,focus){const gl=this.gl;const list=[];this.collect(root,null,focus,list);
    const R=this.quality==='rendah'?30:45,d=env.sunD,texel=2*R/this.shSize;const fx=Math.round(focus[0]/texel)*texel,fz=Math.round(focus[2]/texel)*texel;
    const V=M4.look([fx+d[0]*90,d[1]*90,fz+d[2]*90],[fx,0,fz],[0,1,0]);this.sm=M4.mul(M4.ortho(-R,R,-R,R,1,220),V);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowFB);gl.viewport(0,0,this.shSize,this.shSize);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.depth.p);gl.uniformMatrix4fv(this.depth.u.uVP,false,this.sm);gl.disable(gl.CULL_FACE);this.drawList(list,this.planes(this.sm),this.depth.u,true,false);gl.bindFramebuffer(gl.FRAMEBUFFER,null);},
  render(root,cam,env,vp,fb=null){const gl=this.gl;const[x,y,w,h]=vp;
    const P=M4.persp(cam.fov,w/h,.08,900),V=M4.look(cam.pos,cam.target,[0,1,0]),VP=M4.mul(P,V);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(x,y,w,h);gl.enable(gl.SCISSOR_TEST);gl.scissor(x,y,w,h);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(this.sky.p);const su=this.sky.u;gl.uniformMatrix4fv(su.uIVP,false,invert(VP));
    gl.uniform3fv(su.uZen,env.zen);gl.uniform3fv(su.uHor,env.hor);gl.uniform3fv(su.uSunD,env.discD);gl.uniform3fv(su.uSunC,env.discC);gl.uniform3fv(su.uFogC,env.fog);gl.uniform1f(su.uNight,env.night);gl.uniform1f(su.uTime,env.time);gl.uniform1f(su.uCloud,env.cloud||0);
    gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
    const list=[];this.collect(root,null,cam.pos,list);const u=this.main.u;gl.useProgram(this.main.p);gl.enable(gl.DEPTH_TEST);
    gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix4fv(u.uSM,false,this.sm);gl.uniform3fv(u.uCam,cam.pos);gl.uniform3fv(u.uSunD,env.sunD);gl.uniform3fv(u.uSunC,env.sunC);gl.uniform3fv(u.uSkyA,env.skyA);gl.uniform3fv(u.uGndA,env.gndA);gl.uniform3fv(u.uFogC,env.fog);
    gl.uniform1f(u.uFogD,env.fogD);gl.uniform1f(u.uNight,env.night);gl.uniform1f(u.uWet,env.wet||0);gl.uniform1f(u.uTime,env.time);gl.uniform1f(u.uRainI,env.rain||0);gl.uniform4f(u.uPost,POS.x0-.7,POS.x1+.7,POS.z0-.7,POS.z1+.7);gl.uniform1f(u.uAlpha,1);gl.uniform1f(u.uShTx,1/this.shSize);gl.uniform1i(u.uSh,env.shadows?1:0);
    /* lampu titik terdekat */
    const L=env.lights.map(l=>[Math.hypot(l.p[0]-cam.pos[0],l.p[2]-cam.pos[2])-l.r,l]).sort((a,b)=>a[0]-b[0]).slice(0,this.quality==='rendah'?5:10);
    const lp=new Float32Array(40),lc=new Float32Array(30);L.forEach(([,l],i)=>{lp.set([l.p[0],l.p[1],l.p[2],l.r],i*4);lc.set(l.c,i*3);});
    gl.uniform1i(u.uNL,L.length);gl.uniform4fv(u.uLP,lp);gl.uniform3fv(u.uLC,lc);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.tex);gl.uniform1i(u.uTex,0);
    if(!this.white){const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,2,2);this.white=this.texture2D(c);}
    gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,this.white);gl.uniform1i(u.uModel,5);this.u2=u;
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.shadowTex);gl.uniform1i(u.uShadow,1);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,fb===this.scrFB?null:this.scrTex);gl.uniform1i(u.uScr,2);gl.activeTexture(gl.TEXTURE0);
    const pl=this.planes(VP);this.drawList(list,pl,u,false,false);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(u.uAlpha,.34);this.drawList(list,pl,u,false,true);gl.depthMask(true);gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return VP;}
};
function invert(m){const o=new Float32Array(16),[a00,a01,a02,a03,a10,a11,a12,a13,a20,a21,a22,a23,a30,a31,a32,a33]=m;
  const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
  let d=b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06;d=1/d;
  o[0]=(a11*b11-a12*b10+a13*b09)*d;o[1]=(a02*b10-a01*b11-a03*b09)*d;o[2]=(a31*b05-a32*b04+a33*b03)*d;o[3]=(a22*b04-a21*b05-a23*b03)*d;
  o[4]=(a12*b08-a10*b11-a13*b07)*d;o[5]=(a00*b11-a02*b08+a03*b07)*d;o[6]=(a32*b02-a30*b05-a33*b01)*d;o[7]=(a20*b05-a22*b02+a23*b01)*d;
  o[8]=(a10*b10-a11*b08+a13*b06)*d;o[9]=(a01*b08-a00*b10-a03*b06)*d;o[10]=(a30*b04-a31*b02+a33*b00)*d;o[11]=(a21*b02-a20*b04-a23*b00)*d;
  o[12]=(a11*b07-a10*b09-a12*b06)*d;o[13]=(a00*b09-a01*b07+a02*b06)*d;o[14]=(a31*b01-a30*b03-a32*b00)*d;o[15]=(a20*b03-a21*b01+a22*b00)*d;return o;}
