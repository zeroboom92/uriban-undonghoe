// 우리 반 운동회 - 중계 서버 (추가 설치 없이 Node.js만 있으면 실행됩니다)
// 학생 기기 -> 서버 -> 전자칠판 으로 조작을 전달만 합니다. 저장하는 파일은 없습니다.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3000;
const PUB = path.join(__dirname, 'public');
const JS = 'text/javascript', PAGES = {
  '/': ['play.html', 'text/html'], '/host': ['host.html', 'text/html'], '/fonts.css': ['fonts.css', 'text/css'],
  '/three.js': ['three.js', JS], '/chars.js': ['chars.js', JS], '/sound.js': ['sound.js', JS], '/stage.js': ['stage.js', JS], '/modes.js': ['modes.js', JS], '/view.js': ['view.js', JS], '/game.js': ['game.js', JS], '/qr.js': ['qr.js', JS],
  ...Object.fromEntries(['title-ko', 'title-en', 'text-ko', 'text-en'].map(n => [`/${n}.woff2`, [n + '.woff2', 'font/woff2']])),
};
const KINDS = 12, HATS = 10;   // chars.js의 동물과 모자 수
const MAX_PLAYERS = 60, MAX_ROOMS = 200, ROOM_LIFE = 3 * 60 * 60 * 1000;
const rooms = new Map();
const id = n => crypto.randomBytes(n).toString('hex');

function lanIps() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces()))
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254')) out.push(a.address);
  // 공유기에서 흔히 쓰는 주소를 앞으로
  return out.sort((a, b) => /^(192\.168|10\.)/.test(b) - /^(192\.168|10\.)/.test(a));
}
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function body(req) {
  return new Promise((ok, no) => {
    let s = '';
    req.setEncoding('utf8');
    req.on('data', d => { s += d; if (s.length > 200000) { no(new Error('big')); req.destroy(); } });
    req.on('end', () => { try { const v = JSON.parse(s || '{}'); ok(v && typeof v === 'object' ? v : {}); } catch (e) { no(e); } });
    req.on('error', no);
  });
}
function openStream(res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no', Connection: 'keep-alive' });
  res.write('retry: 1000\n\n');
}
const push = (res, obj) => { if (res) res.write('data: ' + JSON.stringify(obj) + '\n\n'); };
const pub = p => ({ id: p.id, name: p.name, kind: p.kind, hat: p.hat, color: p.color, on: !!p.stream });

const pick = (v, n, other) => Number.isInteger(v) && v >= 0 && v < n ? v : other % n;
const axis = v => Math.max(-100, Math.min(100, Number(v) | 0));

function newRoom() {
  let code;
  do code = String(crypto.randomInt(1000, 10000)); while (rooms.has(code));
  const r = { code, token: id(16), players: new Map(), host: null, all: { scr: 'lobby' }, dirty: new Map(), used: Date.now() };
  rooms.set(code, r);
  return r;
}

