import { createReceiver } from './sfu-decoder.js';
import { icon } from './icons.js';
'use strict';
// A room only carries state and short-lived WebRTC signaling. OBS video comes from the SFU.
function createTnxRealtime(endpoint,notify,diagnostics=null){
 const duration=30000,twitch='https://www.twitch.tv/tnx_6';
 let ws,session=null,job=null,lastPulse=0,seq=0,retry,closed=false,attempt=0;
 const pending=new Map(),played=new Set();
 let device=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
 try{
  const key='tnx6-live:browser:v1',old=localStorage.getItem(key);
  if(/^[a-f0-9]{32}$/.test(old))device=old;
  else localStorage.setItem(key,device)
 }catch{}
 const seen=start=>{try{return played.has(start)||localStorage.getItem('tnx6-live:played:v1')===String(start)}catch{return played.has(start)}};
 const remember=start=>{played.add(start);try{localStorage.setItem('tnx6-live:played:v1',String(start))}catch{}};
 function write(op,start,extra={}){
  if(ws?.readyState!==1)throw Error('offline');
  ws.send(JSON.stringify({op,seq:++seq,start,...extra}));return seq
 }
 function ask(op,start,extra){
  return new Promise((resolve,reject)=>{
   const id=write(op,start,extra);
   const timer=setTimeout(()=>{pending.delete(id);reject(Error('timeout'))},19500);
   pending.set(id,{start,finish(answer){clearTimeout(timer);if(!answer||answer.error)reject(Error(answer?.error||'closed'));else resolve(answer)}})
  })
 }
 function unmount(){
  const j=job;job=null;
  if(!j)return;
  clearTimeout(j.deadline);clearTimeout(j.timeout);clearInterval(j.tick);
  j.decoder?.close();j.dc?.close();j.pc?.close();
  for(const [id,p] of pending)if(p.start===j.start){pending.delete(id);p.finish()}
  if(j.opened){try{write('end',j.start)}catch{}}
 }
 function change(next){
  const previous=session;session=next;
  if(previous?.start!==next?.start){unmount()}
  if(previous?.start!==next?.start||previous?.enabled!==next?.enabled||previous?.title!==next?.title||previous?.game!==next?.game)notify(next)
 }
 function connect(){
  if(closed||document.hidden||ws&&ws.readyState<2)return;
  const s=ws=new WebSocket(endpoint);
  const report=(phase,elapsed=0)=>{if(s===ws&&s.readyState===1&&diagnostics)s.send(JSON.stringify({op:'report',phase,elapsed}))};
  if(diagnostics)s.onopen=()=>diagnostics.connected(report);
  s.onmessage=e=>{
   if(ws!==s)return;
   let p;try{p=JSON.parse(e.data)}catch{return}
   if(diagnostics&&p.op==='check'){diagnostics.stage(p,report);return}
   if(p.op==='state'){
    lastPulse=performance.now();attempt=0;
    if(p.live===true&&Number.isSafeInteger(p.start)&&p.start>0){
     const paid=job&&job.start===p.start&&job.reserved===true;
     change({live:true,start:p.start,startedAt:p.start,enabled:p.enabled===true||!!paid,title:p.title||'',game:p.game||''})
    }else change(null)
   }else if(p.op==='reply'&&pending.has(p.seq)){
    pending.get(p.seq).finish(p.answer);pending.delete(p.seq)
   }
  };
  s.onclose=()=>{
   if(ws!==s)return;
   ws=null;change(null);
   if(diagnostics&&diagnostics.disconnected()){closed=true;return}
   if(!closed&&!document.hidden){clearTimeout(retry);retry=setTimeout(connect,Math.min(30000,1200*2**Math.min(5,attempt++)))}
  };
  s.onerror=()=>s.close()
 }
 function done(j,why){
  if(job!==j)return;
  const {root,hooks}=j;
  unmount();
  if(!root.isConnected)return;
  if(why==='done'){
   root.dataset.phase='done';
   const panel=root.querySelector('.live-window');
   if(!panel)return;
   panel.classList.add('is-finished');
   panel.querySelectorAll('.live-skip,.live-wait,.live-counter,.live-track').forEach(el=>el.remove());
   const link=panel.querySelector('.live-screen');
   link.removeAttribute('href');link.setAttribute('aria-hidden','true');
   panel.insertAdjacentHTML('beforeend','<a class="watch-end" href="'+twitch+'" target="_blank" rel="noopener noreferrer"><span class="continue-symbol">'+icon('brand-twitch')+'</span><strong>انتهت المعاينة</strong><span class="still-live">كمّل على تويتش '+icon('external-link')+'</span></a>')
  }else{root.dataset.phase=why;hooks.gallery()}
  hooks.changed?.()
 }
 function mount(root,hooks){
  unmount();
  const j=job={root,hooks,start:session?.start,first:null,last:0};
  if(!session?.enabled||document.hidden)return done(j,'rest');
  if(seen(j.start))return done(j,'seen');
  if(!window.RTCPeerConnection||!window.VideoDecoder||!window.EncodedVideoChunk)return done(j,'unsupported');
  root.dataset.phase='waiting';
  root.innerHTML='<div class="live-window"><a class="live-screen" target="_blank" rel="noopener noreferrer" href="'+twitch+'" aria-label="تابع البث على تويتش"><canvas width="854" height="480"></canvas></a><div class="live-wait" role="status"><i></i>نجهّز المعاينة</div><button class="live-skip" type="button" aria-label="إنهاء المعاينة">'+icon('x')+'</button><div class="live-counter"><span class="preview-timer" role="timer">00:30</span><i></i><span>معاينة</span></div><div class="live-track"><i></i></div></div>';
  const panel=root.querySelector('.live-window'),counter=root.querySelector('.preview-timer'),track=root.querySelector('.live-track i');
  const ctx=root.querySelector('canvas').getContext('2d',{alpha:false});
  const valid=()=>job===j&&root.isConnected&&session?.start===j.start;
  const fail=()=>{if(valid())done(j,'unavailable')};
  const check=()=>{if(!valid())throw Error('closed')};
  root.querySelector('.live-skip').onclick=()=>{if(valid()){remember(j.start);done(j,'done')}};
  j.timeout=setTimeout(fail,42000);
  function paint(frame){
   try{
    if(!valid())return;
    const now=performance.now();
    if(j.first!==null&&now-j.first>=duration)return done(j,'done');
    ctx.drawImage(frame,0,0,854,480);j.last=now;
    if(j.first===null){
     j.first=now;clearTimeout(j.timeout);remember(j.start);
     panel.classList.add('moving');root.dataset.phase='playing';
     write('first',j.start);diagnostics?.first();
     j.deadline=setTimeout(()=>done(j,'done'),duration);
     j.tick=setInterval(()=>{
      if(!valid())return;
      const t=performance.now(),elapsed=t-j.first;
      if(elapsed>=duration)return done(j,'done');
      if(t-j.last>2450)return fail();
      counter.textContent='00:'+String(Math.ceil((duration-elapsed)/1000)).padStart(2,'0');
      track.style.transform='scaleX('+(1-elapsed/duration)+')'
     },80)
    }
   }catch{fail()}finally{frame.close()}
  }
  async function join(){
   const config={codec:'avc1.42C01F',codedWidth:854,codedHeight:480,optimizeForLatency:true};
   if(!(await VideoDecoder.isConfigSupported(config)).supported)return fail();
   check();j.decoder=createReceiver(config,paint,fail,()=>{});
   j.opened=true;
   const offer=await ask('open',j.start,{device});check();
   if(offer.type!=='offer'||!offer.sdp?.includes('m=application')||/^m=(video|audio)/m.test(offer.sdp))return fail();
   const pc=j.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]});
   pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')fail()};
   await pc.setRemoteDescription(offer);check();
   await pc.setLocalDescription(await pc.createAnswer());check();
   const due=performance.now()+3000;
   while(pc.iceGatheringState!=='complete'&&performance.now()<due){await new Promise(ok=>setTimeout(ok,50));check()}
   await ask('answer',j.start,{sdp:pc.localDescription.sdp});check();
   const limit=performance.now()+11000;
   while(pc.connectionState!=='connected'&&performance.now()<limit){await new Promise(ok=>setTimeout(ok,55));check()}
   if(pc.connectionState!=='connected')return fail();
   const sub=await ask('subscribe',j.start);check();j.reserved=true;
   const ch=j.dc=pc.createDataChannel('obs30',{negotiated:true,id:sub.id,ordered:true});
   ch.binaryType='arraybuffer';
   ch.onmessage=e=>{if(valid())j.decoder.receive(e)};
   ch.onclose=()=>{if(valid()&&(j.first===null||performance.now()-j.first<duration-600))fail()};
   ch.onopen=()=>{if(!valid()||j.ready)return;j.ready=true;try{write('ready',j.start);ch.send('ready')}catch{fail()}};
   if(ch.readyState==='open')ch.onopen()
  }
  join().catch(fail)
 }
 const timer=setInterval(()=>{if(session&&performance.now()-lastPulse>14500){change(null);ws?.close()}},1000);
 function pause(){clearTimeout(retry);const s=ws;ws=null;change(null);s?.close()}
 function resume(){if(!document.hidden)connect();else pause()}
 document.addEventListener('visibilitychange',resume);
 window.addEventListener('pagehide',pause);window.addEventListener('pageshow',resume);
 connect();
 return {mount,unmount,get session(){return session},seen,close(){closed=true;clearInterval(timer);pause();document.removeEventListener('visibilitychange',resume);window.removeEventListener('pagehide',pause);window.removeEventListener('pageshow',resume)}}
}

export { createTnxRealtime };
