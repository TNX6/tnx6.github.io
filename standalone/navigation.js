// Classic chunks share the existing app scope. Preserve one listener set per chunk,
// even if two navigations or the bell race to request the same file.
const supplements=new Map(),assetVersion=new URL(document.currentScript.src).search;
function loadSection(group){
 return Promise.all(pageAssets[group].map(type=>{
   const file='/tnx/section-'+group+'.'+type+assetVersion;
   if(!supplements.has(file)){
     const task=new Promise((resolve,reject)=>{
       const tag=document.createElement(type==='js'?'script':'link');
       if(type==='js')tag.src=file;
       else{tag.rel='stylesheet';tag.href=file}
       tag.onload=()=>resolve();
       tag.onerror=()=>{
         supplements.delete(file);tag.remove();reject(Error('page resources unavailable'));
       };
       document.head.appendChild(tag);
     });
     supplements.set(file,task);
   }
   return supplements.get(file);
 }));
}
const hubPages=['ranking','winners','badges','achievements'];
function loadPageResources(page){
 const groups=[];
 if(hubPages.includes(page))groups.push('community');
 if(memberPages.includes(page)||page==='market')groups.push('account');
 const style={'profile-v2':'inventory',crafting:'workbench',trades:'trades',mail:'mail',streak:'streak'}[page];
 if(style)groups.push(style);
 return Promise.all(groups.map(loadSection));
}
const network=(()=>{
 const bar=$('#connection');
 let state='',dismiss,retry,running=false,attempt=0,cycle=0;
 const view={
   offline:['world','انقطع الاتصال','بنحدّث بياناتك تلقائيًا إذا رجع الإنترنت.'],
   checking:['refresh','رجع الاتصال','نحدّث بياناتك…'],
   waiting:['info-circle','تعذّر تحديث البيانات','بنعيد المحاولة تلقائيًا.'],
   restored:['circle-check','رجع الاتصال','تحدّثت بياناتك.']
 };
 function place(){
   const host=document.querySelector('dialog[open]')||document.body;
   if(bar.parentNode!==host)host.appendChild(bar);
 }
 function show(next){
  clearTimeout(dismiss);state=next;
  document.body.classList.toggle('disconnected',!!state&&state!=='restored');
  if(!state){bar.hidden=true;document.body.appendChild(bar);return}
  const [symbol,title,description]=view[next];
  bar.dataset.mode=next;bar.hidden=false;
  bar.innerHTML=icon(symbol)+'<span><strong>'+title+'</strong><small>'+description+'</small></span>'+
    (next==='waiting'?'<button class="text-link" data-reconnect>تحديث</button>':'');
  place();
  if(next==='restored')dismiss=setTimeout(()=>show(''),3200);
 }
 function offline(){
  ++cycle;clearTimeout(retry);attempt=0;
  if(state!=='offline')show('offline');
  stopRoom();
 }
 function waiting(){
  if(navigator.onLine===false)return offline();
  if(state==='waiting'||running)return;
  show('waiting');schedule();
 }
 function schedule(){
  clearTimeout(retry);
  if(attempt<4)retry=setTimeout(restore,[2500,6500,16000,45000][attempt++]);
  else if(state==='waiting')bar.querySelector('small').textContent='تحقّق من الإنترنت واضغط تحديث.';
 }
 function requireOnline(){
  if(navigator.onLine===false)offline();
  if(state&&state!=='restored'){place();return false}
  return true;
 }
 async function restore(){
  clearTimeout(retry);
  if(navigator.onLine===false)return offline();
  if(document.hidden||running)return;
  const at=++cycle;
  running=true;show('checking');
  try{
   const current=await accountAPI('/api/me').catch(err=>{if(err.status===401)return {authenticated:false};throw err});
   if(at!==cycle)return;
   const who=current.authenticated?String(current.user?.twitchId):'';
   if(who!==(session.account?.id||'')){location.reload();return}
   const turn=revision;
   sessionError=false;session.loaded=0;refreshTime=0;
   if(isMember)await checkNotices(true);
   if(at!==cycle)return;
   const inbox=$('#inbox-title');
   if(turn===revision){
     if($('#retry-section')){
       await navigate();
       if($('#retry-section'))throw Error('page resources unavailable');
     }else if(activePage==='home'||activePage==='schedule'){
       await Promise.all([tnxEvents.reconnect(),refreshCalendar()]);syncPlayer();
     }else if(typeof tnxCommerce!=='undefined'&&['profile-v2','market','crafting','trades'].includes(activePage)){
       await tnxCommerce.reconnect();
     }else if(activePage==='gallery'&&artDialog.open)await tnxGalleryLikes.reconnect();
     else if(!popup.open&&!artDialog.open&&!document.querySelector('form:focus-within'))await navigate();
   }
   if(at!==cycle)return;
   attempt=0;show('restored');
   if(inbox?.isConnected&&popup.open&&turn===revision)await notifications();
  }catch{
    if(at===cycle){show('waiting');schedule()}
  }finally{
   running=false;
   if(cycle!==at&&navigator.onLine&&!document.hidden&&state==='offline')retry=setTimeout(restore,150);
  }
 }
 bar.addEventListener('click',e=>{if(e.target.closest('[data-reconnect]')){attempt=0;restore()}});
 // Preserve drafts and confirmation state. Reconnect only GETs, never submits a form.
 document.addEventListener('submit',e=>{
   if(e.target.matches('#cx-f,#banner-form,#item-form')&&!requireOnline()){
     e.preventDefault();e.stopImmediatePropagation();
   }
 },true);
 window.addEventListener('offline',offline);
 window.addEventListener('online',restore);
 document.addEventListener('visibilitychange',()=>{
   if(!document.hidden&&['offline','waiting'].includes(state)&&navigator.onLine)restore();
 });
 document.addEventListener('close',()=>{if(state)place()},true);
 new MutationObserver(()=>{if(state)place()}).observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']});
 if(navigator.onLine===false)offline();
 return {waiting,requireOnline,get paused(){return state!==''&&state!=='restored'}};
})();

