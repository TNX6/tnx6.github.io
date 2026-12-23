const api='https://api.tnx6.xyz/api/site-hub/push';
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const supported=window.isSecureContext&&'Notification' in window&&'serviceWorker' in navigator&&'PushManager' in window;
const existing=async()=>supported?(await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription():null;
async function remote(action,subscription){
  const r=await fetch(api,{method:action?'POST':'GET',credentials:'omit',cache:'no-store',redirect:'error',
    signal:AbortSignal.timeout(12000),...(action?{headers:{'Content-Type':'application/json'},body:JSON.stringify({action,subscription})}:{})});
  if(!r.ok)throw Error();
  return r.json();
}
export function setupBell(button){
  const popup=document.createElement('dialog');
  popup.className='tnx-push';popup.dir='rtl';popup.setAttribute('aria-labelledby','push-title');
  popup.innerHTML=`<div><button class="dismiss" aria-label="إغلاق" type="button">×</button>
    <img width="65" height="65" alt="" src="/hub/tnx6-192.png">
    <h2 id="push-title">تنبيهات البث</h2>
    <p>ننبّهك إذا بدأ بث تنكس على تويتش، حتى لو الموقع مقفل.</p>
    <ol hidden><li>افتح الموقع بسفاري واضغط <b>مشاركة</b>.</li><li>اختر <b>إضافة إلى الشاشة الرئيسية</b> ثم «إضافة».</li><li>افتح أيقونة TNX6 من الشاشة الرئيسية، واضغط الجرس ثم «تفعيل التنبيهات» واسمح بالإشعارات.</li></ol>
    <p class="feedback" role="status"></p><button class="toggle" type="button" hidden></button>
    <button type="button" class="close">إغلاق</button></div>`;
  document.body.append(popup);
  const get=s=>popup.querySelector(s);
  const output=get('.feedback'),action=get('.toggle');
  let active=null,waiting=false;
  const label=button.querySelector('span');
  function state(value){
    active=value;
    if(label)label.textContent=active?'مفعّل':'نبّهني';
    button.setAttribute('aria-label',active?'إدارة تنبيهات البث لهذا الجهاز':'نبّهني عند بدء البث');
    action.textContent=active?'إيقاف التنبيهات على هذا الجهاز':'تفعيل التنبيهات';
    action.hidden=false;
    output.textContent=active?'التنبيهات مفعّلة على هذا الجهاز.':'ما يوصلك إشعار لمجرد دخول وقت الموعد.';
  }
  get('.close').onclick=get('.dismiss').onclick=()=>popup.close();
  popup.onclick=e=>{if(e.target===popup)popup.close()};
  button.onclick=async()=>{
    if(!popup.open)popup.showModal();
    if(waiting)return;
    action.hidden=true;
    if(ios&&!standalone){get('ol').hidden=false;output.textContent='';return}
    if(!supported){output.textContent='المتصفح هذا ما يدعم تنبيهات الموقع. جرّب متصفح محدّث.';return}
    if(Notification.permission==='denied'){output.textContent='الإشعارات مقفلة. اسمح بها من إعدادات الجهاز أو المتصفح ثم افتح الجرس مرة ثانية.';return}
    try{state(await existing())}catch{output.textContent='تعذّر معرفة حالة التنبيهات. حاول مرة ثانية.'}
  };
  action.onclick=async()=>{
    if(waiting)return;
    waiting=action.disabled=true;
    let fresh=null;
    try {
      if(active){
        output.textContent='نوقف التنبيهات…';
        await remote('remove',active);
        await active.unsubscribe();
        state(null);output.textContent='توقّفت التنبيهات على هذا الجهاز.';
      }else{
        const permission=await Notification.requestPermission();
        if(permission!=='granted'){output.textContent='ما فعّلنا الإشعارات. تحتاج تسمح بها أولًا.';return}
        output.textContent='نربط هذا الجهاز بتنبيهات تنكس…';
        const [data]=await Promise.all([remote(),navigator.serviceWorker.register('/tnx6-sw.js?v=1223b',{scope:'/',updateViaCache:'none'})]);
        const reg=await navigator.serviceWorker.ready;
        const key=Uint8Array.from(atob(data.key.replaceAll('-','+').replaceAll('_','/')),ch=>ch.charCodeAt(0));
        fresh=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
        await remote('add',fresh);
        state(fresh);
      }
    }catch{
      if(fresh&&!active)await fresh.unsubscribe().catch(()=>{});
      output.textContent='تعذّر حفظ اختيارك. تأكّد من الاتصال وحاول مرة ثانية.';
    }finally{waiting=action.disabled=false}
  };
  if(supported&&Notification.permission==='granted')existing().then(s=>{if(s&&button.isConnected&&!popup.open)state(s)}).catch(()=>{});
  return ()=>{button.onclick=null;popup.remove()};
}
function profile(){
 const b=document.getElementById('tnxProfileBell');
 if(!b||b.dataset.started)return;
 b.dataset.started='yes';
 document.addEventListener('astro:before-swap',setupBell(b),{once:true});
}
document.addEventListener('astro:page-load',profile);
profile();
