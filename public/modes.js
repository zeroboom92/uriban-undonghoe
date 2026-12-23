// 게임 6개의 규칙. 그리기는 view.js가 맡는다.
// 각 게임: id, name, how(학생 안내), init, add(중간 입장 포함), all(학생 화면), update. live(p)는 학생 화면에 보일 점수
const rnd = (a, b) => a + Math.random() * (b - a), pickOne = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), near = (a, b) => Math.hypot(a.x3 - b.x3, a.z3 - b.z3);
const avg = (t, f) => { const l = list().filter(p => p.team === t); return l.length ? l.reduce((s, p) => s + f(p), 0) / l.length : 0; };
const better = f => { const a = avg(0, f), b = avg(1, f); return Math.abs(a - b) < 1e-6 ? -1 : a > b ? 0 : 1; };
const inTeam = t => list().filter(p => p.team === t);

/* 조이스틱으로 움직이기: sp 최고 속도, acc 반응 빠르기(작으면 미끄러움) */
function drive(p, dt, sp, acc) {
  const k = 1 - Math.exp(-dt * acc); p.ux += (p.jx / 100 * sp - p.ux) * k; p.uz += (p.jy / 100 * sp - p.uz) * k; p.x3 += p.ux * dt; p.z3 += p.uz * dt;
  const v = Math.hypot(p.jx, p.jy) > 10 ? Math.hypot(p.ux, p.uz) : 0; p.run = v > .6;
  if (p.run) { p.ph += dt * (4 + v * 2.1); turnTo(p, Math.atan2(p.jx, p.jy), dt); } else turnTo(p, 0, dt * .35);
  if (p.hop > 0 || p.hv > 0) { p.hv -= dt * 24; p.hop = Math.max(0, p.hop + p.hv * dt); if (!p.hop) p.hv = 0; }
}
function turnTo(p, a, dt) { let d = (a - p.dir) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; p.dir += d * (1 - Math.exp(-dt * 13)); }
const fence = (p, x, z) => { if (Math.abs(p.x3) > x) { p.x3 = Math.sign(p.x3) * x; p.ux = 0; } if (Math.abs(p.z3) > z) { p.z3 = Math.sign(p.z3) * z; p.uz = 0; } };
function apart(l, r) { for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], x = b.x3 - a.x3, z = b.z3 - a.z3, d = Math.hypot(x, z); if (d < r && d > .001) { const k = (r - d) / d * .18; a.x3 -= x * k; a.z3 -= z * k; b.x3 += x * k; b.z3 += z * k; } } }
const aimAt = (p, x, z, m = 100) => { const dx = x - p.x3, dz = z - p.z3, d = Math.hypot(dx, dz); if (d < .35) { p.jx = p.jy = 0; return true; } p.jx = dx / d * m; p.jy = dz / d * m; };
const place = (p, x, z) => Object.assign(p, { x3: x, z3: z, ux: 0, uz: 0, hop: 0, hv: 0 });

/* ---------- 1. 무궁화 꽃이 피었습니다 ---------- */
const CH = [...'무궁화 꽃이 피었습니다'];
const Light = {
  id: 'light', name: '무궁화 꽃이 피었습니다', limit: 120, how: '버튼을 꾹 누르면 걷고, 술래가 돌아보면 손을 떼요!',
  init() { this.t = 0; this.place = 0; this.i = 0; list().forEach(p => this.add(p)); this.chant(); },
  add(p) { p.pr = 0; p.back = 0; p.rank = 0; p.stun = 0; p.lane = this.i++; p.lock = 0; p.nerve = rnd(.05, 1.2); p.speed = rnd(.75, 1.05); p.falls = 0; p.me = { msg: '술래가 돌아보면 손을 떼세요!' }; },
  chant() { this.st = 'chant'; this.n = 0; this.pace = rnd(.13, .36); this.next = .4; this.face = 0; },
  all: () => ({ scr: 'hold', sub: '술래는 전자칠판에 있어요' }), live: p => ({ bar: Math.floor(p.pr * 12) / 12 }),
  update(dt) {
    this.t += dt; this.next -= dt; if (this.t > this.limit - 20) Music.fast = 1.2;
    if (this.st === 'chant' && this.next <= 0) {
      if (this.n < CH.length) { this.n++; if (CH[this.n - 1] !== ' ') tone([523, 659, 659, 0, 587, 587, 0, 523, 659, 587, 523, 440][this.n - 1] || 523, .18, 'triangle', .24); this.next = this.pace * rnd(.6, 1.5); if (this.n === 6 && Math.random() < .5) this.pace = rnd(.08, .45); }
      else { this.st = 'watch'; this.w = 0; this.hit = 0; bgm && (bgm.gain.value = .12); tone(180, .35, 'sawtooth', .14, 90); this.next = rnd(2, 3); list().forEach(p => p.nerve = rnd(.05, 1.2)); }
    } else if (this.st === 'watch') {
      this.w += dt; this.face = Math.min(1, this.w / .25);
      if (this.next <= 0) { if (!this.hit) say(pickOne(['아무도 안 걸렸습니다! 대단한 집중력입니다!', '모두 얼음! 술래가 아쉬워합니다.'])); bgm && (bgm.gain.value = .5); this.chant(); }
    }
    for (const p of P.values()) {
      if (p.bot) p.hold = !p.rank && (this.st === 'chant' ? 1 : this.w < p.nerve);
      if (p.lock && !p.hold) p.lock = 0;
      p.stun = Math.max(0, p.stun - dt);
      if (p.back > 0) { const d = Math.min(p.back, dt * .6); p.pr -= d; p.back -= d; continue; }
      p.mv = p.hold && !p.lock && !p.rank;
      if (!p.mv) continue;
      if (this.st === 'watch' && this.w > 1.1) {            // 1.1초는 반응·통신 여유. 인터넷 서버에서 30명이 동시에 손을 뗄 때 0.25~0.5초 늦게 도착함
        p.lock = 1; p.stun = 1.6; p.back = Math.min(p.pr, .3); this.hit++; p.falls++; p.mv = false; if (this.hit === 1) { View.zoom(p, '적발!'); slowmo(.7); shake = .25; }
        View.caught(p); feed(`${p.name} 적발!`, '#ef4a3a');
        p.me = { msg: '걸렸다! 손을 떼고 다시 출발!', sad: 1, buzz: Math.random() }; setTimeout(() => { if (!p.rank && phase === 'play' && mode === Light) p.me = { msg: '다시 도전! 술래를 잘 보세요' }; }, 2500);
        Sfx.bad(); say(this.hit > 1 ? `${p.name} 외 ${this.hit - 1}명 적발! 무더기로 걸렸습니다!` : `아! ${iga(p.name)} 움직였습니다! 술래가 봤어요!`);
        continue;
      }
      p.pr += dt / 21 * (p.bot ? p.speed : 1); p.ph += dt * 12;
      if (p.pr >= 1) { p.pr = 1; p.rank = ++this.place; p.me = { msg: `${p.rank}등으로 도착!`, sub: '아직 달리는 친구를 응원해요', happy: 1, done: 1, buzz: 1 }; View.goal(p); if (p.rank < 4) { View.zoom(p, `${p.rank}등`); slowmo(p.rank === 1 ? 1.1 : 0); } Sfx.coin(); if (p.rank === 1) Sfx.cheer(); feed(`${p.rank}등 ${p.name}`, TC[p.team]); say(p.rank === 1 ? `${iga(p.name)} 1등으로 들어왔습니다!!` : `${p.name} 도착! ${p.rank}등입니다!`, p.rank > 3); }
    }
    const l = list().filter(p => !p.rank).sort((a, b) => b.pr - a.pr);
    if (this.st === 'chant' && l.length > 1 && l[0].pr > .1) say(l[0].pr - l[1].pr < .02 ? `${l[0].name}, ${l[1].name} 나란히 앞서갑니다!` : pickOne([`${iga(l[0].name)} 맨 앞에서 달립니다!`, `${l[l.length - 1].name} 선수, 아직 늦지 않았습니다!`]), true);
    if (!l.length || this.t > this.limit) { bgm && (bgm.gain.value = .5); const n = P.size; finish({ rank: list().sort((a, b) => (a.rank || 999) - (b.rank || 999) || b.pr - a.pr), label: p => p.rank ? `${p.rank}등 도착` : `${Math.round(p.pr * 100)}%`, tw: better(p => p.rank ? 2 - p.rank / n : p.pr), award: p => p.rank === 1 ? '번개 발상' : !p.falls ? '얼음 조각상' : p.falls > 2 ? '오뚝이상' : p.rank ? '눈치 백단상' : '끝까지 달린 상' }); }
  },
};

