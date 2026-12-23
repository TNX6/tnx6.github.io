const tnxInventory=(()=>{
  const narrow=matchMedia('(max-width: 899px)');
  const groups=['الكل','صناديق','تفاعل','تطوير'];
  const pools={
    'chest.rare':['stream.title_custom','stream.nuke','role.class_sergeant','stream.bet_cancel'],
    'chest.common':['stream.chat_clear','stream.title_disrupt','stream.points_steal','stream.courage_coin','stream.dice_roll','stream.screen_freeze']
  };
  const options={
    'stream.dice_roll':[['1','تايم أوت 30 ثانية'],['2 – 10','بدون تغيير'],['11 – 19','350 نقطة'],['20','2,500 نقطة']],
    'stream.courage_coin':[['33%','ربح 1,000 نقطة'],['67%','تايم أوت 20 ثانية']],
    'chest.points':[['80%','1 – 10,000'],['15%','10,001 – 20,000'],['4.5%','20,001 – 40,000'],['0.5%','40,001 – 50,000']]
  };
  const lookup=k=>catalog.find(i=>i.itemKey===k);
  const stock=k=>session.items.find(i=>i.itemKey===k);
  const available=k=>stock(k)?.availableQuantity||0;
  const copy=i=>escapeText(i.description).replace(/250 XP/g,'<bdi dir="ltr">250 XP</bdi>');
  const amount=n=>n.toLocaleString('en-US');
  const norm=s=>s.trim().toLowerCase().replace(/[ًٌٍَُِّْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه');
  const img=i=>`<img src="assets/items/item-${i.art}.webp" alt="" width="128" height="128" draggable="false">`;
  const state={selected:'',query:'',group:'الكل',paired:false,canSend:true};
  function shown(){
    const q=norm(state.query);
    return catalog.filter(i=>stock(i.itemKey)?.totalQuantity>0&&(state.group==='الكل'||state.group===i.group)&&(!q||norm(i.name+' '+i.group).includes(q)));
  }
  function tile(i){
    const k=i.itemKey,b=stock(k),held=b.reservedQuantity;
    return `<button class="pack-tile" type="button" data-tone="${i.tone}" data-${state.paired?'bag-item':'item'}="${k}" data-pack-key="${k}"
      ${narrow.matches?'aria-haspopup="dialog"':'aria-pressed="'+(state.selected===k)+'"'} aria-label="${escapeText(i.name)}، الكمية ${b.totalQuantity}${held?'، المحجوز '+held:''}">
      <span class="qty" dir="ltr">×${b.totalQuantity}</span>
      ${held?`<span class="pack-held" title="محجوز">${icon('lock')}${held}</span>`:''}
      <span class="pack-art">${img(i)}</span><strong>${escapeText(i.name)}</strong></button>`;
  }
  function extras(i){
    const pool=pools[i.itemKey];
    if(pool)return `<section class="pack-prizes"><h3>المكافآت المحتملة</h3>
      <div>${pool.map(k=>`<span title="${lookup(k).name}">${img(lookup(k))}<span>${lookup(k).name}</span></span>`).join('')}</div></section>`;
    const outcomes=options[i.itemKey];
    if(!outcomes)return '';
    return `<details class="pack-odds"><summary>${i.itemKey==='stream.dice_roll'?'نتائج الرمية':'احتمالات الربح'}${icon('chevron-down')}</summary>
      ${outcomes.map(([n,label])=>`<div><bdi dir="ltr">${n}</bdi><bdi>${label}</bdi></div>`).join('')}</details>`;
  }

 function controls(i){
   const k=i.itemKey,b=stock(k),give=i.canGift&&b.canGift!==false,instant=i.canSell&&b.canSell!==false;
   if(!available(k))return `<p class="pack-none">${icon('lock')}الكمية كلها محجوزة</p>`;
   const main=`<a class="btn primary" href="${twitchUrl}" target="_blank" rel="noopener noreferrer">${icon('brand-twitch')}استخدم من إكستنشن تويتش</a>`;
   const btn=(act,label,symbol)=>`<button type="button" data-act="${act}" data-key="${k}">${icon(symbol)}${label}</button>`;
   return `<div class="pack-actions">${main}<div class="pack-secondary">${give?btn('gift','إهداء','gift'):''}${i.canTrade?btn('trade','مقايضة','repeat'):''}${instant?btn('sell','بيع','coins'):''}</div></div>`;
 }
  function detail(i,sheet){
    if(!i)return '';
    const k=i.itemKey,b=stock(k),held=b.reservedQuantity;
    const sellable=i.canSell&&b.canSell!==false;
    const kind=i.group==='صناديق'?'صناديق':i.group==='تطوير'?'تطوير':'تفاعل البث';
    return `<article class="pack-detail" data-piece="${k}" data-tone="${i.tone}">
      <div class="piece-stage"><span class="piece-category">${icon(i.group==='صناديق'?'stack-2':i.group==='تطوير'?'sparkles':'bolt')}${kind}</span>
        <span class="piece-ring" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${img(i)}</div>
      <div class="piece-info">
        <div class="piece-heading"><h2 id="${sheet?'dialog-title':'piece-title'}" tabindex="-1">${escapeText(i.name)}</h2>
          ${!held&&!sellable?`<span>المتاح <b>${available(k)}</b></span>`:''}</div>
        <p class="piece-copy">${copy(i)}</p>
        ${held||sellable?`<dl class="piece-counts">
          ${held?`<div><dt>الكمية</dt><dd>${b.totalQuantity}</dd></div>`:''}
          <div><dt>${held?'المتاح':'الكمية المتاحة'}</dt><dd>${available(k)}</dd></div>
          ${held?`<div class="piece-held"><dt>المحجوز</dt><dd>${held}</dd></div>`:`<div><dt>سعر بيع الحبة</dt><dd class="piece-price"><img src="assets/items/reward-points.webp" alt="نقطة"><bdi dir="ltr">${amount(i.sellPrice)}</bdi></dd></div>`}
        </dl>`:''}
        ${extras(i)}${controls(i)}
      </div></article>`;
  }
  function card(){
    const host=$('[data-pack-panel]');
    if(!host)return;
    host.innerHTML=narrow.matches?'':detail(lookup(state.selected),false);
  }
  function update(){
    const root=$('[data-pack]');
    if(!root)return;
    const list=shown(),grid=root.querySelector('.pack-grid');
    if(!list.some(i=>i.itemKey===state.selected))state.selected=list[0]?.itemKey||'';
    root.querySelectorAll('[data-pack-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.packGroup===state.group)));
    root.querySelector('[data-pack-clear]').hidden=!state.query;
    root.querySelector('[data-pack-find]').setAttribute('aria-label',root.classList.contains('is-searching')&&matchMedia('(max-width:650px)').matches?'الرجوع للفئات':'فتح البحث');
    root.querySelector('.pack-count').textContent=catalog.filter(i=>stock(i.itemKey)?.totalQuantity>0).length;
    root.classList.toggle('pack-empty',!list.length);
    grid.innerHTML=list.map(tile).join('')||(session.items.some(i=>i.totalQuantity>0)?
      `<div class="pack-no-match">${icon('search')}<strong>ما لقينا غرض مطابق</strong><button type="button" data-pack-reset class="text-link">عرض كل الأغراض</button></div>`:
      `<div class="pack-no-match">${icon('backpack')}<strong>حقيبتك فاضية</strong></div>`);
    card();
 }
  function view(paired=false,canSend=true){
    state.paired=paired;state.canSend=canSend;
    return `<section class="pack" data-pack aria-label="أغراض الحقيبة">
      <div data-potato-link></div>
      <div data-rep-summary></div>
      <div class="pack-tools">
        <div class="pack-groups" role="group" aria-label="فئة الأغراض">
          ${groups.map((name,n)=>`<button type="button" data-pack-group="${name}">${n===0?'الكل <span class="pack-count"></span>':name}</button>`).join('')}
        </div>
        <button type="button" data-last-opening hidden></button>
        <div class="pack-find">
          <button class="pack-lens" type="button" aria-label="فتح البحث" data-pack-find><span class="open-find">${icon('search')}</span><span class="return-find">${icon('chevron-right')}</span></button>
          <input type="search" aria-label="ابحث في حقيبتي" placeholder="ابحث في حقيبتي" autocomplete="off" value="${escapeText(state.query)}">
          <button type="button" aria-label="مسح البحث" data-pack-clear hidden>${icon('x')}</button>
        </div>
      </div>
      <div class="pack-dice-last"></div>
      <div class="pack-split"><div class="pack-grid"></div><aside class="pack-side" data-pack-panel aria-label="تفاصيل الغرض" aria-live="polite"></aside></div>
      <div data-sale-history></div>
      <div data-rep-history></div>
      <div data-hand-history></div>
    </section>`;
  }
  function pick(k){
    if(!stock(k)?.totalQuantity||!lookup(k))return;
    state.selected=k;
    if(narrow.matches){
      modal(detail(lookup(k),true),'pack-sheet');
      popup.scrollTop=0;
      $('#dialog-title').focus({preventScroll:true});
    }else{
      for(const b of $$('[data-pack-key]'))b.setAttribute('aria-pressed',String(b.dataset.packKey===k));
      card();
    }

  }
 function reset(){
   state.group='الكل';state.query='';
   const box=$('[data-pack] input');if(box)box.value='';update();
 }
 document.addEventListener('input',e=>{if(e.target.matches('[data-pack] input')){state.query=e.target.value;update()}});
 document.addEventListener('click',e=>{
   const button=e.target.closest('[data-pack] button');if(!button)return;
   const d=button.dataset,pack=button.closest('[data-pack]');
   if(d.packGroup){state.group=d.packGroup;update()}
   if('packClear' in d||'packReset' in d)reset();
   if('packFind' in d){pack.classList.toggle('is-searching');if(pack.classList.contains('is-searching'))pack.querySelector('input').focus();else reset()}
 });
 narrow.addEventListener('change',update);
 return {pick,view,update,reset};
})();
