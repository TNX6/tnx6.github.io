const api='https://api.tnx6.xyz/api/site-hub/push';
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const supported=window.isSecureContext&&'Notification' in window&&'serviceWorker' in navigator&&'PushManager' in window;
const blocked='الإشعارات مقفلة. اسمح بها من إعدادات الجهاز أو المتصفح ثم افتح الجرس مرة ثانية.';
let view=null, active=null, waiting=false, revision=0;

async function remote(action,subscription){
  const r=await fetch(api,{method:action?'POST':'GET',credentials:'omit',cache:'no-store',redirect:'error',
    signal:AbortSignal.timeout(12000),...(action?{headers:{'Content-Type':'application/json'},body:JSON.stringify({action,subscription})}:{})});
  if(!r.ok)throw Error();
  const data=await r.json();
  if(data?.ok!==true)throw Error();
  return data;
}

function display(message,mode='',failed=false){
  if(!view)return;
  const {popup,output,action}=view;
  popup.dataset.state=mode;
  output.classList.toggle('error',failed);
  popup.querySelector('ol').hidden=mode!=='install';
  output.textContent=message;
  action.hidden=!['on','off','retry'].includes(mode);
  action.textContent=mode==='retry'?'إعادة المحاولة':mode==='on'?'إيقاف التنبيهات على هذا الجهاز':'تفعيل التنبيهات';
}
function state(subscription,changed){
  active=subscription;
  changed(!!active);
  if(active)display('التنبيهات مفعّلة على هذا الجهاز','on');
  else display('التنبيهات غير مفعّلة على هذا الجهاز','off');
}

// Local read only. A focus change during the iOS permission prompt must not
// override the result of the user's explicit add/remove request.
export async function refreshBell(changed){
  if(waiting)return;
  const turn=++revision;
  function unavailable(message,mode){
    active=null;
    changed(false);
    display(message,mode);
  }
  if(ios&&!standalone)return unavailable('','install');
  if(!supported)return unavailable('المتصفح هذا ما يدعم تنبيهات الموقع. جرّب متصفح محدّث.');
  if(Notification.permission==='denied')return unavailable(blocked);
  if(Notification.permission!=='granted')return state(null,changed);
  try{
    const reg=await navigator.serviceWorker.getRegistration('/');
    const sub=await reg?.pushManager.getSubscription();
    if(turn!==revision)return;
    if(Notification.permission==='denied')return unavailable(blocked);
    const valid=sub&&Notification.permission==='granted'&&(!sub.expirationTime||sub.expirationTime>Date.now());
    state(valid?sub:null,changed);
  }catch{
    if(turn===revision)display('تعذّر معرفة حالة التنبيهات. حاول مرة ثانية.','retry',true);
  }
}

async function toggle(changed){
  if(waiting)return;
  waiting=true;
  ++revision;
  let fresh=null;
  try{
    if(active){
      display('نوقف التنبيهات…');
      await remote('remove',active);
      await active.unsubscribe();
      state(null,changed);
    }else{
      const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
      if(permission!=='granted'){
        changed(false);
        if(permission==='denied')display(blocked);
        else display('ما فعّلنا الإشعارات. تحتاج تسمح بها أولًا.','off');
        return;
      }
      display('نربط هذا الجهاز بتنبيهات تنكس…');
      const [data]=await Promise.all([remote(),navigator.serviceWorker.register('/tnx6-sw.js?v=1225d',{scope:'/',updateViaCache:'none'})]);
      const reg=await navigator.serviceWorker.ready;
      const key=Uint8Array.from(atob(data.key.replaceAll('-','+').replaceAll('_','/')),ch=>ch.charCodeAt(0));
      fresh=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      await remote('add',fresh);
      state(fresh,changed);
    }
  }catch{
    if(fresh&&!active)await fresh.unsubscribe().catch(()=>{});
    display('تعذّر حفظ اختيارك. تأكّد من الاتصال وحاول مرة ثانية.',active?'on':'off',true);
  }finally{waiting=false}
}

export function showBell(button,changed){
  if(view?.popup.open)return;
  const popup=document.createElement('dialog');
  popup.className='tnx-push';
  popup.dir='rtl';
  popup.setAttribute('aria-labelledby','push-title');
  popup.innerHTML=`<div><button class="dismiss" aria-label="إغلاق" type="button">×</button>
    <img width="65" height="65" alt="" src="/tnx/assets/tnx6-192.png">
    <h2 id="push-title">تنبيهات البث</h2>
    <p class="feedback" role="status"></p>
    <p>جرس واحد لكل البثوث. يوصلك التنبيه إذا بدأ البث فعليًا على تويتش، حتى لو الموقع مقفل.</p>
    <ol hidden><li>افتح الموقع بسفاري واضغط <b>مشاركة</b>.</li><li>اختر <b>إضافة إلى الشاشة الرئيسية</b> ثم «إضافة».</li><li>افتح أيقونة TNX6 من الشاشة الرئيسية، واضغط الجرس ثم «تفعيل التنبيهات» واسمح بالإشعارات.</li></ol>
    <button class="toggle" type="button" hidden></button>
    <button type="button" class="close">إغلاق</button></div>`;
  document.body.append(popup);
  const get=s=>popup.querySelector(s);
  view={popup,output:get('.feedback'),action:get('.toggle')};
  get('.close').onclick=get('.dismiss').onclick=()=>popup.close();
  popup.onclick=e=>{if(e.target===popup)popup.close()};
  popup.addEventListener('close',()=>{
    popup.remove();
    if(view?.popup!==popup)return;
    view=null;
    if(button.isConnected&&!button.closest('dialog:not([open])'))button.focus({preventScroll:true});
  },{once:true});
  view.action.onclick=()=>popup.dataset.state==='retry'?refreshBell(changed):toggle(changed);
  popup.showModal();
  display(waiting?'نحفظ اختيارك…':'نتحقّق من التنبيهات…');
  refreshBell(changed);
}
