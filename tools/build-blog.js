/**
 * Builds blog/ (the list and one page per post) from blog-posts/*.md, and adds the pages to sitemap.xml.
 * Run after adding or changing a post:  npm run build:blog
 * A post's English version is the same file name plus -en, with lang: en. Run build-bn.js first: the newsletter box is copied from bn.html.
 * The look, header and footer are taken from saudi-business-guide-bangla.html.
 */
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const guide = read('saudi-business-guide-bangla.html');
const pick = re => { const m = guide.match(re); if (!m) throw Error('Not found in the guide page: ' + re); return m[0]; };
const style = pick(/<style>[\s\S]*?<\/style>/), oldHeader = pick(/<header[^>]*>[\s\S]*?<\/header>/), footer = pick(/<footer[\s\S]*?<\/footer>/);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s)
  .replace(/!\[([^\]]*)\]\(((?:https:\/\/|\/)[^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
  .replace(/\[([^\]]+)\]\(((?:https:\/\/|\/)[^)\s]+)\)/g, '<a href="$2">$1</a>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const markdown = src => src.trim().split(/\n\s*\n/).map(b => {
  if (/^### /.test(b)) return '<h3>' + inline(b.slice(4)) + '</h3>';
  if (/^## /.test(b)) return '<h2>' + inline(b.slice(3)) + '</h2>';
  if (/^- /.test(b)) return '<ul>' + b.split('\n').map(l => '<li>' + inline(l.replace(/^- /, '')) + '</li>').join('') + '</ul>';
  return '<p>' + inline(b).replace(/\n/g, '<br>') + '</p>';
}).join('\n');
const day = (d, lang) => new Date(d + 'T00:00:00Z').toLocaleDateString(lang === 'en' ? 'en-GB' : 'bn-BD', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const dir = path.join(root, 'blog-posts'), posts = [];
for (const name of fs.readdirSync(dir)) {
  if (!name.endsWith('.md') || name.startsWith('_')) continue;
  const slug = name.slice(0, -3);
  if (!/^[a-z0-9-]+$/.test(slug) || slug === 'index') throw Error(name + ': use small letters, numbers and dashes in the file name');
  const m = read('blog-posts/' + name).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw Error(name + ': the --- block at the top is missing');
  const meta = Object.fromEntries(m[1].split('\n').filter(Boolean).map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
  if (meta.draft === 'true') continue;
  for (const k of ['title', 'description', 'date']) if (!meta[k]) throw Error(name + ': "' + k + '" is missing');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw Error(name + ': write the date like 2026-12-16');
  posts.push({ ...meta, image: meta.image || '/images/strategy-workshop.webp', minutes: Math.max(2, Math.round(m[2].split(/\s+/).length / 140)), lang: meta.lang || 'bn', url: '/blog/' + slug, slug, html: markdown(m[2]) });
}
const enText = [
  ['কাউসার হামিদ, শুরুর পাতা', 'Kawser Hamid, home'], ['>কাউসার</span>', '>Kawser</span>'], ['>হামিদ</span>', '>Hamid</span>'],
  ['মূল মেনু', 'Main menu'], ['রঙের থিম বদলান', 'Switch color theme'], ['>বুক করুন<', '>Book<'],
  ['অফিস: রিয়াদ ও জেদ্দা, সৌদি আরব', 'Offices: Riyadh & Jeddah, Saudi Arabia'], ['নিচের মেনু', 'Footer'],
  ['>ব্যবসার গাইড<', '>Business guide (Bangla)<'], ['>ব্যবসার কথা বলুন<', '>Business inquiry<'], ['>ব্যবসা<', '>Business<'],
  ['>ইনভেস্টর লাইসেন্স<', '>Investor license<'], ['>কোম্পানি খোলা<', '>Company setup<'], ['>পরামর্শ<', '>Consultancy<'],
  ['>ভ্রমণ<', '>Travel<'], ['>ভিজিট ভিসা<', '>Visit visa<'], ['>এয়ার টিকিট<', '>Air tickets<'],
  ['>কাজ শুরু করুন<', '>Work with me<'], ['>যোগাযোগ<', '>Contact<'], ['>আরও দেখুন<', '>Explore<'], ['>শুরু<', '>Home<'],
  ['>পরিচিতি<', '>Who am I<'], ['>অফিস<', '>Milestones<'], ['>দক্ষতা<', '>Our expertise<'], ['>যাত্রা<', '>Journey<'],
  ['>সেবা<', '>Services<'], ['>চ্যানেল<', '>Channels<'], ['>ব্লগ<', '>Blog<'], ['উপরে যান', 'Back to top'],
  ['কাউসার <tspan>হামিদ</tspan>', 'KAWSER <tspan>HAMID</tspan>'], ['কাউসার হামিদ', 'Kawser Hamid'],
];
const toEnglish = html => {
  for (const [from, to] of enText) html = html.split(from).join(to);
  return html.replace(/(YouTube|Facebook|Instagram|LinkedIn|WhatsApp)-এ KH Dream/g, 'KH Dream on $1').replace(/WhatsApp-এ /g, 'WhatsApp ')
    .split('href="/bn#').join('href="/#').split('href="/bn"').join('href="/"').split('href="/blog"').join('href="/blog/english"').replace(/href="(\/services\/[a-z-]+)-bn"/g, 'href="$1"');
};
const home = { bn: read('bn.html'), en: read('index.html') };
const news = lang => home[lang].match(/<section class="news"[\s\S]*?<\/section>/)[0];
const newsCss = home.en.match(/<style>\.news\{[\s\S]*?<\/style>/)[0];
const newsJs = home.en.match(/<script>\(\(\)=>\{const f=document\.querySelector\('\.news-form'\)[\s\S]*?<\/script>/)[0];
const headCss = "<style id=\"sh\">header.sh{position:sticky;top:0;z-index:20;padding-top:env(safe-area-inset-top);border-bottom:1px solid var(--line);background:color-mix(in srgb,var(--paper) 88%,transparent);backdrop-filter:blur(10px);--hf:\"Bebas Neue\",Impact,sans-serif;--ls:.13em;line-height:1.3}html[lang=bn] header.sh{--hf:var(--bn);--ls:0}header.sh .nav{position:relative;max-width:1280px;height:68px;display:flex;align-items:center;justify-content:space-between;gap:12px}header.sh .wordmark{display:inline-flex;align-items:center;gap:.25em;min-height:44px;font:400 30px/1.2 var(--hf);font-stretch:100%;letter-spacing:.03em;white-space:nowrap}html[lang=bn] header.sh .wordmark{font-weight:700;font-stretch:75%;letter-spacing:0}header.sh .links{display:flex;align-items:center;gap:clamp(12px,1.6vw,24px);margin:0 auto}header.sh .links a{display:flex;align-items:center;min-height:44px;font:400 16px/1.2 var(--hf);letter-spacing:var(--ls);white-space:nowrap;color:var(--ink);text-decoration:none;transition:color .2s}html[lang=bn] header.sh .links a{font-weight:600;font-size:17px}header.sh .links a:hover{color:var(--blue)}header.sh .links a.nav-cta{display:none}header.sh .nav-actions{display:flex;align-items:center;gap:8px;flex:none}header.sh .header-cta{display:flex;align-items:center;min-height:42px;padding:8px 14px;background:#ff5500;color:#0a0400;font:400 15px/1.2 var(--hf);letter-spacing:calc(var(--ls)/2);white-space:nowrap;transition:filter .2s}html[lang=bn] header.sh .header-cta{font-weight:600;font-size:16px}header.sh .header-cta:hover{filter:brightness(1.12)}header.sh .icon-btn{width:44px;height:44px;padding:0;flex:none;display:grid;place-items:center;border-radius:50%;background:var(--card);border:1px solid var(--line);color:var(--ink);font-size:20px;cursor:pointer}header.sh .menu{display:none;border-radius:0}@media(max-width:1260px){header.sh .lang{padding:0 14px}header.sh .lang .on{display:none}header.sh .lang span{padding:2px 0 0}header.sh .links{gap:12px}header.sh .links a{font-size:15px;letter-spacing:calc(var(--ls)/2)}}@media(max-width:1090px){header.sh .header-cta{display:none}}@media(max-width:920px){header.sh .menu{display:grid}header.sh .links{display:none;position:absolute;left:0;right:0;top:100%;flex-direction:column;align-items:stretch;gap:0;margin:0;padding:6px 18px 16px;background:var(--paper);border-bottom:1px solid var(--line)}header.sh .links.open{display:flex}header.sh .links a{min-height:50px;font-size:19px;border-bottom:1px solid var(--line)}header.sh .links a.nav-cta{display:flex;justify-content:center;margin-top:14px;border:0;background:#ff5500;color:#0a0400}}@media(max-width:380px){header.sh .nav{gap:6px}header.sh .wordmark{font-size:23px}header.sh .nav-actions{gap:6px}header.sh .lang{padding:0 9px}}</style>";
const headJs = "<script>(()=>{const m=document.getElementById('menu'),n=document.getElementById('nav');const set=o=>{n.classList.toggle('open',o);m.setAttribute('aria-expanded',o);m.textContent=o?'×':'☰'};m.onclick=()=>set(!n.classList.contains('open'));addEventListener('keydown',e=>{if(e.key==='Escape')set(false)})})();</script>";
// The same header as the home page, with its #links pointing back to that page.
const headerFor = (lang, other) => {
  const base = lang === 'en' ? '/' : '/bn';
  return home[lang].match(/<header[^>]*>[\s\S]*?<\/header>/)[0]
    .replace(/<header[^>]*>/, '<header class="sh">')
    .replace('href="#home"', 'href="' + base + '"')
    .replace(/href="#/g, 'href="' + base + '#')
    .replace(/(<a class="lang" href=")[^"]*"/, '$1' + other + '"')
    .replace('</header>', () => headJs + '</header>');
};
const page = ({ url, title, description, body, ld, type, image = '/images/share-card.jpg', lang = 'bn', other }) => '<!doctype html>\n<html lang="' + lang + '"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0a0a0a">'
  + (other ? '<link rel="alternate" hreflang="' + lang + '" href="https://khratul.com' + url + '"><link rel="alternate" hreflang="' + (lang === 'bn' ? 'en' : 'bn') + '" href="https://khratul.com' + other + '">' : '') + '<title>' + esc(title) + '</title><meta name="description" content="' + esc(description) + '"><link rel="canonical" href="https://khratul.com' + url + '">'
  + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>'
  + '<meta property="og:type" content="' + type + '"><meta property="og:site_name" content="Kawser Hamid"><meta property="og:url" content="https://khratul.com' + url + '"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(description) + '"><meta property="og:image" content="https://khratul.com' + image + '"><meta name="twitter:card" content="summary_large_image">'
  + '<link rel="icon" type="image/png" sizes="192x192" href="/images/icon-192.png"><link rel="apple-touch-icon" href="/images/icon-180.png">'
  + '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wdth,wght@75..100,400..800&display=swap" rel="stylesheet">'
  + "<script>try{if(localStorage.getItem('kh-theme')==='light')document.documentElement.classList.add('light')}catch(e){}</script>"
  + style + '<style>.head{padding:clamp(40px,6vw,76px) 0 clamp(28px,4vw,44px);display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:14px 48px}.head h1{font-size:clamp(52px,8vw,104px);line-height:1.1}.head p{margin:0 0 12px;max-width:34ch;color:var(--mute);font-size:clamp(19px,1.8vw,22px);line-height:1.55;padding-left:18px;border-left:3px solid var(--blue)}.shot{display:block;overflow:hidden;background:var(--card)}.shot img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .5s ease}a:hover>.shot img{transform:scale(1.035)}.lead-post{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);background:var(--card);border:1px solid var(--line);transition:border-color .2s}.lead-post:hover,.card:hover{border-color:var(--blue)}.lead-post .shot{aspect-ratio:3/2}.lead-copy{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:clamp(24px,3.6vw,52px)}.lead-copy h2{margin:12px 0 14px;font-size:clamp(30px,3.6vw,48px);line-height:1.25;font-weight:700}.lead-copy p{margin:0 0 26px;color:var(--mute);line-height:1.62}.meta{display:flex;flex-wrap:wrap;gap:4px 18px;color:var(--mute);font-size:16px;line-height:1.4}.more{padding-block:clamp(50px,6vw,80px) clamp(60px,8vw,100px)}.more>h2{margin:0 0 26px;font-size:clamp(30px,3.6vw,44px);line-height:1.25}.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}.card{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);transition:border-color .2s}.card .shot{aspect-ratio:3/2}.card-copy{display:flex;flex-direction:column;flex:1;padding:20px 22px 22px}.card h3{margin:10px 0;font-size:clamp(23px,2vw,27px);line-height:1.35;font-weight:650}.card p{margin:0 0 20px;color:var(--mute);font-size:17px;line-height:1.55;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.read{color:var(--blue);font-weight:650;font-size:18px}.card .read{margin-top:auto}.post-head{max-width:980px;padding:clamp(34px,5vw,68px) clamp(18px,4vw,40px) clamp(26px,3vw,38px);margin:auto}.back{display:inline-flex;align-items:center;min-height:44px;color:var(--mute);font-size:17px}.back:hover{color:var(--blue)}.post-head h1{max-width:none;margin-top:8px;font-size:clamp(36px,5.2vw,66px);line-height:1.2}.author{display:flex;align-items:center;gap:14px;margin-top:26px}.author img{width:58px;height:58px;border-radius:50%;object-fit:cover;object-position:50% 12%;border:2px solid var(--blue);flex:none}.author a{display:block;font-weight:650;line-height:1.35}.author a:hover{color:var(--blue)}.cover{max-width:1100px;margin:auto;padding-inline:clamp(18px,4vw,40px)}.cover .shot{aspect-ratio:2/1;border:1px solid var(--line)}.single{max-width:840px;margin:auto;padding:clamp(34px,5vw,58px) clamp(18px,4vw,40px) 10px}article img{max-width:100%;height:auto}@media(max-width:960px){.lead-post{grid-template-columns:minmax(0,1fr)}.cards{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:620px){.cards{grid-template-columns:minmax(0,1fr)}.cover .shot{aspect-ratio:4/3}}@media(prefers-reduced-motion:reduce){.shot img{transition:none}a:hover>.shot img{transform:none}}</style>' + headCss + (lang === 'en' ? '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap" rel="stylesheet">' : '') + '</head>\n'
  + '<body><a class="skip" href="#main">' + (lang === 'en' ? 'Skip to content' : 'মূল লেখায় যান') + '</a>\n' + headerFor(lang, other || (lang === 'en' ? '/bn' : '/')) + '\n<main id="main">\n' + body + '\n' + newsCss + news(lang) + '\n</main>\n' + (lang === 'en' ? toEnglish(footer) : footer) + newsJs
  + "\n<script>(()=>{const r=document.documentElement;document.getElementById('theme').onclick=()=>{r.classList.toggle('light');try{localStorage.setItem('kh-theme',r.classList.contains('light')?'light':'dark')}catch(e){}};document.getElementById('year').textContent=new Date().getFullYear().toLocaleString(r.lang,{useGrouping:false})})();</script>\n</body></html>\n";

const out = path.join(root, 'blog');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
const person = { '@type': 'Person', '@id': 'https://khratul.com/#person', name: 'Kawser Hamid', alternateName: 'KH Ratul', url: 'https://khratul.com/' };
const ui = {
  bn: { index: '/blog', file: 'index.html', back: '← সব লেখা', read: 'পুরোটা পড়ুন', more: 'আরও লেখা', related: 'আরও পড়ুন', h1: 'ব্লগ', intro: 'সৌদি আরবে ব্যবসা, লাইসেন্স আর ভিসা নিয়ে সহজ বাংলায় লেখা।',
    title: 'ব্লগ: সৌদি আরবে ব্যবসা, লাইসেন্স ও ভিসা | KH Ratul', description: 'সৌদি আরবে ব্যবসা, ইনভেস্টর লাইসেন্স, ইকামা ও ভিসা নিয়ে কাউসার হামিদ (KH Ratul)-এর বাংলা লেখা।',
    minutes: n => 'পড়তে ' + n.toLocaleString('bn') + ' মিনিট', ask: 'আপনার বিষয়ে পরামর্শ লাগবে?', askText: 'সৌদি আরবে ব্যবসা, লাইসেন্স বা ভিসা নিয়ে সরাসরি কথা বলুন।', book: 'পরামর্শ বুক করুন', contact: '/bn#contact', home: '/bn',
    guide: { title: 'সৌদি আরবে ব্যবসা করার নিয়ম ও ইনভেস্টর লাইসেন্স', description: 'ইনভেস্টর লাইসেন্স বা MISA নিবন্ধন কে পাবেন, কী কাগজ লাগে, খরচ কত আর ৬ ধাপে কীভাবে শুরু করবেন।' } },
  en: { index: '/blog/english', file: 'english.html', back: '← All articles', read: 'Read article', more: 'More articles', related: 'Keep reading', h1: 'Blog', intro: 'Simple articles on business, licensing and visas in Saudi Arabia.',
    title: 'Blog: business, licensing and visas in Saudi Arabia | KH Ratul', description: 'Articles by Kawser Hamid (KH Ratul) on doing business in Saudi Arabia, investor licenses, company setup and visas.',
    minutes: n => n + ' min read', ask: 'Need advice on your own case?', askText: 'Talk to us directly about business, licensing or visas in Saudi Arabia.', book: 'Book a consultation', contact: '/#contact', home: '/',
    guide: { title: 'Doing business in Saudi Arabia: rules and the investor license (in Bangla)', description: 'Who can get an investor license or MISA registration, which papers are needed, and how to start in 6 steps. This guide is written in Bangla.' } },
};
const twin = p => { const s = p.lang === 'en' ? p.slug.replace(/-en$/, '') : p.slug + '-en'; return posts.find(x => x.slug === s); };
const lists = {};
for (const [lang, u] of Object.entries(ui)) {
  const list = lists[lang] = [...posts.filter(p => p.lang === lang), { url: '/saudi-business-guide-bangla', date: '2026-12-13', minutes: 8, image: '/images/strategy-workshop.webp', ...u.guide }]
    .sort((a, b) => b.date.localeCompare(a.date));
  const meta = p => '<span class="meta"><time datetime="' + p.date + '">' + day(p.date, lang) + '</time><span>' + u.minutes(p.minutes) + '</span></span>';
  const shot = (p, eager) => '<span class="shot"><img src="' + esc(p.image) + '" alt=""' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + '></span>';
  const cards = (title, items) => '<section class="wrap more"><h2>' + title + '</h2><div class="cards">' + items.map(p =>
    '<a class="card" href="' + p.url + '">' + shot(p) + '<span class="card-copy">' + meta(p) + '<h3>' + esc(p.title) + '</h3><p>' + esc(p.description) + '</p><span class="read">' + u.read + '</span></span></a>').join('') + '</div></section>';
  for (const p of posts.filter(p => p.lang === lang)) fs.writeFileSync(path.join(out, p.slug + '.html'), page({
    url: p.url, lang, other: twin(p)?.url, title: p.title + ' | KH Ratul', description: p.description, type: 'article', image: p.image,
    ld: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, image: 'https://khratul.com' + p.image, datePublished: p.date, inLanguage: lang, mainEntityOfPage: 'https://khratul.com' + p.url, author: person },
    body: '<div class="post-head"><a class="back" href="' + u.index + '">' + u.back + '</a><h1>' + esc(p.title) + '</h1><div class="author"><img src="/images/portrait-office.webp" alt=""><div><a href="' + u.home + '">Kawser Hamid (KH Ratul)</a>' + meta(p) + '</div></div></div>\n'
      + '<div class="cover">' + shot(p, true) + '</div>\n<div class="single"><article lang="' + lang + '">' + p.html
      + '<div class="ask"><h2>' + u.ask + '</h2><p>' + u.askText + '</p><a class="btn" href="' + u.contact + '">' + u.book + '</a></div></article></div>'
      + cards(u.related, list.filter(x => x.url !== p.url).slice(0, 3))
  }));
  const [first, ...rest] = list;
  fs.writeFileSync(path.join(out, u.file), page({
    url: u.index, lang, other: ui[lang === 'bn' ? 'en' : 'bn'].index, title: u.title, description: u.description, type: 'website',
    ld: { '@context': 'https://schema.org', '@type': 'Blog', name: 'KH Ratul', inLanguage: lang, url: 'https://khratul.com' + u.index, author: person },
    body: '<div class="wrap"><div class="head"><h1>' + u.h1 + '</h1><p>' + u.intro + '</p></div>'
      + '<a class="lead-post" href="' + first.url + '">' + shot(first, true) + '<span class="lead-copy">' + meta(first) + '<h2>' + esc(first.title) + '</h2><p>' + esc(first.description) + '</p><span class="btn">' + u.read + '</span></span></a></div>'
      + (rest.length ? cards(u.more, rest) : '')
  }));
}
const svc = require('./pages-text.js');
const svcOut = path.join(root, 'services');
fs.rmSync(svcOut, { recursive: true, force: true });
fs.mkdirSync(svcOut);
const company = {"@type":"ProfessionalService","@id":"https://khratul.com/#company","name":"KH Dream Services Ltd.","url":"https://www.khdreamservices.com/","image":"https://khratul.com/images/share-card.jpg","telephone":"+966573030940","founder":{"@id":"https://khratul.com/#person"},"areaServed":[{"@type":"City","name":"Riyadh"},{"@type":"City","name":"Jeddah"},{"@type":"Country","name":"Saudi Arabia"}],"knowsLanguage":["en","bn"],"sameAs":["https://www.youtube.com/@khdreamservices","https://www.facebook.com/khdreamservices","https://www.instagram.com/khdreambusiness","https://www.linkedin.com/company/khdream"]};
const svcCss = '<style>.faq{margin-top:clamp(48px,6vw,70px)}.faq h2{margin-top:0}.faq details{border-top:1px solid var(--line)}.faq details:last-child{border-bottom:1px solid var(--line)}.faq summary{display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:58px;padding:10px 0;font-weight:650;line-height:1.45;cursor:pointer;list-style:none}.faq summary::-webkit-details-marker{display:none}.faq summary::after{content:"+";color:var(--blue);font-size:28px;line-height:1;flex:none}.faq details[open] summary::after{content:"–"}.faq details p{color:var(--mute)}.svc-nav{display:flex;flex-wrap:wrap;gap:10px}.svc-nav a{display:flex;align-items:center;min-height:48px;padding:8px 18px;background:var(--card);border:1px solid var(--line);line-height:1.35;transition:border-color .2s,color .2s}.svc-nav a:hover{border-color:var(--blue);color:var(--blue)}</style>';
const svcUrl = (p, lang) => '/services/' + p.slug + (lang === 'bn' ? '-bn' : '');
for (const p of svc.pages) for (const lang of ['en', 'bn']) {
  const d = p[lang], u = ui[lang], url = svcUrl(p, lang), abs = 'https://khratul.com' + url;
  const ld = { '@context': 'https://schema.org', '@graph': [company, person,
    { '@type': 'Service', '@id': abs + '#service', name: d.h1, description: d.description, url: abs, inLanguage: lang, provider: { '@id': company['@id'] }, areaServed: company.areaServed },
    { '@type': 'FAQPage', '@id': abs + '#faq', inLanguage: lang, mainEntity: d.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Kawser Hamid', item: 'https://khratul.com' + u.home }, { '@type': 'ListItem', position: 2, name: d.nav, item: abs }] }] };
  fs.writeFileSync(path.join(svcOut, p.slug + (lang === 'bn' ? '-bn' : '') + '.html'), page({
    url, lang, other: svcUrl(p, lang === 'bn' ? 'en' : 'bn'), title: d.title, description: d.description, type: 'website', image: '/images/' + p.image + '.webp', ld,
    body: svcCss + '<div class="post-head"><a class="back" href="' + u.home + '">' + (lang === 'en' ? '← Home' : '← হোম') + '</a><h1>' + esc(d.h1) + '</h1></div>'
      + '<div class="cover"><span class="shot"><img src="/images/' + p.image + '.webp" alt="' + esc(d.h1) + '" fetchpriority="high"></span></div>'
      + '<div class="single"><article lang="' + lang + '">' + markdown(d.body)
      + '<section class="faq"><h2>' + (lang === 'en' ? 'Common questions' : 'সাধারণ প্রশ্ন') + '</h2>' + d.faq.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('') + '</section>'
      + '<div class="ask"><h2>' + u.ask + '</h2><p>' + u.askText + '</p><a class="btn" href="' + u.contact + '">' + u.book + '</a></div></article></div>'
      + '<section class="wrap more"><h2>' + (lang === 'en' ? 'Our services' : 'আমাদের সেবা') + '</h2><nav class="svc-nav">' + svc.pages.filter(x => x !== p).map(x => '<a href="' + svcUrl(x, lang) + '">' + esc(x[lang].nav) + '</a>').join('') + '</nav></section>'
  }));
}
// The hand-written guide page gets the same header.
let guideOut = guide.replace(/<style id="sh">[\s\S]*?<\/style>/, '').replace('</head>', () => headCss + '</head>').replace(oldHeader, () => headerFor('bn', '/'));
fs.writeFileSync(path.join(root, 'saudi-business-guide-bangla.html'), guideOut);
let map = read('sitemap.xml').replace(/\s*<url><loc>https:\/\/khratul\.com\/services[^<]*<\/loc>[\s\S]*?<\/url>/g, '').replace(/\s*<url><loc>https:\/\/khratul\.com\/blog[^<]*<\/loc>[\s\S]*?<\/url>/g, '');
const add = [...svc.pages.flatMap(p => ['en', 'bn'].map(l => ({ url: svcUrl(p, l), date: svc.date }))), { url: '/blog', date: lists.bn[0].date }, { url: '/blog/english', date: lists.en[0].date }, ...posts].map(p => '  <url><loc>https://khratul.com' + p.url + '</loc><lastmod>' + p.date + '</lastmod></url>\n').join('');
fs.writeFileSync(path.join(root, 'sitemap.xml'), map.replace('</urlset>', add + '</urlset>'));
console.log('blog built: ' + posts.length + ' post(s) + the guide in the list');
