// Brotli/gzip proxy in front of preview:static (which does not compress). Usage: node br-proxy.mjs <listenPort> <upstreamPort>
import http from 'node:http';
import zlib from 'node:zlib';
const [listen, up] = process.argv.slice(2).map(Number);
const COMPRESSIBLE = /text\/|javascript|json|xml|svg|wasm|manifest/;
http.createServer((req, res) => {
  const p = http.request({ host: '127.0.0.1', port: up, path: req.url, method: req.method, headers: { ...req.headers, 'accept-encoding': 'identity', host: `localhost:${up}` } }, (r) => {
    const type = r.headers['content-type'] ?? ''; const ae = req.headers['accept-encoding'] ?? '';
    const headers = { ...r.headers };
    if (headers.location) headers.location = headers.location.replace(`:${up}`, `:${listen}`);
    if (COMPRESSIBLE.test(type) && /br/.test(ae)) {
      delete headers['content-length']; headers['content-encoding'] = 'br'; headers.vary = 'Accept-Encoding';
      res.writeHead(r.statusCode, headers); r.pipe(zlib.createBrotliCompress({ params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })).pipe(res);
    } else { res.writeHead(r.statusCode, headers); r.pipe(res); }
  });
  p.on('error', () => { res.writeHead(502); res.end(); }); req.pipe(p);
}).listen(listen, '127.0.0.1', () => console.log(`br-proxy 127.0.0.1:${listen} -> :${up}`));
