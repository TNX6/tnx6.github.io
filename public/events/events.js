const tnxEvents = (() => {
  const local = location.hostname === '127.0.0.1';
  // Only the interactive preview loads this adapter. No real push permission is requested.
  const bells = typeof tnxBellPreview === 'undefined' ? null : tnxBellPreview;
  const origin = ['tnx6.xyz','www.tnx6.xyz'].includes(location.hostname) ? 'https://api.tnx6.xyz' : '';
  let api = '/api/site-events';
  const ownerApi = '/api/me/site-events';
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('tnx6-events') : null;
  const sampleId = 'a47fe49b-ce5a-4784-bfcc-386f41970568';
  let page = '', role = false, today = '', member = false;
  let items = [], calendarMonth = '', selected = '', previous = '', generation = 0;
  let publicRequest = 0, privateRequest = 0, busy = false;
  let streams = [], fromTwitch = null, loadFailed = false, limit = 12;
  let nextChange = Infinity;
  let onNextAppointment = null;
  let broadcast = null, simulation = null;
  const viewState = () => page==='manage-events' ? broadcast : simulation ?? broadcast;
  const viewTime = () => viewState()?.previewNow || Date.now();
  const publicDays = (days,includeFinished=false) => publicScheduleDays(days,viewTime(),includeFinished);
  const sampleBadge = item => local && item.id === sampleId ? '<span class="event-label demo-label">مثال للمعاينة</span>' : '';
  const instant = event => Date.parse(event.date+'T'+(event.time || '00:00')+':00+03:00');
  const prettyDate = date => {
    const d = new Date(date + 'T00:00:00Z');
    return dayNames[d.getUTCDay()] + '، ' + d.getUTCDate() + ' ' + months[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  };
  const hourLabel = event => event.time ? timeText(instant(event)) : 'الوقت يُحدّد لاحقًا';
  const empty = text => `<div class="events-empty">${icon('calendar-event')}<span>${text}</span></div>`;
  async function request(path, data) {
    const response = await fetch(origin + path, {
      cache:'no-store', credentials:path === api ? 'omit' : 'include',
      signal:AbortSignal.timeout(10000),
      ...(data ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)} : {})
    });
    if (!response.ok) throw Object.assign(new Error('events'),{status:response.status});
    return response.status === 204 ? {} : response.json();
  }

  function dateTile(event) {
    const date = new Date(event.date+'T00:00:00Z');
    return `<time class="date-tile" datetime="${event.date}"><strong>${date.getUTCDate()}</strong><span>${months[date.getUTCMonth()]}</span></time>`;
  }
  function eventRow(event, admin = false) {
    const old = event.date < today;
    const state = !event.published ? 'مسودة' : old ? 'انتهت' : 'منشورة';
    return `<article class="agenda-item">
      ${dateTile(event)}
      <div class="agenda-info">
        <div class="agenda-meta"><span>${prettyDate(event.date)}</span>${sampleBadge(event)}
        ${admin?`<span class="event-label ${state==='منشورة'?'is-public':''}">${state}</span>`:''}</div>
        <h3 dir="auto">${escapeText(event.title)}</h3>
        <span class="agenda-hour">${icon('clock')}${hourLabel(event)}</span>
        ${event.details?`<p dir="auto">${escapeText(event.details)}</p>`:''}
      </div>
      ${admin ? `<button class="btn secondary" data-agenda="edit" data-event-id="${event.id}" aria-label="تعديل ${escapeText(event.title)}">تعديل</button>` : ''}
    </article>`;
  }

  function monthGrid(groups) {
    const [year, month] = calendarMonth.split('-').map(Number);
    const start = new Date(Date.UTC(year,month-1,1)).getUTCDay();
    const count = new Date(Date.UTC(year,month,0)).getUTCDate();
    const marked = new Set(groups.map(item => item.date));
    if (groups.some(group=>group.rows.some(row=>row.live))) marked.add(today);
    const days = Array.from({length:count}, (_,i) => {
      const date = calendarMonth+'-'+pad(i+1);
      const current = date === today ? ' aria-current="date"' : '';
      const chosen = date === selected;
      return marked.has(date)
        ? `<button type="button" class="has-event" data-agenda="day" data-date="${date}" aria-label="مواعيد ${prettyDate(date)}" aria-pressed="${chosen}"${current}>${i+1}</button>`
        : `<span${current}>${i+1}</span>`;
    }).join('');
    return `<aside class="event-month" aria-label="التقويم الشهري">
      <div class="month-head">
        <button class="icon-button" aria-label="الشهر السابق" data-agenda="prev" ${calendarMonth<='2000-01'?'disabled':''}>${icon('chevron-right')}</button>
        <strong aria-live="polite">${months[month-1]} ${year}</strong>
        <button class="icon-button" aria-label="الشهر التالي" data-agenda="next" ${calendarMonth>='2099-12'?'disabled':''}>${icon('chevron-left')}</button>
      </div>
      <div class="event-days">
        ${['أحد','اثن','ثلا','أرب','خمي','جمع','سبت'].map(label=>'<small>'+label+'</small>').join('')}
        ${'<span></span>'.repeat(start)}${days}
      </div>
      <div class="month-key"><span>يوم فيه موعد</span><button class="text-link" data-agenda="today">اليوم</button></div>
      <button type="button" class="btn primary full" data-agenda="month">عرض مواعيد ${months[month-1]}</button>
    </aside>`;
  }

  function rowTitle(row) {
    return `<bdi>${escapeText(row.title)}</bdi>${row.entries.map(sampleBadge).join('')}`;
  }

  function timeMarkup(row) {
    if (!row.time) return '<span class="pending-time">الوقت يُحدّد لاحقًا</span>';
    const [clock,period] = timeText(row.start).split(' ');
    return `<time class="row-clock" datetime="${row.date}T${row.time}:00+03:00"><bdi dir="ltr">${clock}</bdi> ${period}</time>`;
  }

  function dayName(date) {
    const d = new Date(date+'T00:00:00Z');
    if (date === today) return 'اليوم';
    if (+d === Date.parse(today+'T00:00:00Z') - day) return 'أمس';
    if (+d === Date.parse(today+'T00:00:00Z') + day) return 'بكرا';
    return dayNames[d.getUTCDay()];
  }

  function compactDay(group,index) {
    const {date, rows} = group;
    const d = new Date(date+'T00:00:00Z');
    const named = rows.find(row => row.entries.length);
    const row = index===0 ? rows[0] : named || rows[0];
    const status = row.live ? `<span class="live-now"><span class="pulse"></span>${row.stale?'مباشر حسب آخر تحديث':'مباشر الآن'}</span>` : timeMarkup(row);
    return `<a class="day-preview${row.live?' live-day':''}" href="#schedule${row.live?'':'-'+date}">
      <div class="day-preview-date"><strong>${dayName(date)}</strong><span>${d.getUTCDate()} ${months[d.getUTCMonth()]}</span>${icon('chevron-left')}</div>
      <div class="day-preview-title">${rowTitle(row)}</div>
      <div class="day-preview-time">${status}${rows.length>1?`<small>${rows.length===2?'وموعد آخر':rows.length+' مواعيد'}</small>`:''}</div>
    </a>`;
  }

  // Keep the owner editor separate. The public page uses the same grouped data.
  function ownerDay(group) {
    const {date,rows} = group;
    const d = new Date(date+'T00:00:00Z');
    const schedule = rows.map((row,i)=>{
      const details = row.entries.map(e=>e.details).filter(Boolean);
      const title = row.stream && !row.entries.length && row.stream.title ? ` title="${escapeText(row.stream.title)}"` : '';
      const edit = row.entries.length ? row.entries.map(e=>`<button class="text-link" data-agenda="edit" data-event-id="${e.id}" aria-label="تعديل ${escapeText(e.title)}">${row.entries.length===1?'تعديل':'تعديل '+escapeText(e.title)}</button>`).join('') :
        `<button class="text-link" data-agenda="name-stream" data-date="${date}" data-index="${i}">تسمية البث</button>`;
      return `<div class="appointment">
        <div class="appointment-text">
          <div class="appointment-name"${title}>${rowTitle(row)}</div>
          ${details.map(detail=>`<p dir="auto">${escapeText(detail)}</p>`).join('')}
        </div>
        ${row.live?'<span class="live-now"><span class="pulse"></span>مباشر الآن</span>':row.finished?'<span class="pending-time">انتهى البث</span>':timeMarkup(row)}
        <div class="change-appointment">${edit}</div>
      </div>`;
    }).join('');
    return `<article class="schedule-day ${date===today?'is-today':''}" aria-label="${prettyDate(date)}">
      <time class="date-column" datetime="${date}"><strong>${dayName(date)}</strong><span>${d.getUTCDate()} ${months[d.getUTCMonth()]}${date.slice(0,4)!==today.slice(0,4)?' '+d.getUTCFullYear():''}</span></time>
      <div class="appointments">${schedule}</div>
    </article>`;
  }

  const appointmentKey = row => row.time || row.entries[0].id;
  function saveButton(row, placement='list') {
    const target = `${escapeText(row.title)} يوم ${prettyDate(row.date)}${row.time ? ' '+hourLabel(row) : ''}`;
    const style = placement==='cover' ? 'btn primary cover-save' : placement==='home' ? 'btn primary' : 'icon-button program-save';
    const saved = bells?.choice(row);
    const caption = bells ? (saved ? 'تعديل التنبيه' : 'نبّهني') : 'أضف للتقويم';
    const label = bells ? (saved ? 'تعديل تنبيه ' : 'نبّهني عن ')+target : 'أضف '+target+' للتقويم';
    return `<button type="button" class="${style}${saved?' bell-on':''}" data-agenda="${bells?'remind':'save-date'}"
      data-date="${row.date}" data-key="${escapeText(appointmentKey(row))}" aria-label="${label}" title="${caption}" aria-haspopup="dialog">
      ${icon(bells?(saved?'bell-ringing':'bell'):'calendar-plus')}${placement==='list'?'':caption}</button>`;
  }

  function rowDetails(row) {
    const notes = row.entries.map(e=>e.details).filter(Boolean);
    const text = notes.map(note=>`<p class="program-detail" dir="auto">${escapeText(note)}</p>`).join('');
    return notes.join(' ').length>55
      ? `<details class="program-notes"><summary>تفاصيل الموعد</summary>${text}</details>`
      : text;
  }

  function finishedBroadcast(row) {
    const date = new Date(row.date+'T00:00:00Z');
    return `<article class="finished-broadcast" aria-label="انتهى البث">
      ${icon('circle-check')}
      <div>
        <h2>${rowTitle(row)}</h2>
        <time datetime="${row.date}">${dayName(row.date)}، ${date.getUTCDate()} ${months[date.getUTCMonth()]}</time>
      </div>
      <span>انتهى البث</span>
    </article>`;
  }

  function liveCover(row = null) {
    const state = row ?? viewState();
    const status = state.stale ? 'مباشر حسب آخر تحديث' : 'مباشر الآن';
    const title = row ? rowTitle(row) : '<span>تنكس <em>لايف</em></span>';
    return `<article class="program-cover live-cover${row?'':' channel-live'}" aria-label="${status}">
      <div class="cover-copy">
        <div class="live-now"><span class="pulse"></span>${status}${state.simulated?`<span class="example">${simulation?.previewNow?'معاينة بعد منتصف الليل':'معاينة'}</span>`:''}</div>
        <h2 class="cover-name${row && row.title.length>22?' long-name':''}">${title}</h2>
        ${row ? rowDetails(row) : ''}
        <a class="btn primary cover-save" href="${twitchUrl}" target="_blank" rel="noopener noreferrer">${icon('brand-twitch')}شاهد البث</a>
      </div>
      <div class="cover-visual">${broadcastArt()}</div>
    </article>`;
  }

  function cover(row) {
    if (row.live) return liveCover(row);
    const d = new Date(row.date+'T00:00:00Z');
    const label = selected.length===10 ? 'الموعد المحدّد' : selected ? 'أول موعد في '+months[d.getUTCMonth()] : 'الموعد الجاي';
    const year = row.date.slice(0,4)!==today.slice(0,4) ? d.getUTCFullYear() : '';
    const name = dayName(row.date);
    const date = d.getUTCDate()+' '+months[d.getUTCMonth()]+(year?' '+year:'');
    return `<article class="program-cover" aria-label="${label}">
      <div class="cover-copy">
        <div class="cover-label"><i aria-hidden="true"></i>${label}</div>
        <h2 class="cover-name${row.title.length>22?' long-name':''}">${rowTitle(row)}</h2>
        <div class="cover-when">
          <time datetime="${row.date}" aria-label="${prettyDate(row.date)}">${name}<span class="cover-date">، ${date}</span></time>
          <span class="cover-time">${row.time?icon('clock'):''}${timeMarkup(row)}</span>
        </div>
        ${saveButton(row,'cover')}
      </div>
      <div class="cover-visual">${calendarArt(row.date,year)}</div>
      ${rowDetails(row)}
    </article>`;
  }

  function programDay({date,rows}) {
    const d = new Date(date+'T00:00:00Z');
    return `<article class="program-day" aria-label="${prettyDate(date)}">
      <time class="program-date" datetime="${date}" title="${prettyDate(date)}">
        <strong>${d.getUTCDate()}</strong>${months[d.getUTCMonth()]}
      </time>
      <div class="program-items">
        ${rows.map(row=>`<div class="program-row">
          <div class="program-description">
            <div class="program-summary">
              <div class="program-info">
                <h3>${dayName(date)}</h3>
                <div class="program-name">${rowTitle(row)}</div>
              </div>
              <div class="program-when">${row.time?icon('clock'):''}${timeMarkup(row)}</div>
            </div>
            ${rowDetails(row)}
          </div>
          ${saveButton(row)}
        </div>`).join('')}
      </div>
    </article>`;
  }

  function openPicker() {
    modal(`<h2 id="dialog-title">اختر تاريخ</h2>${monthGrid(publicDays(grouped(),true))}`,'calendar-picker');
  }

  function grouped() {
    return scheduleDays(streams,items,today || scheduleDay(viewTime()),viewTime(),viewState());
  }
  function findRow(date,index) {
    return grouped().find(group=>group.date===date)?.rows[Number(index)];
  }
  function draw() {
    if (!['home','schedule'].includes(page)) return;
    const allDays = grouped();
    const groups = publicDays(allDays);
    nextChange = groups.flatMap(g=>g.rows).find(r=>!r.live && r.start)?.start ?? Infinity;
    const strip = $('#day-strip');
    if (strip) {
      // Use the same first row as the full agenda, even after the owner edits it.
      onNextAppointment?.(groups[0]?.rows[0] ?? null,viewState(),Boolean(previous) || loadFailed);
      strip.innerHTML = homeDays(groups).map(compactDay).join('') || empty(loadFailed?'تعذّر تحميل الجدول.':'ما فيه مواعيد معلنة حاليًا.');
      strip.setAttribute('aria-busy','false');
      return;
    }
    const agenda = $('#event-agenda');
    if (!agenda) return;
    const finished = allDays.find(g=>g.date.startsWith(selected) && g.rows.some(row=>row.finished))?.rows.find(row=>row.finished);
    // A viewer choosing "today" after midnight should still see the live
    // session, without bringing back other appointments from yesterday.
    const filtered = groups.flatMap(group=>{
      if (group.date.startsWith(selected)) return [group];
      const active = today.startsWith(selected) && group.rows.find(row=>row.live);
      return active ? [{date:group.date,rows:[active]}] : [];
    });
    // One featured area. A broadcast without a slot takes that place while
    // every upcoming appointment stays in the list exactly once.
    const status = viewState();
    const channelLive = status?.live === true && !status.slotStart && today.startsWith(selected);
    const featured = channelLive ? null : filtered[0]?.rows[0];
    const duringLive = channelLive || Boolean(featured?.live);
    const rest = featured ? filtered.map((g,i)=>i ? g : {date:g.date, rows:g.rows.slice(1)}).filter(g=>g.rows.length) : filtered;
    const month = selected.length===7 ? months[Number(selected.slice(5))-1]+' '+selected.slice(0,4) : '';
    const scope = month || (selected ? prettyDate(selected) : '');
    const list = rest.slice(0,limit).map((group,i)=>{
      const year = group.date.slice(0,4);
      const prevYear = (i ? rest[i-1].date : featured?.date || today).slice(0,4);
      const heading = year!==prevYear ? `<h3 class="program-year">${year}</h3>` : '';
      return heading+programDay(group);
    }).join('');
    const notice = loadFailed ? `<div class="calendar-status" role="status">تعذّر تحديث بعض المواعيد. <button class="text-link" data-agenda="retry">أعد المحاولة</button></div>` :
      simulation?.previewNow && !simulation.live ? '<div class="calendar-status" role="status">معاينة بعد إغلاق البث الساعة ١٢:١٥ ص</div>' : '';
    const staleSchedule = fromTwitch===false && !loadFailed && !status?.previewNow
      ? '<div class="calendar-status" role="status">تعذّر تحديث مواعيد البث. المعروض آخر نسخة محفوظة.</div>' : '';
    const primary = channelLive ? liveCover() : featured ? cover(featured) : '';
    const listTitle = duringLive ? (month ? 'مواعيد '+month : selected ? 'مواعيد اليوم المحدّد' : 'المواعيد الجاية')
      : month ? 'باقي مواعيد '+month : selected ? 'مواعيد بنفس اليوم' : 'باقي المواعيد';
    agenda.innerHTML = `
      ${notice}${staleSchedule}
      ${primary || (finished?'':empty(loadFailed?'بعض المواعيد غير متاحة حاليًا.':scope?'ما فيه مواعيد معلنة في '+scope+'.':'ما فيه مواعيد معلنة حاليًا.'))}
      ${finished && !duringLive ? finishedBroadcast(finished) : ''}
      <section class="program-list${duringLive?' live-agenda':''}">
        <div class="program-tools">
          <div class="program-heading">
            ${rest.length?`<h2>${listTitle}</h2>`:''}
            ${selected?'<button class="text-link" data-agenda="all">عرض كل المواعيد</button>':''}
          </div>
          <button class="choose-day" type="button" data-agenda="pick" aria-haspopup="dialog">
            ${icon('calendar-week')}اختر تاريخ${icon('chevron-down')}
          </button>
        </div>
        <div class="program-grid" aria-live="polite">${list}</div>
        ${rest.length>limit?'<button class="more-days text-link" data-agenda="more">مواعيد أكثر '+icon('chevron-down')+'</button>':''}
      </section>
      ${finished && duringLive ? finishedBroadcast(finished) : ''}`;
    agenda.setAttribute('aria-busy','false');
  }

  function addToCalendar(row) {
    if (!row || row.live || row.finished || (row.start && row.start<=viewTime())) {
      inform('تغيّر الموعد. راجع الجدول وحدّد موعد ثاني.');
      draw();
      return;
    }
    const detail = row.entries.length ? row.entries.map(e=>e.details).filter(Boolean).join('\n') : row.stream?.title;
    const slot = {
      id:row.stream?.start || row.entries[0]?.id,
      start:row.stream?.start || row.start, end:row.stream?.end,
      label:row.title, date:row.date, details:detail, url:row.stream?twitchUrl:''
    };
    modal(`<div class="dialog-symbol">${icon('calendar-plus')}</div>
      <h2 id="dialog-title">أضف الموعد للتقويم</h2>
      <p><strong>${escapeText(row.title)}</strong><br>${prettyDate(row.date)}${row.time?' · '+hourLabel(row)+' بتوقيت السعودية':''}</p>
      ${detail?`<p dir="auto" class="footnote calendar-detail">${escapeText(detail)}</p>`:''}
      ${row.time?`<p class="footnote">تنبيه التقويم يعتمد على الموعد حتى لو تأخر أو تغيّر.</p>
      <fieldset class="choices"><legend>تنبيه من تقويم جهازك</legend>
        <label><input type="radio" name="alert" value="10">قبل الموعد بـ 10 دقايق</label>
        <label><input type="radio" name="alert" value="30">قبل الموعد بنص ساعة</label>
        <label><input type="radio" name="alert" value="0" checked>حفظ الموعد فقط</label>
      </fieldset>`:'<p class="footnote">الوقت ما تحدّد. ينحفظ التاريخ في تقويمك بدون ساعة محددة.</p>'}
      <button type="button" id="save-calendar" class="btn primary full">${icon('file-download')}تنزيل موعد التقويم</button>
      <p class="footnote" id="remind-note" role="status">افتح الملف في تقويم جهازك واحفظ الموعد.</p>`);
    $('#save-calendar').onclick=()=>{
      const note = $('#remind-note');
      const minutes = Number($('#detail input[name="alert"]:checked')?.value || 0);
      const current = grouped().find(g=>g.date===row.date)?.rows.find(r=>r.time===row.time && r.title===row.title);
      if (!current || current.live || current.finished || (slot.start && slot.start<=viewTime())) {note.textContent='تغيّر الموعد أو فات وقته. راجع الجدول.';return;}
      if (minutes && slot.start - minutes*60000 <= Date.now()) {note.textContent='فات وقت التنبيه. اختر مدة أقصر أو احفظ الموعد فقط.';return;}
      const url = URL.createObjectURL(eventFile(slot,minutes));
      const a = document.createElement('a');
      a.href=url;
      a.download='TNX6-'+row.date+'.ics';
      a.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      note.textContent='افتح ملف TNX6 اللي نزّلته وأكّد إضافة الموعد في التقويم.';
    };
  }
  async function refresh() {
    if (!['schedule','home'].includes(page) || document.hidden) return;
    const sequence = ++publicRequest;
    try {
      const data = await request(api);
      if (sequence !== publicRequest) return;
      const version = JSON.stringify(data);
      if (version === previous && !loadFailed && Date.now()<nextChange) return;
      previous = version;
      items = data.events;
      broadcast = data.broadcast ?? null;
      today = simulation?.previewNow ? scheduleDay(simulation.previewNow) : data.today;
      loadFailed = false;
      draw();
    } catch {
      if (sequence !== publicRequest) return;
      loadFailed = true;
      draw();
    }
  }

  function ownerTools() {
    const link = $('#event-owner-link');
    if (!link) return;
    link.hidden = false;
    link.innerHTML = `<a class="owner-tools" href="#manage-events">
      ${icon('calendar-event')}<span>إدارة الجدول</span>${icon('chevron-left')}</a>
      ${local?'<button data-agenda="logout">إنهاء معاينة المالك</button>':''}`;
    if (local) {
      $('.identity .name small').textContent = 'معاينة المالك';
      $('.identity h1').textContent = 'تنكس';
      $('.identity bdi').textContent = '@tnx_6';
      $$('.member-avatar').forEach(el => el.textContent = 'T');
    }
  }
  function management() {
    const manage = $('#event-manager');
    if (!manage) return;
    const days = grouped();
    const liveIds = new Set(days.flatMap(d=>d.rows.filter(row=>row.live).flatMap(row=>row.entries.map(entry=>entry.id))));
    const drafts = items.filter(e=>!e.published);
    const draftsOpen = !manage.querySelector('.owner-drafts:not([open])');
    manage.setAttribute('aria-busy','false');
    if (local) $$('.member-avatar').forEach(el=>el.textContent='T');
    const group = (label,list) => list.length ? `<section class="owner-group"><h2>${label}</h2>${list.map(item=>eventRow(item,true)).join('')}</section>` : '';
    const back = document.body.hasAttribute('data-event-page') ? '/profile-v2/' : '#profile-v2';
    manage.innerHTML = `<a class="back" href="${back}">${icon('chevron-right')}بروفايلي</a>
      <div class="owner-title"><div><h1>إدارة الجدول</h1><p>المواعيد بتوقيت السعودية. النشر ما يرسل إشعار بث.</p></div>
      <button class="btn primary" data-agenda="create">${icon('calendar-plus')}إضافة موعد</button></div>
      <div class="owner-note"><span>${icon('lock')}${local?'معاينة على جهازك فقط':'خاص بمالك القناة'}</span>
        <a href="#schedule" class="text-link">عرض الجدول ${icon('chevron-left')}</a></div>
      ${drafts.length?`<details class="owner-drafts" ${draftsOpen?'open':''}>
        <summary>${icon('chevron-down')}المسودات <span>${drafts.length}</span><small>تظهر لك فقط</small></summary>
        ${drafts.map(item=>`<article class="owner-draft">
          <div><h3 dir="auto">${escapeText(item.title)}</h3>
            <div class="draft-when"><time datetime="${item.date}">${prettyDate(item.date)}</time>
              <span>${icon('clock')}${hourLabel(item)}</span></div>
          </div>
          <button type="button" class="btn secondary" data-agenda="edit" data-event-id="${item.id}" aria-label="تعديل ${escapeText(item.title)}">تعديل</button>
        </article>`).join('')}
      </details>`:''}
      <section class="owner-group"><h2>المواعيد الجاية</h2>
        <div class="schedule-days">${days.slice(0,limit).map(ownerDay).join('') || empty('ما فيه مواعيد معلنة حاليًا.')}</div>
        ${days.length>limit?'<button class="more-days text-link" data-agenda="more">مواعيد أكثر '+icon('chevron-down')+'</button>':''}
      </section>
      ${group('فعاليات سابقة', items.filter(e=>e.published && e.date<today && !liveIds.has(e.id)).reverse())}

    `;
  }
  function deny(authorizedError) {
    role = false;
    items = [];
    if (popup.open && popup.classList.contains('event-dialog')) popup.close();
    const link = $('#event-owner-link');
    if (link) {
      link.hidden = true;
      link.replaceChildren();
      if (local && $('.identity .name small')?.textContent === 'معاينة المالك') {
        $('.identity .name small').textContent = 'حساب تجريبي';
        $('.identity h1').textContent = sample.account.displayName;
        $('.identity bdi').textContent = '@'+sample.account.handle;
        $$('.member-avatar').forEach(el => el.textContent = sample.account.initial);
      }
    }
    const manager = $('#event-manager');
    if (manager) {
      manager.setAttribute('aria-busy','false');
      manager.innerHTML = `<a class="back" href="#schedule">${icon('chevron-right')}جدول تنكس</a>` +
        (authorizedError ? empty('ما عندك صلاحية لعرض هذه الصفحة.') : empty('تعذّر تحميل المواعيد.') + '<button data-agenda="retry" class="text-link">إعادة المحاولة</button>');
    }
  }
  async function loadPrivate(background=false) {
    if (!member || (!$('#event-owner-link') && !$('#event-manager'))) return;
    const seq = ++privateRequest;
    try {
      const accessOnly = Boolean($('#event-owner-link'));
      const data = await request(ownerApi + (accessOnly ? '?access=1' : ''));
      if (seq !== privateRequest) return;
      if (accessOnly && data.owner !== true) return deny(true);
      role = true;
      if (accessOnly) ownerTools();
      else {
        const version = JSON.stringify(data);
        if (background && version===previous) return;
        previous = version;
        today = data.today;
        broadcast = data.broadcast ?? null;
        items = data.events;
        management();
      }
    } catch (e) {
      if (seq === privateRequest) deny([401,403].includes(e.status));
    }
  }

  function editor(item,stream) {
    const date = item?.date || stream?.date || today;
    const isLinked = (date,time) => !!time && grouped().some(g=>g.date===date && g.rows.some(r=>r.time===time && r.stream));
    const linked = item?.published && isLinked(item.date,item.time);
    modal(`<h2 id="dialog-title">${item?'تعديل الموعد':stream?'تسمية البث':'إضافة موعد'}</h2>
      <form id="edit-event" autocomplete="off" method="dialog">
        <label>اسم الموعد<input name="title" maxlength="90" required dir="auto" placeholder="مثل حفل توزيع الجوائز" value="${escapeText(item?.title || '')}"></label>
        <div class="edit-when">
          <label>التاريخ<input type="date" name="date" min="2000-01-01" max="2099-12-31" required value="${date}"></label>
          <label>الوقت <small>اختياري</small><input type="time" name="time" value="${item?.time||stream?.time||''}"></label>
        </div>
        <small class="edit-summary" aria-live="polite"></small>
        <label>التفاصيل <small>اختياري</small><textarea name="details" rows="3" dir="auto" maxlength="600" placeholder="وش بيصير في هذا الموعد؟">${escapeText(item?.details||'')}</textarea></label>
        <p class="edit-feedback" role="alert"></p>
        <div class="edit-buttons">
          <button type="submit" value="publish" class="btn primary">${item?.published?'حفظ التعديلات':'نشر الموعد'}</button>
          <button type="submit" value="draft" class="btn secondary">${item?.published?'إرجاع لمسودة':'حفظ مسودة'}</button>
        </div>
        ${item?`<button type="button" data-agenda="ask-delete" class="event-remove">${linked?'حذف التسمية':'حذف الموعد'}</button>`:''}
      </form>`, 'event-dialog');
    const form = $('#edit-event');
    const summarize = () => {
      const date = form.elements.date.value;
      const time = form.elements.time.value;
      const onStream = isLinked(date,time);
      form.querySelector('.edit-summary').textContent = date && form.elements.date.validity.valid ?
        prettyDate(date)+' · '+(time ? hourLabel({date,time})+' بتوقيت السعودية' : 'الوقت يُحدّد لاحقًا') + (onStream?' · بيظهر الاسم على موعد البث في الموقع، وجدول تويتش يبقى مثل ما هو.':'') : 'اختر تاريخ الموعد بتوقيت السعودية.';
    };
    summarize();
    form.oninput = summarize;
    const feedback = form.querySelector('.edit-feedback');
    form.onsubmit = ev => {
      ev.preventDefault();
      if (!ev.submitter) return;
      const data = Object.fromEntries(new FormData(form));
      if (!data.title.trim()) {
        feedback.textContent = 'اكتب اسم الموعد.';
        form.elements.title.focus();
        return;
      }
      const published = ev.submitter.value === 'publish';
      const params = item ? {action:'update', id:item.id, revision:item.revision} : {action:'create'};
      save({...data,...params,published}, published ? (data.date < today && instant(data)!==broadcast?.slotStart ? 'انحفظت ضمن الفعاليات السابقة.' : 'تم تحديث جدول الزوار.') : 'انحفظت مسودة خاصة فيك.');
    };
    const remove = $('[data-agenda="ask-delete"]');
    if (remove) remove.onclick = () => {
      modal(`<h2 id="dialog-title">${linked?'حذف التسمية؟':'حذف الموعد؟'}</h2>
        <p>بتنحذف «${escapeText(item.title)}» من جدولك نهائيًا.${linked?' بيبقى موعد البث مثل ما هو في تويتش.':''}</p>
        <p class="edit-feedback" role="alert"></p>
        <div class="edit-buttons"><button id="confirm-remove" class="btn danger">تأكيد الحذف</button><button id="cancel-remove" class="btn secondary" autofocus>تراجع</button></div>`,'event-dialog');
      $('#cancel-remove').onclick = () => editor(item);
      $('#confirm-remove').onclick = () => save({action:'delete',id:item.id,revision:item.revision},linked?'انحذفت التسمية وبقي موعد البث.':'انحذف الموعد.');
    };
  }

  async function save(params, message) {
    if (busy || !role || page !== 'manage-events') return;
    const gen = generation;
    busy = true;
    const buttons = $$('#detail button');
    buttons.forEach(b=>b.disabled=true);
    try {
      await request(ownerApi, params);
      channel?.postMessage('refresh');
      if (gen !== generation) { refresh(); return; }
      popup.close();
      if (params.published===false && $('.owner-drafts')) $('.owner-drafts').open=true;
      inform(message);
      await loadPrivate();
    } catch (e) {
      if (gen !== generation) return;
      if ([401,403].includes(e.status)) return deny(true);
      if (e.status === 409) {
        popup.close();
        inform('تعدّلت الفعالية من صفحة ثانية. راجع آخر نسخة.');
        await loadPrivate();
      } else if ($('.edit-feedback')) {
        $('.edit-feedback').textContent = e.status===400 ? 'راجع الاسم والتاريخ والوقت.' : 'تعذّر تأكيد الحفظ. راجع الجدول قبل المحاولة مرة ثانية.';
      }
    } finally {
      busy = false;
      buttons.forEach(b=>b.disabled=false);
    }
  }
  document.addEventListener('click',async ev => {
    const button = ev.target.closest('button[data-agenda]');
    if (!button) return;
    const action = button.dataset.agenda;
    if (action === 'retry') return page==='manage-events' ? loadPrivate() : refresh();
    if (role && action === 'create') return editor();
    if (role && action === 'edit') {
      const item = items.find(item => item.id === button.dataset.eventId);
      if (item) editor(item);
      return;
    }
    if (role && local && action === 'logout') {
      try {
        await request('/preview-logout',{});
        channel?.postMessage('logout');
        location.reload();
      } catch { inform('تعذر إنهاء الجلسة. حاول مرة ثانية.'); }
      return;
    }
    if (action==='save-date' || action==='remind') {
      const {date,key} = button.dataset;
      const current = () => grouped().find(g=>g.date===date)?.rows.find(r=>appointmentKey(r)===key);
      const row = current();
      if (!bells) return addToCalendar(row);
      if (!row || row.live || row.finished || (row.start && row.start<=viewTime())) {
        inform('تغيّر الموعد. راجع الجدول.');
        return draw();
      }
      return bells.open(row,prettyDate(date),hourLabel(row),current,viewTime,()=>{
        draw();
        $$('button[data-agenda="remind"]').find(b=>b.dataset.date===date && b.dataset.key===key)?.focus({preventScroll:true});
      });
    }
    if (action==='name-stream' && role) {
      const row = findRow(button.dataset.date,button.dataset.index);
      if (row?.stream) editor(null,row);
      return;
    }
    if (action==='more') {
      const index = limit;
      limit+=page==='schedule'?6:12;
      if (page==='manage-events' && role) management();
      else {
        draw();
        $$('.program-day')[index]?.querySelector('button')?.focus({preventScroll:true});
      }
      return;
    }
    if (!$('#event-agenda')) return;
    if (action==='pick') {
      calendarMonth = (selected || publicDays(grouped(),true)[0]?.date || today).slice(0,7);
      openPicker();
      return;
    }
    if (action==='prev' || action==='next') {
      const [y,m] = calendarMonth.split('-').map(Number);
      calendarMonth = new Date(Date.UTC(y,m-1+(action==='prev'?-1:1),1)).toISOString().slice(0,7);
      openPicker();
      $('[data-agenda="'+action+'"]')?.focus({preventScroll:true});
      return;
    }
    if (action==='day') selected = button.dataset.date;
    else if (action==='month') selected = calendarMonth;
    else if (action==='today') selected = today;
    else if (action==='all') selected = '';
    else return;
    if (popup.open) popup.close();
    limit = 6;
    const route = selected ? 'schedule-'+selected : 'schedule';
    if (location.protocol !== 'file:') history.replaceState(null,'','#'+route);
    if (typeof sendRoute === 'function') sendRoute(route);
    draw();
    $('#event-agenda').focus({preventScroll:true});
    window.scrollTo(0,0);
  });
  function sync() {
    if (document.hidden) return;
    if (page === 'home' || page === 'schedule') refresh();
    else if (!busy && !popup.open) loadPrivate();
  }
  if (channel) channel.onmessage = ev => {
    if (ev.data==='logout' && role) location.reload();
    if (ev.data==='refresh') sync();
  };
  document.addEventListener('visibilitychange',sync);
  if (bells) window.addEventListener('storage',event=>{
    if (event.key===bells.storageKey || event.key===null) draw();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)sync();});
  setInterval(()=>{
    if (document.hidden) return;
    if (page==='schedule' || page==='home') refresh();
    else if (page==='manage-events' && role && !busy && !popup.open) loadPrivate(true);
  },20000);
  return {
    scheduleView() {
      return `<div class="wrap page calendar-page">
        <header class="program-title"><h1>جدول تنكس</h1>
          <span>${icon('world')}بتوقيت السعودية</span>
        </header>
        <div id="event-agenda" tabindex="-1" aria-busy="true">نحمّل الجدول…</div>
      </div>`;
    },
    setStreams(next, connected, preview={}) {
      streams = next;
      fromTwitch = connected;
      simulation = local && preview.simulated ? preview : null;
      if (simulation?.previewNow && page!=='manage-events') today = scheduleDay(simulation.previewNow);
      if (page==='manage-events' && role) management();
      else draw();
    },
    homeSaveButton(row) { return saveButton(row,'home'); },
    mount(current,signedIn,dayLink,notifyNext,replay='') {
      ++generation; ++privateRequest; ++publicRequest;
      api = local && ['disconnect','reconnected','late-return'].includes(replay) ?
        '/preview-recovery?phase='+replay : '/api/site-events';
      page = current;
      onNextAppointment = current==='home' ? notifyNext : null;
      member = signedIn;
      today = scheduleDay(viewTime());
      previous = calendarMonth = '';
      selected = dayLink || '';
      limit = current==='schedule'?6:12;
      nextChange = Infinity;
      loadFailed = false;
      items = [];
      role = false;
      if (current === 'manage-events' && !member) return deny(true);
      if (current === 'schedule' || current === 'home') { draw(); refresh(); }
      else loadPrivate();
    }
  };
})();
