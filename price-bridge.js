/* price-bridge: CRM(local) -> Supabase(cloud). Работает внутри crm.html. */
(function(){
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
  function num(v){var n=Number(v);return isFinite(n)?n:null;}
  function crmLocal(){
    var out={};
    for(var k in localStorage){
      var raw=localStorage.getItem(k);if(!raw||raw.length<20)continue;
      var d;try{d=JSON.parse(raw);}catch(e){continue;}
      var arr=Array.isArray(d)?d:(d&&Array.isArray(d.items)?d.items:(d&&Array.isArray(d.equipment)?d.equipment:(d&&Array.isArray(d.tools)?d.tools:null)));
      if(!arr)continue;
      arr.forEach(function(it){
        if(!it||typeof it!=='object')return;
        var inv=it.inventory_number||it.inv||it.code;if(!inv)return;
        var t1=num(it.tariff_1_day!=null?it.tariff_1_day:(it.price_1_day!=null?it.price_1_day:it.day1));
        if(t1==null)return;
        var t3=num(it.tariff_3_day!=null?it.tariff_3_day:(it.price_3_day!=null?it.price_3_day:it.day3));if(t3==null)t3=t1;
        var t7=num(it.tariff_7_day!=null?it.tariff_7_day:(it.price_7_day!=null?it.price_7_day:it.day7));if(t7==null)t7=t1;
        var dep=num(it.deposit!=null?it.deposit:it.zalog);if(dep==null)dep=0;
        out[String(inv).toUpperCase()]={t1:t1,t3:t3,t7:t7,dep:dep};
      });
    }
    return out;
  }
  async function push(){
    var tk=token();if(!tk)return 0;
    var loc=crmLocal();if(!Object.keys(loc).length)return 0;
    var r=await fetch(SB+'/rest/v1/equipment?select=id,inventory_number,tariff_1_day,tariff_3_day,tariff_7_day,deposit',{headers:{apikey:PUB,Authorization:'Bearer '+tk},cache:'no-store'});
    if(!r.ok)return 0;
    var rows=await r.json(),n=0;
    for(var i=0;i<rows.length;i++){
      var row=rows[i],L=loc[String(row.inventory_number||'').toUpperCase()];if(!L)continue;
      var ch={};
      if(Number(row.tariff_1_day)!==L.t1)ch.tariff_1_day=L.t1;
      if(Number(row.tariff_3_day)!==L.t3)ch.tariff_3_day=L.t3;
      if(Number(row.tariff_7_day)!==L.t7)ch.tariff_7_day=L.t7;
      if(Number(row.deposit)!==L.dep)ch.deposit=L.dep;
      if(!Object.keys(ch).length)continue;
      var pr=await fetch(SB+'/rest/v1/equipment?id=eq.'+row.id,{method:'PATCH',headers:{apikey:PUB,Authorization:'Bearer '+tk,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(ch)});
      if(pr.ok){n++;console.log('[price-bridge] в облако: '+row.inventory_number+' '+JSON.stringify(ch));}
    }
    if(n)console.log('[price-bridge] отправлено правок: '+n);
    return n;
  }
  window.__pushPrices=push;
  push();
  setInterval(push,15000);
})();
