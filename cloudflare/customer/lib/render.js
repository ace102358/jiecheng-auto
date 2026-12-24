import template from './detail-template.js';
import { SITE, formatVehicleYear, activePromotion, effectivePrice, escape as esc, vehicleTitle, vehiclePath, pictures, photoUrl, statusLabel, money, engine, mileage, jsonScript } from './inventory.js';
import { annualTaxHtml, vehicleEquipmentHtml, vehicleDescriptionHtml } from './detail-helpers.js';

function vehiclePriceHtml(v){if(!activePromotion(v))return '<span class="price-label">售價：</span><span class="price-value">'+esc(money({price:v.price}))+'</span>';return '<span class="price-promotion"><span class="price-original">開價 <s>'+esc(money({price:v.price}))+'</s></span><span class="price-offer"><span class="price-label">'+esc(v.promotion_label)+'</span> <span class="price-value">'+esc(money({price:v.promotion_price}))+'</span></span></span>';}
const address = '宜蘭縣冬山鄉冬山路三段80號';
const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('潔承中古車行')}`;
const mapLink = `<a class="address-link" href="${esc(map)}" target="_blank" rel="noopener noreferrer">${address}</a>`;
const contact = '<a class="btn line-button detail-line" data-line-contact href="https://line.me/ti/p/A6exneA9zs" target="_blank" rel="noopener noreferrer" onclick="return handleLineAction(event)"><span class="line-icon" aria-hidden="true">LINE</span><span>LINE 詢問</span></a><a class="btn light detail-phone" data-contact-tel href="tel:0981140520" onclick="return handlePhoneAction(event)">電話預約賞車</a>';

function certificates(v) {
  if (!v.certificate_storage_path) return [];
  try {
    const parsed = JSON.parse(v.certificate_storage_path);
    if (Array.isArray(parsed)) return parsed.filter(x => x && typeof x.path === 'string');
  } catch {}
  return [{ path: v.certificate_storage_path, mime: v.certificate_mime_type }];
}

function gallery(v) {
  const photos = pictures(v);
  if (!photos.length) return '<div class="detailimg"></div>';
  const thumb = (p,i) => `<button class="${i === 0 ? 'active' : ''}" onclick="changeGalleryImage(${i},true)" aria-label="查看第${i+1}張"><img loading="lazy" src="${esc(photoUrl(p.storage_path))}" alt=""></button>`;
  return `<div class="gallery-main"><img id="galleryMainImage" src="${esc(photoUrl(photos[0].storage_path))}" alt="${esc(vehicleTitle(v))}">${v.is_mild_hybrid ? '<span class="hybrid-tag mild-hybrid-tag">輕油電</span>' : v.is_hybrid ? '<span class="hybrid-tag">油電車</span>' : ''}${photos.length > 1 ? `<button class="gallery-nav prev" onclick="changeGalleryImage(-1)">‹</button><button class="gallery-nav next" onclick="changeGalleryImage(1)">›</button><span class="gallery-count" id="galleryCount">1 / ${photos.length}</span>` : ''}</div><div class="gallery-thumbs">${photos.map(thumb).join('')}</div>`;
}

export function renderDetail(v) {
  const title = [vehicleTitle(v), v.trim].filter(Boolean).join(' ');
  const canonical = SITE + vehiclePath(v);
  const carPhotos = pictures(v).map(p => SITE + photoUrl(p.storage_path));
  const description = [title, mileage(v), engine(v), v.status === 'sold' ? '已成交' : v.status === 'preparing' ? '整備中' : `售價 ${money({price:effectivePrice(v)})}`, '潔承汽車宜蘭、羅東中古車，歡迎預約賞車。'].join('，');
  const hasPublicOffer = v.status === 'available' && Number.isFinite(Number(effectivePrice(v))) && Number(effectivePrice(v)) > 0;
  const schema = { '@context':'https://schema.org', '@type':hasPublicOffer?['Product','Car']:'Car', name:title, url:canonical, description, brand:{'@type':'Brand',name:v.brand}, model:v.model, vehicleModelDate:String(v.year), image:carPhotos, itemCondition:'https://schema.org/UsedCondition' };
  if (v.mileage != null) schema.mileageFromOdometer = {'@type':'QuantitativeValue',value:Number(v.mileage),unitCode:'KMT'};
  if (hasPublicOffer) schema.offers = {'@type':'Offer',price:Number(effectivePrice(v)),priceCurrency:'TWD',availability:`https://schema.org/${v.status === 'sold' ? 'SoldOut' : 'InStock'}`,url:canonical};
  const certs = certificates(v);
  const buttons = certs.map((c,i) => `<button class="btn light" data-certificate="${esc(c.path)}" data-mime="${esc(c.mime || '')}">查看認證書${certs.length > 1 ? ' '+(i+1) : ''}</button>`).join('');
  const specs = [['年份',formatVehicleYear(v)],['車型版本',v.trim],['引擎',engine(v)],['里程',mileage(v)]].map(([k,value]) => `<div><small>${k}</small><b>${esc(value || '洽詢')}</b></div>`).join('');
  const details = `<a class="back" href="/#cars">← 返回車輛列表</a><h1>${esc(vehicleTitle(v))}</h1><div class="sub">${esc([v.trim,statusLabel(v),v.is_certified?'認證車':'',v.is_mild_hybrid?'輕油電':v.is_hybrid?'油電車':''].filter(Boolean).join(' · '))}</div>${gallery(v)}<div class="detailgrid">${specs}<div><small>年度稅金</small><b>${annualTaxHtml(v.engine)}</b></div><div><small>潔承汽車</small><b>${mapLink}<small class="map-hint">點選地址開啟地圖</small></b></div></div><div class="price-contact-row"><div class="detail-price ${v.status==='sold'?'sold':''}">${v.status==='sold'?'賀成交':vehiclePriceHtml(v)}</div><div class="customer-actions">${contact}${buttons}<a class="btn light" href="/#cars">返回車輛列表</a></div></div>${vehicleEquipmentHtml(v)}${vehicleDescriptionHtml(v)}`;
  const substitutions = { TITLE:esc(title+'｜宜蘭中古車・潔承汽車'), DESCRIPTION:esc(description), CANONICAL:esc(canonical), OG_IMAGE:carPhotos.length?`<meta property="og:image" content="${esc(carPhotos[0])}">`:'', SCHEMA:jsonScript(schema), DETAIL:details };
  return template.replace(/__(TITLE|DESCRIPTION|CANONICAL|OG_IMAGE|SCHEMA|DETAIL)__/g, (_, key) => substitutions[key]);
}

