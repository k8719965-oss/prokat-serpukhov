(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
if(!$('rows')||!$('out'))return;
var BASE='https://procat.tech/';
var KEY='procat-seo-batch-v2';
var DATA=[
 {s:'vibroplita-champion-pc6036f',m:'PC6036F',n:'Виброплита Champion PC6036F',on:true},
 {s:'perforator-makita-hr5210c',m:'HR 5210',n:'Перфоратор Makita HR5210C',on:true},
 {s:'benzobur-ada-grounddrill-5',m:'GroundDrill-5',n:'Бензобур ADA GroundDrill-5',on:true},
 {s:'lazer-nivelir-hilda-4d',m:'HILDA',n:'Лазерный уровень HILDA 4D',on:false},
 {s:'bolgarka-makita-9069s',m:'9069S',n:'УШМ Makita 230 мм',on:false},
 {s:'opticheskiy-nivelir-ada-ruber-32',m:'RUBER-32',n:'Нивелир ADA RUBER-32',on:false},
 {s:'rubanok-bosch-gho-6500',m:'GHO 6500',n:'Рубанок Bosch GHO 6500',on:false},
 {s:'pila-diskovaya-dewalt-dwe360ks',m:'DWE 360',n:'Пила DeWalt DWE 360 KS',on:false},
 {s:'gazoviy-pistolet-toua-gfn3490ch',m:'GFN3490',n:'Пистолет Toua GFN3490CH',on:false},
 {s:'lestnica-alyumet-dtlh',m:'DTLH',n:'Лестница Алюмет DTLH',on:false},
 {s:'mikser-zubr-mp-1600-2',m:'МР-1600',n:'Миксер ЗУБР МР-1600-2',on:false},
 {s:'trubogib-inteh-tv-1-200',m:'ТВ-1-200',n:'Трубогиб ИНтех ТВ-1-200',on:false},
 {s:'shlifmashina-dewalt-dwe6423',m:'DWE6423',n:'Шлифмашина DeWalt DWE6423',on:false},
 {s:'sklerometr-ada-schmidt-hammer',m:'Schmidt Hammer',n:'Склерометр ADA Schmidt',on:false},
 {s:'ballon-gazoviy-50l-nzga',m:'НЗГА',n:'Баллон газовый 50 л',on:false},
 {s:'prosvar-sr-160',m:'СР 160',n:'Аппарат ПРОСВАР СР 160',on:false},
 {s:'termometr-pirometr-dt-8863',m:'DT-8863',n:'Пирометр DT-8863',on:false},
 {s:'izmeritelnoe-koleso-elitech',m:'2210.000800',n:'Колесо Elitech',on:false},
 {s:'dreli-nizkooborotistaya-interskol',m:'Д-16/1050',n:'Дрель Интерскол',on:false},
 {s:'zaklepochnik-absolut-sk5000',m:'SK5000',n:'Заклёпочник SK5000',on:false}
];
var live={};
var tab=0,outputs=['','',''],names=['sitemap.xml','urls-pereobhod.txt','links-block.html'];
var hints=[
 'Замените содержимое файла sitemap.xml в репозитории этим текстом.',
 'Вставьте список в Яндекс.Вебмастер → Индексирование → Переобход страниц, по одному адресу в строке.',
 'Замените этим блоком старый блок ссылок перед закрывающим тегом body в index.html.'
];
function today(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify({on:DATA.map(function(r){return r.on;}),d:$('fDate').value,p:$('fPrio').value,i:$('fMain').checked,c:$('fCustom').value}));}catch(e){}
}
function load(){
  try{
    var raw=localStorage.getItem(KEY);if(!raw)return;
    var o=JSON.parse(raw);
    if(o&&Array.isArray(o.on)){o.on.forEach(function(v,i){if(DATA[i])DATA[i].on=!!v;});}
    if(o&&o.d)$('fDate').value=o.d;
    if(o&&o.p)$('fPrio').value=o.p;
    if(o&&typeof o.i==='boolean')$('fMain').checked=o.i;
    if(o&&typeof o.c==='string')$('fCustom').value=o.c;
  }catch(e){}
}
$('fDate').value=today();
load();

