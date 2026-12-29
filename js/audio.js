'use strict';
/* ===== Semua suara disintesis (WebAudio). Acuan dari rekaman pengguna:
   - sirene palang: dua nada kotak 382 Hz / 506 Hz, masing-masing 0,74 dtk
   - ambulans: wail 500-1000 Hz, satu siklus ±2,8 dtk
   - kereta lewat: gemuruh dominan 100-300 Hz + ketukan sambungan rel
   Ketukan roda dipicu per gandar, jadi durasi suara selalu sama dengan panjang rangkaian. ===== */
const Audio3={ctx:null,vol:.8,
  start(){
    if(this.ctx){this.ctx.resume?.();return;}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    const c=this.ctx=new AC();this.master=c.createGain();this.master.gain.value=this.vol;
    const comp=c.createDynamicsCompressor();this.master.connect(comp);comp.connect(c.destination);
    const len=c.sampleRate*2,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);let last=0;
    for(let i=0;i<len;i++){d[i]=Math.random()*2-1;}this.white=buf;
    const b2=c.createBuffer(1,len,c.sampleRate),e=b2.getChannelData(0);for(let i=0;i<len;i++){last=(last+.02*(Math.random()*2-1))/1.02;e[i]=last*3.5;}this.brown=b2;
    this.amb=this.loopNoise(this.brown,'lowpass',420,.05,this.master);
    this.sirens=[[-SX(5.5),3.9,7.1],[SX(5.5),3.9,-7.1]].map(p=>this.makeSiren(p));this.sirenOn=false;
    this.rain=this.loopNoise(this.white,'highpass',1400,0,this.master);this.rainLow=this.loopNoise(this.brown,'lowpass',900,0,this.master);
  },
  setVol(v){this.vol=v;if(this.master)this.master.gain.value=v;},
  suspend(s){if(this.ctx){s?this.ctx.suspend():this.ctx.resume();}},
  loopNoise(buf,type,f,vol,out){const c=this.ctx,s=c.createBufferSource();s.buffer=buf;s.loop=true;const flt=c.createBiquadFilter();flt.type=type;flt.frequency.value=f;const g=c.createGain();g.gain.value=vol;s.connect(flt);flt.connect(g);g.connect(out);s.start(0,Math.random());return{s,flt,g};},
  panner(p,ref=8,roll=1){const c=this.ctx,n=c.createPanner();n.panningModel='equalpower';n.distanceModel='inverse';n.refDistance=ref;n.rolloffFactor=roll;n.maxDistance=800;this.place(n,p);n.connect(this.master);return n;},
  place(n,p){if(n.positionX){const t=this.ctx.currentTime;n.positionX.setTargetAtTime(p[0],t,.05);n.positionY.setTargetAtTime(p[1],t,.05);n.positionZ.setTargetAtTime(p[2],t,.05);}else n.setPosition(p[0],p[1],p[2]);},
  listener(p,f){if(!this.ctx)return;const l=this.ctx.listener;if(l.positionX){const t=this.ctx.currentTime;[['positionX',p[0]],['positionY',p[1]],['positionZ',p[2]],['forwardX',f[0]],['forwardY',f[1]],['forwardZ',f[2]],['upX',0],['upY',1],['upZ',0]].forEach(([k,v])=>l[k].setTargetAtTime(v,t,.03));}else{l.setPosition(...p);l.setOrientation(f[0],f[1],f[2],0,1,0);}},
  tone(o){if(!this.ctx)return;const c=this.ctx,t=c.currentTime+(o.at||0),g=c.createGain(),s=c.createOscillator();s.type=o.type||'sine';s.frequency.setValueAtTime(o.f,t);if(o.f2)s.frequency.exponentialRampToValueAtTime(o.f2,t+o.d);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v||.2,t+(o.a||.008));g.gain.setValueAtTime(o.v||.2,t+o.d*(o.hold??.4));g.gain.exponentialRampToValueAtTime(.0008,t+o.d);s.connect(g);g.connect(o.out||this.master);s.start(t);s.stop(t+o.d+.05);},
  noise(o){if(!this.ctx)return;const c=this.ctx,t=c.currentTime+(o.at||0),s=c.createBufferSource();s.buffer=this.white;const f=c.createBiquadFilter();f.type=o.type||'bandpass';f.frequency.value=o.f||1000;f.Q.value=o.q||1;const g=c.createGain();g.gain.setValueAtTime(o.v||.2,t);g.gain.exponentialRampToValueAtTime(.0008,t+o.d);s.connect(f);f.connect(g);g.connect(o.out||this.master);s.start(t,Math.random());s.stop(t+o.d+.02);},
  /* ---- sirene palang ---- */
  makeSiren(p){const c=this.ctx,pan=this.panner(p,9,.9),gate=c.createGain();gate.gain.value=0;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1100;bp.Q.value=.55;
    const o1=c.createOscillator(),o2=c.createOscillator();o1.type='square';o2.type='square';o1.frequency.value=382;o2.frequency.value=383.6;const m=c.createGain();m.gain.value=.17;o1.connect(m);o2.connect(m);m.connect(bp);bp.connect(gate);gate.connect(pan);o1.start();o2.start();return{o1,o2,gate,pan,next:0,hi:false};},
  placeSirens(){if(this.sirens)[[-SX(5.5),3.9,7.1],[SX(5.5),3.9,-7.1]].forEach((p,i)=>this.place(this.sirens[i].pan,p));},
  weather(r,indoor){if(!this.ctx||!this.rain)return;const t=this.ctx.currentTime;this.rain.g.gain.setTargetAtTime(r*r*.16*(indoor?.45:1)+r*.025,t,.4);this.rainLow.g.gain.setTargetAtTime(r*(indoor?.3:.16),t,.4);this.rain.flt.frequency.setTargetAtTime(indoor?3200:1400,t,.3);},
  thunder(at){if(!this.ctx)return;this.noise({type:'lowpass',f:260,v:.9,d:2.8,at});this.noise({type:'lowpass',f:110,v:.8,d:3.6,at:at+.25});this.noise({type:'bandpass',f:700,q:.6,v:.25,d:.5,at});},
  static(d){if(!this.ctx)return;this.noise({f:1800,q:.9,v:.035,d});this.noise({f:2600,q:3,v:.12,d:.07,at:d});},
  updateSiren(on){if(!this.ctx)return;const t=this.ctx.currentTime;
    for(const s of this.sirens){if(on&&!this.sirenOn){s.next=t;s.hi=false;s.gate.gain.setTargetAtTime(1,t,.02);}
      if(!on&&this.sirenOn){s.o1.frequency.cancelScheduledValues(t);s.o2.frequency.cancelScheduledValues(t);s.gate.gain.setTargetAtTime(0,t,.08);}
      if(on){while(s.next<t+.4){const f=s.hi?506:382;s.o1.frequency.setValueAtTime(f,s.next);s.o2.frequency.setValueAtTime(f*1.004,s.next);s.next+=.74;s.hi=!s.hi;}}}
    this.sirenOn=on;},
  /* ---- ambulans ---- */
  ambStart(){if(!this.ctx||this.ambu)return;const c=this.ctx,pan=this.panner([0,2,-80],10,.8),g=c.createGain();g.gain.value=.001;g.gain.setTargetAtTime(.34,c.currentTime,.3);
    const o=c.createOscillator();o.type='sawtooth';o.frequency.value=750;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1200;bp.Q.value=.8;o.connect(bp);bp.connect(g);g.connect(pan);o.start();this.ambu={o,g,pan,t:0};},
  ambUpdate(dt,p){const a=this.ambu;if(!a)return;a.t+=dt;const ph=(a.t%2.8)/2.8,up=ph<.5?ph*2:2-ph*2;const f=500*Math.pow(2.04,Math.pow(up,.7));a.o.frequency.setTargetAtTime(f,this.ctx.currentTime,.03);this.place(a.pan,p);},
  ambStop(){const a=this.ambu;if(!a)return;a.g.gain.setTargetAtTime(0,this.ctx.currentTime,.25);a.o.stop(this.ctx.currentTime+1.2);this.ambu=null;},
  /* ---- kereta ---- */
  horn(type,p,long=1.3){if(!this.ctx)return;const pan=this.panner(p,30,.75);const f=type==='krl'?[370,466]:type==='jj'?[277,349,415]:type==='lokal'?[311,392,466]:[233,294,349];
    for(const x of f)for(const d of[1,1.006])this.tone({f:x*d,type:'sawtooth',v:.11,d:long,a:.06,hold:.85,out:pan});
    this.noise({f:900,q:.5,v:.05,d:long,out:pan});setTimeout(()=>pan.disconnect(),(long+1)*1000);},
  trainStart(type){if(!this.ctx)return null;const c=this.ctx,pan=this.panner([300,2,0],14,.9);
    const roll=this.loopNoise(this.brown,'lowpass',260,0,pan),hiss=this.loopNoise(this.white,'bandpass',1800,0,pan);
    const eng=c.createGain();eng.gain.value=0;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=type==='krl'?2400:320;const oscs=[];
    for(const[f,w]of type==='krl'?[[100,'sine'],[420,'triangle'],[635,'sine']]:[[46,'sawtooth'],[69.5,'square'],[93,'sawtooth']]){const o=c.createOscillator();o.type=w;o.frequency.value=f;const g=c.createGain();g.gain.value=type==='krl'?(f<200?.5:.16):.3;o.connect(g);g.connect(lp);o.start();oscs.push([o,f]);}
    lp.connect(eng);eng.connect(pan);return{type,pan,roll,hiss,eng,oscs,lp};},
  trainUpdate(s,pos,enginePos,speed,max){if(!s||!this.ctx)return;const t=this.ctx.currentTime,k=Math.min(1,speed/max);this.place(s.pan,pos);
    const heavy=s.type==='batubara'||s.type==='campuran'||s.type==='datar';
    s.roll.g.gain.setTargetAtTime(k*(heavy?.95:s.type==='krl'?.55:.7),t,.12);s.roll.flt.frequency.setTargetAtTime((heavy?190:300)+k*180,t,.2);
    s.hiss.g.gain.setTargetAtTime(k*k*(s.type==='krl'?.035:.022),t,.12);
    if(s.type==='krl'){s.eng.gain.setTargetAtTime(.05+k*.09,t,.2);const step=speed<6?speed/6:speed<13?(speed-6)/7:1;s.oscs.forEach(([o,f],i)=>o.frequency.setTargetAtTime(i?f*(.45+step*.9):f,t,.1));}
    else{const d=Math.hypot(enginePos[0]-pos[0],enginePos[2]-pos[2]);s.eng.gain.setTargetAtTime((.18+k*.16)/(1+d*.02),t,.2);s.oscs.forEach(([o,f])=>o.frequency.setTargetAtTime(f*(.85+k*.35),t,.4));}},
  clack(s,speed){if(!s||!this.ctx)return;const v=Math.min(1,.25+speed/22),heavy=s.type!=='krl'&&s.type!=='jj'&&s.type!=='lokal';
    this.noise({type:'bandpass',f:(heavy?800:1500)+Math.random()*300,q:2.2,v:.5*v,d:.055,out:s.pan});this.tone({f:heavy?92:128,f2:55,v:.55*v,d:.11,out:s.pan});
    if(Math.random()<.04)this.tone({f:2300+Math.random()*900,v:.018,d:.35,type:'triangle',out:s.pan});},
  trainStop(s){if(!s||!this.ctx)return;const t=this.ctx.currentTime;s.roll.g.gain.setTargetAtTime(0,t,.2);s.hiss.g.gain.setTargetAtTime(0,t,.2);s.eng.gain.setTargetAtTime(0,t,.3);setTimeout(()=>{s.roll.s.stop();s.hiss.s.stop();s.oscs.forEach(([o])=>o.stop());s.pan.disconnect();},1500);},
  brake(p){if(!this.ctx)return;const pan=this.panner(p,20,.8);this.tone({f:2700,f2:2300,v:.05,d:2.2,hold:.6,out:pan,type:'triangle'});this.noise({f:3200,q:4,v:.09,d:2,out:pan});setTimeout(()=>pan.disconnect(),3000);},
  /* ---- komunikasi & interaksi ---- */
  alarm(left){const p=this.ctx&&this.panner([POS.x0+3.2,1.3,-9],3,.7);if(!p)return;for(let i=0;i<8;i++)this.tone({f:left?1180:940,at:i*.26,d:.22,v:.2,type:'triangle',out:p}),this.tone({f:(left?1180:940)*2.76,at:i*.26,d:.1,v:.06,out:p});setTimeout(()=>p.disconnect(),3500);},
  radio(){this.noise({f:1900,q:1.5,v:.09,d:.14});for(const[i,f]of[1200,1500].entries())this.tone({f,at:.16+i*.09,d:.08,v:.07,type:'square'});this.noise({f:1700,v:.04,d:.5,at:.4});},
  click(){this.noise({f:2400,q:3,v:.25,d:.03});this.tone({f:190,f2:90,v:.3,d:.08});},
  deny(){this.tone({f:180,v:.2,d:.18,type:'square'});},
  ok(){this.tone({f:660,v:.1,d:.1});this.tone({f:990,v:.1,d:.18,at:.09});},
  phoneDial(){for(let i=0;i<3;i++){this.tone({f:697+i*73,d:.09,v:.09,at:i*.13});this.tone({f:1209+i*127,d:.09,v:.09,at:i*.13});}this.tone({f:425,d:.9,v:.12,hold:.9,at:.6});},
  whistle(){for(const at of[0,.32]){this.tone({f:2350,d:.26,v:.13,hold:.85,at});this.tone({f:2480,d:.26,v:.1,hold:.85,at});this.noise({f:2400,q:6,v:.1,d:.24,at});}},
  step(run){this.noise({type:'lowpass',f:run?900:650,v:run?.11:.07,d:.07});},
  crash(p){if(!this.ctx)return;const pan=this.panner(p,14,.8);this.noise({type:'lowpass',f:900,v:1,d:.7,out:pan});for(const f of[180,437,911,1533])this.tone({f,f2:f*.6,v:.14,d:.9,type:'square',out:pan});this.noise({f:4200,q:1,v:.3,d:1.1,at:.08,out:pan});setTimeout(()=>pan.disconnect(),2500);},
  carHorn(p){if(!this.ctx)return;const pan=this.panner(p,6,1.1);for(const f of[415,520])this.tone({f,d:.35,v:.08,type:'square',hold:.9,out:pan});setTimeout(()=>pan.disconnect(),900);},
  cough(p){if(!this.ctx)return;const pan=this.panner(p,5,1);for(let i=0;i<5;i++)this.tone({f:95,f2:55,d:.09,v:.3,type:'sawtooth',at:i*.13,out:pan});setTimeout(()=>pan.disconnect(),1200);},
  /* mesin kendaraan: 4 suara untuk kendaraan terdekat */
  traffic(list){if(!this.ctx)return;const c=this.ctx;if(!this.cars){this.cars=[0,1,2,3].map(()=>{const pan=this.panner([0,0,99],3,1.3),g=c.createGain();g.gain.value=0;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;const o=c.createOscillator();o.type='sawtooth';o.frequency.value=60;o.connect(lp);lp.connect(g);g.connect(pan);o.start();return{pan,g,o,lp};});}
    this.cars.forEach((s,i)=>{const v=list[i],t=c.currentTime;if(!v){s.g.gain.setTargetAtTime(0,t,.1);return;}this.place(s.pan,v.p);const base={taksi:58,bajaj:74,motor:92,mobil:58,angkot:50,truk:32,bus:36,ambulans:55}[v.type];s.o.frequency.setTargetAtTime(base*(1+v.v*.09),t,.08);s.lp.frequency.setTargetAtTime(v.type==='motor'?900:420,t,.1);s.g.gain.setTargetAtTime(v.off?0:.05+v.v*.008,t,.15);});},
  ambient(dt,hour,indoor){if(!this.ctx)return;this.amb.g.gain.setTargetAtTime(indoor?.025:.06,this.ctx.currentTime,.3);this._a=(this._a||0)-dt;if(this._a>0)return;
    if(hour>5&&hour<10){const f=2500+Math.random()*1800;for(let i=0;i<3+Math.random()*4;i++)this.tone({f,f2:f*(1.1+Math.random()*.4),d:.07,v:.022,at:i*.11});this._a=1+Math.random()*4;}
    else if(hour>18){for(let i=0;i<6;i++)this.tone({f:4300,d:.035,v:.012,at:i*.055});this._a=.7+Math.random()*.8;}
    else{const f=1800+Math.random()*900;this.tone({f,f2:f*.8,d:.12,v:.012});this._a=3+Math.random()*7;}}
};
