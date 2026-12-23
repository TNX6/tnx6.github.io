// Twitch is the only message transport. The website displays authoritative turns.
class LiveChat extends HTMLElement {
  connectedCallback(){
    if(this.dispose)return;
    const root=this.shadowRoot||this.attachShadow({mode:'open'});
    root.innerHTML=`<style>
      :host{display:block;color:#f3f2f8;margin:0 0 14px;font-family:Rubik,Arial,sans-serif;font-size:15px;line-height:1.6}
      :host([hidden]),[hidden]{display:none!important}
      details{overflow:hidden;background:#191922;border-radius:15px;border:1px solid #ffffff19}
      summary{cursor:pointer;padding:12px 14px;font-weight:650;color:#e0c4ff;min-height:24px}
      .box{padding:2px 12px 12px}
      .turn{display:flex;gap:10px;align-items:center;background:#101017;border-radius:12px;padding:12px}
      .turn>div{min-width:0;overflow-wrap:anywhere}
      img{object-fit:contain;flex:none}
      .me{box-shadow:inset 0 0 0 1px #ffca69;background:#31251b}
      b{display:block;color:#ffcf79}small{color:#c9c6d5}
      p{margin:10px 0;color:#d1cdd9}
      a{color:#d3b2ff;display:inline-block;padding:10px 0}
      iframe{border:0;border-radius:10px;width:100%;height:min(440px,60dvh);background:#101017;display:block}
      @keyframes pass {from{transform:translateX(-28px) rotate(-34deg)}to{transform:none}}
      @media(prefers-reduced-motion:no-preference){.move img{animation:pass .45s ease-out}}
    </style>
    <details><summary>شات البث وجولة البطاطا</summary>
      <div class="box">
       <div class="turn" role="status" aria-live="polite"><img width="50" height="50" src="/tnx/assets/items/item-hot-potato.webp" alt="">
         <div><b>البطاطا الحارة</b><small>نشيّك على جولتك…</small></div></div>
       <p>وقت التسجيل اكتب <strong dir="rtl">!بطاطا</strong> في شات تويتش بنفس حسابك. إذا صارت البطاطا معك، أرسل <strong dir="ltr">Pass</strong> أو <strong dir="ltr">!pass</strong> لحالها. رسالتك تظهر في الشات العام.</p>
       <div class="frame"></div>
       <a href="https://www.twitch.tv/tnx_6/chat" rel="noopener noreferrer" target="_blank">افتح الشات في تويتش ↖</a>
      </div>
    </details>`;
    const get=s=>root.querySelector(s),panel=get('details'),state=get('.turn'),title=get('b'),desc=get('small');
    let next,watch,previous=null,pending,deadline=0;
    function text(label,note){if(title.textContent!==label)title.textContent=label;if(desc.textContent!==note)desc.textContent=note}
    function tick(){
      if(!previous)return;
      const seconds=Math.ceil((deadline-performance.now())/1000);
      if(seconds<=0){state.classList.remove('me');text('بانتظار نتيجة الجولة','نحدّث حالة اللعب من السيرفر');return}
      const label=previous.active?(previous.mine?'البطاطا معك':('البطاطا مع '+previous.holder)):'باب الانضمام مفتوح';
      text(label,previous.active?('التمريرات '+previous.passes+' · باقي '+seconds+' ث'):(previous.count+' لاعبين · باقي '+seconds+' ث'));
    }
    const refresh=async()=>{
      if(pending||this.hidden||!panel.open||document.hidden||!this.isConnected)return;
      const current=pending=new AbortController();
      const timeout=setTimeout(()=>current.abort(),5500);
      try{
        const r=await fetch('https://api.tnx6.xyz/api/site-hub/round',{credentials:'include',cache:'no-store',signal:current.signal});
        const data=await r.json();
        if(!r.ok||!data.ok)throw Error();
        if(current!==pending)return;
        const round=data.round;
        if(previous&&round?.active&&previous.passes!==round.passes){
          state.classList.remove('move');void state.offsetWidth;state.classList.add('move');
        }
        state.classList.toggle('me',!!round?.mine);
        previous=round;
        if(!round){text('البطاطا الحارة','ما عندك جولة نشطة حاليًا.');return}
        deadline=performance.now()+round.remaining;
        tick();
      }catch{
        if(pending===current){
          previous=null;
          state.classList.remove('me');
          text('تعذّر تحديث الجولة','تابع الدور من شات تويتش.');
        }
      }finally{
        clearTimeout(timeout);
        if(pending===current){
          pending=null;
          next=setTimeout(refresh,previous?1500:6000);
        }
      }
    };
    const stop=()=>{clearTimeout(next);clearInterval(watch);pending?.abort();pending=null;previous=null;state.classList.remove('me')};
    const change=()=>{
      stop();
      if(!panel.open||this.hidden){get('.frame').replaceChildren();return}
      if(document.hidden)return;
      if (!get('iframe')){
        const frame=document.createElement('iframe');
        frame.src='https://www.twitch.tv/embed/tnx_6/chat?parent=tnx6.xyz&darkpopout';
        frame.title='شات تنكس العام في تويتش';
        frame.setAttribute('sandbox','allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-modals');
        get('.frame').append(frame);
      }
      text('البطاطا الحارة','نشيّك على جولتك…');
      watch=setInterval(tick,250);refresh();
    };
    const visibility=new MutationObserver(change);
    visibility.observe(this,{attributes:true,attributeFilter:['hidden']});
    document.addEventListener('visibilitychange',change);panel.ontoggle=change;
    this.dispose=()=>{visibility.disconnect();document.removeEventListener('visibilitychange',change);stop();get('.frame').replaceChildren()};
  }
  disconnectedCallback(){this.dispose?.();this.dispose=null}
}
if(!customElements.get('tnx-live-chat'))customElements.define('tnx-live-chat',LiveChat);
