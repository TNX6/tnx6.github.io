// No fetch handler: never cache private profiles, inventory, balances or OAuth responses.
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
    const home=tabs.find(client=>new URL(client.url).pathname==='/');
    return home?home.focus():clients.openWindow('/');
  })());
});
