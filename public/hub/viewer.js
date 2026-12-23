// Translation is measured from the stage centre, in unscaled CSS pixels.
class ArtworkViewport {
  constructor() {
    this.frameWidth = this.frameHeight = this.width = this.height = 0;
    this.reset();
  }

  reset() {
    this.scale = 1;
    this.x = this.y = 0;
  }

  fit(frameWidth, frameHeight, imageWidth, imageHeight) {
    if (!frameWidth || !frameHeight || !imageWidth || !imageHeight) return;
    const factor = Math.min(frameWidth / imageWidth, frameHeight / imageHeight);
    const width = imageWidth * factor;
    const height = imageHeight * factor;
    if (this.width) this.x *= width / this.width;
    if (this.height) this.y *= height / this.height;
    this.frameWidth = frameWidth;
    this.frameHeight = frameHeight;
    this.width = width;
    this.height = height;
    this.clamp();
  }

  clamp() {
    const limit = (offset, length, frame) => {
      const max = Math.max(0, (length * this.scale - frame) / 2);
      return Math.min(max, Math.max(-max, offset));
    };
    this.x = limit(this.x, this.width, this.frameWidth);
    this.y = limit(this.y, this.height, this.frameHeight);
  }

  move(dx, dy) {
    this.x += dx;
    this.y += dy;
    this.clamp();
  }

  // Keep the point under the cursor or the midpoint of the fingers in place.
  zoom(value, fromX = 0, fromY = 0, toX = fromX, toY = fromY, base = this) {
    const next = Math.min(5, Math.max(1, value));
    // Slow pinches can report less than 1% movement per finger per frame.
    // Snap on the way back to fit, never discard small zoom-in increments.
    if (next === 1 || (next < 1.015 && next < base.scale)) return this.reset();
    const ratio = next / base.scale;
    this.x = toX - (fromX - base.x) * ratio;
    this.y = toY - (fromY - base.y) * ratio;
    this.scale = next;
    this.clamp();
  }
}

