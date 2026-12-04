// Tiny in-memory file system built from a flat { "/path/to/file": {...} } spec.
// File fields: text | binary + mime + exif | size | meta { owner, perms, mtime }.
// Directory metadata goes in spec.__dirs { "/path": { owner, perms, mtime } }.

const DEFAULT_TIME = '2041-01-02 09:00';

export function createVFS(spec, { home = '/home/guest' } = {}) {
  const dirMeta = spec.__dirs || {};
  const root = { type: 'dir', name: '/', children: new Map(), meta: { owner: 'root', perms: 'drwxr-xr-x', mtime: DEFAULT_TIME } };

  function mkdirp(path) {
    let node = root, cur = '';
    for (const part of path.split('/').filter(Boolean)) {
      cur += '/' + part;
      if (!node.children.has(part)) {
        node.children.set(part, { type: 'dir', name: part, children: new Map(),
          meta: { owner: 'root', perms: 'drwxr-xr-x', mtime: DEFAULT_TIME, ...(dirMeta[cur] || {}) } });
      }
      node = node.children.get(part);
    }
    return node;
  }

  /** Insert (or replace) the files of a spec. Used at creation, and later to merge more files into a running deck. */
  function add(spec) {
    for (const [path, data] of Object.entries(spec)) {
      if (path.startsWith('__')) continue;
      const parts = path.split('/'); const name = parts.pop();
      mkdirp(parts.join('/')).children.set(name, {
        type: 'file', name, ...data,
        meta: { owner: 'root', perms: '-rw-r--r--', mtime: DEFAULT_TIME, ...(data.meta || {}) },
      });
    }
    for (const [p, m] of Object.entries(spec.__dirs || {})) Object.assign(mkdirp(p).meta, m);
  }
  add(spec);

  function normalize(cwd, p = '') {
    if (p === '~' || p.startsWith('~/')) p = home + p.slice(1);
    const parts = (p.startsWith('/') ? p : cwd + '/' + p).split('/');
    const out = [];
    for (const s of parts) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s); }
    return '/' + out.join('/');
  }
  function get(path) {
    let node = root;
    for (const part of path.split('/').filter(Boolean)) {
      if (node.type !== 'dir' || !node.children.has(part)) return null;
      node = node.children.get(part);
    }
    return node;
  }
  const size = n => n.type === 'dir' ? 4096 : (n.size ?? (n.text ? new TextEncoder().encode(n.text).length : 0));
  const sorted = n => [...n.children.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  function* walk(path) {
    const n = get(path); if (!n) return;
    yield [path, n];
    if (n.type === 'dir') for (const [name] of sorted(n)) yield* walk((path === '/' ? '' : path) + '/' + name);
  }
  return { root, home, normalize, get, size, sorted, walk, add };
}