async function api(req, res, url) {
  const q = url.searchParams, p = url.pathname;
  if (p === '/api/info') return json(res, 200, { ok: true, ips: process.env.RENDER ? [] : lanIps(), port: PORT });
  if (req.method === 'POST' && p === '/api/room') {
    const b = await body(req), old = rooms.get(String(b.code));
    if (old && old.token === b.token) return json(res, 200, { code: old.code, token: old.token });
    if (rooms.size >= MAX_ROOMS) return json(res, 503, { error: '방이 너무 많습니다.' });
    const r = newRoom();
    return json(res, 200, { code: r.code, token: r.token });
  }
  const b = req.method === 'POST' ? await body(req) : {};
  const r = rooms.get(String(b.code || q.get('code')));
  if (!r) return json(res, 404, { error: '그런 방이 없어요. 숫자를 다시 확인해 주세요.' });
  r.used = Date.now();

  if (p === '/api/host/stream') {
    if (q.get('token') !== r.token) return json(res, 403, { error: 'no' });
    openStream(res);
    if (r.host) r.host.end();
    r.host = res;
    push(res, { t: 'players', list: [...r.players.values()].map(pub) });
    req.on('close', () => { if (r.host === res) r.host = null; });
    return;
  }
  if (p === '/api/host/send') {
    if (b.token !== r.token) return json(res, 403, { error: 'no' });
    if (b.all) { r.all = b.all; }
    for (const pl of r.players.values()) {
      const mine = b.each && b.each[pl.id];
      if (mine) pl.me = mine;
      if (b.all || mine) push(pl.stream, { all: b.all, me: mine });
    }
    const k = b.kick && r.players.get(b.kick);
    if (k) { push(k.stream, { kick: true }); if (k.stream) k.stream.end(); r.players.delete(k.id); r.dirty.delete(k.id); push(r.host, { t: 'leave', id: k.id }); }
    return json(res, 200, { ok: true });
  }
  if (p === '/api/join') {
    const name = String(b.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 8);
    if (!name) return json(res, 400, { error: '이름을 적어 주세요.' });
    if (r.players.size >= MAX_PLAYERS) return json(res, 403, { error: '방이 가득 찼어요.' });
    const n = r.count = (r.count || 0) + 1;
    const pl = { id: id(5), key: id(8), name, kind: pick(b.kind, KINDS, n), hat: pick(b.hat, HATS, 0), color: (n * 3 + Math.floor(n / 8)) % 10, stream: null, me: {}, seq: 0 };
    r.players.set(pl.id, pl);
    push(r.host, { t: 'join', p: pub(pl) });
    return json(res, 200, { id: pl.id, key: pl.key, name, kind: pl.kind, hat: pl.hat, color: pl.color });
  }
  const pl = r.players.get(String(b.id || q.get('id')));
  if (!pl || pl.key !== (b.key || q.get('key'))) return json(res, 410, { error: '다시 들어와 주세요.' });
  if (p === '/api/play/stream') {
    openStream(res);
    if (pl.stream) pl.stream.end();
    pl.stream = res;
    push(res, { all: r.all, me: pl.me });
    push(r.host, { t: 'on', id: pl.id, on: true });
    req.on('close', () => { if (pl.stream === res) { pl.stream = null; push(r.host, { t: 'on', id: pl.id, on: false }); } });
    return;
  }
  if (p === '/api/play/look') {
    pl.kind = pick(b.kind, KINDS, pl.kind); pl.hat = pick(b.hat, HATS, pl.hat);
    push(r.host, { t: 'look', id: pl.id, kind: pl.kind, hat: pl.hat });
    return json(res, 200, { ok: true });
  }
  if (p === '/api/play/input') {
    if (Number(b.seq) > pl.seq) {
      pl.seq = Number(b.seq);
      r.dirty.set(pl.id, [Math.max(0, Number(b.taps) | 0), b.hold ? 1 : 0, Number(b.pick) | 0, axis(b.jx), axis(b.jy), Number(b.emo) | 0, Number(b.en) | 0]);
    }
    return json(res, 200, { ok: true });
  }
  json(res, 404, { error: 'no' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    const f = PAGES[url.pathname];
    if (!f) { res.writeHead(302, { Location: '/' }); return res.end(); }
    res.writeHead(200, { 'Content-Type': f[1].startsWith('font') ? f[1] : f[1] + '; charset=utf-8', 'Cache-Control': /three|woff2/.test(f[0]) ? 'max-age=86400' : 'no-cache' });
    fs.createReadStream(path.join(PUB, f[0])).pipe(res);
  } catch (e) {
    if (!res.headersSent) json(res, 400, { error: '잘못된 요청입니다.' }); else res.end();
  }
});
server.keepAliveTimeout = 65000;

// 학생 조작을 모아서 0.05초마다 전자칠판으로 보냄
setInterval(() => {
  for (const r of rooms.values()) if (r.dirty.size && r.host) { push(r.host, { t: 'in', d: Object.fromEntries(r.dirty) }); r.dirty.clear(); }
}, 50);
setInterval(() => {
  for (const [c, r] of rooms) {
    if (r.host) { r.host.write(': \n\n'); r.used = Date.now(); }
    for (const p of r.players.values()) if (p.stream) p.stream.write(': \n\n');
    if (Date.now() - r.used > ROOM_LIFE) rooms.delete(c);
  }
}, 15000);

server.on('error', e => {
  console.log(e.code === 'EADDRINUSE' ? `\n이미 켜져 있습니다. 브라우저에서 http://localhost:${PORT}/host 를 여세요.\n` : e.message);
  process.exit(1);
});
server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  우리 반 운동회가 켜졌습니다. 이 창은 게임이 끝날 때까지 닫지 마세요.\n');
  console.log(`  전자칠판(선생님) : http://localhost:${PORT}/host`);
  for (const ip of lanIps()) console.log(`  학생             : http://${ip}:${PORT}`);
  console.log('');
});
