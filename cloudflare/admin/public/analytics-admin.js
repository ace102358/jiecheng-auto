/* Management-only analytics panel. Uses existing signed-in Supabase client. */
window.JCAnalyticsAdmin = (() => {
  const names={facebook:'Facebook',instagram:'Instagram',google:'Google',line:'LINE',direct:'直接／未知',other:'其他網站',facebook_paid:'Facebook 廣告',instagram_paid:'Instagram 廣告',google_paid:'Google 廣告',other_paid:'其他付費廣告'};
  function mount(panel,db) {
    panel.innerHTML='<h3>客源與廣告成效</h3><p class="sub">統計自功能上線後開始累積；瀏覽為同一分頁同一頁面 30 分鐘內去重的次數，並非獨立訪客。聯絡點擊不等同實際聯絡或成交。</p><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><select id="analyticsDays" class="field" style="width:auto" aria-label="統計區間"><option value="7">最近 7 天</option><option value="30" selected>最近 30 天</option><option value="90">最近 90 天</option></select><button type="button" class="btn light" id="analyticsRefresh">更新</button><span class="sub" id="analyticsStatus" role="status"></span></div><div id="analyticsResult" aria-live="polite"></div><div class="notice" style="margin-top:16px">付費流量需要廣告連結加上 UTM，例如 ?utm_source=facebook&amp;utm_medium=paid_social。未標記的 Facebook 訪客不區分廣告或自然流量。無法讀取來源時歸為直接／未知。</div>';
    const select=panel.querySelector('#analyticsDays'),result=panel.querySelector('#analyticsResult'),status=panel.querySelector('#analyticsStatus');
    let request=0;
    const num=v=>Number(v||0).toLocaleString('zh-TW');
    const el=(tag,value)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;return n};
    function report(data) {
      result.replaceChildren();
      const cards=el('div');cards.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:10px;margin:16px 0';
      for(const [label,key] of [['頁面瀏覽','views'],['LINE 點擊','line_clicks'],['電話點擊','phone_clicks']]){
        const card=el('div');card.style.cssText='border:1px solid var(--line,#ddd);border-radius:12px;padding:14px';
        const caption=el('div',label);caption.className='sub';const value=el('strong',num(data.totals[key]));value.style.cssText='font-size:26px;display:block;margin-top:4px;color:var(--blue,#2861bd)';card.append(caption,value);cards.append(card);
      }
      result.append(cards);
      function table(title,rows,labelFn,first){
        const heading=el('h4',title);heading.style.margin='20px 0 8px';result.append(heading);
        if(!rows?.length){const empty=el('p','這段期間尚無資料。');empty.className='sub';result.append(empty);return}
        const wrapper=el('div');wrapper.style.overflowX='auto';
        const table=el('table');table.style.cssText='width:100%;border-collapse:collapse;min-width:390px;font-size:14px';
        const header=el('tr');
        for(const name of [first,'瀏覽','LINE','電話']){const th=el('th',name);th.style.cssText='text-align:left;padding:10px 8px;border-bottom:1px solid var(--line,#ddd)';header.append(th)}
        const thead=el('thead');thead.append(header);table.append(thead);const tbody=el('tbody');
        for(const row of rows){const tr=el('tr');for(const value of [labelFn(row),num(row.views),num(row.line_clicks),num(row.phone_clicks)]){const td=el('td',value);td.style.cssText='padding:10px 8px;border-bottom:1px solid var(--line,#ddd)';tr.append(td)}tbody.append(tr)}
        table.append(tbody);wrapper.append(table);result.append(wrapper);
      }
      table('訪客來源',data.sources,r=>names[r.source]||r.source,'來源');
      table('車輛人氣排行',data.cars,r=>r.label||'已刪除車輛','車輛');
      table('業務專屬網址',data.sales,r=>r.label||'未指定業務','業務');
    }
    async function refresh(){
      const now=++request;status.textContent='載入中…';
      try{
        const {data,error}=await db.rpc('site_analytics_report',{p_days:Number(select.value)});
        if(now!==request)return;
        if(error||!data||!data.totals)throw new Error('report unavailable');
        report(data);status.textContent='已更新（台灣時間）';
      }catch{if(now===request){result.replaceChildren();status.textContent='無法取得統計，請確認管理員權限及資料庫是否已啟用。'}}
    }
    select.addEventListener('change',refresh);panel.querySelector('#analyticsRefresh').addEventListener('click',refresh);
    return refresh;
  }
  return {mount};
})();
