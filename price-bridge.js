/* price-bridge v3: DOM-карточки CRM + localStorage + хук сохранения -> Supabase. */
(function(){
  if(window.__priceBridgeLoaded) return;
  window.__priceBridgeLoaded = true;
  var SB='https://jrecuhhlclxnlqqeoibe.supabase.co';
  var PUB='sb_publishable_zqAMRBmuYbOAtupgert51g_X36sXAqf';
  var badge=document.createElement('div');
  badge.style.cssText='position:fixed;left:12px;bottom:12px;z-index:99999;background:#0a2136;color:#2fd47f;border:1px solid #2fd47f;border-radius:10px;padding:8px 12px;font:12px Consolas,monospace;box-shadow:0 8px 24px rgba(0,0,0,.5)';
  badge.textContent='price-bridge v3: active';
  document.body.appendChild(badge);
  function say(m,c){ badge.textContent='price-bridge: '+m; badge.style.color=c||'#2fd47f'; badge.style.borderColor=c||'#2fd47f'; console.log('[price-bridge] '+m); }
  function token(){
    for(var k in localStorage){
      if(k.indexOf('sb-')!==0)continue;
      try{var o=JSON.parse(localStorage.getItem(k));
        if(o&&o.access_token)return o.access_token;
        if(o&&o.currentSession&&o.currentSession.access_token)return o.currentSession.access_token;
      }catch(e){}
    }
    return null;
  }
  function n(s){ if(s==null)return null; var v=Number(String(s).replace(/\s/g,'').replace(',','.')); return isFinite(v)?v:null; }
  function fromDOM(){
    var best={};
    var nodes=document.querySelectorAll('div,article,li,section');
    for(var i=0;i<nodes.length;i++){
      var txt=nodes[i].textContent||'';
      if(txt.length>900||txt.length<40)continue;
      var m=txt.match(/ИНВ-\d+/); if(!m)continue;
      if(txt.indexOf('₽')===-1)continue;
      var inv=m[0];
      if(!best[inv]||txt.length<best[inv].len)best[inv]={len:txt.length,txt:txt};
    }
    var out={};
    Object.keys(best).forEach(function(inv){
      var t=best[inv].txt;
      var p1=t.match(/([\d\s]+)\s*₽\s*\/\s*сут/);
      var dep=t.match(/залог\s*([\d\s]+)\s*₽/i);
      var p3=t.match(/3\s*сут:\s*([\d.,\s]+?)\s*₽/);
      var p7=t.match(/7\s*сут:\s*([\d.,\s]+?)\s*₽/);
      var t1=p1?n(p1[1]):null; if(t1==null)return;
      out[inv]={t1:t1,t3:p3?n(p3[1]):t1,t7:p7?n(p7[1]):t1,dep:dep?n(dep[1]):0};
    });
    return out;
  }
  function fromLS(){
    var out={};
    for(var k in localStorage){
      var raw=localStorage.getItem(k);if(!raw||raw.length<20)continue;
      var d;try{d=JSON.parse(raw);}catch(e){continue;}
      var arr=Array.isArray(d)?d:(d&&Array.isArray(d.items)?d.items:(d&&Array.isArray(d.equipment)?d.equipment:(d&&Array.isArray(d.tools)?d.tools:null)));
      if(!arr)continue;
      arr.forEach(function(it){
        if(!it||typeof it!=='object')return;
        var inv=it.inventory_number||it.inv||it.code;if(!inv)return;
        var t1=n(it.tariff_1_day!=null?it.tariff_1_day:(it.price_1_day!=null?it.price_1_day:it.day1));
        if(t1==null)return;
        out[String(inv).toUpperCase()]={t1:t1,t3:n(it.tariff_3_day)||t1,t7:n(it.tariff_7_day)||t1,dep:n(it.deposit)||0};
      });
    }
    return out;
  }
  async function push(){
    var tk=token(); if(!tk){ say('нет сессии','#ffb020'); return 0; }
    var loc=fromDOM(); var ls=fromLS();
    Object.keys(ls).forEach(function(k){ if(!loc[k])loc[k]=ls[k]; });
    window.__crmScan=loc;
    if(!Object.keys(loc).length){ say('карточек не найдено','#ffb020'); return 0; }
    var r=await fetch(SB+'/rest/v1/equipment?select=id,inventory_number,tariff_1_day,tariff_3_day,tariff_7_day,deposit',{headers:{apikey:PUB,Authorization:'Bearer '+tk},cache:'no-store'});
    if(!r.ok){ say('чтение базы '+r.status,'#ff5468'); return 0; }
    var rows=await r.json(),cnt=0;
    for(var i=0;i<rows.length;i++){
      var row=rows[i];var L=loc[String(row.inventory_number||'').toUpperCase()];if(!L)continue;
      var ch={};
      if(Number(row.tariff_1_day)!==L.t1)ch.tariff_1_day=L.t1;
      if(Number(row.tariff_3_day)!==L.t3)ch.tariff_3_day=L.t3;
      if(Number(row.tariff_7_day)!==L.t7)ch.tariff_7_day=L.t7;
      if(Number(row.deposit)!==L.dep)ch.deposit=L.dep;
      if(!Object.keys(ch).length)continue;
      var pr=await fetch(SB+'/rest/v1/equipment?id=eq.'+row.id,{method:'PATCH',headers:{apikey:PUB,Authorization:'Bearer '+tk,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(ch)});
      if(pr.ok){cnt++;say('в облако '+row.inventory_number+' '+JSON.stringify(ch));}
      else say('PATCH '+row.inventory_number+' '+pr.status,'#ff5468');
    }
    if(!cnt)say('расхождений нет ('+Object.keys(loc).length+' карточек)');
    return cnt;
  }
  window.__pushPrices=push;
  document.addEventListener('click',function(e){
    var b=e.target.closest('button');
    if(b&&/сохранить/i.test(b.textContent||''))setTimeout(push,900);
  },true);
  var _set=localStorage.setItem.bind(localStorage);
  localStorage.setItem=function(k,v){ _set(k,v); if(k.indexOf('prokat')===0||k.indexOf('sb-')===0){ clearTimeout(window.__pbT); window.__pbT=setTimeout(push,1200); } };
  setTimeout(push,2500);
  setInterval(push,15000);
  say('v3 active');
})();
