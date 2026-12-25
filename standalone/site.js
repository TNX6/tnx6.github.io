const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const appView=tnxApp.active;
let isMember=false;
let activePage='', stream=null, slots=savedSchedule(), upcoming=null, artworkOrder=[], notifyTimer, filter='الكل', tnxRealtime=null;
const viewNow=()=>Date.now();
const popup = $('#popup');
const content = $('#content');
const artDialog = $('#art-viewer');
const desktopArtwork = !appView && matchMedia('(min-width: 801px)').matches ? 'Mariyo.webp' : '';
const showcase = createShowcase(artworks,desktopArtwork);
const viewer = createArtViewer(artDialog, id => {
  tnxGalleryLikes.viewer(activePage,id);
  if (activePage === 'home') {
    if (id === 'gallery') id = 'home';
    else showcase.select(id);
  } else if (activePage !== 'gallery') return;
  if (location.protocol !== 'file:') history.replaceState(null,'','#'+id);

});
const readableNumber = n => Number(n).toLocaleString('en-US');
const escapeText = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const icon = name => `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24">${iconPaths[name]}</svg>`;
const outside = (href, text, classes = '') => `<a class="${classes}" href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;
const headings = {
  home:'الرئيسية', schedule:'جدول تنكس', 'manage-events':'إدارة الجدول', ranking:'لوحة الصدارة', winners:'الفائزون',
  gallery:'معرض الرسمات', items:'دليل الأغراض', badges:'البادجات', profile:'دخول البروفايل',
  'profile-v2':'بروفايلي', achievements:'بادجاتي', streak:'الستريك', mail:'البريد', trades:'المقايضات', crafting:'الكرافت'
};
headings.market='سوق الأعضاء';
Object.assign(headings,{more:'المزيد',alerts:'الإشعارات',settings:'إعدادات الحساب',capacity:'تطوير البريد',chat:'شات البث'});
const memberPages = ['profile-v2','achievements','streak','mail','trades','crafting'];
const nav = $('#navigation');
const dropdown = $('#links');
const community = $('#community');

function inform(text,tone) {
  const toast = $('#toast');
  clearTimeout(notifyTimer);
  toast.dataset.tone=tone||(/(?:تعذّر|ما يكفي|خطأ|غير متاحة|فشل)/.test(text)?'error':/تأكيد|انتظر|راجع/.test(text)?'info':'success');
  toast.innerHTML=icon(({error:'info-circle',info:'clock',success:'circle-check'})[toast.dataset.tone])+'<span>'+escapeText(text)+'</span>';
  (document.querySelector('dialog[open]')||document.body).appendChild(toast);
  toast.hidden = false;
  notifyTimer = setTimeout(() => { toast.hidden = true;document.body.appendChild(toast) }, toast.dataset.tone==='error'?5200:3200);
}

function modal(html, kind = '') {
  $('#detail').innerHTML = html;
  popup.className = kind;
  if (!popup.open) popup.showModal();
  popup.scrollTop=0;
  const title=$('#dialog-title');
  if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
}

function closeMenus() {
  dropdown.hidden = true;
  nav.classList.remove('opened');
  community.setAttribute('aria-expanded','false');
  $('#menu').setAttribute('aria-expanded','false');
}


function updateAccount(){
  const link=$('#account');
  link.href='#profile-v2';
  link.innerHTML=(isMember?avatarHTML('member-avatar'):icon('user-circle'))+'بروفايلي';
  const unread=session.unread||0;
  const bell=$('#notification-bell');
  const activity=typeof tnxCommerce==='undefined'?pendingMarket():tnxCommerce.pending();
  bell.classList.toggle('pending',!!unread||activity);
  bell.setAttribute('aria-label',unread?'الإشعارات، '+unread+' رسائل غير مقروءة':'الإشعارات');
  if(activity&&!unread)bell.setAttribute('aria-label','الإشعارات، تحديثات السوق والمقايضات');
  liveBell.header();
  if(appView)tnxApp.account(isMember,unread||Number(activity));
}
function socialLinks() {
  return '<div class="socials">' + social.map(([symbol,name,url]) =>
    `<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${name}" title="${name}">${icon(symbol)}</a>`
  ).join('') + '</div>';
}

