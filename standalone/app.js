// The phone and the browser use the same page renderer, gallery, appointments and inventory.
const tnxApp=(()=>{
  const simulated=false;
  const active=navigator.standalone===true || matchMedia('(display-mode: standalone)').matches;
  const tabs=[
    ['home','الرئيسية','home'],
    ['schedule','الجدول','calendar-week'],
    ['gallery','المعرض','photo'],
    ['profile','بروفايلي','user-circle'],
    ['more','المزيد','grid']
  ];
  const drawn={
    home:'<path d="m3 10 8-7a1.5 1.5 0 0 1 2 0l8 7v9a2 2 0 0 1-2 2h-4v-6a1.5 1.5 0 0 0-1.5-1.5h-3A1.5 1.5 0 0 0 9 15v6H5a2 2 0 0 1-2-2Z"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="2.2"/><rect x="14" y="3" width="7" height="7" rx="2.2"/><rect x="3" y="14" width="7" height="7" rx="2.2"/><rect x="14" y="14" width="7" height="7" rx="2.2"/>'
  };
  const tabIcon=name=>drawn[name]?
    `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${drawn[name]}</svg>`:icon(name);
  const row=(href,symbol,text,extra='')=>`<a class="app-row" href="${href}" ${extra}>
    ${icon(symbol)}<span>${text}</span>${icon(extra?'external-link':'chevron-left')}</a>`;
  function mount(){
    if(!active)return;
    document.documentElement.classList.add('tnx-app');
    content.insertAdjacentHTML('afterend',`<nav class="app-nav" aria-label="التنقل السفلي">
      ${tabs.map(([id,text,symbol])=>`<a data-section="${id}" href="#${id}"><span>${tabIcon(symbol)}</span>${text}</a>`).join('')}
    </nav>`);
  }
  function account(member,count){
    $('.app-nav [data-section="profile"]').href=member?'#profile-v2':'#profile';
    if(simulated && location.protocol!=='file:' && window.parent!==window) {
      window.parent.postMessage({action:'app-unread',count:member?count:0},location.origin);
    }
  }
  function select(id,memberRoutes){
    const section=memberRoutes.includes(id)||id==='manage-events'?'profile':
      tabs.some(tab=>tab[0]===id)?id:'more';
    for(const link of $$('.app-nav a')) {
      if(link.dataset.section===section || link.hash==='#'+id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    document.body.dataset.appPage=id;
  }
  function more(){
    return `<div class="wrap page app-more"><h1>المزيد</h1>
      <div class="app-group">
        ${row('#ranking','trophy','لوحة الصدارة')}
        ${row('#badges','award','البادجات')}
        ${row('#winners','confetti','الفائزون')}
        ${row('#items','backpack','دليل الأغراض')}
        ${typeof marketTrial!=='undefined'&&marketTrial&&isMember?row('#market','coins','سوق الأعضاء'):''}
        ${row('#alerts','bell','إعدادات التنبيهات')}
      </div>
      <h2>روابط تنكس</h2>
      <div class="app-group">
        ${row(twitchUrl,'brand-twitch','قناة تويتش','target="_blank" rel="noopener noreferrer"')}
        ${$$('#links a[target="_blank"]').map(a=>a.outerHTML).join('')}
        <button class="app-row" data-action="extension">${icon('device-gamepad-2')}<span>إكستنشن تنكس</span>${icon('chevron-left')}</button>
      </div>
      ${socialLinks()}
    </div>`;
  }
  return {active,mount,account,select,more};
})();
