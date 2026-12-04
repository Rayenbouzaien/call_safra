// Challenge 03: the museum network (MUSEUM-LAN, 10.20.41.0/24) as data + small pure functions. No terminal code here,
// so it is easy to test. Spec: challenge/challenge3.md, sections 1.3 and 2.4.
//
// curator-core (.1) is the gateway, DHCP and default DNS: it answers every name, and lies about the capsule link.
// minerva (.53) is Y.M.'s old server, the Owl's "nest": it drops pings (invisible to `nmap -sn`), is missing from the
// Curator's DNS, but shows up in the ARP cache (it talked to the deck in Scene 03 beat E) and to `nmap -Pn`.
// Its DNS holds the real link in 3 TXT fragments; fragment 2 is held by the relay on tcp/4100.

export const NET = {
  prefix: "10.20.41.", cidr: "10.20.41.0/24", bits: 24,
  self: "10.20.41.37", gw: "10.20.41.1", dns: "10.20.41.1", domain: "museum.lan",
  iface: "eth0", mac: "3c:52:82:20:91:37",
};
export const NEST = "10.20.41.53";
export const RELAY_PORT = 4100;

// ping: answers ICMP echo. lat: ms. svc: [port, service, version (for -sV)].
export const HOSTS = {
  "10.20.41.1": { name: "curator-core", mac: "00:c0:2a:00:00:01", ping: true, lat: 0.41,
    ports: [[53, "domain", "CURATOR dns 9.0 (authoritative: everything)"], [80, "http", "CURATOR portal 2041"], [443, "https", "CURATOR portal 2041"]] },
  "10.20.41.12": { name: "hall-cam-03", mac: "9c:8e:cd:13:04:12", ping: true, lat: 1.9,
    ports: [[554, "rtsp", "hall-of-years camera"]] },
  "10.20.41.33": { name: "keypad-2041", mac: "00:20:41:de:ad:33", ping: true, lat: 2.2,
    ports: [[23, "telnet", "doorctl maintenance"]] },
  "10.20.41.37": { name: "deck", mac: NET.mac, ping: true, lat: 0.03, self: true, ports: [] },
  [NEST]: { name: null, mac: "4d:49:4e:45:52:56", ping: false, lat: 3.1, filtered: true,
    ports: [[53, "domain", "minerva-dns (y.morel)"], [RELAY_PORT, "unknown", "minerva-relay 1.0"]] },
};
// Neighbours the deck has seen. The nest is added by Scene 03 beat E (its transfer attempt).
export const ARP_BASE = ["10.20.41.1", "10.20.41.12", "10.20.41.33"];

const IP_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
export const isIP = (s) => IP_RE.test(s) && s.split(".").every((n) => +n <= 255);
export const ipInt = (ip) => ip.split(".").reduce((a, n) => a * 256 + +n, 0);
export const inLan = (ip) => isIP(ip) && ip.startsWith(NET.prefix);
export const hostOf = (ip) => HOSTS[ip] || null;
export const hasPort = (ip, port) => !!HOSTS[ip]?.ports.some(([p]) => p === +port);

/** "10.20.41.0/24" | "10.20.41.53" | "10.20.41.50-60" → list of IPs, or null if not understood.
 *  Prefixes from /24 to /32 only (the deck's nmap is a scrap build). */
export function expandTarget(s) {
  if (isIP(s)) return [s];
  let m = s.match(/^(\d+\.\d+\.\d+\.\d+)\/(\d{1,2})$/);
  if (m && isIP(m[1])) {
    const bits = +m[2];
    if (bits < 24 || bits > 32) return null;
    const size = 2 ** (32 - bits), base = Math.floor(ipInt(m[1]) / size) * size;
    return Array.from({ length: size }, (_, i) => intIp(base + i));
  }
  m = s.match(/^(\d+\.\d+\.\d+)\.(\d{1,3})-(\d{1,3})$/);
  if (m && +m[2] <= +m[3] && +m[3] <= 255) return Array.from({ length: +m[3] - +m[2] + 1 }, (_, i) => `${m[1]}.${+m[2] + i}`);
  return null;
}
const intIp = (n) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join(".");

