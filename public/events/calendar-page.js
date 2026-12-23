const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const popup = $('#popup');
const icon = name => `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24">${iconPaths[name]}</svg>`;
const escapeText = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
let timer;
function inform(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(()=>{toast.hidden=true;},3300);
}
function modal(html, className) {
  $('#detail').innerHTML = html;
  popup.className = className;
  if (!popup.open) popup.showModal();
}
$('.close').onclick = () => popup.close();
function showCalendar() {
  if (popup.open) popup.close();
  const admin = location.hash === '#manage-events';
  document.title = (admin ? 'إدارة الجدول' : 'جدول تنكس')+' | TNX6';
  $('#content').innerHTML = admin ?
    '<div class="wrap page event-management" id="event-manager" aria-busy="true">نتحقق من الحساب…</div>' :
    tnxEvents.scheduleView();
  // The server uses the real session and channel owner permission on every private request.
  tnxEvents.mount(admin?'manage-events':'schedule', true, scheduleSelection(location.hash));
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',showCalendar);
showCalendar();
let loading = false;
async function loadStreams() {
  if (loading || document.hidden) return;
  loading = true;
  try { tnxEvents.setStreams(await publicTwitchCalendar(), true); }
  catch { tnxEvents.setStreams(savedSchedule(), false); }
  finally { loading = false; }
}
loadStreams();
setInterval(loadStreams, 30*60*1000);
document.addEventListener('visibilitychange', loadStreams);
