const twitchUrl = 'https://www.twitch.tv/tnx_6';
const zone = 'Asia/Riyadh';
const hour = 3600000;
const day = 24 * hour;
const dayNames = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const localDate = stamp => new Date(stamp + 3 * hour);
const localDay = stamp => Math.floor((stamp + 3 * hour) / day);
const pad = n => String(n).padStart(2,'0');

function timeText(stamp) {
  const date = localDate(stamp);
  const h = date.getUTCHours();
  return (h % 12 || 12) + ':' + pad(date.getUTCMinutes()) + (h < 12 ? ' ص' : ' م');
}

function dateText(stamp) {
  const date = localDate(stamp);
  return date.getUTCDate() + ' ' + months[date.getUTCMonth()];
}

function scheduleDay(stamp) {
  return localDate(stamp).toISOString().slice(0,10);
}

function scheduleSelection(route) {
  const match = /^#?schedule-(20\d\d-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?)$/.exec(route);
  if (!match) return '';
  const value = match[1];
  if (value.length === 10 && new Date(value+'T00:00:00Z').toISOString().slice(0,10)!==value) return '';
  return value;
}

// A date is one group, and an exact Saudi minute is one appointment.
// Keep untimed entries independent so a date alone never becomes a stream time.
function scheduleDays(streams, entries, today, now = Date.now(), broadcast = null) {
  const dates = new Map();
  const active = broadcast?.live === true ? broadcast.slotStart : null;
  const finished = broadcast?.finishedStart;
  function appointment(date, time, key) {
    if (!dates.has(date)) dates.set(date, new Map());
    const rows = dates.get(date);
    if (!rows.has(key)) rows.set(key, {
      date, time, stream:null, entries:[],
      start:time ? Date.parse(date+'T'+time+':00+03:00') : null
    });
    return rows.get(key);
  }
  for (const stream of streams) {
    if (!Number.isFinite(stream.start) || stream.start <= now) continue;
    const date = scheduleDay(stream.start);
    if (date < today) continue;
    const time = localDate(stream.start).toISOString().slice(11,16);
    appointment(date,time,time).stream = stream;
  }
  // The public calendar drops in-progress starts. Recreate only the exact
  // slot linked by the server, keeping its original date and owner title.
  for (const start of [active,finished]) {
    if (!Number.isSafeInteger(start) || start<=0) continue;
    const date = scheduleDay(start);
    if (start!==active && date!==today) continue;
    const time = localDate(start).toISOString().slice(11,16);
    const row = appointment(date,time,time);
    row.stream ??= {start};
    row.live = start===active;
    row.finished = !row.live;
    row.simulated = Boolean(broadcast.simulated);
    row.stale = Boolean(broadcast.stale);
  }
  for (const entry of entries) {
    if (entry.published === false || entry.published === 0) continue;
    if (entry.date < today && !dates.get(entry.date)?.get(entry.time)?.live) continue;
    const row = appointment(entry.date,entry.time,entry.time || 'date-'+entry.id);
    if (!row.entries.some(e=>e.id===entry.id)) row.entries.push(entry);
  }
  return [...dates.keys()].sort().map(date => {
    const rows = [...dates.get(date).values()].sort((a,b)=>
      Number(!!b.live)-Number(!!a.live) || (a.time||'99').localeCompare(b.time||'99'));
    for (const row of rows) {
      row.title = row.entries.length ? row.entries.map(e=>e.title).join(' · ') : 'بث تنكس';
    }
    return {date, rows};
  }).sort((a,b)=>Number(!!b.rows[0].live)-Number(!!a.rows[0].live));
}

function publicScheduleDays(groups, now=Date.now(), includeFinished=false) {
  return groups.map(({date,rows})=>({date,rows:rows.filter(row=>
    row.finished ? includeFinished : row.live || !row.start || row.start>now
  )})).filter(group=>group.rows.length);
}

function homeDays(days) {
  const first = days.slice(0,4);
  // Reserve space for the nearest named day if four recurring streams would displace it.
  if (first.length===4 && !first.some(group=>group.rows.some(row=>row.entries.length))) {
    const named = days.find(group=>group.rows.some(row=>row.entries.length));
    if (named) first[3] = named;
  }
  return first;
}

// The local preview uses its own feed. The standalone Astro page can read the public iCalendar.
async function publicTwitchCalendar() {
  const response = await fetch('https://api.twitch.tv/helix/schedule/icalendar?broadcaster_id=558353985', {
    credentials:'omit', signal:AbortSignal.timeout(9000)
  });
  if (!response.ok) throw new Error('Calendar unavailable');
  const calendar = await response.text();
  if (!calendar.startsWith('BEGIN:VCALENDAR') || !calendar.includes('END:VCALENDAR')) throw new Error('Incomplete calendar');
  return calendarEvents(calendar);
}

function relativeDay(stamp, now = Date.now()) {
  const difference = localDay(stamp) - localDay(now);
  if (difference === 0) return 'اليوم';
  if (difference === 1) return 'بكرا';
  return dayNames[localDate(stamp).getUTCDay()];
}