// ---------------------------------------------------------------- DNS
const norm = (name) => String(name).toLowerCase().replace(/\.$/, "");
const SEARCH = (name) => (name.includes(".") ? [name] : [name, `${name}.${NET.domain}`]);

/** Build both servers' zones. frags = the 3 capsule fragments in seq order; decoy = the Curator's fake link.
 *  The nest's TXT order is shuffled once (records arrive out of order, like the packets they stand for). */
export function makeDNS(frags, decoy) {
  const named = Object.entries(HOSTS).filter(([, h]) => h.name);
  const curator = { "capsule.minerva.lan": { A: [NET.gw], TXT: [decoy] }, "minerva.lan": null, "curator.lan": { A: [NET.gw] } };
  for (const [ip, h] of named) curator[`${h.name}.${NET.domain}`] = { A: [ip] };
  const txt = [`seq=1/3 ${frags[0]}`, `seq=3/3 ${frags[2]}`, "seq=2/3 détenu par le relais, tcp/4100"];
  const nest = { "capsule.minerva.lan": { A: [NEST], TXT: [txt[1], txt[0], txt[2]] }, "minerva.lan": { A: [NEST] }, "curator.lan": { A: [NET.gw] } };

  const servers = {
    [NET.gw]: { label: "curator-core", ttl: 60, zone: curator,
      ptr: (ip) => (HOSTS[ip]?.name ? `${HOSTS[ip].name}.${NET.domain}` : null), refuse: () => false },
    [NEST]: { label: NEST, ttl: 2041, zone: nest,
      ptr: (ip) => (ip === NEST ? "minerva.lan" : undefined),                // undefined = not its zone → REFUSED
      refuse: (name) => name.endsWith(`.${NET.domain}`) },
  };

  /** One question to one server. → { status, answers: [{ name, ttl, type, data }], server } */
  function query(server, name, type = "A") {
    const srv = servers[server];
    if (!srv || !hasPort(server, 53)) return { status: "TIMEOUT", answers: [] };
    type = type.toUpperCase();
    if (type === "PTR" || isIP(name)) {
      const ip = isIP(name) ? name : name.replace(/\.in-addr\.arpa\.?$/i, "").split(".").reverse().join(".");
      const host = srv.ptr(ip);
      const rname = ip.split(".").reverse().join(".") + ".in-addr.arpa";
      if (host === undefined) return { status: "REFUSED", answers: [] };
      if (!host) return { status: "NXDOMAIN", answers: [], qname: rname };
      return { status: "NOERROR", answers: [{ name: rname, ttl: srv.ttl, type: "PTR", data: host + "." }], qname: rname };
    }
    const qn = norm(name);
    if (srv.refuse(qn)) return { status: "REFUSED", answers: [] };
    for (const n of SEARCH(qn)) {
      if (!(n in srv.zone)) continue;
      const rec = srv.zone[n];
      if (rec === null) return { status: "NXDOMAIN", answers: [], qname: n };
      const types = type === "ANY" ? Object.keys(rec) : [type];
      const answers = types.flatMap((t) => (rec[t] || []).map((data) => ({ name: n + ".", ttl: srv.ttl, type: t, data })));
      return { status: "NOERROR", answers, qname: n };
    }
    return { status: "NXDOMAIN", answers: [], qname: qn };
  }

  /** Name → IP for ping/nmap/nc/curl: always through the deck's resolver (the Curator), like a real system. */
  function resolveHost(name) {
    if (isIP(name)) return name;
    const r = query(NET.dns, name, "A");
    return r.answers[0]?.data || null;
  }
  /** Short name for arp/nmap output, from the Curator's reverse DNS ("?" style null when it has none). */
  const shortName = (ip) => HOSTS[ip]?.name || null;

  return { servers, query, resolveHost, shortName };
}
