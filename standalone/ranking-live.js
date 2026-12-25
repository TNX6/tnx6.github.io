// Only the service mode is public. No counters or member identities in this channel.
const siteBudget=(()=>{
  let level=3,expires=0,expiry,connected=false;
  function set(mode){
    if(!mode||![0,1,2,3].includes(mode.level)||!Number.isFinite(mode.expires))return;
    const before=level;
    connected=true;expires=mode.expires;
    level=expires>Date.now()?mode.level:3;
    clearTimeout(expiry);
    if(level!==3)expiry=setTimeout(()=>set({level:3,expires:0}),Math.min(610000,expires-Date.now()+10));
    if(before!==level)document.dispatchEvent(new CustomEvent('tnx-budget',{detail:level}));
  }
  function down(){connected=false;clearTimeout(expiry);level=3;document.dispatchEvent(new CustomEvent('tnx-budget',{detail:3}))}
  return {set,down,get level(){return expires>Date.now()&&connected?level:3},get connected(){return connected}};
})();
const rankStream=(()=>{
  const tables={points:null,watchtime:null};
  let socket,retry,timeout,active=false,errors=0,onChange,onStatus;
  let status={},topic='rankings';
  document.addEventListener('tnx-budget',()=>{if(active&&siteBudget.level===3)notify({})});
  function notify(next){status=next;onStatus?.()}
  function clear(){
    clearTimeout(timeout);clearTimeout(retry);
    const previous=socket;socket=null;
    if(previous)try{
      if(previous.readyState===WebSocket.CONNECTING){
        previous.onmessage=previous.onerror=previous.onclose=null;
        previous.onopen=()=>previous.close(1000);
      }else previous.close(1000);
    }catch{}
  }
  const visible=()=>active&&!document.hidden&&navigator.onLine!==false;
  function resume(){
    clear();
    if(!visible()){notify({});return}
    const open=()=>{
      if(!visible())return;
      let current;
      function lost(){
        if(current&&socket!==current)return;
        clear();siteBudget.down();notify({});
        if(visible())retry=setTimeout(open,Math.min(300000,3500*2**Math.min(errors++,7))+Math.random()*3100);
      }
      try{socket=current=new WebSocket('wss://api.tnx6.xyz/api/site-hub/'+topic)}catch{return lost()}
      timeout=setTimeout(lost,12500);
      const seen=new Set();
      current.onclose=current.onerror=lost;
      current.onmessage=ev=>{
        if(socket!==current||!visible())return;
        clearTimeout(timeout);
        let msg;
        try{msg=JSON.parse(ev.data)}catch{return lost()}
        if(!msg||typeof msg!=='object')return lost();
        const recovered=errors>0;
        const resuming=siteBudget.connected&&siteBudget.level===3&&msg.mode?.level<3;
        errors=0;
        if(msg.mode){
          siteBudget.set(msg.mode);
          if(siteBudget.level===3)notify({});
          else if((recovered||resuming)&&isMember)checkNotices(pendingMarket());
        }
        timeout=setTimeout(lost,siteBudget.level===3?720000:320000);
        if(msg.marketRead&&isMember)acceptMarketRead(msg.marketRead);
        if(msg.recheck&&isMember&&siteBudget.level!==3){
          checkNotices(true);document.dispatchEvent(new Event('tnx-notice-change'));
        }
        if(msg.agenda&&topic==='agenda'&&siteBudget.level!==3)tnxEvents.acceptShared(msg.agenda);
        if(msg.broadcast&&topic==='agenda')tnxEvents.acceptStatus(msg.broadcast,msg.today);
        if(topic==='listings'&&siteBudget.level<3&&(msg.listingsChanged||recovered||resuming))
          document.dispatchEvent(new Event('tnx-listings-change'));
        for(const [key,patch] of [['points','pointsPatch'],['watchtime','watchPatch']]){
          const full=Array.isArray(msg[key]),rows=full?msg[key]:msg[patch];
          if(!rows)continue;
          if(!Array.isArray(rows)||rows.length>12000||(!full&&!seen.has(key)))return lost();
          const table=full?new Map():new Map(tables[key]);
          for(const row of rows){
            if(!Array.isArray(row)||typeof row[0]!=='string'||!/^[a-z0-9_]{1,40}$/.test(row[0])||
               Object.hasOwn(Object.prototype,row[0])||row[0]==='prototype'||!Number.isSafeInteger(row[1])||
               (row[2]!=null&&typeof row[2]!=='string'))return lost();
            table.set(row[0],row);
          }
          if(!table.size)return lost();
          tables[key]=table;
          onChange?.(key,seen.has(key));
          seen.add(key);
        }
        if(typeof msg.pointsOK==='boolean')notify({points:msg.pointsOK&&seen.has('points'),watchtime:msg.watchOK&&seen.has('watchtime')});
      };
    };
    notify({connecting:true});open();
  }
  function stop(){
    active=false;clear();onChange=onStatus=null;status={};
  }
  function start(change,update,channel='rankings'){
    stop();topic=channel;active=true;onChange=change;onStatus=update;errors=0;resume();
  }
  function describe(key){
    if(siteBudget.connected&&siteBudget.level===3)return ['saved','آخر ترتيب محفوظ'];
    if(status[key]&&siteBudget.connected&&siteBudget.level===2)return ['slow','تحديث كل دقيقة'];
    return status[key]?['live','تحديث مباشر']:status.connecting?['loading','جاري الاتصال']:['saved','آخر تحديث محفوظ'];
  }
  document.addEventListener('visibilitychange',()=>{if(active)resume()});
  window.addEventListener('pagehide',clear);
  for(const event of ['offline','online','pageshow'])window.addEventListener(event,()=>{if(active&&!socket)resume();else if(event==='offline'&&active)resume()});
  return {tables,start,stop,describe};
})();

