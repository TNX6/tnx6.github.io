const social = [
  ['brand-discord-filled','ديسكورد','https://discord.gg/x7FtrfM6Sk'],
  ['brand-youtube-filled','يوتيوب','https://www.youtube.com/@TNX66'],
  ['brand-instagram','إنستغرام','https://www.instagram.com/itstnx6/'],
  ['brand-tiktok','تيك توك','https://www.tiktok.com/@itstnx'],
  ['brand-kick','كيك','https://kick.com/tnx6']
];

// Owner's 16 extension items. Use the art manifest for display names, and
// the extension's catalog flags, sale formula, and reputation XP override.
// These are display properties only. No live permission or effect is requested.
const catalog = [
  ['chest.rare','صندوق نادر','chest-rare','صناديق','افتحه لتحصل على غرض نادر واحد من بين أربعة أغراض.',0,'violet'],
  ['stream.courage_coin','عملة الجرأة','courage-coin','تفاعل','تحدّ حظك. إمّا تربح 1,000 نقطة أو يجيك تايم أوت لمدة 20 ثانية.',1000,'amber'],
  ['stream.screen_freeze','تجميد الشاشة','screen-freeze','تفاعل','يجمّد صورة البث مؤقتًا.',500,'ice'],
  ['chest.points','صندوق النقاط','chest-points','صناديق','يعطيك عددًا عشوائيًا من نقاط تنكس، من نقطة واحدة إلى 50,000 نقطة.',0,'amber'],
  ['stream.dice_roll','رمي النرد','dice-roll','تفاعل','ارمِ نردًا من 20 وجهًا. النتيجة تحدد إذا بتربح نقاط أو يجيك تايم أوت.',1000,'red'],
  ['resource.reputation','سمعة','reputation','تطوير','استخدم حبة للحصول على 250 XP. يمكنك أيضًا مقايضتها أو الاحتفاظ بها للكرافت.',0,'blue'],
  ['chest.reputation','صندوق السمعة','chest-reputation','صناديق','يعطيك كمية عشوائية من السمعة، من 2 إلى 10 حبات أو 12 حبة.',0,'blue'],
  ['role.class_sergeant','عريف الفصل','class-sergeant','تفاعل','تصير مشرفًا في الشات لمدة 15 دقيقة.',30000,'amber'],
  ['chest.common','صندوق','chest-common','صناديق','افتحه لتحصل على غرض عشوائي واحد من بين ستة أغراض.',0,'green'],
  ['stream.hot_potato','البطاطا الحارة','hot-potato','تفاعل','ابدأ لعبة البطاطا الحارة ومرّرها لعضو ثاني قبل ما ينتهي الوقت.',1500,'red'],
  ['stream.title_custom','تغيير العنوان مطور','title-custom','تفاعل','اكتب عنوانًا من اختيارك ليظهر على البث.',50000,'violet'],
  ['stream.title_disrupt','تغيير العنوان','title-disrupt','تفاعل','يغيّر عنوان البث لمدة 5 دقائق.',1500,'blue'],
  ['stream.bet_cancel','أقول لا يكثر','bet-cancel','تفاعل','يلغي الرهان القائم في البث.',250000,'red'],
  ['stream.points_steal','يد الحرامي','points-steal','تفاعل','تحاول سرقة نقاط من أحد أعضاء الشات.',15000,'violet'],
  ['stream.chat_clear','قنبلة دخانية','chat-clear','تفاعل','تمسح رسائل الشات في البث.',500,'green'],
  ['stream.nuke','نيوك','nuke','تفاعل','ينهي البث لليوم.',500000,'red']
].map(([itemKey,name,art,group,description,resaleBasis,tone]) => {
  const canTrade=!itemKey.startsWith('chest.');
  return {itemKey,name,art,group,description,tone,rarity:'common',type:'consumable',
    canUse:true,canTrade,canGift:canTrade&&itemKey!=='stream.points_steal',
    requiresInput:itemKey==='stream.title_custom',canSell:resaleBasis>0,
    sellPrice:resaleBasis>0?Math.max(1,Math.floor(resaleBasis/2)):null};
});
