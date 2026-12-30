'use strict';
/* ===== Radio operasional antarpetugas & buku laporan dinas ===== */
const Radio={log:[],open:null,unread:0,
  reset(){this.log=[];this.open=null;this.unread=0;this.badge();},
  stationName(dir){return dir<0?'Stasiun Sukamaju':'Stasiun Mekarsari';},
  /* from, teks, pilihan [[label,fn]] ; fn mengembalikan balasan lawan bicara */
  msg(from,text,options,opt={}){
    const m={from,text,time:Sim.clockText(),options:options||null,wait:options?45:0,need:opt.need,repeat:0};
    if(this.open&&this.open!==m)this.open.options=null;if(options)this.open=m;this.log.push(m);if(this.log.length>30)this.log.shift();
    if(!Sim.shift)return m;
    if(App.state!=='radio'){this.unread++;UI.toast('📻 '+from+': '+(text.length>70?text.slice(0,68)+'…':text),'train');}
    this.speak(text);this.badge();this.render();return m;},
  speak(text){Audio3.radio();Audio3.static(Math.min(6,text.length*.055));
    try{if(Settings.voice==='ya'&&window.speechSynthesis){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text.replace(/PJL/g,'P J L').replace(/\bKA\b/g,'ka a').replace(/\bSF\b/g,'S F'));u.lang='id-ID';u.rate=1.08;u.pitch=.9;u.volume=Settings.volume/100;const v=speechSynthesis.getVoices().find(v=>/^id/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u);}}catch(e){}},
  say(text){this.log.push({from:'Anda',text,time:Sim.clockText(),me:true});},
  reply(i){const m=this.open;if(!m||!m.options||!m.options[i])return;const[label,fn]=m.options[i];this.say(label);m.options=null;this.open=null;Audio3.click();const back=fn&&fn();if(back)this.msg(m.from,back);this.badge();this.render();},
  update(dt){const m=this.open;if(!m||!Sim.shift)return;m.wait-=dt;if(m.wait>0)return;
    if(!m.repeat&&m.need){m.repeat=1;m.wait=30;this.unread++;this.speak('Pos PJL, mohon konfirmasi. Apakah pesan diterima?');UI.toast('📻 '+m.from+' menunggu jawaban Anda','warn');this.badge();}
    else{if(m.need){Sim.addScore(-2);UI.toast('Panggilan radio tidak dijawab (−2).','warn');}m.options=null;this.open=null;this.badge();this.render();}},
  hazard(){const st=Sim.vehicles.find(v=>v.state==='stalled');return st?'kendaraan mogok':Sim.acc&&!Sim.acc.cleared?'kecelakaan':Sim.glitch==='panel'?'panel palang macet':Sim.inZone().some(v=>v.v<.5)?'kendaraan berhenti di rel':null;},
  announce(t){
    const side=t.dir<0?'kiri':'kanan',eta=Math.round((Math.max(0,Sim.need-Sim.quiet)+t.eta)/10)*10,late=t.late?` Perjalanan terlambat ${t.late} menit.`:'',wrong=t.wrong?' Perhatian, kereta berjalan melalui jalur tidak biasa.':'';
    const text=pick([`Pos PJL, informasi perjalanan ${t.name} nomor ${t.no} dari arah ${side}, jalur ${t.jalur}, diperkirakan melintas sekitar ${eta} detik lagi.`,
      `PJL, ${this.stationName(t.dir)}. ${t.name}, nomor KA ${t.no}, relasi ${t.from} – ${t.to}, akan masuk dari ${side} di jalur ${t.jalur}. Perkiraan ${eta} detik.`,
      `Selamat bertugas, Pos PJL. Berikutnya ${t.name} (${t.no}) dari ${side}, ${t.formation}, jalur ${t.jalur}. Kurang lebih ${eta} detik lagi.`])+late+wrong;
    const ok=()=>{Sim.addScore(2);return pick(['Baik, terima kasih. Selamat menjaga.','Diterima. Utamakan keselamatan.','Siap, perjalanan kami teruskan.']);};
    const m=this.msg('PPKA '+this.stationName(t.dir),text,[['Diterima, pos siap.',ok],['Mohon diulang.',()=>{this.announce(t);return null;}],
      ['Tahan dulu, ada kendala di perlintasan.',()=>{const h=this.hazard();if(h){Sim.radioHold=45;Sim.addScore(5);Sim.note(`Kereta ditahan di stasiun karena ${h} (+5).`,'good');return 'Diterima. Kereta kami tahan sementara. Segera kabari bila aman.';}Sim.addScore(-2);return 'Kami tidak melihat ada kendala. Mohon diperiksa lagi, perjalanan tetap dilanjutkan.';}]],{need:true});
    return m;},
  driver(t){this.msg('Masinis KA '+t.no,pick([`Pos PJL, masinis ${t.name}. Kami berhenti di sinyal, mohon informasi kondisi perlintasan.`,`PJL, di sini ${t.name}. Kereta kami tahan. Bagaimana kondisi jalur?`]),
    [['Tahan, jalur belum aman.',()=>'Baik, kami tunggu.'],['Jalur aman, tunggu semboyan hijau.',()=>{if(Sim.obstruction(t)||Sim.bar<.97){Sim.addScore(-3);return 'Kami lihat jalur belum aman. Mohon dipastikan dulu.';}Sim.addScore(2);return 'Siap, menunggu semboyan.';}]],{need:true});},
  confirm(t){this.msg('PPKA '+this.stationName(-t.dir),pick([`Pos PJL, mohon konfirmasi ${t.name} nomor ${t.no} sudah melintas.`,`PJL, apakah KA ${t.no} sudah lewat dengan aman?`]),
    [['Sudah melintas, aman.',()=>{Sim.addScore(2);return 'Diterima, terima kasih.';}],['Sudah melintas, ada catatan di perlintasan.',()=>'Diterima. Catat di buku laporan dinas.']],{need:true});},
  weather(n){const t={mendung:'Langit mulai mendung di petak jalan. Tingkatkan kewaspadaan.',gerimis:'Gerimis di wilayah Anda. Jalan mulai licin.',hujan:'Hujan turun. Perhatikan jarak pandang dan kendaraan.',deras:'Hujan deras disertai petir. Pantau CCTV dengan teliti.',kabut:'Kabut tipis, jarak pandang berkurang. Masinis diminta membunyikan klakson.'}[n];
    if(t)this.msg('Pengendali Operasi',t,[['Siap, diterima.',()=>null]]);},
  /* panggilan dari pemain */
  request(kind){
    const who='PPKA Stasiun';
    if(kind==='info'){this.say('PPKA, mohon informasi perjalanan berikutnya.');const t=Sim.trains.find(t=>t.head<0)||Sim.next;
      this.msg(who,!t?'Belum ada jadwal berikutnya.':t.head!==undefined?`${t.name} (${t.no}) sedang menuju Anda dari ${t.dir<0?'kiri':'kanan'}, jalur ${t.jalur}.`:`Berikutnya ${t.name} (${t.no}) dari ${t.dir<0?'kiri':'kanan'}, jadwal ${Sim.clockAt(t.sched)}${t.late?`, terlambat ${t.late} menit`:''}.`);}
    else if(kind==='kendala'){const h=this.hazard();this.say('PPKA, saya melaporkan kendala di perlintasan.');
      if(h){const far=!Sim.trains.some(t=>t.head<0&&t.state!=='stopped');if(far){Sim.radioHold=Math.max(Sim.radioHold,40);Sim.addScore(3);this.msg(who,`Diterima: ${h}. Kereta berikutnya kami tahan sementara.`);}else this.msg(who,`Diterima: ${h}. Kereta sudah dekat, segera tunjukkan semboyan MERAH!`);}
      else this.msg(who,'Kendala apa, Pos? Di laporan kami perlintasan normal.');}
    else{this.say('Radio check, apakah suara jelas?');this.msg(who,pick(['Jelas, lima per lima.','Suara diterima dengan baik.','Terdengar jelas, Pos.']));}
    Audio3.click();},
  badge(){const b=$('radioBadge');if(!b)return;b.textContent=this.unread||(this.open?'!':'');b.hidden=!b.textContent;},
  render(){if(typeof App==='undefined'||App.state!=='radio')return;this.unread=0;this.badge();
    const box=$('radioLog');box.textContent='';for(const m of this.log){const d=document.createElement('div');d.className='rm'+(m.me?' me':'');const b=document.createElement('b');b.textContent=m.time+' '+m.from;const p=document.createElement('p');p.textContent=m.text;d.append(b,p);box.append(d);}box.scrollTop=box.scrollHeight;
    const r=$('radioReply');r.textContent='';(this.open?.options||[]).forEach((o,i)=>{const b=document.createElement('button');b.className='btn small primary';b.textContent=o[0];b.onclick=()=>this.reply(i);r.append(b);});}
};

