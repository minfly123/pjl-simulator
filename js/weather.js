'use strict';
/* ===== Cuaca dinamis: transisi halus, hujan partikel 3D, jalan basah, kabut, petir ===== */
const WEATHER={cerah:{label:'Cerah',icon:'☀️',cloud:.08,rain:0,fog:0},berawan:{label:'Berawan',icon:'⛅',cloud:.45,rain:0,fog:0},mendung:{label:'Mendung',icon:'☁️',cloud:.85,rain:0,fog:.12},
  gerimis:{label:'Gerimis',icon:'🌦️',cloud:.86,rain:.22,fog:.18},hujan:{label:'Hujan sedang',icon:'🌧️',cloud:.93,rain:.55,fog:.3},deras:{label:'Hujan deras',icon:'⛈️',cloud:1,rain:1,fog:.5},kabut:{label:'Kabut tipis',icon:'🌫️',cloud:.35,rain:0,fog:1}};
const WNEXT={cerah:['berawan','berawan','kabut'],berawan:['cerah','mendung','mendung'],mendung:['berawan','gerimis','gerimis'],gerimis:['mendung','hujan','hujan'],hujan:['gerimis','deras','gerimis'],deras:['hujan'],kabut:['cerah','berawan']};
const Weather={name:'berawan',cur:{cloud:.45,rain:0,fog:0},wet:0,flash:0,timer:90,nodes:[],
  reset(shift){this.manual=false;this.name=shift?pick(['cerah','berawan','berawan','kabut']):'cerah';this.cur={...WEATHER[this.name]};this.wet=0;this.flash=0;this.timer=shift?rand(70,150):1e9;this.strike=rand(6,16);},
  set(n,quiet){if(!WEATHER[n]||n===this.name)return;this.name=n;this.timer=rand(90,200);if(!quiet&&Sim.shift){UI.toast('Cuaca berubah: '+WEATHER[n].label,'');Radio.weather(n);}},
  /* pilihan pemain: null = kembali otomatis */
  choose(n){if(!n){this.manual=false;this.timer=rand(60,150);return;}this.manual=true;if(n!==this.name){this.name=n;if(Sim.shift)Radio.weather(n);}},
  update(dt,sim){
    if(!this.manual)this.timer-=dt;if(this.timer<0){let n=pick(WNEXT[this.name]);if(n==='kabut'&&sim.hour>9&&sim.hour<18)n='berawan';this.set(n);this.timer=rand(90,200);}
    const T=WEATHER[this.name];for(const k of['cloud','rain','fog'])this.cur[k]+=clamp(T[k]-this.cur[k],-dt/(this.manual?5:28),dt/(this.manual?5:28));
    this.wet=clamp(this.wet+(this.cur.rain>.05?dt*(.012+this.cur.rain*.035):-dt/150),0,1);
    this.flash=Math.max(0,this.flash-dt*3.5);
    if(this.cur.rain>.7){this.strike-=dt;if(this.strike<0){this.strike=rand(9,28);this.flash=1;Audio3.thunder(rand(.4,2.8));}}},
  /* ubah pencahayaan sesuai cuaca */
  apply(env){const c=this.cur.cloud,f=this.cur.fog,r=this.cur.rain,dim=1-c*c*.82,day=1-env.night*.85,gray=(a,k,m=1)=>{const l=(a[0]*.3+a[1]*.55+a[2]*.15)*m;return a.map(v=>v+(l-v)*k);};
    env.sunC=env.sunC.map(v=>v*dim);env.discC=env.discC.map(v=>v*Math.max(0,1-c*1.1));env.zen=gray(env.zen,c*.85,1+c*.9*day-r*.35);env.hor=gray(env.hor,c*.8,1-c*.18-r*.2);
    env.skyA=gray(env.skyA,c*.6,1+c*.08-r*.14);env.gndA=env.gndA.map(v=>v*(1+c*.18-r*.12));env.fog=gray(env.fog,c*.7,1-r*.15);env.fog=env.fog.map((v,i)=>(v+(.55*day+.03-v)*f*.6)*LOC.fog[i]);
    env.fogD=env.fogD*LOC.haze+f*f*.0115+r*.0042;env.cloud=c;env.wet=this.wet;env.rain=r;
    if(this.flash>0){const k=this.flash*this.flash*(.6+.4*Math.sin(this.flash*40));env.skyA=env.skyA.map(v=>v+k*1.6);env.zen=env.zen.map(v=>v+k*.7);env.hor=env.hor.map(v=>v+k*.8);}
    return env;},
  build(root){
    if(!this.mesh){const g=new Geo(),R=rng(7),o={c:[.72,.8,.92],r:.3,e:.16};for(let i=0;i<520;i++){const x=R()*26-13,y=R()*14,z=R()*26-13,l=.32+R()*.35;g.quad([x,y,z],[x+.009,y,z],[x+.035,y+l,z],[x+.026,y+l,z],o);g.quad([x,y,z],[x,y,z+.009],[x+.026,y+l,z+.009],[x+.026,y+l,z],o);}this.mesh=g.build();}
    this.holder=new Node3();this.nodes=[];for(let i=0;i<4;i++){const n=new Node3();n.glass=this.mesh;n.rain=true;n.shadow=false;this.holder.add(n);this.nodes.push(n);}this.holder.visible=false;root.add(this.holder);},
  place(cam,time){if(!this.holder)return;const r=this.cur.rain;this.holder.visible=r>.03;if(r<=.03)return;const H=14;
    this.nodes.forEach((n,i)=>{n.visible=i<2||r>(i===2?.4:.75);const speed=15+i*1.7,off=(time*speed+i*3.7)%H;n.x=Math.round(cam[0])+(i>1?3.3:0);n.z=Math.round(cam[2])+(i%2?2.6:0);n.y=(i<2?i*H:(i-2)*H)-off-1;});}
};
