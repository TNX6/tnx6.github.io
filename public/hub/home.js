import { publicTwitchCalendar, scheduleDay, scheduleDays, publicScheduleDays, homeDays, timeText } from '/events/schedule-module.js';
import { createShowcase } from './showcase.js';
import { createArtViewer } from './viewer.js';
import { dialogMarkup } from './art-dialog.js';
import { artworks } from './art.js';
import { icon } from './icons.js';
import { setupBell } from './notify.js?v=1223b';

const dates = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn',{timeZone:'Asia/Riyadh',weekday:'long',day:'numeric',month:'long'});
const weekday = new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{timeZone:'Asia/Riyadh',weekday:'long'});
const api='https://api.tnx6.xyz/api/';
const social=[
 ['discord-filled','ديسكورد','https://discord.gg/x7FtrfM6Sk'],
 ['youtube-filled','يوتيوب','https://www.youtube.com/@TNX66'],
 ['tiktok','تيك توك','https://www.tiktok.com/@itstnx'],
 ['kick','كيك','https://kick.com/tnx6']
];
const markup=`<link rel="stylesheet" href="/events/site.css">
<link rel="stylesheet" href="/hub/showcase.css">
<link rel="stylesheet" href="/hub/live-player.css">
<link rel="stylesheet" href="/hub/viewer.css">
<link rel="stylesheet" href="/hub/home.css">
<section id="home" class="hero" aria-labelledby="stream-title">
 <div class="wrap hero-inner">
  <div class="stream-copy"><div id="stream-copy">
   <div class="stream-status"><div id="badge" class="eyebrow">${icon('broadcast')}جدول تنكس</div></div>
   <h1 id="stream-title">تنكس <em>TNX6</em></h1>
   <div class="when"><span>${icon('calendar-week')}<bdi id="date">نحدّث المواعيد…</bdi></span><i></i><span>${icon('clock')}بتوقيت السعودية</span></div>
   <p class="topic" id="detail" dir="auto" hidden></p>
   <div class="hero-actions">
    <button type="button" class="btn primary" id="bell" aria-haspopup="dialog">${icon('bell')}<span>نبّهني</span></button>
    <a class="btn secondary" href="https://www.twitch.tv/tnx_6" rel="noreferrer noopener" target="_blank">${icon('brand-twitch')}<span id="channel">قناة تويتش</span></a>
   </div>
   <div class="socials">${social.map(([id,label,url])=>`<a href="${url}" aria-label="${label}" title="${label}" target="_blank" rel="noopener noreferrer">${icon('brand-'+id)}</a>`).join('')}</div>
  </div></div>
  <div id="hero-media"></div>
 </div>
</section>
<section class="wrap coming" aria-labelledby="soon">
 <div class="title-row"><h2 id="soon">المواعيد الجاية</h2><a href="/events/" data-astro-reload>الجدول كامل ${icon('chevron-left')}</a></div>
 <div id="days"></div>
</section>${dialogMarkup}`;
class TnxHome extends HTMLElement {
  connectedCallback() {
    if (this.cleanup) return;
    const root=this.shadowRoot || this.attachShadow({mode:'open'});
    root.innerHTML=markup;
    const get=id=>root.getElementById(id);
    for(const el of root.querySelectorAll('[data-icon]')) el.innerHTML=icon(el.dataset.icon);
    const stopBell=setupBell(get('bell'));
    const hero=get('home'), media=get('hero-media');
    const art=createShowcase(artworks,'Mariyo.webp');
    const viewer=createArtViewer(get('art-viewer'),id=>{if(id!=='gallery')art.select(id)});
    const gallery=()=>{
      if (dead) return;
      art.unmount();hero.classList.remove('is-playing');
      media.innerHTML=art.markup(icon);
      art.mount(media.querySelector('.showcase'),viewer);
      const bottom=document.getElementById('random-fanart-image-bottom');
      if (bottom) bottom.src='/hub/gallery/'+artworks[Math.floor(Math.random()*artworks.length)].file+'.webp';
    };
    let streams=[],entries=[],refreshed=0,busy=false,dead=false,intersect=false,snapshot=null,room=null,loading=false,rendered='';
    gallery();
    let fragment='';try{fragment=decodeURIComponent(location.hash.slice(1))}catch{}
    const initial=artworks.find(a=>a.id===fragment);
    if(initial)viewer.open(artworks,initial);
    const syncPlayer=async()=>{
      if(dead||!intersect||document.hidden||!snapshot?.live||snapshot.stale){
        if(room){const old=room;room=null;old.close();gallery()}
        return;
      }
      if(room||loading)return;
      loading=true;
      try {
        const {createTnxRealtime}=await import('./realtime.js');
        if(dead||!intersect||document.hidden||!snapshot?.live||snapshot.stale)return;
        room=createTnxRealtime('wss://api.tnx6.xyz/api/site-hub/watch',session=>{
          if(dead||!room)return;
          if(!session?.enabled || room.seen(session.start)) {gallery();return}
          art.unmount();
          hero.classList.add('is-playing');
          room.mount(media,{gallery});
        });
      } finally {loading=false}
    };
    const observer=new IntersectionObserver(([entry])=>{intersect=entry.isIntersecting;syncPlayer()});
    observer.observe(hero);
    function render() {
      const now=Date.now(),today=scheduleDay(now),tomorrow=scheduleDay(now+86400000);
      const groups=homeDays(publicScheduleDays(scheduleDays(streams,entries,today,now,snapshot),now));
      const version=JSON.stringify([groups,snapshot,today]);
      if(version===rendered)return;
      rendered=version;
      const row=groups[0]?.rows[0],live=!!snapshot?.live&&!snapshot.stale;
      const named=row?.entries.length>0&&(!live||row.live);
      const title=get('stream-title'),badge=get('badge'),topic=get('detail'),date=get('date');
      const nextDay=row?.date===today?'اليوم':row?.date===tomorrow?'بكرا':row?weekday.format(new Date(row.date+'T00:00:00+03:00')):'';
      badge.classList.toggle('on-air',live);
      hero.classList.toggle('now-live',live);
      badge.innerHTML=live?'<span class="pulse"></span>مباشر على تويتش':icon('broadcast')+(row?(named?'الموعد القادم':'البث القادم'):'جدول تنكس');
      title.replaceChildren();
      title.className='';
      const em=document.createElement('em');
      if(named){
        const bdi=document.createElement('bdi');bdi.textContent=row.title;title.append(bdi);
        title.className='named-appointment'+(row.title.length>20?' long-title':'');
      } else {
        title.append(live||!row?'تنكس ':nextDay+' ');
        em.textContent=live?'لايف':row?.start?timeText(row.start):'TNX6';
        title.append(em);
        if(nextDay.length>4)title.className='narrow-title';
      }
      get('channel').textContent=live?'شاهد البث':'قناة تويتش';
      date.textContent=live?dates.format(now):row?dates.format(new Date(row.date+'T00:00:00+03:00')):'بانتظار الموعد الجاي';
      topic.textContent=live?(snapshot.title||snapshot.game||''):named?(row.start?nextDay+' · '+timeText(row.start):'الوقت يتحدّد قريب'):'';
      topic.hidden=!topic.textContent;
      const cards=groups.map(group=>{
        const link=document.createElement('a');
        link.href='/events/#schedule-'+group.date;link.setAttribute('data-astro-reload','');
        const day=document.createElement('span');
        day.textContent=dates.format(new Date(group.date+'T00:00:00+03:00'));
        link.append(day);
        for(const row of group.rows) {
          const line=document.createElement('bdi'),label=document.createElement('b'),time=document.createElement('strong');
          label.textContent=row.title;
          time.textContent=row.live?'مباشر الآن':row.time?timeText(row.start):'يُحدّد لاحقًا';
          line.append(label,time);link.append(line);
        }
        return link;
      });
      get('days').replaceChildren(...cards);
      if(!cards.length)get('days').textContent='ما فيه مواعيد معلنة حاليًا.';
    }
    async function update(){
      if(dead||busy||document.hidden)return;
      busy=true;
      try{
        if(Date.now()-refreshed>1800000) {
          refreshed=Date.now();
          publicTwitchCalendar().then(rows=>{if(!dead){streams=rows;render()}}).catch(()=>{refreshed=Date.now()-1680000});
        }
        const r=await fetch(api+'site-events',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
        const data=await r.json();
        if(dead)return;
        if(!r.ok||!data.ok)throw Error();
        entries=data.events;
        snapshot=data.broadcast?.stale?null:data.broadcast;
      } catch {snapshot=null}
      finally {busy=false;if(!dead){render();syncPlayer()}}
    }
    const visibility=()=>{syncPlayer();update()};
    const timer=setInterval(update,25000);
    document.addEventListener('visibilitychange',visibility);
    this.cleanup=()=>{
      dead=true;stopBell();observer.disconnect();art.unmount();room?.close();clearInterval(timer);
      document.removeEventListener('visibilitychange',visibility);
    };
    update();
  }
  disconnectedCallback(){this.cleanup?.();this.cleanup=null}
}
if (!customElements.get('tnx-home')) customElements.define('tnx-home',TnxHome);