function heading(label) {
  return `<h2 class="section-title">${label}</h2>`;
}

function homeView() {
  return `<section class="hero" aria-labelledby="stream-title">
    <div class="wrap hero-inner">
      <div class="stream-copy">
        <div id="stream-copy"></div>
        ${appView?'':socialLinks()}
      </div>
      <div id="hero-media"></div>
    </div>
  </section>
  <div class="wrap home-content">
    <section class="schedule-area">
      <div class="section-row">${heading('باقي المواعيد')}<a class="text-link" href="#schedule">الجدول كامل ${icon('chevron-left')}</a></div>
      <div class="day-strip" id="day-strip" aria-busy="true"></div>
    </section>
    <section class="community-shortcuts">
      ${heading('مجتمع تنكس')}
      <div class="shortcuts">
      ${[['ranking','trophy','لوحة الصدارة','النقاط ووقت المشاهدة'],['badges','award','البادجات','دليل البادجات وشروطها'],['winners','confetti','الفائزون','جوائز ومسابقات تنكس']].map(([route,symbol,label,desc])=>
        `<a href="#${route}" class="shortcut jump-${route}"><span class="shortcut-icon">${icon(symbol)}</span><div><strong>${label}</strong><small>${desc}</small></div>${icon('chevron-left')}</a>`).join('')}
      </div>
    </section>
  </div>`;
}

function timeLabel(stamp) {
  const [time, period] = timeText(stamp).split(' ');
  return `<span class="hour"><bdi dir="ltr">${time}</bdi> <span>${period}</span></span>`;
}

function namedHeading(row) {
  return `<h1 id="stream-title" class="named-appointment${row.title.length>22?' long-title':''}"><bdi>${escapeText(row.title)}</bdi></h1>`;
}

function appointmentInvitation(row) {
  const detail = row.entries.map(e=>e.details).filter(Boolean).join(' · ');
  return detail?`<p class="topic invitation" dir="auto">${escapeText(detail)}</p>`:'';
}

function namedAppointment(row,flag) {
  const date = row.start ?? Date.parse(row.date+'T00:00:00+03:00');
  const relative = relativeDay(date,viewNow());
  const dayLabel = ['اليوم','بكرا'].includes(relative) ? relative : relative+'، '+dateText(date);
  const action = row.stream ? outside(twitchUrl,icon('brand-twitch')+'قناة تويتش','btn secondary')
    : `<a class="btn secondary" href="#schedule-${row.date}">${icon('calendar-event')}تفاصيل الموعد</a>`;
  const nextStream = !row.stream && slots.find(s=>s.start>viewNow() && s.start!==stream?.finishedStart);
  return `<div class="eyebrow">${icon(row.stream?'broadcast':'calendar-event')}الموعد الجاي ${flag}</div>
    ${namedHeading(row)}
    <div class="appointment-timing">
      <time datetime="${row.date}" title="${dateText(date)}">${dayLabel}</time>
      ${row.time?`<time class="appointment-hour" datetime="${row.date}T${row.time}:00+03:00">${timeLabel(row.start)}</time><small>بتوقيت السعودية</small>`:'<small>الوقت يُحدّد لاحقًا</small>'}
    </div>
    ${appointmentInvitation(row)}
    <div class="hero-actions">${tnxEvents.homeSaveButton(row)}${action}</div>
    ${nextStream?`<a href="#schedule" class="source-message next-stream">${icon('broadcast')} البث القادم ${relativeDay(nextStream.start,viewNow())} ${timeLabel(nextStream.start)}</a>`:''}`;
}


