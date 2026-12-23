// A local PNG is prepared before each save/share gesture, including on iOS.
const tnxScorecard=(()=>{
  const W=1600,H=900, left=735,right=1500;
  const units={'ي':'يوم','س':'ساعة','د':'دقيقة','ث':'ثانية'};
  let background;
  function loadImage(src){
    return new Promise(resolve=>{
      const image=new Image();
      image.crossOrigin='anonymous';
      image.onload=()=>resolve(image);
      image.onerror=()=>resolve(null);
      image.src=src;
    });
  }
  function draw(ctx,art,face,name,rows,win){
    ctx.fillStyle='#101119';
    ctx.fillRect(0,0,W,H);
    if(art)ctx.drawImage(art,0,0,W,H);
    ctx.textBaseline='middle';
    const setFont=(size,weight,display=false)=>{
      ctx.font=display?'italic 900 '+size+'px Tomorrow, sans-serif':weight+' '+size+'px Rubik, sans-serif';
    };
    function text(value,x,y,size,weight,color,width,align='right',dir='rtl',display=false){
      ctx.direction=dir;ctx.textAlign=align;ctx.fillStyle=color;
      setFont(size,weight,display);
      const measured=ctx.measureText(value).width;
      if(measured>width)setFont(Math.max(32,Math.floor(size*width/measured)),weight,display);
      ctx.fillText(value,x,y,width);
    }
    // The nameplate is part of the plinth in the artwork.
    function wordmark(x,y){
      setFont(59,900,true);
      const start=x-ctx.measureText('TNX6').width/2;
      text('TNX',start,y,59,900,'#faf7ef',190,'left','ltr',true);
      text('6',start+ctx.measureText('TNX').width,y,59,900,'#ffca68',70,'left','ltr',true);
    }
    wordmark(368,720);
    if(win){
      const center=1115,room=784;
      const caption=(win.category==='contest'?'مسابقات تنكس':'جوائز تنكس')+' '+win.year;
      const middle=face?448:283;
      if(face){
        const y=226,r=126,side=Math.min(face.naturalWidth,face.naturalHeight);
        ctx.save();
        ctx.beginPath();ctx.arc(center,y,r+11,0,2*Math.PI);
        ctx.strokeStyle='#ffcd74';ctx.lineWidth=6;ctx.stroke();
        ctx.beginPath();ctx.arc(center,y,r,0,2*Math.PI);ctx.clip();
        ctx.drawImage(face,(face.naturalWidth-side)/2,(face.naturalHeight-side)/2,side,side,center-r,y-r,2*r,2*r);
        ctx.restore();
      }
      text(caption,center,middle,49,530,'#ded8d3',room,'center');
      const words=win.title.split(/\s+/);
      let lines=[win.title];
      setFont(83,700);
      if(words.length>1&&ctx.measureText(win.title).width>room){
        let best=Infinity;
        for(let i=1;i<words.length;i++){
          const pair=[words.slice(0,i).join(' '),words.slice(i).join(' ')];
          const width=Math.max(...pair.map(v=>ctx.measureText(v).width));
          if(width<best){best=width;lines=pair}
        }
      }
      const gold=ctx.createLinearGradient(0,middle+54,0,middle+206);
      gold.addColorStop(0,'#ffe4a5');gold.addColorStop(1,'#ffb451');
      const size=lines.length===1?96:72;
      lines.forEach((line,i)=>text(line,center,middle+(lines.length===1?129:94+i*84),size,730,gold,room,'center'));
      const nameY=middle+(lines.length===1?256:290);
      text(name,center,nameY,76,650,'#fff',room,'center',/[\u0590-\u08ff]/.test(name)?'rtl':'ltr');
      return;
    }
    function divider(y){
      const light=ctx.createLinearGradient(left,0,right,0);
      light.addColorStop(0,'#ffffff14');light.addColorStop(.5,'#ffffff35');light.addColorStop(1,'#ffffff1e');
      ctx.fillStyle=light;ctx.fillRect(left,y,right-left,2);
    }
    if(face){
      const x=right-81,y=159,r=77;
      ctx.save();
      ctx.beginPath();ctx.arc(x,y,r+6,0,2*Math.PI);
      ctx.strokeStyle='#ffcf7d';ctx.lineWidth=4;ctx.stroke();
      ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.clip();
      const side=Math.min(face.naturalWidth,face.naturalHeight);
      ctx.drawImage(face,(face.naturalWidth-side)/2,(face.naturalHeight-side)/2,side,side,x-r,y-r,r*2,r*2);
      ctx.restore();
    }
    const end=face?right-205:right;
    text('لوحة الصدارة',end,108,45,550,'#ffcc77',end-left);
    text(name,end,197,84,730,'#ffffff',end-left,'right',/[\u0590-\u08ff]/.test(name)?'rtl':'ltr');
    divider(295);
    function rank(n,x,y,size,width,align){
      const shades=({1:['#ffe7a4','#ffba4d'],2:['#f2f6ff','#acbcd8'],3:['#ffd3ab','#e9915e']})[n]||['#ffe5b8','#ffca75'];
      const metal=ctx.createLinearGradient(0,y-size*.42,0,y+size*.42);
      metal.addColorStop(0,shades[0]);metal.addColorStop(1,shades[1]);
      // Tomorrow's heavy hash fills in at phone sizes. Set it separately from the numeral.
      const digits=String(n),gap=size*.055;
      setFont(size,900,true);
      const numWidth=Math.max(...rows.map(row=>ctx.measureText(String(row.rank)).width));
      setFont(size*.69,550);
      const hashWidth=ctx.measureText('#').width;
      const total=hashWidth+gap+numWidth,scale=Math.min(1,width/total);
      const origin=align==='center'?x-total*scale/2:x-total*scale;
      text('#',origin,y+size*.065*scale,size*.69*scale,550,metal,hashWidth*scale+2,'left','ltr');
      text(digits,origin+(hashWidth+gap+numWidth/2)*scale,y,size*scale,900,metal,numWidth*scale+3,'center','ltr',true);
    }
    function layoutValue(row,width,size){
      if(row.key!=='watchtime'||!/^(?:\s*\d+\s*[يسدث])+\s*$/.test(row.value)){
        setFont(size,690);
        const span=Math.min(width,ctx.measureText(row.value).width);
        return {width:span,draw(x,y){
          // Spread the digits within the value column without moving its edge beside the rank.
          const count=row.value.length;
          if(rows.length>1&&row.key==='points'&&count>1&&'letterSpacing' in ctx){
            const spacing=Math.min(size*.055,Math.max(0,right-x-span)/(count-1));
            ctx.save();
            ctx.letterSpacing=spacing+'px';
            text(row.value,x,y,size,690,'#fff',span+spacing*count+1,'left','ltr');
            ctx.restore();
          }else text(row.value,x,y,size,690,'#fff',span,'left','ltr');
        }};
      }
      // Draw each numeral and unit as a pair, ordered from the right in Arabic.
      const parts=[...row.value.matchAll(/(\d+)\s*([يسدث])/g)];
      const runs=parts.flatMap(([,value,key])=>[
        {value,size:size*.88,weight:680,color:'#fff',dir:'ltr',space:10},
        {value:units[key],size:size*.62,weight:500,color:'#d4d5df',dir:'rtl',space:21}
      ]);
      let total=0;
      for(const run of runs){
        setFont(run.size,run.weight);
        run.width=ctx.measureText(run.value).width;
        total+=run.width+run.space;
      }
      total-=runs[runs.length-1].space;
      const scale=Math.min(1,width/total);
      return {width:total*scale,draw(x,y){
        let pen=x+total*scale;
        for(const run of runs){
          text(run.value,pen,y,run.size*scale,run.weight,run.color,run.width*scale+2,'right',run.dir);
          pen-=(run.width+run.space)*scale;
        }
      }};
    }
    if(rows.length===1){
      const row=rows[0],cx=(left+right)/2;
      text(row.label,cx,390,53,520,'#d2d2dd',right-left,'center');
      rank(row.rank,cx,557,196,right-left-20,'center');
      const value=layoutValue(row,right-left,89);
      value.draw(cx-value.width/2,738);
    }else{
      const dense=rows.length>2, step=505/rows.length, gap=dense?36:46;
      // One rank column and one shared value edge, sized for the widest row.
      const maxRank=Math.max(...rows.map(row=>row.rank));
      const rankWidth=maxRank<10?145:maxRank<100?215:280;
      const room=right-left-rankWidth-gap;
      const scoreSize=dense?78:92, timeSize=dense?61:77;
      const values=rows.map(row=>layoutValue(row,room,row.key==='watchtime'?timeSize:scoreSize));
      const valueX=right-Math.max(...values.map(value=>value.width));
      rows.forEach((row,i)=>{
        const cy=303+(i+.5)*step;
        if(i)divider(303+i*step);
        text(row.label,right,cy-(dense?38:48),dense?38:50,500,'#c9cbdb',room);
        const valueY=cy+(dense?33:39);
        values[i].draw(valueX,valueY);
        rank(row.rank,valueX-gap,valueY-(dense?5:7),dense?85:110,rankWidth,'right');
      });
    }
  }

  function open({id,name,portrait,results=[],win}){
    const tabs=results.length>1?[{key:'all',label:'الكل'},...results]:[];
    const filters=tabs.map(({key,label},i)=>`<button type="button" data-score="${key}" aria-pressed="${i===0}">${escapeText(label)}</button>`).join('');
    const caption=win?'بطاقة الفوز':'بطاقة الترتيب';
    const extra=win?.members?`<div class="win-extra">
      <button type="button" data-hub="member" data-value="${escapeText(id)}">${icon('user-circle')} بطاقة العضو</button>
      <button type="button" data-hub="copy" data-value="${escapeText([name,win.title,'TNX6 '+win.year].join(' · '))}">${icon('copy')} نسخ التكريم</button>
    </div>`:'';
    modal(`<section class="scorecard${win?' win-card':''}">
      <header class="score-head">
        ${win?'':`<button class="icon-button" data-hub="member" data-value="${escapeText(id)}" title="رجوع للبطاقة" aria-label="رجوع للبطاقة">${icon('chevron-right')}</button>`}
        <h2 id="dialog-title" tabindex="-1" autofocus>${caption}</h2>
      </header>
      <div class="score-preview" aria-busy="true">
        <canvas width="${W}" height="${H}" role="img" aria-label="${caption}، ${escapeText(name)}"></canvas>
      </div>
      ${win?.reason?`<p class="win-reason"><b>سبب الفوز</b> ${escapeText(win.reason)}</p>`:''}
      ${filters||portrait?`<div class="score-settings">
        ${filters?`<div class="score-options" role="group" aria-label="النتائج في الصورة">${filters}</div>`:''}
        ${portrait?`<label class="score-portrait"><input type="checkbox" role="switch" checked aria-label="إظهار صورة العضو"><span>صورة العضو</span></label>`:''}
      </div>`:''}
      <div class="score-actions">
        <button class="btn primary" data-export="save" disabled>${icon('download')} حفظ الصورة</button>
        <button class="btn secondary" data-export="share" disabled hidden><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M12 15V3m-4 4 4-4 4 4M7 10H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2"/></svg> مشاركة</button>
        <button class="btn secondary" data-export="copy" disabled hidden>${icon('copy')} نسخ الصورة</button>
      </div>
      ${extra}<div class="score-message" role="status"></div>
    </section>`,'score-dialog');
    const root=$('.scorecard'),get=s=>root.querySelector(s);
    get('#dialog-title').focus({preventScroll:true});
    const canvas=get('canvas'),preview=get('.score-preview'),face=get('.score-portrait input');
    const buttons=[...root.querySelectorAll('[data-export]')],choices=[...root.querySelectorAll('[data-score]')];
    const notice=get('.score-message');
    let revision=0,active='all',file=null;
    const art=(background??=loadImage('assets/tnx6-ranking-trophy.webp'));
    const photo=portrait?loadImage(portrait):null;
    const fonts=document.fonts?Promise.allSettled([document.fonts.load('700 64px Rubik'),document.fonts.load('italic 900 59px Tomorrow')]):null;
    async function refresh(){
      const ticket=++revision,includeFace=!!face?.checked;
      const rows=results.filter(row=>active==='all'||row.key===active);
      file=null;
      for(const button of buttons)button.disabled=true;
      notice.textContent='';
      preview.setAttribute('aria-busy','true');
      try{
        const [scene,head]=await Promise.all([art,includeFace?photo:null,fonts]);
        if(ticket!==revision||!root.isConnected)return;
        if(!scene)throw new Error('Missing scorecard artwork');
        if(includeFace&&!head){
          face.checked=false;face.disabled=true;
          notice.textContent='تعذّر تحميل صورة العضو. البطاقة جاهزة بدونها.';
        }
        draw(canvas.getContext('2d'),scene,head,name,rows,win);
        canvas.setAttribute('aria-label',win?[win.title,name,win.year].join('، '):[name,...rows.map(r=>r.label+'، المركز '+r.rank+'، '+r.value)].join('، '));
        preview.setAttribute('aria-busy','false');
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(ticket!==revision||!root.isConnected)return;
        if(!blob)throw new Error('PNG unavailable');
        file=new File([blob],win?'TNX6-winner.png':'TNX6-ranking.png',{type:'image/png'});
        let canShare=false;
        try{
          canShare=typeof navigator.share==='function'&&(!navigator.canShare||navigator.canShare({files:[file]}));
        }catch{ /* A blocked share API should not prevent local downloads. */ }
        get('[data-export="share"]').hidden=!canShare;
        get('[data-export="copy"]').hidden=canShare||!navigator.clipboard?.write||typeof ClipboardItem==='undefined';
        for(const button of buttons)button.disabled=false;
      }catch{
        if(ticket!==revision||!root.isConnected)return;
        preview.setAttribute('aria-busy','false');
        background=null;
        notice.textContent='تعذّر تجهيز الصورة. أغلق البطاقة وافتحها مرة ثانية.';
      }
    }
    for(const button of choices)button.addEventListener('click',()=>{
      if(button.dataset.score===active)return;
      active=button.dataset.score;
      for(const option of choices)option.setAttribute('aria-pressed',String(option===button));
      refresh();
    });
    face?.addEventListener('change',refresh);
    for(const button of buttons)button.addEventListener('click',async()=>{
      if(!file)return;
      const action=button.dataset.export;
      if(action==='save'){
        const link=document.createElement('a');
        link.download=file.name;link.href=URL.createObjectURL(file);link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        return;
      }
      try{
        if(action==='share')await navigator.share({files:[file],title:win?'بطاقة الفوز في تنكس':'بطاقة ترتيب تنكس'});
        else{
          await navigator.clipboard.write([new ClipboardItem({'image/png':file})]);
          notice.textContent='تم نسخ الصورة';
        }
      }catch(e){
        if(e.name!=='AbortError')notice.textContent=action==='share'?'تعذّرت المشاركة. تقدر تحفظ الصورة.':'تعذّر النسخ. تقدر تحفظ الصورة.';
      }
    });
    refresh();
  }
  return {open};
})();
