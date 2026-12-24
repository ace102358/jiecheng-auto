import { getInventory, CARD_FIELDS, effectivePrice } from '../lib/inventory.js';
import { renderCard } from '../lib/render.js';

export async function onRequestGet(context) {
  const response = await context.next();
  if (!response.ok || !response.headers.get('Content-Type')?.includes('text/html')) return response;
  try {
    const inventory = await getInventory(CARD_FIELDS);
    const priceGroup = v => Number(effectivePrice(v))>=300000?0:Number(effectivePrice(v))>0?1:2;
    const byOrder = (a,b) => (a.sort_order??Infinity)-(b.sort_order??Infinity) || Date.parse(b.created_at)-Date.parse(a.created_at);
    const available = inventory.filter(v=>v.status==='available').sort((a,b)=>priceGroup(a)-priceGroup(b)||byOrder(a,b));
    const preparing = inventory.filter(v=>v.status==='preparing').sort(byOrder);
    const sold = inventory.filter(v=>v.status==='sold').sort(byOrder);
    const fill = (value, html=false) => ({ element(element) { element.setInnerContent(value,{html}); } });
    const output = new HTMLRewriter()
      .on('#availableCount',fill(String(available.length)))
      .on('#preparingCount',fill(String(preparing.length)))
      .on('#soldCount',fill(String(sold.length)))
      .on('#carGrid',fill(available.map(renderCard).join(''),true))
      .on('#preparingSection',{ element(element) { if(preparing.length) element.removeAttribute('hidden'); } })
      .on('#preparingGrid',fill(preparing.map(renderCard).join(''),true))
      .on('#soldGrid',fill(sold.map(renderCard).join(''),true))
      .transform(response);
    const headers = new Headers(output.headers);
    headers.set('Cache-Control','no-store');
    headers.delete('ETag');
    headers.delete('Content-Length');
    return new Response(output.body,{ status:output.status,headers });
  } catch (error) {
    console.error(error.message);
    return response;
  }
}