/* ---------- 2. 줄다리기 ---------- */
const Tug = {
  id: 'tug', name: '우리 반 줄다리기', limit: 30, how: '버튼을 빠르게 연타해서 우리 팀 쪽으로 당겨요!',
  init() { this.win = [0, 0]; this.size = [0, 0]; list().forEach(p => this.add(p)); this.round(); },
  add(p) { p.slot = this.size[p.team]++; p.seen = p.taps; p.sum = 0; p.r = 0; p.al = 8; p.sp = rnd(3.5, 7); p.me = { msg: `${TN[p.team]} 파이팅!` }; },
  round() { this.pos = 0; this.t = 0; this.rate = [0, 0]; this.rest = 0; this.fever = false; Music.fast = 1; list().forEach(p => { p.seen = p.taps; p.r = 0; }); },
  all() { return { scr: this.rest ? 'wait' : 'tap', act: '당겨!', sub: this.rest ? '' : this.fever ? '지금은 힘이 두 배!' : '빠르게 여러 번 누르세요', hot: this.fever }; }, live: p => ({ num: Math.floor(p.sum / 5) * 5, unit: '번 당김' }),
  update(dt) {
    if (this.rest) { this.rest -= dt; if (this.rest <= 0) { if (Math.max(...this.win) >= 2) return this.end(); this.round(); say(`${this.win[0] + this.win[1] + 1}번째 판 시작!`); Sfx.whistle(); } return; }
    this.t += dt; const left = this.limit - this.t; const got = [0, 0], n = [0, 0];
    if (left < 10 && !this.fever) { this.fever = true; Music.fast = 1.25; say('마지막 10초! 힘이 두 배가 됩니다!'); tone(700, .5, 'square', .08, 1400); }
    for (const p of P.values()) {
      if (p.bot && Math.random() < p.sp * dt * (1 + .4 * Math.sin(clock * .7 + p.ph))) p.taps++;
      if (p.taps < p.seen) p.seen = p.taps;
      p.al = Math.min(8, p.al + dt * 14); const k = Math.min(p.taps - p.seen, Math.floor(p.al)); p.al -= k; p.seen = p.taps; p.sum += k; p.r += k; p.r *= Math.exp(-dt * 3);
      got[p.team] += k; if (p.on) n[p.team]++;
    }
    for (const i of [0, 1]) this.rate[i] += ((got[i] / Math.max(1, n[i]) / dt) - this.rate[i]) * Math.min(1, dt * 2.5);   // 인원이 달라도 1인당 평균으로 겨룸
    this.pos += (this.rate[1] - this.rate[0]) * dt * .06 * (this.fever ? 2 : 1);
    const d = this.pos, lead = d < 0 ? 0 : 1;
    if (Math.abs(d) > .12) say(Math.abs(d) > .7 ? `${TN[lead]}, 승리가 눈앞입니다!` : pickOne([`${TN[lead]}이 조금씩 끌고 갑니다!`, `${TN[1 - lead]}, 힘을 내야 합니다!`, `${TN[lead]} 쪽으로 줄이 움직입니다!`]), true); else say(pickOne(['팽팽합니다! 줄이 꼼짝도 안 합니다!', '두 팀 모두 엄청난 힘입니다!']), true);
    if (Math.abs(d) >= 1 || left <= 0) {
      const w = d < 0 ? 0 : 1; this.win[w]++; this.rest = 4.4; this.last = w; slowmo(1.1); shake = .4; Sfx.splash(); Sfx.cheer(); View.dunk(w); say(`${TN[w]}이 이겼습니다! ${this.win[0]} 대 ${this.win[1]}!`);
      list().forEach(p => p.me = { msg: p.team === w ? '이겼다!' : '다음 판엔 이기자!', happy: p.team === w, sad: p.team !== w, buzz: Math.random() });
      setTimeout(() => list().forEach(p => { if (phase === 'play' && mode === Tug) p.me = { msg: `${TN[p.team]} 파이팅!` }; }), 4300);
    }
  },
  end() { const w = this.win[0] > this.win[1] ? 0 : 1, l = list().sort((a, b) => b.sum - a.sum); finish({ rank: l, label: p => `${p.sum}번 당김`, title: `${TN[w]} 승리!`, tw: w, award: p => { const i = l.indexOf(p); return i < 1 ? '천하장사상' : i < 4 ? '무쇠 팔상' : i < l.length / 2 ? '영차영차상' : '든든한 버팀목상'; } }); },
};

