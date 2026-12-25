// Run with node --test test/tnx6-pages.test.mjs after npm run build. No network calls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { entryPaths, origin, privatePaths } from '../scripts/site-pages.mjs';

const file = path => readFileSync(new URL('../dist/' + path, import.meta.url));
const text = path => file(path).toString('utf8');
const routes = entryPaths.map(key => key ? '/' + key + '/' : '/');
const doc = path => text(path.slice(1) + 'index.html');
const rules = JSON.parse(readFileSync(new URL('../ops/cloudflare/site-rules.json', import.meta.url), 'utf8'));

test('redirect and browser policies are scoped to the two Pages hosts', () => {
  const redirect = rules.http_request_dynamic_redirect;
  const headers = rules.http_response_headers_transform;
  const hosts = 'http.host in {"tnx6.xyz" "www.tnx6.xyz"}';
  assert.equal(redirect.expression, '(' + hosts + ' and not ssl)');
  assert.equal(headers.expression, '(' + hosts + ' and ssl)');
  assert.equal(redirect.action, 'redirect');
  assert.deepEqual(redirect.action_parameters.from_value, {
    target_url: {expression: 'concat("https://tnx6.xyz", http.request.uri.path)'},
    status_code: 308, preserve_query_string: true,
  });
  assert.equal(headers.action, 'rewrite');
  const set = headers.action_parameters.headers;
  for (const key of ['content-security-policy','referrer-policy','permissions-policy','strict-transport-security','x-frame-options','x-content-type-options']) {
    assert.equal(set[key].operation, 'set');
  }
  assert.match(set['content-security-policy'].value, /frame-ancestors 'self'/);
  assert.doesNotMatch(set['strict-transport-security'].value, /includeSubDomains|preload/i);
  assert(!Object.keys(set).some(key => /^(access-control|set-cookie|location|cache-control)/i.test(key)));
});

test('public discovery uses HTTPS, keeps old routes, and skips account/admin pages', () => {
  assert.equal(origin, 'https://tnx6.xyz');
  assert(text('robots.txt').includes('Sitemap: ' + origin + '/sitemap-index.xml'));
  assert(text('sitemap-index.xml').includes('<loc>' + origin + '/sitemap-0.xml</loc>'));
  const urls = [...text('sitemap-0.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => new URL(m[1]));
  assert.equal(new Set(urls.map(u => u.href)).size, urls.length);
  for (const url of urls) {
    assert.equal(url.origin, origin);
    assert.equal(url.href, origin + url.pathname);
    assert(!privatePaths.has(url.pathname));
    assert.doesNotMatch(url.pathname, /^\/(admin|decapcms|404)(?:\/|$)/);
    const canonical = doc(url.pathname).match(/<link (?=[^>]*rel="canonical")[^>]*href="([^"]+)"/);
    assert.equal(canonical?.[1], url.href);
  }
  for (const p of routes) assert.equal(urls.some(url => url.pathname === p), !privatePaths.has(p));
  for (const p of ['/jobs/','/commands/','/admin/activity/','/decapcms/','/terms/tnx6-inventory/','/privacy/tnx6-inventory/','/privacy/tnx6-inventory/en/']) assert(doc(p).length);
  for (const path of ['sitemap-index.xml','sitemap-0.xml','robots.txt','rss.xml','404.html']) {
    assert.doesNotMatch(text(path), /tnx6\.github\.io|astrowind|Markdown elements demo post|onwidget/i);
  }
  assert(text('rss.xml').includes('<link>https://tnx6.xyz/</link>'));
});

test('all standalone documents include one static social preview before scripts run', () => {
  const image = file('social/tnx6.png');
  assert.equal(image.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(image.readUInt32BE(16),1200);
  assert.equal(image.readUInt32BE(20),630);
  assert(image.length < 5 * 1024 * 1024);
  assert.equal(routes.length,14);
  for (const path of routes) {
    const html = doc(path);
    assert.equal(html.includes('name="robots" content="noindex,follow"'),privatePaths.has(path));
    assert(html.includes('rel="canonical" href="' + origin + path + '"'));
    for (const tag of ['og:url','og:type','og:title','og:description','og:image','og:image:alt','twitter:card','twitter:image','twitter:title','twitter:description','twitter:image:alt']) {
      const field = tag.startsWith('og:') ? 'property' : 'name';
      const found = [...html.matchAll(new RegExp('<meta '+field+'="'+tag+'" content="([^"]+)"','g'))];
      assert.equal(found.length,1,path+' '+tag);
      if (tag.endsWith(':image')) assert.equal(found[0][1],origin+'/social/tnx6.png');
      if (tag==='og:url') assert.equal(found[0][1],origin+path);
      if (tag==='twitter:card') assert.equal(found[0][1],'summary_large_image');
    }
    assert(html.includes("script-src 'self'"));
    assert(html.includes('https://api.tnx6.xyz wss://api.tnx6.xyz https://api.twitch.tv'));
    assert(html.includes('rel="manifest" href="/manifest.webmanifest"'));
    assert.doesNotMatch(html,/tnx6\.github\.io|astrowind|previewHost|data:image\/|localhost/i);
  }
});

test('the edge-injected analytics script is limited to the beacon and its versioned path', () => {
  const beacon = 'https://static.cloudflareinsights.com/beacon.min.js';
  for (const path of [...routes, '/404.html']) {
    const html = path === '/404.html' ? text('404.html') : doc(path);
    const sources = html.match(/script-src ([^;]+)/)?.[1].split(' ');
    const local = path === '/404.html' ? [] : ["'self'"];
    assert.deepEqual(sources, [...local, beacon, beacon + '/']);
    assert(!html.includes('src="' + beacon), 'only Cloudflare injects the beacon');
  }
});

test('the 404 is an independent Arabic document and its destinations work from a nested URL', () => {
  const html = text('404.html');
  assert.match(html, /lang="ar"/);
  assert.match(html, /dir="rtl"/);
  assert.match(html, /noindex/);
  assert.match(html, /الصفحة غير موجودة/);
  assert.doesNotMatch(html, /<script|<base|api\.tnx6/);
  for(const [,href] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert(href.startsWith('/'));
    assert(href.endsWith('/') ? doc(href).length : file(href.slice(1)).length);
  }
});
