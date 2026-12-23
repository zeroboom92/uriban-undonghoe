// 참가자, 서버 통신, 경기 진행. 게임별 규칙은 modes.js에 있다.
const P = new Map();                       // 참가자
let mode = null, phase = 'lobby', phaseT = 0, gameNo = 0, clock = 0, demo = false, shake = 0, slowT = 0;
let wins = [0, 0];                         // 오늘 홍팀과 청팀이 이긴 횟수
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const list = () => [...P.values()];
const hasEnd = n => { const k = n.charCodeAt(n.length - 1) - 0xac00; return k >= 0 && k < 11172 && k % 28 > 0; };
const iga = n => n + (hasEnd(n) ? '이' : '가');
const slowmo = s => { slowT = Math.max(slowT, s); }, feed = (t, k) => Stage.feed(t, k);

/* ---------- 중계 자막 ---------- */
let capT = 0;
function say(t, weak) { if (weak && clock - capT < 2.8) return; capT = clock; const s = $('say'); s.textContent = t; fit(); if (!weak) { speak(t); s.parentElement.classList.remove('bump'); void s.offsetWidth; s.parentElement.classList.add('bump'); } }
function fit() { const p = $('say'), box = p.parentElement; p.style.fontSize = ''; const room = box.clientWidth * .92; if (p.offsetWidth > room) p.style.fontSize = 2.9 * room / p.offsetWidth + 'em'; }

/* ---------- 참가자 ---------- */
const small = () => { const n = [0, 0]; for (const p of P.values()) n[p.team]++; return n[0] <= n[1] ? 0 : 1; };
function addP(d) {
  if (P.has(d.id)) { const p = P.get(d.id); p.on = d.on; p.kind = d.kind; p.hat = d.hat || 0; return p; }
  const p = { on: false, hat: 0, ...d, team: small(), taps: 0, seen: 0, hold: 0, pick: 0, jx: 0, jy: 0, en: 0, ph: rnd(0, 6), dir: 0, think: 0, me: {}, sent: '' };
  place(p, rnd(-10, 10), rnd(.9, 2.7)); p.hop = 6; P.set(p.id, p);
  if (phase === 'lobby') { say(`${p.name} 선수, ${TN[p.team]}으로 입장!`, p.bot); Sfx.pop(); }
  if (mode && phase !== 'result') mode.add(p, true);
  count(); return p;
}
const count = () => { $('cnt').textContent = P.size + '명 입장'; $('n0').textContent = inTeam(0).length + '명'; $('n1').textContent = inTeam(1).length + '명'; };
const NICK = ['번개', '호두', '콩이', '구름', '감자', '별이', '탱탱볼', '초코', '바람', '젤리', '두부', '라면', '치즈', '햇님', '모찌', '도토리', '붕붕이', '꿀떡', '만두', '레몬'];
function bots(n) { const have = list().filter(p => p.bot).length; for (let i = have; i < have + n && i < 40; i++) addP({ id: 'bot' + i, bot: true, on: true, name: (NICK[i % 20]) + (i > 19 ? 2 : ''), kind: i % 12, hat: i * 7 % 10, color: (i * 3 + (i >> 3)) % 10 }); }
function shuffle() { list().sort(() => Math.random() - .5).forEach((p, i) => p.team = i % 2); count(); say('팀을 새로 섞었습니다! 내 옷 색을 확인하세요!'); Sfx.whistle(); }
function emote(p, i) { if (p.emo && p.emo.t > 1.6) return; p.emo = { i, t: i ? 2.6 : 3.2 }; if (i) Sfx.pop(); else tone(880, .1, 'sine', .08, 1320); }

