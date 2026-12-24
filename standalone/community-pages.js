const tnxCommunity=(()=>{
  // Public display metadata from Twitch extension 0.1.1. Only the account
  // source can confirm ownership. Reaching a target is not a receipt.
  const categories={attendance:'الحضور',quiz:'الكويز',points:'النقاط',streak:'الستريك',status:'المكانة',law:'المحكمة',awards:'الجوائز',special:'أخرى'};
  const levels={Common:2500,Rare:6500,Epic:12500,Legendary:18500,Mythic:25000,TOP:35000};
  const badgeInfo=new Map();
  function define(key,label,kind,how,tier,goal=0){
    badgeInfo.set(key,{key,label,kind,how,tier,goal,xp:levels[tier]||0,position:badgeInfo.size});
  }
  const tiers=['Common','Rare','Epic','Legendary','Mythic','Mythic'];
  [15,30,60,100,150].forEach((n,i)=>define(n+'d','حضور '+n+' يوم','attendance','سجّل حضورك في '+n+' يوم بث مختلف.',tiers[i],n));
  [50,150,300,600,1000].forEach((n,i)=>define(n+'q',n+' إجابة صحيحة','quiz','جاوب صح على '+n+' سؤال في الكويز.',tiers[i],n));
  ['100k','250k','500k','1m','3m','5m'].forEach((key,i)=>{
    const n=parseInt(key,10)*(key.endsWith('m')?1000000:1000);
    define(key,'رصيد '+key.toUpperCase(),'points','ارفع رصيدك إلى '+n.toLocaleString('en-US')+' نقطة.',tiers[i],n);
  });
  define('watch-streak-100','ستريك 100','streak','وصّل سلسلة المشاهدة في تويتش إلى ستريك 100.',null,100);
  define('king','ملك القناة','status','يُمنح من نظام ملك نقاط القناة.','Mythic');
  define('vip','VIP','status','يمنحه تنكس لأعضاء مميزين في المجتمع.','Rare');
  define('law','رخصة محامي','law','تحصل عليه عند تفعيل دور المحامي.','Epic');
  for(const [key,label] of Object.entries({'best vip':'أفضل VIP','best mod':'أفضل مود','best chater':'أفضل متفاعل','best follower':'أفضل متابع','best sup':'أفضل داعم','best dessert':'أفضل Dessert'})){
    define(key,label,'awards','يُمنح للفائز بجائزة «'+label+'» في جوائز مجتمع تنكس.','TOP');
  }
  // Only published rankings may appear in the list, member cards and shared results.
  const boards={points:'النقاط',watchtime:'وقت المشاهدة'};
  let data,publicDirectory,volatile=false,loadedAt=0,loading,byId,people,offset=20,category='points',type='all',search='',member='',page;
  let badgeState='all';
  const code=s=>s.trim().toLowerCase();
  const safe=s=>escapeText(s);
  const asset=name=>picture(name)||'assets/community/'+encodeURIComponent(name);
  const includes=(q,...parts)=>normalize(parts.join(' ')).includes(normalize(q).replace(/^@/,''));
  const matches=(id,q)=>includes(q,id,data.members[id].name);
  const badgeTitle=b=>badgeInfo.get(code(b.name))?.label||b.name;
  const group=b=>badgeInfo.get(code(b.name))?.kind||'special';
  const title=id=>`<bdi dir="auto">${safe(data.members[id].name)}</bdi>`;
  const unavailable=()=>'<div class="empty" role="status">تعذّر تحميل بيانات المجتمع. <button class="text-link" data-hub="retry">أعد المحاولة</button></div>';
  const nothing=(label='ما لقينا نتائج مطابقة')=>`<div class="hub-empty">${icon('search')}<h3>${label}</h3><button class="text-link" data-hub="clear">مسح الفلاتر</button></div>`;
  const portrait=m=>m.avatar?asset(m.avatar):'';
  function avatar(id){
    const m=data.members[id],image=portrait(m),initial=safe(Array.from(m.name)[0]?.toUpperCase()||'؟');
    return `<span class="public-avatar" data-fallback="${initial}">${image?`<img alt="" loading="lazy" src="${safe(image)}">`:initial}</span>`;
  }
  function score(key,value) {
    if(key==='watchtime')return value.replace(/(\d+)d/g,'$1 ي').replace(/(\d+)h/g,'$1 س').replace(/(\d+)min/g,'$1 د').replace(/(\d+)s/g,'$1 ث');
    return /^\d+$/.test(value)?readableNumber(value):value;
  }
  function duration(seconds){
    const minutes=Math.floor(seconds/60);
    return [[Math.floor(minutes/1440),'ي'],[Math.floor(minutes/60)%24,'س'],[minutes%60,'د']]
      .filter(([n])=>n).map(([n,u])=>n+' '+u).join(' ')||'0 د';
  }
  function applyBoard(key){
    const live=rankStream.tables[key];
    if(!live||!data)return;
    const all=Array.from(live.values()).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:a[0]>b[0]?1:0));
    for(const [id] of data.boards[key])if(!live.has(id)){
      delete data.members[id][key];
      if(key==='watchtime')delete data.members[id].minutes;
    }
    data.boards[key]=all.map(([id,n,name],i)=>{
      const m=data.members[id]??={name:name||id};
      if(name)m.name=name;
      const value=key==='watchtime'?duration(n):readableNumber(n);
      if(key==='watchtime')m.minutes=Math.floor(n/60);
      else if(m.metrics)m.metrics[0]=n;
      m[key]={rank:i+1,value};
      return [id,value];
    });
  }
  function showStatus(){
    const badge=$('#rank-status');if(!badge)return;
    const [mode,label]=rankStream.describe(category);
    if(badge.dataset.state===mode)return;
    badge.dataset.state=mode;badge.textContent=label;
  }
  function newScores(key,animate){
    const target=$('#hub-results');
    if(!data||page!=='ranking'||!target)return;
    const visible=category===key;
    const before=visible&&animate?rankMotion.capture(target):null;
    const ranks=before?new Map(data.boards[key].map(([id],i)=>[id,i+1])):null;
    applyBoard(key);
    const sheet=$('.member-sheet[data-people]');
    if(sheet&&popup.open){
      const ids=sheet.dataset.people.split(',');
      const dl=sheet.querySelector('.member-metrics');
      if(dl)dl.innerHTML=Object.keys(boards).filter(k=>data.boards[k].length)
        .map(k=>ids.map(id=>memberMetric(k,data.members[id])).join('')).join('');
      const copy=sheet.querySelector('.member-copy'),m=data.members[ids[0]];
      if(copy)copy.dataset.value=[m.name,...Object.keys(boards).filter(k=>m[k]).map(k=>boards[k]+' #'+m[k].rank+' · '+m[k].value),'TNX6'].join(' | ');
    }
    if(!visible)return;
    const html=rankList();
    if(html===target.rankHTML)return;
    const focus=target.contains(document.activeElement)?document.activeElement.dataset:null;
    const y=window.scrollY;
    target.innerHTML=target.rankHTML=html;
    if(focus){
      const same=[...target.querySelectorAll('button')].find(el=>el.dataset.hub===focus.hub&&el.dataset.value===focus.value);
      (same||$('#hub-search'))?.focus({preventScroll:true});
    }
    if(before){
      if(Math.abs(window.scrollY-y)>1)window.scrollTo({top:y,behavior:'instant'});
      rankMotion.move(target,before,ranks);
    }
  }
  function useDirectory(next){
    if(data===next){
      if(page==='ranking')for(const k of Object.keys(boards))applyBoard(k);
      return;
    }
    data=next;
    if(!data)return;
    const badges=data.badges;
    byId=new Map(badges.map(b=>[code(b.name),b]));
    for(const key of badgeInfo.keys())if(!byId.has(key))byId.set(key,{name:key,guideOnly:true});
    people=Object.keys(data.members).filter(id=>data.members[id].earned);
    for(const k of Object.keys(boards)){
      data.boards[k].forEach(([id,value],i)=>{data.members[id][k]={rank:i+1,value:score(k,value)}});
      applyBoard(k);
    }
  }
  async function load(){
    const result=await directory();
    if(result){publicDirectory=result;volatile=false}
    return publicDirectory;
  }
  function view(){
    if(activePage==='winners')return `<div class="wrap page hub winners-hall">
      <div class="win-heading">${pageHeading(headings.winners)}<div id="win-search"></div></div>
      <div id="hub-body" aria-busy="true"><p class="empty">جاري تحميل الفائزين…</p></div></div>`;
    if(activePage==='badges')return `<div class="wrap page hub badge-book">
      <div class="book-head">${pageHeading(headings.badges)}<div id="book-search"></div></div>
      <div id="hub-body" aria-busy="true"><p class="empty">جاري تحميل البادجات…</p></div></div>`;
    return `<div class="wrap page hub">
      ${pageHeading(headings[activePage])}
      <div id="hub-body" aria-busy="true"><p class="empty">جاري تحميل البيانات…</p></div>
    </div>`;
  }
  function field(id,label){
    return `<label class="search">${icon('search')}<input id="${id}" type="search" autocomplete="off" placeholder="${label}" aria-label="${label}" value="${id==='hub-search'?safe(search):''}"></label>`;
  }
  function choices(list,active,action){
    return `<div class="hub-choices">${Object.entries(list).map(([k,label])=>`<button data-hub="${action}" data-value="${safe(k)}" aria-pressed="${active===k}">${safe(label)}</button>`).join('')}</div>`;
  }
  function controls(){
    const main=$('#hub-body');
    if(!main)return;
    if(page==='winners'){
      const winners=data.winners.map(w=>{
        const p=data.members[w.id];
        return {...w,name:p.name,portrait:portrait(p)};
      });
      tnxWinners.mount(winners,{members:true,offline:volatile});
      return;
    }
    if(page==='badges'){
      const box=$('#book-search');
      if(box)box.innerHTML=field('hub-search',member?'ابحث عن بادج':'ابحث عن بادج أو عضو');
      main.innerHTML='<div id="hub-results"></div>';
      render();
      return;
    }
    const title='ابحث باسم العضو',options=choices(boards,category,'board');
    main.innerHTML=`<div class="hub-tools ranking-tools">${options}<span id="rank-status" role="status"></span>${field('hub-search',title)}</div><div id="hub-results"></div>`;
    showStatus();
    render();
  }
  const openMember=id=>`data-hub="member" data-value="${safe(id)}"`;
  function rankList(){
    const all=data.boards[category],q=search.trim(),rows=q?all.filter(([id])=>matches(id,q)):all;
    if(!all.length)return `<div class="hub-empty">${icon('trophy')}<h3>ما فيه نتائج حاليًا</h3><p>بتظهر الأسماء هنا أول ما تنزل النتائج.</p></div>`;
    if(!rows.length)return nothing('ما لقينا عضو بهذا الاسم');
    const podium=!q&&all.length>=3;
    const leaders=podium?`<div class="podium">${[1,0,2].map(i=>{
      const id=all[i][0],item=data.members[id][category];
      return `<button class="place place-${i+1}" data-rank="${i+1}" ${openMember(id)}><span class="place-icon">${icon(i?'medal':'crown')}</span>${avatar(id)}<span class="position">${i+1}</span><strong>${title(id)}</strong><bdi dir="rtl">${safe(item.value)}</bdi></button>`;
    }).join('')}</div>`:'';
    const list=rows.slice(podium?3:0,offset).map(([id])=>{
      const r=data.members[id][category];
      return `<button class="rank-row" data-rank="${r.rank}" ${openMember(id)}><bdi class="rank-number" dir="ltr"><span>#${r.rank}</span></bdi>${avatar(id)}<strong>${title(id)}</strong><bdi dir="rtl">${safe(r.value)}</bdi>${icon('chevron-left')}</button>`;
    }).join('');
    return leaders+`<div class="sub-row"><h2>${q?'نتائج البحث':'ترتيب الأعضاء'} <small>${readableNumber(rows.length)}</small></h2><span>${boards[category]}</span></div><div class="ranking-list">${list}</div>
    <div class="hub-more">${rows.length>offset?`<button class="btn secondary" data-hub="load">عرض المزيد ${icon('chevron-down')}</button>`:''}${offset>20?'<button class="text-link" data-hub="less">عرض أقل</button>':''}</div>`;
  }
  function badgeImage(b,decorative=false){
    if(!b)return icon('award');
    const id=code(b.name);
    const image=badgeInfo.has(id)?'badge-'+id.replaceAll(' ','-')+'.webp':b.image;
    return image?`<img class="badge-pic" alt="${decorative?'':safe(badgeTitle(b))}" src="${asset(image)}" loading="lazy">`:icon('award');
  }
  function badgeAccount(){
    if(page==='badges'&&member){
      const person=data.members[member];
      const [points,attendance,quiz]=person.metrics||[];
      return {owned:new Set(person.earned),stats:{points,attendance,quiz},other:true};
    }
    if((page==='achievements'||isMember)&&session.ready&&session.hasStats){
      return {owned:new Set(session.badges.map(code)),stats:{...session.badgeStats,points:session.points,streak:session.streak?.expired?0:session.streak?.count}};
    }
    return null;
  }
  function badgeEntry(b,account){
    const key=code(b.name),meta=badgeInfo.get(key);
    const owned=account?.owned.has(key),kind=group(b),goal=meta?.goal;
    const state=!account?'guide':owned?'earned':account.other&&b.guideOnly?'unknown':'left';
    const current=account?.stats[kind];
    const known=goal>0&&Number.isFinite(current)&&current>=0&&state!=='unknown';
    const ratio=known?Math.min(1,current/goal):null;
    const unit={attendance:' يوم',quiz:' إجابة',points:' نقطة',streak:''}[kind];
    const rest=known&&current<goal?'باقي '+readableNumber(goal-current)+unit:'';
    return {key,b,meta,kind,state,goal,current,ratio,rest};
  }
  function progressLine(entry){
    const {current,goal,rest}=entry;
    return `<span class="book-progress"><span><span>${rest||'اكتمل الشرط'}</span><bdi dir="ltr"><b>${readableNumber(current)}</b> / ${readableNumber(goal)}</bdi></span>
      <progress aria-label="التقدم نحو ${safe(badgeTitle(entry.b))}" max="${goal}" value="${Math.min(current,goal)}"></progress></span>`;
  }
  function bookStage(b){
    return `<span class="book-stage" aria-hidden="true">
      <svg viewBox="-310 -145 620 290" fill="none" aria-hidden="true">
        <g stroke="currentColor">
          <circle r="105" opacity=".4"/><circle r="112" opacity=".44" stroke-dasharray="1 6"/>
          <circle r="153" opacity=".24"/><circle r="176" opacity=".13"/>
          <circle r="222" opacity=".16" stroke-dasharray="1 9"/><circle r="254" opacity=".12"/>
          <path d="M-294 83Q-82 134 170 7Q258-38 309-112" opacity=".29"/>
          <path d="M-298 93Q-70 136 177 7Q263-40 305-98" opacity=".09"/>
          <path d="M-161 0l8-8 8 8-8 8zM145 0l8-8 8 8-8 8z" opacity=".6"/>
        </g>
        <g fill="currentColor">
          <path d="M-108-61l2 9 9 2-9 2-2 9-2-9-9-2 9-2zM116 45l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM187-76l1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5z"/>
          <circle cx="-192" cy="86" r="2.7"/><circle cx="141" cy="25" r="2.3"/>
          <circle cx="-75" cy="74" r="2.5"/><circle cx="91" cy="-53" r="2.1"/>
        </g>
      </svg>${badgeImage(b,true)}</span>`;
  }
  function badgeFeature(entries,account){
    if(member){
      const known=entries.filter(e=>e.state!=='unknown').length;
      const caption=known<entries.length?'الملكية متاحة لـ '+known+' من '+entries.length:'مجموعة البادجات';
      return `<div class="collection book-member">${avatar(member)}<div><strong>${title(member)}</strong><small>${caption}</small></div>
        <button class="text-link" data-hub="clear">${typeof isMember!=='undefined'&&isMember?'رجوع لبادجاتي':'كل البادجات'} ${icon('x')}</button></div>`;
    }
    const next=account&&badgeState!=='earned'&&entries.find(e=>e.state==='left'&&e.ratio!==null&&e.ratio<1);
    if(!next){
      const earned=entries.filter(e=>e.state==='earned');
      const featured=account&&earned.length?earned.at(-1):entries.find(e=>e.key==='king')||entries[0];
      if(!featured)return '';
      return `<section class="book-feature book-guide"><div class="book-copy"><span class="book-kicker">${icon('award')} مجتمع تنكس</span><h2>${account?'مجموعتك':'دليل البادجات'}</h2>
        <p>${account?'جمعت '+earned.length+' من '+entries.length+' بادج.':'اختر أي بادج عشان تعرف كيف تحصل عليه.'}</p></div>${bookStage(featured.b)}</section>`;
    }
    return `<button class="book-feature" data-hub="badge" data-value="${safe(next.key)}" aria-label="أقرب بادج لك، ${safe(badgeTitle(next.b))}، ${next.rest}">
      <span class="book-copy"><span class="book-kicker">${icon('sparkles')} أقرب بادج لك</span>
      <strong>${safe(badgeTitle(next.b))} ${icon('chevron-left')}</strong>${progressLine(next)}</span>${bookStage(next.b)}
    </button>`;
  }
  function badgeStatus(e){
    if(e.state==='earned')return icon('circle-check')+'مكتسب';
    if(e.state==='unknown')return icon('info-circle')+'الملكية غير متاحة';
    if(e.state==='guide')return categories[e.kind];
    if(e.ratio===1)return icon('info-circle')+'اكتمل الشرط';
    if(e.kind==='points'&&e.rest)return icon('lock')+'<span>باقي '+readableNumber(e.goal-e.current)+'<span class="book-unit"> نقطة</span></span>';
    return icon('lock')+(e.rest||'غير مكتسب');
  }
  function badgeGrid(entries){
    return `<div class="medals book-grid">${entries.map(e=>`<button class="medal-tile book-tile" data-hub="badge" data-state="${e.state}" data-family="${e.kind}" data-value="${safe(e.key)}">
      <span class="book-art">${badgeImage(e.b,true)}</span>
      <strong>${safe(badgeTitle(e.b))}</strong><small>${badgeStatus(e)}</small></button>`).join('')}</div>`;
  }
  function personal(){
    const account=badgeAccount();
    const mine=[...account.owned].map(key=>byId.get(key)).filter(Boolean).map(b=>badgeEntry(b,account));
    return `<div class="bag-heading"><h2>بادجاتي <small>${mine.length} من ${byId.size}</small></h2><a class="text-link" href="#badges">كل البادجات ${icon('chevron-left')}</a></div>`+badgeGrid(mine);
  }
  function showPersonal(main,slug){
    main.innerHTML=personal();
    if(!slug)return;
    const tile=[...main.querySelectorAll('[data-hub="badge"][data-state="earned"]')]
      .find(el=>el.dataset.value.replaceAll(' ','-')===slug);
    if(!tile){
      main.insertAdjacentHTML('afterbegin','<p role="status">هذا البادج غير موجود في بادجاتك حاليًا.</p>');
      return;
    }
    tile.focus({preventScroll:true});
    tile.scrollIntoView({block:'nearest'});
    badgeDetail(tile.dataset.value);
  }
  function membersFound(q,ids,action){
    const result=ids.filter(id=>matches(id,q)).sort((a,b)=>Number(b===normalize(q))-Number(a===normalize(q)));
    return result.length?`<div class="member-hits">${result.slice(0,10).map(id=>`<button data-hub="${action}" data-value="${safe(id)}">${avatar(id)}${title(id)}${icon('chevron-left')}</button>`).join('')}</div>`:'';
  }
  function badgesList(){
    const q=search.trim(),account=badgeAccount();
    const hit=q&&!member?membersFound(q,people,'collection'):'';
    const entries=[...byId.values()].map(b=>badgeEntry(b,account));
    // The account feed, not progress or equipped status, decides which badges are owned.
    const order={earned:0,left:1,unknown:2,guide:3};
    entries.sort((a,b)=>order[a.state]-order[b.state]||
      (a.state==='left'?(b.ratio??-1)-(a.ratio??-1):0)||
      (a.meta?.position??badgeInfo.size)-(b.meta?.position??badgeInfo.size));
    const families=Object.entries(categories).filter(([key])=>entries.some(e=>e.kind===key));
    const scope=entries.filter(e=>(type==='all'||type===e.kind)&&includes(q,e.b.name,badgeTitle(e.b),categories[e.kind],e.goal?String(e.goal):''));
    const tabs=account?[['all','الكل'],['earned','المكتسبة'],['left','المتبقية']]:[];
    const visible=scope.filter(e=>badgeState==='all'||e.state===badgeState);
    const filters=`<div class="book-filters">
      ${account?`<div class="book-tabs" role="group" aria-label="حالة البادج">${tabs.map(([state,label])=>{
        const count=scope.filter(e=>state==='all'||e.state===state).length;
        return `<button data-hub="badge-state" data-value="${state}" aria-pressed="${badgeState===state}">${label} <span>${count}</span></button>`;
      }).join('')}</div>`:`<strong>كل البادجات <small>${scope.length}</small></strong>`}
      <label class="book-category">${icon('filter')}<span>${categories[type]||'كل الفئات'}</span>${icon('chevron-down')}
        <select id="badge-category" aria-label="فئة البادج"><option value="all">كل الفئات</option>
          ${families.map(([key,label])=>`<option value="${key}" ${type===key?'selected':''}>${label}</option>`).join('')}
        </select></label></div>`;
    const intro=member?badgeFeature(entries,account):q?'':badgeFeature(scope,account);
    const hits=hit?`<section class="book-hits"><h2>الأعضاء</h2>${hit}</section>`:'';
    if(hit&&!scope.length)return hits;
    const empty=`<div class="hub-empty">${icon('search')}<h3>${q?'ما لقينا بادج بهذا الاسم':badgeState==='left'?'ما فيه بادجات متبقية هنا':'ما فيه بادجات مطابقة'}</h3>
      <button class="text-link" data-hub="badge-reset">عرض كل البادجات</button></div>`;
    const source=member?(volatile?'من آخر نسخة محلية لبيانات المجتمع':'من بيانات مجتمع تنكس العامة'):account?'وفق حسابك في تنكس':'';
    return intro+hits+filters+`<div role="status" class="member-sr">${visible.length} بادج</div>`+
      (visible.length?badgeGrid(visible):hit?'':empty)+(source?`<p class="hub-source">${source}</p>`:'');
  }
  function badgeDetail(key){
    const b=byId.get(key);if(!b)return;
    const e=badgeEntry(b,badgeAccount()),meta=e.meta;
    const earned=e.state==='earned';
    const state=earned?badgeStatus(e):e.state==='left'&&e.ratio!==1?icon('lock')+'غير مكتسب':badgeStatus(e);
    const progress=e.ratio!==null&&!earned?progressLine(e):'';
    const how=meta?.how||'ما توفر وصف لهذا البادج حتى الآن.';
    const note=e.ratio===1&&!earned?'تحقّق من حالة الاستلام في إكستنشن تويتش.':e.state==='unknown'?'بيانات هذا البادج غير متاحة في السجل العام.':'';
    const facts=meta?.xp?`<span class="book-xp" dir="ltr">${meta.tier} <i></i> ${readableNumber(meta.xp)} XP</span>`:'';
    modal(`<section class="book-detail">
      <div class="book-display">${bookStage(b)}<span class="book-state" data-state="${e.state}">${state}</span></div>
      <div class="book-info"><h2 id="dialog-title" tabindex="-1" autofocus>${safe(badgeTitle(b))}</h2>${facts}
        <div class="book-requirement"><h3>شرط الحصول عليه</h3><p>${safe(how)}</p>${progress}
        ${note?`<small>${note}</small>`:''}</div></div></section>`,'book-dialog');
    $('#dialog-title')?.focus({preventScroll:true});
  }
  function memberIdentity(id,paired){
    const person=data.members[id],count=person.earned?.length||0;
    const handle=person.name.toLowerCase()!==id;
    const badges=count===1?'بادج واحد':count===2?'بادجان':readableNumber(count)+(count<=10?' بادجات':' بادج');
    const heading=paired?`<h3>${title(id)}</h3>`:
      `<h2 id="dialog-title" tabindex="-1" autofocus><span class="member-sr">بطاقة العضو </span>${title(id)}</h2>`;
    return `<div class="member-identity${Math.max(person.name.length,id.length)>14?' long-name':''}">
      <div class="member-face" aria-hidden="true">${avatar(id)}</div>
      <div class="member-caption">${heading}
        ${handle?`<bdi class="member-handle" dir="ltr">@${safe(id)}</bdi>`:''}
        ${count?`<button class="member-collection" data-hub="collection" data-value="${safe(id)}" aria-label="عرض بادجات ${safe(person.name)}، ${count}">
          ${icon('award')}<span>${badges}</span>${icon('chevron-left')}
        </button>`:''}
      </div>
    </div>`;
  }
  function memberScore(key,item){
    if(!item)return '<span class="member-missing">غير مصنّف</span>';
    if(key!=='watchtime')return `<bdi dir="ltr">${safe(item.value)}</bdi>`;
    const units={'ي':'يوم','س':'ساعة','د':'دقيقة','ث':'ثانية'};
    if(!/^(?:\s*\d+\s*[يسدث])+\s*$/.test(item.value))return safe(item.value);
    const parts=[...item.value.matchAll(/(\d+)\s*([يسدث])/g)];
    return parts.map(([,n,unit])=>`<span class="member-duration">${n} <span>${units[unit]}</span><abbr aria-hidden="true">${unit}</abbr></span>`).join(' ');
  }
  function memberMetric(key,person){
    const item=person[key];
    const mark=key==='watchtime'?icon('clock'):'<img src="assets/items/reward-points.webp" alt="">';
    return `<div class="member-metric" data-metric="${key}">
      <dt>${mark}${boards[key]}${item?`<span class="member-position" data-rank="${item.rank}"><span class="member-sr">الترتيب </span><bdi dir="ltr">#${item.rank}</bdi></span>`:''}</dt>
      <dd>${memberScore(key,item)}</dd>
    </div>`;
  }
  function memberDetail(id,other=''){
    const m=data.members[id]; if(!m||other&&!data.members[other])return;
    const keys=Object.keys(boards).filter(k=>data.boards[k].length);
    const ranked=keys.filter(k=>m[k]);
    const text=[m.name,...ranked.map(k=>boards[k]+' #'+m[k].rank+' · '+m[k].value),'TNX6'].join(' | ');
    const members=other?[id,other]:[id];
    const metrics=keys.map(key=>members.map(person=>memberMetric(key,data.members[person])).join('')).join('');
    modal(`<div class="member-sheet" data-people="${safe(members.join(','))}">
      <div class="member-banner">
        ${other?'<h2 id="dialog-title" tabindex="-1" autofocus>مقارنة الأعضاء</h2>':'<span class="member-brand" dir="ltr" aria-hidden="true">TNX<span>6</span></span>'}
        ${members.map(person=>memberIdentity(person,!!other)).join('')}
      </div>
      <div class="member-main">
        ${metrics?`<dl class="member-metrics">${metrics}</dl>`:'<p class="member-no-scores">ما فيه نتائج مسجّلة حتى الآن.</p>'}
        <div class="member-actions">
          ${other?`<button class="btn secondary" ${openMember(id)}>${icon('arrow-back-up')} رجوع للبطاقة</button>`:`
            ${ranked.length?`<button class="btn primary" data-hub="card" data-value="${safe(id)}">${icon('id')} بطاقة الترتيب</button>`:''}
            <button class="btn secondary" data-hub="compare" aria-controls="comparison" aria-expanded="false">${icon('repeat')} قارن بعضو</button>
            ${ranked.length?`<button class="btn secondary member-copy" data-hub="copy" data-value="${safe(text)}" aria-label="نسخ النتيجة" title="نسخ النتيجة">${icon('copy')}</button>`:''}`}
        </div>
        ${other?'':`<div class="member-feedback" role="status"></div>
          <div id="comparison" data-first="${safe(id)}" hidden>${field('compare-search','اسم العضو الثاني')}<div id="compare-hits" aria-live="polite"></div></div>`}
      </div>
    </div>`,other?'hub-dialog member-dialog member-versus':'hub-dialog member-dialog');
    $('#dialog-title')?.focus({preventScroll:true});
  }
  function showCard(id){
    const m=data.members[id];
    if(!m)return;
    const results=Object.entries(boards).filter(([key])=>m[key])
      .map(([key,label])=>({key,label,rank:m[key].rank,value:m[key].value}));
    if(!results.length)return memberDetail(id);
    tnxScorecard.open({id,name:m.name,portrait:portrait(m),results});
  }
  function render(){
    const target=$('#hub-results'); if(!target||!data)return;
    target.innerHTML=target.rankHTML=page==='ranking'?rankList():badgesList();
  }
  let wantedCategory='',wantedMember='';
  async function mount(route,reviewMember,reviewScorecard=false,badgeSlug=''){
    rankStream.stop();
    page=route;
    if(!['ranking','badges','winners','achievements'].includes(page))return;
    const main=$(page==='achievements'?'#personal-badges':'#hub-body');
    if(!main)return;
    category=wantedCategory||'points';member=page==='badges'?wantedMember:'';wantedCategory=wantedMember='';
    type=badgeState='all';search='';offset=20;
    if(page==='achievements'){
      if(typeof isMember!=='undefined' && !isMember)return;
      byId??=new Map([...badgeInfo.keys()].map(name=>[name,{name}]));
      main.setAttribute('aria-busy','false');
      showPersonal(main,badgeSlug);
      return;
    }
    if(page==='ranking')rankStream.start(newScores,showStatus);
    let next=await load();
    if(!main.isConnected||page!==route)return;
    if(page==='ranking'&&!next)next={members:Object.create(null),boards:{points:[],watchtime:[]},badges:[],winners:[]};
    useDirectory(next);
    main.setAttribute('aria-busy','false');
    if(!data){main.innerHTML=unavailable();return}
    if(member&&!data.members[member]?.earned)member='';
    controls();
    if(page==='ranking'&&reviewMember&&Object.hasOwn(data.members,code(reviewMember))){
      if(reviewScorecard)showCard(code(reviewMember));else memberDetail(code(reviewMember));
    }
  }
  document.addEventListener('error',e=>{
    const holder=e.target?.closest?.('.public-avatar');
    if(holder)holder.textContent=holder.dataset.fallback;
  },true);
  document.addEventListener('input',e=>{
    if(e.target.id==='hub-search'){
      search=e.target.value;offset=20;render();
    }
    if(e.target.id==='compare-search'){
      const q=e.target.value.trim(),first=$('#comparison').dataset.first;
      $('#compare-hits').innerHTML=q?(membersFound(q,Object.keys(data.members).filter(k=>k!==first),'second')||'<p>ما لقينا عضو بهذا الاسم</p>'):'';
    }
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='badge-category'){
      type=e.target.value;render();
      $('#badge-category')?.focus({preventScroll:true});
    }
  });
  document.addEventListener('click',async e=>{
    const jump=e.target.closest('[data-hub-category]');
    if(jump&&Object.hasOwn(boards,jump.dataset.hubCategory))wantedCategory=jump.dataset.hubCategory;
    const button=e.target.closest('[data-hub]');if(!button)return;
    const {hub,value}=button.dataset;
    switch(hub){
      case 'retry':return mount(page);
      case 'board':
        if(!Object.hasOwn(boards,value))return;
        category=value;offset=20;break;
      case 'badge-state':
        badgeState=value;render();
        $('.book-tabs [aria-pressed="true"]')?.focus({preventScroll:true});
        return;
      case 'badge-reset':type=badgeState='all';search='';break;
      case 'clear':type=badgeState='all';search=member='';offset=20;break;
      case 'load':offset+=20;return render();
      case 'less':offset=20;render();$('#hub-body').scrollIntoView({block:'start'});return;
      case 'badge':return badgeDetail(value);
      case 'member':
        if(page==='market'){
          return;
        }
        return memberDetail(value);
      case 'card':return showCard(value);
      case 'compare':{
        const panel=$('#comparison');
        panel.hidden=!panel.hidden;
        button.setAttribute('aria-expanded',String(!panel.hidden));
        if(!panel.hidden)$('#compare-search').focus();
        return;
      }
      case 'second':return memberDetail($('#comparison').dataset.first,value);
      case 'copy':{
        const feedback=button.closest('.member-sheet')?.querySelector('.member-feedback');
        let message;
        try{await navigator.clipboard.writeText(value);message='تم النسخ'}
        catch{message='تعذّر النسخ'}
        if(!feedback){button.textContent=message;return}
        feedback.textContent=message;
        clearTimeout(feedback.dismiss);
        feedback.dismiss=setTimeout(()=>{feedback.textContent=''},2300);
        return;
      }
      case 'collection':
        if(popup.open)popup.close();
        if(page!=='badges'){wantedMember=value;location.hash='badges';return}
        member=value;search='';type=badgeState='all';window.scrollTo(0,0);break;
      default:return;
    }
    controls();
    if(hub==='board')$('#hub-body [aria-pressed="true"]')?.focus({preventScroll:true});
  });
  async function seller(login){
    const next=await load(),id=String(login).toLowerCase();
    if(!next?.members||!Object.hasOwn(next.members,id))return inform('بطاقة العضو غير متاحة حاليًا.');
    useDirectory(next);memberDetail(id);
  }
  return {view,mount,seller};
})();
