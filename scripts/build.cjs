const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const SB = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_KEY;
const BASE = 'https://procat.tech';

const TR = {а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
const toSlug = s => String(s||'').toLowerCase().replace(/[а-яё]/g, c => TR[c]||c).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').substring(0,70);
const norm = s => String(s||'').toLowerCase().replace(/\s+/g,'');
const esc = s => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

const LEGACY = [
  ['PC6036F','vibroplita-champion-pc6036f'],
  ['HR5210','perforator-makita-hr5210c'],
  ['GroundDrill-5','benzobur-ada-grounddrill-5'],
  ['HILDA','lazer-nivelir-hilda-4d'],
  ['9069S','bolgarka-makita-9069s'],
  ['RUBER-32','opticheskiy-nivelir-ada-ruber-32'],
  ['GHO 6500','rubanok-bosch-gho-6500'],
  ['DWE 360','pila-diskovaya-dewalt-dwe360ks'],
  ['GFN3490','gazoviy-pistolet-toua-gfn3490ch'],
  ['GSN50','gazoviy-montazhniy-pistolet-toua-gsn50e'],
  ['DTLH','lestnica-alyumet-dtlh'],
  ['МР-1600','mikser-zubr-mp-1600-2'],
  ['ТВ-1-200','trubogib-inteh-tv-1-200'],
  ['DWE6423','shlifmashina-dewalt-dwe6423'],
  ['Schmidt Hammer','sklerometr-ada-schmidt-hammer'],
  ['НЗГА','ballon-gazoviy-50l-nzga'],
  ['СР 160','prosvar-sr-160'],
  ['DT-8863','termometr-pirometr-dt-8863'],
  ['2210.000800','izmeritelnoe-koleso-elitech'],
  ['Д-16/1050','dreli-nizkooborotistaya-interskol'],
  ['SK5000','zaklepochnik-absolut-sk5000']
];
function slugFor(t) {
  const hay = norm((t.name||'')+' '+(t.brand||'')+' '+(t.model||''));
  for (const [k, s] of LEGACY) if (hay.includes(norm(k))) return s;
  return toSlug((t.name||'')+' '+(t.model||'')) + '-' + String(t.inventory_number||'').toLowerCase();
}
const TOP = ['перфоратор','виброплит','болгар','угловая шлиф','шуруповёрт','шуруповерт','генератор','отбойн','штроборез','бетономешал','бензобур'];
const MID = ['дрель','шлифмаш','пила','миксер','рубанок','лазерн','уровень','нивелир','лестниц','высот'];
function prio(t) {
  const s = ((t.name||'')+' '+(t.model||'')+' '+(t.brand||'')).toLowerCase();
  if (TOP.some(k => s.includes(k))) return '0.95';
  if (MID.some(k => s.includes(k))) return '0.8';
  return '0.7';
}
const pub = u => String(u||'').split('?')[0].replace('/storage/v1/object/sign/','/storage/v1/object/public/');
const PH = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect fill="%23061f32" width="600" height="400"/><text fill="%239bb8cd" font-family="Arial" font-size="20" x="50%" y="50%" text-anchor="middle" dy=".3em">Нет фото</text></svg>';

async function listRows() {
  const res = await fetch(SB + '/rest/v1/equipment?select=id,inventory_number,name,brand,model,notes,completeness,photo_url,tariff_1_day,tariff_3_day,tariff_7_day,deposit,updated_at&is_active=eq.true&order=name.asc', {
    headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }
  });
  if (!res.ok) throw new Error('REST HTTP ' + res.status + ' ' + await res.text());
  return res.json();
}
async function grab(url) {
  const res = await fetch(pub(url));
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return Buffer.from(await res.arrayBuffer());
}

