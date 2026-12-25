import {readFileSync as read,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
import {entryPaths, legalPaths, pageMetadata} from './site-pages.mjs';

const source='standalone/';
const text=name=>read(source+name,'utf8').replace(/\r\n/g,'\n');
export const pages=entryPaths;
const modules=['icons.js','notify.js','sfu-decoder.js','realtime.js','item-visuals.js'];
const extras=['manifest.webmanifest','tnx6-sw.js'];
export function standalone(){
  const files=JSON.parse(text('files.json'));
  const values=new Map(modules.map(file=>['tnx/'+file,text(file)]));
  for(const file of extras)values.set(file,text(file));
  const css=files.css.map(n=>text(n+'.css')).join('\n');
  const bundle=names=>names.map(n=>text(n+'.js')).join('\n;\n')
    .replace(/(?<![\w/-])assets\//g,'/tnx/assets/');
  const plan={};
  for(const [group,parts] of Object.entries(files.deferred)){
    plan[group]=Object.keys(parts);
    for(const [type,names] of Object.entries(parts)){
      const data=type==='js'?bundle(names):names.map(n=>text(n+'.css')).join('\n');
      if(type==='js')new Script(data);
      values.set('tnx/section-'+group+'.'+type,data);
    }
  }
  const scripts='const pageAssets='+JSON.stringify(plan)+';\n'+bundle([...files.js,'routes']);
  new Script(scripts);
  const id=createHash('sha256').update(scripts).update(css).update([...values.values()].join('\n')).digest('hex').slice(0,12);
  values.set('tnx/tnx.css',css);
  values.set('tnx/tnx.js',scripts);
  const html=text('index.html').replace('<script defer src="/tnx/tnx.js">','<script defer src="/data/badge-progression-policy.js?v=20261030"></script>\n  <script defer src="/tnx/tnx.js">')
    .replace(/(\/tnx\/(?:tnx.js|tnx.css))"/g,'$1?v='+id+'"');
  if(/tnx-home|tnx-stats-strip|tnx-page-bg|astro-island|اختصارات المجتمع|previewHost|trial-store|حساب تجريبي/.test(html+scripts))throw Error('Not a clean standalone document');
  const marker='<!-- TNX6 page metadata -->';
  if(!html.includes(marker))throw Error('Missing TNX6 page metadata slot');
  for(const page of pages)values.set((page?page+'/':'')+'index.html',html.replace(marker,()=>pageMetadata(page)));
  return {values,id};
}

// Only the standalone pages and their dedicated resources bypass Astro during development.
const mime={html:'text/html',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json',png:'image/png',webp:'image/webp',ttf:'font/ttf',woff2:'font/woff2'};
export function serveStandalone(req,res,next){
  if(!['GET','HEAD'].includes(req.method))return next();
  let raw;
  try{raw=decodeURIComponent(req.url.split('?')[0].slice(1))}catch{return next()}
  if(raw==='assets/dungeon-overlay'||raw.startsWith('assets/dungeon-overlay/')){
    res.statusCode=404;
    return res.end();
  }
  const page=raw.replace(/(^|\/)index\.html$/,'').replace(/\/$/,'');
  // Astro dev does not resolve directory indexes from public/ like Pages does.
  if([...legalPaths,'/decapcms/'].includes('/'+page+'/')){
    res.setHeader('Content-Type',mime.html);
    return res.end(req.method==='HEAD'?undefined:read('public/'+page+'/index.html'));
  }
  const file=pages.includes(page)?(page?page+'/':'')+'index.html':raw;
  const asset=/^tnx\/assets\/(?:[a-z0-9_-]+\/)*[\p{L}0-9_.-]+\.(png|webp|ttf|woff2)$/iu.test(file);
  if(!asset&&!file.endsWith('index.html')&&!file.startsWith('tnx/')&&!extras.includes(file))return next();
  const data=asset?(existsSync(source+file.slice(4))?read(source+file.slice(4)):null):standalone().values.get(file);
  if(!data)return next();
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type',mime[file.split('.').pop()]);
  res.end(req.method==='HEAD'?undefined:data);
}
