// The browser renders receipts. All holds, balances, permissions and outcomes
// come from the same canonical application as the Twitch extension.
const tnxCommerce=(()=>{
 const e=escapeText,n=readableNumber,uuid=()=>crypto.randomUUID();
 const find=k=>catalog.find(i=>i.itemKey===k||i.name===k);
 const stock=k=>session.items.find(x=>x.itemKey===k);
 const available=k=>stock(k)?.availableQuantity||0;
 const money=v=>v==null?'—':`<bdi class="cx-money" dir="ltr">${n(v)} <img src="assets/items/reward-points.webp" alt="نقطة"></bdi>`;
 const art=(k,cls='')=>find(k)?`<img class="cx-art ${cls}" src="assets/items/item-${find(k).art}.webp" alt="">`:'';
 const link=(hash,t,kind='')=>`<a href="#${e(hash)}" class="cx-btn ${kind}">${t}</a>`;
 const marketLogin=label=>`<a href="${endpoint}/auth/twitch/login?returnTo=market" class="cx-btn gold">${label}</a>`;
 const btn=(a,k,t,c='',disabled=false)=>`<button type="button" class="cx-btn ${c}" data-cx="${a}" data-ref="${e(k)}" ${disabled?'disabled':''}>${t}</button>`;
 const field=(label,key,opts)=>`<label>${label}<input name="${key}" required autocomplete="off" ${opts}></label>`;
 const number=(label,key,min,max,value='')=>field(label,key,`type="number" dir="ltr" inputmode="numeric" min="${min}" max="${max}" step="1" value="${value}"`);
 const choice=(name,label,rows)=>`<label>${label}<select name="${name}">${rows.map(([v,t])=>`<option value="${e(v)}">${e(t)}</option>`).join('')}</select></label>`;
 const row=(a,b)=>`<div class="cx-row"><span>${a}</span><strong>${b}</strong></div>`;
 const date=v=>new Date(v).toLocaleString('ar-SA-u-ca-gregory-nu-latn',{timeZone:'Asia/Riyadh',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
 const name=(k,q=1)=>`${e(find(k)?.name||k)} <small dir="ltr">×${n(q)}</small>`;
 const item=(k,q,more='')=>`<div class="cx-piece" data-color="${find(k)?.tone||'amber'}">${art(k)}<div><strong>${name(k,q)}</strong>${more}</div></div>`;
 const box=(s,actions='')=>`<article class="cx-box">${s}${actions?`<div class="cx-actions">${actions}</div>`:''}</article>`;
 const empty=s=>`<div class="cx-empty">${s}</div>`;
 const panel=()=>`<section id="cx-panel" class="cx" aria-busy="true">${empty('جاري تحديث البيانات…')}</section>`;
 const marketView=()=>`<div class="wrap page cx-market">${pageHeading('سوق الأعضاء')}${panel()}</div>`;
 const get=async path=>(await accountAPI('/api/me/site'+path)).result;
 const post=async(path,payload,user)=>(await accountAPI('/api/me/site'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Request-ID':'tnx6-user:'+user},body:JSON.stringify(payload),signal:AbortSignal.timeout(22000)})).result;
 let market,trades,craft,identity,section,view,detail,epoch=0,reading=0,working=false,seq=0,search='',affordable=false,sort='new',watch=null;
 const lot=id=>market?.lots.find(x=>x.id===id),bid=id=>market?.bids.find(x=>x.id===id),trade=id=>trades?.find(x=>x.id===id);
 const turn=b=>b.state==='open'&&(b.own?b.turn==='buyer':b.turn==='seller');
 const visible=l=>l?.state==='active'&&l.expires>market.now;
 const label={active:'معروض',sold:'تم البيع',releasing:'جاري فك الحجز',expired:'انتهت المدة',cancelled:'ملغي',completed:'مقبول',rejected:'مرفوض',accepted:'تم الاتفاق',withdrawn:'مسحوب',closed:'انتهى التفاوض',pending:'بانتظار الرد',accepting:'جاري التحقق'};
 const state=s=>`<small class="cx-status" data-state="${e(s)}">${label[s]||'جاري التحديث'}</small>`;
 const balance=()=>isMember?`<span class="cx-balance">رصيدي ${money(session.points)}</span>`:marketLogin('دخول بتويتش');
 function tabs(rows){return `<nav class="cx-tabs">${rows.map(([hash,t])=>link(hash,t,view===hash?'selected':'')).join('')}</nav>`}
 function controls(i,b){
  const k=i.itemKey;
  if(!b.availableQuantity)return `<p class="pack-none">${icon('lock')}الكمية كلها محجوزة</p>`;
  const secondary=(a,t,ic)=>btn(a,k,icon(ic)+t);
  return `<div class="pack-actions cx"><div class="cx-actions">
    ${btn('use',k,i.group==='صناديق'?'فتح الصندوق':k==='resource.reputation'?'تحويل إلى XP':'استخدام','gold',!b.canUse||!session.liveBag)}
    ${btn('preview',k,icon('sparkles')+'معاينة التأثير')}</div>
    ${!session.liveBag?btn('refresh','','تحديث صلاحيات الحقيبة'):!b.canUse?
     (k.startsWith('stream.')?'<small>هذا التأثير يحتاج مشغّل البث. يتفعّل الاستخدام تلقائيًا إذا صار جاهز وسمحت القناة.</small>':'<small>الاستخدام غير متاح حاليًا. تقدر تعاين التأثير بدون خصم.</small>'):''}
    <div class="pack-secondary">${i.canGift&&b.canGift!==false?`<button type="button" data-act="gift" data-key="${k}">${icon('gift')}إهداء</button>`:''}
    ${session.liveBag&&b.canTrade?secondary('trade', 'مقايضة','repeat'):''}${session.liveBag&&(b.canTrade||b.canSell)?secondary('sell','بيع','coins'):''}</div></div>`;
 }
 const seller=l=>`<button type="button" class="cx-person" data-cx="member" data-ref="${e(l.login)}">${picture(l.picture)?`<img alt="" src="${e(picture(l.picture))}">`:`<b>${e(Array.from(l.seller)[0]||'؟')}</b>`} <bdi>${e(l.seller)}</bdi></button>`;
 function listing(l){
  const open=visible(l),mine=l.mine,related=market.bids.filter(b=>b.lotId===l.id&&b.state==='open');
  const actions=!open||mine?btn('details',l.id,'تفاصيل العرض'):!isMember?marketLogin('سجّل الدخول للشراء'):
   btn('buy',l.id,'شراء','gold')+(related.length?link('market-bids','تفاوضي'):btn('offer',l.id,'تفاوض'));
  return box(`<div class="cx-row">${seller(l)}${state(l.state)}</div>${item(l.itemKey,l.qty,`<div>${money(l.paid??l.price)}</div>`)}
   <small>${open?'ينتهي '+date(l.expires):l.buyer?'اشتراه '+e(l.buyer):date(l.changed)}</small>`,actions);
 }
 function negotiation(b){
  const l=lot(b.lotId);
  if(!l)return '';
  return box(`<div class="cx-row"><bdi>${e(b.own?l.seller:b.bidder)}</bdi>${visible(l)&&b.state==='open'?`<small class="cx-status">${turn(b)?'بانتظار ردّك':'بانتظار الطرف الثاني'}</small>`:state(b.state)}</div>
   ${item(l.itemKey,l.qty)}${row('السعر الأصلي',money(l.price))}${row('آخر عرض',money(b.amount))}`,
   !visible(l)||b.state!=='open'?btn('details',l.id,'تفاصيل العرض'):turn(b)?btn('accept',b.id,'قبول','gold')+btn('counter',b.id,'سعر آخر')+btn('reject',b.id,'رفض'):btn('withdraw',b.id,'سحب العرض'));
 }
 function listHTML(){
  if(view==='market-bids')return market.bids.map(negotiation).join('')||empty('ما عندك مفاوضات حاليًا.');
  let rows=market.lots.filter(l=>view==='market-mine'?l.mine:view==='market-bought'?l.bought:visible(l));
  if(view==='market')rows=rows.filter(l=>(!affordable||!l.mine&&l.price<=session.points)&&[l.seller,l.login,find(l.itemKey)?.name].join(' ').toLowerCase().includes(search.toLowerCase().trim()))
   .sort((a,b)=>sort==='price'?a.price-b.price:sort==='time'?a.expires-b.expires:b.created-a.created);
  return rows.map(listing).join('')||empty(search||affordable?'ما فيه عروض تطابق بحثك.':view==='market-mine'?'اعرض غرض من حقيبتك عن طريق «بيع» ثم «عرض في السوق».':'ما فيه عروض هنا حاليًا.');
 }
 const listButton=()=>btn('list','','عرض غرض','gold');
 function emptyMarket(){
  return `<section class="cx-welcome" aria-labelledby="market-empty-title">
   <div class="cx-display" aria-hidden="true">
    <img class="cx-token" src="assets/items/item-courage-coin.webp" alt="">
    <img class="cx-dice" src="assets/items/item-dice-roll.webp" alt="">
    <img class="cx-chest" src="assets/items/item-chest-rare.webp" alt="">
   </div>
   <h2 id="market-empty-title">ما فيه عروض حاليًا</h2>
   <p>هنا تقدر تشتري أغراض الأعضاء بنقاطك، تفاوض على السعر، أو تعرض غرض من حقيبتك للبيع.</p>
   ${isMember?listButton():marketLogin(icon('brand-twitch')+'تسجيل الدخول بتويتش')}
  </section>`;
 }
 function marketHTML(){
  const count=market.bids.filter(turn).length;
  const head=`<div class="cx-head">${tabs([['market','العروض'],...(isMember?[['market-mine','عروضي'],['market-bids','التفاوض'+(count?' · '+count:'')],['market-bought','مشترياتي']]:[])])}${balance()}</div>`;
  // An empty response is different from an active filter returning no matches.
  if(view==='market'&&!market.lots.some(visible))return (isMember?head:'')+emptyMarket();
  return `${head}
   <div class="cx-tools">${view==='market'?`<input type="search" id="cx-search" placeholder="ابحث عن غرض أو بائع" aria-label="البحث في العروض" value="${e(search)}">
   <select id="cx-sort" aria-label="ترتيب العروض">${[['new','الأحدث'],['price','الأقل سعرًا'],['time','تنتهي قريبًا']].map(([s,t])=>`<option value="${s}" ${s===sort?'selected':''}>${t}</option>`).join('')}</select>
   ${isMember?btn('filter','',icon('filter')+'ضمن رصيدي',affordable?'selected':''):''}`:''}${isMember?listButton():''}</div><div class="cx-grid" id="cx-lots">${listHTML()}</div>`;
 }
 function showLot(l){
  if(!l)return note('العرض غير متاح','يمكن انباع أو انتهت مدته أو ألغاه البائع.');
  const bids=market.bids.filter(b=>b.lotId===l.id&&b.state==='open');
  sheet('تفاصيل العرض',`${row(seller(l),state(l.state))}${item(l.itemKey,l.qty)}
   ${row(l.paid?'سعر البيع':'سعر العرض',money(l.paid??l.price))}${l.buyer?row('المشتري',e(l.buyer)):''}
   ${l.mine?row('رسوم العرض',money(l.fee)):''}${row(visible(l)?'ينتهي':'آخر تحديث',date(visible(l)?l.expires:l.changed))}
   <div class="cx-actions">${visible(l)?(l.mine?btn('cancel',l.id,'إلغاء العرض'):isMember?btn('buy',l.id,'شراء','gold'):'')+(bids.length?link('market-bids','التفاوض'):''):
   (l.mine&&['expired','cancelled'].includes(l.state)?`<p>انفك الحجز عن الكمية. المتاح الآن ${available(l.itemKey)}</p>${!l.relisted?btn('relist',l.id,'إعادة العرض','gold',!available(l.itemKey)):''}`:'')+link('profile-v2','الحقيبة')}</div>`);
  if(visible(l)||l.mine&&['releasing','expired','cancelled'].includes(l.state))watch={lot:l.id,details:true,state:l.state,qty:available(l.itemKey)};
 }
 function direction(t){return t.direction==='incoming'}
 // Earlier offers contain a snapshot of the Arabic name instead of an item key.
 function tradeSide(raw,qty){
  const key=normalize(String(raw||'')).replace(/^تغير العنوان/,'تغيير العنوان');
  const product=find(raw)||catalog.find(i=>normalize(i.name)===key);
  const image=product?art(product.itemKey):icon('backpack');
  return `<div class="cx-exchange-item">${image}<strong>${name(product?.itemKey||raw||'غرض',qty)}</strong></div>`;
 }
 function exchange(t){
  const incoming=direction(t),a=tradeSide(t.offeredName,t.offeredQuantity);
  const b=t.offerMode==='item'?tradeSide(t.wantedName,t.wantedQuantity):t.offerMode==='points'?
   `<div class="cx-exchange-item"><img class="cx-art" src="assets/items/reward-points.webp" alt="نقطة"><strong class="cx-points" dir="ltr">${n(t.wantedPoints)}</strong></div>`:
   `<div class="cx-exchange-item is-gift">${icon('gift')}<strong>هدية</strong></div>`;
  return `<div class="cx-swap"><div><small>بتستلم</small>${incoming?a:b}</div>${icon('repeat')}<div><small>بتعطي</small>${incoming?b:a}</div></div>`;
 }
 function tradeHTML(){
  const incoming=view!=='sent',rows=trades.filter(t=>direction(t)===incoming);
  return `<div class="cx-head">${tabs([['trades','الواردة'],['sent','المرسلة']])}${btn('selectTrade','','مقايضة جديدة','gold')}</div>
   <div class="cx-grid">${rows.map(t=>box(`<div class="cx-row"><strong>${incoming?'من':'إلى'} <bdi>${e(t.otherDisplayName)}</bdi></strong>${state(t.status)}</div>${exchange(t)}`,btn('viewTrade',t.id,t.status==='pending'?'مراجعة العرض':'التفاصيل',t.status==='pending'?'gold':''))).join('')||empty(incoming?'ما وصلتك عروض مقايضة.':'ما أرسلت عروض مقايضة بعد.')}</div>`;
 }
 function showTrade(t){
  if(!t)return note('العرض غير متاح','راجع آخر المقايضات.');
  sheet('عرض مقايضة',`${row(e(t.otherDisplayName),state(t.status))}${exchange(t)}
    ${t.status==='pending'?row('ينتهي',date(t.expiresAt))+`<div class="cx-actions">${direction(t)?btn('take',t.id,'قبول العرض','gold')+btn('decline',t.id,'رفض'):btn('revoke',t.id,'إلغاء المقايضة')}</div>`:''}`);
  if(t.status==='pending')watch={trade:t.id};
 }
 let selectedRecipe='';
 const recipeName=r=>e(find(r.itemKey)?.name||r.name||r.itemKey);
 const recipeDetails=r=>`<span>${icon('clock')}${r.durationSeconds?n(Math.ceil(r.durationSeconds/60))+' دقيقة':'كرافت فوري'}</span><span>${icon('circle-check')}${r.successRate===100?'نجاح مضمون':'نسبة النجاح '+n(r.successRate)+'٪'}</span>`;
 const craftSnapshot=r=>JSON.stringify([craft.requirementsRevision,r.itemKey,r.quantity,r.durationSeconds,r.successRate,r.ingredients.map(i=>[i.itemKey,i.have,i.need])]);
 function craftHTML(){
  const j=craft.activeJob;
  const order=['chest.rare','stream.title_custom','stream.bet_cancel','stream.nuke','role.class_sergeant'];
  const rank=i=>{const pos=order.indexOf(i.itemKey);return pos<0?order.length:pos};
  const list=[...craft.recipes].sort((a,b)=>rank(a)-rank(b));
  const current=list.find(r=>r.recipeKey===selectedRecipe)||list[0];
  if(!current&&!j)return empty('ما فيه وصفات متاحة حاليًا.');
  const reason={ingredients:'المواد ما تكفي',output_limit:'وصلت حد الحقيبة',active_job:'عندك كرافت قيد التنفيذ'};
  const recipe=current?`<div class="bench-recipes" role="group" aria-label="اختر الوصفة">
    ${list.map(r=>`<button type="button" data-cx="chooseRecipe" data-ref="${e(r.recipeKey)}" aria-pressed="${r===current}" aria-controls="recipe-details">${art(r.itemKey)}<span>${recipeName(r)}</span></button>`).join('')}
   </div>
   <div id="recipe-details" aria-live="polite">
    <div class="bench-product">${art(current.itemKey)}<div>
     <small>الناتج</small><h3>${recipeName(current)}${current.quantity>1?` <bdi dir="ltr">×${n(current.quantity)}</bdi>`:''}</h3>
     <div class="recipe-meta">${recipeDetails(current)}</div>
    </div></div>
    <div class="bench-cost"><div><span>المواد المطلوبة</span><span>المتاح / المطلوب</span></div>
     ${current.ingredients.map(i=>`<div>${art(i.itemKey)}<b>${e(i.name)}</b>
       <bdi dir="ltr" class="${i.have<i.need?'short':'ok'}">${n(i.have)} / ${n(i.need)}</bdi></div>`).join('')}
    </div>
    ${btn('craft',current.recipeKey,current.canCraft?'مراجعة الكرافت '+icon('chevron-left'):reason[current.reason]||'غير متاح','gold',!current.canCraft)}
   </div>`:'';
  return `<div class="craft-desk"><section class="craft-book" aria-labelledby="recipe-title">
   <h2 id="recipe-title">${icon('stack-2')}وصفات الكرافت</h2>
   ${j?box(item(j.itemKey,j.quantity),btn('claim',j.jobId,j.status==='ready'?'استلام':'قيد التصنيع','gold',j.status!=='ready')):''}
   ${recipe}</section>
   ${craft.history?.length?`<details><summary>آخر عمليات الكرافت</summary>${craft.history.map(h=>row(e(h.name||find(h.itemKey)?.name||'وصفة'),date(h.completedAt))).join('')}</details>`:''}</div>`;
 }
 function reviewRecipe(r){
  const rows=r.ingredients.map(i=>`<tr>
   <th scope="row"><div>${art(i.itemKey,'bench-art')}<span>${e(i.name)}</span></div></th>
   <td><bdi dir="ltr">${n(i.have)}</bdi></td>
   <td class="craft-spend"><bdi dir="ltr">−${n(i.need)}</bdi></td>
   <td class="craft-left"><bdi dir="ltr">${n(i.have-i.need)}</bdi></td>
  </tr>`).join('');
  const payload={clientRequestId:uuid(),recipeKey:r.recipeKey,expectedRequirementsRevision:craft.requirementsRevision};
  ++seq;watch={recipe:r.recipeKey,snapshot:craftSnapshot(r)};
  modal(`<div class="craft-confirm">
   <div class="craft-output" data-tone="${find(r.itemKey)?.tone||'amber'}">
    <div class="craft-stage">
     <span class="craft-label">${icon('stack-2')}تأكيد الكرافت</span>
     <span class="piece-ring" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
     ${art(r.itemKey,'bench-art')}
    </div>
    <h2 id="dialog-title" tabindex="-1" aria-describedby="craft-details craft-note">${recipeName(r)}<bdi dir="ltr">×${n(r.quantity)}</bdi></h2>
    <div id="craft-details">${recipeDetails(r)}</div>
   </div>
   <form id="cx-f" class="craft-review">
    <table aria-label="المواد المطلوبة للكرافت">
     <thead><tr><th scope="col">المواد</th><th scope="col">المتاح</th><th scope="col">الخصم</th><th scope="col">المتبقي</th></tr></thead>
     <tbody>${rows}</tbody>
    </table>
    <p id="craft-note">تنخصم المواد عند التأكيد، والمحجوز ما يتغيّر.</p>
    <p role="alert"></p>
    <div class="bench-actions"><button type="submit" class="btn primary">${icon('check')}تأكيد الكرافت</button>
     <button type="button" class="btn secondary" data-action="close">رجوع</button></div>
   </form></div>`,'bench-dialog');
  popup.scrollTop=0;
  const f=$('#cx-f');
  f.onsubmit=event=>{
   event.preventDefault();
   validate();
   if(!working&&!f.querySelector('[type=submit]').disabled)send('/crafting/start',payload,'');
  };
 }

 function sheet(title,body){
  watch=null;++seq;
  modal(`<div class="cx"><h2 id="dialog-title">${title}</h2>${body}</div>`,'cx-modal');
  popup.scrollTop=0;
 }
 function note(title,text,extra=''){
  const tone=/^تم |^تحدّث|^بدأ |^اكتمل|^أُ/.test(title)?'success':/تعذّر|ما اكتمل|غير متاح|ما لقينا/.test(title)?'error':'info';
  const symbol={success:'circle-check',error:'info-circle',info:'clock'}[tone];
  sheet(icon(symbol)+e(title),`<p role="status">${e(text)}</p>${extra}<button type="button" class="btn secondary full" data-action="close">إغلاق</button>`);
  $('#detail .cx').dataset.result=tone;
 }
 function form(title,html,action,submit,observer=null){
  sheet(title,`<form id="cx-f">${html}<small role="alert"></small><div class="cx-actions"><button type="submit" class="cx-btn gold">${action}</button><button type="button" class="cx-btn" data-action="close">رجوع</button></div></form>`);
  watch=observer;
  const f=$('#cx-f');
  f.onsubmit=ev=>{ev.preventDefault();if(!working&&!f.querySelector('[type=submit]').disabled)submit(Object.fromEntries(new FormData(f)),f)};
  return f;
 }
 function confirm(title,body,action,path,payload,done,observer,after){
  form(title,body,action,()=>send(path,payload,done,after),observer);
 }
 function invalid(code){
  if(code==='SESSION_CHANGED'||code==='SIGN_IN')return 'تغيّر حساب تويتش. حدّث الصفحة قبل المتابعة.';
  if(/MODERATION_UNAVAILABLE/.test(code))return 'تعذّر التحقق من صلاحية الحساب في تويتش. حاول لاحقًا.';
  if(/RESTRICTED/.test(code))return 'حسابك مقيّد حاليًا في شات القناة.';
  if(/POINTS|BALANCE/.test(code))return 'رصيد النقاط المتاح ما يكفي.';
  if(/INSUFFICIENT|STOCK|INGREDIENT|HOLD_CHANGED/.test(code))return 'تغيّرت الكمية المتاحة. راجع الحقيبة.';
  if(/LOT_CLOSED|TRADE_NOT_AVAILABLE/.test(code))return 'العرض انتهى أو تغيّرت حالته. راجع التفاصيل.';
  if(/PRICE_CHANGED|REFRESH_REQUIRED|FEE_CHANGED|NOT_YOUR/.test(code))return 'تغيّرت تفاصيل العرض. راجع السعر والحالة قبل التأكيد.';
  if(/LIMIT/.test(code))return 'وصلت للحد المسموح لهذه العملية.';
  if(/INELIGIBLE|INVALID|RECIPIENT/.test(code))return 'تأكد من البيانات وتوفّر الغرض عند الطرفين.';
  if(/UNAVAILABLE|NOT_READY|OFFLINE|DISABLED/.test(code))return 'الخدمة غير جاهزة حاليًا. راجع الحقيبة بعد قليل.';
  return 'ما وصلنا تأكيد نهائي. راجع حالة العملية قبل إرسال طلب جديد.';
 }
 const receiptKey=()=> 'tnx6.receipt.'+session.account?.id;
 const storedTime=()=>session.marketRead||0;
 const recentLots=()=>market?.lots.filter(l=>l.mine&&!l.relisted&&['sold','expired'].includes(l.state)&&market.now-l.changed<604800000)
   .sort((a,b)=>b.changed-a.changed)||[];
 async function markRead(){
  const top=recentLots()[0],who=identity;
  if(!market||!who||who!==session.account?.id)return;
  const latestKnown=session.notice?.latest||0;
  session.notice={trade:trades.some(t=>direction(t)&&t.status==='pending'),bid:market.bids.some(turn),
    latest:Math.max(latestKnown>market.now?latestKnown:0,top?.changed||0)};
  updateAccount();
  if(!top||top.changed<=storedTime()||!network.requireOnline())return;
  const box=$('#inbox-title');
  try{
   const data=await writeAccount('/api/site-hub/notices',{who,lot:top.id,changed:top.changed});
   if(data.who===session.account?.id&&who===data.who)acceptMarketRead(data.through);
  }catch{
   if(box?.isConnected&&popup.open&&session.account?.id===who)
    box.parentNode.insertAdjacentHTML('afterend','<button class="text-link" data-act="retry-bell">تعذّر حفظ القراءة · إعادة المحاولة</button>');
  }
 }
 function pending(){
  if(isMember&&session.notice)return pendingMarket();
  if(!isMember||identity!==session.account?.id)return false;
  const cutoff=storedTime();
  return !!(trades?.some(t=>direction(t)&&t.status==='pending')||market?.bids.some(turn)||
    market?.lots.some(l=>l.mine&&['expired','sold'].includes(l.state)&&!l.relisted&&l.changed>cutoff&&l.changed>market.now-7*86400000));
 }
 // This tab keeps an in-flight ID until the server can see it. History and
 // outcomes on every device come from the signed-in account.
 function remember(v){try{if(v)sessionStorage.setItem(receiptKey(),JSON.stringify(v));else sessionStorage.removeItem(receiptKey())}catch{}}
 function saved(){try{return JSON.parse(sessionStorage.getItem(receiptKey()))}catch{return null}}
 async function status(r){
  if(!['sale','use','start'].includes(r.kind)||!/^[\da-f-]{36}$/.test(r.id))return;
  return get((r.kind==='start'?'/crafting':'/inventory')+'/status?kind='+r.kind+'&id='+r.id);
 }
 async function receipt(r,result,token){
  for(let i=0;i<5&&(!result||['pending','not_found'].includes(result.status));i++){
   if(i){await new Promise(resolve=>setTimeout(resolve,1700))}
   if(token!==seq||!popup.open)return;
   if(!navigator.onLine)break;
   result=await status(r).catch(()=>result);
  }
  if(token!==seq||!popup.open)return;
  if(result?.status==='not_found'&&r.created&&Date.now()-r.created>120000){
   remember(null);
   return note('ما لقينا إيصال للطلب','راجع رصيدك وحقيبتك قبل المحاولة مرة ثانية.');
  }
  if(!result||!['completed','confirmed','failed'].includes(result.status)){
   return note('بانتظار التأكيد','نراجع نفس الطلب بدون تكرار الخصم.',btn('receipt','','تحقق من النتيجة','gold'));
  }
  remember(null);
  if(result.status==='failed')return note('ما اكتملت العملية',result.resultText||'راجع الكمية المتاحة في الحقيبة.');
  if(result.status==='confirmed'&&result.job)return note('بدأ الكرافت','تقدر تتابع وقت التصنيع وتستلم الغرض من الكرافت.',link('crafting','متابعة الكرافت','gold'));
  const reward=result.reward;
  note(r.kind==='sale'?'تم البيع':r.kind==='start'?'تم الكرافت':'تم الاستخدام',result.resultText|| (r.kind==='sale'?'انضافت النقاط إلى رصيدك.':r.kind==='start'?'تحدّثت الحقيبة.':'تحدثت حالة الغرض.'),
    `<div class="cx-result">${r.kind==='sale'?money(result.sellTotal):reward?item(reward.itemKey||reward.name,reward.quantity):art(result.itemKey||r.itemKey)}</div>`);
  if(r.kind==='use'&&r.itemKey){
   const host=$('#detail .cx');
   const after=r.itemKey==='resource.reputation'?get('/me').then(x=>x.progression).catch(()=>null):Promise.resolve(null);
   Promise.all([import('/tnx/item-visuals.js'+assetVersion),after,loadSection('effects')]).then(([fx,progress])=>
     fx.showReceipt(host,r.itemKey,result,{before:{level:r.level},after:progress})).catch(()=>{});
  }
 }
 async function send(path,payload,done,after){
  if(working||!isMember||!network.requireOnline())return;
  const kind=path.split('/').pop(),user=session.account.id;
  const tracked=['/inventory/sale','/inventory/use','/crafting/start'].includes(path);
  if(tracked&&saved())return checkReceipt();
  const rec=tracked?{kind,id:payload.clientRequestId,itemKey:payload.itemKey,created:Date.now(),level:session.progression?.level}:null;
  if(rec)remember(rec);
  working=true;reading=0;
  sheet('جاري التأكيد',`<div role="status" class="cx-processing">${art(payload.itemKey)}<p>نتحقق من العملية…</p></div>`);
  const token=seq;
  try{
   const result=await post(path,payload,user);
   if(session.account?.id!==user)return;
   if(tracked){await receipt(rec,result,token)}
   else if(token===seq&&popup.open){
    if(result?.status==='accepting')note('جاري قبول المقايضة','تقدر تتابع النتيجة من المقايضات.');
    else if(after){popup.close();if(location.hash!=='#'+after)location.hash=after;inform(done)}
    else note(done,'تحدّثت حالة العرض.');
   }
  }catch(err){
   if(session.account?.id!==user)return;
   if(rec&&(!err.status||/UNCONFIRMED/.test(err.reason)||err.status>=500&&!err.reason))await receipt(rec,null,token);
   else{
    if(rec)remember(null);
    if(token===seq&&popup.open)note('تعذّر التأكيد',invalid(err.reason));
   }
  }finally{
   working=false;session.loaded=0;
   await refresh(true);
  }
 }
 async function checkReceipt(){
  const rec=saved();if(!rec||working)return;
  working=true;
  try{sheet('متابعة الطلب','<p role="status">جاري التحقق…</p>');await receipt(rec,null,seq)}
  finally{working=false;await refresh(true)}
 }
 function selectItem(what){
  const choices=session.items.filter(i=>i.canTrade&&i.availableQuantity>0&&find(i.itemKey));
  sheet(what==='trade'?'اختر غرض للمقايضة':'عرض غرض في السوق',`<div class="cx-picker">${choices.map(i=>btn(what,i.itemKey,item(i.itemKey,i.availableQuantity))).join('')||empty('ما عندك أغراض متاحة للتبادل.')}</div>`);
 }
 function sell(k){
  const b=stock(k);
  sheet('بيع الغرض',item(k,b.availableQuantity)+`<div class="cx-picker">
   ${b.canSell?btn('instant',k,`بيع مباشر ${money(b.sellPrice)} للحبة`):''}
   ${b.canTrade?btn('publish',k,'عرض في السوق '+icon('coins'),'gold'):''}</div>`);
 }
 function instant(k){
  const b=stock(k);if(!b?.canSell)return;
  const f=form('بيع مباشر',item(k,1)+row('سعر الحبة',money(b.sellPrice))+number('الكمية','qty',1,Math.min(99,available(k)),1)+'<output></output>','تأكيد البيع',
   v=>send('/inventory/sale',{clientRequestId:uuid(),itemKey:k,quantity:+v.qty,expectedUnitPrice:b.sellPrice}),{key:k,unit:b.sellPrice});
  f.oninput=()=>{f.querySelector('output').innerHTML=row('بيوصلك',money(b.sellPrice*+f.elements.qty.value))};f.oninput();
 }
 async function publish(k,parent){
  if(!stock(k)?.canTrade||!available(k))return note('ما فيه كمية متاحة','راجع الكمية في الحقيبة.');
  if(!market){await refresh(true);if(!market)return note('تعذّر فتح السوق','حاول مرة ثانية.')}
  const max=Math.min(99,available(k)),q=parent?Math.min(max,parent.qty):1;
  const price=parent?Math.max(500,Math.round(parent.price*q/parent.qty)):'';
  const f=form(parent?'إعادة العرض':'عرض في السوق',item(k,q)+
   (parent&&q!==parent.qty?'<p>ضبطنا الكمية والسعر على المتاح. أقل سعر للعرض 500 نقطة.</p>':'')+
   `<div class="cx-fields">${number('الكمية','qty',1,max,q)}${number('سعر الكمية كاملة','price',500,50000000,price)}</div>`+
   choice('hours','مدة العرض',Object.entries(market.fees).map(([h,v])=>[h,h+(h==='6'?' ساعات · ':' ساعة · ')+(v?n(v)+' نقطة':'مجانًا')]))+
   '<output></output><small>تنحجز الكمية في الحقيبة. رسوم النشر تُخصم فورًا ولا تُسترد عند الإلغاء أو انتهاء المدة.</small>','مراجعة العرض',v=>{
    const fee=market.fees[v.hours];
    confirm('تأكيد النشر',item(k,+v.qty)+row('سعر العرض',money(+v.price))+row('المدة',v.hours+' ساعة')+row('رسوم النشر',money(fee)),
     'تأكيد النشر','/market/list',{clientRequestId:uuid(),itemKey:k,qty:+v.qty,price:+v.price,hours:+v.hours,fee,...(parent?{parent:parent.id}:{})},
     'تم نشر العرض',{key:k,qty:+v.qty,fee},'market-mine');
   },{key:k,listing:true});
  f.oninput=()=>{
   const fee=market.fees[f.elements.hours.value],cap=market.lots.filter(l=>l.mine&&visible(l)).length>=market.limit;
   f.querySelector('output').innerHTML=row('رسوم النشر',money(fee))+row('رصيدك',money(session.points));
   f.querySelector('[role=alert]').textContent=cap?'عندك ٣ عروض نشطة.':fee>session.points?'رصيدك ما يكفي للرسوم.':'';
   f.querySelector('[type=submit]').disabled=cap||fee>session.points;
  };f.oninput();
 }
 function saleDecision(a,l,b){
  if(!visible(l))return showLot(l);
  const amount=b?.amount??l.price,terms={lotId:l.id,...(b?{bidId:b.id,revision:b.revision,expectedPrice:b.amount}:a==='buy'?{expectedPrice:l.price}:{})};
  const observer={lot:l.id,bid:b?.id,rev:b?.revision};
  const buying=a==='buy'||a==='accept'&&b.own;
  const summary=row('البائع',seller(l))+item(l.itemKey,l.qty)+row(b?'السعر المتفاوض عليه':'سعر العرض',money(amount));
  if(a==='offer'||a==='counter'){
   const f=form(a==='offer'?'تفاوض على السعر':'تقديم سعر آخر',summary+
    number('سعرك للكمية كاملة','amount',1,Math.min(l.price-1,l.mine?l.price-1:session.points))+
    '<small>يبقى العرض متاح للشراء بالسعر الأصلي إلى أن يتم الاتفاق. تُخصم النقاط عند إتمام البيع.</small>','مراجعة السعر',v=>{
      confirm('تأكيد السعر',summary+row('السعر الجديد',money(+v.amount)),'إرسال العرض','/market/'+a,{...terms,amount:+v.amount,...(!b?{clientRequestId:uuid()}:{})},'تم إرسال السعر',observer,'market-bids');
    },observer);
   if(b)f.elements.amount.oninput=()=>f.elements.amount.setCustomValidity(+f.elements.amount.value===b.amount?'اختر سعر مختلف.':'');
   return;
  }
  const title={accept:'قبول السعر',buy:'الشراء',cancel:'إلغاء العرض',reject:'رفض السعر',withdraw:'سحب السعر'}[a];
  const result={accept:'تم البيع بالسعر المتفق عليه',buy:'تم الشراء',cancel:'انفك الحجز ورجع الغرض للحقيبة',reject:'تم رفض السعر',withdraw:'تم سحب السعر'}[a];
  const low=buying&&(session.points==null||session.points<amount);
  const total=buying?row('رصيدك الحالي',money(session.points))+row(low?'ينقصك':'بعد الشراء',money(session.points==null?null:Math.abs(session.points-amount))):a==='accept'?row('المشتري',e(b.bidder)):a==='cancel'?'<p>ترجع الكمية للحقيبة وينتهي التفاوض عليها.</p>':'';
  if(low)return sheet('تأكيد الشراء',summary+total+btn('within','',icon('filter')+'عروض ضمن رصيدي','gold'));
  confirm('تأكيد '+title,summary+total,'تأكيد '+title,'/market/'+a,terms,result,{...observer,cost:buying?amount:0});
 }

 function tradeForm(k){
  const f=form('مقايضة جديدة',item(k,1)+field('اسم حساب تويتش','login','dir="ltr" pattern="[A-Za-z0-9_]{1,25}" maxlength="25" placeholder="username" list="cx-people"')+
    '<datalist id="cx-people"></datalist>'+number('الكمية اللي بتعطيها','qty',1,Math.min(99,available(k)),1)+
    choice('mode','وش تبي بالمقابل؟',[['item','غرض'],['points','نقاط']])+'<div class="cx-fields" id="cx-want"></div>','مراجعة المقايضة',v=>{
     const login=v.login.toLowerCase();
     if(login===session.account.handle)return f.querySelector('[role=alert]').textContent='اختر حساب شخص آخر.';
     const points=v.mode==='points';
     confirm('تأكيد المقايضة',row('إلى',`<bdi>${e(login)}</bdi>`)+row('بتعطي',name(k,+v.qty))+row('بتستلم',points?money(+v.points):name(v.want,+v.count))+'<small>تنحجز الكمية من حقيبتك لين يرد الطرف الثاني أو تلغي العرض أو تنتهي مدته بعد 24 ساعة.</small>',
      'إرسال المقايضة','/trades/create',{itemKey:k,quantity:+v.qty,clientRequestId:uuid(),recipientLogin:login,offerMode:v.mode,...(points?{wantedPoints:+v.points}:{wantedItemName:find(v.want).name,wantedQuantity:+v.count})},'تم إرسال المقايضة',{key:k,qty:+v.qty},'sent');
    },{key:k});
  let timer;
  const login=f.elements.login;
  login.oninput=()=>{
   clearTimeout(timer);
   const q=login.value.toLowerCase();
   if(!/^[a-z0-9_]{2,25}$/.test(q))return;
   timer=setTimeout(async()=>{
    const names=await get('/trades/recipients?q='+encodeURIComponent(q)).catch(()=>[]);
    if(f.isConnected&&login.value.toLowerCase()===q)f.querySelector('datalist').innerHTML=names.map(x=>`<option value="${e(x.login)}"></option>`).join('');
   },350);
  };
  f.elements.mode.onchange=()=>{$('#cx-want').innerHTML=f.elements.mode.value==='points'?number('النقاط','points',1,50000000):
    choice('want','الغرض المطلوب',catalog.filter(i=>i.canTrade&&i.itemKey!==k).map(i=>[i.itemKey,i.name]))+number('الكمية','count',1,99,1)};
  f.elements.mode.onchange();
 }
 function tradeDecision(a,t){
  if(t?.status!=='pending')return showTrade(t);
  const [title,path,done]=({take:['قبول المقايضة','accept','تم قبول المقايضة'],decline:['رفض المقايضة','reject','تم رفض المقايضة'],revoke:['إلغاء المقايضة','cancel','تم إلغاء المقايضة وفك الحجز']})[a];
  confirm('تأكيد '+title,exchange(t)+row('الطرف الثاني',e(t.otherDisplayName)),'تأكيد '+title,'/trades/'+path,
   {offerId:t.id,...(a==='take'?{expectedMode:t.offerMode,expectedPoints:t.wantedPoints}:{})},done,{trade:t.id});
 }
 function use(k){
  const i=find(k);
  if(!stock(k)?.canUse)return note('الاستخدام غير متاح','ما تغيّر أي غرض. حدّث الحقيبة بعد شوي.');
  const action=i.group==='صناديق'?'فتح الصندوق':'تأكيد الاستخدام';
  const body=item(k,1)+`<p>${e(i.description)}</p>${row('المتاح بعد الاستخدام',available(k)-1)}`+
   (i.requiresInput?field('العنوان الجديد','title','maxlength="140" pattern=".*\\S.*"'):'')+
   `<small>يُستهلك غرض واحد من حقيبتك. ${i.group==='تفاعل'?'ينفّذ التأثير الفعلي على القناة.':''}</small>`;
  form('تأكيد الاستخدام',body,action,v=>send('/inventory/use',{clientRequestId:uuid(),itemKey:k,quantity:1,...(i.requiresInput?{inputText:v.title.trim()}:{})}),{key:k,use:true});
 }
 async function preview(k,trigger){
  if(!find(k)||trigger.disabled)return;
  trigger.disabled=true;
  try{
   const [fx]=await Promise.all([import('/tnx/item-visuals.js'+assetVersion),loadSection('effects')]);
   if(trigger.isConnected)fx.showExample(find(k),trigger);
  }catch{inform('تعذّر تحميل المعاينة، حاول مرة ثانية.')}
  finally{trigger.disabled=false}
 }
 function validate(){
  if(!popup.open||!watch||working)return;
  const w=watch,b=bid(w.bid),l=lot(w.lot),t=trade(w.trade);
  if(w.details&&l?.mine){
   if(l.state!==w.state||available(l.itemKey)!==w.qty)return showLot(l);
   return;
  }
  if(w.lot&&l?.mine&&!visible(l))return showLot(l);
  if(w.lot&&!visible(l))return note('انتهى العرض',l?.state==='sold'?'انباع الغرض وانتهى التفاوض.':l?.state==='cancelled'?'ألغى البائع العرض.':'العرض ما عاد متاح للشراء أو التفاوض.');
  if(w.bid&&(!b||b.state!=='open'||w.rev!==b.revision))return note('تغيّر التفاوض','راجع السعر الجديد وحالة العرض.',link('market-bids','مراجعة التفاوض','gold'));
  if(w.trade&&t?.status!=='pending')return showTrade(t);
  const f=$('#cx-f');
  if(!f)return;
  const x=stock(w.key);
  if(x&&f.elements.qty)f.elements.qty.max=Math.min(99,x.availableQuantity);
  const invalidAmount=w.key&&available(w.key)<(w.qty||+f.elements.qty?.value||1);
  const disabled=invalidAmount||(w.cost||w.fee||0)>session.points||w.unit&&x?.sellPrice!==w.unit||w.use&&!x?.canUse||w.recipe&&!craft?.recipes.some(r=>r.recipeKey===w.recipe&&r.canCraft&&craftSnapshot(r)===w.snapshot);
  if(disabled){
   f.querySelector('[type=submit]').disabled=true;
   f.querySelector('[role=alert]').textContent=invalidAmount?'تغيّرت الكمية. المتاح الآن '+available(w.key)+' فقط.':'تغيّرت البيانات، راجع العملية مرة ثانية.';
   f.dataset.block='1';
  }else if(f.dataset.block){
   f.querySelector('[type=submit]').disabled=false;f.querySelector('[role=alert]').textContent='';delete f.dataset.block;
   if(w.listing)f.oninput();
  }
 }
 function paint(force=false){
  const el=$('#cx-panel');
  if(!el)return;
  const html=section==='market'&&market?marketHTML():section==='trades'&&trades?tradeHTML():section==='crafting'&&craft?craftHTML():'';
  if(!html)return;
  if(!force&&el.contains(document.activeElement)&&document.activeElement.matches('input,select')){
   // Keep the active search field unless the last public listing just closed.
   if(section!=='market'||view!=='market'||market.lots.some(visible)){
    if($('#cx-lots'))$('#cx-lots').innerHTML=listHTML();
    return;
   }
  }
  if(el.last===html&&!force)return;
  el.last=html;el.innerHTML=html;el.setAttribute('aria-busy','false');
 }
 function showSaved(){
  const target=$('[data-pack]')||$('#cx-panel');
  $('#cx-saved')?.remove();
  if(target&&saved())target.insertAdjacentHTML('beforebegin',`<div id="cx-saved"><button type="button" data-orders>${icon('clock')}متابعة آخر طلب${icon('chevron-left')}</button></div>`);
 }
 function apply(snapshot){
  if(!snapshot?.items)return;
  const changed=!session.liveBag||JSON.stringify(session.items.map(({canGift,...i})=>i))!==JSON.stringify(snapshot.items);
  session.liveBag=true;session.available=true;session.points=snapshot.points;
  const old=session.items;
  session.items=snapshot.items.map(i=>({...i,canGift:old.find(o=>o.itemKey===i.itemKey)?.canGift}));
  if(snapshot.progression?.nextLevelXp){
   const xp=session.progression=snapshot.progression,track=$('.xp-track');
   if(track&&Number.isFinite(xp.level)&&Number.isFinite(xp.currentLevelXp)){
    track.hidden=false;
    track.querySelector('strong').innerHTML=icon('bolt')+' المستوى '+xp.level;
    track.querySelector('div bdi').textContent=n(xp.currentLevelXp)+' / '+n(xp.nextLevelXp)+' XP';
    track.querySelector('progress').value=Math.min(100,100*xp.currentLevelXp/xp.nextLevelXp);
    track.querySelector('small').innerHTML='باقي <bdi dir="ltr">'+n(Math.max(0,xp.nextLevelXp-xp.currentLevelXp))+' XP</bdi> للمستوى '+(xp.level+1);
   }
  }
  const p=$('[data-profile-points]');if(p)p.textContent=session.points==null?'—':n(session.points);
  if(changed&&section==='profile-v2'&&$('[data-pack]'))tnxInventory.update();
 }
 async function refresh(force=false,all=false,noticesOnly=false){
  if(working||document.hidden&&!force||reading&&!force||navigator.onLine===false)return;
  const user=session.account?.id||'',now=++epoch;
  if(user!==identity){identity=user;market=trades=craft=null}
  reading=now;
  const wantMarket=all||section==='market'||watch?.lot||watch?.listing||force&&section==='profile-v2';
  const wantTrades=user&&(all||section==='trades'||watch?.trade);
  const wantBag=!noticesOnly&&user&&(force||watch?.details||watch?.key||watch?.cost||section==='profile-v2'||section==='market'&&!session.liveBag);
  try{
   const [m,t,c,s]=await Promise.allSettled([wantMarket?get('/market'):null,wantTrades?get('/trades'):null,!noticesOnly&&user&&section==='crafting'?get('/crafting'):null,wantBag?get('/me'):null]);
   if(now!==reading||user!==(session.account?.id||'')||working)return;
   if(m.value)market=m.value;
   if(t.value)trades=t.value;
   if(c.value)craft=c.value;
   if(s.value)apply(s.value);
   if(noticesOnly)return !!(m.value&&t.value);
   if(session.notice&&m.value){
     session.notice.bid=m.value.bids.some(turn);
     session.notice.latest=Math.max(0,...m.value.lots.filter(l=>l.mine&&!l.relisted&&['sold','expired'].includes(l.state)&&m.value.now-l.changed<604800000).map(l=>l.changed));
   }
   if(session.notice&&t.value)session.notice.trade=t.value.some(t=>direction(t)&&t.status==='pending');
   if(m.value||t.value)updateAccount();
   const fail=section==='market'?m:section==='trades'?t:section==='crafting'?c:null;
   const el=$('#cx-panel');
   if(el&&fail?.status==='rejected'){
    if(el.last&&network.paused)return false;
    el.last=null;el.innerHTML=empty('تعذّر تحديث البيانات. '+btn('refresh','','إعادة المحاولة'));el.setAttribute('aria-busy','false');return false;
   }
   paint();validate();
   if(force)showSaved();
   if(detail){
    const d=detail;detail=null;
    if(section==='market')showLot(lot(d));
    if(section==='trades')showTrade(trade(d));
   }
   return !wantBag||s.status==='fulfilled';
  }finally{if(reading===now)reading=0}
 }
 function notices(){
  if(!isMember||identity!==session.account?.id)return '';
  const incoming=trades?.filter(t=>direction(t)&&t.status==='pending')||[],bids=market?.bids.filter(turn)||[];
  const entry=(to,s,t)=>`<a href="#${e(to)}">${icon(s)}${t}</a>`;
  return (incoming.length?entry(incoming.length===1?'trade-'+incoming[0].id:'trades','repeat','عروض مقايضة بانتظارك · '+incoming.length):'')+
   (bids.length?entry('market-bids','coins','تفاوض بانتظار ردك · '+bids.length):'')+
   recentLots().slice(0,6).map(l=>{
    const title=l.state==='sold'?'اشترى '+e(l.buyer||'عضو')+' '+name(l.itemKey,l.qty):'انتهى عرض '+name(l.itemKey,l.qty);
    return `<a class="market-alert" href="#listing-${e(l.id)}" data-through="${l.changed}">${art(l.itemKey)}
      <span><strong>${title}</strong><small>${date(l.changed)}</small></span>
      <small class="read-indicator">${l.changed>storedTime()?'جديد':'مقروء'}</small>${icon('chevron-left')}</a>`;
   }).join('');
 }

 function mount(page,hash){
  nextRefresh=page==='market'?Infinity:Date.now()+60000;
  marketDue=Infinity;marketAllowed=0;observed=null;
  reading=0;section=page;watch=null;view=hash;search='';affordable=false;
  detail=/^(?:listing|trade)-[\da-f-]{36}$/.test(hash)?hash.slice(hash.indexOf('-')+1):null;
  if(page==='market'&&(detail||!isMember))view=detail&&isMember?'market-mine':'market';
  if(page==='trades'&&detail)view='trades';
  if(['market','trades','crafting'].includes(page))refresh(true);
  else if(page==='profile-v2')showSaved();
 }
 function active(){return ['market','trades','crafting','profile-v2'].includes(section)||!!watch}
 let nextRefresh=0,marketDue=Infinity,marketAllowed=0,observed=null,interacted=0;
 document.addEventListener('tnx-listings-change',()=>{
   if(section!=='market'||document.hidden||siteBudget.level===3)return;
   const due=Math.max(Date.now(),watch?0:marketAllowed)+Math.random()*[2500,5000,9000][siteBudget.level];
   marketDue=Math.min(marketDue,due);
 });
 setInterval(()=>{
   if(!active()||document.hidden||siteBudget.level===3||working||reading||network.paused)return;
   const now=Date.now(),level=siteBudget.level;
   if(observed!==watch){
     observed=watch;interacted=now;
     nextRefresh=watch?now+[3000,9000,30000][level]:section==='market'?Infinity:now+60000;
   }
   if(now<Math.min(nextRefresh,marketDue))return;
   if(section==='market'){
     marketDue=Infinity;
     marketAllowed=now+[30000,90000,240000][level];
   }
   const delay=watch?(now-interacted<18000?[3000,9000,30000]:[30000,90000,180000]):
     section==='profile-v2'?[180000,300000,600000]:[120000,240000,480000];
   nextRefresh=!watch&&section==='market'?Infinity:now+delay[level]+Math.random()*800;
   refresh();
 },1500);
 document.addEventListener('tnx-notice-change',()=>{
   if(active()&&!document.hidden&&siteBudget.level<3)nextRefresh=Date.now();
 });
 document.addEventListener('click',()=>{if(watch&&siteBudget.level<3){
   interacted=Date.now();nextRefresh=Math.min(nextRefresh,interacted+[3000,9000,30000][siteBudget.level]);
 }});
 document.addEventListener('visibilitychange',async()=>{
  if(document.hidden||!active()||network.paused)return;
  const previous=session.account?.id;
  const current=await accountAPI('/api/me').catch(()=>null);
  if(current&&previous!==current.user?.twitchId)return location.reload();
  if(siteBudget.level<3)refresh(true);
 });
 popup.addEventListener('close',()=>{if(!popup.open){watch=null;++seq}});
 document.addEventListener('input',ev=>{
  if(ev.target.id==='cx-search'){search=ev.target.value;$('#cx-lots').innerHTML=listHTML()}
  if(ev.target.closest('#cx-f')&&watch)validate();
 });
 document.addEventListener('change',ev=>{if(ev.target.id==='cx-sort'){sort=ev.target.value;paint(true)}});
 document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-cx]');
  if(!b||working)return;
  const {cx:a,ref:k}=b.dataset;
  if(a==='refresh')return refresh(true,true);
  if(a==='member'){
    try{await loadSection('community');if(b.isConnected)return await tnxCommunity.seller(k)}
    catch{inform('تعذّر فتح بطاقة العضو. حاول مرة ثانية.')}
    return;
  }
  if(!isMember)return;
  if(a==='receipt')return checkReceipt();
  if(a==='preview')return preview(k,b);
  if(a==='filter'){affordable=!affordable;return paint(true)}
  if(a==='within'){popup.close();affordable=true;view='market';search='';return paint(true)}
  if(a==='list'||a==='selectTrade')return selectItem(a==='list'?'publish':'trade');
  if(a==='details')return showLot(lot(k));
  if(a==='viewTrade')return showTrade(trade(k));
  if(a==='relist'){const l=lot(k);return l&&publish(l.itemKey,l)}
  if(['buy','offer','cancel'].includes(a))return saleDecision(a,lot(k));
  if(['accept','counter','withdraw','reject'].includes(a)){
    const t=bid(k);if(t)return saleDecision(a,lot(t.lotId),t);
  }
  if(['take','decline','revoke'].includes(a))return tradeDecision(a,trade(k));
  if(a==='chooseRecipe'){
   selectedRecipe=k;paint(true);
   $('.bench-recipes [aria-pressed=true]')?.focus({preventScroll:true});
   return;
  }
  if(a==='craft'){
   const r=craft.recipes.find(x=>x.recipeKey===k);if(!r?.canCraft)return refresh(true);
   return reviewRecipe(r);
  }
  if(a==='claim'&&craft.activeJob?.status==='ready')return confirm('استلام الغرض',item(craft.activeJob.itemKey,craft.activeJob.quantity),'استلام','/crafting/claim',{jobId:k},'تم استلام الغرض');
  if(!stock(k)?.availableQuantity||!session.liveBag)return note('الغرض غير متاح','تغيّرت الكمية أو تعذّر التحقق من الحقيبة.');
  if(a==='use')return use(k);
  if(a==='instant')return instant(k);
  if(a==='trade')return tradeForm(k);
  if(a==='sell')return sell(k);
  if(a==='publish')return publish(k);
 });
 async function reconnect(){
   if(working)return;
   if(await refresh(true)===false)throw Error('account data unavailable');
   if(tnxReceipts.opened())await tnxReceipts.reload();
   else if(saved()&&popup.open&&$('[data-cx="receipt"]'))await checkReceipt();
 }
 function resolved(r){
   if(saved()?.id===r.id&&saved()?.kind===r.kind){remember(null);showSaved()}
 }
 return {panel,marketView,controls,mount,get,notices,pending,markRead,reconnect,status,saved,resolved,loadNotices:()=>refresh(true,true,true)};
})();