var rowsEl=$('rows');
DATA.forEach(function(r,i){
  var l=document.createElement('label');l.className='rowline';l.setAttribute('data-i',i);
  var cb=document.createElement('input');cb.type='checkbox';cb.checked=r.on;cb.setAttribute('data-i',i);
  var nm=document.createElement('span');nm.className='nm';nm.textContent=r.n;
  var sm=document.createElement('small');sm.textContent=r.s;nm.appendChild(sm);
  var dot=document.createElement('span');dot.className='dot';dot.title='статус не проверен';
  var op=document.createElement('a');op.className='open';op.href='products/'+r.s+'.html';op.target='_blank';op.rel='noopener';op.textContent='↗';op.title='Открыть страницу';
  op.addEventListener('click',function(e){e.stopPropagation();});
  l.appendChild(cb);l.appendChild(nm);l.appendChild(dot);l.appendChild(op);
  rowsEl.appendChild(l);
});
rowsEl.addEventListener('change',function(e){
  var i=+e.target.getAttribute('data-i');if(isNaN(i))return;
  DATA[i].on=e.target.checked;save();build();
});
$('fSearch').addEventListener('input',function(){
  var q=this.value.trim().toLowerCase();
  Array.prototype.forEach.call(rowsEl.children,function(l,i){
    var r=DATA[i];
    l.classList.toggle('hide',!!q&&(r.n+' '+r.s+' '+r.m).toLowerCase().indexOf(q)===-1);
  });
});
$('bAll').addEventListener('click',function(){DATA.forEach(function(r){r.on=true;});syncBoxes();save();build();});
$('bNone').addEventListener('click',function(){DATA.forEach(function(r){r.on=false;});syncBoxes();save();build();});
$('bReset').addEventListener('click',function(){
  try{localStorage.removeItem(KEY);}catch(e){}
  DATA.forEach(function(r,i){r.on=i<3;});
  $('fDate').value=today();$('fPrio').value='0.9';$('fMain').checked=true;$('fCustom').value='';
  syncBoxes();build();toast('Отметки сброшены');
});
function syncBoxes(){
  Array.prototype.forEach.call(rowsEl.querySelectorAll('input[type=checkbox]'),function(cb){
    cb.checked=DATA[+cb.getAttribute('data-i')].on;
  });
}
function setDot(i,cls,title){
  var l=rowsEl.children[i];if(!l)return;
  var d=l.querySelector('.dot');d.className='dot'+(cls?' '+cls:'');d.title=title;
}
function verify(){
  if(!window.fetch){toast('Проверка недоступна в этом браузере');return;}
  var btn=$('bVerify');btn.classList.add('busy');btn.disabled=true;
  var idx=[];DATA.forEach(function(r,i){if(r.on)idx.push(i);});
  idx.forEach(function(i){setDot(i,'checking','проверяем…');});
  Promise.all(idx.map(function(i){
    return fetch(BASE+'products/'+DATA[i].s+'.html',{method:'HEAD',cache:'no-store'})
      .then(function(res){return {i:i,ok:res.ok,st:res.status};})
      .catch(function(){return {i:i,ok:false,st:0};});
  })).then(function(rs){
    var ok=0,dead=0;
    rs.forEach(function(r){
      live[DATA[r.i].s]=r.ok;
      if(r.ok){ok++;setDot(r.i,'live','страница отвечает (200)');}
      else{dead++;setDot(r.i,'dead','нет страницы ('+(r.st||'сеть')+')');}
    });
    btn.classList.remove('busy');btn.disabled=false;
    build();
    toast('Живых: '+ok+(dead?', отсутствуют: '+dead:''));
  });
}
$('bVerify').addEventListener('click',verify);

