import { onRequestGet as home } from './functions/index.js';
import { onRequestGet as sitemapGet, onRequestHead as sitemapHead } from './functions/sitemap.xml.js';
import { onRequestGet as carGet, onRequestHead as carHead } from './functions/cars/[[path]].js';
import { onRequest as media } from './functions/media/[[path]].js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const method = request.method;
    const next = () => env.ASSETS.fetch(request);
    if (url.pathname === '/' && method === 'GET') return home({ request, env, next });
    if (url.pathname === '/sitemap.xml' && (method === 'GET' || method === 'HEAD')) {
      return (method === 'HEAD' ? sitemapHead : sitemapGet)({ request, env });
    }
    if (url.pathname.startsWith('/cars/') && (method === 'GET' || method === 'HEAD')) {
      let path;
      try { path = url.pathname.slice('/cars/'.length).replace(/\/$/, '').split('/').map(decodeURIComponent); }
      catch { return new Response('Invalid URL', { status: 400 }); }
      return (method === 'HEAD' ? carHead : carGet)({ request, env, params: { path } });
    }
    if (url.pathname.startsWith('/media/')) {
      let path;
      try { path = url.pathname.slice('/media/'.length).split('/').map(decodeURIComponent); }
      catch { return Response.json({ error:'Invalid object path' }, { status:400 }); }
      return media({ request, env, params: { path } });
    }
    return next();
  }
};
