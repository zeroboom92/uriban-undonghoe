// 게임 규칙과 진행, 서버 통신
const rnd = (a, b) => a + Math.random() * (b - a), pickOne = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const P = new Map();                       // 참가자
let mode = null, phase = 'lobby', phaseT = 0, gameNo = 0, clock = 0, demo = false, shake = 0;
const list = () => [...P.values()];
const hasEnd = n => { const k = n.charCodeAt(n.length - 1) - 0xac00; return k >= 0 && k < 11172 && k % 28 > 0; };
const iga = n => n + (hasEnd(n) ? '이' : '가'), eun = n => n + (hasEnd(n) ? '은' : '는');

/* ---------- 소리 ---------- */
let ac = null, mute = false;
const audio = () => { if (!ac) try { ac = new AudioContext(); } catch {} if (ac && ac.state === 'suspended') ac.resume(); };
function tone(f, d = .12, type = 'triangle', v = .16, to) {
  if (!ac || mute) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(ac.destination); o.start(); o.stop(t + d);
}
function noise(d, v, f0) {
  if (!ac || mute) return;
  const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2;
  const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; l.type = 'lowpass'; l.frequency.value = f0; g.gain.value = v;
  s.connect(l).connect(g).connect(ac.destination); s.start();
}
const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .28, 'square', .08), i * 130));

/* ---------- 중계 자막 ---------- */
let capT = 0;
function say(t, weak) { if (weak && clock - capT < 2.6) return; capT = clock; $('say').textContent = t; fit(); }
function fit() { const p = $('say'), box = p.parentElement; p.style.fontSize = ''; const room = box.clientWidth * .92; if (p.offsetWidth > room) p.style.fontSize = 2.9 * room / p.offsetWidth + 'em'; }

/* ---------- 참가자 ---------- */
function addP(d) {
  if (P.has(d.id)) { P.get(d.id).on = d.on; return P.get(d.id); }
  const p = { on: false, ...d, taps: 0, seen: 0, hold: 0, pick: 0, x: rnd(120, 1480), y: rnd(560, 730), vx: rnd(-40, 40), ph: rnd(0, 6), me: {}, sent: '' };
  P.set(p.id, p);
  if (phase === 'lobby') say(`${p.name} 선수 입장!`); tone(660, .1);
  if (mode && phase !== 'result') mode.add(p, true);
  count(); return p;
}
const count = () => $('cnt').textContent = P.size + '명 입장';
const NICK = ['번개', '호두', '콩이', '구름', '감자', '별이', '탱탱볼', '초코', '바람', '젤리', '두부', '라면', '치즈', '햇님', '모찌', '도토리', '붕붕이', '꿀떡', '만두', '레몬'];
function bots(n) { const have = list().filter(p => p.bot).length; for (let i = have; i < have + n && i < 40; i++) addP({ id: 'bot' + i, bot: true, on: true, name: (NICK[i % 20]) + (i > 19 ? 2 : ''), kind: i % 8, color: (i * 3 + (i >> 3)) % 10 }); }