/* ---------- 3. 폭탄 피하기 ---------- */
const BX = 8.3, BZ = 5.4;
const Bomb = {
  id: 'bomb', name: '폭탄 피하기', rounds: 8, how: '조이스틱으로 움직여 폭탄이 떨어질 칸에서 도망쳐요!',
  init() { this.r = 0; list().forEach(p => this.add(p)); this.next(); },
  add(p) { place(p, rnd(-3, 3), rnd(-2, 2)); p.pts = 0; p.dead = false; p.streak = p.best = 0; p.me = { msg: '빨갛게 깜빡이는 칸을 피하세요!' }; p.think = rnd(0, 1); },
  next() { this.r++; this.st = 'run'; this.t = this.r === 1 ? 3.5 : 2.6; this.hit = []; this.n = this.r <= 2 ? 1 : this.r <= 4 ? 2 : 3; list().forEach(p => { p.dead = false; p.me = { msg: '곧 폭탄이 떨어져요!' }; }); say(this.r === this.rounds ? '마지막 판! 안전한 곳은 한 칸뿐입니다!' : `${this.r}번째 판! 이번엔 폭탄이 ${this.n}개입니다!`); },
  draw() { this.hit = [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, this.n); list().forEach(p => { p.think = rnd(.2, 2) + (Math.random() < .15 ? 2 : 0); p.goal = null; }); },
  all() { return { scr: 'stick', sub: `${this.r}/${this.rounds}판. 살아남으면 ${this.n}점` }; }, live: p => ({ num: p.pts, unit: '점' }),
  zone: p => (p.x3 > 0 ? 1 : 0) + (p.z3 > 0 ? 2 : 0),
  update(dt) {
    this.t -= dt; const l = list();
    for (const p of l) {
      if (p.bot && !p.dead) {
        if ((p.think -= dt) < 0) { if (this.st === 'warn') { const ok = [0, 1, 2, 3].filter(i => !this.hit.includes(i)); if (!p.goal || !ok.includes(p.gz)) { p.gz = ok.sort((a, b) => Math.hypot(p.x3 - (a % 2 ? 4 : -4), p.z3 - (a > 1 ? 2.7 : -2.7)) - Math.hypot(p.x3 - (b % 2 ? 4 : -4), p.z3 - (b > 1 ? 2.7 : -2.7)))[0]; p.goal = [(p.gz % 2 ? 4 : -4) + rnd(-2.6, 2.6), (p.gz > 1 ? 2.7 : -2.7) + rnd(-1.6, 1.6)]; } } else { p.goal = [rnd(-7, 7), rnd(-4.5, 4.5)]; p.think = rnd(.8, 2.5); } }
        if (!p.goal || aimAt(p, ...p.goal)) p.jx = p.jy = 0;
      }
      if (p.dead) { p.run = false; continue; }
      drive(p, dt, 6.4, 11); fence(p, BX, BZ);
    }
    apart(l.filter(p => !p.dead), 1.05);
    if (this.st === 'run' && this.t <= 0) { this.st = 'warn'; this.t = this.T = [0, 3, 2.8, 3, 2.8, 3.1, 2.9, 2.7, 2.5][this.r]; this.tk = 9; this.draw(); this.trick = this.r > 4 && Math.random() < .5; this.len = this.t; list().forEach(p => p.me = { msg: '도망쳐!', buzz: this.r }); say(`${this.hit.map(i => ZONES[i].name).join(', ')}! 도망치세요!`); }
    else if (this.st === 'warn') {
      const k = Math.floor(this.t * (this.t < 1.3 ? 6 : 3)); if (k !== this.tk) { this.tk = k; Sfx.tick(this.t < 1.3); }
      if (this.trick && this.t < this.T - 1.1) { this.trick = false; this.draw(); this.t = this.T = 2.9; say('속임수였습니다! 폭탄이 자리를 바꿉니다!'); View.pop('속임수!', 0, 2, 0, { n: 110, f: SUN, d: 1.2 }); tone(300, .4, 'sawtooth', .1, 900); }
      if (this.t <= 0) {
        this.st = 'boom'; this.t = 2.7; shake = .7; slowmo(.5); Sfx.boom(); this.hit.forEach(View.boom);
        let safe = 0, last; for (const p of l) { const z = this.zone(p), edge = Math.abs(p.x3) < .45 || Math.abs(p.z3) < .4;   // 칸 사이 틈에 걸치면 봐줌
          p.dead = this.hit.includes(z) && !(edge && [0, 1, 2, 3].some(i => !this.hit.includes(i) && (i === (z ^ 1) && Math.abs(p.x3) < .45 || i === (z ^ 2) && Math.abs(p.z3) < .4)));
          if (p.dead) { p.streak = 0; p.me = { msg: '펑! 다음 판에 만나요', sad: 1, buzz: 'b' + this.r }; } else { safe++; last = p; p.pts += this.n; p.best = Math.max(p.best, ++p.streak); p.me = { msg: `살았다! +${this.n}점`, happy: 1 }; if (safe < 12) View.pop('+' + this.n, p.x3, 3, p.z3, { f: SUN, n: 40 }); } }
        const hot = l.find(p => p.streak >= 4); say(!safe ? '전원 폭발! 이런 일이!' : safe === 1 ? `단 한 명! ${iga(last.name)} 살아남았습니다!` : hot && Math.random() < .6 ? `${hot.name} 선수, ${hot.streak}번 연속 생존입니다!` : safe === l.length ? '전원 생존! 믿을 수가 없습니다!' : `${l.length}명 중 ${safe}명이 살아남았습니다!`); if (safe) Sfx.cheer(.12, 1.4);
      }
    } else if (this.st === 'boom' && this.t <= 0) { if (this.r >= this.rounds) return finish({ rank: l.sort((a, b) => b.pts - a.pts), label: p => p.pts + '점', tw: better(p => p.pts), award: p => p.best >= 8 ? '불사신상' : p.best >= 5 ? '바람돌이상' : p.pts > 9 ? '위기 탈출상' : '불꽃 투혼상' }); this.next(); }
  },
};