function pageHtml(t, slug, localImg, related) {
  const bm = [t.brand, t.model].filter(Boolean).join(' · ');
  const img = localImg || pub(t.photo_url);
  const abs = BASE + '/products/' + slug + '.html';
  const title = 'Аренда ' + t.name + ' в Серпухове и Чехове (Любучаны) — от ' + (t.tariff_1_day||0) + ' ₽/сутки';
  const desc = t.name + ' — прокат в Серпухове и Чехове (п. Любучаны). 1 сутки ' + (t.tariff_1_day||0) + ' ₽, от 3 суток ' + (t.tariff_3_day||0) + ' ₽/сут, от 7 суток ' + (t.tariff_7_day||0) + ' ₽/сут. Залог ' + (t.deposit||0) + ' ₽. Выдача в день обращения. ☎ 8 925 360-36-80';
  const ld = JSON.stringify({
    "@context":"https://schema.org","@type":"Product","name":t.name,
    "description": t.notes || bm || t.name,
    "image": img && !img.startsWith('data:') ? BASE + img : undefined,
    "brand": t.brand ? {"@type":"Brand","name":t.brand} : undefined,
    "offers":{"@type":"Offer","price":t.tariff_1_day||0,"priceCurrency":"RUB",
      "availability":"https://schema.org/InStock","url":abs,
      "areaServed":["Серпухов","Чехов","Любучаны"]}
  });
  const crumbs = JSON.stringify({
    "@context":"https://schema.org","@type":"BreadcrumbList",
    "itemListElement":[
      {"@type":"ListItem","position":1,"name":"Главная","item":BASE+"/"},
      {"@type":"ListItem","position":2,"name":"Каталог","item":BASE+"/#catalog"},
      {"@type":"ListItem","position":3,"name":t.name,"item":abs}
    ]
  });
  const relHtml = related.length ? '<div class="related"><h2>Похожие инструменты</h2><div class="rel-grid">' +
    related.map(r => '<a class="rel-card" href="/products/' + r.slug + '.html"><span class="rel-name">' + esc(r.name) + '</span><span class="rel-price">от ' + (r.tariff_1_day||0) + ' ₽/сут</span></a>').join('') +
    '</div></div>' : '';
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${abs}">
<meta property="og:type" content="product">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${abs}">
${img && !img.startsWith('data:') ? '<meta property="og:image" content="' + esc(BASE + img) + '">' : ''}
<meta property="og:locale" content="ru_RU">
<link rel="icon" href="data:,">
<script type="application/ld+json">${ld}</script>
<script type="application/ld+json">${crumbs}</script>
<style>
:root{--bg:#020a12;--card:#061c2c;--text:#f5f9ff;--muted:#9bb8cd;--line:#07578d;--accent:#078ee8;--ok:#22c55e;--amber:#ffb020;--r:12px}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;scroll-padding-top:80px;scrollbar-color:#07578d #041522;scrollbar-width:thin}
::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-track{background:#041522}::-webkit-scrollbar-thumb{background:#07578d;border-radius:6px;border:2px solid #041522}::-webkit-scrollbar-thumb:hover{background:#078ee8}
body{background:radial-gradient(circle at 50% 0,#0a3657 0,#041522 35%,#020a12 75%);color:var(--text);font:15px/1.5 Arial,sans-serif;min-height:100vh}
body::before{content:'';position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(600px 300px at 85% 10%,rgba(7,142,232,.14),transparent 70%),radial-gradient(500px 260px at 10% 80%,rgba(34,197,94,.07),transparent 70%);animation:drift 18s ease-in-out infinite alternate}
@keyframes drift{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,-24px,0)}}
a{color:var(--accent);text-decoration:none}
.container{max-width:1000px;margin:0 auto;padding:0 15px}
header{position:sticky;top:0;z-index:50;background:rgba(2,10,18,.98);backdrop-filter:blur(10px);border-bottom:1px solid rgba(8,127,208,.3);padding:12px 0}
.header-inner{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:16px;color:var(--text)}
.logo-icon{width:32px;height:32px;border:2px solid var(--accent);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px}
.header-phone{background:rgba(7,142,232,.15);border:1px solid var(--accent);padding:8px 14px;border-radius:8px;font-weight:700;font-size:14px;white-space:nowrap;transition:.2s}
.header-phone:hover{background:var(--accent);color:#fff}
.crumbs{color:var(--muted);font-size:13px;margin:22px 0 18px}
.crumbs a{color:var(--muted)}.crumbs a:hover{color:var(--accent)}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:start;padding-bottom:34px}
.imgbox{background:linear-gradient(145deg,#061f32,#020e17);border:1px solid var(--line);border-radius:var(--r);padding:18px;display:flex;align-items:center;justify-content:center;aspect-ratio:3/2;overflow:hidden}
.imgbox img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;transition:transform .5s}
.imgbox:hover img{transform:scale(1.04)}
h1{font-size:28px;font-weight:900;line-height:1.2;margin-bottom:10px}
.brand{color:var(--muted);font-size:13px;margin-bottom:14px}
.tags{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}
.tag{background:rgba(7,142,232,.1);border:1px solid rgba(8,127,208,.4);padding:6px 12px;border-radius:6px;font-size:12px;color:var(--accent)}
.tag.ok{color:var(--ok);border-color:rgba(34,197,94,.4);background:rgba(34,197,94,.08)}
.tag.amber{color:var(--amber);border-color:rgba(255,176,32,.4);background:rgba(255,176,32,.08)}
.desc{color:var(--muted);font-size:14px;margin-bottom:18px}
.tariffs{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:18px;margin-bottom:14px}
.tariffs h2{font-size:16px;margin-bottom:12px}
.trow{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid rgba(8,127,208,.2);font-size:14px}
.trow:last-child{border-bottom:none}
.trow b{color:var(--accent)}
.trow.main{font-size:16px;font-weight:700}
.dep{color:var(--muted);font-size:13px;margin-bottom:20px}
.cta{display:flex;gap:10px;flex-wrap:wrap}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 24px;border-radius:10px;font-weight:700;font-size:14px;transition:.2s;border:none;cursor:pointer}
.btn-primary{background:linear-gradient(135deg,var(--accent),#0065c9);color:#fff;box-shadow:0 4px 20px rgba(7,142,232,.4)}
.btn-primary:hover{transform:translateY(-2px);box-shadow:0 8px 30px rgba(7,142,232,.6)}
.btn-secondary{background:rgba(7,142,232,.1);border:1px solid var(--accent);color:var(--accent)}
.btn-secondary:hover{background:var(--accent);color:#fff}
.points{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 34px}
.point{background:var(--card);border:1px solid rgba(8,127,208,.3);border-radius:var(--r);padding:16px;font-size:13px;transition:.2s}
.point:hover{border-color:var(--accent);transform:translateY(-2px)}
.point b{display:block;color:var(--accent);margin-bottom:6px;font-size:14px}
.point span{color:var(--muted)}
.related{margin:0 0 40px}
.related h2{font-size:18px;margin-bottom:14px}
.rel-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.rel-card{display:flex;flex-direction:column;gap:6px;background:var(--card);border:1px solid rgba(8,127,208,.3);border-radius:var(--r);padding:14px;font-size:13px;color:var(--text);transition:.2s}
.rel-card:hover{border-color:var(--accent);transform:translateY(-3px)}
.rel-name{font-weight:700;line-height:1.3}
.rel-price{color:var(--accent);font-weight:700}
footer{border-top:1px solid rgba(8,127,208,.2);padding:22px 0;text-align:center;color:var(--muted);font-size:12px}
.reveal{opacity:0;transform:translateY(16px);transition:opacity .6s ease,transform .6s ease}
.reveal.on{opacity:1;transform:none}
@media(max-width:768px){.grid{grid-template-columns:1fr}h1{font-size:22px}.points{grid-template-columns:1fr}.rel-grid{grid-template-columns:1fr 1fr}.btn{width:100%}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.reveal{opacity:1;transform:none}}
</style>
</head>
<body>
<header><div class="container header-inner">
<a class="logo" href="/"><span class="logo-icon">⚙</span><span>ПРОКАТ<br><small style="color:var(--accent);font-size:12px">ИНСТРУМЕНТА</small></span></a>
<a class="header-phone" href="tel:+79253603680">☎ 8 925 360-36-80</a>
</div></header>
<div class="container">
<div class="crumbs"><a href="/">Главная</a> → <a href="/#catalog">Каталог</a> → ${esc(t.name)}</div>
<div class="grid">
<div class="imgbox reveal"><img src="${esc(img || PH)}" data-f1="${esc(pub(t.photo_url))}" data-f2="${PH}" alt="${esc(t.name)}"></div>
<div class="reveal">
<h1>Аренда: ${esc(t.name)}</h1>
${bm ? '<div class="brand">' + esc(bm) + '</div>' : ''}
<div class="tags"><span class="tag ok">✓ В наличии</span><span class="tag">📍 Серпухов</span><span class="tag">📍 Любучаны</span>${t.completeness ? '<span class="tag amber">Комплект: ' + esc(t.completeness) + '</span>' : ''}</div>
${t.notes ? '<div class="desc">' + esc(t.notes) + '</div>' : '<div class="desc">Инструмент выдаётся исправным и очищенным. Залог возвращается при возврате в комплекте. Выдача в день обращения на двух точках.</div>'}
<div class="tariffs">
<h2>Тарифы — чем дольше срок, тем ниже цена</h2>
<div class="trow main"><span>1 сутки</span><b>${t.tariff_1_day||0} ₽</b></div>
<div class="trow"><span>от 3 суток</span><b>${t.tariff_3_day||0} ₽/сут</b></div>
<div class="trow"><span>от 7 суток</span><b>${t.tariff_7_day||0} ₽/сут</b></div>
</div>
<div class="dep">Залог: ${t.deposit||0} ₽ · паспорт обязателен</div>
<div class="cta">
<a class="btn btn-primary" href="/?book=${encodeURIComponent(t.inventory_number||'')}#catalog">Оставить заявку</a>
<a class="btn btn-secondary" href="tel:+79253603680">☎ Позвонить</a>
</div>
</div>
</div>
<div class="points">
<div class="point reveal"><b>СЕРПУХОВ</b><span>ул. Карла Маркса, д. 131 · ежедневно 8:00–20:00</span></div>
<div class="point reveal"><b>ЛЮБУЧАНЫ</b><span>г.о. Чехов, п. Любучаны · ежедневно 8:00–20:00</span></div>
</div>
${relHtml}
</div>
<footer><div class="container">Прокат инструмента · Серпухов и Чехов (Любучаны) · <a href="/policy.html">Политика конфиденциальности</a></div></footer>
<script>
document.querySelectorAll('img[data-f1]').forEach(function(img){
  img.addEventListener('error', function h(){
    var f1=img.getAttribute('data-f1'), f2=img.getAttribute('data-f2');
    if(f1 && img.src!==f1){ img.src=f1; return; }
    if(f2 && img.src!==f2){ img.src=f2; return; }
    img.removeEventListener('error',h);
  });
});
(function(){
  var els=document.querySelectorAll('.reveal');
  if(!('IntersectionObserver' in window)){ els.forEach(function(e){e.classList.add('on');}); return; }
  var io=new IntersectionObserver(function(es){ es.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('on'); io.unobserve(en.target); } }); },{threshold:.12});
  els.forEach(function(e){ io.observe(e); });
})();
</script>
</body>
</html>`;
}

async function main() {
  const rows = await listRows();
  fs.mkdirSync('img/equipment', { recursive: true });
  fs.mkdirSync('products', { recursive: true });
  const manifest = { items: {} };
  let ok = 0, fail = 0;
  for (const t of rows) {
    if (!t.inventory_number || !t.photo_url) continue;
    try {
      const buf = await grab(t.photo_url);
      const out = 'img/equipment/' + t.inventory_number + '.webp';
      await sharp(buf).resize({ width: 640, height: 480, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
      manifest.items[t.inventory_number] = '/' + out;
      ok++;
    } catch (e) { fail++; console.warn('skip', t.inventory_number, e.message); }
  }
  try {
    const b = await grab(SB + '/storage/v1/object/public/images/banner.png');
    await sharp(b).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 82 }).toFile('img/banner.webp');
    manifest.banner = '/img/banner.webp';
  } catch (e) { console.warn('banner skip', e.message); }
  fs.writeFileSync('img/manifest.json', JSON.stringify(manifest, null, 2));

  const slugs = new Map(rows.map(t => [t.id, slugFor(t)]));
  const firstWord = s => String(s||'').toLowerCase().split(/\s+/)[0];
  const keep = new Set();
  let pages = 0, newest = 0;
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n';
  rows.forEach((t, i) => {
    const slug = slugs.get(t.id);
    keep.add(slug + '.html');
    const localImg = manifest.items[t.inventory_number] || '';
    let related = rows.filter(o => o.id !== t.id && firstWord(o.name) === firstWord(t.name)).slice(0, 4);
    if (related.length < 4) {
      for (let d = 1; related.length < 4 && d < rows.length; d++) {
        const o = rows[(i + d) % rows.length];
        if (o.id !== t.id && !related.includes(o)) related.push(o);
      }
    }
    related = related.map(o => ({ name: o.name, slug: slugs.get(o.id), tariff_1_day: o.tariff_1_day }));
    fs.writeFileSync('products/' + slug + '.html', pageHtml(t, slug, localImg, related));
    pages++;
    const ts = t.updated_at ? Date.parse(t.updated_at) : 0;
    if (ts > newest) newest = ts;
    const date = ts ? new Date(ts).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
    xml += '  <url>\n    <loc>' + BASE + '/products/' + slug + '.html</loc>\n    <lastmod>' + date + '</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>' + prio(t) + '</priority>\n';
    if (localImg) xml += '    <image:image>\n      <image:loc>' + esc(BASE + localImg) + '</image:loc>\n      <image:title>' + esc(t.name) + '</image:title>\n    </image:image>\n';
    xml += '  </url>\n';
  });
  for (const f of fs.readdirSync('products')) {
    if (f.endsWith('.html') && !keep.has(f)) { fs.unlinkSync(path.join('products', f)); console.log('removed orphan', f); }
  }
  const homeDate = newest ? new Date(newest).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
  xml += '  <url>\n    <loc>' + BASE + '/</loc>\n    <lastmod>' + homeDate + '</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n';
  xml += '  <url>\n    <loc>' + BASE + '/policy.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.3</priority>\n  </url>\n</urlset>';
  fs.writeFileSync('sitemap.xml', xml);
  fs.writeFileSync('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + BASE + '/sitemap.xml\n');
  console.log('mirrored ok=' + ok + ' fail=' + fail + ' pages=' + pages);
}
main().catch(e => { console.error(e); process.exit(1); });