function vehicleAssurancesHtml(v) {
  const labels=(v.has_five_warranties?'<span class="assurance-label assurance-warranty">五大保固</span>':'')+(v.has_five_guarantees?'<span class="assurance-label assurance-guarantee">五大保證</span>':'');
  return labels?'<div class="vehicle-assurances">'+labels+'</div>':'';
}

export function renderCard(v) {
  const first = pictures(v)[0];
  const photo = first ? `<img loading="lazy" src="${esc(photoUrl(first.storage_path))}" alt="${esc(first.alt_text||v.model)}">` : '<div class="noimg">尚未提供車輛照片</div>';
  return `<article class="car"><div class="photo">${photo}<span class="tag${v.status==='preparing'?' preparing-tag':''}">${v.status==='sold'?'賀成交':v.status==='preparing'?'整備中':'潔承嚴選'}</span>${v.is_certified?'<span class="tag certified-tag">認證車</span>':''}${v.is_mild_hybrid?'<span class="hybrid-tag mild-hybrid-tag">輕油電</span>':v.is_hybrid?'<span class="hybrid-tag">油電車</span>':''}</div><div class="carbody"><h3><a class="car-link" href="${esc(vehiclePath(v))}">${esc([v.brand,v.model].filter(Boolean).join(' '))}</a></h3><div class="sub card-trim" title="${esc(v.trim||'洽詢')}"><span>車輛版本：</span>${esc(v.trim||'洽詢')}</div><div class="specs"><span><span>年份：</span>${esc(formatVehicleYear(v))}</span><span><span>里程：</span>${esc(mileage(v).replace(' 公里',' km'))}</span><span>${mapLink}</span></div>${vehicleAssurancesHtml(v)}<div class="price ${v.status==='sold'?'sold':''}">${v.status==='sold'?'賀成交':vehiclePriceHtml(v)}</div></div></article>`;
}

export function renderSitemap(vehicles) {
  const pages = ['/', '/yilan-used-cars', '/luodong-used-cars'].map(path => `<url><loc>${SITE}${path}</loc></url>`);
  for (const v of vehicles) {
    const date = v.updated_at && !Number.isNaN(Date.parse(v.updated_at)) ? new Date(v.updated_at).toISOString() : '';
    pages.push(`<url><loc>${esc(SITE+vehiclePath(v))}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.join('\n')}\n</urlset>`;
}
