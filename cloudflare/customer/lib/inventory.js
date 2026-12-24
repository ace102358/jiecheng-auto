const SUPABASE = 'https://gkeiftvswysptiimqjui.supabase.co';
const PUBLIC_KEY = 'sb_publishable_1FEQnDcmr0xg4NeLhZphfw__9P_iW7u';
export const SITE = 'https://www.jiecheng-auto.com';
export const FIELDS = 'id,brand,model,year,year_note,trim,engine,mileage,price,promotion_label,promotion_price,description,status,sort_order,created_at,updated_at,is_certified,is_hybrid,is_mild_hybrid,equipment,certificate_storage_path,certificate_mime_type,vehicle_images(storage_path,sort_order,alt_text)';
export const CARD_FIELDS = 'id,brand,model,year,year_note,trim,mileage,price,promotion_label,promotion_price,status,sort_order,created_at,is_certified,is_hybrid,is_mild_hybrid,has_five_warranties,has_five_guarantees,vehicle_images(storage_path,sort_order,alt_text)';
export const MAP_FIELDS = 'id,brand,model,year,updated_at';

export async function getInventory(fields, id) {
  const results = [];
  const batch = 200;
  for (let offset = 0; ; offset += batch) {
    const query = new URLSearchParams({ select: fields, status: 'in.(available,preparing,sold)', order: 'id.asc', limit: String(batch), offset: String(offset) });
    if (id) query.set('id', `eq.${id}`);
    const response = await fetch(`${SUPABASE}/rest/v1/vehicles?${query}`, { headers: { apikey: PUBLIC_KEY, Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`Inventory request failed: ${response.status}`);
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Invalid inventory response');
    results.push(...rows);
    if (id || rows.length < batch) return results;
  }
}

export const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
export const vehicleTitle = v => [v.year, v.brand, v.model].filter(Boolean).join(' ');
export function vehiclePath(v) {
  const slug = [v.year, v.brand, v.model].filter(Boolean).join('-').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'car';
  return `/cars/${slug}-${v.id}`;
}
export const photoUrl = path => '/media/' + String(path).split('/').map(encodeURIComponent).join('/');
export const pictures = v => [...(v.vehicle_images || [])].sort((a,b) => (a.sort_order || 0)-(b.sort_order || 0));
export const money = v => v.price === null || v.price === undefined || v.price === '' ? '價格洽詢' : (Number(v.price)/10000).toFixed(1).replace(/\.0$/, '') + ' 萬';
export const mileage = v => v.mileage === null || v.mileage === undefined ? '洽詢' : Number(v.mileage).toLocaleString('zh-TW') + ' 公里';
export const engine = v => /^\d{3,5}$/.test(String(v.engine ?? '')) ? Number(v.engine).toLocaleString('zh-TW') + ' cc' : v.engine || '洽詢';
export const statusLabel = v => v.status === 'sold' ? '賀成交' : v.status === 'preparing' ? '整備中' : '販售中';
export const jsonScript = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export function unavailable(status = 503) {
  return new Response(status === 404 ? '此車輛目前已下架。' : '庫存暫時無法載入，請稍後再試。', { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...(status === 503 ? { 'Retry-After':'60' } : {}) } });
}

export function formatVehicleYear(v){const year=v.year||"洽詢",note=String(v.year_note??"").trim();return note?year+"（"+note+"）":String(year);}

export function activePromotion(v){const price=Number(v.promotion_price),original=Number(v.price);return v.status!=="sold"&&String(v.promotion_label??"").trim()&&Number.isFinite(price)&&price>0&&price<original;}
export function effectivePrice(v){return activePromotion(v)?v.promotion_price:v.price;}
