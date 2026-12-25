const tnxReceipts=(()=>{
 const kinds={use:'استخدام',sale:'بيع مباشر',start:'كرافت'};
 const opened=()=>popup.open&&popup.classList.contains('request-history');
 const time=ms=>new Date(ms).toLocaleString('ar-SA-u-ca-gregory-nu-latn',{timeZone:'Asia/Riyadh',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'});
 const key=r=>r.kind+':'+r.id;
 let list=[],index=0,user,serial=0,timer;
 function valid(r){
  return r&&Object.hasOwn(kinds,r.kind)&&/^[a-f0-9-]{36}$/.test(r.id)&&Number.isSafeInteger(r.created);
 }
 const current=token=>token===serial&&opened()&&user&&session.account?.id===user;
 function focus(r){return catalog.find(i=>i.itemKey===r.itemKey||i.name===r.name)}
 function picture(r){
  const item=focus(r);
  return item?`<img src="assets/items/item-${item.art}.webp" alt="">`:icon('stack-2');
 }
 function title(r){return escapeText(focus(r)?.name||r.name||kinds[r.kind])}
 function describe(r,result){
   const job=result?.job;
   if(result?.status==='failed'&&/رجع(?:ت)? (?:العملة|النرد) لحقيبتك/.test(result.resultText||''))
     return ['returned','arrow-back-up','انفك الحجز',result.resultText];
   if(result?.status==='failed'||['error','failed'].includes(job?.status))
     return ['failed','info-circle','ما اكتمل',result?.resultText||'ما اكتمل الطلب. راجع الكمية المتاحة في الحقيبة.'];
   if(job&&['crafting','ready'].includes(job.status))return job.status==='ready'?
     ['ok','circle-check','جاهز للاستلام','تقدر تستلم الغرض من صفحة الكرافت.']:
     ['pending','clock','قيد التصنيع','يكتمل التصنيع '+time(job.completeAt)+' بتوقيت السعودية.'];
   if(result?.status==='completed'||result?.status==='confirmed'){
     const text=r.kind==='sale'&&result.sellTotal?'انضافت '+readableNumber(result.sellTotal)+' نقطة لرصيدك.':
       result.resultText||(result.xpAwarded?'حصلت على '+readableNumber(result.xpAwarded)+' XP.':
       r.kind==='start'?'اكتمل الكرافت وتحدّثت حقيبتك.':'تحدّثت الحقيبة.');
     return ['ok','circle-check','مكتمل',text];
   }
   if(!result)return ['unknown','info-circle','تعذّر التحديث','تقدر تتحقّق من نفس الطلب بدون إرساله من جديد.'];
   if(result.status==='not_found'&&Date.now()-r.created>120000)
     return ['unknown','info-circle','الإيصال غير متاح','راجع الحقيبة والرصيد قبل ما تحاول مرة ثانية.'];
   return ['pending','clock','بانتظار التأكيد','طلبك قيد المراجعة. ما تحتاج ترسله مرة ثانية.'];
 }
 function shell(body){
   return `<h2 id="dialog-title">${icon('list-details')}طلباتي</h2>
     <p class="receipt-intro">آخر طلبات الحقيبة خلال ٧ أيام</p>${body}`;
 }
 function listBody(){
  return `<div id="receipt-main" aria-live="polite"></div>${list.length>1?`<h3>طلبات أخرى</h3><div class="receipt-rows">${list.map((r,i)=>i===index?'':`<button type="button" data-receipt-index="${i}">${picture(r)}<span><strong>${title(r)}</strong><small>${kinds[r.kind]} · ${time(r.created)}</small></span>${icon('chevron-left')}</button>`).join('')}</div>`:''}`;
 }
 function display(r,result){
   const [tone,symbol,label,description]=describe(r,result);
   const reward=result?.reward;
   const host=$('#receipt-main');
   const rewardName=reward&&(catalog.find(i=>i.itemKey===reward.itemKey)?.name||reward.name);
   const canCheck=['pending','unknown'].includes(tone)&&!result?.job;
   host.dataset.tone=tone;
   host.innerHTML=`<div class="receipt-summary"><div class="receipt-art">${picture(r)}</div>
     <div><small>${kinds[r.kind]}</small><strong>${title(r)}</strong><time>${time(r.created)}</time></div></div>
     <div class="receipt-state"><strong>${icon(symbol)}${label}</strong>
       <p>${escapeText(description)}</p>
       ${rewardName?`<b>${escapeText(rewardName)} × ${nonnegative(reward.quantity)}</b>`:''}
     </div>
     ${canCheck?`<button type="button" class="btn secondary full" data-check-receipt>${icon('refresh')}تحقّق من النتيجة</button>`:result?.job?'<a href="#crafting" class="btn primary full">فتح الكرافت</a>':''}`;
   if(result&&['completed','confirmed','failed'].includes(result.status))tnxCommerce.resolved(r);
   if(result?.status==='not_found'&&Date.now()-r.created>120000)tnxCommerce.resolved(r);
   return canCheck&&tone==='pending';
 }
 async function check(attempt=0){
  clearTimeout(timer);
  const token=++serial,r=list[index],host=$('#receipt-main');
  if(!host||!r||!current(token))return;
  if(!host.children.length)host.innerHTML='<p class="receipt-loading">نتحقق من نتيجة الطلب…</p>';
  host.setAttribute('aria-busy','true');
  const button=host.querySelector('button');
  if(button)button.disabled=true;
  const result=await tnxCommerce.status(r).catch(()=>null);
  if(!current(token)||!host.isConnected)return;
  host.removeAttribute('aria-busy');
   const next=display(r,result);
  const delays=[6000,13000,25000,40000,45000,60000];
  if(next&&attempt<delays.length){
    timer=setTimeout(()=>{
      if(current(token)&&!document.hidden&&siteBudget.level<3&&!network.paused)check(attempt+1);
    },delays[attempt]*[1,2,3,3][siteBudget.level]);
  }
 }
 async function reload(reset=false){
  if(!isMember)return;
  const target=reset?null:list[index],token=++serial;
  clearTimeout(timer);user=session.account.id;
  if(reset)modal(shell('<p class="receipt-loading" role="status">نحمّل طلباتك…</p>'),'request-history');
  const saved=tnxCommerce.saved();
  const data=await accountAPI('/api/site-hub/requests').catch(()=>null);
  if(!current(token))return;
  const fresh=data?.who===user&&Array.isArray(data.requests);
  list=fresh?data.requests.filter(valid):[];
  if(valid(saved)&&!list.some(r=>key(r)===key(saved)))list.unshift(saved);
  list.sort((a,b)=>b.created-a.created);
  index=Math.max(0,list.findIndex(r=>target&&key(r)===key(target)));
  const error=!fresh?'<button class="text-link" data-orders>تعذّر تحميل طلبات الحساب · إعادة المحاولة</button>':'';
  $('#detail').innerHTML=shell(error+(list.length?listBody():fresh?'<p class="receipt-loading">ما عندك طلبات خلال آخر ٧ أيام.</p>':''));
  if(list.length)await check();
 }
 document.addEventListener('click',e=>{
   if(e.target.closest('[data-orders]')){if(network.requireOnline())reload(true);return}
   if(!opened())return;
   if(e.target.closest('[data-check-receipt]')&&network.requireOnline())return check();
   const option=e.target.closest('[data-receipt-index]');
   if(!option||!list[+option.dataset.receiptIndex])return;
   index=+option.dataset.receiptIndex;$('#detail').innerHTML=shell(listBody());popup.scrollTop=0;
   $('#dialog-title').tabIndex=-1;$('#dialog-title').focus({preventScroll:true});check();
 });
 popup.addEventListener('close',()=>{if(!opened()){clearTimeout(timer);++serial;list=[];user=null}});
 document.addEventListener('visibilitychange',()=>{
   if(!document.hidden&&opened()&&!network.paused&&siteBudget.level<3)reload();
 });
 return {reload,opened};
})();
