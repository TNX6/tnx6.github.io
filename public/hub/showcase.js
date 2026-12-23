// The artwork, attribution and deep link always come from the same gallery entry.
function createShowcase(gallery, firstFile = '') {
  const duration = 8000;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const order = [
    'flory.webp','Mariyo.webp','anyang_chii.webp','Flory4.webp','NORH.webp',
    'Bello1.webp','Flory8.webp','Anyang.webp','ba3eerwut.png','Flory7.webp',
    'Mazen.png','agx74o.webp','Flory5.webp','αιƙσღ.webp','Mariyo.png',
    'Flory3.png','liliostar3.webp','Flory6.webp','Bello.webp','pekz0.webp',
    'Flory2.webp','kanai.webp'
  ];
  // Spread multiple pieces by the same artist apart. New submissions still join the loop.
  const items = [...new Set([...order.map(file => gallery.find(art => art.file === file)), ...gallery])].filter(Boolean);
  const src = art => '/hub/gallery/' + art.file + '.webp';
  // A wide cover cuts more of each portrait than the phone layout. Keep the
  // focal point on the important part of the original drawing in each format.
  const placement = {
    'Mariyo.webp':[10,7], 'Mariyo.png':[30,22], 'NORH.webp':[13,12],
    'Anyang.webp':[31,19], 'kanai.webp':[41,23], 'Flory4.webp':[42,24],
    'Flory2.webp':[55,32], 'Flory6.webp':[56,33], 'Flory7.webp':[59,30],
    'Flory8.webp':[34,22], 'Mazen.png':[39,34], 'liliostar3.webp':[47,29],
    'ba3eerwut.png':[36,25], 'anyang_chii.webp':[45,30]
  };
  let index = Math.max(0,items.findIndex(art=>art.file===firstFile));
  let paused = reducedMotion.matches;
  let mounted = null;
  const at = delta => items[(index + delta + items.length) % items.length];

  function markup(icon) {
    if (!items.length) return '';
    const active = at(0);
    return `<section class="showcase" aria-label="من رسمات المجتمع" aria-roledescription="عرض متبدّل">
      <div class="art-pile">
        <div class="art-aura" aria-hidden="true"></div>
        <button class="peek previous" data-shift="-1" tabindex="-1" aria-label="عرض الرسمة السابقة">
          <img alt="" draggable="false" src="${src(at(-1))}" fetchpriority="low">
        </button>
        <button class="peek next" data-shift="1" tabindex="-1" aria-label="عرض الرسمة التالية">
          <img alt="" draggable="false" src="${src(at(1))}" fetchpriority="low">
        </button>
        <a class="featured-art" href="#${active.id}" draggable="false" aria-haspopup="dialog" title="فتح الرسمة بالحجم الكامل">
          <img src="${src(active)}" fetchpriority="high" draggable="false" alt="رسمة ${active.artist}">
        </a>
      </div>
      <div class="showcase-bar">
        <a class="artist-credit" href="#${active.id}" aria-haspopup="dialog" tabindex="-1">
          ${icon('palette')}<span>رسم <strong>${active.artist}</strong></span>
        </a>
        <span class="showcase-line"></span>
        <div class="showcase-buttons">
          <button class="icon-button" data-shift="-1" aria-label="الرسمة السابقة" title="الرسمة السابقة">${icon('chevron-right')}</button>
          <button class="icon-button rotate-toggle" type="button" aria-label="إيقاف التبديل التلقائي">
            <svg class="rotation-ring" aria-hidden="true" viewBox="0 0 40 40">
              <circle class="track" cx="20" cy="20" r="17"></circle>
              <circle class="elapsed" cx="20" cy="20" r="17" pathLength="100"></circle>
            </svg>
            <svg class="icon pause-symbol" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
              <rect x="5" y="4" width="5" height="16" rx="1.25"/><rect x="14" y="4" width="5" height="16" rx="1.25"/>
            </svg>
            ${icon('player-play-filled')}
          </button>
          <button class="icon-button" data-shift="1" aria-label="الرسمة التالية" title="الرسمة التالية">${icon('chevron-left')}</button>
        </div>
      </div>
    </section>`;
  }

  function mount(root, viewer) {
    if (!root) return;
    const get = selector => root.querySelector(selector);
    const front = get('.featured-art');
    const central = front.querySelector('img');
    const credit = get('.artist-credit');
    const pile = get('.art-pile');
    const toggle = get('.rotate-toggle');
    const previous = get('.previous img');
    const next = get('.next img');
    const aura = get('.art-aura');
    const listeners = new AbortController();
    const on = (el, type, fn) => el.addEventListener(type, fn, {signal:listeners.signal});
    let inView = true;
    let gesture = null;
    let preventClick = false;
    let keyboardFocus = false;
    let clock;
    let revision = 0;

    function updatePlayback() {
      const blocked = paused || !inView || document.hidden || keyboardFocus || gesture ||
        document.querySelector('dialog[open]') || root.getRootNode().querySelector('dialog[open]') || items.length < 2;
      if (blocked) clock.pause();
      else if (clock.playState !== 'running') clock.play();
      toggle.title = paused ? 'تشغيل التبديل التلقائي' : 'إيقاف التبديل التلقائي';
      toggle.setAttribute('aria-label',toggle.title);
      toggle.classList.toggle('stopped',paused);
      credit.setAttribute('aria-live', blocked ? 'polite' : 'off');
    }

    function restartClock() {
      clock?.cancel();
      // The ring and swap share one clock, including pauses during gallery viewing.
      clock = get('.elapsed').animate(
        [{strokeDashoffset:'100'}, {strokeDashoffset:'0'}],
        {duration, fill:'forwards', easing:'linear'}
      );
      clock.onfinish = () => shift(1);
      updatePlayback();
    }

    function sizeArt() {
      if (!central.naturalHeight) return;
      const ratio = central.naturalWidth / central.naturalHeight;
      pile.classList.toggle('landscape', ratio > 1.18);
      pile.classList.toggle('panorama', ratio > 1.96);
      pile.style.setProperty('--art-ratio', String(ratio));
    }

    function paint(animate) {
      const art = at(0);
      const path = src(art);
      const [wide,phone] = placement[art.file] || [34,27];
      central.style.setProperty('--cover-wide',wide+'%');
      central.style.setProperty('--cover-phone',phone+'%');
      central.src = path;
      central.alt = 'رسمة ' + art.artist;
      previous.src = src(at(-1));
      next.src = src(at(1));
      aura.style.backgroundImage = 'url("' + path + '")';
      front.setAttribute('href', '#' + art.id);
      front.setAttribute('aria-label','فتح رسمة ' + art.artist + ' في المعرض');
      credit.setAttribute('href', '#' + art.id);
      credit.querySelector('strong').textContent = art.artist;
      if (central.complete) sizeArt();
      if (animate && !reducedMotion.matches) {
        for (const image of [central,previous,next]) {
          image.animate([{opacity:.2},{opacity:1}], {duration:420,easing:'ease-out'});
        }
      }
      restartClock();
    }

    function shift(direction) {
      if (items.length < 2) return;
      const incoming = direction > 0 ? next : previous;
      const currentRevision = ++revision;
      const advance = () => {
        if (currentRevision !== revision || !root.isConnected) return;
        index = (index + items.length + direction) % items.length;
        paint(true);
      };
      if (incoming.complete && incoming.naturalWidth) advance();
      else incoming.decode().then(advance, () => {
        if (currentRevision === revision && root.isConnected) restartClock();
      });
    }

    function select(id) {
      const newIndex = items.findIndex(art => art.id === id);
      if (newIndex < 0 || newIndex === index) return;
      revision++;
      index = newIndex;
      paint(false);
    }

    function openArt(event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      revision++;
      viewer.open(items,at(0));
    }

    on(central,'load',sizeArt);
    on(pile,'dragstart',event => event.preventDefault());
    on(credit,'click',openArt);
    on(front,'click',openArt);
    for (const button of root.querySelectorAll('[data-shift]')) {
      on(button,'click', () => shift(Number(button.dataset.shift)));
    }
    on(toggle,'click', () => {
      paused = !paused;
      keyboardFocus = false;
      updatePlayback();
    });

    on(root,'keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        shift(event.key === 'ArrowLeft' ? 1 : -1);
      }
    });
    on(root,'focusin', event => {
      keyboardFocus = event.target.matches(':focus-visible') && event.target !== toggle;
      updatePlayback();
    });
    on(root,'focusout', event => {
      if (!root.contains(event.relatedTarget)) {
        keyboardFocus = false;
        updatePlayback();
      }
    });
    on(pile,'pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      preventClick = false;
      gesture = {id:event.pointerId, x:event.clientX, y:event.clientY};
      event.target.setPointerCapture(event.pointerId);
      updatePlayback();
    });
    function endGesture(event) {
      if (event.pointerId !== gesture?.id) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      gesture = null;
      if (event.type === 'pointerup' && Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)*1.4) {
        preventClick = true;
        shift(dx > 0 ? 1 : -1);
      }
      updatePlayback();
    }
    for (const type of ['pointerup','pointercancel','lostpointercapture']) on(pile,type,endGesture);
    pile.addEventListener('click',event=>{
      if (preventClick && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
      }
      preventClick = false;
    }, {capture:true,signal:listeners.signal});

    on(document,'visibilitychange',updatePlayback);
    on(reducedMotion,'change',event=>{ paused = event.matches; updatePlayback(); });
    const visibility = new IntersectionObserver(entries=>{
      inView = entries[0].isIntersecting;
      updatePlayback();
    });
    const modals = new MutationObserver(updatePlayback);
    for (const dialog of document.querySelectorAll('dialog')) modals.observe(dialog,{attributeFilter:['open']});
    for (const dialog of root.getRootNode().querySelectorAll('dialog')) modals.observe(dialog,{attributeFilter:['open']});
    visibility.observe(root);
    root.classList.toggle('single', items.length < 2);
    paint(false);
    mounted = {
      select,
      destroy(){
        revision++;
        listeners.abort();
        clock.onfinish = null;
        clock.cancel();
        visibility.disconnect();
        modals.disconnect();
      }
    };
  }

  return {
    markup, mount,
    select(id){ mounted?.select(id); },
    unmount(){ mounted?.destroy(); mounted = null; }
  };
}

export { createShowcase };
