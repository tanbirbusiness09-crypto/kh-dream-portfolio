/**
 * Builds bn.html (https://khratul.com/bn) from index.html and tools/bn-text.js.
 * Run after every change to index.html:  npm run build:bn
 * It stops with a list if any English text has no Bangla yet.
 */
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const { text, keep, script } = require('./bn-text.js');
let page = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/\r\n/g, '\n');

const once = (from, to) => {
  if (page.split(from).length !== 2) throw Error('Expected exactly once in index.html: ' + from.slice(0, 90));
  page = page.replace(from, () => to);
};
const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"');
const encode = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const missing = new Set();
const translate = raw => {
  const key = decode(raw.trim());
  if (!key || keep.has(key)) return raw;
  if (key in text) return raw.replace(raw.trim(), () => encode(text[key]));
  if (/[A-Za-z]/.test(key)) missing.add(key);
  return raw;
};

// ---- head
const title = 'কাউসার হামিদ (KH Ratul) | সৌদি আরবে বিজনেস কনসালট্যান্ট';
const description = 'সৌদি আরবে বিজনেস কনসালট্যান্ট কাউসার হামিদ (KH Ratul), KH Dream Services-এর প্রতিষ্ঠাতা ও সিইও। ইনভেস্টর লাইসেন্স ও কোম্পানি খোলায় বাংলায় পরামর্শ।';
const cut = page.indexOf('<body');
let head = page.slice(0, cut);
const inHead = (re, to) => {
  if (!re.test(head)) throw Error('Not found in head: ' + re);
  head = head.replace(re, (m, a, b) => a + to + b);
};
inHead(/(<html lang=")en(")/, 'bn');
inHead(/(<title>)[^<]*(<\/title>)/, title);
inHead(/(<meta name="description" content=")[^"]*(")/, description);
inHead(/(<link rel="canonical" href=")[^"]*(")/, 'https://khratul.com/bn');
inHead(/(<link rel="prefetch" href=")[^"]*(")/, '/');
inHead(/(property="og:url" content=")[^"]*(")/, 'https://khratul.com/bn');
inHead(/(property="og:title" content=")[^"]*(")/, title);
inHead(/(property="og:description" content=")[^"]*(")/, description);
inHead(/(property="og:locale" content=")[^"]*(")/, 'bn_BD');
inHead(/(property="og:locale:alternate" content=")[^"]*(")/, 'en_US');
inHead(/(property="og:image:alt" content=")[^"]*(")/, 'কাউসার হামিদ, KH Dream Services Ltd.-এর প্রতিষ্ঠাতা ও সিইও');
head = head.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (m, a, json, b) => {
  const data = JSON.parse(json);
  const profile = data['@graph'].find(x => x['@type'] === 'ProfilePage');
  Object.assign(profile, { '@id': 'https://khratul.com/bn#profile', url: 'https://khratul.com/bn', name: title, inLanguage: 'bn' });
  return a + JSON.stringify(data) + b;
});
head = head.replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/g, '')
  .replace(/(<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>)/, '$1<link href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wdth,wght@75..100,400..800&family=Galada&display=swap" rel="stylesheet">');

// ---- type: Bangla needs taller lines, no letter spacing and nothing tiny
const skip = /roll|foot-name|find-ghost|icon-btn/;
const css = all => all.replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => {
  if (skip.test(sel)) return m;
  let b = body.replace(/letter-spacing:[^;}]+/g, 'letter-spacing:0')
    .replace(/line-height:(\.\d+|1(?:\.[01]\d*)?)(?=[;}]|$)/g, 'line-height:1.2')
    .replace(/(font:[^;]*?)\/(\.\d+|1(?:\.[01]\d*)?) (var\(--d\)|'Caveat')/g, '$1/1.2 $3')
    .replace(/(font(?:-size)?:(?:\d+ )?)(\d+)px/g, (x, p, n) => +n < 14 ? p + '14px' : x);
  if (/var\(--d\)/.test(b)) b = b.replace(/;?\s*$/, '') + ';font-weight:700;font-stretch:75%';
  return sel + '{' + b.replace(/'Caveat'/g, "'Galada'") + '}';
});
const tuning = fs.readFileSync(path.join(__dirname, 'bn.css'), 'utf8').replace(/\r\n/g, '\n');
head = head.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, b, c) => a + css(b) + c)
  .replace('</head>', () => '<style id="bn">\n' + tuning + '</style></head>');
page = head + page.slice(cut);

once('class="foot-name" viewBox="4 0 454 71"', 'class="foot-name" viewBox="1 -22 456 104"');

// ---- language switch, then every text, label and script string
const sw = page.match(/<a class="lang"[\s\S]*?<\/a>/g);
if (!sw || sw.length !== 1) throw Error('Language switch not found');
once(sw[0], '<!--lang-->');
for (const [from, to] of Object.entries(script)) once(from, to);
const bodyAt = page.indexOf('<body');
const body = page.slice(bodyAt).split(/(<(?:script|style)\b[\s\S]*?<\/(?:script|style)>)/).map((part, i) => i % 2 ? part : part
  .replace(/<option>([^<]+)/g, (m, v) => '<option value="' + v + '">' + v)
  .replace(/(\s(?:aria-label|alt)=")([^"]*)(")/g, (m, a, v, c) => a + translate(v) + c)
  .replace(/>([^<]+)(?=<)/g, (m, v) => '>' + translate(v))
).join('');
page = page.slice(0, bodyAt) + body;
once('<!--lang-->', '<a class="lang" href="/" hreflang="en" lang="en" aria-label="View this page in English"><span>EN</span><span class="on" lang="bn">বাংলা</span></a>');
page = page.replace(/(src|srcset)="images\//g, '$1="/images/')
  .replace(/href="(\/services\/[a-z-]+)"/g, 'href="$1-bn"').replace(/href="\/blog\/english"/g, 'href="/blog"').replace(/href="(\/blog\/[a-z0-9-]+)-en"/g, 'href="$1"');

if (missing.size) {
  console.error('No Bangla in tools/bn-text.js for:\n' + [...missing].map(x => '  ' + JSON.stringify(x)).join('\n'));
  process.exit(1);
}
fs.writeFileSync(path.join(root, 'bn.html'), page.replace('<html', () => '<!-- Built by tools/build-bn.js from index.html. Do not edit by hand. -->\n<html'));
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const unused = Object.keys(text).filter(k => !source.includes(encode(k)) && !source.includes(k));
console.log('bn.html built, ' + Object.keys(text).length + ' texts' + (unused.length ? '; no longer used: ' + unused.join(' | ') : ''));
