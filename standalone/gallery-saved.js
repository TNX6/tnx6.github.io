// Saved artwork is private to this browser. A stable gallery file, not its
// changing position in a sorted / filtered list or a viewer URL, is the key.
const tnxSavedArt=(()=>{
  const storageKey='tnx6:gallery:favorites:v1';
  const byFile=new Map(artworks.map((art,index)=>[art.file,index]));
  const heart='<svg class="art-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.55 4.4 13.2C-2.7 6.1 6 .1 11 5.6l1 1.1 1-1.1c5-5.5 13.7.5 6.6 7.6Z"/></svg>';
  let saved=new Set(), volatile=new URLSearchParams(location.search).has('review'), only=false, pending=false, current=-1;
  const select=s=>document.querySelector(s);
  function load(){
    if(volatile)return;
    let data;
    try{data=localStorage.getItem(storageKey)}catch{volatile=true;return}
    try{
      const files=JSON.parse(data);
      saved=new Set(Array.isArray(files)?files.filter(f=>byFile.has(f)):[]);
    }catch{saved=new Set()}
  }
  function store(){
    if(volatile)return;
    try{
      if(saved.size)localStorage.setItem(storageKey,JSON.stringify([...saved]));
      else localStorage.removeItem(storageKey);
    }catch{volatile=true}
  }
  const title=(art,selected)=>(selected?'إزالة رسمة ':'إضافة رسمة ')+art.artist+(selected?' من المفضلة':' للمفضلة');
  function button(art){
    const selected=saved.has(art.file),label=escapeText(title(art,selected));
    return `<button type="button" class="art-save" data-save-drawing="${byFile.get(art.file)}" aria-pressed="${selected}" aria-label="${label}" title="${label}">${heart}</button>`;
  }
  function tools(){
    // A direct art link may target an unsaved work. New routes open in "all".
    load();only=false;pending=false;current=-1;
    return `<button type="button" id="art-favourites" aria-controls="results" aria-pressed="false" title="المفضلة على هذا المتصفح">${heart} المفضلة <b>${saved.size}</b></button>
      <span class="art-save-warning" role="status" ${volatile?'':'hidden'}>الحفظ مؤقت إلى أن تغلق الصفحة.</span>`;
  }
  function filter(list){return only?list.filter(a=>saved.has(a.file)):list}
  function tiles(list,render){
    if(only){
      select('#art-results').textContent=list.length+' من '+saved.size+' في المفضلة';
      if(!list.length){
        const empty=!saved.size;
        return [`<section class="art-save-empty">
          ${heart}<h2>${empty?'ما حفظت أي رسمة للحين':'ما لقينا رسمة مطابقة في المفضلة'}</h2>
          <p>${empty?'اضغط القلب بجانب اسم الرسّام عشان تحفظ الرسمة في هذا المتصفح.':'جرّب اسم ثاني أو امسح البحث وشوف كل اللي حفظته.'}</p>
          <button type="button" class="btn secondary" ${empty?'data-art-all':'data-action="reset"'}>${empty?'عرض كل الرسمات':'مسح البحث'}</button>
        </section>`];
      }
    }
    return list.map(art=>`<article class="art-save-cell">${render(art)}${button(art)}</article>`);
  }
  function syncButton(b){
    const art=artworks[Number(b.dataset.saveDrawing)];
    if(!art)return;
    const on=saved.has(art.file);
    b.setAttribute('aria-pressed',String(on));
    b.title=title(art,on);b.setAttribute('aria-label',b.title);
  }
  function redraw(){
    // Never replace the viewer's collection, reset zoom, or move the selected
    // image while the user is looking at it. Reconcile the grid on close.
    if(current>=0&&select('#art-viewer')?.open){pending=true;return}
    pending=false;
    const active=document.activeElement;
    const all=Array.from(document.querySelectorAll('.art-save-cell'));
    const at=all.findIndex(el=>el.contains(active));
    const keep=at<0?null:all[at].querySelector('.art-save').dataset.saveDrawing;
    const wasHeart=active?.matches('.art-save');
    renderResults();
    if(at<0)return;
    const after=Array.from(document.querySelectorAll('.art-save-cell'));
    const cell=after.find(el=>el.querySelector('.art-save').dataset.saveDrawing===keep)||after[Math.min(at,after.length-1)];
    const focus=cell?.querySelector(wasHeart?'.art-save':'.art-tile')||select('.art-save-empty button')||select('#art-favourites');
    focus?.focus({preventScroll:true});
  }
  function sync(){
    const toggle=select('#art-favourites');
    if(!toggle)return;
    toggle.querySelector('b').textContent=String(saved.size);
    toggle.setAttribute('aria-pressed',String(only));
    const warning=select('.art-save-warning');
    if(warning)warning.hidden=!volatile;
    document.querySelectorAll('.art-save').forEach(syncButton);
    if(only)redraw();
  }
  function change(index){
    const art=artworks[index];
    if(!art)return;
    load();
    if(saved.has(art.file))saved.delete(art.file);
    else saved.add(art.file);
    store();sync();
    const msg=saved.has(art.file)?'أضفت الرسمة للمفضلة':'أزلت الرسمة من المفضلة';
    const status=select('#art-saved-status');
    if(status)status.textContent=msg+(volatile?' مؤقتًا':'');
    else if(typeof inform==='function')inform(msg);
  }
  function viewer(page,id){
    const target=page==='gallery'?artworks.findIndex(art=>art.id===id):-1;
    const header=select('#art-viewer .art-header');
    if(!header)return;
    current=target;
    if(target<0){
      header.querySelector('.art-save')?.remove();
      header.querySelector('#art-saved-status')?.remove();
      if(pending&&page==='gallery'&&select('#art-favourites'))redraw();
      return;
    }
    let b=header.querySelector('.art-save');
    if(!b){
      header.querySelector('#art-copy').insertAdjacentHTML('beforebegin',button(artworks[target])+'<span id="art-saved-status" role="status"></span>');
      b=header.querySelector('.art-save');
    }
    b.dataset.saveDrawing=String(target);
    syncButton(b);
    header.querySelector('#art-saved-status').textContent='';
  }
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('button');
    const toggle=select('#art-favourites');
    if(!toggle||!trigger)return;
    if(trigger===toggle){only=!only;sync();if(!only)redraw();return}
    if(trigger.hasAttribute('data-art-all')){
      only=false;select('#search').value='';select('#art-filter').value='';
      sync();redraw();toggle.focus({preventScroll:true});return;
    }
    if(trigger.hasAttribute('data-save-drawing'))change(Number(trigger.dataset.saveDrawing));
  });
  window.addEventListener('storage',e=>{
    if(volatile||e.key!==null&&e.key!==storageKey||!select('#art-favourites'))return;
    load();sync();
  });
  return {tools,filter,tiles,viewer};
})();