/* ---------- 4. 색칠 땅따먹기 ---------- */
const GX = 48, GZ = 27, GS = .4, PX = GX * GS / 2, PZ = GZ * GS / 2;
const Paint = {
  id: 'paint', name: '색칠 땅따먹기', limit: 60, how: '조이스틱으로 뛰어다니면 지나간 자리가 우리 팀 색이 돼요!',
  init() { this.t = 0; this.st = 'go'; this.g = new Int8Array(GX * GZ).fill(-1); this.cnt = [0, 0]; this.items = []; this.drop = 5; this.fever = false; View.canvas(); list().forEach(p => this.add(p)); },
  add(p) { const s = p.team ? 1 : -1; place(p, s * rnd(7, 9), rnd(-4.5, 4.5)); p.dir = -s * 1.5; p.cells = 0; p.shown = 0; p.big = p.fast = 0; p.lx = p.lz = 99; p.think = 0; p.me = { msg: `${TN[p.team]} 색으로 칠하세요!` }; },
  all() { return { scr: this.st === 'go' ? 'stick' : 'wait', msg: this.st === 'go' ? undefined : '누가 더 많이 칠했을까?', sub: this.st === 'go' ? '반짝이는 아이템도 먹어요' : '전자칠판을 보세요', hot: this.fever }; }, live: p => ({ num: Math.floor(p.shown / 10) * 10, unit: '칸 칠함' }),
  dab(p, r) {
    View.dab(p.x3, p.z3, r, p.team); const cx = (p.x3 + PX) / GS, cz = (p.z3 + PZ) / GS, k = r / GS;
    for (let z = Math.max(0, Math.floor(cz - k)); z <= Math.min(GZ - 1, cz + k); z++) for (let x = Math.max(0, Math.floor(cx - k)); x <= Math.min(GX - 1, cx + k); x++) { if ((x + .5 - cx) ** 2 + (z + .5 - cz) ** 2 > k * k) continue; const i = z * GX + x, o = this.g[i]; if (o === p.team) continue; if (o >= 0) this.cnt[o]--; this.cnt[p.team]++; this.g[i] = p.team; p.cells++; }
  },
  at(x, z) { return this.g[clamp(Math.floor((z + PZ) / GS), 0, GZ - 1) * GX + clamp(Math.floor((x + PX) / GS), 0, GX - 1)]; },
  pct() { const s = Math.max(1, this.cnt[0] + this.cnt[1]); return [Math.round(this.cnt[0] / s * 100), 100 - Math.round(this.cnt[0] / s * 100)]; },
  update(dt) {
    this.t += dt; const l = list();
    if (this.st === 'count') { l.forEach(p => p.run = false); if (this.t > 5.6) this.end(); return; }
    const left = this.limit - this.t; if (left < 12 && !this.fever) { this.fever = true; Music.fast = 1.25; say('마지막 10초! 붓이 커집니다! 점수는 비밀입니다!'); Sfx.whistle(); View.pop('붓이 커진다!', 0, 2, 0, { n: 100, f: SUN, d: 1.4 }); }
    const n = [0, 1].map(t => Math.max(1, inTeam(t).filter(p => p.on).length));
    if ((this.drop -= dt) < 0 && this.items.length < 4) { this.drop = rnd(2.5, 4.5); this.items.push({ k: pickOne(['big', 'bomb', 'bomb', 'fast']), x3: rnd(-7.5, 7.5), z3: rnd(-4, 4), a: 0 }); }
    this.items.forEach(i => i.a += dt);
    for (const p of l) {
      if (p.bot && (p.think -= dt) < 0) { const it = this.items.find(i => near(i, p) < 4), c = Array.from({ length: 6 }, () => [rnd(-9, 9), rnd(-5, 5)]); p.goal = it ? [it.x3, it.z3] : c.sort((a, b) => (this.at(...a) === p.team ? 30 : 0) + Math.hypot(a[0] - p.x3, a[1] - p.z3) - (this.at(...b) === p.team ? 30 : 0) - Math.hypot(b[0] - p.x3, b[1] - p.z3))[0]; p.think = rnd(.7, 1.8); }
      if (p.bot && p.goal && aimAt(p, ...p.goal, 88)) p.think = 0;
      p.big = Math.max(0, p.big - dt); p.fast = Math.max(0, p.fast - dt);
      const u = this.at(p.x3, p.z3); drive(p, dt, 5.4 * (u === p.team ? 1.1 : u < 0 ? 1 : .74) * (p.fast ? 1.55 : 1), 10); fence(p, PX - .3, PZ - .3);
      const r = .6 * Math.sqrt(clamp(n[1 - p.team] / n[p.team], 1, 2)) * (p.big ? 2 : 1) * (this.fever ? 1.35 : 1);   // 인원이 적은 팀은 붓이 커짐
      if (p.on && Math.hypot(p.x3 - p.lx, p.z3 - p.lz) > .16) { p.lx = p.x3; p.lz = p.z3; this.dab(p, r); }
      for (const it of this.items) if (!it.got && it.a > .4 && near(it, p) < 1) {
        it.got = 1; Sfx.coin(); feed(`${p.name}: ${{ big: '왕붓!', bomb: '물감 폭탄!', fast: '번개 신발!' }[it.k]}`, TC[p.team]); p.me = { msg: { big: '왕붓을 얻었다!', bomb: '물감 폭탄 펑!', fast: '번개처럼 빨라졌다!' }[it.k], happy: 1, buzz: Math.random() }; setTimeout(() => { if (mode === this && phase === 'play') p.me = { msg: '계속 칠해요!' }; }, 2500);
        if (it.k === 'big') p.big = 6; if (it.k === 'fast') p.fast = 6; if (it.k === 'bomb') { this.dab(p, 2.7); View.splat(p); Sfx.splash(); shake = .2; }
      }
    }
    this.items = this.items.filter(i => !i.got); apart(l, .95);
    if ((this.sec = (this.sec || 0) + dt) > 1) { this.sec = 0; l.forEach(p => p.shown = p.cells); const [a, b] = this.pct(), w = a > b ? 0 : 1; if (!this.fever && this.t > 6) say(Math.abs(a - b) < 4 ? '막상막하! 한 칸이 아쉽습니다!' : pickOne([`${TN[w]}이 ${Math.max(a, b)}퍼센트로 앞서갑니다!`, `${TN[1 - w]}, 빈 땅을 찾아야 합니다!`]), true); if (left < 6 && left > 0) Sfx.tick(1); }
    if (left <= 0) { this.st = 'count'; this.t = 0; l.forEach(p => { p.jx = p.jy = 0; p.shown = p.cells; p.me = { msg: '누가 더 많이 칠했을까?' }; }); Sfx.whistle(); Sfx.roll(4.2); setTimeout(() => { if (mode === this) { Sfx.crash(); Sfx.cheer(); shake = .4; View.confetti(); } }, 4200); say('경기 끝! 과연 어느 팀이 더 많이 칠했을까요?'); }
  },
  end() { const w = this.cnt[0] === this.cnt[1] ? -1 : this.cnt[0] > this.cnt[1] ? 0 : 1, l = list().sort((a, b) => b.cells - a.cells); finish({ rank: l, label: p => p.cells + '칸', title: w < 0 ? '무승부!' : `${TN[w]} 승리!`, tw: w, award: p => { const i = l.indexOf(p); return i < 1 ? '피카소상' : i < 4 ? '왕붓 화가상' : i < l.length / 2 ? '꼼꼼 색칠상' : '빈틈 메우기상'; } }); },
};