let checking=true,roomOpening=false,visibleHero=false,revision=0;
function heroContent(){
 if(stream?.live && !stream.stale){
   const named=upcoming?.live&&upcoming.entries?.length;
   const title=named?upcoming.title:'تنكس لايف';
   return `<div class="eyebrow on-air"><span class="pulse"></span>مباشر على تويتش</div>
    <h1 id="stream-title" class="named-appointment"><bdi>${escapeText(title)}</bdi></h1>
    <p class="topic" dir="auto">${escapeText(stream.title||stream.game||'')}</p>
    <div class="hero-actions">${outside(twitchUrl,icon('brand-twitch')+'شاهد البث','btn primary')}<a class="btn secondary" href="#schedule">${icon('calendar-week')}جدول تنكس</a></div>`
 }
 const flag='';
 const calendarButton=`<a class="btn secondary" href="#schedule">${icon('calendar-week')}جدول تنكس</a>`;
 const warning=(!stream||stream.stale)&&!checking?'<small class="source-message">تعذّر التحقق من حالة البث. الموعد حسب الجدول.</small>':'';
  if (upcoming?.entries.length) return namedAppointment(upcoming,flag)+warning;
  const slot = upcoming?.stream;
  if (!slot) {
    return `<div class="eyebrow">${icon('broadcast')} البث القادم ${flag}</div>
      <h1 id="stream-title" class="narrow-title">بانتظار الموعد</h1>
      <p class="topic">تقدر تتابع جديد البثوث على تويتش.</p>
      <div class="hero-actions">${outside(twitchUrl,icon('brand-twitch')+'قناة تويتش','btn primary')}${calendarButton}</div>`;
  }
  const when = relativeDay(slot.start,viewNow());
  const date = (['اليوم','بكرا'].includes(when) ? dayNames[localDate(slot.start).getUTCDay()]+'، ' : '') + dateText(slot.start);
  const status = checking ? 'نتحقّق من حالة البث…' : 'البث القادم';
  return `<div class="eyebrow">${icon('broadcast')}${status} ${flag}</div>
    <h1 id="stream-title" class="${when.length>5?'long-weekday':''}">${when} <em>${timeLabel(slot.start)}</em></h1>
    <div class="when"><span>${icon('calendar-event')}${date}</span><i></i><span>${icon('clock')}بتوقيت السعودية</span></div>
    <div class="hero-actions">
      ${tnxEvents.homeSaveButton(upcoming)}
      ${outside(twitchUrl,icon('brand-twitch')+'قناة تويتش','btn secondary')}
    </div>
    ${warning}`;
}

function refreshHero(){
 const block=$('#stream-copy'),media=$('#hero-media');
 if(!block||!media)return;
 const body=heroContent();
 if(body!==block.dataset.version){block.innerHTML=body;block.dataset.version=body}
 if(!media.childElementCount)gallery(media);
 syncPlayer();
}
function gallery(media){
 if(!media.isConnected)return;
 media.closest('.hero').classList.remove('is-playing');
 showcase.unmount();media.innerHTML=showcase.markup(icon);
 showcase.mount(media.querySelector('.showcase'),viewer);
}
const canWatch=()=>navigator.onLine!==false&&siteBudget.level<3&&activePage==='home'&&visibleHero&&stream?.live&&!stream.stale&&!document.hidden;
document.addEventListener('tnx-budget',()=>syncPlayer());
function stopRoom(){
 const old=tnxRealtime;tnxRealtime=null;
 if(!old)return;
 old.close();const media=$('#hero-media');if(media)gallery(media);
}
async function syncPlayer(){
 if(!canWatch()){stopRoom();return}
 if(tnxRealtime||roomOpening)return;
 roomOpening=true;
 try{
  const {createTnxRealtime}=await import('/tnx/realtime.js');
  if(!canWatch())return;
  const room=createTnxRealtime('wss://api.tnx6.xyz/api/site-hub/watch',state=>{
    const media=$('#hero-media');
    if(tnxRealtime!==room||!media)return;
    if(!state?.enabled||room.seen(state.start))return gallery(media);
    showcase.unmount();media.closest('.hero').classList.add('is-playing');
    room.mount(media,{gallery:()=>gallery(media),changed:()=>{}});
  });
  tnxRealtime=room;
 } catch {stopRoom()} finally{roomOpening=false}
}
const observer=new IntersectionObserver(([e])=>{if(e.target.isConnected){visibleHero=e.isIntersecting;syncPlayer()}});
function pageHeading(title, hint = '') {
  return `<div class="page-heading">
    <a class="back" href="#home">${icon('chevron-right')}الرئيسية</a>
    <h1>${title}</h1>${hint ? '<p>'+hint+'</p>' : ''}
  </div>`;
}