/* ---------- 통신 ---------- */
let room = null, sending = false, sentAll = '';
async function post(u, d) { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); if (!r.ok) throw new Error(r.status); return r.json(); }
async function sync() {
  if (!room || sending) return;
  const all = phase === 'lobby' ? { scr: 'lobby', msg: '준비 완료! 곧 시작해요', sub: '전자칠판에서 내 캐릭터를 찾아보세요' }
    : phase === 'result' ? { scr: 'result', msg: '수고했어요!' } : { ...mode.all(), no: gameNo };
  if (phase === 'count') { all.scr = 'wait'; }
  const a = JSON.stringify(all), each = {}, marks = []; let any = false;
  for (const p of P.values()) if (!p.bot) { const s = JSON.stringify(p.me); if (s !== p.sent) { each[p.id] = p.me; marks.push([p, s]); any = true; } }
  if (a === sentAll && !any) return;
  sending = true;
  try { await post('api/host/send', { code: room.code, token: room.token, all: a !== sentAll ? all : undefined, each }); sentAll = a; for (const [p, s] of marks) p.sent = s; } catch {}
  sending = false;
}
setInterval(sync, 80);
function onMsg(d) {
  if (d.t === 'players') { const ids = new Set(d.list.map(p => p.id)); for (const p of list()) if (!p.bot && !ids.has(p.id)) P.delete(p.id); d.list.forEach(addP); sentAll = ''; list().forEach(p => p.sent = ''); count(); }
  if (d.t === 'join') addP(d.p);
  if (d.t === 'leave') { P.delete(d.id); count(); }
  if (d.t === 'on') { const p = P.get(d.id); if (p) { p.on = d.on; if (!d.on) p.hold = 0; } }
  if (d.t === 'in') for (const k in d.d) { const p = P.get(k); if (p) [p.taps, p.hold, p.pick] = d.d[k]; }
}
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
   $('qr').innerHTML = '<canvas id="dq" width="300" height="300"></canvas>'; $('dq').getContext('2d').drawImage($('p-light'), 0, 60, 290, 290, 0, 0, 300, 300);
  $('url').textContent = '로봇 선수들과 먼저 해 보세요';
  bots(23); addP({ id: 'me', name: '나', kind: 1, color: 1, on: true });
  say('게임을 골라 보세요. 화면 오른쪽 아래 버튼이 학생 기기 역할을 합니다.');
}
function demoUI() {
  const d = $('demo'), g = demo && phase === 'play' ? mode.id : ''; if (d.dataset.g === g) return; d.dataset.g = g; d.hidden = !g; d.innerHTML = '';
  const me = P.get('me'); if (!g || !me) return;
  const mk = (t, f, up, bg) => { const b = document.createElement('button'); b.textContent = t; if (bg) b.style.background = bg; b.onpointerdown = e => { e.preventDefault(); f(); }; if (up) b.onpointerup = b.onpointerleave = up; d.append(b); };
  if (g === 'light') mk('꾹 눌러 걷기 (스페이스바)', () => me.hold = 1, () => me.hold = 0);
  if (g === 'tug') mk('당겨! 연타 (스페이스바)', () => me.taps++);
  if (g === 'bomb') ZONES.forEach((z, i) => mk(z.name, () => me.pick = i + 1, 0, z.dark));
}
addEventListener('keydown', e => { const m = P.get('me'); if (!demo || !m || phase !== 'play') return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { m.taps++; m.hold = 1; } } if (/^[1-4]$/.test(e.key)) m.pick = +e.key; });
addEventListener('keyup', e => { const m = P.get('me'); if (m && e.code === 'Space') m.hold = 0; });

