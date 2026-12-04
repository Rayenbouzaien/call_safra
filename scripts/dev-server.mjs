import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number.parseInt(process.env.PORT ?? '5175', 10);
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.webp': 'image/webp',
};

function resolveRequestPath(url) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  } catch {
    return null;
  }
  const publicPath = pathname.startsWith('/assets/') ? `/public${pathname}` : pathname;
  const target = resolve(projectRoot, `.${publicPath}`);
  if (target !== projectRoot && !target.startsWith(`${projectRoot}${sep}`)) {
    return null;
  }
  return target;
}

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end('Method Not Allowed');
    return;
  }

  const target = resolveRequestPath(request.url ?? '/');
  if (!target) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  try {
    let filePath = target;
    let fileStat;

    try {
      fileStat = await stat(filePath);
      if (fileStat.isDirectory()) filePath = resolve(filePath, 'index.html');
    } catch {
      // Browser-side routes such as /timeline and /chapter/1 use the SPA entry.
      if (extname(target)) throw new Error('Not Found');
      filePath = resolve(projectRoot, 'index.html');
    }

    let body = await readFile(filePath);
    const contentType = mimeTypes[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
    let status = 200;
    const headers = {
      'Content-Type': contentType,
      'Content-Length': body.length,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    };
    if (contentType.startsWith('video/') || contentType.startsWith('audio/')) {
      headers['Accept-Ranges'] = 'bytes';
      const range = request.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
      if (range) {
        const size = body.length;
        const suffixLength = Number(range[2]);
        const start = range[1] ? Number(range[1]) : Math.max(0, size - suffixLength);
        const end = range[2] && range[1] ? Math.min(Number(range[2]), size - 1) : size - 1;
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || end < start) {
          response.writeHead(416, { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' });
          response.end();
          return;
        }
        body = body.subarray(start, end + 1);
        status = 206;
        headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
        headers['Content-Length'] = body.length;
      }
    }
    response.writeHead(status, headers);
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not Found');
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`\nFUTURE 2006–2046 is running at http://localhost:${port}`);
  console.log('Vanilla HTML/CSS/JS · no frontend framework · no external dependencies\n');
});