const BOOK_CATS={mogok:'Kendaraan mogok',pelanggaran:'Pelanggaran lalu lintas',palang:'Gangguan palang',sirene:'Gangguan sirene',darurat:'Keadaan darurat',lainnya:'Kendala operasional lainnya'};
const Book={tab:'ka',
  train(t){const e={kind:'ka',time:Sim.clockText(),name:t.name,no:t.no,dir:`${t.dir<0?'Kiri → Kanan':'Kanan → Kiri'}`,route:`${t.from} – ${t.to}`,jalur:t.jalur,formation:t.formation,status:t.late?`Terlambat ${t.late} mnt`:'Tepat waktu',notes:[`Jadwal ${Sim.clockAt(t.sched)}, alarm ${Sim.clockText()}`]};Sim.book.push(e);return e;},
  status(t,s){if(!t.entry)return;t.entry.status=s;t.entry.notes.push(`${Sim.clockText()} ${s}`);},
  passed(t){if(!t.entry)return;t.entry.notes.push(`${Sim.clockText()} melintas penuh, palang ${Sim.bar>.97?'tertutup':'TIDAK tertutup'}`);if(Sim.bar<=.97)t.entry.status='Melintas, palang terbuka';else if(!/Insiden|Tertahan/.test(t.entry.status))t.entry.status+=' • aman';},
  event(cat,text){if(!Sim.shift)return;Sim.pending.push({cat,text,time:Sim.clockText(),weather:WEATHER[Weather.name].label});this.badge();},
  record(cat){const i=Sim.pending.findIndex(p=>p.cat===cat);
    if(i<0){if(cat!=='lainnya'){Audio3.deny();UI.toast(`Tidak ada "${BOOK_CATS[cat]}" yang belum dicatat.`,'warn');return false;}
      Sim.book.push({kind:'ev',time:Sim.clockText(),cat,name:'Catatan kondisi',notes:[`Cuaca ${WEATHER[Weather.name].label}, palang ${Sim.bar>.97?'tertutup':'terbuka'}, ${Sim.trains.length} kereta di petak jalan.`],status:'Dicatat'});}
    else{const p=Sim.pending.splice(i,1)[0];Sim.book.push({kind:'ev',time:p.time,cat,name:p.text,notes:[`Terjadi ${p.time}, dicatat ${Sim.clockText()}`,`Cuaca saat kejadian: ${p.weather}`,`Lokasi: ${LOC.name}`],status:'Dicatat'});Sim.addScore(4);}
    Audio3.ok();this.badge();this.render();return true;},
  badge(){const b=$('bookBadge');if(!b)return;b.textContent=Sim.pending.length||'';b.hidden=!Sim.pending.length;},
  history(){try{return JSON.parse(localStorage.getItem('pjl-history')||'[]');}catch(e){return[];}},
  save(summary){const h=this.history();h.unshift({when:new Date().toLocaleString('id-ID'),loc:LOC.name,grade:summary.grade,pct:summary.pct,total:summary.total,lines:Sim.book.map(e=>e.kind==='ka'?`${e.time} ${e.name} (${e.no}) J${e.jalur} ${e.status}`:`${e.time} ${BOOK_CATS[e.cat]}: ${e.name}`)});
    try{localStorage.setItem('pjl-history',JSON.stringify(h.slice(0,8)));}catch(e){}},
  render(){const box=$('bookBody');box.textContent='';document.querySelectorAll('#book .tab').forEach(b=>b.classList.toggle('on',b.dataset.tab===this.tab));
    const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
    const item=(head,lines)=>{const d=el('details');d.append(el('summary',head));for(const l of lines)d.append(el('div',l));box.append(d);};
    if(this.tab==='ka'){const l=Sim.book.filter(e=>e.kind==='ka');if(!l.length)box.append(el('p','Belum ada perjalanan tercatat.'));for(const e of[...l].reverse())item(`${e.time}  ${e.name} • ${e.no} • Jalur ${e.jalur} • ${e.status}`,[`Relasi: ${e.route}`,`Arah: ${e.dir}`,`Formasi: ${e.formation}`,...e.notes]);}
    else if(this.tab==='ev'){const l=Sim.book.filter(e=>e.kind==='ev');if(!l.length)box.append(el('p','Belum ada kejadian yang Anda catat.'));for(const e of[...l].reverse())item(`${e.time}  ${BOOK_CATS[e.cat]} — ${e.name}`,e.notes);}
    else if(this.tab==='new'){box.append(el('p',Sim.pending.length?`${Sim.pending.length} kejadian belum dicatat. Pilih jenis yang sesuai:`:'Tidak ada kejadian yang menunggu dicatat.'));
      for(const p of Sim.pending)box.append(el('div',`• ${p.time} ${p.text}`,'pend'));const row=el('div',undefined,'row');for(const[k,v]of Object.entries(BOOK_CATS)){const b=el('button',v,'btn small');b.onclick=()=>this.record(k);row.append(b);}box.append(row);}
    else{const h=this.history();if(!h.length)box.append(el('p','Belum ada riwayat dinas yang selesai.'));for(const s of h)item(`${s.when} • ${s.loc} • Nilai ${s.grade} (${s.pct}) • ${s.total} KA`,s.lines);}}
};