function custom(){
  var out=[],bad=[];
  $('fCustom').value.split('\n').forEach(function(line){
    line=line.trim();if(!line)return;
    var p=line.split('|').map(function(x){return x.trim();});
    if(p.length<3||!/^[a-z0-9-]+$/.test(p[0])||!p[1]){bad.push(line);return;}
    out.push({s:p[0],m:p[1],n:p[2]||p[0]});
  });
  return {ok:out,bad:bad};
}
function active(){return DATA.filter(function(r){return r.on;}).concat(custom().ok);}
function build(){
  var list=active(),date=$('fDate').value||today(),prio=$('fPrio').value,inc=$('fMain').checked;
  var sm='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  sm+='  <url>\n    <loc>'+BASE+'</loc>\n    <lastmod>'+date+'</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n';
  list.forEach(function(r){
    sm+='  <url>\n    <loc>'+BASE+'products/'+r.s+'.html</loc>\n    <lastmod>'+date+'</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>'+prio+'</priority>\n  </url>\n';
  });
  sm+='  <url>\n    <loc>'+BASE+'policy.html</loc>\n    <lastmod>'+date+'</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.3</priority>\n  </url>\n</urlset>';
  var urls=list.map(function(r){return BASE+'products/'+r.s+'.html';});
  if(inc){urls.unshift(BASE+'sitemap.xml');urls.unshift(BASE);}
  var map=list.map(function(r){return "    {m:'"+r.m.replace(/'/g,"\\'")+"',h:'products/"+r.s+".html',t:'Подробнее: тарифы и заявка →'}";}).join(',\n');
  var CMT='<'+'!-- Ссылки «Подробнее» на страницы товаров (добавлено для SEO) --'+'>';
  var OPEN='<'+'script>';
  var CLOSE='<'+'/script>';
  var js="(function(){\n  var MAP=[\n"+map+"\n  ];\n  function add(){\n    var nodes=document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,div,span,strong,b');\n    for(var i=0;i<nodes.length;i++){\n      var el=nodes[i];\n      if(el.children.length>0) continue;\n      if(el.closest('a')) continue;\n      var txt=(el.textContent||'').trim();\n      if(!txt||txt.length>120) continue;\n      for(var j=0;j<MAP.length;j++){\n        if(txt.indexOf(MAP[j].m)===-1) continue;\n        var nx=el.nextElementSibling;\n        if(nx&&nx.getAttribute&&nx.getAttribute('data-morelink')) continue;\n        var a=document.createElement('a');\n        a.href=MAP[j].h;\n        a.setAttribute('data-morelink','1');\n        a.textContent=MAP[j].t;\n        a.style.cssText='display:inline-block;margin:8px 0 2px;font-size:13px;font-weight:700;color:#d97a00;text-decoration:none;border-bottom:2px solid #ff9500;line-height:1.4;';\n        el.insertAdjacentElement('afterend',a);\n      }\n    }\n  }\n  var t=null;\n  function queue(){ clearTimeout(t); t=setTimeout(add,300); }\n  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',queue); else queue();\n  if('MutationObserver' in window){\n    new MutationObserver(function(ms){\n      for(var i=0;i<ms.length;i++){ if(ms[i].addedNodes.length){ queue(); return; } }\n    }).observe(document.body,{childList:true,subtree:true});\n  }\n})();";
  var block=CMT+'\n'+OPEN+'\n'+js+'\n'+CLOSE;
  outputs=[sm,urls.join('\n'),block];
  var c=custom(),total=urls.length,left=150-total;
  var liveN=list.filter(function(r){return live[r.s]===true;}).length;
  var deadN=list.filter(function(r){return live[r.s]===false;}).length;
  $('stats').innerHTML='<span>Товаров<b>'+list.length+'</b></span><span class="g">Живых<b>'+liveN+'</b></span><span>Переобход<b>'+total+'</b></span>'+
    (deadN?'<span class="warn">красных (нет на сайте): '+deadN+' — не включайте их в sitemap</span>':'')+
    (left<0?'<span class="warn">превышен дневной лимит 150!</span>':'')+
    (c.bad.length?'<span class="warn">не разобрано строк: '+c.bad.length+'</span>':'');
  var done=DATA.filter(function(r){return r.on;}).length;
  $('pFill').style.width=(done/DATA.length*100)+'%';
  $('pTxt').textContent=done+' / '+DATA.length;
  $('c0').textContent=list.length+2;
  $('c1').textContent=total;
  $('c2').textContent=list.length;
  render();
}
function render(){
  $('out').textContent=outputs[tab];
  $('hint').textContent=hints[tab];
  Array.prototype.forEach.call(document.querySelectorAll('.tab'),function(t){t.classList.toggle('on',+t.getAttribute('data-t')===tab);});
}
document.querySelector('.tabs').addEventListener('click',function(e){
  var t=e.target.closest('.tab');if(!t)return;tab=+t.getAttribute('data-t');render();
});
['fDate','fPrio','fMain','fCustom'].forEach(function(id){
  $(id).addEventListener('input',function(){save();build();});
  $(id).addEventListener('change',function(){save();build();});
});
var tt=null;
function toast(m){var el=$('toast');el.textContent=m;el.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){el.classList.remove('show');},2100);}
function copy(txt){
  function ok(){toast('Скопировано ✓');}
  function fb(){var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');ok();}catch(e){toast('Не удалось скопировать');}document.body.removeChild(ta);}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(ok,fb);}else fb();
}
$('bCopy').addEventListener('click',function(){copy(outputs[tab]);});
$('bDown').addEventListener('click',function(){
  var blob=new Blob([outputs[tab]],{type:'text/plain;charset=utf-8'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=names[tab];
  document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(function(){URL.revokeObjectURL(a.href);},500);
  toast('Файл скачан ✓');
});
build();
verify();
})();