const rankMotion=(()=>{
  const query='.rank-row[data-value],.place[data-value]';
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function capture(box){
    const previous=new Map();
    for(const node of box.querySelectorAll(query)){
      const rect=node.getBoundingClientRect();
      if(rect.bottom<-120||rect.top>innerHeight+120)continue;
      previous.set(node.dataset.value,{rect,leader:node.classList.contains('place'),rank:+node.dataset.rank});
    }
    return previous;
  }
  function move(box,previous,oldRanks){
    const quiet=reduced(),items=[];
    for(const el of box.querySelectorAll(query)){
      const rect=el.getBoundingClientRect();
      if(rect.bottom<-120||rect.top>innerHeight+120)continue;
      const id=el.dataset.value,rank=+el.dataset.rank,before=previous.get(id);
      const delta=(before?.rank||oldRanks.get(id)||rank)-rank;
      if(delta)items.push({el,rect,before,delta});
    }
    for(const {el,rect,before,delta} of items){
      const up=delta>0,leader=el.classList.contains('place');
      const trend=document.createElement('span');
      trend.className='rank-shift';
      trend.setAttribute('aria-label',(up?'صعد ':'تراجع ')+Math.abs(delta));
      trend.innerHTML=`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5"/></svg><bdi dir="ltr">${Math.abs(delta)}</bdi>`;
      el.dataset.movement=up?'up':'down';
      (leader?el:el.querySelector('.rank-number')).append(trend);
      if(!quiet&&typeof el.animate==='function'){
        const similar=before&&before.leader===leader;
        const dx=similar?before.rect.left-rect.left:0;
        const dy=similar?before.rect.top-rect.top:up?22:-22;
        const close=Math.abs(dy)<Math.min(460,innerHeight*.8);
        const from=`translate3d(${dx}px,${close?dy:Math.sign(dy)*32}px,0)`;
        const animation=[{transform:from,opacity:similar&&close?1:.28},{transform:'translate3d(0,0,0)',opacity:1}];
        const targets=leader?el.querySelectorAll('.public-avatar,strong,:scope > bdi'):[el];
        for(const part of targets)part.animate(animation,{duration:610,easing:'cubic-bezier(.22,.78,.22,1)'});
      }
      setTimeout(()=>{trend.remove();delete el.dataset.movement},4600);
    }
  }
  return {capture,move};
})();