// The public TNX6 calendar uses Riyadh local VEVENTs. Accept UTC as well,
// and reject unrelated time zones instead of displaying a shifted start time.
function readCalendarDate(field) {
  const match = field.match(/:(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(Z?)$/);
  if (!match || (!match[7] && !field.includes(zone))) throw new Error('Unknown calendar zone');
  const [,year,month,date,h,m,s,utc] = match;
  return Date.UTC(+year,+month - 1,+date,+h,+m,+s) - (utc ? 0 : 3 * hour);
}

function calendarEvents(calendar, now = Date.now()) {
  const slots = new Map();
  const overrides = new Set();
  const entries = calendar.replace(/\r?\n[ \t]/g,'').split('BEGIN:VEVENT').slice(1);
  for (const entry of entries) {
    const lines = entry.split('END:VEVENT')[0].trim().split(/\r?\n/);
    const field = key => lines.find(line => line.startsWith(key + ':') || line.startsWith(key + ';')) || '';
    const replacement = field('RECURRENCE-ID');
    if (replacement) overrides.add(readCalendarDate(replacement));
    if (field('STATUS') === 'STATUS:CANCELLED') continue;
    const first = readCalendarDate(field('DTSTART'));
    const length = readCalendarDate(field('DTEND')) - first;
    const title = field('SUMMARY').slice(8).replace(/\\([,;\\])/g,'$1').slice(0,130);
    const rule = field('RRULE');
    const excluded = new Set();
    for (const line of lines.filter(line => /^EXDATE[:;]/.test(line))) {
      const [label, values] = line.split(':');
      for (const value of values.split(',')) excluded.add(readCalendarDate(label + ':' + value));
    }
    if (rule && (!rule.includes('FREQ=WEEKLY') || /(?:INTERVAL|COUNT)=|BYDAY=[^;]*,/.test(rule))) {
      throw new Error('Unknown recurrence rule');
    }
    const until = rule.match(/UNTIL=([^;]+)/);
    const limit = until ? readCalendarDate('UNTIL:' + until[1]) : Infinity;
    const week = 7 * day;
    const next = rule ? Math.max(0, Math.floor((now - first) / week) + 1) : 0;
    // From 20 Dec 2026 TNX6 starts its regular streams at 20:00 Riyadh.
    // Keep Twitch's original instance key for cancellations and reschedules.
    const regularEvening = rule && !replacement && first % day === 17.5 * hour;
    for (let index = next; index < next + (rule ? 8 : 1); index++) {
      const instance = first + week * index;
      if (instance > limit || excluded.has(instance)) continue;
      const start = regularEvening && instance >= Date.UTC(2026, 11, 20, 17)
        ? instance - hour / 2 : instance;
      if (start <= now) continue;
      if (replacement || !slots.has(instance)) slots.set(instance, {start, end:instance + length, title, replacement:!!replacement});
    }
  }
  return [...slots].filter(([key,s]) => s.replacement || !overrides.has(key)).map(([,s])=>s).sort((a,b) => a.start - b.start);
}

// Verified public Twitch calendar, 15 December 2026. Used by the offline file preview only
// or when the live calendar can't be reached. Never used to infer that the channel is live.
function savedSchedule(now = Date.now()) {
  const list = [];
  for (let i = 0; i < 56; i++) {
    const start = (localDay(now) + i) * day + 17 * hour;
    if (start > now && [6,0,2,3].includes(localDate(start).getUTCDay())) {
      list.push({start, end:start + 6 * hour, title:'والله مدري وش بنسوي ولكن حياك'});
    }
  }
  return list;
}

function calendarStamp(stamp) {
  return new Date(stamp).toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z';
}

function icalText(value) {
  return String(value).replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[;,]/g,'\\$&');
}

function foldField(value) {
  const encoder = new TextEncoder();
  let line = '', count = 0;
  for (const ch of value) {
    const length = encoder.encode(ch).length;
    if (count+length>75) { line+='\r\n '; count=1; }
    count+=length;
    line+=ch;
  }
  return line;
}

function eventFile(slot, minutes) {
  const allDay = !slot.start && slot.date;
  const id = slot.id || slot.start;
  const fields = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TNX6//Schedule//AR','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT','UID:tnx6-' + id + '@tnx6.xyz','DTSTAMP:' + calendarStamp(Date.now())];
  if (allDay) fields.push('DTSTART;VALUE=DATE:'+slot.date.replaceAll('-',''),'TRANSP:TRANSPARENT');
  else {
    fields.push('DTSTART:'+calendarStamp(slot.start));
    if (slot.end>slot.start) fields.push('DTEND:'+calendarStamp(slot.end));
  }
  fields.push('SUMMARY:'+icalText(slot.label || 'بث تنكس على تويتش'));
  if (slot.url) fields.push('URL:'+slot.url);
  if (slot.details) fields.push('DESCRIPTION:'+icalText(slot.details));
  if (!allDay && minutes>0) fields.push('BEGIN:VALARM','TRIGGER:-PT'+minutes+'M','ACTION:DISPLAY','DESCRIPTION:موعد تنكس قرب يبدأ','END:VALARM');
  fields.push('END:VEVENT','END:VCALENDAR','');
  return new Blob([fields.map(foldField).join('\r\n')],{type:'text/calendar;charset=utf-8'});
}

async function readFeed(path) {
  if (location.protocol === 'file:') return null;
  try {
    const response = await fetch(path, {signal:AbortSignal.timeout(9000), credentials:'omit', cache:'no-store'});
    if (response.ok) return await response.json();
  } catch {
    // Keep navigation, art and local previews available during a connection failure.
  }
  return null;
}

export {publicTwitchCalendar,scheduleDay,scheduleDays,publicScheduleDays,homeDays,timeText};
