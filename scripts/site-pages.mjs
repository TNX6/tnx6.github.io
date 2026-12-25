// Public paths are real HTML entry points. Crawlers do not route by #fragment.
export const origin = 'https://tnx6.xyz';
export const shareImage = origin + '/social/tnx6.png';
export const legalPaths = ['/privacy/tnx6-inventory/', '/privacy/tnx6-inventory/en/', '/terms/tnx6-inventory/'];

const account = {
  title: 'حسابي',
  summary: 'سجّل دخولك بتويتش للوصول إلى بروفايلك وحقيبتك وبريدك في مجتمع تنكس.',
  private: true,
};
const pages = {
  '': { title: 'تنكس', summary: 'تابع بثوث تنكس ومواعيدها، واستكشف رسمات المجتمع ولوحة الصدارة وسوق الأعضاء.' },
  login: { ...account, title: 'تسجيل الدخول' },
  profile: account,
  'profile-v2': account,
  dashboard: account,
  events: { title: 'جدول البث', summary: 'اعرف موعد البث القادم وتصفّح مواعيد بثوث تنكس وفعاليات المجتمع بتوقيت السعودية.' },
  leaderboards: { title: 'لوحة الصدارة', summary: 'تعرّف على متصدري مجتمع تنكس في النقاط ووقت المشاهدة.' },
  'fan-art': { title: 'معرض الرسمات', summary: 'استكشف أعمال رسامي مجتمع تنكس وشارك رسوماتك المفضلة.' },
  badges: { title: 'البادجات', summary: 'اكتشف بادجات مجتمع تنكس وشروط الحصول عليها.' },
  winners: { title: 'الفائزون', summary: 'شاهد تكريمات الفائزين في فعاليات مجتمع تنكس وجوائزهم.' },
  items: { title: 'دليل الأغراض', summary: 'تعرّف على أغراض الحقيبة وخصائصها وتأثيراتها في بث تنكس.' },
  market: { title: 'سوق الأعضاء', summary: 'اشترِ أغراضًا بنقاطك، تفاوض مع الأعضاء على السعر، أو اعرض غرضًا من حقيبتك.' },
  links: { title: 'روابط تنكس', summary: 'تابع قنوات تنكس وحساباته الرسمية وانضم إلى المجتمع.' },
  challenges: { title: 'التحديات', summary: 'استكشف تحديات مجتمع تنكس وأنواعها ومكافآتها.' },
};
export const entryPaths = Object.keys(pages);
const urlFor = key => origin + (key ? '/' + key + '/' : '/');
export const privatePaths = new Set(entryPaths.filter(key => pages[key].private).map(key => new URL(urlFor(key)).pathname));

export function pageMetadata(key) {
  const { title, summary, private: restricted } = pages[key];
  const url = urlFor(key);
  const name = title + ' | TNX6';
  const alt = 'مجتمع تنكس TNX6';
  const escape = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const properties = {
    'og:type': 'website', 'og:site_name': 'TNX6', 'og:locale': 'ar_SA',
    'og:url': url, 'og:title': name, 'og:description': summary,
    'og:image': shareImage, 'og:image:secure_url': shareImage, 'og:image:type': 'image/png',
    'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': alt,
    'twitter:card': 'summary_large_image', 'twitter:title': name, 'twitter:description': summary,
    'twitter:image': shareImage, 'twitter:image:alt': alt,
  };
  return [
    `<title>${escape(name)}</title>`,
    `<meta name="description" content="${escape(summary)}">`,
    `<link rel="canonical" href="${url}">`,
    '<link rel="sitemap" href="/sitemap-index.xml">',
    ...(restricted ? ['<meta name="robots" content="noindex,follow">'] : []),
    ...Object.entries(properties).map(([prop,value]) =>
      `<meta ${prop.startsWith('og:')?'property':'name'}="${prop}" content="${escape(value)}">`),
  ].join('\n  ');
}
