/**
 * Builds blog/ (the list and one page per post) from blog-posts/*.md, and adds the pages to sitemap.xml.
 * Run after adding or changing a post:  npm run build:blog
 * The look, header and footer are taken from saudi-business-guide-bangla.html.
 */
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const guide = read('saudi-business-guide-bangla.html');
const pick = re => { const m = guide.match(re); if (!m) throw Error('Not found in the guide page: ' + re); return m[0]; };
const style = pick(/<style>[\s\S]*?<\/style>/), header = pick(/<header>[\s\S]*?<\/header>/), footer = pick(/<footer[\s\S]*?<\/footer>/);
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
const day = d => new Date(d + 'T00:00:00Z').toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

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
const page = ({ url, title, description, body, ld, type, image = '/images/share-card.jpg' }) => '<!doctype html>\n<html lang="bn"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0a0a0a">'
  + '<title>' + esc(title) + '</title><meta name="description" content="' + esc(description) + '"><link rel="canonical" href="https://khratul.com' + url + '">'
  + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>'
  + '<meta property="og:type" content="' + type + '"><meta property="og:site_name" content="Kawser Hamid"><meta property="og:url" content="https://khratul.com' + url + '"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(description) + '"><meta property="og:image" content="https://khratul.com' + image + '"><meta name="twitter:card" content="summary_large_image">'
  + '<link rel="icon" type="image/png" sizes="192x192" href="/images/icon-192.png"><link rel="apple-touch-icon" href="/images/icon-180.png">'
  + '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wdth,wght@75..100,400..800&display=swap" rel="stylesheet">'
  + "<script>try{if(localStorage.getItem('kh-theme')==='light')document.documentElement.classList.add('light')}catch(e){}</script>"
  + style + '<style>.head{padding:clamp(40px,6vw,76px) 0 clamp(28px,4vw,44px);display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:14px 48px}.head h1{font-size:clamp(52px,8vw,104px);line-height:1.1}.head p{margin:0 0 12px;max-width:34ch;color:var(--mute);font-size:clamp(19px,1.8vw,22px);line-height:1.55;padding-left:18px;border-left:3px solid var(--blue)}.shot{display:block;overflow:hidden;background:var(--card)}.shot img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .5s ease}a:hover>.shot img{transform:scale(1.035)}.lead-post{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);background:var(--card);border:1px solid var(--line);transition:border-color .2s}.lead-post:hover,.card:hover{border-color:var(--blue)}.lead-post .shot{aspect-ratio:3/2}.lead-copy{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:clamp(24px,3.6vw,52px)}.lead-copy h2{margin:12px 0 14px;font-size:clamp(30px,3.6vw,48px);line-height:1.25;font-weight:700}.lead-copy p{margin:0 0 26px;color:var(--mute);line-height:1.62}.meta{display:flex;flex-wrap:wrap;gap:4px 18px;color:var(--mute);font-size:16px;line-height:1.4}.more{padding-block:clamp(50px,6vw,80px) clamp(60px,8vw,100px)}.more>h2{margin:0 0 26px;font-size:clamp(30px,3.6vw,44px);line-height:1.25}.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}.card{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);transition:border-color .2s}.card .shot{aspect-ratio:3/2}.card-copy{display:flex;flex-direction:column;flex:1;padding:20px 22px 22px}.card h3{margin:10px 0;font-size:clamp(23px,2vw,27px);line-height:1.35;font-weight:650}.card p{margin:0 0 20px;color:var(--mute);font-size:17px;line-height:1.55;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.read{color:var(--blue);font-weight:650;font-size:18px}.card .read{margin-top:auto}.post-head{max-width:980px;padding:clamp(34px,5vw,68px) clamp(18px,4vw,40px) clamp(26px,3vw,38px);margin:auto}.back{display:inline-flex;align-items:center;min-height:44px;color:var(--mute);font-size:17px}.back:hover{color:var(--blue)}.post-head h1{max-width:none;margin-top:8px;font-size:clamp(36px,5.2vw,66px);line-height:1.2}.author{display:flex;align-items:center;gap:14px;margin-top:26px}.author img{width:58px;height:58px;border-radius:50%;object-fit:cover;object-position:50% 12%;border:2px solid var(--blue);flex:none}.author a{display:block;font-weight:650;line-height:1.35}.author a:hover{color:var(--blue)}.cover{max-width:1100px;margin:auto;padding-inline:clamp(18px,4vw,40px)}.cover .shot{aspect-ratio:2/1;border:1px solid var(--line)}.single{max-width:840px;margin:auto;padding:clamp(34px,5vw,58px) clamp(18px,4vw,40px) 10px}article img{max-width:100%;height:auto}@media(max-width:960px){.lead-post{grid-template-columns:minmax(0,1fr)}.cards{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:620px){.cards{grid-template-columns:minmax(0,1fr)}.cover .shot{aspect-ratio:4/3}}@media(prefers-reduced-motion:reduce){.shot img{transition:none}a:hover>.shot img{transform:none}}</style></head>\n'
  + '<body><a class="skip" href="#main">মূল লেখায় যান</a>\n' + header + '\n<main id="main">\n' + body + '\n' + "<style>.news{padding:clamp(44px,6vw,80px) 0;background:var(--paper);color:var(--ink);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}\n.news-box{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px clamp(32px,6vw,90px);align-items:center}\n.news h2{margin:0 0 12px;font-size:clamp(32px,4vw,52px);line-height:1.15}\n.news .news-copy p{margin:0;color:var(--mute);font-size:18px;line-height:1.6;max-width:42ch}\n.news-form{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:end}\n.news-form label{display:grid;gap:8px;font-size:16px;color:var(--mute);min-width:0}\n.news-form input[type=email]{width:100%;min-width:0;height:54px;padding:0 16px;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:0;font:16px sans-serif}\n.news-form input[type=email]:focus{outline:3px solid var(--blue);outline-offset:1px}\n.news-form button{height:54px;padding:0 24px;border:0;background:var(--blue);color:var(--on-blue);font:inherit;font-weight:650;font-size:18px;cursor:pointer}\n.news-form button:disabled{opacity:.6}\n.news-hp{position:absolute;left:-9999px}\n.news-msg{grid-column:1/-1;margin:0;min-height:1.5em;font-size:16px;line-height:1.5}\n@media(max-width:800px){.news-box{grid-template-columns:minmax(0,1fr)}}\n@media(max-width:520px){.news-form{grid-template-columns:minmax(0,1fr)}}</style><section class=\"news\" id=\"newsletter\" aria-labelledby=\"news-h\"><div class=\"wrap news-box\"><div class=\"news-copy\"><h2 id=\"news-h\">সৌদির ব্যবসার খবর পান</h2><p>সৌদি আরবে ব্যবসা, লাইসেন্স আর ভিসা নিয়ে নতুন লেখা সরাসরি আপনার ইমেইলে।</p></div><form class=\"news-form\" action=\"/newsletter.php\" method=\"post\"><label><span>আপনার ইমেইল</span><input type=\"email\" name=\"email\" required maxlength=\"190\" autocomplete=\"email\" placeholder=\"you@example.com\"></label><input class=\"news-hp\" type=\"text\" name=\"website\" tabindex=\"-1\" autocomplete=\"off\" aria-hidden=\"true\"><button type=\"submit\">সাবস্ক্রাইব করুন</button><p class=\"news-msg\" role=\"status\"><span data-ok hidden>ধন্যবাদ। আপনি তালিকায় যুক্ত হয়েছেন।</span><span data-bad hidden>পাঠানো যায়নি। ইমেইলটা দেখে আবার চেষ্টা করুন।</span></p></form></div></section>" + '\n</main>\n' + footer + "<script>(()=>{const f=document.querySelector('.news-form');if(!f)return;const ok=f.querySelector('[data-ok]'),bad=f.querySelector('[data-bad]'),b=f.querySelector('button');f.addEventListener('submit',async e=>{e.preventDefault();ok.hidden=bad.hidden=true;b.disabled=true;try{const r=await fetch('/newsletter.php',{method:'POST',body:new FormData(f)});const j=await r.json();if(!r.ok||!j.ok)throw 0;ok.hidden=false;f.reset()}catch(x){bad.hidden=false}b.disabled=false})})();</script>"
  + "\n<script>(()=>{const r=document.documentElement;document.getElementById('theme').onclick=()=>{r.classList.toggle('light');try{localStorage.setItem('kh-theme',r.classList.contains('light')?'light':'dark')}catch(e){}};document.getElementById('year').textContent=new Date().getFullYear().toLocaleString('bn',{useGrouping:false})})();</script>\n</body></html>\n";

