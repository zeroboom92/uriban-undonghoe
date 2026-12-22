// 3D 운동장과 중계 카메라. 게임 규칙은 game.js에 있고, 여기서는 그리기만 합니다.
const $ = i => document.getElementById(i), W = 1600, H = 900, NAVY = '#14233f', SUN = '#ffcf2e';
const cv = $('c'), c = cv.getContext('2d');
const TN = ['빨강 팀', '파랑 팀'], TC = ['#ef4a3a', '#2b82e6'];
const View = (() => {
  const V = THREE, gl = new V.WebGLRenderer({ canvas: $('g'), antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = V.PCFSoftShadowMap; gl.autoClear = false;
  const scene = new V.Scene(), cam = new V.PerspectiveCamera(35, 16 / 9, .5, 160), cam2 = new V.PerspectiveCamera(30, 1.5, .3, 160);
  scene.fog = new V.Fog('#cdeefb', 45, 110);
  { const k = document.createElement('canvas'); k.width = 4; k.height = 256; const x = k.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#2d9fe3'); g.addColorStop(.55, '#a9e0f7'); g.addColorStop(1, '#fdf3d6'); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new V.CanvasTexture(k); t.colorSpace = V.SRGBColorSpace; scene.background = t; }
  const sun = Chars.lights(scene); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 14, bottom: -14, near: 1, far: 50 });
  const { merge, ball, cone } = Chars, L = o => new V.MeshLambertMaterial(o), vmat = L({ vertexColors: true });
  const box = (x, y, z, w, h, d) => new V.BoxGeometry(w, h, d).translate(x, y, z), cyl = (x, y, z, r, h, r2 = r) => new V.CylinderGeometry(r2, r, h, 20).translate(x, y, z);
  const add = (geo, m = vmat, to = scene, shadow = true) => { const o = new V.Mesh(geo, m); o.castShadow = shadow; o.receiveShadow = true; to.add(o); return o; };

  /* 운동장 */
  const flat = (x, z, w, d, y) => new V.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z);
  { const g = [[new V.CircleGeometry(90, 40).rotateX(-Math.PI / 2), '#7cc552']]; for (let i = -9; i < 9; i += 2) g.push([flat(i * 5, 0, 5, 90, .004), '#86d05b']); add(merge(g), vmat, scene, false); }
  { const g = [[flat(0, 0, 70, 14.4, .012), '#dd6b47']]; for (let i = 0; i <= 6; i++) g.push([flat(0, -7.2 + i * 2.4, 70, .1, .02), '#fbe9dc']); var track = add(merge(g), vmat, scene, false); }
  { // 학교
    const g = [[box(0, 3.6, -25, 30, 7.2, 5), '#fff1d8'], [box(0, 7.4, -25, 31, .5, 6), '#ef7d55'], [box(0, 5, -23.6, 7, 10, 4), '#ffd99a'], [cone(0, 0, 0, 5.4, 2.6).rotateY(Math.PI / 4).translate(0, 11.3, -23.6), '#ef7d55'], [box(0, 1.4, -21.55, 2.6, 2.8, .2), '#8a5636'], [new V.CylinderGeometry(1.15, 1.15, .2, 28).rotateX(Math.PI / 2).translate(0, 7.6, -21.55), '#fff'], [box(0, 7.95, -21.4, .13, .8, .06), NAVY], [box(.28, 7.6, -21.4, .6, .13, .06), NAVY]];
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) g.push([box(s * (5 + i * 2.2), 2.3 + j * 2.9, -22.45, 1.5, 1.6, .15), '#7cc9ea'], [box(s * (5 + i * 2.2), 2.3 + j * 2.9, -22.36, .1, 1.6, .08), '#fff']);
    add(merge(g));
    const t = []; const tree = (x, z, s, k) => t.push([cyl(x, s * .9, z, .28 * s, 1.8 * s), '#8a5636'], [ball(x, 2.9 * s, z, 1.5 * s, 1.4 * s, 1.4 * s), k], [ball(x - .9 * s, 2.2 * s, z + .3, s, .9 * s, s), k], [ball(x + .9 * s, 2.3 * s, z + .2, s, .9 * s, s), k]);
    [[-20, -17, 1.2], [-25, -20, 1.5], [-31, -15, 1.3], [20, -17, 1.2], [25, -20, 1.5], [31, -15, 1.3], [-37, -9, 1.4], [37, -9, 1.4]].forEach((a, i) => tree(...a, i % 2 ? '#3f9f49' : '#55b34d'));
    for (const [x, z, a, b] of [[-45, -48, 26, 12], [0, -58, 34, 15], [42, -50, 28, 13]]) t.push([ball(x, 0, z, a, b, 12), '#8fcf8a']); add(merge(t));
    // 응원석과 천막
    const st = [[box(0, .45, -10.6, 27, .9, 1.3), '#fff'], [box(0, .95, -12, 27, 1.9, 1.5), '#e8eef4']];
    for (const [x, k] of [[-18, '#ef4a3a'], [18, '#2b82e6']]) { for (const a of [-1.9, 1.9]) for (const b of [-1.3, 1.3]) st.push([cyl(x + a, 1.3, -11 + b, .07, 2.6), '#fff']); st.push([cone(0, 0, 0, 3.3, 1.5).rotateY(Math.PI / 4).scale(1, 1, .75).translate(x, 3.3, -11), k], [box(x, .6, -11, 3, .12, 1.2), '#fff']); } add(merge(st));
  }
  const clouds = new V.Group(); for (let i = 0; i < 6; i++) { const m = add(merge([[ball(0, 0, 0, 2.4, 1.3, 1.2), '#fff'], [ball(2, -.2, 0, 1.8, .9, 1), '#fff'], [ball(-2.1, -.25, 0, 1.7, .8, 1), '#fff']]), L({ vertexColors: true, emissive: '#8fb8cc', fog: false }), clouds, false); m.position.set(-40 + i * 16, 15 + i % 3 * 3.2, -38); } scene.add(clouds);
  // 관중 (한 번에 그림)
  const CN = 46, M = new V.Matrix4(), body = new V.InstancedMesh(ball(0, .45, 0, .36, .46, .3, 0, 10), L({}), CN), heads = new V.InstancedMesh(merge([[ball(0, 1.14, 0, .36, .35, .33, 0, 14), '#ffdcbc'], [ball(0, 1.27, -.07, .385, .3, .35, 0, 12), '#5a3a2a'], [ball(-.13, 1.13, .31, .045, .06, .03, 0, 8), '#2a1d18'], [ball(.13, 1.13, .31, .045, .06, .03, 0, 8), '#2a1d18'], [ball(0, 1, .31, .08, .05, .03, 0, 8), '#c2404a']]), vmat, CN);
  { const k = new V.Color(); for (let i = 0; i < CN; i++) body.setColorAt(i, k.set(COLORS[i * 7 % 10])); body.castShadow = heads.castShadow = true; scene.add(body, heads); }
  // 만국기
  const flags = []; { const g = new V.BufferGeometry(); g.setAttribute('position', new V.Float32BufferAttribute([-.42, 0, 0, .42, 0, 0, 0, -.85, 0], 3)); g.computeVertexNormals(); const pole = [];
    for (const [x0, x1, z0, z1, y] of [[-21, 0, -9, -9.4, 7.4], [0, 21, -9.4, -9, 7.4]]) for (let i = 0; i < 17; i++) { const t = i / 16, m = new V.Mesh(g, new V.MeshBasicMaterial({ color: COLORS[(i * 3 + (x0 ? 0 : 1)) % 10], side: V.DoubleSide })); m.position.set(x0 + (x1 - x0) * t, y - 7 * t * (1 - t), z0 + (z1 - z0) * t); flags.push(m); scene.add(m); }
    for (const x of [-21, 0, 21]) pole.push([cyl(x, 3.8, -9.3, .11, 7.6), '#fff'], [ball(x, 7.7, -9.3, .24, .24, .24), SUN]); add(merge(pole)); }

  /* 게임 1 소품 */
  const G = { light: new V.Group(), tug: new V.Group(), bomb: new V.Group(), result: new V.Group() }; for (const k in G) scene.add(G[k]);
  function hibiscus() {
    const f = new V.Group(), h = new V.Group(), a = [], b = []; for (let i = 0; i < 5; i++) { const r = i * Math.PI * .4; a.push([ball(0, 1.45, 0, .98, 1.25, .2).rotateZ(r), i % 2 ? '#ff86bb' : '#ff9ac7'], [ball(0, 1, .13, .3, .8, .12).rotateZ(r), '#d92b74']); }
    a.push([ball(0, 0, .22, .98, .98, .42, 0, 26), '#ffe58c'], [ball(0, 0, -.3, .8, .8, .35), '#58b548']); for (let i = 0; i < 5; i++) a.push([cone(0, .95, -.32, .34, 1.1).rotateZ(i * Math.PI * .4 + .6), '#4aa53d']);
    for (const s of [-1, 1]) a.push([ball(s * .36, .08, .6, .13, .19, .07), '#2a1d18'], [ball(s * .4, .15, .66, .045, .055, .02), '#fff'], [new V.BoxGeometry(.42, .1, .06).rotateZ(-s * -.4).translate(s * .38, .4, .56), '#2a1d18'], [ball(s * .62, -.2, .48, .15, .1, .05), '#ff9b6b']); a.push([new V.TorusGeometry(.17, .045, 8, 14, Math.PI).translate(0, -.42, .6), '#2a1d18']);
    const m = add(merge(a), Chars.mat('#fff').clone(), h); m.material.vertexColors = true; h.position.y = 4.1; f.add(h);
    b.push([cyl(0, 1.7, 0, .2, 3.4), '#4aa53d']); for (const s of [-1, 1]) b.push([ball(s * .95, 1.5, 0, .9, .16, .4, s * .5), '#58b548']); b.push([cyl(0, .35, 0, .95, .7, 1.2), '#e0683f'], [cyl(0, .72, 0, 1.3, .16), '#ef7d55']); add(merge(b), vmat, f); f.head = h; return f;
  }
  const tag = hibiscus(); tag.position.set(12.6, 0, 0); G.light.add(tag);
  { const g = []; for (let i = 0; i < 24; i++) for (let j = 0; j < 2; j++) g.push([flat(9.4 + j * .6, -6.9 + i * .6, .6, .6, .03), (i + j) % 2 ? '#fff' : '#1b1b22']); g.push([flat(-9.8, 0, .22, 14.4, .03), '#fff']); add(merge(g), vmat, G.light, false); }
  /* 게임 2 소품 */
  const rope = new V.Group(); G.tug.add(rope); { const g = [[new V.CylinderGeometry(.11, .11, 44, 10).rotateZ(Math.PI / 2).translate(0, .82, 0), '#d8a565']]; for (let i = -54; i < 54; i++) g.push([new V.TorusGeometry(.115, .035, 5, 10).rotateY(Math.PI / 2 - .5).translate(i * .4, .82, 0), '#a8743a']); g.push([box(0, .82, 0, .2, .34, .34), '#fff'], [new V.ConeGeometry(.42, 1, 3).rotateX(Math.PI).scale(1, 1, .25).translate(0, .2, .16), SUN]); add(merge(g), vmat, rope); }
  add(new V.CylinderGeometry(1.75, 1.75, .06, 36).scale(1, 1, 1.75).translate(0, .03, 0), L({ color: '#4cc3f0', emissive: '#0f5f8a', emissiveIntensity: .35 }), G.tug, false); add(new V.TorusGeometry(1.78, .16, 8, 40).rotateX(Math.PI / 2).scale(1, 1, 1.75), L({ color: '#a86a3d' }), G.tug);
  /* 게임 3 소품 */
  add(box(0, .25, 0, 19.5, .5, 13), L({ color: '#2f4a7d' }), G.bomb); add(box(0, .3, 0, 18.8, .5, 12.3), L({ color: '#35c0ea', emissive: '#0a4f7d', emissiveIntensity: .4 }), G.bomb, false);
  const slabs = ZONES.map((z, i) => { const g = new V.Group(), m = add(merge([[box(0, 0, 0, 7.9, .7, 5.1), '#fff'], [box(0, .36, 0, 7.3, .06, 4.5), '#eee']]), L({ vertexColors: true, color: z.bg }), g); g.m = m; g.position.set(i % 2 ? 4.13 : -4.13, .7, i > 1 ? 2.72 : -2.72); G.bomb.add(g); return g; });
  add(cyl(0, 1.1, 0, 1.9, .5), L({ color: '#fff' }), G.bomb);
  const bombGeo = merge([[ball(0, 0, 0, .95, .95, .95, 0, 24), '#262833'], [cyl(0, .95, 0, .3, .3), '#4b4f60'], [ball(-.3, .32, .82, .13, .22, .06), '#fff'], [ball(.3, .32, .82, .13, .22, .06), '#fff'], [ball(-.27, .28, .87, .06, .1, .04), '#111'], [ball(.27, .28, .87, .06, .1, .04), '#111'], [new V.TorusGeometry(.24, .05, 6, 14, Math.PI).rotateZ(Math.PI).translate(0, -.05, .9), '#fff'], [new V.TorusGeometry(.35, .06, 6, 12, 1.8).translate(.35, 1.05, 0), '#d8a565']]);
  const bombs = [0, 1, 2, 3].map(() => { const b = add(bombGeo, Chars.mat('#fff').clone(), G.bomb); b.material.vertexColors = true; b.material.roughness = .35; const s = new V.Mesh(new V.IcosahedronGeometry(.25), new V.MeshBasicMaterial({ color: SUN })); s.position.set(.02, 1.4, 0); b.add(s); b.sp = s; b.visible = false; return b; });
  const flash = [0, 1, 2].map(() => { const m = new V.Mesh(new V.SphereGeometry(1, 20, 14), new V.MeshBasicMaterial({ color: '#ffb02e', transparent: true })); m.visible = false; m.t = 1; scene.add(m); return m; });
  /* 시상대 */
  { const g = []; for (const [x, h, k] of [[0, 2.3, '#ffc21f'], [-2.7, 1.5, '#cfd9e2'], [2.7, 1, '#e2955a']]) g.push([box(x, h / 2, 0, 2.6, h, 2.2), k], [box(x, h, 0, 2.7, .14, 2.3), '#fff']); add(merge(g), vmat, G.result); }

  /* 색종이와 파편 */
  const PN = 420, parts = new V.InstancedMesh(new V.BoxGeometry(.24, .16, .05), L({ emissive: '#fff', emissiveIntensity: .12 }), PN), pool = Array.from({ length: PN }, () => ({ l: 0 })); let pi = 0; parts.frustumCulled = false; scene.add(parts); for (let i = 0; i < PN; i++) parts.setColorAt(i, new V.Color('#fff'));
  const R = (a, b) => a + Math.random() * (b - a), dummy = new V.Object3D(), kc = new V.Color();
  function spray(x, y, z, n, cols, pow, o = {}) { for (let i = 0; i < n; i++) { const p = pool[pi], a = R(0, 6.28), v = R(.3, 1) * pow; Object.assign(p, { x: x + R(-1, 1) * (o.w || 0), y: y + R(0, o.h || 0), z: z + R(-1, 1) * (o.d || 0), vx: Math.cos(a) * v * .6, vy: o.fall ? R(-2, -1) : R(.6, 1.3) * pow, vz: Math.sin(a) * v * .6, l: R(1, 2) * (o.life || 1), g: o.fall ? .4 : 12, s: R(.6, 1.5) * (o.s || 1), r: R(0, 6) }); parts.setColorAt(pi, kc.set(cols[i % cols.length])); pi = (pi + 1) % PN; } parts.instanceColor.needsUpdate = true; }
  const boom = i => { const s = slabs[i].position; spray(s.x, 1.4, s.z, 70, ['#ff8a1f', SUN, '#ef4a3a', '#4b4f60'], 9, { s: 1.6, life: .9 }); const f = flash.find(m => m.t >= 1); if (f) { f.t = 0; f.position.set(s.x, 1.6, s.z); } };
  const confetti = () => spray(0, 7, -1, 260, COLORS, 1.2, { w: 13, h: 9, d: 6, fall: 1, life: 4 });

  /* 선수 */
  const objs = new Map();
  function obj(p) { let o = objs.get(p.id); if (!o) { o = Chars.make(p.kind, p.color); o.p = p; o.ry = 0; scene.add(o.g); objs.set(p.id, o); } return o; }
  function put(p, x, y, z, ry, o = {}) { const k = obj(p); k.seen = true; k.g.position.set(x, y, z); k.g.rotation.set(o.tx || 0, ry, o.tz || 0); k.g.scale.setScalar(o.s || 1); k.setColor(o.color || k.base); k.pose(o); k.lab = o.nolabel ? null : p.name; k.off = !p.on; }

  /* 카메라: 목표 지점과 거리만 정하면 부드럽게 따라감 */
  const now = { t: new V.Vector3(0, 3, 0), p: new V.Vector3(0, 6, 22) }, want = { t: new V.Vector3(), p: new V.Vector3() }; let cut = true;
  const shot = (tx, ty, tz, dx, dy, dz, dist) => { want.t.set(tx, ty, tz); want.p.set(dx, dy, dz).normalize().multiplyScalar(dist).add(want.t); };
  let pip = null; const zoom = (p, label, t = 2.4) => { pip = { p, label, t }; };

  /* 글자 (3D 위에 겹치는 2D 캔버스) */
  const font = (n, f) => c.font = `${n}px ${f},"Malgun Gothic","Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif`;
  function text(t, x, y, n, fill = '#fff', stroke, align = 'center', f = 'Title') { font(n, f); c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (stroke) { c.strokeStyle = stroke; c.lineWidth = n * .22; c.strokeText(t, x, y); } c.fillStyle = fill; c.fillText(t, x, y); }
  function slant(x, y, w, h, f, k = 14) { c.fillStyle = f; c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + w + k, y); c.lineTo(x + w - k, y + h); c.lineTo(x - k, y + h); c.fill(); }
  const v3 = new V.Vector3(); const proj = (x, y, z, k = cam) => { v3.set(x, y, z).project(k); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
  function labels() {
    const used = [], l = [...objs.values()].filter(o => o.lab).map(o => { const g = o.g; return { o, d: g.position.distanceTo(cam.position) }; }).sort((a, b) => a.d - b.d);
    for (const { o, d } of l) { const g = o.g.position, tall = (o.p.kind === 1 ? 2.75 : 2.2) * o.g.scale.x; let [x, y] = proj(g.x, g.y + tall, g.z); const n = Math.max(18, Math.min(34, 460 / d)); font(n, 'Txt'); const w = c.measureText(o.lab).width + n * .7, h = n * 1.25; for (let k = 0; k < 4 && used.some(u => Math.abs(u[0] - x) < (u[2] + w) / 2 - 4 && Math.abs(u[1] - y) < h - 4); k++) y -= h * .8; used.push([x, y, w]); const me = o.p.id === 'me'; c.globalAlpha = o.off ? .5 : 1; c.fillStyle = me ? SUN : '#14233fd9'; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fill(); text(o.lab, x, y + n * .04, n, me ? NAVY : '#fff', null, 'center', 'Txt'); c.globalAlpha = 1; }
  }
  function hud(name, right, hot) { font(32, 'Txt'); const w = c.measureText(name).width + 56; slant(38, 24, w, 58, NAVY); text(name, 38 + w / 2, 54, 32, '#fff', null, 'center', 'Txt'); slant(38 + w + 6, 24, 120, 58, hot ? '#ef4a3a' : SUN); text(right, 38 + w + 66, 55, 42, hot ? '#fff' : NAVY); return 38 + w + 150; }

  /* 장면별 배치 */
  const LZ = (p, n) => ((p.lane * 7 % n) / n - .5) * 12.4, LX = p => -13.4 + p.lane % 3 * 1.15 * (1 - p.pr) + p.pr * 24;
  const Scene = {
    lobby(l) { for (const p of l) put(p, (p.x - 800) / 64, 0, (p.y - 560) / 38, p.vx < 0 ? -1 : 1, { walk: p.ph, s: .95 }); shot(0, 4.3, 0, 0, .07, 1, 25); },
    light(l, m, play) {
      l = l.filter(p => p.pr !== undefined); const n = Math.max(12, m.i); let a = 99;
      for (const p of l) { const done = p.rank, st = p.stun > 0; if (!done) a = Math.min(a, LX(p)); put(p, done ? 10.9 + (p.rank - 1) % 4 * 1.2 : LX(p), done ? Math.abs(Math.sin(clock * 6 + p.lane)) * .5 : 0, done ? (p.rank % 2 ? 1 : -1) * (2.6 + (p.rank - 1 >> 2) * .9) : LZ(p, n), done ? -.5 : st ? .3 : 1.15, { walk: p.mv ? p.ph : 0, sad: st, happy: done, arms: done || st ? 2 : 0, tz: st ? Math.sin(clock * 25) * .13 : 0, s: 1.05 }); }
      tag.head.rotation.y = 2.55 - m.face * 3.2 + (m.face ? 0 : Math.sin(clock * 3) * .1); const hot = m.st === 'watch'; tag.scale.setScalar(1 + (hot && m.w < .4 ? Math.sin(m.w / .4 * Math.PI) * .18 : 0));
      if (a > 20) a = 0; const wd = 15.5 - a; shot((a + 14.5) / 2, 2.2, .4, -.16, .62, 1, Math.max(17, wd / 2 / .5 + 2.5) - (hot ? 1.2 : 0));
    },
    tug(l, m) {
      const over = m.rest > 0, sl = over ? Math.min(1, (4 - m.rest) * 2.2) : 0, sx = m.pos * 2 + (over ? (m.last ? 1 : -1) * sl * 1.7 : 0); rope.position.set(sx, over ? -sl * .7 : 0, 0);
      for (const p of l) { if (p.team === undefined) continue; const s = p.team ? 1 : -1, cols = Math.ceil(m.size[p.team] / 2), gap = Math.min(1.35, 11.5 / Math.max(1, cols)), col = p.slot >> 1, z = (p.slot % 2 ? 1 : -1) * .62, x = sx + s * (2.5 + col * gap + (p.slot % 2) * .35), win = over && p.team === m.last, lose = over && !win, wet = lose && Math.abs(x) < 1.75; const e = Math.min(1, p.r * .35);
        put(p, x + (over ? 0 : Math.sin(clock * 13 + p.ph) * .06 * e), wet ? -.35 : win ? Math.abs(Math.sin(clock * 7 + p.ph)) * .6 : 0, z, over ? (win ? 0 : -s * 1.2) : -s * 1.25, { arms: win ? 2 : lose ? 0 : 1, happy: win, sad: lose, tz: 0, tx: over ? (lose ? .5 * sl : 0) : -.16 - e * .3, walk: over ? 0 : clock * 9 + p.ph, color: TC[p.team] }); }
      const tight = Math.min(16, 3.5 + Math.max(...m.size) / 2 * 1.35), d = Math.max(15, tight / .5); shot(sx * .5, 2, 0, Math.sin(clock * .25) * .12, .34, 1, m.fever && !over ? d * .86 : d);
    },
    bomb(l, m) {
      const up = m.st === 'boom' ? 3.4 - m.t : 0;
      for (const p of l) { if (p.pts === undefined) continue; const x = (p.bx - 800) / 73, z = (p.by - 437) / 60; let y = p.z ? 1.08 : 1.36, o = { walk: p.mvb ? clock * 17 : 0, s: 1.05 }, ry = p.mvb ? Math.max(-1, Math.min(1, (p.tx0 - p.bx) / 90)) * 1.3 : 0, dx = 0; if (p.dead) { const T = 1.5, k = Math.min(1, up / T), v = p.ph % 1; y += 4 * (3.6 + v * 2) * k * (1 - k); dx = (v - .5) * 1.2 * k; o = { sad: 1, arms: 2, s: 1.05, tx: k < 1 ? -k * 6.28 : -1.25, nolabel: k < 1 }; if (k >= 1) y += .4; } else if (m.st === 'boom') { y += Math.abs(Math.sin(clock * 7 + p.ph)) * .7; o = { happy: 1, arms: 2, s: 1.05 }; } else if (m.st === 'fall') o.arms = 2; put(p, x + dx, y, z, ry, o); }
      slabs.forEach((s, i) => { const h = m.st === 'boom' && m.hit.includes(i); s.m.material.color.set(h ? '#5b5560' : ZONES[i].bg); s.rotation.z = h ? Math.sin(up * 22) * .05 * Math.max(0, 1 - up) : 0; s.position.y = .7 - (h ? .22 * Math.max(0, 1 - up * .5) : 0) + (m.st === 'boom' && !h ? .06 : 0); });
      bombs.forEach((b, j) => { const f = 1 - m.t / 1.5, on = m.st === 'fall' && j < m.hit.length && f > .4; b.visible = on; if (on) { const k = (f - .4) / .6, s = slabs[m.hit[j]].position; b.position.set(s.x, 13 - k * k * 11.2, s.z); b.rotation.set(k * 1.2 - .6, 0, Math.sin(clock * 12) * .2); b.sp.scale.setScalar(1 + Math.sin(clock * 60) * .4); } });
      const near = m.st === 'fall'; shot(0, .9, near ? .2 : .5, Math.sin(clock * .3) * .07, near ? .95 : 1.15, 1, near ? 19 : 20.5);
    },
    result(l, r) {
      const pos = [[0, 2.37], [-2.7, 1.57], [2.7, 1.07]], done = new Set(); r.rank.slice(0, 3).forEach((p, i) => { done.add(p.id); put(p, pos[i][0], pos[i][1] + Math.abs(Math.sin(clock * 5 + i)) * .45, 0, Math.sin(clock * 2 + i) * .25, { happy: 1, arms: 2, s: i ? 1.25 : 1.5, color: p.team !== undefined ? TC[p.team] : null }); });
      l.filter(p => !done.has(p.id)).forEach((p, i) => { const s = i % 2 ? 1 : -1, k = i >> 1; put(p, s * (5.2 + k % 6 * 1.35), Math.abs(Math.sin(clock * 5 + p.ph)) * .25, -1.2 - Math.floor(k / 6) * 1.5, -s * .5, { happy: 1, arms: i % 3 ? 2 : 0, nolabel: 1, color: p.team !== undefined ? TC[p.team] : null }); });
      shot(0, 3.3, 0, Math.sin(clock * .35) * .25, .14, 1, 16.5);
    },
  };
  /* 장면별 글자 */
  const Over = {
    light(l, m) { hud(m.name, Math.max(0, Math.ceil(m.limit - m.t)), m.limit - m.t < 10); if (m.st === 'chant') { slant(330, 104, 940, 118, '#fff', 22); text(CH.join(''), 378, 166, 80, '#f3dbe6', null, 'left'); text(CH.slice(0, m.n).join(''), 378, 166, 80, '#d92b74', null, 'left'); } else { const k = 1 + Math.max(0, .25 - m.w) * 1.4; c.save(); c.translate(800, 163); c.scale(k, k); slant(-300, -66, 600, 132, '#ef4a3a', 24); text('멈춰!', 0, 4, 104); c.restore(); } },
    tug(l, m) { hud(m.name, Math.max(0, Math.ceil(m.limit - m.t)), m.fever); for (const i of [0, 1]) { const x = i ? 806 : 190, r = m.rate; slant(x, 104, 604, 96, TC[i], 18); text(TN[i], i ? x + 570 : x + 34, 154, 52, '#fff', null, i ? 'right' : 'left'); for (let k = 0; k < 2; k++) { c.fillStyle = k < m.win[i] ? SUN : '#0004'; c.beginPath(); c.arc(i ? x + 335 - k * 50 : x + 270 + k * 50, 152, 19, 0, 7); c.fill(); } text('힘 ' + r[i].toFixed(1), i ? x + 34 : x + 570, 154, 40, '#fff', null, i ? 'left' : 'right', 'Txt'); }
      const px = 800 + Math.max(-1, Math.min(1, m.pos)) * 580; c.fillStyle = '#14233fcc'; c.fillRect(200, 212, 1200, 16); c.fillStyle = TC[px < 800 ? 0 : 1]; c.fillRect(Math.min(800, px), 212, Math.abs(px - 800), 16); c.fillStyle = '#fff'; c.fillRect(797, 206, 6, 28); c.fillStyle = SUN; c.beginPath(); c.arc(px, 220, 17, 0, 7); c.fill();
      if (m.fever && !m.rest) text('힘 두 배!', 800, 300, 68 + Math.sin(clock * 10) * 6, SUN, NAVY); if (m.rest) text(`${TN[m.last]} 승리!`, 800, 312, 100, '#fff', TC[m.last]); },
    bomb(l, m) { const x = hud(`폭탄 피하기 ${m.r}/${m.rounds}`, m.st === 'run' ? Math.max(0, Math.ceil(m.t)) : '!', m.t < 3.5 || m.st !== 'run'); const top = l.filter(p => p.pts).sort((a, b) => b.pts - a.pts)[0]; if (top) text(`선두 ${top.name} ${top.pts}점`, x + 20, 54, 32, '#fff', NAVY, 'left', 'Txt');
      slabs.forEach((s, i) => { const n = l.filter(p => p.z === i + 1).length, h = m.st === 'boom' && m.hit.includes(i), R = i % 2, [a, b] = proj(R ? 9.2 : -9.2, 1, s.position.z), x = Math.max(24, Math.min(1446, a - 65)); slant(x, b - 58, 130, 116, h ? '#4b4650' : ZONES[i].dark, 10); text(ZONES[i].name, x + 65, b - 26, 38, '#fff'); text(m.st === 'boom' ? (h ? '펑!' : '생존') : n + '명', x + 65, b + 26, 44, m.st === 'boom' && !h ? SUN : '#fff'); });
      if (m.st === 'fall' && m.t > .9) text('어디로 떨어질까?', 800, 170, 76, '#fff', NAVY); if (m.st === 'run' && m.t <= 3.05) text(Math.max(1, Math.ceil(m.t)), 800, 190, 150, SUN, NAVY); },
    result(l, r) { font(92, 'Title'); const w = c.measureText(r.title).width + 90; slant(800 - w / 2, 58, w, 122, NAVY, 24); text(r.title, 800, 124, 92, SUN); r.rank.slice(3, 9).forEach((p, i) => { const x = i % 2 ? 1262 : 44, y = 236 + (i >> 1) * 84; slant(x + 8, y, 290, 72, '#fffffff0', 10); text(i + 4, x + 38, y + 38, 38, '#ef4a3a'); text(p.name, x + 72, y + 26, 30, NAVY, null, 'left', 'Txt'); text(r.label(p), x + 72, y + 54, 22, '#5b6880', null, 'left', 'Txt'); }); [0, -2.7, 2.7].forEach((x, i) => { const p = r.rank[i]; if (!p) return; const h = [2.3, 1.5, 1][i], [a, b] = proj(x, h * .62, 1.1), [, b2] = proj(x, h * .2, 1.1); text(i + 1, a, b, 56, NAVY); text(r.label(p), a, b2, 26, NAVY, null, 'center', 'Txt'); }); },
  };
  let slow = 0, frames = 0, q = 1;
  function draw(dt, phase, mode, l, result, phaseT, shake) {
    const id = phase === 'lobby' || phase === 'result' ? phase : mode.id;
    if (draw.id !== id) { draw.id = id; cut = true; pip = null; for (const k in G) G[k].visible = k === id; track.visible = id !== 'bomb'; }
    for (const o of objs.values()) o.seen = false; Scene[id](l, id === 'result' ? result : mode, phase);
    for (const [k, o] of objs) if (!o.seen) { if (!l.some(p => p.id === k)) { scene.remove(o.g); objs.delete(k); } else { o.g.visible = false; o.lab = null; } } else o.g.visible = true;
    // 주변
    for (let i = 0; i < CN; i++) { const r = i % 2, h = Math.max(0, Math.sin(clock * (id === 'lobby' ? 3 : 6) + i * 1.7)) * .28; M.makeTranslation(-12.6 + (i >> 1) * 1.14 + r * .5, (r ? 1.9 : .9) + h, r ? -12 : -10.6); body.setMatrixAt(i, M); heads.setMatrixAt(i, M); } body.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    flags.forEach((f, i) => f.rotation.x = Math.sin(clock * 3 + i) * .35); clouds.position.x = (clock * .3) % 14;
    pool.forEach((p, i) => { if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; if (p.g < 1) p.vy = Math.max(-2.4, p.vy); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05) { p.y = .05; p.vx *= .9; p.vz *= .9; p.vy = 0; } else p.r += dt * 6; dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.r, p.r * .7, 0); dummy.scale.setScalar(Math.min(1, p.l * 3) * p.s); } else dummy.scale.setScalar(0); dummy.updateMatrix(); parts.setMatrixAt(i, dummy.matrix); }); parts.instanceMatrix.needsUpdate = true;
    for (const f of flash) { f.t += dt * 2.6; f.visible = f.t < 1; if (f.visible) { f.scale.setScalar(.5 + f.t * 3.6); f.material.opacity = 1 - f.t; } }
    // 카메라
    const e = cut ? 1 : 1 - Math.exp(-dt * 2.6); cut = false; now.t.lerp(want.t, e); now.p.lerp(want.p, e); cam.position.copy(now.p); if (shake) cam.position.x += R(-.5, .5) * shake, cam.position.y += R(-.5, .5) * shake; cam.lookAt(now.t);
    // 해상도: 느린 컴퓨터면 자동으로 낮춤
    frames++; if (dt > .034) slow++; if (frames === 90) { if (slow > 45 && q > .5) { q -= .25; if (q <= .5) gl.shadowMap.enabled = false, scene.traverse(o => o.material && (o.material.needsUpdate = true)); } frames = slow = 0; }
    const w = cv.clientWidth, h = w * 9 / 16, pr = Math.min(1.5, devicePixelRatio || 1) * q; if (draw.w !== w || draw.pr !== pr) { draw.w = w; draw.pr = pr; gl.setPixelRatio(pr); gl.setSize(w, h, false); }
    const cw = Math.round(w * Math.min(2, devicePixelRatio || 1)); if (cv.width !== cw) { cv.width = cw; cv.height = Math.round(cw * 9 / 16); }
    gl.setScissorTest(false); gl.setViewport(0, 0, w, h); gl.clear(); gl.render(scene, cam);
    c.setTransform(cw / W, 0, 0, cw / W, 0, 0); c.clearRect(0, 0, W, H); labels();
    // 확대 화면
    if (pip && (pip.t -= dt) > 0 && objs.has(pip.p.id) && phase === 'play') { const g = objs.get(pip.p.id).g.position, s = w / W, X = 44, Y = 250, PW = 360, PH = 240; cam2.position.set(g.x + 1.1, g.y + 2, g.z + 5.2); cam2.lookAt(g.x, g.y + 1.25, g.z); c.fillStyle = '#fff'; c.fillRect(X - 7, Y - 7, PW + 14, PH + 14); c.clearRect(X, Y, PW, PH); gl.setScissorTest(true); gl.setViewport(X * s, h - (Y + PH) * s, PW * s, PH * s); gl.setScissor(X * s, h - (Y + PH) * s, PW * s, PH * s); gl.clear(); gl.shadowMap.autoUpdate = false; for (const [k, o] of objs) o.g.visible = k === pip.p.id; gl.render(scene, cam2); gl.shadowMap.autoUpdate = true; gl.setScissorTest(false); slant(X + 6, Y + PH - 24, 330, 54, pip.label[0] === '적' ? '#ef4a3a' : SUN, 12); text(`${pip.label} ${pip.p.name}`, X + 171, Y + PH + 4, 34, pip.label[0] === '적' ? '#fff' : NAVY, null, 'center', 'Txt'); }
    if (Over[id]) Over[id](l, id === 'result' ? result : mode);
    if (phase === 'count') { c.fillStyle = '#14233f99'; c.fillRect(0, 0, W, H); text(mode.name, 800, 230, 84); const f = 1 + (phaseT % 1) * .35; text(phaseT > 3 ? '준비' : Math.max(1, Math.ceil(phaseT)), 800, 450, (phaseT > 3 ? 200 : 300) * f, SUN, NAVY); }
  }
  /* 게임 고르기 그림 */
  function posters() {
    const s2 = new V.Scene(), k2 = new V.PerspectiveCamera(30, 1.16, .1, 60), li = Chars.lights(s2); li.position.set(-4, 8, 7); gl.setPixelRatio(1); gl.setSize(580, 500, false); gl.setViewport(0, 0, 580, 500);
    const ch = (g, k, col, x, y, z, ry, o) => { const a = Chars.make(k, col); a.pose(o); a.g.position.set(x, y, z); a.g.rotation.set(o.tx || 0, ry, o.tz || 0); a.g.scale.setScalar(o.s || 1); if (o.color) a.setColor(o.color); g.add(a.g); };
    const all = {
      light: ['#ffb3d2', g => { const f = hibiscus(); f.head.rotation.y = -.25; f.position.set(1.5, -1.2, -1.2); g.add(f); ch(g, 1, 3, -1.9, 0, 1.2, .5, { sad: 1, arms: 2, tz: .16, s: 1.15 }); ch(g, 0, 1, -3.3, 0, -.6, .7, { walk: 1 }); }],
      tug: ['#a8dcff', g => { add(new V.CylinderGeometry(.1, .1, 14, 10).rotateZ(Math.PI / 2).translate(0, .95, 0), L({ color: '#c98f4c' }), g); [[-1.5, 7], [-3.1, 2]].forEach(([x, k], i) => ch(g, k, 0, x, 0, i ? -.5 : .55, 1, { arms: 1, tx: -.3, walk: i + 1, s: 1.15, color: TC[0] })); [[1.5, 5], [3.1, 3]].forEach(([x, k], i) => ch(g, k, 3, x, 0, i ? -.5 : .55, -1, { arms: 1, tx: -.3, walk: i + 2, s: 1.15, color: TC[1] })); }],
      bomb: ['#ffe08a', g => { const b = add(bombGeo, bombs[0].material, g); b.position.set(1.5, 2.1, -.3); b.scale.setScalar(1.45); b.rotation.z = -.15; const s = new V.Mesh(new V.IcosahedronGeometry(.3, 1), new V.MeshBasicMaterial({ color: '#ff7a1f' })); s.position.set(1.75, 4.05, -.3); g.add(s); ch(g, 4, 0, -1.4, .5, 1, -.7, { sad: 1, arms: 2, tz: .3, s: 1.25 }); ch(g, 6, 2, -3.2, 0, -.4, -1.1, { walk: 1.2, s: 1.1 }); }],
    };
    for (const id in all) { const g = new V.Group(); all[id][1](g); s2.add(g); s2.background = new V.Color(all[id][0]); add(new V.CircleGeometry(30, 20).rotateX(-Math.PI / 2), L({ color: all[id][0] }), g, false); k2.position.set(0, 2.8, 13); k2.lookAt(0, 1.9, 0); gl.clear(); gl.render(s2, k2); const p = $('p-' + id), x = p.getContext('2d'); x.drawImage($('g'), 0, 0, p.width, p.height); s2.remove(g); } draw.w = 0;
  }
  posters();
  return { draw, spray, boom, confetti, zoom, LX, LZ, pick: (x, y) => [...objs.values()].filter(o => { const g = o.g.position, [a, b] = proj(g.x, g.y + 1, g.z); return Math.hypot(a - x, b - y) < 60; }).map(o => o.p) };
})();
