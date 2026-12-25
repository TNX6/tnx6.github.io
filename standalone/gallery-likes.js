// All totals and the current member's heart come from the site, never local favorites.
const tnxGalleryLikes=(()=>{
 const path='/api/site-hub/gallery-likes';
 const heart='<svg class="art-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.55 4.4 13.2C-2.7 6.1 6 .1 11 5.6l1 1.1 1-1.1c5-5.5 13.7.5 6.6 7.6Z"/></svg>';
 const byFile=new Map(artworks.map((art,i)=>[art.file,i]));
 const pending=new Set();
 let counts=new Map(), popular=false, loaded=false, generation=0, sortOnClose=false, outdated=false;
 const entry=a=>counts.get(a.file)||{liked:false,total:0};
 const valid=r=>r&&byFile.has(r.artwork)&&Number.isSafeInteger(r.total)&&r.total>=0&&typeof r.liked==='boolean';
 function tools(){
  popular=false;sortOnClose=false;loaded=false;counts.clear();outdated=false;
  queueMicrotask(refresh);
  return `<button type="button" id="art-popular" aria-controls="results" aria-pressed="false" disabled>${heart}الأكثر إعجابًا</button>
    <span class="art-like-warning" role="status" hidden></span>`;
 }
 function sort(list){
  if(popular)list.sort((a,b)=>entry(b).total-entry(a).total);
 }
 function props(a){
  const {liked,total}=entry(a);
  const label=(liked?'إلغاء الإعجاب برسمة ':'إعجاب برسمة ')+a.artist+(loaded&&total>0?' · '+readableNumber(total)+' إعجاب':'');
  const value=total>=1000?new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(total):String(total);
  return {liked,label,value:!loaded?'—':total>0?value:''};
 }
 function button(a){
  const {liked,label,value}=props(a);
  return `<button type="button" class="art-like" data-like-art="${byFile.get(a.file)}" aria-pressed="${liked}" aria-label="${escapeText(label)}" title="${escapeText(label)}" ${pending.has(a.file)||!loaded?'disabled':''}>${heart}<bdi dir="ltr">${value}</bdi></button>`;
 }
 const tiles=(list,render)=>list.map(a=>`<article class="art-like-cell">${render(a)}${button(a)}</article>`);
 function syncButton(b){
  const a=artworks[Number(b.dataset.likeArt)];
  if(!a)return;
  const {liked,label,value}=props(a);
  b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(liked));
  b.disabled=pending.has(a.file)||!loaded;
  b.setAttribute('aria-busy',String(pending.has(a.file)));
  b.querySelector('bdi').textContent=value;
 }
 function redraw(){
  if(!$('#art-popular'))return;
  if(artDialog.open){sortOnClose=true;return}
  sortOnClose=false;
  const keep=document.activeElement?.dataset?.likeArt;
  renderResults();
  if(keep!==undefined)$('#results [data-like-art="'+keep+'"]')?.focus({preventScroll:true});
 }
 function sync(reorder=false){
  const toggle=$('#art-popular');
  if(!toggle)return;
  toggle.disabled=!loaded;toggle.setAttribute('aria-pressed',String(popular));
  $$('.art-like').forEach(syncButton);
  if(reorder&&popular)redraw();
 }
 function warning(text=''){
  const el=$('.art-like-warning');
  if(!el)return;
  el.hidden=!text;el.textContent=text;
  if(text)el.insertAdjacentHTML('beforeend',' <button type="button" data-refresh-art>إعادة المحاولة</button>');
  const status=$('#art-liked-status');
  if(status){status.textContent=text;status.hidden=!text}
 }
 async function refresh(){
  if(!$('#art-popular'))return;
  if(pending.size){outdated=true;return}
  const version=++generation;
  try{
   const [data]=await Promise.all([accountAPI(path),firstIdentity]);
   if(version!==generation||!$('#art-popular'))return;
   if(!Array.isArray(data.items)||!data.items.every(valid))throw Error();
   counts=new Map(data.items.map(r=>[r.artwork,r]));
   loaded=true;warning();sync(true);
  }catch{
   if(version===generation)warning('تعذّر تحديث الإعجابات.');
  }
 }
 function login(){
  modal(`<h2 id="dialog-title">إعجاب بالرسمة</h2>
   <p>سجّل دخولك بحساب تويتش عشان تقدر تحط لايك للرسّام.</p>
   <a class="btn primary" href="https://api.tnx6.xyz/auth/twitch/login">${icon('brand-twitch')}تسجيل الدخول بتويتش</a>
   <button type="button" class="text-link" data-action="close">رجوع للرسمة</button>`,'art-login center');
 }
 async function change(a){
  if(!a||!loaded||pending.has(a.file))return;
  const expectedAccount=session.account?.id;
  if(!expectedAccount)return login();
  const liked=!entry(a).liked;
  pending.add(a.file);++generation;sync();warning();
  let changed=false;
  try{
   const {item}=await writeAccount(path,{artwork:a.file,liked,expectedAccount});
   if(!valid(item)||item.artwork!==a.file||item.liked!==liked||session.account?.id!==expectedAccount)throw Error();
   counts.set(a.file,item);changed=true;
  }catch(err){
   if(err.status===401)login();
   else if(err.reason==='OFFLINE')warning('انقطع الاتصال. ما أرسلنا الإعجاب.');
   else if(err.status===409)warning('تغيّر الحساب. حدّث الصفحة قبل المتابعة.');
   else warning(err.status===429?'تمهّل شوي قبل المحاولة.':'ما وصل تأكيد الإعجاب. حدّث العدد قبل المحاولة.');
  }finally{
   pending.delete(a.file);sync(changed);
   if(!pending.size&&outdated){outdated=false;refresh()}
  }
 }
 function viewer(page,id){
  const target=page==='gallery'?artworks.findIndex(a=>a.id===id):-1;
  const header=$('#art-viewer .art-header');
  if(!header)return;
  if(target<0){
   header.querySelector('.art-like')?.remove();
   header.querySelector('#art-liked-status')?.remove();
   if(sortOnClose&&page==='gallery')redraw();
   return;
  }
  let b=header.querySelector('.art-like');
  if(!b){
   header.querySelector('#art-copy').insertAdjacentHTML('beforebegin',button(artworks[target])+'<span id="art-liked-status" role="status" hidden></span>');
   b=header.querySelector('.art-like');
  }
  b.dataset.likeArt=String(target);syncButton(b);
  $('#art-liked-status').hidden=true;
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');
  if(!b||!$('#art-popular'))return;
  if(b.id==='art-popular'){popular=!popular;sync();redraw();return}
  if(b.hasAttribute('data-refresh-art'))return refresh();
  if(b.hasAttribute('data-like-art'))change(artworks[Number(b.dataset.likeArt)]);
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 window.addEventListener('pageshow',ev=>{if(ev.persisted)refresh()});
 return {tools,sort,tiles,viewer,reconnect:refresh};
})();
