// Serves an app folder the way the claude.ai viewer does: index.html has no <html> wrapper in the repo, so it gets one here.
const http = require('http'), fs = require('fs'), path = require('path');
const HEAD = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>\n';
const TYPE = {'.html': 'text/html; charset=utf-8', '.json': 'application/json'};
module.exports = root => new Promise(done => {
  const s = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(f, (e, d) => {
      if (e || !f.startsWith(root)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, {'content-type': TYPE[path.extname(f)] || 'application/octet-stream'});
      if (f.endsWith('.html') && !/^\s*<!doctype/i.test(d.subarray(0, 40).toString())) { r.write(HEAD); r.write(d); return r.end('</body></html>'); }
      r.end(d);
    });
  }).listen(0, '127.0.0.1', () => done({port: s.address().port, close: () => s.close()}));
});
