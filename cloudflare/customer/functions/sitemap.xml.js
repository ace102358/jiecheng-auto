import { getInventory, MAP_FIELDS, unavailable } from '../lib/inventory.js';
import { renderSitemap } from '../lib/render.js';

export async function onRequestGet() {
  try {
    const vehicles = await getInventory(MAP_FIELDS);
    return new Response(renderSitemap(vehicles), { headers: { 'Content-Type':'application/xml; charset=utf-8', 'Cache-Control':'no-store' } });
  } catch (error) {
    console.error(error.message);
    return unavailable();
  }
}

export async function onRequestHead(context) {
  const response = await onRequestGet(context);
  return new Response(null, { status: response.status, headers: response.headers });
}
