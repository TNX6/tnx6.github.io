// Account state is in memory for the current Twitch session only.
const endpoint='https://api.tnx6.xyz';
const session={account:null,items:[],mail:[],badges:[],ready:false,hasStats:false};
const nonnegative=v=>Number.isSafeInteger(+v)&&+v>=0?+v:0;
function picture(value){
 if(typeof value!=='string'||!value||value.length>620)return '';
 try{const u=new URL(value);return u.origin==='https://static-cdn.jtvnw.net'&&/^\/(jtv_user_pictures|user-default-pictures)\/[\w./%-]+$/.test(u.pathname)?u.href:''}catch{return ''}
}
async function accountAPI(path,options={}){
 if(options.method==='POST'&&!network.requireOnline())throw Object.assign(Error('offline'),{reason:'OFFLINE',status:409});
 const r=await fetch(endpoint+path,{credentials:'include',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(11000),...options})
  .catch(err=>{network.waiting();throw err});
 const data=await r.json().catch(()=>null);
 if(!r.ok||data?.ok!==true)throw Object.assign(new Error('request unavailable'),{status:r.status,reason:data?.code||data?.error});
 return data;
}
const writeAccount=(path,payload)=>accountAPI(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
let sessionError=false, profileQuery=null, accountAttempt=0, profileAttempt=0;
async function identify(){
 const attempt=++accountAttempt;
 let user=null,failed=false;
 try{const data=await accountAPI('/api/me');if(data.authenticated&&/^[1-9]\d{0,19}$/.test(data.user?.twitchId))user=data.user}
 catch(e){failed=e.status!==401}
 if(attempt!==accountAttempt)return;
 sessionError=failed;
 if(!user||user.twitchId!==session.account?.id){
   ++profileAttempt;profileQuery=null;
   session.unread=0;session.notice=null;session.indicatorAt=0;session.marketRead=0;
   Object.assign(session,{ready:false,liveBag:false,account:null,items:[],mail:[],badges:[],hasStats:false,points:null,streak:{count:null},box:null,available:false});
 }
 isMember=!!user;
 if(!user)return;
 session.account={id:String(user.twitchId),handle:String(user.login||'').toLowerCase(),displayName:String(user.displayName||user.login),image:picture(user.profileImageUrl)};
 session.account.initial=Array.from(session.account.displayName)[0]||'؟';
 checkNotices(true);
}
let noticeCheck,repeatNotice=false;
function acceptMarketRead(value){
 if(!isMember||!Number.isSafeInteger(value)||value<=(session.marketRead||0))return;
 session.marketRead=value;
 for(const row of $$('.market-alert[data-through]')){
  if(Number(row.dataset.through)<=value)row.querySelector('.read-indicator').textContent='مقروء';
 }
 updateAccount();
}
function pendingMarket(){
 const v=session.notice;
 return !!(isMember&&v&&(v.trade||v.bid||v.latest>(session.marketRead||0)));
}
async function checkNotices(force=false){
 if(!isMember||document.hidden||!session.account)return;
 if(!force&&Date.now()-(session.indicatorAt||0)<45000)return;
 if(noticeCheck){repeatNotice=true;return noticeCheck}
 const user=session.account.id,version=accountAttempt;
 noticeCheck=(async()=>{
   const result=await accountAPI('/api/site-hub/notices');
   if(version!==accountAttempt||user!==session.account?.id||result.who!==user||!result.notice)return;
   session.indicatorAt=Date.now();session.notice=result.notice;
   acceptMarketRead(result.through);
   session.unread=nonnegative(result.notice.unread);
   updateAccount();
 })().catch(()=>{}).finally(()=>{
   noticeCheck=null;
   if(repeatNotice){repeatNotice=false;setTimeout(()=>checkNotices(true),650)}
 });
 return noticeCheck;
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&isMember&&navigator.onLine&&!network.paused&&siteBudget.level<3)checkNotices(pendingMarket());
});
function avatarPicture(){const a=session.account;return a.image?`<img src="${escapeText(a.image)}" alt="">`:escapeText(a.initial)}
function avatarHTML(classes){return `<span class="${classes}" aria-hidden="true">${avatarPicture()}</span>`}
async function loadAccount(force=false){
 if(profileQuery&&!force)return profileQuery;
 const attempt=++profileAttempt;
 const account=session.account;
 if(!account)return;
 const read=async key=>{
  const r=await accountAPI('/api/profile/'+key+'?twitchId='+encodeURIComponent(account.id));
  if(String(r.user?.twitchId||'')!==account.id)throw Error('profile mismatch');
  return r;
 };
 const result=Promise.allSettled([read('inventory'),read('stats'),read('economy'),accountAPI('/api/me/mailbox'),directory(),tnxCommerce.get('/me')]).then(values=>{
  if(!session.account||account.id!==session.account.id||attempt!==profileAttempt)return;
  const [bag,summary,economy,mail,community,snapshot]=values.map(v=>v.value);
  const stats=summary?.stats,person=community?.members?.[account.handle],list=Array.isArray(snapshot?.items)?snapshot.items:bag?.items;
  session.liveBag=Array.isArray(snapshot?.items);
  const points=snapshot?.points??economy?.economy?.points??stats?.points;
  session.points=points!=null&&Number.isSafeInteger(+points)?+points:null;
  session.box=mail;session.mail=Array.isArray(mail?.messages)?mail.messages:[];
  if(mail)session.unread=session.mail.filter(m=>!m.read).length;
  session.badges=person?.earned??[];
  session.badgeStats={attendance:stats?.checkins,quiz:person?.metrics?.[2]??undefined};
  const minutes=nonnegative(person?.minutes);
  session.watchHours=community?readableNumber(Math.floor(minutes/60)):'—';
  session.hasStats=!!(stats&&community);
  const streakXp=nonnegative(stats?.streakXp);
  session.streak={count:Number.isSafeInteger(stats?.streakCount)?stats.streakCount:null,earnedXp:stats?.streakXp!=null?streakXp:null,highest:Math.floor(streakXp/500)};
  const badgeXP=session.badges.reduce((sum,name)=>sum+nonnegative(window.TNX_BADGE_PROGRESSION?.badgeProgression({name})?.xp),0);
  let xp=minutes*50+nonnegative(stats?.checkins)*500+badgeXP+streakXp+nonnegative(stats?.reputationXp);
  const required=n=>Math.floor(10000*Math.pow(n,1.17)+n*2500);
  let level=1;
  while(level<250&&xp>=required(level)){xp-=required(level);level++}
  session.progression={level,currentLevelXp:xp,nextLevelXp:required(level)};
  if(snapshot?.progression?.nextLevelXp)session.progression=snapshot.progression;
  session.available=Array.isArray(list);
  session.items=(list||[]).map(it=>{
    const entry=catalog.find(c=>c.itemKey===it.itemKey)||catalog.find(c=>c.name===(it.name||it.itemName));
    const held=nonnegative(it.reservedQuantity),total=nonnegative(it.totalQuantity??it.quantity);
    return {itemKey:entry?.itemKey||'',name:String(it.name||it.itemName||entry?.name||'غرض'),totalQuantity:total,reservedQuantity:held,
      availableQuantity:Math.min(Math.max(0,total-held),nonnegative(it.availableQuantity??(total-held))),canGift:bag?.items?.find(x=>x.itemKey===it.itemKey)?.canGift??it.canGift,canSell:it.canSell,sellPrice:it.sellPrice,canTrade:it.canTrade,canUse:it.canUse};
  }).filter(i=>i.totalQuantity);
  session.banner=economy?.user?.customBanner??bag?.user?.customBanner;
  session.ready=true;
  session.loaded=Date.now();
 }).finally(()=>{if(profileQuery===result)profileQuery=null});
 profileQuery=result;return result;
}
function emptyPanel(text,retry=false){
 return `<div class="empty" role="status">${escapeText(text)} ${retry?'<button class="text-link" data-act="reload">إعادة المحاولة</button>':''}</div>`
}
function giftPending(m){
 return !m.claimed&&!m.rejected&&!m.refunded&&['pending','waiting'].includes(String(m.giftStatus).toLowerCase())&&(m.itemName||Number(m.amount)>0);
}
const mailTitle=m=>escapeText(m.fromDisplayName||m.fromUserName||'TNX6');
const messageLink=m=>'#mail-'+encodeURIComponent(m.id);
function mailboxContents(id){
 const box=session.box;
 if(!box)return emptyPanel('تعذّر تحميل بريدك الآن.',true);
 const capacity=nonnegative(box.capacity),used=nonnegative(box.capacityUsed??box.used);
 const row=session.mail.find(m=>String(m.id)===id);
 if(id){
  if(!row)return '<a href="#mail" class="text-link">العودة للبريد</a>'+emptyPanel('الرسالة غير متاحة.');
  const gift=row.itemName?String(row.itemName)+' × '+nonnegative(row.itemAmount):row.amount?readableNumber(nonnegative(row.amount))+' نقطة':'';
  return `<article class="real-panel"><a class="text-link" href="#mail">${icon('chevron-right')} البريد</a>
   <h2>${mailTitle(row)}</h2><p class="mail-text" dir="auto">${escapeText(row.message||'')}</p>
   ${gift?'<strong>'+escapeText(gift)+'</strong>':''}
   ${giftPending(row)?`<div class="actions"><button class="btn primary" data-act="gift-action" data-mode="accept">قبول الهدية</button><button class="btn secondary" data-act="gift-action" data-mode="reject">رفض</button></div>`:row.claimed?'<p>تم استلام الهدية</p>':row.rejected?'<p>رُفضت الهدية</p>':row.refunded?'<p>رجعت الهدية للمرسل</p>':''}</article>`;
 }
 return `<section class="real-panel"><div class="section-row"><h2>بريدي</h2>${capacity?`<button class="text-link" data-act="capacity">${icon('mail')} ${used} من ${capacity} · سعة البريد</button>`:''}</div>
 ${session.mail.map(m=>`<a class="message" href="${messageLink(m)}">${icon(giftPending(m)?'gift':m.read?'mail-opened':'mail')}<span><strong>${mailTitle(m)}</strong>
 <small dir="auto">${escapeText(m.itemName||m.message||'رسالة')}</small></span>${icon('chevron-left')}</a>`).join('')||emptyPanel(capacity?'بريدك فاضي حاليًا.':'ما عندك بريد مفعّل حاليًا.')}</section>`;
}
function profileContent(tab,id){
 if(tab==='mail')return mailboxContents(id);
 if(tab==='trades'||tab==='crafting')return tnxCommerce.panel();
 if(tab==='achievements')return session.hasStats?'<div id="personal-badges" aria-live="polite"></div>':emptyPanel('تعذّر تحميل البادجات.',true);
 if(tab==='streak')return session.hasStats?streakView():emptyPanel('تعذّر تحميل الستريك.',true);
 if(!session.available)return emptyPanel('تعذّر تحميل محتويات الحقيبة.',true);
 return tnxInventory.view()+session.items.filter(i=>!i.itemKey).map(i=>`<p class="message">${escapeText(i.name)} × ${i.totalQuantity}</p>`).join('');
}
function openItem(key){
 const item=catalog.find(c=>c.itemKey===key);if(!item)return;
 if(activePage==='profile-v2'){tnxInventory.pick(key);return}
 modal(`<img class="focus-item" src="assets/items/item-${item.art}.webp" alt="">
   <h2 id="dialog-title">${escapeText(item.name)}</h2><p>${escapeText(item.description)}</p>
   ${item.canSell?`<p>بيع الحبة · ${readableNumber(item.sellPrice)} نقطة</p>`:''}
   <a href="#profile-v2" class="btn primary full">${icon('backpack')}حقيبتي</a>`,'center');
}
function streakView(){
 const earned=session.streak.earnedXp, high=session.streak.highest;
 if(earned==null)return emptyPanel('تعذّر تحميل خبرة الستريك.',true);
 const goal=[3,5,7,10,15,20,25,30,40,50,75,100,150].find(l=>l>high);
 return `<section class="stk"><div class="stk-summary"><div class="stk-score">${icon('flame')}<div><h2>خبرة الستريك</h2>
  <div class="stk-current"><strong dir="ltr">${readableNumber(earned)} XP</strong></div></div></div>
  <div><p>${goal?'المحطة الجاية · ستريك '+goal:'ستريك المشاهدة'}</p><p>تابع الستريك الحالي وشارك تقدّمك من تويتش.</p>${outside(twitchUrl,'افتح القناة','text-link')}</div></div></section>`;
}
