const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(installed){
  const {icon}=await import('./icons.js');
  const home='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10h-6v-7H9v7H3Z"/></svg>';
  const pages=[['/','الرئيسية'],['/events/','الجدول','calendar-week'],['/fan-art/','المعرض','photo'],['/profile-v2/','بروفايلي','user-circle'],['/leaderboards/','الترتيب','trophy']];
  function add(){
    if(document.getElementById('tnx6-mobile-nav'))return;
    const node=document.createElement('div');
    node.id='tnx6-mobile-nav';
    const root=node.attachShadow({mode:'open'});
    const current=location.pathname.replace(/\/?$/,'/');
    root.innerHTML=`<style>
      :host{display:none}
      @media(max-width:1024px){
        :host{display:block;height:calc(68px + env(safe-area-inset-bottom,0px))}
        nav{display:flex;margin:0 auto;position:fixed;inset:auto 0 0;z-index:65;box-sizing:border-box;
          border-top:1px solid #ffffff19;background:#10101af7;color:#bcbccc;direction:rtl;
          padding:6px 4px calc(6px + env(safe-area-inset-bottom,0px));font:500 12px Rubik,Arial,sans-serif}
        a{display:flex;flex:1;align-items:center;flex-direction:column;gap:4px;justify-content:center;
          text-decoration:none;color:inherit;min-height:52px;touch-action:manipulation;border-radius:14px}
        svg{width:21px;height:21px}
        a[aria-current]{color:#ffcc75;font-weight:700;background:linear-gradient(180deg,#ffca6416,transparent)}
        a:focus-visible{outline:2px solid #ffcc75;outline-offset:-2px}
        a:active{background:#ffffff12}
        @media(max-width:350px){nav{font-size:11px}}
      }
    </style><nav aria-label="التنقل السريع">${pages.map(([url,label,glyph])=>
      `<a data-astro-reload href="${url}"${current===url?' aria-current="page"':''}>${glyph?icon(glyph):home}${label}</a>`).join('')}</nav>`;
    document.body.append(node);
  }
  document.addEventListener('astro:page-load',add);
  add();
}