/* ---------- 게임 1: 무궁화 꽃이 피었습니다 ---------- */
const CH = [...'무궁화 꽃이 피었습니다'];
const Light = {
  id: 'light', name: '무궁화 꽃이 피었습니다', limit: 120,
  init() { this.t = 0; this.place = 0; this.i = 0; list().forEach(p => this.add(p)); this.chant(); },
  add(p) { p.pr = 0; p.back = 0; p.rank = 0; p.stun = 0; p.lane = this.i++; p.lock = 0; p.nerve = rnd(.05, 1.2); p.speed = rnd(.75, 1.05); p.me = { msg: '술래가 돌아보면 손을 떼세요!' }; },
  chant() { this.st = 'chant'; this.n = 0; this.pace = rnd(.13, .36); this.next = .4; this.face = 0; },
  all: () => ({ scr: 'hold', sub: '술래는 전자칠판에 있어요' }),
  update(dt) {
    this.t += dt; this.next -= dt;
    if (this.st === 'chant' && this.next <= 0) {
      if (this.n < CH.length) { this.n++; if (CH[this.n - 1] !== ' ') tone([523, 659, 659, 0, 587, 587, 0, 523, 659, 587, 523, 440][this.n - 1] || 523, .16, 'triangle', .2); this.next = this.pace * rnd(.6, 1.5); if (this.n === 6 && Math.random() < .5) this.pace = rnd(.08, .45); }
      else { this.st = 'watch'; this.w = 0; this.hit = 0; tone(180, .35, 'sawtooth', .14, 90); this.next = rnd(2, 3); list().forEach(p => p.nerve = rnd(.05, 1.2)); }
    } else if (this.st === 'watch') {
      this.w += dt; this.face = Math.min(1, this.w / .25);
      if (this.next <= 0) { if (!this.hit) say(pickOne(['아무도 안 걸렸습니다! 대단한 집중력입니다!', '모두 얼음! 술래가 아쉬워합니다.'])); this.chant(); }
    }
    for (const p of P.values()) {
      if (p.pr === undefined) continue;
      if (p.bot) p.hold = !p.rank && (this.st === 'chant' ? 1 : this.w < p.nerve);
      if (p.lock && !p.hold) p.lock = 0;
      p.stun = Math.max(0, p.stun - dt);
      if (p.back > 0) { const d = Math.min(p.back, dt * .6); p.pr -= d; p.back -= d; continue; }
      p.mv = p.hold && !p.lock && !p.rank && this.st !== 'x';
      if (!p.mv) continue;
      if (this.st === 'watch' && this.w > 1.1) {            // 1.1초는 반응·통신 여유. 인터넷 서버에서 30명이 동시에 손을 뗄 때 0.25~0.5초 늦게 도착함
        p.lock = 1; p.stun = 1.6; p.back = Math.min(p.pr, .3); this.hit++; p.mv = false; if (this.hit === 1) View.zoom(p, '적발!');
        p.me = { msg: '걸렸다! 손을 떼고 다시 출발!', sad: 1, buzz: Math.random() }; setTimeout(() => { if (!p.rank && phase === 'play' && mode === Light) p.me = { msg: '다시 도전! 술래를 잘 보세요' }; }, 2500);
        tone(300, .3, 'square', .07, 120);
        say(this.hit > 1 ? `${p.name} 외 ${this.hit - 1}명 적발! 무더기로 걸렸습니다!` : `아! ${iga(p.name)} 움직였습니다! 술래가 봤어요!`);
        continue;
      }
      p.pr += dt / 21 * (p.bot ? p.speed : 1); p.ph += dt * 12;
      if (p.pr >= 1) { p.pr = 1; p.rank = ++this.place; p.me = { msg: `${p.rank}등으로 도착!`, happy: 1, done: 1, buzz: 1 }; View.spray(10.5, 1, View.LZ(p, Math.max(12, this.i)), 22, COLORS, 5); if (p.rank < 4) View.zoom(p, `${p.rank}등`); tone(880, .3); say(p.rank === 1 ? `${iga(p.name)} 1등으로 들어왔습니다!!` : `${p.name} 도착! ${p.rank}등입니다!`); }
    }
    const l = list().filter(p => !p.rank).sort((a, b) => b.pr - a.pr);
    if (this.st === 'chant' && l.length > 1 && l[0].pr > .1) say(l[0].pr - l[1].pr < .02 ? `${l[0].name}, ${l[1].name} 나란히 앞서갑니다!` : pickOne([`${iga(l[0].name)} 맨 앞에서 달립니다!`, `${l[l.length - 1].name} 선수, 아직 늦지 않았습니다!`]), true);
    if (!l.length || this.t > this.limit) finish(list().sort((a, b) => (a.rank || 999) - (b.rank || 999) || b.pr - a.pr), p => p.rank ? `${p.rank}등 도착` : `${Math.round(p.pr * 100)}%`);
  },
};

