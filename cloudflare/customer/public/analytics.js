/* First-party, aggregate interaction measurement. No personal identifiers. */
(() => {
  'use strict';
  if (location.hostname !== 'www.jiecheng-auto.com' && location.hostname !== 'jiecheng-auto.com') return;
  if (location.hash === '#admin' || navigator.globalPrivacyControl || navigator.doNotTrack === '1' || /bot|crawler|spider|headless/i.test(navigator.userAgent)) return;
  const params = new URLSearchParams(location.search);
  const get = key => {try{return sessionStorage.getItem(key)}catch{return null}};
  const set = (key,value) => {try{sessionStorage.setItem(key,value)}catch{}};
  const classify = value => {
    const s=String(value||'').toLowerCase();
    if (/facebook|^fb$|^meta$|fb\.com/.test(s)) return 'facebook';
    if (/instagram|^ig$/.test(s)) return 'instagram';
    if (/google/.test(s)) return 'google';
    if (/^line$|line\.me/.test(s)) return 'line';
    return s?'other':'direct';
  };
  const allowed = ['facebook','instagram','google','line','direct','other','facebook_paid','instagram_paid','google_paid','other_paid'];
  const src = params.get('utm_source');
  let ref='';try {ref=new URL(document.referrer).hostname}catch{}
  const internal=ref==='www.jiecheng-auto.com'||ref==='jiecheng-auto.com';
  const previous=get('jc_analytics_source_v1');
  let source=src?classify(src):params.has('gclid')?'google':ref&&!internal?classify(ref):allowed.includes(previous)?previous:'direct';
  if (/^(cpc|ppc|paid|paid_social|paid_search|display|cpm)$/i.test(params.get('utm_medium')||'') || params.has('gclid')) {
    source=['facebook','instagram','google'].includes(source)?source+'_paid':'other_paid';
  }
  set('jc_analytics_source_v1',source);
  const slug=params.get('sales')||'';
  const salesSlug=/^[a-z0-9][a-z0-9-]{0,39}$/.test(slug)?slug:null;
  const vehicle=location.pathname.match(/^\/cars\/[^/]*([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i)?.[1]||null;
  const sent=new Map();
  async function send(type) {
    if (location.hash==='#admin') return;
    const key='jc_analytics_'+type+'_'+(vehicle||location.pathname);
    const time=Date.now(),ttl=type==='page_view'?1800000:1500;
    if(time-Math.max(Number(get(key))||0,sent.get(key)||0)<ttl)return;
    sent.set(key,time);set(key,String(time));
    try {
      const response=await fetch(SUPABASE_URL+'/rest/v1/site_analytics_events',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({event_type:type,vehicle_id:vehicle,source,sales_slug:salesSlug}),keepalive:true});
      if(!response.ok){sent.delete(key);set(key,'0')}
    } catch {sent.delete(key);set(key,'0')}
  }
  send('page_view');
  document.addEventListener('click',event=>{
    const anchor=event.target.closest?.('a[href]');
    if(!anchor)return;
    const href=anchor.getAttribute('href')||'';
    const type=href.startsWith('tel:')?'phone_click':/^https:\/\/(?:line\.me|lin\.ee)\//i.test(href)?'line_click':null;
    if(type&&!event.defaultPrevented)send(type);
  });
})();
