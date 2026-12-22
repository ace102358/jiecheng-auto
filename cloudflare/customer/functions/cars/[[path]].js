import { getInventory, FIELDS, unavailable, vehiclePath } from '../../lib/inventory.js';
import { renderDetail } from '../../lib/render.js';

export async function onRequestGet({ request, params }) {
  const segments = Array.isArray(params.path) ? params.path : [params.path];
  const slug = segments[0] || '';
  const id = slug.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i)?.[1];
  if (!id || (segments.length !== 1 && !(segments.length === 2 && segments[1] === 'index.html'))) return unavailable(404);
  try {
    const [vehicle] = await getInventory(FIELDS, id);
    if (!vehicle) return unavailable(404);
    const url = new URL(request.url);
    const canonical = vehiclePath(vehicle);
    if (url.pathname !== canonical && url.pathname !== canonical + '/') {
      url.pathname = canonical;
      return Response.redirect(url.toString(), 301);
    }
    return new Response(renderDetail(vehicle), { headers: { 'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' } });
  } catch (error) {
    console.error(error.message);
    return unavailable();
  }
}

export async function onRequestHead(context) {
  const response = await onRequestGet(context);
  return new Response(null,{ status:response.status, headers:response.headers });
}
