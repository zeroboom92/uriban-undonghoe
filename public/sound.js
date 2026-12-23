// 효과음, 배경음악, 음성 중계. 음원 파일 없이 브라우저가 직접 만들어 냅니다.
let ac = null, mute = false, voiceOn = true, out = null, bgm = null;
try { mute = localStorage.undongMute === '1'; voiceOn = localStorage.undongVoice !== '0'; } catch {}
const audio = () => {
  if (!ac) try {
    ac = new AudioContext(); const cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = mute ? 0 : 1; out.connect(cp); bgm = ac.createGain(); bgm.gain.value = .5; bgm.connect(out);
  } catch {}
  if (ac && ac.state === 'suspended') ac.resume();
};
const setMute = v => { mute = v; if (out) out.gain.value = v ? 0 : 1; if (v && window.speechSynthesis) speechSynthesis.cancel(); try { localStorage.undongMute = v ? '1' : '0'; } catch {} };
const setVoice = v => { voiceOn = v; if (!v && window.speechSynthesis) speechSynthesis.cancel(); try { localStorage.undongVoice = v ? '1' : '0'; } catch {} };
function tone(f, d = .12, type = 'triangle', v = .16, to, at = 0, dest) {
  if (!ac || mute) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = Math.max(ac.currentTime, at || ac.currentTime);
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(dest || out); o.start(t); o.stop(t + d + .02);
}
let hiss = null;
function noise(d, v, f0, type = 'lowpass', at = 0, dest, soft) {
  if (!ac || mute) return;
  if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const a = hiss.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(), t = at || ac.currentTime;
  s.buffer = hiss; s.loop = true; l.type = type; l.frequency.value = f0; g.gain.setValueAtTime(soft ? .0001 : v, t); if (soft) g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(l).connect(g).connect(dest || out); s.start(t, Math.random()); s.stop(t + d + .02);
}
const later = s => ac ? ac.currentTime + s : 0;
const Sfx = {
  fanfare: () => [[523, 0], [523, .13], [523, .26], [698, .39], [880, .62], [1047, .85]].forEach(([f, t], i) => { tone(f, i > 3 ? .5 : .16, 'square', .09, 0, later(t)); tone(f / 2, .3, 'triangle', .12, 0, later(t)); }),
  cheer: (v = .22, d = 2.2) => { noise(d, v, 1100, 'bandpass', 0, null, 1); noise(d * .8, v * .6, 2300, 'bandpass', 0, null, 1); for (let i = 0; i < 6; i++) tone(500 + Math.random() * 500, .35, 'sine', .025, 1100 + Math.random() * 500, later(.1 + Math.random() * d * .5)); },
  boom: () => { noise(1.1, .7, 600); tone(130, .8, 'sine', .5, 32); }, hit: () => { noise(.12, .3, 900); tone(210, .16, 'square', .1, 70); },
  splash: () => { noise(.55, .3, 1500, 'bandpass'); tone(500, .3, 'sine', .1, 110); }, pop: () => tone(520, .09, 'sine', .16, 1050), jump: () => tone(300, .16, 'sine', .1, 640),
  coin: () => { tone(988, .08, 'square', .06); tone(1319, .22, 'square', .06, 0, later(.08)); }, whistle: () => { for (let i = 0; i < 9; i++) tone(2350 + i % 2 * 160, .06, 'square', .05, 0, later(i * .045)); },
  tick: hot => tone(hot ? 950 : 640, .06, 'square', .06), swish: () => noise(.16, .1, 2600, 'bandpass'), bad: () => { tone(330, .18, 'sawtooth', .08, 200); tone(220, .35, 'sawtooth', .08, 90, later(.16)); },
  roll: d => { for (let t = 0; t < d; t += .045) noise(.05, .06 + .13 * t / d, 420, 'lowpass', later(t)); }, crash: () => { noise(1.3, .22, 5000, 'highpass'); tone(110, .4, 'sine', .4, 45); },
};