let refreshTime=0;
async function refreshCalendar(){
 if(document.hidden||Date.now()-refreshTime<120000)return;
 refreshTime=Date.now();
 try{slots=await publicTwitchCalendar();tnxEvents.setStreams(slots,true)}
 catch{slots=savedSchedule();tnxEvents.setStreams(slots,false)}
}
const normalize = text => text.trim().toLowerCase().replace(/[ًٌٍَُِّْـ!]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه');

function explorer(placeholder, groups = []) {
  return `<div class="explorer">
    <label class="search">${icon('search')}<input id="search" type="search" autocomplete="off" placeholder="${placeholder}" aria-label="${placeholder}"></label>
    ${groups.length ? `<div class="filters">${['الكل',...new Set(groups)].map(name =>
      `<button data-filter="${name}" aria-pressed="${filter===name}">${name}</button>`).join('')}</div>` : ''}
  </div><div id="results"></div>`;
}

function itemView() {
  return `<div class="wrap page">${pageHeading('دليل الأغراض','تعرّف على أغراض إكستنشن تنكس واستخدام كل واحد.')}
    ${explorer('ابحث عن غرض',catalog.map(i=>i.group))}</div>`;
}

function itemTile(item) {
  const owned = activePage === 'profile-v2' && session.items.find(i => i.itemKey === item.itemKey);
  return `<button class="item-tile" data-item="${item.itemKey}">
    ${owned ? `<span class="qty" dir="ltr">× ${owned.totalQuantity}</span>`:''}
    <img src="assets/items/item-${item.art}.webp" alt="" loading="lazy">
    <strong>${item.name}</strong>
    ${owned?.reservedQuantity ? `<span class="reserve">${owned.reservedQuantity} محجوز</span>` : ''}
  </button>`;
}

function galleryView() {
  const first = ['kanai.webp','flory.webp','Mariyo.webp','Flory4.webp','anyang_chii.webp','NORH.webp'];
  artworkOrder = [...new Set([...first.map(file => artworks.find(a=>a.file===file)), ...artworks])].filter(Boolean);
  return `<div class="wrap page">${pageHeading('معرض الرسمات',artworks.length + ' رسمة من ' + new Set(artworks.map(a=>a.twitch)).size + ' رسّام في مجتمع تنكس')}
    <div class="explorer gallery-tools">
      <label class="search">${icon('search')}<input type="search" id="search" aria-label="ابحث باسم الرسّام" placeholder="ابحث باسم الرسّام"></label>
      <select id="art-filter" aria-label="تصفية حسب الرسام">
        <option value="">كل الرسّامين</option>
        ${[...new Set(artworks.map(a=>a.artist))].sort((a,b)=>a.localeCompare(b,'ar')).map(name=>'<option>'+name+'</option>').join('')}
      </select>
      ${tnxGalleryLikes.tools()}
      <small id="art-results" role="status"></small>
    </div>
    <div id="results"></div></div>`;
}

function artTile(art) {
  return `<button class="art-tile" data-art="${artworkOrder.indexOf(art)}">
    <img src="assets/gallery/${art.file}" alt="رسمة ${art.artist}" loading="lazy">
    <span>${art.artist} <small dir="ltr">@${art.twitch}</small></span>
  </button>`;
}

let displayedArt = [];
function renderResults() {
  const target = $('#results');
  if (!target) return;
  const value = normalize($('#search').value);
  const matches = (...parts) => normalize(parts.join(' ')).includes(value);
  const byGroup = entry => filter === 'الكل' || entry.group === filter;
  let cells;
  if (activePage === 'gallery') {
    const artist = $('#art-filter').value;
    displayedArt = artworkOrder.filter(art => (!artist || artist === art.artist) && matches(art.artist, art.twitch, art.discord));
    tnxGalleryLikes.sort(displayedArt);
    $('#art-results').textContent = displayedArt.length + ' من ' + artworks.length;
    cells = tnxGalleryLikes.tiles(displayedArt,artTile);
    target.className = 'art-list';
  } else {
    const mine = activePage === 'profile-v2';
    const list = mine ? catalog.filter(c=>session.items.some(s=>s.itemKey===c.itemKey && s.totalQuantity>0)) : catalog;
    cells = list.filter(c => byGroup(c) && matches(c.name,c.description)).map(itemTile);
    target.className = 'items-grid';
  }
  target.innerHTML = cells.join('') || `<div class="empty" role="status">ما لقينا نتيجة <button class="text-link" data-action="reset">مسح البحث</button></div>`;
}

function soundWaves() {
  // Fine amplitude contours on a dark studio backdrop.
  const strokes = Array.from({length:44}, (_,i)=>{
    const d = i/43;
    return '<path d="M-40 ' + (80+170*d) + ' C100 '+ (410-520*d) +' 184 '+(272-360*d)+' 300 '+(148+36*d)+' S435 '+(24+390*d)+' 582 '+(152-48*d)+' S770 '+(150+35*d)+' 985 142"/>';
  }).join('');
  return '<svg class="signal" aria-hidden="true" viewBox="0 0 1000 300" preserveAspectRatio="none">' +
    '<defs><linearGradient id="signal-ink"><stop stop-color="#e07fff"/><stop offset=".14" stop-color="#9a65ff"/><stop offset=".34" stop-color="#ffc571"/><stop offset=".51" stop-color="#e16f31"/><stop offset=".77" stop-color="#6635b0" stop-opacity=".16"/><stop offset="1" stop-opacity="0"/></linearGradient></defs>'+
    '<g fill="none" stroke="url(#signal-ink)" stroke-width="1.15" opacity=".78">'+strokes+'</g></svg>';
}

function profileView(tab,detailId='') {
  const {account, progression} = session;

  const info = [
    ['profile-v2','backpack','حقيبتي'],
    ['achievements','award','بادجاتي'],
    ['streak','flame','الستريك'],
    ['mail','mail','البريد'],
    ['trades','repeat','المقايضات'],
    ['crafting','stack-2','الكرافت']
  ];
  const pct = Math.min(100, Math.round(progression.currentLevelXp * 10000 / progression.nextLevelXp) / 100);
  return `<div class="wrap profile page${tab==='mail'?' mail-page':''}${tab==='trades'?' reading-trade':detailId?' reading-mail':''}">
    <section class="member-card">
      <div class="member-info" id="member-cover">
        <div class="member-summary">
          <span class="portrait member-avatar" aria-hidden="true">${avatarPicture()}</span>
          <div><div class="member-name"><h1>${escapeText(account.displayName)}</h1><button class="icon-button prefs" type="button" aria-label="إعدادات الحساب" data-act="prefs">${icon('adjustments-horizontal')}</button></div>
            <bdi dir="ltr">@${escapeText(account.handle)}</bdi>
          </div>
        </div>
        <div class="xp-track" ${session.hasStats?"":"hidden"}>
          <div><strong>${icon('bolt')} المستوى ${progression.level}</strong><bdi dir="ltr">${readableNumber(progression.currentLevelXp)} / ${readableNumber(progression.nextLevelXp)} XP</bdi></div>
          <progress value="${pct}" max="100" aria-label="التقدم للمستوى الجاي">${pct}%</progress>
          <small>باقي <bdi dir="ltr">${readableNumber(Math.max(0,progression.nextLevelXp-progression.currentLevelXp))} XP</bdi> للمستوى ${progression.level+1}</small>
        </div>
      </div>
      <div class="member-counts">
        <div><img alt="" src="assets/items/reward-points.webp"><span>نقاطي<strong data-profile-points>${session.points==null?"—":readableNumber(session.points)}</strong></span></div>
        <div>${icon('flame')}<span>${session.streak.count==null?'خبرة الستريك':'الستريك'}<strong>${session.streak.count??(session.streak.earnedXp==null?'—':readableNumber(session.streak.earnedXp))}</strong></span></div>
        <div>${icon('clock')}<span>المشاهدة<strong>${session.watchHours} س</strong></span></div>
        <div>${icon('award')}<span>بادجاتي<strong>${session.hasStats?session.badges.length:"—"}</strong></span></div>
      </div>
    </section>
    <div id="event-owner-link" hidden></div>
    <nav class="tabs" aria-label="أقسام البروفايل">
      ${info.map(([id,symbol,label])=>`<a href="#${id}" ${id===tab?'aria-current="page"':''}>${icon(symbol)}${label}${id==='mail' && session.mail.some(m=>!m.read)?'<i class="mail-dot" aria-label="رسالة جديدة"></i>':''}</a>`).join('')}
    </nav>
    <div class="profile-body">${profileContent(tab,detailId)}</div>
    <div class="profile-foot">${tab==='profile-v2'?'<a class="text-link" href="#items">'+icon('book')+'دليل الأغراض</a>':''}<button class="text-link" data-action="extension">${icon('info-circle')}كيف ترتبط حقيبتي بتويتش؟</button>
      <a class="text-link" href="#gallery">معرض الرسمات</a></div>
  </div>`;
}

function guestView() {
  return `<div class="wrap page">
    <section class="guest">${soundWaves()}
      <div class="guest-text">
        <h1>حيّاك في تنكس</h1><p>ادخل بحساب تويتش عشان تشوف مستواك وحقيبتك وبادجاتك.</p>
        <a class="btn primary sign-in" href="https://api.tnx6.xyz/auth/twitch/login" data-act="sign-in">${icon('brand-twitch')}تسجيل الدخول بتويتش</a>
        <a class="btn secondary" href="#home">تصفّح كزائر</a>
      </div></section></div>`;
}
function extensionDetail() {
  modal(`<div class="dialog-symbol">${icon('brand-twitch')}</div>
    <h2 id="dialog-title">حقيبتك في تويتش</h2>
    <p>تقدر تستخدم أغراضك وتبيعها وترسل المقايضات هنا أو من الإكستنشن. عرض الغرض في السوق يحجزه في الاثنين إلى أن ينباع أو ينتهي العرض أو تلغيه.</p>
    <p>حقيبتك مرتبطة بنفس الحساب. الأغراض المحجوزة في عملية معلّقة ما تدخل ضمن الكمية المتاحة.</p>
    ${outside(twitchUrl,'فتح القناة على تويتش','btn primary full')}`);
}

function changeCategory(category) {
  filter = category;
  $$('[data-filter]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filter === category)));
  renderResults();
}

document.addEventListener('click',event => {
  const button = event.target.closest('button,a');
  if (button?.id === 'menu') {
    const open = !nav.classList.contains('opened');
    closeMenus();
    nav.classList.toggle('opened',open);
    button.setAttribute('aria-expanded',String(open));
    return;
  }
  if (button === community) {
    dropdown.hidden = !dropdown.hidden;
    community.setAttribute('aria-expanded',String(!dropdown.hidden));
    return;
  }
  closeMenus();
  if (!button) return;
  if (button.classList.contains('skip')) {
    event.preventDefault();
    content.focus();
    return;
  }
  if (button.hash === '#' + activePage && button.getAttribute('href')?.startsWith('#')) window.scrollTo(0,0);
  const d = button.dataset;
  if (d.item) openItem(d.item);
  if (d.filter) changeCategory(d.filter);
  if (d.art !== undefined) viewer.open(displayedArt,artworkOrder[Number(d.art)]);
  switch (d.action) {
    case 'close': popup.close(); break;
    case 'extension': extensionDetail(); break;
    case 'reset':
      $('#search').value = '';
      if ($('#art-filter')) $('#art-filter').value = '';
      changeCategory('الكل');
      $('#search').focus();
      break;
  }
});
popup.addEventListener('click', event => {if (event.target === popup) popup.close();});
document.addEventListener('change',event=>{if(event.target.id==='art-filter') renderResults();});
document.addEventListener('input',event=>{if (event.target.id==='search') renderResults();});
document.addEventListener('keydown',event=>{
  if (event.key==='Escape' && !popup.open) closeMenus();
});
