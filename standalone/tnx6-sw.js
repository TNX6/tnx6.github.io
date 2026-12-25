// No fetch handler: never cache private profiles, inventory, balances or OAuth responses.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
// The tab where the member first enabled push is otherwise uncontrolled
// until reload, so WindowClient.navigate() would reject that very first click.
self.addEventListener('activate',event=>event.waitUntil(clients.claim()));
self.addEventListener('push',event=>{
  let message;
  try{message=event.data.json()}catch{return}
  if(message?.type!=='live'||!Number.isSafeInteger(message.started))return;
  event.waitUntil(self.registration.showNotification('تنكس لايف 🔴',{
    body:'بدأ البث على تويتش. اضغط للمشاهدة.',
    icon:'/tnx/assets/tnx6-192.png',badge:'/tnx/assets/tnx6-192.png',dir:'rtl',lang:'ar',
    tag:'tnx6-live-'+message.started,renotify:false,timestamp:message.started
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const tabs=await clients.matchAll({type:'window',includeUncontrolled:true});
    const app=tabs.filter(tab=>{
      const url=new URL(tab.url);
      return url.origin===self.location.origin&&url.pathname==='/'&&!url.search;
    });
    const home=app.find(tab=>['','#home'].includes(new URL(tab.url).hash))||app[0];
    if(home){
      try{
        const page=await home.navigate('/#home');
        if(page){page.postMessage({type:'tnx-live-home'});return await page.focus()}
      }catch{}
    }
    return clients.openWindow('/#home');
  })());
});