function createArtViewer(dialog, onRoute) {
  const get = id => dialog.querySelector('#art-' + id);
  const stage = get('stage');
  const image = get('image');
  const strip = get('strip');
  const previous = get('prev');
  const next = get('next');
  const plus = get('plus');
  const minus = get('minus');
  const reset = get('reset');
  const view = new ArtworkViewport();
  const pointers = new Map();
  let items = [];
  let position = -1;
  let swipe = null;
  let pinch = null;
  let lastTap = null;
  let copyTimer;

  function draw() {
    image.style.transform = `translate3d(${view.x}px,${view.y}px,0) scale(${view.scale})`;
    stage.classList.toggle('zoomed', view.scale > 1);
    reset.textContent = Math.round(view.scale * 100) + '%';
    minus.disabled = view.scale === 1;
    plus.disabled = view.scale === 5;
  }

  function fit() {
    if (!dialog.open || !image.naturalWidth || !image.naturalHeight) return;
    // Coordinates from before a rotation no longer describe this stage.
    // Drop just the active gesture and retain the zoom and image centre.
    if (view.frameWidth !== stage.clientWidth || view.frameHeight !== stage.clientHeight) cancelGesture();
    view.fit(stage.clientWidth, stage.clientHeight, image.naturalWidth, image.naturalHeight);
    image.style.width = view.width + 'px';
    image.style.height = view.height + 'px';
    draw();
  }

  function cancelGesture() {
    for (const id of pointers.keys()) {
      if (stage.hasPointerCapture(id)) stage.releasePointerCapture(id);
    }
    pointers.clear();
    swipe = lastTap = pinch = null;
    stage.classList.remove('dragging');
  }

  function restore() {
    cancelGesture();
    view.reset();
    draw();
  }

  function paint() {
    const item = items[position];
    restore();
    get('title').textContent = 'رسم ' + item.artist;
    const handle = get('handle');
    handle.href = 'https://www.twitch.tv/' + item.twitch;
    handle.querySelector('bdi').textContent = '@' + item.twitch;
    handle.title = 'قناة ' + item.artist + ' على تويتش';
    get('index').textContent = (position + 1) + ' من ' + items.length;
    previous.disabled = next.disabled = items.length < 2;
    get('fallback').hidden = true;
    clearTimeout(copyTimer);
    dialog.querySelector('.copy-label').textContent = 'نسخ الرابط';
    get('copy').classList.remove('copied');
    get('error').hidden = true;
    image.style.visibility = 'hidden';
    image.alt = 'رسمة ' + item.artist;
    image.src = '/FANART/' + item.file;
    if (image.complete && image.naturalWidth) showImage();
    for (const [i,button] of Array.from(strip.children).entries()) {
      if (i === position) button.setAttribute('aria-current','true');
      else button.removeAttribute('aria-current');
    }
    strip.children[position].scrollIntoView({block:'nearest',inline:'center',behavior:'instant'});
    onRoute(item.id);
  }

  function showImage() {
    if (!dialog.open) return;
    fit();
    image.style.visibility = 'visible';
  }

  function open(collection, selected) {
    const index = collection.indexOf(selected);
    if (index < 0) return;
    items = collection;
    position = index;
    strip.replaceChildren(...items.map((item, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.position = i;
      button.setAttribute('aria-label', `فتح رسمة ${item.artist}، ${i+1}`);
      button.title = item.artist;
      const thumb = new Image();
      thumb.alt = '';
      thumb.loading = 'lazy';
      thumb.loading = 'lazy';
      thumb.src = '/hub/gallery/' + item.file + '.webp';
      button.append(thumb);
      return button;
    }));
    if (!dialog.open) dialog.showModal();
    paint();
  }

  function step(delta) {
    if (items.length < 2) return;
    position = (position + delta + items.length) % items.length;
    paint();
  }

  function zoomBy(factor) {
    view.zoom(view.scale * factor);
    draw();
  }

  function relativePoint(event) {
    const box = stage.getBoundingClientRect();
    // The preview itself can be scaled down to fit a smaller screen.
    return {
      x:(event.clientX - box.left - box.width/2) * stage.clientWidth / box.width,
      y:(event.clientY - box.top - box.height/2) * stage.clientHeight / box.height
    };
  }

  function pair() {
    const [a,b] = pointers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }

  function toggleZoom(point) {
    view.zoom(view.scale > 1 ? 1 : 2.5, point.x, point.y);
    draw();
  }

  stage.addEventListener('wheel', event => {
    event.preventDefault();
    if (pointers.size || !event.deltaY) return;
    const point = relativePoint(event);
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
    view.zoom(view.scale * Math.exp(-event.deltaY * unit * 0.0018), point.x, point.y);
    draw();
  }, {passive:false});

  stage.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    const point = relativePoint(event);
    pointers.set(event.pointerId, point);
    stage.setPointerCapture(event.pointerId);
    if (pointers.size === 2) {
      swipe = lastTap = null;
      // Finger updates arrive one at a time. Measure from the starting pair
      // to avoid drifting as an axis crosses from fitted to pannable.
      pinch = {start:pair(), x:view.x, y:view.y, scale:view.scale};
    } else {
      swipe = { ...point, time:event.timeStamp, moved:false, touch:event.pointerType === 'touch' };
    }
    stage.classList.toggle('dragging', view.scale > 1 && pointers.size === 1);
  });

  stage.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return;
    const point = relativePoint(event);
    const last = pointers.get(event.pointerId);
    pointers.set(event.pointerId, point);
    if (pinch) {
      const before = pinch.start;
      const after = pair();
      view.zoom(pinch.scale * after.span / before.span, before.x, before.y, after.x, after.y, pinch);
    } else {
      if (swipe && Math.hypot(point.x-swipe.x,point.y-swipe.y) > 7) swipe.moved = true;
      if (view.scale === 1) return;
      view.move(point.x-last.x, point.y-last.y);
    }
    draw();
  });

  function release(event) {
    if (!pointers.delete(event.pointerId)) return;
    pinch = null;
    if (pointers.size === 1 && view.scale > 1 && view.scale < 1.015) {
      view.reset();
      draw();
    }
    const gesture = swipe;
    swipe = null;
    stage.classList.toggle('dragging', pointers.size === 1 && view.scale > 1);
    if (event.type !== 'pointerup' || !gesture || pointers.size) return;
    const point = relativePoint(event);
    const dx = point.x - gesture.x;
    const dy = point.y - gesture.y;
    const elapsed = event.timeStamp - gesture.time;
    if (gesture.touch && view.scale === 1 && Math.abs(dx) >= 58 && Math.abs(dx) > Math.abs(dy)*1.45 && elapsed <= 900) {
      step(dx > 0 ? 1 : -1);
      return;
    }
    if (gesture.moved || elapsed > 360 || Math.hypot(dx,dy) > 8) {
      lastTap = null;
      return;
    }
    if (lastTap && event.timeStamp - lastTap.time < 330 && Math.hypot(point.x-lastTap.x, point.y-lastTap.y) < 30) {
      toggleZoom(point);
      lastTap = null;
    } else {
      lastTap = {...point, time:event.timeStamp};
    }
  }

  for (const type of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(type,release);
  strip.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    position = Number(button.dataset.position);
    paint();
  });
  plus.onclick = () => zoomBy(1.25);
  minus.onclick = () => zoomBy(1/1.25);
  reset.onclick = restore;
  previous.onclick = () => step(-1);
  next.onclick = () => step(1);
  get('close').onclick = () => dialog.close();
  image.onload = showImage;
  image.onerror = () => { if (dialog.open) get('error').hidden = false; };
  new ResizeObserver(fit).observe(stage);

  dialog.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.tagName === 'INPUT') return;
    switch(event.key) {
      case 'ArrowLeft': step(1); break;
      case 'ArrowRight': step(-1); break;
      case '=': case '+': zoomBy(1.25); break;
      case '-': zoomBy(1/1.25); break;
      case '0': restore(); break;
      default: return;
    }
    event.preventDefault();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    }
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    cancelGesture();
    clearTimeout(copyTimer);
    strip.replaceChildren();
    image.removeAttribute('src');
    onRoute('gallery');
  });

  get('copy').onclick = async () => {
    const current = items[position];
    const link = new URL(location.href);
    if(link.searchParams.get('trial')==='full')link.search='';
    if (window !== window.parent) {
      link.pathname = link.pathname.replace(/site\.html$/, location.protocol === 'file:' ? 'index.html' : '');
      link.search = '';
    }
    link.hash = current.id;
    try {
      await navigator.clipboard.writeText(link.href);
      if (items[position] !== current || !dialog.open) return;
      const button = get('copy');
      const label = button.querySelector('.copy-label');
      button.classList.add('copied');
      label.textContent = 'تم النسخ';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        label.textContent = 'نسخ الرابط';
        button.classList.remove('copied');
      },2000);
    } catch {
      if (items[position] !== current || !dialog.open) return;
      get('fallback').hidden = false;
      get('url').value = link.href;
      get('url').focus();
      get('url').select();
    }
  };
  return {open};
}

export { createArtViewer };
