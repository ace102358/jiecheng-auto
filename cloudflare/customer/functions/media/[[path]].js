const SUPABASE = 'https://gkeiftvswysptiimqjui.supabase.co';
const PUBLIC_KEY = 'sb_publishable_1FEQnDcmr0xg4NeLhZphfw__9P_iW7u';
const MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf']);
const MAX_BYTES = 10 * 1024 * 1024;

function error(message, status) {
  return Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function isAdmin(authorization) {
  if (!authorization?.startsWith('Bearer ')) return false;
  const result = await fetch(`${SUPABASE}/rest/v1/rpc/is_current_admin`, {
    method: 'POST', headers: { apikey: PUBLIC_KEY, Authorization: authorization, 'Content-Type': 'application/json' }, body: '{}',
  });
  return result.ok && await result.json() === true;
}

async function isPublic(path) {
  const response = await fetch(`${SUPABASE}/rest/v1/rpc/is_public_media`, {
    method: 'POST', headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ object_path: path }),
  });
  return response.ok && await response.json() === true;
}

const cookieName = '__Host-jc-media';
function cookieAuthorization(request) {
  const value = request.headers.get('Cookie')?.split(';').map(item => item.trim()).find(item => item.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  return value ? `Bearer ${value}` : null;
}

export async function onRequest({ request, env, params }) {
  const path = Array.isArray(params.path) ? params.path.join('/') : params.path;
  if (!path || path.length > 512 || path.split('/').some(part => !part || part === '.' || part === '..' || part.includes('\\'))) return error('Invalid object path', 400);
  if (path === '_session') {
    if (request.headers.get('Origin') !== new URL(request.url).origin) return error('Invalid origin', 403);
    const options = '; Path=/; Secure; HttpOnly; SameSite=Strict';
    if (request.method === 'DELETE') return new Response(null, { status: 204, headers: { 'Set-Cookie': `${cookieName}=; Max-Age=0${options}`, 'Cache-Control': 'no-store' } });
    if (request.method !== 'POST') return error('Method not allowed', 405);
    const auth = request.headers.get('Authorization');
    if (!await isAdmin(auth)) return error('Administrator access required', 403);
    const token = auth.slice(7);
    if (!/^[A-Za-z0-9_.-]+$/.test(token)) return error('Invalid token', 403);
    return new Response(null, { status: 204, headers: { 'Set-Cookie': `${cookieName}=${token}; Max-Age=3600${options}`, 'Cache-Control': 'no-store' } });
  }
  const bucket = env.MEDIA_BUCKET;
  if (!bucket) return error('Storage unavailable', 503);
  if (request.method === 'GET' || request.method === 'HEAD') {
    const publicFile = await isPublic(path);
    if (!publicFile && !await isAdmin(cookieAuthorization(request))) return error('File not found', 404);
    const object = request.method === 'HEAD' ? await bucket.head(path) : await bucket.get(path);
    if (!object) return error('File not found', 404);
    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('ETag', object.httpEtag);
    headers.set('Content-Length', String(object.size));
    headers.set('Cache-Control', 'private, no-store');
    headers.set('Vary', 'Cookie');
    headers.set('X-Content-Type-Options', 'nosniff');
    if (!MIME.has(headers.get('Content-Type'))) headers.set('Content-Type', 'application/octet-stream');
    if (request.headers.get('If-None-Match') === object.httpEtag) return new Response(null, { status: 304, headers });
    return new Response(request.method === 'HEAD' ? null : object.body, { headers });
  }
  if (!['PUT', 'DELETE'].includes(request.method)) return error('Method not allowed', 405);
  if (!await isAdmin(request.headers.get('Authorization'))) return error('Administrator access required', 403);
  if (request.method === 'DELETE') {
    await bucket.delete(path);
    return Response.json({ success: true });
  }
  const mime = request.headers.get('Content-Type')?.split(';')[0];
  if (!MIME.has(mime)) return error('Unsupported file type', 415);
  const length = Number(request.headers.get('Content-Length'));
  if (!Number.isFinite(length) || length <= 0 || length > MAX_BYTES) return error('Invalid file size', 413);
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength !== length || bytes.byteLength > MAX_BYTES) return error('Invalid file size', 413);
  const saved = await bucket.put(path, bytes, { onlyIf: { etagDoesNotMatch: '*' }, httpMetadata: { contentType: mime } });
  if (!saved) return error('Object already exists', 409);
  return Response.json({ success: true });
}