const out = path.join(root, 'blog');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
const person = { '@type': 'Person', '@id': 'https://khratul.com/#person', name: 'Kawser Hamid', alternateName: 'KH Ratul', url: 'https://khratul.com/' };
const list = [...posts, { url: '/saudi-business-guide-bangla', date: '2026-12-13', minutes: 8, image: '/images/strategy-workshop.webp', title: 'সৌদি আরবে ব্যবসা করার নিয়ম ও ইনভেস্টর লাইসেন্স', description: 'ইনভেস্টর লাইসেন্স বা MISA নিবন্ধন কে পাবেন, কী কাগজ লাগে, খরচ কত আর ৬ ধাপে কীভাবে শুরু করবেন।' }]
  .sort((a, b) => b.date.localeCompare(a.date));
const bn = n => n.toLocaleString('bn');
const meta = p => '<span class="meta"><time datetime="' + p.date + '">' + day(p.date) + '</time><span>পড়তে ' + bn(p.minutes) + ' মিনিট</span></span>';
const shot = (p, eager) => '<span class="shot"><img src="' + esc(p.image) + '" alt=""' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + '></span>';
const cards = (title, items) => '<section class="wrap more"><h2>' + title + '</h2><div class="cards">' + items.map(p =>
  '<a class="card" href="' + p.url + '">' + shot(p) + '<span class="card-copy">' + meta(p) + '<h3>' + esc(p.title) + '</h3><p>' + esc(p.description) + '</p><span class="read">পুরোটা পড়ুন</span></span></a>').join('') + '</div></section>';
