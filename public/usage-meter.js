(() => {
  'use strict';
  const url='https://api.tnx6.xyz/api/site-hub/usage';
  const specs=[
    ['workers','طلبات Workers'],['reads','قراءات D1'],['writes','كتابات D1'],
    ['objects','طلبات Durable Objects'],['duration','مدة التشغيل · GB-s'],['objectReads','قراءات التخزين المشترك'],['objectWrites','كتابات التخزين المشترك']
  ];
  const names=['التحديث المباشر','توفير الاستهلاك','تحديث مخفّض','التحديث التلقائي متوقف'];
  const details=[
    'تُفحص النقاط كل ٥ ثوانٍ عند وجود زوار في الصدارة.',
    'تُفحص النقاط كل ١٥ ثانية وتقل عمليات التحديث في بقية الصفحات.',
    'تُفحص النقاط كل دقيقة وتقلّ التحديثات التلقائية في بقية الصفحات.',
    'يبقى آخر ترتيب محفوظ. تقدر تفتح الجرس والبريد والسوق يدويًا.'
  ];
  const fmt=n=>new Intl.NumberFormat('en-US').format(n);
  const local=ms=>new Date(ms).toLocaleTimeString('ar-SA-u-nu-latn',{timeZone:'Asia/Riyadh',hour:'numeric',minute:'2-digit'});
  let root,busy=false,active=false,data,timer,deadline;
  const select=k=>root.querySelector('[data-meter="'+k+'"]');
  function paint(){
    const {policy,snapshot,limits}=data;
    const l=policy.level;
    root.dataset.level=String(l);
    select('status').textContent=policy.manual?'إيقاف يدوي':policy.stale?'بانتظار قياس جديد':names[l];
    const reached=specs.filter(([k])=>snapshot?.counts[k]>=limits[k]*.85).map(([,label])=>label);
    select('reason').textContent=(policy.stale?'القراءة غير محدّثة. ':reached.length?'بلغ استهلاك '+reached.join(' و')+' نسبة ٨٥٪ أو أكثر. ':'')+details[l];
    select('time').textContent=snapshot?'آخر قياس '+local(snapshot.at)+' بتوقيت السعودية'+(policy.stale?' · قراءة سابقة':''):'لم تصل القراءة الأولى بعد';
    const totals=snapshot?.counts;
    function cards(items){
      return items.map(([k,label])=>{
        const x=totals?.[k],n=limits[k],known=Number.isSafeInteger(x),r=known?x/n*100:0;
        return `<div class="quota" data-threshold="${r>=85?3:r>=75?2:r>=60?1:0}">
          <div><span>${label}</span><bdi dir="ltr">${known?(r<.1&&r>0?'&lt;0.1':(Math.floor(r*10)/10))+'%':'—'}</bdi></div>
          <progress aria-label="${label}" value="${Math.min(100,r)}" max="100"></progress>
          <div class="quota-n"><bdi dir="ltr"><b>${known?fmt(x):'—'}</b> / ${fmt(n)}</bdi><span>${known?(x>=n?'بلغ الحد':'باقي '+fmt(n-x)):''}</span></div>
        </div>`;
      }).join('');
    }
    select('core').innerHTML=cards(specs.slice(0,3));select('more').innerHTML=cards(specs.slice(3));
    select('pause').textContent=policy.manual?'العودة للحماية التلقائية':'إيقاف التحديث التلقائي';
    select('pause').hidden=false;
    select('pause').setAttribute('aria-pressed',String(policy.manual));
    window.tnxAdminBudget=l;
    clearTimeout(deadline);
    if(!policy.stale)deadline=setTimeout(()=>{
      if(!active)return;
      data.policy={...data.policy,level:3,stale:true};paint();
    },Math.max(100,policy.expires-data.now+1000));
  }
  async function refresh(change=false){
    if(!active||busy||document.hidden)return;
    busy=true;root.setAttribute('aria-busy','true');
    select('refresh').disabled=true;select('pause').disabled=true;
    try{
      const options={cache:'no-store',credentials:'include',redirect:'error',signal:AbortSignal.timeout(10000)};
      if(change){
        options.method='POST';options.headers={'Content-Type':'application/json'};
        options.body=JSON.stringify({pause:!data.policy.manual});
      }
      const res=await fetch(url,options);
      if(!active)return;
      if([401,403].includes(res.status)){stop();return}
      if(!res.ok)throw Error();
      const next=await res.json();
      if(!active)return;
      if(!next.ok||!next.limits||!next.policy)throw Error();
      data=next;paint();
      select('error').textContent='';
    }catch{
      if(active)select('error').textContent=change?'ما تأكدنا من التغيير. حدّث القراءة قبل المحاولة مرة ثانية.':'تعذّر الوصول للعداد. حاول تحديث القراءة.';
      if(active&&change)select('pause').hidden=true;
    }finally{
      busy=false;
      root.setAttribute('aria-busy','false');select('refresh').disabled=false;select('pause').disabled=false;
    }
  }
  function stop(){
    active=false;data=null;clearInterval(timer);clearTimeout(deadline);
    if(root){
      root.hidden=true;
      for(const key of ['core','more','time','reason','status','error'])select(key).replaceChildren();
    }
    window.tnxAdminBudget=3;
  }
  function mount(){
    root=document.getElementById('usage');
    if(!root||active)return;
    root.hidden=false;active=true;
    select('refresh').onclick=()=>refresh();
    select('pause').onclick=()=>refresh(true);
    if(location.hash==='#usage')root.scrollIntoView({block:'start'});
    refresh();timer=setInterval(()=>refresh(),120000);
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active)refresh()});
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',e=>{if(e.persisted&&document.querySelector('.tnx-admin-activity[data-auth-state="authorized"]'))mount()});
  window.TNXUsage={mount,stop};
})();
