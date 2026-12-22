const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, 'functions', 'media', '[[path]].js'), 'utf8');
const adapter = `
export default {
  async fetch(request, env) {
    const pathname = new URL(request.url).pathname;
    if (!pathname.startsWith('/media/')) return env.ASSETS.fetch(request);
    let path;
    try { path = pathname.slice('/media/'.length).split('/').map(decodeURIComponent); }
    catch { return error('Invalid object path', 400); }
    return onRequest({ request, env, params: { path } });
  }
};
`;
fs.mkdirSync(path.join(__dirname, 'deploy'), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'public', 'index.html'), path.join(__dirname, 'deploy', 'index.html'));
fs.writeFileSync(path.join(__dirname, 'deploy', '_worker.js'), source + adapter);
fs.writeFileSync(path.join(__dirname, 'deploy', '_routes.json'), JSON.stringify({version: 1, include: ['/media/*'], exclude: []}));