for (const p of posts) fs.writeFileSync(path.join(out, p.slug + '.html'), page({
  url: p.url, title: p.title + ' | KH Ratul', description: p.description, type: 'article', image: p.image,
  ld: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, image: 'https://khratul.com' + p.image, datePublished: p.date, inLanguage: p.lang, mainEntityOfPage: 'https://khratul.com' + p.url, author: person },
  body: '<div class="post-head"><a class="back" href="/blog">← সব লেখা</a><h1>' + esc(p.title) + '</h1><div class="author"><img src="/images/portrait-office.webp" alt=""><div><a href="/bn">Kawser Hamid (KH Ratul)</a>' + meta(p) + '</div></div></div>\n'
    + '<div class="cover">' + shot(p, true) + '</div>\n<div class="single"><article lang="' + p.lang + '">' + p.html
    + '<div class="ask"><h2>আপনার বিষয়ে পরামর্শ লাগবে?</h2><p>সৌদি আরবে ব্যবসা, লাইসেন্স বা ভিসা নিয়ে সরাসরি কথা বলুন।</p><a class="btn" href="/bn#contact">পরামর্শ বুক করুন</a></div></article></div>'
    + cards('আরও পড়ুন', list.filter(x => x.url !== p.url).slice(0, 3))
}));
const [first, ...rest] = list;
fs.writeFileSync(path.join(out, 'index.html'), page({
  url: '/blog', title: 'ব্লগ: সৌদি আরবে ব্যবসা, লাইসেন্স ও ভিসা | KH Ratul', description: 'সৌদি আরবে ব্যবসা, ইনভেস্টর লাইসেন্স, ইকামা ও ভিসা নিয়ে কাউসার হামিদ (KH Ratul)-এর বাংলা লেখা।', type: 'website',
  ld: { '@context': 'https://schema.org', '@type': 'Blog', name: 'KH Ratul ব্লগ', url: 'https://khratul.com/blog', author: person },
  body: '<div class="wrap"><div class="head"><h1>ব্লগ</h1><p>সৌদি আরবে ব্যবসা, লাইসেন্স আর ভিসা নিয়ে সহজ বাংলায় লেখা।</p></div>'
    + '<a class="lead-post" href="' + first.url + '">' + shot(first, true) + '<span class="lead-copy">' + meta(first) + '<h2>' + esc(first.title) + '</h2><p>' + esc(first.description) + '</p><span class="btn">পুরোটা পড়ুন</span></span></a></div>'
    + (rest.length ? cards('আরও লেখা', rest) : '')
}));
let map = read('sitemap.xml').replace(/\s*<url><loc>https:\/\/khratul\.com\/blog[^<]*<\/loc>[\s\S]*?<\/url>/g, '');
const add = [{ url: '/blog', date: list[0].date }, ...posts].map(p => '  <url><loc>https://khratul.com' + p.url + '</loc><lastmod>' + p.date + '</lastmod></url>\n').join('');
fs.writeFileSync(path.join(root, 'sitemap.xml'), map.replace('</urlset>', add + '</urlset>'));
console.log('blog built: ' + posts.length + ' post(s) + the guide in the list');