/* ---------- 게임 2: 줄다리기 ---------- */
const Tug = {
  id: 'tug', name: '우리 반 줄다리기', limit: 30,
  init() { this.win = [0, 0]; this.size = [0, 0]; list().sort(() => Math.random() - .5).forEach(p => this.add(p)); this.round(); },
  add(p) { const t = this.size[0] <= this.size[1] ? 0 : 1; p.team = t; p.slot = this.size[t]++; p.seen = p.taps; p.sum = 0; p.r = 0; p.al = 8; p.sp = rnd(3.5, 7); p.me = { team: t, msg: `나는 ${TN[t]}!` }; },
  round() { this.pos = 0; this.t = 0; this.rate = [0, 0]; this.rest = 0; this.fever = false; list().forEach(p => { p.seen = p.taps; p.r = 0; }); },
  all() { return { scr: this.rest ? 'wait' : 'tap', msg: '당겨라!', sub: this.rest ? '' : '빠르게 여러 번 누르세요' }; },
  update(dt) {
    if (this.rest) { this.rest -= dt; if (this.rest <= 0) { if (Math.max(...this.win) >= 2) return this.end(); this.round(); say(`${this.win[0] + this.win[1] + 1}번째 판 시작!`); tone(1200, .4, 'square', .07); } return; }
    this.t += dt; const left = this.limit - this.t; const got = [0, 0], n = [0, 0];
    if (left < 10 && !this.fever) { this.fever = true; say('마지막 10초! 힘이 두 배가 됩니다!'); tone(700, .5, 'square', .08, 1400); }
    for (const p of P.values()) {
      if (p.team === undefined) continue;
      if (p.bot && Math.random() < p.sp * dt * (1 + .4 * Math.sin(clock * .7 + p.ph))) p.taps++;
      if (p.taps < p.seen) p.seen = p.taps;
      p.al = Math.min(8, p.al + dt * 14); const k = Math.min(p.taps - p.seen, Math.floor(p.al)); p.al -= k; p.seen = p.taps; p.sum += k; p.r += k; p.r *= Math.exp(-dt * 3);
      got[p.team] += k; if (p.on) n[p.team]++;
    }
    for (const i of [0, 1]) this.rate[i] += ((got[i] / Math.max(1, n[i]) / dt) - this.rate[i]) * Math.min(1, dt * 2.5);   // 인원이 달라도 1인당 평균으로 겨룸
    this.pos += (this.rate[1] - this.rate[0]) * dt * .06 * (this.fever ? 2 : 1);
    const d = this.pos, lead = d < 0 ? 0 : 1;
    if (Math.abs(d) > .12) say(Math.abs(d) > .7 ? `${TN[lead]}, 승리가 눈앞입니다!` : pickOne([`${TN[lead]}이 조금씩 끌고 갑니다!`, `${TN[1 - lead]}, 힘을 내야 합니다!`, `${TN[lead]} 쪽으로 줄이 움직입니다!`]), true); else say(pickOne(['팽팽합니다! 줄이 꼼짝도 안 합니다!', '두 팀 모두 엄청난 힘입니다!']), true);
    if (Math.abs(d) >= 1 || left <= 0) { const w = d < 0 ? 0 : 1; this.win[w]++; this.rest = 4; this.last = w; say(`${TN[w]}이 이겼습니다! ${this.win[0]} 대 ${this.win[1]}!`); fanfare(); View.spray(w ? 7 : -7, 1, 0, 90, [TC[w], '#fff', SUN], 8, { w: 4 }); View.spray(0, .2, 0, 60, ['#4cc3f0', '#d5f3ff'], 6, { w: 1 }); list().forEach(p => { if (p.team !== undefined) p.me = { team: p.team, msg: p.team === w ? '이겼다!' : '다음 판엔 이기자!', happy: p.team === w, sad: p.team !== w }; }); setTimeout(() => list().forEach(p => { if (phase === 'play' && mode === Tug && p.team !== undefined) p.me = { team: p.team, msg: `${TN[p.team]} 파이팅!` }; }), 3900); }
  },
  end() { const w = this.win[0] > this.win[1] ? 0 : 1; finish(list().filter(p => p.team === w).sort((a, b) => b.sum - a.sum), p => `${p.sum}번 당김`, `${TN[w]} 우승!`, p => p.team === w); },
};

