const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const SB = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_KEY;
const PUB_KEY = 'sb_publishable_zqAMRBmuYbOAtupgert51g_X36sXAqf';
const BASE = 'https://procat.tech';

const TR = {а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
const toSlug = s => String(s||'').toLowerCase().replace(/[а-яё]/g, c => TR[c]||c).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').substring(0,70);
const norm = s => String(s||'').toLowerCase().replace(/\s+/g,'');
const esc = s => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const enc = u => encodeURI(String(u||''));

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
const PH = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='400'><rect fill='%23061f32' width='600' height='400'/><text fill='%239bb8cd' font-family='Arial' font-size='20' x='50%' y='50%' text-anchor='middle' dy='.3em'>Нет фото</text></svg>";

const FAVICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#020a12"/><circle cx="32" cy="32" r="16" fill="none" stroke="#078ee8" stroke-width="5"/><g stroke="#078ee8" stroke-width="6" stroke-linecap="round"><path d="M32 7v7M32 50v7M7 32h7M50 32h7M14 14l5 5M45 45l5 5M50 14l-5 5M19 45l-5 5"/></g><circle cx="32" cy="32" r="6" fill="#078ee8"/></svg>';

const METRIKA = `<!-- Yandex.Metrika counter -->
<script type="text/javascript">
(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,'script','https://mc.yandex.ru/metrika/tag.js?id=113257365','ym');
ym(113257365,'init',{ssr:true,webvisor:true,clickmap:true,ecommerce:"dataLayer",referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});
</script>
<noscript><div><img src="https://mc.yandex.ru/watch/113257365" style="position:absolute;left:-9999px;" alt="" /></div></noscript>
<!-- /Yandex.Metrika counter -->`;

const HEAD_EXTRA = '<link rel="icon" type="image/svg+xml" href="/favicon.svg">\n' + METRIKA;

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
    related.map(r => '<a class="rel-card" href="/products/' + enc(r.slug) + '.html"><span class="rel-name">' + esc(r.name) + '</span><span class="rel-price">от ' + (r.tariff_1_day||0) + ' ₽/сут</span></a>').join('') +
    '</div></div>' : '';
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${esc(abs)}">
<meta property="og:type" content="product">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(abs)}">
${img && !img.startsWith('data:') ? '<meta property="og:image" content="' + esc(BASE + img) + '">' : ''}
<meta property="og:locale" content="ru_RU">
${HEAD_EXTRA}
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
.nav{display:flex;gap:14px;flex-wrap:wrap}.nav a{color:var(--muted);font-size:13px;font-weight:600;transition:.2s;white-space:nowrap}.nav a:hover{color:var(--accent)}
.header-phone{background:rgba(7,142,232,.15);border:1px solid var(--accent);padding:8px 14px;border-radius:8px;font-weight:700;font-size:14px;white-space:nowrap;transition:.2s}
.header-phone:hover{background:var(--accent);color:#fff}
.crumbs{color:var(--muted);font-size:13px;margin:22px 0 18px}
.crumbs a{color:var(--muted)}.crumbs a:hover{color:var(--accent)}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:start;padding-bottom:34px}
.imgbox{background:linear-gradient(145deg,#061f32,#020e17);border:1px solid var(--line);border-radius:var(--r);padding:18px;display:flex;align-items:center;justify-content:center;aspect-ratio:3/2;overflow:hidden;font-size:0}
.imgbox img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;transition:transform .5s}
.imgbox:hover img{transform:scale(1.04)}
.imgbox span{font-size:15px}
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
.book{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:22px;margin:0 0 34px}
.book h2{font-size:20px;margin-bottom:6px}
.book .sub{color:var(--muted);font-size:13px;margin-bottom:16px}
.ptabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.ptab{background:rgba(7,142,232,.1);border:1px solid rgba(8,127,208,.4);color:var(--accent);padding:8px 16px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;transition:.2s}
.ptab:hover{border-color:var(--accent)}
.ptab.active{background:var(--accent);color:#fff}
.fgroup{margin-bottom:12px}
.fgroup label{display:block;font-size:12px;color:var(--muted);margin-bottom:4px}
.fgroup input,.fgroup textarea,.fgroup select{width:100%;background:rgba(0,0,0,.3);border:1px solid var(--line);border-radius:8px;padding:10px;color:var(--text);font-size:13px}
.fgroup input:focus,.fgroup textarea:focus,.fgroup select:focus{outline:none;border-color:var(--accent)}
.fgroup select{cursor:pointer}
.fgroup select option{background:#061c2c;color:var(--text)}
.fgroup input[type="date"]::-webkit-calendar-picker-indicator{filter:invert(1) brightness(1.5);cursor:pointer}
.frow{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.phone-wrap{position:relative;display:flex;align-items:center}
.phone-prefix{position:absolute;left:12px;color:var(--text);font-size:13px;font-weight:600;pointer-events:none}
.phone-wrap input{padding-left:38px !important}
.agree{display:flex;gap:8px;align-items:flex-start;cursor:pointer;font-size:12px;color:var(--muted);line-height:1.4;margin:14px 0}
.agree input{margin-top:3px;width:16px;height:16px;flex-shrink:0;cursor:pointer;accent-color:var(--accent)}
.agree a{color:var(--accent);text-decoration:underline}
.book-ok{text-align:center;padding:16px}
.book-ok h3{color:var(--ok);margin-bottom:8px}
.book-ok p{color:var(--muted);font-size:13px;margin-bottom:6px}
.related{margin:0 0 40px}
.related h2{font-size:18px;margin-bottom:14px}
.rel-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.rel-card{display:flex;flex-direction:column;gap:6px;background:var(--card);border:1px solid rgba(8,127,208,.3);border-radius:var(--r);padding:14px;font-size:13px;color:var(--text);transition:.2s}
.rel-card:hover{border-color:var(--accent);transform:translateY(-3px)}
.rel-name{font-weight:700;line-height:1.3}
.rel-price{color:var(--accent);font-weight:700}
footer{border-top:1px solid rgba(8,127,208,.2);padding:22px 0;text-align:center;color:var(--muted);font-size:12px}
footer a{color:var(--muted)}footer a:hover{color:var(--accent)}
.reveal{opacity:0;transform:translateY(16px);transition:opacity .6s ease,transform .6s ease}
.reveal.on{opacity:1;transform:none}
@media(max-width:768px){.grid{grid-template-columns:1fr}h1{font-size:22px}.points{grid-template-columns:1fr}.rel-grid{grid-template-columns:1fr 1fr}.frow{grid-template-columns:1fr}.btn{width:100%}.nav{justify-content:center}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.reveal{opacity:1;transform:none}}
</style>
</head>
<body>
<header><div class="container header-inner">
<a class="logo" href="/"><span class="logo-icon">⚙</span><span>ПРОКАТ<br><small style="color:var(--accent);font-size:12px">ИНСТРУМЕНТА</small></span></a>
<nav class="nav"><a href="/#catalog">Каталог</a><a href="/price.html">Прайс-лист</a><a href="/#conditions">Условия</a><a href="/#how">Как арендовать</a><a href="/#contacts">Контакты</a></nav>
<a class="header-phone" href="tel:+79253603680">☎ 8 925 360-36-80</a>
</div></header>
<div class="container">
<div class="crumbs"><a href="/">Главная</a> → <a href="/#catalog">Каталог</a> → ${esc(t.name)}</div>
<div class="grid">
<div class="imgbox reveal"><img src="${esc(img || PH)}" data-f1="${esc(pub(t.photo_url))}" data-f2="${esc(PH)}" alt="${esc(t.name)}"></div>
<div class="reveal">
<h1>Аренда: ${esc(t.name)}</h1>
${bm ? '<div class="brand">' + esc(bm) + '</div>' : ''}
<div class="tags"><span class="tag ok">✓ В наличии</span><span class="tag">📍 Серпухов</span><span class="tag">📍 Любучаны</span>${t.completeness ? '<span class="tag amber">Комплект: ' + esc(t.completeness) + '</span>' : ''}</div>
${t.notes ? '<div class="desc">' + esc(t.notes) + '</div>' : '<div class="desc">Инструмент выдаётся исправным и очищенным. Залог возвращается при возврате в комплекте. Выдача в день обращения на двух точках.</div>'}
<div class="tariffs">
<h2>Тарифы — чем дольше срок, тем ниже цена</h2>
<div class="trow main"><span>1 сутки</span><b id="p1">${t.tariff_1_day||0} ₽</b></div>
<div class="trow"><span>от 3 суток</span><b id="p3">${t.tariff_3_day||0} ₽/сут</b></div>
<div class="trow"><span>от 7 суток</span><b id="p7">${t.tariff_7_day||0} ₽/сут</b></div>
</div>
<div class="dep" id="dep">Залог: ${t.deposit||0} ₽ · паспорт обязателен</div>
<div class="cta">
<a class="btn btn-primary" href="#book">Оставить заявку</a>
<a class="btn btn-secondary" href="tel:+79253603680">☎ Позвонить</a>
</div>
</div>
</div>

<section id="book" class="book reveal">
<h2>Забронировать этот инструмент</h2>
<p class="sub">${esc(t.name)} · залог <span id="subDep">${t.deposit||0}</span> ₽ · подтвердим наличие по телефону</p>
<div class="ptabs" id="ptabs"></div>
<form id="bookForm">
<input type="hidden" id="fId" value="${esc(t.id)}">
<input type="hidden" id="fName" value="${esc(t.name)}">
<div class="fgroup"><label>Пункт выдачи</label><select id="fWh" required></select></div>
<div class="frow">
<div class="fgroup"><label>Дата начала</label><input type="date" id="fStart" required></div>
<div class="fgroup"><label>Дата возврата</label><input type="date" id="fEnd" required></div>
</div>
<div class="fgroup"><label>Ваше имя</label><input type="text" id="fCustomer" placeholder="Иван Иванов" required></div>
<div class="fgroup"><label>Телефон</label><div class="phone-wrap"><span class="phone-prefix">+7</span><input type="tel" id="fPhone" placeholder="(999) 000-00-00" maxlength="15" required></div></div>
<div class="fgroup"><label>Комментарий</label><textarea id="fComment" rows="2" placeholder="Дополнительные пожелания..."></textarea></div>
<label class="agree"><input type="checkbox" id="fAgree" required><span>Я даю согласие на <a href="/policy.html" target="_blank">обработку персональных данных</a> в соответствии с Политикой конфиденциальности</span></label>
<button type="submit" class="btn btn-primary" id="fSubmit" style="width:100%">Отправить заявку</button>
</form>
<div class="book-ok" id="bookOk" hidden>
<h3>✓ Заявка отправлена!</h3>
<p id="okPoint" style="color:var(--accent);font-weight:600"></p>
<p>Мы свяжемся с вами для подтверждения наличия.</p>
</div>
</section>

<div class="points">
<div class="point reveal"><b>СЕРПУХОВ</b><span>ул. Карла Маркса, д. 131 · ежедневно 8:00–20:00</span></div>
<div class="point reveal"><b>ЛЮБУЧАНЫ</b><span>г.о. Чехов, п. Любучаны · ежедневно 8:00–20:00</span></div>
</div>
${relHtml}
</div>
<footer><div class="container">Прокат инструмента · Серпухов и Чехов (Любучаны) · <a href="/price.html">Прайс-лист</a> · <a href="/policy.html">Политика конфиденциальности</a> · <a href="tel:+79253603680">8 925 360-36-80</a></div></footer>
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
(function(){
  var ID='${t.id}', SB='${SB}', K='${PUB_KEY}';
  function set(id, txt){ var e=document.getElementById(id); if(e) e.textContent=txt; }
  fetch(SB+'/rest/v1/equipment?id=eq.'+ID+'&select=tariff_1_day,tariff_3_day,tariff_7_day,deposit,is_active',{headers:{apikey:K,Authorization:'Bearer '+K},cache:'no-store'})
    .then(function(r){return r.ok?r.json():null;})
    .then(function(d){
      if(!d||!d[0]) return; var t=d[0];
      set('p1',(t.tariff_1_day||0)+' ₽');
      set('p3',(t.tariff_3_day||0)+' ₽/сут');
      set('p7',(t.tariff_7_day||0)+' ₽/сут');
      set('dep','Залог: '+(t.deposit||0)+' ₽ · паспорт обязателен');
      set('subDep',String(t.deposit||0));
      var ld=document.querySelector('script[type="application/ld+json"]');
      if(ld){ try{ var o=JSON.parse(ld.textContent); if(o&&o.offers){ o.offers.price=t.tariff_1_day||0; ld.textContent=JSON.stringify(o); } }catch(e){} }
    })
    .catch(function(){});
})();
(function(){
  var SB='${SB}', KEY='${PUB_KEY}';
  var whs=[], byId={};
  var sel=document.getElementById('fWh'), tabs=document.getElementById('ptabs');
  function nameByKey(k){ for(var i=0;i<whs.length;i++) if(whs[i].key===k) return whs[i].name; if(String(k).indexOf('name:')===0) return String(k).slice(5); return 'Серпухов'; }
  function renderTabs(){
    tabs.innerHTML = whs.map(function(w){
      return '<button type="button" class="ptab'+(sel.value===w.key?' active':'')+'" data-key="'+w.key+'">📍 '+w.name+'</button>';
    }).join('');
  }
  function fill(){
    sel.innerHTML = whs.map(function(w){ return '<option value="'+w.key+'">'+w.name+'</option>'; }).join('');
    renderTabs();
  }
  tabs.addEventListener('click', function(e){
    var b=e.target.closest('.ptab'); if(!b) return;
    sel.value=b.getAttribute('data-key'); renderTabs();
  });
  sel.addEventListener('change', renderTabs);
  fetch(SB+'/rest/v1/warehouses?select=id,name&is_active=eq.true&order=created_at.asc',{headers:{apikey:KEY,Authorization:'Bearer '+KEY},cache:'no-store'})
    .then(function(r){return r.ok?r.json():[];})
    .then(function(d){
      whs=(d&&d.length)?d:[{id:null,name:'Серпухов'},{id:null,name:'Любучаны'}];
      whs.forEach(function(w){ w.key=w.id||('name:'+w.name); if(w.id) byId[w.id]=w; });
      fill();
    })
    .catch(function(){ whs=[{id:null,name:'Серпухов'},{id:null,name:'Любучаны'}]; whs.forEach(function(w){w.key='name:'+w.name;}); fill(); });
  var today=new Date().toISOString().split('T')[0];
  var fs=document.getElementById('fStart'), fe=document.getElementById('fEnd');
  fs.min=today; fe.min=today;
  fs.addEventListener('change',function(){ fe.min=this.value; if(fe.value && fe.value<this.value) fe.value=this.value; });
  var ph=document.getElementById('fPhone');
  ph.addEventListener('input',function(e){
    var d=e.target.value.replace(/\\D/g,'');
    if(d.startsWith('7')||d.startsWith('8')) d=d.substring(1);
    d=d.substring(0,10);
    var f='';
    if(d.length>0) f='('+d.substring(0,3);
    if(d.length>=3) f+=') '+d.substring(3,6);
    if(d.length>=6) f+='-'+d.substring(6,8);
    if(d.length>=8) f+='-'+d.substring(8,10);
    e.target.value=f;
  });
  document.getElementById('bookForm').addEventListener('submit', function(e){
    e.preventDefault();
    if(!document.getElementById('fAgree').checked){ alert('Необходимо согласие на обработку персональных данных.'); return; }
    var btn=document.getElementById('fSubmit'); var orig=btn.textContent;
    btn.textContent='Отправка...'; btn.disabled=true;
    var digits=ph.value.replace(/\\D/g,'');
    var whKey=sel.value;
    var comment=document.getElementById('fComment').value.trim();
    var payload={ equipment_id:document.getElementById('fId').value, equipment_name:document.getElementById('fName').value,
      rental_start:fs.value, rental_end:fe.value, customer_name:document.getElementById('fCustomer').value.trim(),
      phone:'+7'+digits, comment:comment, status:'new' };
    if(byId[whKey]) payload.warehouse_id=whKey;
    else payload.comment=(comment?comment+'\\n':'')+'Пункт выдачи: '+nameByKey(whKey);
    fetch(SB+'/rest/v1/site_requests',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(payload)})
      .then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status);
        document.getElementById('okPoint').textContent='Точка выдачи: '+nameByKey(whKey);
        document.getElementById('bookForm').hidden=true;
        document.getElementById('bookOk').hidden=false;
      })
      .catch(function(){ alert('Не удалось отправить. Позвоните: 8 925 360-36-80'); })
      .finally(function(){ btn.textContent=orig; btn.disabled=false; });
  });
})();
</script>
</body>
</html>`;
}

function notFoundHtml() {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Страница не найдена — Прокат инструмента Серпухов и Чехов | 8 925 360-36-80</title>
<meta name="robots" content="noindex, follow">
${HEAD_EXTRA}
<style>
:root{--bg:#020a12;--card:#061c2c;--text:#f5f9ff;--muted:#9bb8cd;--line:#07578d;--accent:#078ee8;--r:12px}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;scrollbar-color:#07578d #041522;scrollbar-width:thin}
::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-track{background:#041522}::-webkit-scrollbar-thumb{background:#07578d;border-radius:6px;border:2px solid #041522}::-webkit-scrollbar-thumb:hover{background:#078ee8}
body{background:radial-gradient(circle at 50% 0,#0a3657 0,#041522 35%,#020a12 75%);color:var(--text);font:15px/1.5 Arial,sans-serif;min-height:100vh}
a{color:var(--accent);text-decoration:none}
.container{max-width:1000px;margin:0 auto;padding:0 15px}
header{position:sticky;top:0;z-index:50;background:rgba(2,10,18,.98);backdrop-filter:blur(10px);border-bottom:1px solid rgba(8,127,208,.3);padding:12px 0}
.header-inner{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:16px;color:var(--text)}
.logo-icon{width:32px;height:32px;border:2px solid var(--accent);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px}
.nav{display:flex;gap:14px;flex-wrap:wrap}.nav a{color:var(--muted);font-size:13px;font-weight:600}.nav a:hover{color:var(--accent)}
.header-phone{background:rgba(7,142,232,.15);border:1px solid var(--accent);padding:8px 14px;border-radius:8px;font-weight:700;font-size:14px;white-space:nowrap}
.wrap{padding:46px 0 30px;text-align:center}
.code{font-size:88px;font-weight:900;line-height:1;background:linear-gradient(90deg,#fff,#9bb8cd);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
h1{font-size:24px;font-weight:800;margin:10px 0 8px}
.sub{color:var(--muted);font-size:14px;margin-bottom:24px}
.search{max-width:520px;margin:0 auto 26px}
.search input{width:100%;background:rgba(0,0,0,.3);border:1px solid var(--line);border-radius:10px;padding:13px 16px;color:var(--text);font-size:14px}
.search input:focus{outline:none;border-color:var(--accent)}
.res{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;text-align:left;margin-bottom:26px}
.card{background:linear-gradient(145deg,#061f32,#020e17);border:1px solid var(--line);border-radius:var(--r);padding:14px;transition:.2s;color:var(--text);display:flex;flex-direction:column;gap:6px}
.card:hover{border-color:var(--accent);transform:translateY(-3px)}
.card b{font-size:14px;line-height:1.3}
.card span{color:var(--accent);font-weight:700;font-size:13px}
.card em{color:var(--muted);font-style:normal;font-size:12px}
.cta{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-bottom:34px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 24px;border-radius:10px;font-weight:700;font-size:14px;transition:.2s}
.btn-primary{background:linear-gradient(135deg,var(--accent),#0065c9);color:#fff}
.btn-secondary{background:rgba(7,142,232,.1);border:1px solid var(--accent);color:var(--accent)}
.hint{color:var(--muted);font-size:12px;margin-bottom:8px}
footer{border-top:1px solid rgba(8,127,208,.2);padding:22px 0;text-align:center;color:var(--muted);font-size:12px}
footer a{color:var(--muted)}footer a:hover{color:var(--accent)}
@media(max-width:768px){.res{grid-template-columns:1fr}.code{font-size:64px}.nav{justify-content:center}.btn{width:100%}}
</style>
</head>
<body>
<header><div class="container header-inner">
<a class="logo" href="/"><span class="logo-icon">⚙</span><span>ПРОКАТ<br><small style="color:var(--accent);font-size:12px">ИНСТРУМЕНТА</small></span></a>
<nav class="nav"><a href="/#catalog">Каталог</a><a href="/price.html">Прайс-лист</a><a href="/#conditions">Условия</a><a href="/#contacts">Контакты</a></nav>
<a class="header-phone" href="tel:+79253603680">☎ 8 925 360-36-80</a>
</div></header>
<div class="container wrap">
<div class="code">404</div>
<h1>Такой страницы нет — но инструмент есть</h1>
<p class="sub">Возможно, адрес изменился. Найдите нужную позицию поиском или вернитесь в каталог.</p>
<div class="search"><input id="q" type="search" placeholder="Например: перфоратор, нивелир, виброплита…" autocomplete="off"></div>
<p class="hint" id="hint">Популярные позиции:</p>
<div class="res" id="res"></div>
<div class="cta">
<a class="btn btn-primary" href="/#catalog">Открыть каталог</a>
<a class="btn btn-secondary" href="tel:+79253603680">☎ 8 925 360-36-80</a>
</div>
</div>
<footer><div class="container">Прокат инструмента · Серпухов, ул. Карла Маркса, 131 · Чехов, п. Любучаны · <a href="/policy.html">Политика конфиденциальности</a></div></footer>
<script>
(function(){
  var SB='${SB}', KEY='${PUB_KEY}';
  var TR={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
  function toSlug(s){return String(s||'').toLowerCase().replace(/[а-яё]/g,function(c){return TR[c]||c;}).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').substring(0,70);}
  function norm(s){return String(s||'').toLowerCase().replace(/\\s+/g,'');}
  var LEGACY=${JSON.stringify(LEGACY)};
  function slugFor(t){var hay=norm((t.name||'')+' '+(t.brand||'')+' '+(t.model||''));for(var i=0;i<LEGACY.length;i++){if(hay.indexOf(norm(LEGACY[i][0]))!==-1)return LEGACY[i][1];}return toSlug((t.name||'')+' '+(t.model||''))+'-'+String(t.inventory_number||'').toLowerCase();}
  var rows=[], res=document.getElementById('res'), q=document.getElementById('q'), hint=document.getElementById('hint');
  function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function render(list){
    if(!list.length){ res.innerHTML='<div class="hint" style="grid-column:1/-1;text-align:center">Ничего не нашлось. Позвоните: <a href="tel:+79253603680">8 925 360-36-80</a></div>'; return; }
    res.innerHTML=list.slice(0,9).map(function(t){
      return '<a class="card" href="/products/'+encodeURI(slugFor(t))+'.html"><b>'+esc(t.name)+'</b><em>'+esc([t.brand,t.model].filter(Boolean).join(' · '))+'</em><span>от '+(t.tariff_1_day||0)+' ₽/сут</span></a>';
    }).join('');
  }
  fetch(SB+'/rest/v1/equipment?select=id,inventory_number,name,brand,model,tariff_1_day&is_active=eq.true&order=name.asc',{headers:{apikey:KEY,Authorization:'Bearer '+KEY},cache:'no-store'})
    .then(function(r){return r.ok?r.json():[];})
    .then(function(data){
      rows=data||[];
      var p=decodeURIComponent(location.pathname).replace(/^\\/+|\\/+$/g,'').replace(/\\.html$/,'');
      var target=null;
      rows.forEach(function(t){ var s=slugFor(t); if(p==='products/'+s) target='/products/'+encodeURI(s)+'.html'; });
      if(!target){ rows.forEach(function(t){ var b=toSlug((t.name||'')+' '+(t.model||'')); if(p==='products/'+b) target='/products/'+encodeURI(slugFor(t))+'.html'; }); }
      if(target && decodeURIComponent(target)!==decodeURIComponent(location.pathname)){ location.replace(target); return; }
      render(rows);
    })
    .catch(function(){ render([]); });
  q.addEventListener('input',function(){
    var v=norm(q.value);
    hint.textContent = v ? 'Результаты поиска:' : 'Популярные позиции:';
    if(!v){ render(rows); return; }
    render(rows.filter(function(t){ return norm((t.name||'')+' '+(t.brand||'')+' '+(t.model||'')).indexOf(v)!==-1; }));
  });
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
  const today = new Date().toISOString().split('T')[0];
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
    const date = ts ? new Date(ts).toISOString().split('T')[0] : today;
    xml += '  <url>\n    <loc>' + esc(enc(BASE + '/products/' + slug + '.html')) + '</loc>\n    <lastmod>' + date + '</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>' + prio(t) + '</priority>\n';
    if (localImg) xml += '    <image:image>\n      <image:loc>' + esc(enc(BASE + localImg)) + '</image:loc>\n      <image:title>' + esc(t.name) + '</image:title>\n    </image:image>\n';
    xml += '  </url>\n';
  });
  for (const f of fs.readdirSync('products')) {
    if (f.endsWith('.html') && !keep.has(f)) { fs.unlinkSync(path.join('products', f)); console.log('removed orphan', f); }
  }
  xml += '  <url>\n    <loc>' + BASE + '/</loc>\n    <lastmod>' + today + '</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n';
  if (manifest.banner) xml += '    <image:image>\n      <image:loc>' + esc(enc(BASE + manifest.banner)) + '</image:loc>\n      <image:title>Прокат инструмента — Серпухов и Чехов (Любучаны)</image:title>\n    </image:image>\n';
  xml += '  </url>\n';
  xml += '  <url>\n    <loc>' + BASE + '/price.html</loc>\n    <lastmod>' + today + '</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n  </url>\n';
  xml += '  <url>\n    <loc>' + BASE + '/policy.html</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.3</priority>\n  </url>\n</urlset>';
  fs.writeFileSync('sitemap.xml', xml);
  fs.writeFileSync('robots.txt', 'User-agent: *\nAllow: /\nDisallow: /crm.html\nDisallow: /sync.html\n\nSitemap: ' + BASE + '/sitemap.xml\n');
  fs.writeFileSync('favicon.svg', FAVICON_SVG);
  fs.writeFileSync('404.html', notFoundHtml());
  if (fs.existsSync('index.html')) {
    const src = fs.readFileSync('index.html', 'utf8');
    const marker = '<link rel="icon" href="data:,">';
    if (src.includes(marker)) {
      fs.writeFileSync('index.html', src.replace(marker, '<link rel="icon" type="image/svg+xml" href="/favicon.svg">'));
      console.log('index.html favicon patched');
    }
  }
  console.log('mirrored ok=' + ok + ' fail=' + fail + ' pages=' + pages + ' extras=404,favicon,booking-forms,live-prices,price-in-sitemap,encoded-urls');
}
main().catch(e => { console.error(e); process.exit(1); });