// One push subscription per device. Calendar rows are entry points to the same setting.
const liveBell=(()=>{
 let enabled=false;
 const title=()=>enabled?'تنبيهات البث مفعّلة على هذا الجهاز':'تنبيهات البث على تويتش';
 const captions={home:['نبّهني','الجرس مفعّل'],cover:['تنبيهات البث','التنبيهات مفعّلة'],settings:['تنبيهات البث','تنبيهات البث مفعّلة']};
 const caption=place=>captions[place]?.[Number(enabled)]||'';
 const label=(place,target)=> (place==='home'?caption(place)+' · ': '')+title()+(target?' · '+target:'');
 const content=place=>icon(enabled?'bell-ringing':'bell')+caption(place);
 function button(place,style='',target='',date='',key=''){
  const attrs=place==='settings'?'data-act="push"':
    `data-agenda="remind" data-date="${escapeText(date)}" data-key="${escapeText(key)}" data-appointment="${escapeText(target)}"`;
  return `<button type="button" class="${style}${enabled?' bell-on':''}" data-live-bell="${place}" ${attrs}
    title="${title()}" aria-label="${escapeText(label(place,target))}" aria-haspopup="dialog">${content(place)}</button>`;
 }
 function header(){
  const bell=$('#notification-bell');
  // For members this is the inbox. Its unread count is independent of push.
  const lit=!isMember&&enabled;
  const symbol=lit?'bell-ringing':'bell';
  bell.classList.toggle('has-reminders',lit);
  if(bell.dataset.icon!==symbol){
    bell.dataset.icon=symbol;
    bell.innerHTML=icon(symbol);
  }
  if(!isMember)bell.setAttribute('aria-label',title());
 }
 function changed(next){
  if(next===enabled)return;
  enabled=next;
  header();
  for(const el of $$('[data-live-bell]')){
    el.classList.toggle('bell-on',enabled);
    el.title=title();
    el.setAttribute('aria-label',label(el.dataset.liveBell,el.dataset.appointment));
    el.innerHTML=content(el.dataset.liveBell);
  }
 }
 function restore(){
  if(document.hidden)return;
  if(window.Notification?.permission!=='granted'&&!enabled&&!$('dialog.tnx-push[open]'))return;
  import('/tnx/notify.js'+assetVersion).then(m=>m.refreshBell(changed)).catch(()=>{});
 }
 document.addEventListener('visibilitychange',restore);
 window.addEventListener('pageshow',e=>{if(e.persisted)restore()});
 window.addEventListener('focus',restore);
 restore();
 return {button,header,changed};
})();

// Upgrade only an already subscribed TNX6 worker. Never prompt on page load.
if(navigator.serviceWorker&&window.Notification?.permission==='granted'){
 navigator.serviceWorker.getRegistration('/').then(reg=>{
  const active=reg?.active?.scriptURL;
  if(active&&new URL(active).pathname==='/tnx6-sw.js'&&new URL(active).search!=='?v=1225d')
    return navigator.serviceWorker.register('/tnx6-sw.js?v=1225d',{scope:'/',updateViaCache:'none'});
 }).catch(()=>{});
}

// A live alert always lands at the player, including an already-open homepage.
navigator.serviceWorker?.addEventListener('message',event=>{
 if(event.data?.type!=='tnx-live-home')return;
 for(const dialog of $$('dialog[open]'))dialog.close();
 if(currentHash()!=='home')location.hash='home';
 else if(activePage==='home'){
  closeMenus();window.scrollTo(0,0);tnxEvents.reconnect().catch(()=>{});syncPlayer();
 }
});