/* ---------- 게임 3: 폭탄 피하기 ---------- */
const ZX = i => 190 + i % 2 * 620, ZY = i => 120 + (i >> 1) * 325, ZW = 600;
const Bomb = {
  id: 'bomb', name: '폭탄 피하기', rounds: 8,
  init() { this.r = 0; list().forEach(p => this.add(p)); this.next(); },
  add(p, late) { p.pts = 0; p.pick = 0; p.z = 0; p.dead = false; p.bx = rnd(700, 900); p.by = rnd(400, 480); p.streak = 0; p.me = { msg: late ? '바로 참가하세요!' : '색을 골라 도망치세요!' }; p.think = rnd(.5, 5); },
  next() { this.r++; this.st = 'run'; this.t = 7; this.tick = 7; this.hit = []; this.n = this.r <= 3 ? 1 : this.r <= 6 ? 2 : 3; list().forEach(p => { p.dead = false; p.think = rnd(.5, 5); if (p.pts !== undefined && !p.bot) p.me = { msg: `점수 ${p.pts}점. 어디로 갈까요?` }; }); say(this.r === this.rounds ? '마지막 판! 안전한 곳은 한 칸뿐입니다!' : `${this.r}번째 판! 이번엔 폭탄이 ${this.n}개입니다!`); },
  all() { return { scr: 'pick', lock: this.st !== 'run', sub: `${this.r}/${this.rounds}판, 살아남으면 ${this.n}점` }; },
  update(dt) {
    this.t -= dt; const l = list().filter(p => p.pts !== undefined);
    if (this.st === 'run') {
      for (const p of l) { if (p.bot && (p.think -= dt) < 0) { p.pick = 1 + Math.floor(rnd(0, 4)); p.think = rnd(1.5, 6); } p.z = p.pick; }
      if (this.t < this.tick - 1) { this.tick--; tone(this.tick <= 3 ? 900 : 600, .07, 'square', .06); }
      const cn = [0, 1, 2, 3].map(i => l.filter(p => p.z === i + 1).length), mx = Math.max(...cn), mi = cn.indexOf(mx); if (mx > 2 && this.t < 4.5) say(pickOne([`${ZONES[mi].name} 칸에 ${mx}명! 우르르 몰립니다!`, `${ZONES[cn.indexOf(Math.min(...cn))].name} 칸이 가장 한산합니다. 과연?`]), true);
      if (this.t <= 0) { this.st = 'fall'; this.t = 1.5; this.hit = [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, this.n); tone(1300, 1.4, 'sine', .1, 200); say('폭탄이 떨어집니다!'); }
    } else if (this.st === 'fall' && this.t <= 0) {
      this.st = 'boom'; this.t = 3.4; shake = .5; noise(1.1, .7, 700); this.hit.forEach(View.boom);
      let safe = 0, last; for (const p of l) { p.dead = !p.z || this.hit.includes(p.z - 1); if (p.dead) { p.streak = 0; p.me = { msg: p.z ? '펑! 다음 판에 만나요' : '칸을 못 골랐어요!', sad: 1, buzz: this.r + 1 }; } else { safe++; last = p; p.pts += this.n; p.streak++; p.me = { msg: `살았다! +${this.n}점 (모두 ${p.pts}점)`, happy: 1 }; } }
      const hot = l.find(p => p.streak >= 4); say(!safe ? '전원 폭발! 이런 일이!' : safe === 1 ? `단 한 명! ${iga(last.name)} 살아남았습니다!` : hot && Math.random() < .6 ? `${hot.name} 선수, ${hot.streak}번 연속 생존입니다!` : safe === l.length ? '전원 생존! 믿을 수가 없습니다!' : `${l.length}명 중 ${safe}명이 살아남았습니다!`);
    } else if (this.st === 'boom' && this.t <= 0) { if (this.r >= this.rounds) return finish(l.sort((a, b) => b.pts - a.pts), p => p.pts + '점'); this.next(); }
    // 고른 칸 안에서 자리 잡기
    for (let z = 0; z <= 4; z++) { const g = l.filter(p => p.z === z), cols = g.length > 18 ? 10 : 6, gw = z ? ZW - 60 : 340; g.forEach((p, i) => { const rows = Math.ceil(g.length / cols), row = Math.floor(i / cols), inRow = Math.min(cols, g.length - row * cols); const cx = z ? ZX(z - 1) + 300 : 800, cy = z ? ZY(z - 1) + 165 : 437; const tx = cx + (i % cols - (inRow - 1) / 2) * gw / cols, ty = cy + (row - (rows - 1) / 2) * Math.min(88, 230 / rows); p.tx0 = tx; p.mvb = Math.hypot(tx - p.bx, ty - p.by) > 6; const k = 1 - Math.exp(-dt * 6); p.bx += (tx - p.bx) * k; p.by += (ty - p.by) * k; }); }
  },
};
const MODES = { light: Light, tug: Tug, bomb: Bomb };

