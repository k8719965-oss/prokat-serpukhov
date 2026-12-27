/* price-bridge v2: читает цены из карточек CRM (DOM) + localStorage, дошлёт в Supabase. */
(function(){
  if(window.__priceBridgeLoaded) return;
  window.__priceBridgeLoaded = true;
  var SB='https://jrecuhhlclxnlqqeoibe.supabase.co';
  var PUB='sb_publishable_zqAMRBmuYbOAtupgert51g_X36sXAqf';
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
    var out={};
    var nodes=document.querySelectorAll('div,article,li,section');
    var best={};
    for(var i=0;i<nodes.length;i++){
      var el=nodes[i]; var txt=el.textContent||'';
      if(txt.length>900||txt.length<40)continue;
      var invM=txt.match(/ИНВ-\d+/); if(!invM)continue;
      if(txt.indexOf('₽')===-1)continue;
      var inv=invM[0];
      if(!best[inv]||txt.length<best[inv].len) best[inv]={len:txt.length,txt:txt};
    }
    Object.keys(best).forEach(function(inv){
      var txt=best[inv].txt;
      var p1=txt.match(/([\d\s]+)\s*₽\s*\/\s*сут/);
      var dep=txt.match(/залог\s*([\d\s]+)\s*₽/i);
      var p3=txt.match(/3\s*сут:\s*([\d.,\s]+)\s*₽/);
      var p7=txt.match(/7\s*сут:\s*([\d.,\s]+)\s*₽/);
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
    var tk=token();if(!tk)return 0;
    var loc=fromDOM(); var ls=fromLS();
    Object.keys(ls).forEach(function(k){ if(!loc[k])loc[k]=ls[k]; });
    if(!Object.keys(loc).length)return 0;
    var r=await fetch(SB+'/rest/v1/equipment?select=id,inventory_number,tariff_1_day,tariff_3_day,tariff_7_day,deposit',{headers:{apikey:PUB,Authorization:'Bearer '+tk},cache:'no-store'});
    if(!r.ok)return 0;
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
      if(pr.ok){cnt++;console.log('[price-bridge] в облако: '+row.inventory_number+' '+JSON.stringify(ch));}
      else console.warn('[price-bridge] PATCH fail '+row.inventory_number+' '+pr.status);
    }
    if(cnt)console.log('[price-bridge] отправлено правок: '+cnt);
    return cnt;
  }
  window.__pushPrices=push;
  setTimeout(push,3000);
  setInterval(push,15000);
})();