/* 배경음악: 4마디를 되풀이. 숫자는 음계에서 몇 번째 음인지 */
const SONG = {
  lobby: { bpm: 112, root: 60, ch: [0, 5, 3, 4], lead: '0.2.4.2.5..4....0.2.4.7.5.4.2...3.5.7.5.8..7....4.2.1.2.4.4.4...' },
  light: { bpm: 100, root: 57, minor: 1, ch: [0, 0, 5, 4], lead: '0...2...0...3...2...0...........5...4...3...2...4...4...........' },
  tug: { bpm: 138, root: 57, minor: 1, ch: [0, 5, 6, 0], lead: '0.0.2.3.4...2...5.5.4.3.2...0...6.6.5.4.6...8...7.7.4.4.7.......' },
  bomb: { bpm: 146, root: 62, minor: 1, ch: [0, 3, 0, 4], lead: '0..0..2.3..2..0.3..3..5.7..5..3.0..0..2.3..4..5.4..4..6.8..6..4.' },
  paint: { bpm: 132, root: 65, ch: [0, 3, 4, 0], lead: '4.4..2.4.7..4...5.5..3.5.8..5...6.6..4.6.8..6...7.4.2.4.7...7...' },
  ice: { bpm: 126, root: 67, ch: [0, 4, 5, 3], lead: '7..4..2.4.......8..6..4.6.......9..7..5.7.......7.5.3.5.7.8.9...' },
  gourd: { bpm: 128, root: 62, ch: [0, 0, 3, 4], lead: '4.4.5.4.2.0.2...4.4.5.4.2...2...5.5.7.5.4.2.4...4.2.1.2.4...4...' },
  punch: { bpm: 108, root: 55, minor: 1, ch: [0, 0, 5, 4], lead: '0.....2.....3...4.....3.....2...5.....4.....3...1.....2.....4...' },
  zombie: { bpm: 134, root: 52, minor: 1, ch: [0, 0, 5, 4], lead: '0..0..1.0...4...0..0..1.0...5...5..5..4.3...1...4..4..5.4.3.1...' },
  result: { bpm: 120, root: 60, ch: [0, 3, 4, 0], lead: '0.0.2.4.7...4...5.5.7.5.3.......4.4.6.8.6.4.....7...4...7.......' },
};
const Music = {
  id: null, step: 0, next: 0, fast: 1,
  play(id) { if (this.id === id) return; this.id = id; this.step = 0; this.fast = 1; this.next = ac ? ac.currentTime + .05 : 0; },
  tickAll() {
    const s = SONG[this.id]; if (!ac || !s || mute || ac.state !== 'running') { this.next = 0; return; }
    if (this.next < ac.currentTime) this.next = ac.currentTime + .05;
    const sc = s.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], hz = (n, o = 0) => 440 * 2 ** ((s.root + sc[(n % 7 + 7) % 7] + 12 * (Math.floor(n / 7) + o) - 69) / 12);
    while (this.next < ac.currentTime + .25) {
      const i = this.step % 64, b = i % 16, c = s.ch[i >> 4], t = this.next, q = 60 / (s.bpm * this.fast) / 4;
      if (b % 8 === 0 || b === 6 && this.fast > 1) tone(140, .16, 'sine', .55, 42, t, bgm);
      if (b % 8 === 4) { noise(.13, .2, 1800, 'bandpass', t, bgm); tone(190, .08, 'triangle', .16, 120, t, bgm); }
      if (b % 2 === 0) noise(.035, b % 4 ? .1 : .05, 7500, 'highpass', t, bgm);
      if (b % 4 === 0 || b % 8 === 6) tone(hz(c, -2), q * 2.2, 'triangle', .3, 0, t, bgm);
      if (b % 4 === 2) for (const k of [0, 2, 4]) tone(hz(c + k, -1), q * 1.4, 'square', .035, 0, t, bgm);
      const n = s.lead[i]; if (n !== '.' && (this.step >> 6) % 4 !== 3) { tone(hz(+n), q * 2.4, 'square', .06, 0, t, bgm); tone(hz(+n, 1), q * 1.5, 'sine', .05, 0, t, bgm); }
      this.step++; this.next += q;
    }
  },
};
setInterval(() => Music.tickAll(), 60);

/* 음성 중계: 컴퓨터에 한국어 음성이 있으면 큰 사건만 읽음 */
function speak(t, force) {
  const s = window.speechSynthesis; if (!s || !voiceOn || mute || !ac) return;
  if (s.speaking || s.pending) { if (!force) return; s.cancel(); }
  const v = s.getVoices().filter(v => /^ko/i.test(v.lang)); if (!v.length) return;
  const u = new SpeechSynthesisUtterance(t); u.voice = v.find(x => /natural|google/i.test(x.name)) || v[0]; u.lang = 'ko-KR'; u.rate = 1.25; u.pitch = 1.15; s.speak(u);
}
if (window.speechSynthesis) speechSynthesis.getVoices();