/* ---------- 진행 ---------- */
let result = null, confT = 0;
function ui() { $('lobby').hidden = phase !== 'lobby'; $('res').hidden = phase !== 'result'; $('stop').hidden = phase === 'lobby' || phase === 'result'; $('bots').hidden = phase !== 'lobby'; demoUI(); }
function start(id) {
  audio(); if (!P.size) return say('아직 선수가 없습니다. QR로 들어오거나 연습 로봇을 넣어 주세요.');
  for (const p of P.values()) { delete p.pr; delete p.team; delete p.pts; p.hold = 0; p.pick = 0; p.me = {}; }
  mode = MODES[id]; gameNo++; mode.init(); phase = 'count'; phaseT = 3.6;  result = null; say(`${mode.name}, 곧 시작합니다!`); ui();
}
function finish(rank, label, title, winner) {
  phase = 'result'; phaseT = 0; result = { rank, label, title: title || (rank[0] ? `${rank[0].name} 우승!` : '경기 끝!') };
  list().forEach(p => { const i = rank.indexOf(p); p.me = winner ? { msg: winner(p) ? '우리 팀 우승!' : '멋진 승부였어요!', team: p.team, happy: 1 } : i < 0 ? {} : { msg: `최종 ${i + 1}등! ${label(p)}`, happy: 1 }; });
  say(winner ? `${result.title} 가장 많이 당긴 선수는 ${rank[0]?.name ?? ''}입니다!` : `오늘의 우승은 ${rank[0]?.name ?? ''}! 모두에게 박수 부탁드립니다!`); fanfare(); View.confetti(); confT = 0; ui();
}
function lobby() { phase = 'lobby'; mode = null; list().forEach(p => p.me = {});  say('다음 경기를 골라 주세요!'); ui(); }
let prev = performance.now();
function frame(now) {
  const dt = clamp((now - prev) / 1000, .001, .05); prev = now; clock += dt;
  if (phase === 'count') { const b = Math.ceil(phaseT); phaseT -= dt; if (Math.ceil(phaseT) !== b) tone(phaseT > 0 ? 520 : 1040, phaseT > 0 ? .15 : .5, 'square', .08); if (phaseT <= 0) { phase = 'play'; say('시작!'); ui(); } } else if (phase === 'play') mode.update(dt);
  shake = Math.max(0, shake - dt);
  if (phase === 'lobby') for (const p of list()) { p.x += p.vx * dt; if (p.x < 70 || p.x > 1530) { p.vx *= -1; p.x = clamp(p.x, 70, 1530); } p.ph += dt * 8; }
  if (phase === 'result' && (confT += dt) > 5) { confT = 0; View.confetti(); }
  View.draw(dt, phase, mode, list(), result, phaseT, shake * 2);
  requestAnimationFrame(frame);
}
$('cards').onclick = e => { const b = e.target.closest('button'); if (b) start(b.dataset.g); };
$('again').onclick = () => start(mode.id); $('home').onclick = lobby; $('stop').onclick = lobby;
$('bots').onclick = () => { audio(); if (list().some(p => p.bot)) { list().forEach(p => p.bot && P.delete(p.id)); count(); } else bots(20); $('bots').textContent = list().some(p => p.bot) ? '연습 로봇 빼기' : '연습 로봇 넣기'; };
$('snd').onclick = () => { audio(); mute = !mute; $('snd').textContent = mute ? '소리 꺼짐' : '소리 켜짐'; };
$('full').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => {}); };
// 대기실에서 캐릭터를 누르면 내보내기
let target = null;
$('stage').addEventListener('click', e => { if (phase !== 'lobby' || e.target !== cv) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.width * W; target = View.pick(x, y).filter(p => !p.bot && p.id !== 'me').pop(); if (target) { $('askT').textContent = `${target.name} 선수를 내보낼까요?`; $('ask').hidden = false; } });
$('askN').onclick = () => $('ask').hidden = true;
$('askY').onclick = () => { $('ask').hidden = true; if (target && room) post('api/host/send', { code: room.code, token: room.token, kick: target.id }).catch(() => {}); };
addEventListener('resize', fit);
ui(); requestAnimationFrame(frame); connect().then(() => { if (demo) $('bots').textContent = '연습 로봇 빼기'; });
