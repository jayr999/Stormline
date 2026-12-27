// Finding games on the same network. Everything goes over one UDP port, and both sides call out to every address nearby.
// Because each computer has already sent something to the other, a firewall that turns away strangers lets the replies in.
// Only the short connection codes pass through here. The game itself then runs over an encrypted peer to peer link.
const dgram = require('dgram'), os = require('os');
const PORT = 47715, MAX = 1400, me = Math.random().toString(36).slice(2, 12);
module.exports = (ipcMain, send) => {
  let sock = null, up = false, info = null, scan = false, tick = 0, clock = null, nid = 1; const near = new Map(), seen = new Map(), asks = new Map(), byId = new Map(), joins = new Map();
  const nets = () => Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal && !/^169\.254\./.test(a.address));
  const wide = () => { const L = new Set(['255.255.255.255', '127.0.0.1']); for (const a of nets()) { const ip = a.address.split('.').map(Number), m = a.netmask.split('.').map(Number); L.add(ip.map((v, i) => (v & m[i]) | (~m[i] & 255)).join('.')); } return [...L]; };
  // home networks only: the 254 addresses around this one
  const each = () => { const L = new Set(), own = new Set(nets().map(a => a.address)); for (const ip of [...own].filter(v => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(v)).slice(0, 5)) { const h = ip.slice(0, ip.lastIndexOf('.') + 1); for (let i = 1; i < 255; i++) if (!own.has(h + i)) L.add(h + i); } return [...L]; };
  const clean = q => ({ n: String(q && q.n || 'Player').slice(0, 20), p: Math.max(1, Math.min(6, q && q.p | 0)), v: q && q.v | 0 });
  const out = (o, h, p = PORT) => { if (!sock || !up) return; try { sock.send(Buffer.from(JSON.stringify(o)), p, h, () => { }); } catch { } };
  const call = () => info ? { sl: 5, id: me, ...info } : { sl: 6, id: me };
  function beat() { if (!info && !scan) return; const c = call(); wide().forEach(h => out(c, h)); near.forEach((t, k) => { if (Date.now() - t > 20000) return near.delete(k); const i = k.lastIndexOf(':'); out(c, k.slice(0, i), +k.slice(i + 1)); }); if (tick++ % 4 === 0) each().forEach((h, i) => setTimeout(() => (info || scan) && out(c, h), i * 4)); }
  function hear(m, r) { if (m.length > MAX) return; let q; try { q = JSON.parse(m); } catch { return; } if (!q || typeof q !== 'object' || q.id === me) return; const k = r.address + ':' + r.port;
    if (q.sl === 6 && info) { if (near.size < 60) near.set(k, Date.now()); out(call(), r.address, r.port); }
    else if (q.sl === 5 && scan) { if (near.size < 60) near.set(k, Date.now()); const id = String(q.id || k).slice(0, 40), was = seen.get(id), now = Date.now(); if (was && was.k !== k && now - was.t < 4000) return; if (!was) out(call(), r.address, r.port); if (seen.size > 40) seen.clear(); seen.set(id, { k, t: now }); send('net-found', { host: r.address, port: r.port, ...clean(q) }); }
    else if (q.sl === 7 && info && /^SL1A[\w-]{40,1200}$/.test(q.c) && /^\w{6,20}$/.test(q.j)) { const a = asks.get(q.j); if (a) { a.r = r; if (a.c !== null) out({ sl: 8, j: q.j, c: a.c }, r.address, r.port); return; } if (asks.size > 40) { const f = asks.keys().next().value; byId.delete(asks.get(f).id); asks.delete(f); } const n = { id: nid++, c: null, r, j: q.j }; asks.set(q.j, n); byId.set(n.id, n); send('net-offer', n.id, q.c); }
    else if (q.sl === 8 && joins.has(q.j)) joins.get(q.j)(typeof q.c === 'string' ? q.c : ''); }
  function open() { if (!clock) clock = setInterval(beat, 1000); if (sock) return; const go = p => { const s = sock = dgram.createSocket({ type: 'udp4', reuseAddr: true }); up = false; s.on('message', hear); s.on('error', () => { if (sock !== s) return; try { s.close(); } catch { } sock = null; if (!up && p) go(0); }); s.bind(p, () => { up = true; try { s.setBroadcast(true); } catch { } beat(); }); }; go(PORT); }
  function rest() { if (info || scan || joins.size) return; clearInterval(clock); clock = null; near.clear(); seen.clear(); asks.clear(); byId.clear(); if (sock) { const s = sock; sock = null; try { s.close(); } catch { } } }
  ipcMain.on('net-host', (e, q) => { const was = info; info = clean(q); if (!was) tick = 0; open(); }); ipcMain.on('net-stop', () => { info = null; rest(); });
  ipcMain.on('net-answer', (e, id, code) => { const a = byId.get(id); if (!a) return; a.c = typeof code === 'string' && /^SL1B[\w-]{40,1200}$/.test(code) ? code : ''; out({ sl: 8, j: a.j, c: a.c }, a.r.address, a.r.port); });
  ipcMain.on('net-scan', (e, on) => { scan = !!on; seen.clear(); tick = 0; if (scan) open(); else setTimeout(rest, 300); });
  ipcMain.handle('net-join', (e, h, p, code) => new Promise(res => { if (!/^[\w.-]{3,50}$/.test(String(h)) || !(p > 0 && p < 65536) || !/^SL1A[\w-]{40,1200}$/.test(String(code))) return res(''); open(); const j = Math.random().toString(36).slice(2, 12) + 'x'; let n = 0; const end = v => { clearInterval(t); joins.delete(j); res(v); rest(); }, ask = () => { if (n++ > 30) return end(''); out({ sl: 7, id: me, j, c: code }, h, p); }, t = setInterval(ask, 400); joins.set(j, end); setTimeout(ask, 30); }));
  return { stop() { info = null; scan = false; joins.clear(); rest(); } };
};
