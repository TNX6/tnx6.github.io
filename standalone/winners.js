// The site and short-lived phone demo render the same public award records.
const tnxWinners=(()=>{
  const safe=value=>escapeText(value);
  const filters=[['all','الكل'],['award','الجوائز'],['contest','المسابقات']];
  const clean=value=>String(value||'').trim().replace(/\s+/g,' ');
  function label(w){
    const a=clean(w.award)||clean(w.reason)||(w.category==='contest'?'مسابقة تنكس':'جائزة تنكس');
    return w.category==='contest'?a.replace(/^فائز(?:ة|ات|ون|ين)?\s+ب(?=مسابقة\s)/,''):a;
  }
  function detail(w,members){
    const title=label(w);
    const reason=clean(w.reason);
    const same=[w.award,title].some(v=>normalize(clean(v))===normalize(reason));
    tnxScorecard.open({
      id:w.id,name:w.name,portrait:w.portrait,
      win:{year:w.year,category:w.category,title,reason:same?'':reason,members}
    });
  }
  function face(w){
    const letter=Array.from(clean(w.name))[0]?.toUpperCase()||'؟';
    return `<span class="win-face" aria-hidden="true">${w.portrait?`<img src="${safe(w.portrait)}" alt="" decoding="async">`:''}<span>${safe(letter)}</span></span>`;
  }
  // Each sprig is drawn once per year. All portraits within that year have equal weight.
  function stageDefs(key){
    const leaf=(x,y,a,s)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">
      <path d="M0 0Q-6 -9 1 -19Q7 -8 0 0" fill="url(#${key}-leaf)"/>
      <path d="M0 0Q1 -8 1 -19Q7 -8 0 0" fill="#81501b" opacity=".45"/>
    </g>`;
    const leaves=[[66,123,-67,.69],[55,121,-76,.82],[44,117,-82,.95],[34,111,-73,1],[25,103,-58,1],[19,93,-43,.95],[15,81,-31,.91],[14,70,-17,.88],[15,59,2,.84],[18,49,18,.76],[22,41,32,.72],[54,121,-22,.68],[43,116,-26,.74],[33,110,-21,.82],[25,102,-15,.82],[19,92,1,.76],[15,81,16,.71],[14,69,27,.73],[15,58,36,.67],[18,48,47,.57]];
    return `<svg class="win-defs" width="0" height="0" aria-hidden="true"><defs>
      <linearGradient id="${key}-leaf" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="#ffeab1"/><stop offset=".36" stop-color="#ffce74"/><stop offset=".8" stop-color="#d49540"/><stop offset="1" stop-color="#ffdc9b"/></linearGradient>
      <g id="${key}-sprig"><path d="M68 124C17 120 2 77 22 41" stroke="#e8ad5b" stroke-width="1.25" fill="none"/>${leaves.map(args=>leaf(...args)).join('')}</g>
      <g id="${key}-wreath"><use href="#${key}-sprig"/><use href="#${key}-sprig" transform="translate(150 0) scale(-1 1)"/>
        <path d="m75 112 3.1 6.3 6.9 1-5 4.8 1.2 6.9-6.2-3.3-6.2 3.3 1.2-6.9-5-4.8 6.9-1z" fill="url(#${key}-leaf)"/>
      </g></defs></svg>`;
  }
  const awardButton=(w,key)=>`<button type="button" class="winner-tile win-prize" data-win="${w.index}" aria-label="${safe(w.title)}، ${safe(w.name)}، ${safe(w.year)}">
    <span class="win-medallion">${face(w)}<svg class="win-wreath" viewBox="0 0 150 138" aria-hidden="true"><use href="#${key}-wreath"/></svg></span>
    <strong dir="rtl">${safe(w.title)}</strong><bdi dir="auto">${safe(w.name)}</bdi>
  </button>`;
  function season(year,rows,i){
    const key='win-'+i;
    return `<section class="win-stage">
      <div class="win-scene" aria-hidden="true"><i></i><i></i></div>
      ${stageDefs(key)}
      <h2><span>جوائز تنكس <bdi dir="ltr">${safe(year)}</bdi></span></h2>
      <div class="win-prizes">${rows.map(w=>awardButton(w,key)).join('')}</div>
    </section>`;
  }
  function contest(group){
    const first=group[0];
    return `<section class="win-event">
      <header><span class="win-event-icon">${icon('medal')}</span><h3>${safe(first.title)}</h3><bdi dir="ltr">${safe(first.year)}</bdi></header>
      <div class="win-people">${group.map(w=>`<button class="winner-tile win-person" type="button" data-win="${w.index}" aria-label="${safe(w.name)}، ${safe(w.title)}، ${safe(w.year)}">${face(w)}<bdi dir="auto">${safe(w.name)}</bdi>${icon('chevron-left')}</button>`).join('')}</div>
    </section>`;
  }
  function list(records,filter,year,query){
    const needle=normalize(query).replace(/^@/,'');
    const matches=records.filter(w=>(!year||w.year===year)&&(filter==='all'||w.category===filter)&&w.key.includes(needle));
    if(!matches.length)return `<div class="hub-empty">${icon('search')}<h3>${records.length?'ما لقينا نتائج مطابقة':'ما فيه تكريمات حتى الآن'}</h3>${records.length?'<button type="button" class="text-link" data-win-reset>مسح الفلاتر</button>':''}</div>`;
    const awards=new Map(),games=new Map();
    for(const w of matches){
      const isGame=w.category==='contest',map=isGame?games:awards;
      const key=isGame?JSON.stringify([w.year,w.title]):w.year;
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(w);
    }
    const stages=[...awards].map(([y,items],i)=>season(y,items,i)).join('');
    return `<span class="member-sr" role="status">عدد النتائج ${matches.length}</span>`+stages+(games.size?`<section class="win-contests"><h2>الفائزون بالمسابقات</h2><div class="win-events">${[...games.values()].map(contest).join('')}</div></section>`:'');
  }
  function mount(input,{members=false,offline=false}={}){
    const root=$('#hub-body'),searchBox=$('#win-search');
    if(!root||!searchBox)return;
    const records=input.map((w,index)=>({...w,index,title:label(w),key:normalize([w.name,w.id,w.award,w.reason,w.year,label(w)].join(' '))})).sort((a,b)=>b.year.localeCompare(a.year));
    const years=[...new Set(records.map(w=>w.year).filter(Boolean))];
    searchBox.innerHTML=`<label class="search">${icon('search')}<input id="win-query" type="search" placeholder="ابحث عن فائز أو جائزة" autocomplete="off" aria-label="ابحث عن فائز أو جائزة"></label>`;
    root.innerHTML=`<div class="win-bar">
      <div class="win-tabs" role="group" aria-label="نوع التكريم">${filters.map(([key,text])=>`<button data-win-type="${key}" type="button" aria-pressed="${key==='all'}">${text}</button>`).join('')}</div>
      <label class="win-year">${icon('calendar-week')}<span id="win-year-label">كل السنوات</span>${icon('chevron-down')}
        <select id="win-year" aria-label="سنة التكريم"><option value="">كل السنوات</option>${years.map(y=>`<option value="${safe(y)}">${safe(y)}</option>`).join('')}</select>
      </label>
    </div>
    <div id="hub-results"></div>
    ${offline?'<p class="hub-source">من آخر نسخة محفوظة لنتائج المجتمع</p>':''}`;
    const search=$('#win-query'),year=$('#win-year'),yearLabel=$('#win-year-label'),out=$('#hub-results');
    let filter='all';
    const render=()=>{
      yearLabel.textContent=year.value||'كل السنوات';
      for(const button of root.querySelectorAll('[data-win-type]'))button.setAttribute('aria-pressed',String(button.dataset.winType===filter));
      out.innerHTML=list(records,filter,year.value,search.value);
    };
    search.oninput=render;year.onchange=render;
    root.addEventListener('error',e=>{
      if(e.target.closest?.('.win-face'))e.target.remove();
    },true);
    root.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.win!==undefined){
        const record=input[Number(b.dataset.win)];
        if(record)detail(record,members);
      }else if(b.dataset.winType){
        filter=b.dataset.winType;render();
      }else if(b.hasAttribute('data-win-reset')){
        filter='all';search.value='';year.value='';render();
        search.focus({preventScroll:true});
      }
    };
    render();
  }
  return {mount};
})();
