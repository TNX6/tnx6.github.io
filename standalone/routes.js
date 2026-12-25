const query=new URLSearchParams(location.search);
const oldRoutes={'profile':'profile-v2','profile-v2':'profile-v2',dashboard:'profile-v2',login:'profile-v2',events:'schedule',leaderboards:'ranking','fan-art':'gallery',items:'items',market:'market',badges:'badges',winners:'winners',links:'links',challenges:'challenges'};
headings.links='روابط تنكس';
headings.challenges='التحديات';
function linksView(){
 return `<div class="wrap page"><div class="links-page">${pageHeading(headings.links)}<div class="action-list">
 ${[['brand-twitch','تويتش',twitchUrl],...social].map(([key,label,url])=>outside(url,icon(key)+label+icon('external-link'))).join('')}
 </div></div></div>`;
}
async function loadChallenges(){
 const box=$('#community-challenges');
 try{
  const r=await fetch('/api/challenges.json',{credentials:'omit',signal:AbortSignal.timeout(9000)});
  if(!r.ok)throw Error();
  const {types}=await r.json();
  if(!box.isConnected)return;
  box.innerHTML=types.map(group=>`<details class="real-panel"><summary>${escapeText(group.type)}</summary>${group.variants.map(v=>{
    const members=(v.users||[]).map(u=>escapeText(u.user||u.userName||'')).join('، ');
    return `<div class="challenge-entry">${v.isBoolean?'':'المطلوب '+readableNumber(nonnegative(v.amount))+' ' }${v.rewardItem?' · '+icon('gift')+' '+escapeText(v.rewardItem):''}<p>${members||'ما فيه مشاركات حتى الآن.'}</p></div>`;
  }).join('')}</details>`).join('')||emptyPanel('ما فيه تحديات حاليًا.');
 }catch{box.innerHTML=emptyPanel('تعذّر عرض التحديات.',true)}
}
const initialPath=location.pathname.split('/')[1];
const oldMember=query.get('user')||query.get('login');
const memberToShow=oldMember&&/^([a-z0-9_]){1,40}$/i.test(oldMember)?oldMember:'';
const initialRoute=memberToShow&&initialPath.startsWith('profile')?'ranking':location.hash.slice(1)||oldRoutes[initialPath]||'home';
if(location.pathname!=='/'||location.search)history.replaceState(null,'',initialRoute==='home'?'/':'/#'+initialRoute);
const currentHash=()=>{try{return decodeURIComponent(location.hash.slice(1))}catch{return 'home'}};
let messageId='',memberLink=memberToShow,sessionPending=true;
const firstIdentity=identify().finally(()=>{sessionPending=false;updateAccount()});
const loadingCard=()=>'<div class="wrap page"><div class="empty" role="status">نحمّل حسابك…</div></div>';
async function navigate(){
 const turn=++revision;
 rankStream.stop();
 let requested=currentHash();
 const selectedArt=artworks.find(a=>a.id===requested);
 const date=scheduleSelection(requested);
 const shortcut=requested;
 if(['market-mine','market-bids','market-bought'].includes(requested)||requested.startsWith('listing-'))requested='market';
 if(requested==='sent'||requested.startsWith('trade-'))requested='trades';
 if(['settings','capacity','chat'].includes(requested))requested='profile-v2';
 if(requested==='events'||date)requested='schedule';
 if(requested==='profile')requested='profile-v2';
 if(selectedArt)requested='gallery';
 messageId=requested.startsWith('mail-')?requested.slice(5):'';
 if(messageId)requested='mail';
 const badgeSlug=requested.startsWith('achievements-')?requested.slice(13):'';
 if(badgeSlug)requested='achievements';
 if(!Object.hasOwn(headings,requested))requested='home';
 if(popup.open)popup.close(); if(artDialog.open)artDialog.close();
 closeMenus();filter='الكل';visibleHero=false;observer.disconnect();stopRoom();showcase.unmount();
 const accountPage=memberPages.includes(requested)||requested==='manage-events';
 const wait=setTimeout(()=>{if(turn===revision)content.innerHTML=loadingCard().replace('حسابك','الصفحة')},190);
 try{await loadPageResources(requested)}
 catch{
   if(turn===revision)content.innerHTML='<div class="wrap page" id="retry-section">'+emptyPanel('تعذّر تحميل الصفحة. تحقّق من الاتصال.',true)+'</div>';
   return;
 }finally{clearTimeout(wait)}
 if(turn!==revision)return;
 if(requested==='market'){await firstIdentity;if(turn!==revision)return}
 if(accountPage){
   if(sessionPending||!session.ready)content.innerHTML=loadingCard();
   await firstIdentity;
   if(turn!==revision)return;
   if(!isMember)requested='profile';
   else if(requested!=='manage-events'&&(!session.ready||Date.now()-session.loaded>30000||requested==='mail')){
    try{await loadAccount()}catch{if(turn===revision)content.innerHTML=emptyPanel('تعذّر عرض الحساب الآن.',true);return}
   }
 }
 if(turn!==revision)return;
 activePage=requested;
 const views={
   home:homeView, schedule:tnxEvents.scheduleView,profile:()=>sessionError?emptyPanel('تعذّر التحقق من الجلسة. حاول مرة ثانية.',true):guestView(),
   'manage-events':()=>'<div class="wrap page event-management" id="event-manager" aria-busy="true">نتحقق من الحساب…</div>',
   gallery:galleryView,items:itemView,ranking:()=>tnxCommunity.view(),badges:()=>tnxCommunity.view(),winners:()=>tnxCommunity.view(),
   links:linksView,challenges:()=>`<div class="wrap page">${pageHeading(headings.challenges)}<div id="community-challenges">نحمّل التحديات…</div></div>`,
   market:()=>tnxCommerce.marketView(),
   more:tnxApp.more,alerts:()=>'<div class="wrap page app-alerts"><h1>التنبيهات</h1><button class="btn primary" data-act="push">تنبيهات البث</button></div>'
 };
 const member=memberPages.includes(requested);
 document.title=headings[requested]+' | TNX6';
 content.innerHTML=member?profileView(requested,messageId):views[requested]();
 updateAccount();
 if(appView)tnxApp.select(requested,memberPages);
 for(const a of $$('#navigation a, #account')){
   if(a.hash==='#'+requested||(a.id==='account'&&(accountPage||member)))a.setAttribute('aria-current','page');
   else a.removeAttribute('aria-current');
 }
 community.classList.toggle('current',!!$('#links a[aria-current]'));
 tnxEvents.mount(requested,isMember,date,(row,status,ready)=>{
   upcoming=row;stream=status;checking=!ready;refreshHero();
 });
 if(requested==='home'){
   refreshHero();observer.observe($('.hero'));
 }
 if(['home','schedule','manage-events'].includes(requested))refreshCalendar();
 if($('#results'))renderResults();
 if(requested==='challenges')loadChallenges();
 if(member&&session.banner?.url){
  try{const image=new URL(session.banner.url,endpoint);if(image.origin===endpoint&&image.pathname.startsWith('/api/')){
    const cover=$('#member-cover');
    const position=v=>Number.isFinite(v)?Math.max(0,Math.min(100,v)):50;
    if(cover){
      cover.style.backgroundImage='linear-gradient(90deg,#101018da,#101018ba),url('+JSON.stringify(image.href)+')';
      cover.style.backgroundSize='cover';
      cover.style.backgroundPosition=position(session.banner.positionX)+'% '+position(session.banner.positionY)+'%';
    }
  }}catch{}
 }
 window.scrollTo(0,0);
 if(typeof tnxCommunity!=='undefined'&&(requested!=='achievements'||session.hasStats))tnxCommunity.mount(requested,memberLink,false,badgeSlug);
 if(requested!=='ranking'){
   if(['home','schedule'].includes(requested))rankStream.start(null,null,'agenda');
   else if(requested==='market')rankStream.start(null,null,'listings');
   else if(isMember)rankStream.start(null,null,'updates');
   else firstIdentity.then(()=>{if(isMember&&turn===revision)rankStream.start(null,null,'updates')});
 }
 memberLink='';
 if(requested==='profile-v2'){
   if(session.available)tnxInventory.update();
   if(shortcut==='settings')settings();
   if(shortcut==='capacity')capacityDialog();
 }
 if(typeof tnxCommerce!=='undefined')tnxCommerce.mount(requested,shortcut);
 const target=$('#cx-panel')||$('[data-pack]');
 if(target){
   const bar=document.createElement('div');
   bar.className='budget-refresh';
   bar.hidden=true;
   bar.innerHTML='<span>التحديث التلقائي متوقف</span><button type="button" class="text-link" data-act="manual-refresh">تحديث الآن</button>';
   target.before(bar);
   setTimeout(()=>{if(turn===revision)showBudgetRefresh()},1300);
 }
 if(selectedArt)viewer.open(displayedArt,selectedArt);
}
function showBudgetRefresh(){
 const el=$('.budget-refresh');
 if(el)el.hidden=siteBudget.level!==3;
}
document.addEventListener('tnx-budget',showBudgetRefresh);
function settings(){
 modal(`<h2 id="dialog-title">إعدادات الحساب</h2>
 <div class="action-list">
  <button data-act="push">${icon('bell')}تنبيهات البث</button>
  <button data-orders>${icon('list-details')}طلباتي</button>
  <button data-act="capacity">${icon('mail')}سعة البريد</button>
  <button data-act="banner">${icon('photo')}تغيير البنر</button>
  <button class="sign-out" data-act="logout">${icon('logout')}تسجيل الخروج</button>
 </div>`,'account-settings');
}
let changing=false;
async function capacityDialog(){
 if(!isMember||changing)return;
 modal('<h2 id="dialog-title">تطوير البريد</h2><p>نتحقّق من سعة البريد…</p>','capacity-dialog');
 const first=$('#dialog-title');
 try{
   const data=await accountAPI('/api/me/mailbox/upgrade-info');
   if(!first.isConnected||!popup.open)return;
   const {capacity,used,maxCapacity,nextCapacity,cost}=data;
   if(!Number.isSafeInteger(capacity)||!Number.isSafeInteger(used)||capacity<5||!Number.isSafeInteger(maxCapacity))throw Error();
   const can=data.canUpgrade&&nextCapacity===capacity+5&&Number.isSafeInteger(cost)&&cost>0&&!data.activeRequest&&nextCapacity<=maxCapacity;
   const reason=data.activeRequest?'طلب التطوير قيد المعالجة.':capacity>=maxCapacity?'وصلت لأعلى سعة.':!can?'التطوير غير متاح حاليًا.':session.points==null?'تعذّر التحقق من الرصيد.':session.points<cost?'رصيدك ما يكفي للتطوير.':'';
   modal(`<div class="dialog-symbol">${icon('mail')}</div><h2 id="dialog-title">تطوير البريد</h2>
   <p>المستخدم ${used} من ${capacity} رسالة</p>
   ${can?`<div class="upgrade"><div>سعتك الحالية<b>${capacity}</b></div>${icon('chevron-left')}<div>بعد التطوير<b>${nextCapacity}</b></div></div><p>التكلفة <b>${readableNumber(cost)} نقطة</b></p>`:''}
   ${reason?`<p role="status">${reason}</p>`:'<button class="btn primary full" id="confirm-upgrade">تأكيد التطوير</button>'}
   <button class="text-link" data-action="close">إغلاق</button>`,'capacity-dialog center');
   const confirm=$('#confirm-upgrade');
   if(confirm)confirm.onclick=()=>transaction(confirm,'/api/site-hub/mailbox',{targetCapacity:nextCapacity,cost},'تم تطوير بريدك إلى '+nextCapacity+' رسالة.');
 }catch{if(first.isConnected&&popup.open)modal('<h2 id="dialog-title">سعة البريد</h2><p>تعذّر تأكيد السعة والتكلفة.</p><button class="btn secondary full" data-act="capacity">إعادة المحاولة</button>','center')}
}
async function notifications(){
 await firstIdentity;
 if(!isMember)return openBell();
 if(notificationLoading)return;
 const user=session.account.id,button=$('#notification-bell'),turn=revision;
 notificationLoading=true;button.setAttribute('aria-busy','true');
 try{
   await loadSection('account');
   if(user!==session.account?.id||turn!==revision)return;
   const [mail,activity]=await Promise.allSettled([accountAPI('/api/me/mailbox'),tnxCommerce.loadNotices()]);
   if(user!==session.account?.id||turn!==revision)return;
   const ok=mail.status==='fulfilled'&&Array.isArray(mail.value?.messages);
   if(ok){
     session.box=mail.value;session.mail=mail.value.messages;
     session.unread=session.mail.filter(m=>!m.read).length;
   }
   const complete=ok&&activity.status==='fulfilled'&&activity.value===true;
   updateAccount();
   const items=ok?session.mail.filter(m=>!m.read||giftPending(m)).slice(0,8):[];
   const links=tnxCommerce.notices()+items.map(m=>`<a href="${messageLink(m)}">${icon(giftPending(m)?'gift':'mail')}${mailTitle(m)} · ${escapeText(m.itemName||String(m.message||'رسالة').slice(0,35))}</a>`).join('');
   modal(`<h2 id="dialog-title"><span id="inbox-title">${icon('bell')} الإشعارات</span></h2><div class="action-list inbox-list">${links||(!complete?'':'<p>ما عندك إشعارات جديدة.</p>')}
   ${complete?'':'<button data-act="retry-bell">تعذّر تحديث بعض الإشعارات · إعادة المحاولة</button>'}
   </div><div class="inbox-foot"><a href="#mail">${icon('mail')}البريد</a><button data-act="push">${icon('broadcast')}تنبيهات البث</button></div>`,'account-settings inbox-dialog');
   button.setAttribute('aria-expanded','true');
   if(complete&&!document.hidden)tnxCommerce.markRead();
 }catch{inform('تعذّر فتح الإشعارات. حاول مرة ثانية.')}
 finally{notificationLoading=false;button.removeAttribute('aria-busy')}
}
popup.addEventListener('close',()=>$('#notification-bell').setAttribute('aria-expanded','false'));
let notificationLoading=false;
async function openBell(){
 if(popup.open)popup.close();
 try{
  const {setupBell}=await import('/tnx/notify.js'+assetVersion);
  if(document.querySelector('dialog.tnx-push[open]'))return;
  const button=document.createElement('button');
  const destroy=setupBell(button);
  document.querySelector('dialog.tnx-push').addEventListener('close',destroy,{once:true});
  button.click();
 }catch{inform('تعذّر فتح تنبيهات البث.')}
}
function install(){
 modal(`<div class="dialog-symbol">${icon('device-mobile')}</div><h2 id="dialog-title">أضف تطبيق TNX6</h2>
   <p>على الآيفون افتح الموقع في سفاري، اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية».</p><p>على أندرويد افتح قائمة المتصفح واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</p>
   <button class="btn primary full" data-action="close">تم</button>`,'center')
}
async function transaction(button,path,body,success){
 if(changing||!isMember||!network.requireOnline())return;
 changing=button.disabled=true;
 let note='';
 try{
  const result=await writeAccount(path,body);
  note=success||(result.status==='completed'?'تمت العملية.':'استلمنا طلبك. راجع الحساب قبل إعادة المحاولة.');
 }catch(e){
  note=e.reason==='insufficient_points'?'رصيدك ما يكفي.':e.reason==='refresh_required'?'بيانات حسابك تغيّرت. راجعها قبل التأكيد.':'تعذّر تأكيد النتيجة. راجع حسابك قبل إعادة المحاولة.';
 }finally{
  changing=false;button.disabled=false;
  if(button.isConnected&&popup.open)popup.close();
  session.loaded=0;
  if(memberPages.includes(activePage))await navigate();
  inform(note);
 }
}
function composeOperation(key,gift){
 const it=catalog.find(c=>c.itemKey===key),stock=session.items.find(c=>c.itemKey===key);
 if(!it||!stock?.availableQuantity||!(gift?it.canGift:it.canSell)||!isMember)return;
 const title=gift?'إرسال هدية':'بيع مباشر';
 modal(`<h2 id="dialog-title">${title}</h2><form id="item-form" class="real-form">
  <img class="focus-item" src="assets/items/item-${it.art}.webp" alt=""><h3>${escapeText(it.name)}</h3>
  ${gift?'<label>اسم حساب تويتش للمستلم<input required pattern="[A-Za-z0-9_]{1,25}" dir="ltr" name="login" maxlength="25" autocomplete="off"></label>':''}
  <label>الكمية المتاحة ${stock.availableQuantity}<input required type="number" name="qty" min="1" max="${stock.availableQuantity}" value="1" step="1" inputmode="numeric"></label>
  ${gift?'<label>رسالة اختيارية<input name="note" maxlength="100"></label>':''}
  <button class="btn primary full">مراجعة</button></form>`,'center');
 $('#item-form').onsubmit=e=>{
  e.preventDefault();const data=new FormData(e.currentTarget),quantity=Number(data.get('qty'));
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>stock.availableQuantity)return;
  const details=gift?'إلى <bdi dir="ltr">@'+escapeText(data.get('login'))+'</bdi>':'مقابل '+readableNumber(quantity*it.sellPrice)+' نقطة';
  const order={quantity,itemName:stock.name};
  if(gift)Object.assign(order,{recipientLogin:data.get('login'),message:String(data.get('note')||'')});
  modal(`<h2 id="dialog-title">${title}</h2><p>${escapeText(it.name)} × ${quantity} ${details}</p><p>تنفّذ العملية على حسابك الفعلي.</p>
  <button class="btn primary full" id="send-item">${gift?'تأكيد الإهداء':'تأكيد البيع'}</button><button class="text-link" data-action="close">رجوع</button>`,'center');
  $('#send-item').onclick=e=>transaction(e.currentTarget,'/api/me/inventory/'+(gift?'gift':'sell'),order);
 };
}
function bannerForm(){
 modal(`<h2 id="dialog-title">تغيير البنر</h2><form id="banner-form" class="real-form"><label>اختر صورة للبروفايل<input type="file" name="banner" required accept="image/png,image/jpeg,image/webp"></label><img hidden id="banner-view" style="width:100%;border-radius:14px;max-height:220px;object-fit:cover" alt="معاينة البنر"><label>موضع الصورة<input name="positionY" value="50" type="range" min="0" max="100"></label><input type="hidden" name="positionX" value="50"><button class="btn primary">حفظ البنر</button></form>`,'account-settings');
 const form=$('#banner-form'),img=$('#banner-view');
 let local;
 const reset=()=>{if(local)URL.revokeObjectURL(local)};
 popup.addEventListener('close',reset,{once:true});
 form.elements.banner.onchange=()=>{reset();const file=form.elements.banner.files[0];if(file){img.src=local=URL.createObjectURL(file);img.hidden=false}};
 form.elements.positionY.oninput=e=>img.style.objectPosition='50% '+e.target.value+'%';
 form.onsubmit=async e=>{
  e.preventDefault();const button=form.querySelector('button');if(button.disabled)return;
  button.disabled=true;
  try{await accountAPI('/api/me/profile/banner',{method:'POST',body:new FormData(form)});session.loaded=0;reset();popup.close();location.hash='profile-v2';await navigate();inform('تحدّث البنر.')}
  catch{inform('تعذّر حفظ البنر. راجع حجم الصورة وصيغتها.');button.disabled=false}
 };
}
function confirmGift(action){
 const m=session.mail.find(m=>String(m.id)===messageId);
 if(!m||!giftPending(m)||!['accept','reject'].includes(action))return;
 const label=action==='accept'?'قبول الهدية':'رفض الهدية';
 modal(`<h2 id="dialog-title">${label}</h2><p>هدية من ${mailTitle(m)}</p><button id="confirm-gift" class="btn primary full">تأكيد ${label}</button><button data-action="close" class="text-link">رجوع</button>`,'center');
 $('#confirm-gift').onclick=e=>transaction(e.currentTarget,'/api/me/mailbox/gift-action',{messageId:m.id,action});
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act],#notification-bell,#app-install');
 if(!b)return;
 if(b.id==='notification-bell'||b.dataset.act==='retry-bell')return notifications();
 if(b.id==='app-install'){e.preventDefault();return install()}
 const a=b.dataset.act;
 if(a==='push')return openBell();
 if(a==='reload'){if(!network.requireOnline())return;if($('#retry-section'))return navigate();return location.reload()}
 if(a==='manual-refresh'){
   b.disabled=true;
   try{session.loaded=0;await navigate()}finally{b.disabled=false}
   return;
 }
 if(!isMember)return;
 if(a==='prefs')settings();
 if(a==='capacity')capacityDialog();
 if(a==='gift')composeOperation(b.dataset.key,true);
 if(a==='gift-action')confirmGift(b.dataset.mode);
 if(a==='banner')bannerForm();
 if(a==='logout'&&network.requireOnline()){
  b.disabled=true;try{
    const r=await fetch(endpoint+'/auth/logout',{method:'POST',credentials:'include',redirect:'manual'});
    if(r.ok||r.type==='opaqueredirect')location.replace('/');else throw Error();
  }catch{b.disabled=false;inform('تعذّر تسجيل الخروج. حاول مرة ثانية.')}
 }
});
window.addEventListener('hashchange',navigate);
document.addEventListener('click',event=>{
 const link=event.target.closest('#popup a[href^="#"]');
 if(link&&link.hash===location.hash){
   event.preventDefault();popup.close();navigate();
 }
});
window.addEventListener('pageshow',e=>{if(e.persisted){if(memberPages.includes(activePage)||activePage==='manage-events')location.reload();else identify().then(updateAccount)}});
document.addEventListener('visibilitychange',()=>{syncPlayer();if(!document.hidden&&['home','schedule','manage-events'].includes(activePage))refreshCalendar()});
setInterval(()=>{if(['home','schedule','manage-events'].includes(activePage)&&Date.now()-refreshTime>1800000)refreshCalendar()},60000);
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
if(appView)tnxApp.mount();else $('.footer-inner').insertAdjacentHTML('beforeend',socialLinks());
navigate();