/* ---------- 통신 ---------- */
let room = null, sending = false, sentAll = '';
async function post(u, d) { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); if (!r.ok) throw new Error(r.status); return r.json(); }
const meOf = p => ({ team: p.team, ...p.me, ...(phase === 'play' && mode.live ? mode.live(p) : null) });
async function sync() {
  if (!room || sending) return;
  const all = phase === 'lobby' ? { scr: 'lobby', msg: '운동장을 돌아다녀 보세요!', sub: '동물과 모자도 바꿀 수 있어요' }
    : phase === 'result' ? { scr: 'result', msg: '수고했어요!' } : phase === 'count' ? { scr: 'ready', name: mode.name, msg: mode.how } : mode.all();
  all.no = gameNo;
  const a = JSON.stringify(all), each = {}, marks = []; let any = false;
  for (const p of P.values()) if (!p.bot) { const m = meOf(p), s = JSON.stringify(m); if (s !== p.sent) { each[p.id] = m; marks.push([p, s]); any = true; } }
  if (a === sentAll && !any) return;
  sending = true;
  try { await post('api/host/send', { code: room.code, token: room.token, all: a !== sentAll ? all : undefined, each }); sentAll = a; for (const [p, s] of marks) p.sent = s; } catch {}
  sending = false;
}
setInterval(sync, 90);
function onMsg(d) {
  if (d.t === 'players') { const ids = new Set(d.list.map(p => p.id)); for (const p of list()) if (!p.bot && !ids.has(p.id)) P.delete(p.id); d.list.forEach(addP); sentAll = ''; list().forEach(p => p.sent = ''); count(); }
  if (d.t === 'join') addP(d.p);
  if (d.t === 'look') { const p = P.get(d.id); if (p) { if (p.kind !== d.kind || p.hat !== d.hat) { p.kind = d.kind; p.hat = d.hat; if (phase === 'lobby') { hop(p); Stage.puff.spray(p.x3, 1, p.z3, 8, ['#fff', SUN], 3, { g: 3, life: .4 }); } } } }
  if (d.t === 'leave') { P.delete(d.id); count(); }
  if (d.t === 'on') { const p = P.get(d.id); if (p) { p.on = d.on; if (!d.on) p.hold = p.jx = p.jy = 0; } }
  if (d.t === 'in') for (const k in d.d) { const p = P.get(k); if (!p) continue; const v = d.d[k], en = v[6] || 0; [p.taps, p.hold, p.pick, p.jx, p.jy] = [v[0], v[1], v[2], v[3] || 0, v[4] || 0]; if (en !== p.en) { p.en = en; emote(p, clamp(v[5] | 0, 0, EMOTES.length - 1)); } }
}
const hop = p => { if (!p.hop) { p.hop = .01; p.hv = 9; Sfx.jump(); } };
function link(base) {
  const u = `${base}/#${room.code}`; $('url').textContent = base.replace(/^https?:\/\//, '');
  const q = qrcode(0, 'M'); q.addData(u); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}
async function connect() {
  let info;
  try { const r = await fetch('api/info'); info = await r.json(); if (!info.ok) throw 0; } catch { return startDemo(); }
  let old = {}; try { old = JSON.parse(sessionStorage.undongHost || '{}'); } catch {}
  room = await post('api/room', old); try { sessionStorage.undongHost = JSON.stringify(room); } catch {}
  $('code').textContent = room.code;
  if (/^(localhost|127\.)/.test(location.hostname) && info.ips.length) {
    link(`http://${info.ips[0]}:${info.port}`);
    if (info.ips.length > 1) { const s = $('ip'); s.hidden = false; info.ips.forEach(i => s.add(new Option('접속 주소 바꾸기: ' + i, i))); s.onchange = () => link(`http://${s.value}:${info.port}`); }
  } else link(location.origin);
  const es = new EventSource(`api/host/stream?code=${room.code}&token=${room.token}`);
  es.onmessage = e => onMsg(JSON.parse(e.data));
  es.onerror = () => { say('연결이 끊겼습니다. 다시 연결하는 중입니다.'); if (es.readyState === 2) setTimeout(() => location.reload(), 2500); };
}
// 서버 없이 열면 로봇들과 해 보는 미리 보기
function startDemo() {
  demo = true; $('codeT').textContent = '미리 보기'; $('code').textContent = '체험';
  $('qr').innerHTML = '<canvas id="dq" width="300" height="300"></canvas>'; $('dq').getContext('2d').drawImage($('p-light'), 100, 0, 340, 340, 0, 0, 300, 300);
  $('url').textContent = '로봇 선수들과 먼저 해 보세요';
  bots(23); addP({ id: 'me', name: '나', kind: 1, color: 1, hat: 1, on: true });
  say('게임을 골라 보세요. 방향키와 스페이스바가 학생 기기 역할을 합니다.');
}
const keys = {}, ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function demoKeys() { const m = P.get('me'); if (!m) return; let x = 0, y = 0; for (const k in ARROW) if (keys[k]) { x += ARROW[k][0]; y += ARROW[k][1]; } const d = Math.hypot(x, y) || 1; m.jx = x / d * 100; m.jy = y / d * 100; }
addEventListener('keydown', e => { const m = P.get('me'); if (!demo || !m) return; if (ARROW[e.key]) { e.preventDefault(); keys[e.key] = 1; demoKeys(); } if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { if (mode === Gourd) m.jx = Gourd.sway(m.team) * 100; m.taps++; m.hold = 1; if (phase === 'lobby') hop(m); } } });
addEventListener('keyup', e => { const m = P.get('me'); if (!m) return; if (ARROW[e.key]) { keys[e.key] = 0; demoKeys(); } if (e.code === 'Space') m.hold = 0; });