/* ---------- 5. 얼음판 밀치기 ---------- */
const IX = 9.2, IZ = 5.7;
const Ice = {
  id: 'ice', name: '얼음판 밀치기', limit: 60, how: '조이스틱으로 움직이고 돌진 버튼으로 상대 팀을 바다에 빠뜨려요!',
  init() { this.t = 0; this.k = 1; this.sc = [0, 0]; this.melt = false; list().forEach(p => this.add(p)); },
  add(p, late) { const s = p.team ? 1 : -1; place(p, s * rnd(1.5, 6), rnd(-3, 3)); p.seen = p.taps; p.cd = 0; p.dash = 0; p.out = 0; p.inv = late ? 2 : 0; p.last = null; p.lt = 0; p.pts = 0; p.wet = 0; p.think = rnd(0, 1); p.act = rnd(.5, 2); p.me = { msg: '돌진으로 상대 팀을 밀어내요!' }; },
  all() { return { scr: 'stick', act: '돌진!', cd: 1500, sub: '얼음 끝을 조심하세요', hot: this.melt }; }, live: p => ({ num: p.pts, unit: '명 풍덩' }),
  off(x, z, m = 1) { return (x / (IX * this.k * m)) ** 2 + (z / (IZ * this.k * m)) ** 2 > 1; },
  update(dt) {
    this.t += dt; const l = list(), left = this.limit - this.t;
    if (left < 20) { if (!this.melt) { this.melt = true; Music.fast = 1.25; say('얼음이 녹기 시작합니다! 가운데로 모이세요!'); View.pop('얼음이 녹는다!', 0, 2, 0, { n: 100, f: '#bff1ff', d: 1.5 }); } this.k = Math.max(.7, 1 - (20 - left) * .0165); }
    for (const p of l) {
      p.cd = Math.max(0, p.cd - dt); p.dash = Math.max(0, p.dash - dt); p.inv = Math.max(0, p.inv - dt); p.lt = Math.max(0, p.lt - dt);
      if (p.out) { p.out += dt; p.run = false; if (p.out > 2.1) { const a = rnd(0, 6.28); place(p, Math.cos(a) * 3 * this.k, Math.sin(a) * 1.8 * this.k); p.out = 0; p.inv = 1.6; p.hop = 7; p.hv = -1; p.seen = p.taps; p.last = null; p.me = { msg: '다시 돌아왔다! 복수하자!' }; } continue; }
      if (p.bot && (p.think -= dt) < 0) { p.think = rnd(.25, .7); const e = l.filter(q => q.team !== p.team && !q.out).sort((a, b) => near(a, p) - near(b, p))[0]; if (this.off(p.x3, p.z3, .74)) aimAt(p, 0, 0); else if (e) { aimAt(p, e.x3 + rnd(-.8, .8), e.z3 + rnd(-.8, .8), 85); if (near(e, p) < 2.6 && Math.random() < .2) p.taps++; } else p.jx = p.jy = 0; }
      if (p.taps !== p.seen) { p.seen = p.taps; if (!p.cd) { p.cd = 1.3; p.dash = .42; const st = Math.hypot(p.jx, p.jy) > 10, a = st ? Math.atan2(p.jx, p.jy) : p.dir; p.dir = a; p.ux = Math.sin(a) * 10.5; p.uz = Math.cos(a) * 10.5; Sfx.swish(); View.puff(p.x3, .2, p.z3, 6, ['#fff', '#d8f5ff']); } }
      if (p.dash) { p.x3 += p.ux * dt; p.z3 += p.uz * dt; p.run = false; if (p.hop > 0) p.hop = Math.max(0, p.hop - dt * 9); } else drive(p, dt, 5, Math.hypot(p.jx, p.jy) > 10 ? 2.7 : 1.3);
      if (!p.hop && this.off(p.x3, p.z3, 1.03)) this.sink(p);
    }
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j]; if (a.out || b.out || a.hop > 1 || b.hop > 1) continue; const x = b.x3 - a.x3, z = b.z3 - a.z3, d = Math.hypot(x, z); if (d > 1.18 || d < .001) continue; this.bump(a, b, x / d, z / d, 1.18 - d); }
    say(pickOne(['빙판 위의 치열한 몸싸움!', '가장자리가 위험합니다!', `현재 ${this.sc[0]} 대 ${this.sc[1]}! 끝까지 알 수 없습니다!`]), true);
    if (left < 5.1 && Math.ceil(left) !== this.tk) { this.tk = Math.ceil(left); Sfx.tick(1); }
    if (left <= 0) { const w = this.sc[0] === this.sc[1] ? -1 : this.sc[0] > this.sc[1] ? 0 : 1; l.sort((a, b) => b.pts - a.pts || a.wet - b.wet); finish({ rank: l, label: p => `${p.pts}명 풍덩`, title: w < 0 ? '무승부!' : `${TN[w]} 승리!`, tw: w, award: p => l[0] === p ? '북극곰상' : !p.wet ? '철벽 균형상' : p.pts > 2 ? '돌진 대장상' : p.wet > 3 ? '바다 수영상' : '꽁꽁 투지상' }); }
  },
  bump(a, b, nx, nz, over) {
    a.x3 -= nx * over / 2; a.z3 -= nz * over / 2; b.x3 += nx * over / 2; b.z3 += nz * over / 2; const rel = (a.ux - b.ux) * nx + (a.uz - b.uz) * nz; if (rel < 0) return;
    const foe = a.team !== b.team, A = a.dash && foe && !b.inv, B = b.dash && foe && !a.inv, j = rel * .72; a.ux -= nx * j; a.uz -= nz * j; b.ux += nx * j; b.uz += nz * j;
    const shove = (p, q, s) => { q.ux += nx * s * 5.2; q.uz += nz * s * 5.2; q.last = p; q.lt = 3; q.hitT = clock; if (!q.dash) q.dash = .22; p.dash = 0; };
    if (A) shove(a, b, 1); if (B) shove(b, a, -1);
    if (A || B) { Sfx.hit(); shake = Math.max(shake, .12); const x = (a.x3 + b.x3) / 2, z = (a.z3 + b.z3) / 2; View.pop(pickOne(['쾅!', '퍽!', '팡!']), x, 2.2, z, { n: 46, f: '#fff', s: '#ef4a3a', d: .4 }); View.puff(x, 1, z, 7, ['#fff', SUN]); }
  },
  sink(p) {
    p.out = .001; p.wet++; p.vx0 = p.ux; p.vz0 = p.uz; Sfx.splash(); View.plunge(p); const by = p.lt > 0 && p.last && P.has(p.last.id) ? p.last : null; this.sc[1 - p.team]++;
    if (by) { by.pts++; by.me = { msg: `${p.name} 풍덩!`, happy: 1, buzz: Math.random() }; setTimeout(() => { if (mode === this && phase === 'play' && !by.out) by.me = { msg: '좋아! 계속 밀어내요!' }; }, 1800); feed(`${by.name} > ${p.name} 풍덩!`, TC[by.team]); if (by.pts >= 3 && by.pts % 2) say(`${by.name} 선수, 벌써 ${by.pts}명째입니다!`); else say(`${iga(by.name)} ${p.name} 선수를 밀어냈습니다!`, true); }
    else feed(`${p.name} 미끄러져 풍덩!`);
    p.me = { msg: '풍덩! 곧 돌아가요', sad: 1, buzz: Math.random() };
  },
};