/* ---------- 진행 ---------- */
let result = null, confT = 0;
function ui() {
  $('lobby').hidden = phase !== 'lobby'; $('res').hidden = phase !== 'result'; $('stop').hidden = phase === 'lobby' || phase === 'result'; $('bots').hidden = $('mix').hidden = $('voice').hidden = $('full').hidden = phase !== 'lobby';
  $('w0').textContent = wins[0]; $('w1').textContent = wins[1]; Music.play(phase === 'lobby' ? 'lobby' : phase === 'result' ? 'result' : mode.id); if (bgm) bgm.gain.value = .5;
}
function start(id) {
  audio(); if (!P.size) return say('아직 선수가 없습니다. QR로 들어오거나 연습 로봇을 넣어 주세요.');
  for (const p of P.values()) { p.hold = p.pick = p.jx = p.jy = 0; p.me = {}; p.emo = null; p.lead = p.run = false; p.seen = p.taps; p.dir = 0; }
  slowT = 0; Stage.clear(); mode = MODES[id]; gameNo++; mode.init(); phase = 'count'; phaseT = 7; result = null; ui(); say(`${mode.name}! ${mode.how}`);
}
// r: rank 순위, label 기록, title 제목, tw 이긴 팀(-1은 무승부), award 상 이름
function finish(r) {
  phase = 'result'; phaseT = 0; result = { title: r.rank[0] ? `${r.rank[0].name} 우승!` : '경기 끝!', ...r, step: 0 }; if (r.tw >= 0) wins[r.tw]++;
  r.rank.forEach((p, i) => { p.aw = r.award(p); p.lead = p.run = false; p.jx = p.jy = 0; p.emo = null; p.me = { msg: p.aw, rank: i + 1, of: r.rank.length, rec: r.label(p), win: r.tw === p.team ? 1 : r.tw < 0 ? -1 : 0, happy: 1 }; });
  say('시상식을 시작하겠습니다!'); Sfx.roll(4.6); ui();
}
// 3등, 2등, 1등 순서로 발표
function ceremony(dt) {
  phaseT += dt; const r = result, at = [1.4, 2.8, 4.7];
  if (r.step < 3 && phaseT > at[r.step]) { const i = 2 - r.step, p = r.rank[i]; r.step++; if (p) { Sfx.crash(); View.crown(i); shake = i ? .15 : .5; if (i) say(`${i + 1}등, ${p.name}!`); else { Sfx.fanfare(); Sfx.cheer(.3, 3.5); View.confetti(); slowmo(.8); say(`1등은 ${p.name}! ${r.tw >= 0 ? `이번 경기는 ${TN[r.tw]} 승리입니다!` : '두 팀은 무승부입니다!'}`); } } }
  if (phaseT > 8.5 && (confT += dt) > 3.6) { confT = 0; if (Math.random() < .5) View.confetti(); const p = pickOne(list()); if (p && p.aw) say(`${p.name} 선수에게 ${p.aw}을 드립니다!`); }
}
function lobby() { phase = 'lobby'; mode = null; slowT = 0; Stage.clear(); list().forEach(p => { p.me = {}; p.jx = p.jy = 0; p.lead = false; p.seen = p.taps; p.emo = null; place(p, rnd(-10, 10), rnd(.9, 2.7)); }); say(wins[0] + wins[1] ? `지금까지 홍팀 ${wins[0]}승, 청팀 ${wins[1]}승! 다음 경기를 골라 주세요!` : '다음 경기를 골라 주세요!'); ui(); }
function yard(dt) {   // 게임 카드와 자막 사이에 보이는 띠 안에서만 돌아다님
  for (const p of P.values()) {
    if (p.bot && (p.think -= dt) < 0) { p.think = rnd(1, 4); const go = Math.random() < .55; p.jx = go ? rnd(-90, 90) : 0; p.jy = go ? rnd(-50, 50) : 0; if (Math.random() < .3) hop(p); if (Math.random() < .12) emote(p, 1 + Math.floor(rnd(0, 5))); }
    if (p.taps !== p.seen) { p.seen = p.taps; hop(p); }
    drive(p, dt, 5.2, 10); if (Math.abs(p.x3) > 11.6) { p.x3 = Math.sign(p.x3) * 11.6; if (p.bot) p.jx *= -1; } p.z3 = clamp(p.z3, .7, 2.9);
  }
  apart(list(), .95);
}
let prev = performance.now();
function frame(t) {
  const real = clamp((t - prev) / 1000, .001, .05); prev = t; slowT = Math.max(0, slowT - real); const dt = real * (slowT > 0 && !calm ? .3 : 1); clock += dt;
  if (slowT > 0 && !calm) Stage.mood.lines = Math.max(Stage.mood.lines, .5);
  if (phase === 'count') { const b = Math.ceil(phaseT); phaseT -= real; const n = Math.ceil(phaseT); if (n !== b && n <= 3) { if (n > 0) { tone(520, .16, 'square', .1); speak(['', '하나', '둘', '셋'][n], true); } else { Sfx.whistle(); Sfx.cheer(.12, 1); } } if (phaseT <= 0) { phase = 'play'; list().forEach(p => p.seen = p.taps); say('시작!'); ui(); } }
  else if (phase === 'play') mode.update(dt); else if (phase === 'lobby') yard(dt); else ceremony(real);
  for (const p of P.values()) if (p.emo && (p.emo.t -= real) <= 0) p.emo = null;
  if (phase === 'play' && mode.live && mode !== Light && !(mode === Paint && mode.fever)) { const s = p => p.pts ?? 0, best = mode === Tug || mode === Gourd || mode === Paint ? null : list().reduce((a, p) => s(p) > (a ? s(a) : 0) ? p : a, null); for (const p of P.values()) p.lead = p === best; }
  shake = calm ? 0 : Math.max(0, shake - real);
  View.draw(dt, real); requestAnimationFrame(frame);
}
$('cards').onclick = e => { const b = e.target.closest('button'); if (b) start(b.dataset.g); };
$('again').onclick = () => start(mode.id); $('home').onclick = lobby; $('stop').onclick = lobby; $('mix').onclick = () => { audio(); shuffle(); };
$('bots').onclick = () => { audio(); if (list().some(p => p.bot)) { list().forEach(p => p.bot && P.delete(p.id)); count(); } else bots(20); $('bots').textContent = list().some(p => p.bot) ? '로봇 빼기' : '로봇 넣기'; };
const sndUi = () => { $('snd').textContent = mute ? '소리 꺼짐' : '소리 켜짐'; $('voice').textContent = voiceOn ? '음성 켜짐' : '음성 꺼짐'; }; sndUi();
$('snd').onclick = () => { audio(); setMute(!mute); sndUi(); }; $('voice').onclick = () => { audio(); setVoice(!voiceOn); sndUi(); };
$('full').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => {}); };
addEventListener('pointerdown', audio);
// 대기실에서 캐릭터를 누르면 내보내기
let target = null;
$('stage').addEventListener('click', e => { if (phase !== 'lobby' || e.target !== cv) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.width * W; target = View.pick(x, y).filter(p => !p.bot && p.id !== 'me').pop(); if (target) { $('askT').textContent = `${target.name} 선수를 내보낼까요?`; $('ask').hidden = false; } });
$('askN').onclick = () => $('ask').hidden = true;
$('askY').onclick = () => { $('ask').hidden = true; if (target && room) post('api/host/send', { code: room.code, token: room.token, kick: target.id }).catch(() => {}); };
addEventListener('resize', fit);
ui(); requestAnimationFrame(frame); connect().then(() => { if (demo) $('bots').textContent = '로봇 빼기'; });