/* ---------- 6. 박 터뜨리기 ---------- */
const Gourd = {
  id: 'gourd', name: '박 터뜨리기', limit: 80, how: '콩주머니를 위로 휙 던져요! 박이 흔들리는 쪽으로 던져야 맞아요!',
  init() { this.t = 0; this.st = 'go'; this.hp = [1, 1]; this.hit = [0, 0]; this.size = [0, 0]; this.gold = 0; this.next = 16; this.crack = [0, 0]; list().forEach(p => this.add(p)); },
  add(p) { const i = this.size[p.team]++, a = i * 2.4, r = 1.1 + Math.sqrt(i) * .82, s = p.team ? 1 : -1; place(p, s * 6 + clamp(Math.cos(a) * r, -5, 5), 1.6 + clamp(Math.sin(a) * r * .62, -2.4, 3)); p.seen = p.taps; p.wait = 0; p.thr = 0; p.hits = 0; p.tries = 0; p.think = rnd(.3, 1); p.me = { msg: '박을 향해 던지세요!' }; },
  all() { return { scr: this.st === 'go' ? 'throw' : 'wait', msg: this.st === 'go' ? undefined : '박이 터졌다!', sub: this.gold > 0 ? '황금 박! 지금은 세 배!' : '손가락으로 콩주머니를 밀어 던져요', hot: this.gold > 0 }; }, live: p => ({ num: p.hits, unit: '번 명중' }),
  // 박이 흔들리는 정도 (-1~1)
  sway(t) { const w = this.t > 45 ? 1.15 : .8; return Math.sin(this.t * w + t * 1.7) * (this.st === 'go' ? 1 : .2); },
  update(dt) {
    this.t += dt; if (this.st === 'open') { list().forEach(p => p.thr = Math.max(0, p.thr - dt * 2)); if (this.t > this.end) this.done(); return; }
    this.gold = Math.max(0, this.gold - dt); if (this.t > this.next) { this.next += 20; this.gold = 6; Music.fast = 1.25; setTimeout(() => Music.fast = 1, 6000); say('황금 박이 떴습니다! 지금 맞히면 세 배!'); [784, 988, 1175, 1568].forEach((f, i) => tone(f, .2, 'square', .06, 0, later(i * .09))); }
    const n = [0, 1].map(t => Math.max(1, inTeam(t).filter(p => p.on).length));
    for (const p of P.values()) {
      p.wait = Math.max(0, p.wait - dt); p.thr = Math.max(0, p.thr - dt * 2.2); const sw = this.sway(p.team);
      if (p.bot && (p.think -= dt) < 0) { p.think = rnd(.5, 1.15); p.taps++; p.jx = clamp(sw + rnd(-.62, .62), -1, 1) * 100; }
      if (p.taps < p.seen) p.seen = p.taps; if (p.taps === p.seen || p.wait) { if (p.taps - p.seen > 1) p.seen = p.taps - 1; continue; }
      p.seen++; p.wait = .38; p.thr = 1; p.tries++; const aim = clamp(p.jx / 100, -1, 1), ok = Math.abs(aim - sw) < .46;
      View.toss(p, ok, aim); if (Math.random() < .5) Sfx.swish();
      if (ok) { p.hits++; this.hit[p.team]++; this.hp[p.team] -= (this.gold ? 3 : 1) / (n[p.team] * 58); const cr = Math.floor((1 - this.hp[p.team]) * 4); if (cr > this.crack[p.team] && this.hp[p.team] > 0) { this.crack[p.team] = cr; shake = .3; Sfx.crash(); say(`${TN[p.team]} 박에 금이 갔습니다! ${cr === 3 ? '거의 다 됐습니다!' : ''}`); } if (this.hp[p.team] <= 0) return this.open(p.team, p); }
    }
    const w = this.hp[0] < this.hp[1] ? 0 : 1; say(pickOne([`${TN[w]} 박이 먼저 터질 것 같습니다!`, `${TN[1 - w]}, 콩주머니를 더 빨리 던지세요!`, '콩주머니가 비처럼 쏟아집니다!']), true);
    if (this.t > this.limit) this.open(w);
  },
  open(w, last) { this.st = 'open'; this.won = w; this.end = this.t + 6; this.hp[w] = 0; slowmo(1.3); shake = .9; Sfx.boom(); setTimeout(() => { Sfx.fanfare(); Sfx.cheer(.3, 3); }, 500); View.burst(w); say(`${TN[w]} 박이 터졌습니다!${last ? ` 마지막 한 방은 ${last.name} 선수!` : ''}`); list().forEach(p => p.me = p.team === w ? { msg: '우리 박이 터졌다!', happy: 1, buzz: 9 } : { msg: '아깝다! 잘 던졌어요', sad: 1 }); },
  done() { const l = list().sort((a, b) => b.hits - a.hits), rate = p => p.tries > 5 ? p.hits / p.tries : 0, aim = [...l].sort((a, b) => rate(b) - rate(a)), mid = [...l].sort((a, b) => b.tries - a.tries)[l.length >> 1].tries; finish({ rank: l, label: p => `${p.hits}번 명중`, title: `${TN[this.won]} 승리!`, tw: this.won, award: p => l[0] === p ? '강속구 투수상' : p === aim[0] ? '백발백중상' : aim.indexOf(p) < l.length / 3 ? '명사수상' : p.tries > mid ? '콩주머니 폭풍상' : '정성 가득상' }); },
};
/* ---------- 7. 안개 속 글러브 ---------- */
// 학생은 자기 기기에서만 보이는 위치와 방향을 정한다. jx, jy는 위치(-100~100이 -PE~PE), pick은 판 번호*1000 + 각도
const PE = 7.4, PW = .5;                 // 학생 지도의 반지름, 글러브가 맞는 폭
const Punch = {
  id: 'punch', name: '안개 속 글러브', games: 3, how: '안개 속에 몰래 숨고 글러브를 쏠 방향을 정해요! 맞으면 그 판은 탈락!',
  init() { this.g = 0; list().forEach(p => { p.pts = p.ko = p.wins = p.long = 0; }); this.fresh(); },
  // 새 판: 모두 다시 참가
  fresh() { this.g++; this.v = 0; this.last = []; const l = list().sort(() => Math.random() - .5); this.R0 = clamp(3.6 + Math.sqrt(l.length) * .62, 4.4, 7); this.R = this.R0; l.forEach((p, i) => this.spawn(p, i, l.length)); this.hide(); },
  spawn(p, i, n) { const a = i * 2.4, r = Math.sqrt((i + .5) / n) * this.R * .86; place(p, Math.sin(a) * r, Math.cos(a) * r); p.tx = p.x3; p.tz = p.z3; p.aim = a + Math.PI; p.dead = false; p.fly = null; p.gen = this.g; p.dir = 0; p.sp = [Math.round(p.x3 / PE * 100), Math.round(p.z3 / PE * 100), Math.round(((p.aim * 57.3) % 360 + 360) % 360), this.g]; p.me = { msg: '숨을 곳과 쏠 방향을 정해요!' }; },
  add(p) { p.pts = p.ko = p.wins = p.long = 0; this.spawn(p, Math.floor(rnd(0, 20)), 20); if (this.v > 1 || this.st !== 'hide') { p.dead = true; p.seat = list().filter(q => q.dead).length; p.me = { msg: '다음 판부터 함께해요!' }; } },
  alive: () => list().filter(p => !p.dead),
  hide() {
    this.v++; this.st = 'hide'; this.t = this.T = [0, 9, 6.5, 6, 5.5, 5][this.v]; this.R = this.R0 * (1 - .13 * (this.v - 1)); this.L = Math.min(this.R * 3.2 / Math.sqrt(this.alive().length), this.R * 1.3);   // 많이 남아 있을수록 짧게 나가서 한꺼번에 다 떨어지지 않음
    this.tk = 9;
    for (const p of this.alive()) { p.me = { msg: this.v > 1 ? '다시 숨어요!' : '숨을 곳과 쏠 방향을 정해요!' }; p.think = rnd(.5, 4); }
    say(this.v === 1 ? `${this.g}번째 판! 안개 속으로 숨으세요!` : `원판이 작아졌습니다! ${this.alive().length}명이 다시 숨습니다!`);
  },
  all() { const h = this.st === 'hide'; return { scr: 'aim', lock: h ? 0 : 1, r: +(this.R / PE).toFixed(3), len: +(this.L / PE).toFixed(3), msg: '다음 판에 다시 만나요!', sub: h ? `${Math.ceil(this.t)}초 남음. 나를 끌면 이동, 다른 곳을 누르면 조준!` : '전자칠판을 보세요!', hot: h && this.t < 3 }; },
  live: p => ({ num: p.pts, unit: '점', sp: p.sp, out: p.dead ? 1 : 0 }),
  inside(p) { const m = this.R - .45, d = Math.hypot(p.tx, p.tz); if (d > m) { p.tx *= m / d; p.tz *= m / d; } },
  steer(p, dt) {
    if (p.bot) { if ((p.think -= dt) < 0) { p.think = rnd(2, 5); const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * this.R; p.tx = Math.sin(a) * r; p.tz = Math.cos(a) * r; const q = pickOne(this.alive().filter(q => q !== p)); if (q) p.aim = Math.atan2(q.x3 - p.tx, q.z3 - p.tz) + rnd(-.5, .5); } }
    else if (p.id === 'me') { p.tx += p.jx / 100 * 5 * dt; p.tz += p.jy / 100 * 5 * dt; if (p.hold) p.aim += dt * 2.6; }
    else if (Math.floor(p.pick / 1000) === p.gen) { p.tx = p.jx / 100 * PE; p.tz = p.jy / 100 * PE; p.aim = p.pick % 1000 / 57.2958; }
    this.inside(p);
  },
  update(dt) {
    this.t -= dt; const l = list(), al = this.alive();
    for (const p of l) if (p.fly) { p.fly.t += dt; if (!p.fly.wet && p.fly.t > .95) { p.fly.wet = 1; View.dive(p); Sfx.splash(); } if (p.fly.t > 1.7) p.fly = null; }
    if (this.st === 'hide') {
      for (const p of al) { this.steer(p, dt); if (this.T - this.t > .7) { const k = 1 - Math.exp(-dt * 7); p.x3 += (p.tx - p.x3) * k; p.z3 += (p.tz - p.z3) * k; } }
      const k = Math.ceil(this.t); if (k !== this.tk && k < 4 && k > 0) { this.tk = k; Sfx.tick(1); }
      if (this.t <= 0) { this.st = 'show'; this.t = 2.3; this.tk = 9; bgm && (bgm.gain.value = .15); Sfx.swish(); say('안개가 걷힙니다!'); al.forEach(p => p.me = { msg: '발사 준비!', buzz: `s${this.g}${this.v}` }); }
    } else if (this.st === 'show') {
      if (this.t > 1.9) { al.forEach(p => { this.steer(p, 0); p.x3 = p.tx; p.z3 = p.tz; }); for (let i = 0; i < 6; i++) { apart(al, 1); al.forEach(p => { p.tx = p.x3; p.tz = p.z3; this.inside(p); p.x3 = p.tx; p.z3 = p.tz; }); } }   // 막 도착한 입력까지 받아 줌
      al.forEach(p => turnTo(p, p.aim, dt)); const k = Math.ceil(this.t / .6); if (k !== this.tk && k < 4 && k > 0) { this.tk = k; tone(400 + (3 - k) * 160, .14, 'square', .1); }
      if (this.t <= 0) this.fire(al);
    } else if (this.st === 'fire') {
      this.ft += dt; let now = 0; for (const h of this.hits) if (!h.done && this.ft >= h.at) { h.done = 1; now++; this.knock(h); } if (now) { Sfx.hit(); shake = Math.max(shake, .25); }
      if (this.t <= 0) this.judge();
    } else if (this.t <= 0) { if (this.g >= this.games) return this.done(); this.fresh(); }
  },
  // 쏜 순간의 위치로 한꺼번에 판정. 경로에 있으면 모두 맞음
  fire(al) {
    this.st = 'fire'; this.t = 2.4; this.ft = 0; this.hits = []; this.n0 = al.length; slowmo(.9); shake = .3; tone(150, .5, 'sine', .4, 620); noise(.25, .3, 1800, 'bandpass'); tone(420, .3, 'square', .07, 900);
    for (const q of al) { let near = null; for (const p of al) { if (p === q || !p.on) continue; const dx = q.x3 - p.x3, dz = q.z3 - p.z3, sx = Math.sin(p.aim), sz = Math.cos(p.aim), f = dx * sx + dz * sz; if (f <= 0 || f > this.L + .35 || Math.abs(dx * sz - dz * sx) > PW) continue; p.ko++; p.pts++; p.got = (p.got || 0) + 1; if (!near || f < near.f) near = { q, p, f, sx, sz, at: f / this.L * .3 }; } if (near) this.hits.push(near); }
  },
  knock({ q, p, sx, sz }) { q.dead = true; q.seat = list().filter(x => x.dead).length; q.fly = { x: q.x3, z: q.z3, sx, sz, t: 0 }; q.me = { msg: `${iga(p.name)} 쏜 글러브에 맞았다!`, sad: 1, buzz: `h${this.g}` }; View.smack(q); feed(`${p.name} > ${q.name} 펑!`, TC[p.team]); },
  judge() {
    const al = this.alive(), n = this.hits.length, best = list().filter(p => p.got).sort((a, b) => b.got - a.got)[0]; al.forEach(p => { p.pts++; p.long++; p.me = { msg: p.got ? `${p.got}명 명중! 살았다!` : '살았다!', happy: 1 }; });
    const g = best ? best.got : 0; list().forEach(p => p.got = 0);
    if (al.length <= 1 || this.v >= 5) {
      this.st = 'end'; this.t = 4; this.last = al; al.forEach(p => { p.pts += 5; p.wins++; p.me = { msg: '끝까지 살아남았다!', happy: 1, buzz: `w${this.g}` }; });
      if (al.length) { Sfx.fanfare(); Sfx.cheer(.25, 2.5); View.confetti(); say(al.length === 1 ? `마지막 생존자는 ${al[0].name}!` : `${al.length}명이 끝까지 살아남았습니다!`); } else { Sfx.crash(); say('전원 탈락! 아무도 남지 않았습니다!'); }
      return;
    }
    say(!n ? '아무도 맞지 않았습니다! 원판이 더 작아집니다!' : g > 1 ? `${best.name}, 한 번에 ${g}명 명중! ${al.length}명 남았습니다!` : `${n}명 탈락! ${al.length}명 남았습니다!`); if (n > 2) Sfx.cheer(.12, 1.2); bgm && (bgm.gain.value = .5); this.hide();
  },
  done() { bgm && (bgm.gain.value = .5); const l = list().sort((a, b) => b.pts - a.pts || b.wins - a.wins || b.ko - a.ko), ko = [...l].sort((a, b) => b.ko - a.ko)[0], nin = [...l].sort((a, b) => b.long - a.long).slice(0, Math.ceil(l.length / 3)); finish({ rank: l, label: p => `${p.pts}점, ${p.ko}명 명중`, tw: better(p => p.pts), award: p => l[0] === p ? '글러브 챔피언상' : p === ko && p.ko ? '한 방 장인상' : p.wins ? '최후의 생존상' : nin.includes(p) ? '안개 닌자상' : p.ko > 2 ? '원투 펀치상' : '용감한 도전상' }); },
};
/* ---------- 8. 좀비 술래잡기 ---------- */
const ZX = 10.4, ZZ = 5.7, ROCK = [[-6, -2.3, .95], [6, -2.3, .95], [-3.4, 2.7, .95], [3.4, 2.7, .95], [0, -3.6, .8], [-8.6, 2.6, .7], [8.6, 2.6, .7]];   // 숨을 곳: x, z, 반지름
const Zombie = {
  id: 'zombie', name: '좀비 술래잡기', games: 3, limit: 30, slow: 2.8, fast: 3.5, reach: .86, wakeUp: 3, eat: 2.8, leap: .2, per: 14, how: '조이스틱으로 좀비를 피해 도망쳐요! 잡히면 좀비가 되어 친구를 쫓아가요!',
  init() { this.g = 0; list().forEach(p => this.zero(p)); this.fresh(); },
  zero(p) { p.pts = p.ko = p.wins = p.first = p.live = 0; },
  fresh() {
    this.g++; this.st = 'wake'; this.t = 4; this.tk = 9; this.rage = false; this.last = []; this.one = false; const l = list().sort(() => Math.random() - .5).sort((a, b) => a.first - b.first), k = Math.max(1, Math.round(l.length / this.per));   // 첫 좀비는 돌아가며 맡음
    l.forEach((p, i) => { this.spawn(p); if (i < k) { p.first++; p.zom = true; place(p, (i - (k - 1) / 2) * 1.6, 0); p.me = { msg: '첫 좀비가 됐다! 곧 깨어나요', buzz: `f${this.g}` }; } });
    say(`${this.g}번째 판! 첫 좀비는 ${l.slice(0, 3).filter(p => p.zom).map(p => p.name).join(', ')}! 멀리 도망치세요!`);
  },
  spawn(p) { const s = Math.random() < .5 ? -1 : 1; place(p, s * rnd(4.5, 9.8), rnd(-5, 5)); p.dir = -s; p.zom = false; p.turn = p.full = 0; p.cd = p.dash = 0; p.seen = p.taps; p.nr = 0; p.think = 0; p.me = { msg: '좀비를 피해 도망쳐요!' }; },
  add(p) { this.zero(p); this.spawn(p); if (this.st === 'end' || this.st === 'run' && this.t < this.limit - 8) { p.zom = true; p.me = { msg: '좀비로 참가! 친구를 잡아요!' }; } },
  all() { return { scr: 'stick', act: '질주!', cd: 3000, sub: this.st === 'wake' ? '좀비가 곧 깨어나요' : `${this.g}/${this.games}판`, hot: this.rage }; },
  live: p => ({ num: p.pts, unit: '점', z: p.zom ? 1 : 0, nr: p.nr, ...(p.nr ? { sub: '좀비가 바로 옆에 있어요!' } : null) }),
  humans: () => list().filter(p => !p.zom), zombies: () => list().filter(p => p.zom),
  // 로봇: 사람은 가까운 좀비와 벽에서 멀어지고, 좀비는 가까운 사람을 쫓음
  bot(p, hu, zo, dt) {
    if ((p.think -= dt) > 0) return; p.think = rnd(.15, .45);
    if (p.zom) { const q = hu.reduce((a, h) => !a || near(h, p) < near(a, p) ? h : a, null); if (!q || this.st !== 'run') { p.jx = p.jy = 0; return; } aimAt(p, q.x3 + q.ux * .25 + rnd(-.5, .5), q.z3 + q.uz * .25 + rnd(-.5, .5)); if (near(q, p) < 3 && Math.random() < .3) p.taps++; return; }
    let x = -p.x3 * .035, z = -p.z3 * .07, d0 = 99; for (const q of zo) { const d = Math.max(.4, near(p, q)); d0 = Math.min(d0, d); if (d < 6) { x += (p.x3 - q.x3) / d ** 2.4; z += (p.z3 - q.z3) / d ** 2.4; } }
    x -= Math.sign(p.x3) * Math.max(0, Math.abs(p.x3) - ZX + 1.8) * .6; z -= Math.sign(p.z3) * Math.max(0, Math.abs(p.z3) - ZZ + 1.5) * .6; x += rnd(-.12, .12); z += rnd(-.12, .12); const m = Math.hypot(x, z) || 1, go = d0 < 5.5 ? 95 : 40; p.jx = x / m * go; p.jy = z / m * go; if (d0 < 1.9 && Math.random() < .35) p.taps++;
  },
  move(p, dt, sp) {
    p.cd = Math.max(0, p.cd - dt); p.dash = Math.max(0, p.dash - dt);
    if (p.taps !== p.seen) { p.seen = p.taps; if (!p.cd) { p.cd = 2.8; p.dash = p.zom ? this.leap : .32; const a = Math.hypot(p.jx, p.jy) > 10 ? Math.atan2(p.jx, p.jy) : p.dir; p.dir = a; const v = p.zom ? 7.5 : 10; p.ux = Math.sin(a) * v; p.uz = Math.cos(a) * v; Sfx.swish(); View.puff(p.x3, .2, p.z3, 5, ['#fff', p.zom ? '#8fe05a' : SUN]); } }
    if (p.dash) { p.x3 += p.ux * dt; p.z3 += p.uz * dt; p.run = true; p.ph += dt * 24; } else drive(p, dt, sp, 10);
    for (const [x, z, r] of ROCK) { const dx = p.x3 - x, dz = p.z3 - z, d = Math.hypot(dx, dz) || .01, m = r + .45; if (d < m) { p.x3 = x + dx / d * m; p.z3 = z + dz / d * m; } } fence(p, ZX, ZZ);
  },
  update(dt) {
    this.t -= dt; const hu = this.humans(), zo = this.zombies();
    if (this.st === 'end') { list().forEach(p => p.run = false); if (this.t <= 0) { if (this.g >= this.games) return this.done(); this.fresh(); } return; }
    const run = this.st === 'run', zs = this.rage ? this.fast : this.slow;
    for (const p of list()) { if (p.bot) this.bot(p, hu, zo, dt); p.turn = Math.max(0, p.turn - dt); p.full = Math.max(0, p.full - dt); if (p.zom && (!run || p.turn)) { p.run = false; p.seen = p.taps; continue; } this.move(p, dt, p.zom ? zs * (p.full ? .45 : 1) : 5); }
    apart(hu, .9); apart(zo, .9);
    const k = Math.ceil(this.t);
    if (!run) { if (k !== this.tk && k < 4 && k > 0) { this.tk = k; Sfx.tick(1); } if (this.t <= 0) { this.st = 'run'; this.t = this.limit; this.sec = 0; this.tk = 99; shake = .3; tone(90, .9, 'sawtooth', .16, 55); say('좀비가 깨어났습니다! 도망치세요!'); zo.forEach(p => p.me = { msg: '친구를 잡아요!', buzz: `z${this.g}` }); } return; }
    for (const h of hu) { let d = 99, by = null; for (const q of zo) if (!q.turn && !q.full) { const e = near(h, q); if (e < d) { d = e; by = q; } } h.nr = d < (h.nr ? 3.2 : 2.4) ? 1 : 0; if (d < this.reach) this.bite(h, by); }
    if ((this.sec += dt) >= 4) { this.sec -= 4; this.humans().forEach(p => { p.pts++; p.live++; }); }
    const left = this.humans(); if (this.t < 9 && !this.rage) { this.rage = true; Music.fast = 1.25; say('좀비 폭주! 더 빨라집니다!'); View.pop('좀비 폭주!', 0, 2.5, 0, { n: 110, f: '#a8f05a', d: 1.4 }); }
    if (left.length === 1 && !this.one && list().length > 3) { this.one = true; View.zoom(left[0], '마지막', 3); say(`마지막 한 명! ${left[0].name} 선수, 끝까지 버틸 수 있을까요?`); }
    if (k < 6 && k !== this.tk && k > 0) { this.tk = k; Sfx.tick(1); }
    if (!left.length || this.t <= 0) return this.close(left);
    say(left.length > zo.length ? pickOne([`사람 ${left.length}명, 좀비 ${zo.length}명!`, '구석에 몰리면 위험합니다!']) : pickOne([`이제 ${left.length}명 남았습니다!`, '좀비가 점점 많아집니다!']), true);
  },
  bite(h, by) { h.zom = true; h.turn = this.wakeUp; by.full = this.eat; by.dash = 0; h.nr = 0; h.ux = h.uz = 0; this.last = [h]; h.me = { msg: '좀비가 됐다! 친구를 잡아요!', buzz: `b${this.g}` }; by.pts += 2; by.ko++; by.me = { msg: `${h.name} 잡았다! +2점`, buzz: Math.random() }; Sfx.hit(); tone(220, .5, 'sawtooth', .08, 80); shake = Math.max(shake, .12); View.bite(h); feed(`${by.name} > ${h.name} 냠!`, '#4f9e2f'); },
  close(left) {
    this.st = 'end'; this.t = 4; Music.fast = 1; const w = this.last = left.length ? left : this.last; w.forEach(p => { p.pts += 5; p.wins++; p.nr = 0; p.me = { msg: left.length ? '살아남았다! +5점' : '가장 오래 버텼다! +5점', happy: 1, buzz: `w${this.g}` }; }); this.safe = left.length;
    if (left.length) { Sfx.fanfare(); Sfx.cheer(.25, 2.5); View.confetti(); say(left.length === 1 ? `${iga(left[0].name)} 혼자 살아남았습니다!` : `${left.length}명이 살아남았습니다!`); } else { Sfx.crash(); say(`모두 좀비가 됐습니다! 가장 오래 버틴 선수는 ${w[0] ? w[0].name : '없음'}!`); }
  },
  done() { const l = list().sort((a, b) => b.pts - a.pts || b.wins - a.wins || b.live - a.live), top = [...l].sort((a, b) => b.ko - a.ko)[0], fast = [...l].sort((a, b) => b.live - a.live).slice(0, Math.ceil(l.length / 3)); finish({ rank: l, label: p => `${p.pts}점, ${p.ko}명 잡음`, tw: better(p => p.pts), award: p => l[0] === p ? '최강 생존왕상' : p === top && p.ko ? '좀비 대장상' : p.wins ? '끝까지 생존상' : fast.includes(p) ? '바람 같은 발상' : p.ko > 2 ? '무서운 좀비상' : '열심히 달린상' }); },
};
const MODES = { light: Light, tug: Tug, bomb: Bomb, paint: Paint, ice: Ice, gourd: Gourd, punch: Punch, zombie: Zombie };
