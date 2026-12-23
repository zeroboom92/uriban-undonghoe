// 3D 무대의 바탕: 화면, 하늘과 빛, 운동장, 바다, 효과, 카메라, 화면 위 글자
const $ = i => document.getElementById(i), W = 1600, H = 900, NAVY = '#14233f', SUN = '#ffcf2e';
const cv = $('c'), c = cv.getContext('2d');
const Stage = (() => {
  const V = THREE, { merge, build, mesh, ball, cone, pill, spin } = Chars;
  const gl = new V.WebGLRenderer({ canvas: $('g'), antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = V.PCFSoftShadowMap; gl.autoClear = false;
  const scene = new V.Scene(), cam = new V.PerspectiveCamera(35, 16 / 9, .5, 170), cam2 = new V.PerspectiveCamera(30, 1.5, .3, 160);
  cam.layers.enable(1); cam2.layers.enable(1);        // 1번 층은 외곽선. 느린 컴퓨터에서는 끈다
  scene.fog = new V.Fog('#cdeefb', 45, 115);
  const sun = Chars.lights(scene); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 14, bottom: -14, near: 1, far: 50 });
  const R = (a, b) => a + Math.random() * (b - a), T = (o, r) => Chars.toon(o, r);
  const land = T({}, 0), basic = o => new V.MeshBasicMaterial(o);
  const box = (x, y, z, w, h, d) => new V.BoxGeometry(w, h, d).translate(x, y, z), cyl = (x, y, z, r, h, r2 = r, n = 22) => new V.CylinderGeometry(r2, r, h, n).translate(x, y, z);
  const flat = (x, z, w, d, y) => new V.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z), disc = (x, z, r, y, n = 40) => new V.CircleGeometry(r, n).rotateX(-Math.PI / 2).translate(x, y, z);
  // 외곽선이 필요하면 부품 세 번째 값에 1
  const add = (parts, to = scene, { mat = Chars.skin, cast = true, get = true } = {}) => { const m = mesh(parts.isBufferGeometry ? { g: parts } : build(parts), mat, cast); m.receiveShadow = get; to.add(m); return m; };
  const lined = ps => ps.map(p => [p[0], p[1], 1]);

  /* ---------- 하늘과 분위기 ---------- */
  const THEME = {
    day: { sky: ['#1f93e6', '#8fd8fa', '#fff4d6'], fog: '#cdeefb', hemi: ['#eaf6ff', '#d9a877', 1.9], sun: ['#fff0d2', 2.3] },
    gold: { sky: ['#f58a4b', '#ffc37a', '#fff0c2'], fog: '#ffdca8', hemi: ['#fff0dc', '#c98a5c', 1.75], sun: ['#ffd79a', 2.5] },
    storm: { sky: ['#2b1f63', '#7a4bb5', '#ff9d7d'], fog: '#a87bc0', hemi: ['#e6dcff', '#8a6aa8', 1.8], sun: ['#ffe2c8', 2.2] },
    ice: { sky: ['#1b4fa8', '#58b6ea', '#d9f7ff'], fog: '#bfeaf8', hemi: ['#eefaff', '#8fb9dd', 2], sun: ['#ffffff', 2.1] },
    fest: { sky: ['#33205e', '#c24f7f', '#ffb46b'], fog: '#e79a86', hemi: ['#ffe6e0', '#9a5f7a', 1.8], sun: ['#ffd9ac', 2.4] },
  };
  const skies = {};
  function theme(id) {
    const t = THEME[id];
    if (!skies[id]) { const k = document.createElement('canvas'); k.width = 4; k.height = 256; const x = k.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, t.sky[0]); g.addColorStop(.52, t.sky[1]); g.addColorStop(1, t.sky[2]); x.fillStyle = g; x.fillRect(0, 0, 4, 256); skies[id] = new V.CanvasTexture(k); skies[id].colorSpace = V.SRGBColorSpace; }
    scene.background = skies[id]; scene.fog.color.set(t.fog); sun.sky.color.set(t.hemi[0]); sun.sky.groundColor.set(t.hemi[1]); sun.sky.intensity = t.hemi[2]; sun.color.set(t.sun[0]); sun.intensity = t.sun[1];
    clouds.visible = id !== 'fest'; lamps.visible = id === 'fest';
  }

  /* ---------- 운동장 ---------- */
  const field = new V.Group(), sea = new V.Group(); scene.add(field, sea);
  { const g = [[disc(0, 0, 90, 0), '#74c64c']]; for (let i = -9; i < 9; i += 2) g.push([flat(i * 5, 0, 5, 90, .004), '#83d25a']); add(g, field, { mat: land, cast: false }); }
  const track = (() => { const g = [[flat(0, 0, 70, 14.4, .012), '#e2703f']]; for (let i = 0; i < 6; i += 2) g.push([flat(0, -6 + i * 2.4, 70, 2.4, .016), '#d9643a']); for (let i = 0; i <= 6; i++) g.push([flat(0, -7.2 + i * 2.4, 70, .1, .022), '#fff3e6']); return add(g, field, { mat: land, cast: false }); })();
  { // 학교
    const g = [[box(0, 3.6, -26, 30, 7.2, 5), '#fff1d8', 1], [box(0, 7.4, -26, 31, .6, 6), '#ef6d4d', 1], [box(0, 5, -24.6, 7, 10, 4), '#ffd58a', 1], [cone(0, 0, 0, 5.6, 2.9).rotateY(Math.PI / 4).translate(0, 11.5, -24.6), '#ef6d4d', 1], [box(0, 1.4, -22.5, 2.6, 2.8, .2), '#8a5636'], [new V.CylinderGeometry(1.25, 1.25, .2, 28).rotateX(Math.PI / 2).translate(0, 7.6, -22.55), '#fff', 1], [box(0, 7.98, -22.4, .15, .85, .06), NAVY], [box(.3, 7.6, -22.4, .65, .15, .06), NAVY]];
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) g.push([box(s * (5 + i * 2.2), 2.3 + j * 2.9, -23.45, 1.5, 1.6, .15), '#64c1ec'], [box(s * (5 + i * 2.2), 2.3 + j * 2.9, -23.36, .1, 1.6, .08), '#fff'], [box(s * (5 + i * 2.2), 1.45 + j * 2.9, -23.3, 1.7, .14, .3), '#fff']);
    add(g, field);
    const t = [], tree = (x, z, s, k, k2) => t.push([cyl(x, s * .9, z, .28 * s, 1.8 * s), '#8a5636', 1], [ball(x, 2.9 * s, z, 1.5 * s, 1.35 * s, 1.4 * s), k, 1], [ball(x - .95 * s, 2.2 * s, z + .3, s, .9 * s, s), k, 1], [ball(x + .95 * s, 2.3 * s, z + .2, s, .9 * s, s), k, 1], [ball(x - .3 * s, 3.3 * s, z + .75 * s, .7 * s, .5 * s, .6 * s), k2]);
    [[-20, -17, 1.2], [-25, -20, 1.5], [-31, -15, 1.3], [20, -17, 1.2], [25, -20, 1.5], [31, -15, 1.3], [-37, -9, 1.4], [37, -9, 1.4]].forEach((a, i) => tree(...a, i % 2 ? '#3da44c' : '#55bb4b', i % 2 ? '#5cbf5c' : '#7bd463')); add(t, field);
    const m = []; for (const [x, z, a, b] of [[-45, -50, 26, 12], [0, -60, 34, 15], [42, -52, 28, 13]]) m.push([ball(x, 0, z, a, b, 12, 0, 30), '#8ed68b']); add(m, field, { mat: land, cast: false });
    // 응원석과 천막, 양 끝 풍선
    const st = [[box(0, .45, -10.6, 28, .9, 1.3), '#ffffff', 1], [box(0, .95, -12, 28, 1.9, 1.5), '#dfe9f2', 1], [box(0, 1.65, -13.6, 28, 3.3, 1.7), '#ffffff', 1]];
    for (let i = -6; i <= 6; i++) st.push([box(i * 2.1, .45, -9.93, 1.9, .62, .06), TC[i & 1]]);
    for (const [x, k] of [[-19, TC[0]], [19, TC[1]]]) { for (const a of [-1.9, 1.9]) for (const b of [-1.3, 1.3]) st.push([cyl(x + a, 1.3, -11 + b, .07, 2.6), '#fff']); st.push([cone(0, 0, 0, 3.4, 1.6).rotateY(Math.PI / 4).scale(1, 1, .75).translate(x, 3.3, -11), k, 1], [box(x, .6, -11, 3, .12, 1.2), '#fff']); } add(st, field);
  }
  // 응원 현수막
  { const k = document.createElement('canvas'); k.width = 1024; k.height = 96; const x = k.getContext('2d'), t = new V.CanvasTexture(k); t.colorSpace = V.SRGBColorSpace; const paint = () => { x.fillStyle = '#fff'; x.fillRect(0, 0, 1024, 96); x.fillStyle = TC[0]; x.fillRect(0, 0, 90, 96); x.fillStyle = TC[1]; x.fillRect(934, 0, 90, 96); x.fillStyle = NAVY; x.font = '64px Title,"Malgun Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('우리 반 운동회', 512, 52); t.needsUpdate = true; }; paint(); document.fonts.load('64px Title', '우리 반 운동회').then(paint).catch(() => {}); const m = new V.Mesh(new V.PlaneGeometry(13, 1.22), basic({ map: t, fog: false })); m.position.set(0, 4.3, -13.7); field.add(m); }
  const clouds = new V.Group(); for (let i = 0; i < 6; i++) { const m = add([[ball(0, 0, 0, 2.4, 1.3, 1.2), '#fff'], [ball(2, -.2, 0, 1.8, .9, 1), '#fff'], [ball(-2.1, -.25, 0, 1.7, .8, 1), '#fff']], clouds, { mat: T({ emissive: '#8fb8cc', fog: false }, 0), cast: false }); m.position.set(-40 + i * 16, 15 + i % 3 * 3.2, -40); } scene.add(clouds);
  // 열기구
  const floats = [0, 1, 2].map(i => { const k = [TC[0], '#ffc21f', TC[1]][i], g = [[spin([[.001, -1.9], [.5, -1.75], [1.4, -.7], [1.75, .3], [1.45, 1.3], [.8, 1.85], [.001, 2]]), k, 1], [box(0, -2.75, 0, .9, .7, .9), '#a86a3d', 1]]; for (const s of [-1, 1]) for (const z of [-1, 1]) g.push([cyl(s * .38, -2.1, z * .38, .02, .9), '#5a3a2a']); for (let j = 0; j < 6; j += 2) g.push([ball(Math.sin(j * 1.047) * .92, .25, Math.cos(j * 1.047) * .92, .86, 1.55, .86), '#fff']); const m = add(g, field, { cast: false }); m.position.set([-17, 13, 24][i], [11.5, 13, 9.5][i], [-32, -36, -30][i]); m.y0 = m.position.y; return m; });
  // 관중: 동물 친구들 (한 번에 그림)
  const M = new V.Matrix4(), CN = 57, crowd = [0, 1, 6, 7, 4, 11].map((k, i) => { const m = new V.InstancedMesh(Chars.statue(k, COLORS[(i * 3 + 1) % 10], 'happy', .42), Chars.skin, Math.ceil(CN / 6)); m.count = Math.ceil((CN - i) / 6); m.frustumCulled = false; field.add(m); return m; });
  // 만국기
  const flags = new V.InstancedMesh((() => { const g = new V.BufferGeometry(); g.setAttribute('position', new V.Float32BufferAttribute([-.42, 0, 0, .42, 0, 0, 0, -.9, 0], 3)); g.computeVertexNormals(); return g; })(), basic({ side: V.DoubleSide }), 68), flagAt = []; flags.frustumCulled = false; field.add(flags);
  { const pole = [], k = new V.Color(); for (const [x0, x1, z0, z1, y] of [[-21, 0, -9, -9.4, 7.6], [0, 21, -9.4, -9, 7.6], [-21, 0, -9, -14, 9.6], [0, 21, -14, -9, 9.6]]) for (let i = 0; i < 17; i++) { const t = i / 16; flags.setColorAt(flagAt.length, k.set(COLORS[(flagAt.length * 3) % 10])); flagAt.push([x0 + (x1 - x0) * t, y - 6.5 * t * (1 - t) - (y > 9 ? 2 * Math.abs(x0 + (x1 - x0) * t) / 21 : 0), z0 + (z1 - z0) * t]); }
    for (const x of [-21, 0, 21]) pole.push([cyl(x, 3.9, -9.3, .11, 7.8), '#fff', 1], [ball(x, 7.9, -9.3, .26, .26, .26), SUN, 1]); add(pole, field); }
  // 축제 등불
  const lamps = new V.Group(); field.add(lamps); { const g = []; for (let i = 0; i < 16; i++) { const x = -15 + i * 2; g.push([ball(x, 9.4 + Math.cos(i * 1.2) * .35, -7, .42, .5, .42), i % 2 ? '#ffd45c' : '#ff8a5c'], [cyl(x, 9.95 + Math.cos(i * 1.2) * .35, -7, .16, .12), '#5a3a2a']); } g.push([box(0, 10.15, -7, 32, .04, .04), '#5a3a2a']); add(g, lamps, { mat: new V.MeshBasicMaterial({ vertexColors: true, fog: false }), cast: false, get: false }); lamps.visible = false; }

  /* ---------- 바다 ---------- */
  const water = add([[disc(0, 0, 120, -1.3, 60), '#fff']], sea, { mat: T({ color: '#2aa7dd', vertexColors: false }, 0), cast: false });
  const waves = []; for (let i = 0; i < 26; i++) { const m = new V.Mesh(new V.TorusGeometry(1, .035, 4, 26, 1.9), basic({ color: '#fff', transparent: true, opacity: .5 })); m.rotation.x = -Math.PI / 2; m.position.set(R(-30, 30), -1.24, R(-26, 12)); m.s = R(.6, 1.6); m.o = R(0, 6); sea.add(m); waves.push(m); }
  const berg = add([[[-19, -13, 4.4, 5], [-13, -19, 3.4, 7], [18, -14, 4.8, 5.6], [9, -21, 4, 8], [28, -8, 3.6, 4], [-29, -6, 3.8, 4.2], [0, -26, 5, 6]].flatMap(([x, z, r, h]) => [[new V.CylinderGeometry(r * .5, r, h, 7).translate(x, h / 2 - 1.6, z), '#e9f9ff', 1], [new V.CylinderGeometry(r * 1.15, r * 1.25, .5, 9).translate(x, -1.2, z), '#fff', 1]])].flat(), sea, {});
  const fans = new V.InstancedMesh(Chars.statue(8, '#ffcf2e', 'happy', .42), Chars.skin, 12); fans.frustumCulled = false; sea.add(fans);
  const fanAt = [[-15.5, -10], [-17, -9], [-14, -10.6], [15, -10.6], [17, -10.2], [19, -9.4], [-12.2, -15], [-10.4, -15], [6.5, -16.5], [8.4, -16.2], [24.6, -6], [-25.4, -4]];

  /* ---------- 효과: 색종이, 방울, 충격 고리 ---------- */
  const dummy = new V.Object3D(), kc = new V.Color();
  function Pool(geo, mat, n) {
    const m = new V.InstancedMesh(geo, mat, n), a = Array.from({ length: n }, () => ({ l: 0 })); let i = 0; m.frustumCulled = false; for (let j = 0; j < n; j++) m.setColorAt(j, kc.set('#fff')); scene.add(m);
    return {
      spray(x, y, z, k, cols, pow, o = {}) { for (let j = 0; j < k; j++) { const p = a[i], t = R(0, 6.28), v = R(.3, 1) * pow; Object.assign(p, { x: x + R(-1, 1) * (o.w || 0), y: y + R(0, o.h || 0), z: z + R(-1, 1) * (o.d || 0), vx: Math.cos(t) * v * .6 + (o.vx || 0), vy: o.fall ? R(-2, -1) : R(.6, 1.3) * pow * (o.up ?? 1), vz: Math.sin(t) * v * .6 + (o.vz || 0), l: R(1, 2) * (o.life || 1), g: o.fall ? .4 : o.g ?? 12, s: R(.6, 1.5) * (o.s || 1), r: R(0, 6), fl: o.floor ?? .05 }); m.setColorAt(i, kc.set(cols[j % cols.length])); i = (i + 1) % n; } m.instanceColor.needsUpdate = true; },
      step(dt) { for (let j = 0; j < n; j++) { const p = a[j]; if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; if (p.g < 1) p.vy = Math.max(-2.4, p.vy); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.fl) { p.y = p.fl; p.vx *= .9; p.vz *= .9; p.vy = 0; } else p.r += dt * 6; dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.r, p.r * .7, 0); dummy.scale.setScalar(Math.min(1, p.l * 3) * p.s); } else dummy.scale.setScalar(0); dummy.updateMatrix(); m.setMatrixAt(j, dummy.matrix); } m.instanceMatrix.needsUpdate = true; },
    };
  }
  const paper = Pool(new V.BoxGeometry(.26, .17, .04), new V.MeshLambertMaterial({ emissive: '#fff', emissiveIntensity: .15 }), 460), puff = Pool(new V.SphereGeometry(.16, 8, 6), T({ vertexColors: false }, .1), 260);
  const rings = Array.from({ length: 8 }, () => { const m = new V.Mesh(new V.RingGeometry(.78, 1, 40).rotateX(-Math.PI / 2), basic({ transparent: true, depthWrite: false })); m.t = 1; m.visible = false; scene.add(m); return m; });
  const ring = (x, y, z, col, s = 3) => { const m = rings.find(r => r.t >= 1) || rings[0]; m.t = 0; m.s = s; m.position.set(x, y, z); m.material.color.set(col); };
  const flash = [0, 1, 2].map(() => { const m = new V.Mesh(new V.SphereGeometry(1, 20, 14), basic({ color: '#ffb02e', transparent: true })); m.visible = false; m.t = 1; scene.add(m); return m; });
  const blast = (x, y, z) => { paper.spray(x, y, z, 45, ['#ff8a1f', SUN, '#ef4a3a', '#4b4f60'], 9, { s: 1.5, life: .9 }); puff.spray(x, y, z, 22, ['#fff', '#d9d4de', '#ffb35c'], 6, { s: 3, life: .6, g: 3 }); ring(x, .1 + y * .5, z, '#fff', 5.5); const f = flash.find(m => m.t >= 1); if (f) { f.t = 0; f.position.set(x, y, z); } };
  const confetti = () => paper.spray(0, 7, -1, 260, COLORS, 1.2, { w: 13, h: 9, d: 6, fall: 1, life: 4 });

  /* ---------- 카메라: 목표 지점과 거리만 정하면 부드럽게 따라감 ---------- */
  const now = { t: new V.Vector3(0, 3, 0), p: new V.Vector3(0, 6, 22) }, want = { t: new V.Vector3(), p: new V.Vector3() }, turn = new V.Vector3(); let cutNow = true;
  const shot = (tx, ty, tz, dx, dy, dz, dist) => { want.t.set(tx, ty, tz); want.p.set(dx, dy, dz).normalize().multiplyScalar(dist).add(want.t); };
  // intro: 1에서 0으로. 경기 시작 전에 경기장을 돌며 다가감
  function moveCam(dt, shake, intro) {
    if (intro > 0) { const k = intro * intro; turn.copy(want.p).sub(want.t).applyAxisAngle(new V.Vector3(0, 1, 0), k * .95).multiplyScalar(1 - k * .42); turn.y = Math.max(turn.y * (1 - k * .6), 1.5); want.p.copy(want.t).add(turn); }
    const e = cutNow ? 1 : 1 - Math.exp(-dt * 2.8); cutNow = false; now.t.lerp(want.t, e); now.p.lerp(want.p, e); cam.position.copy(now.p); if (shake) { cam.position.x += R(-.5, .5) * shake; cam.position.y += R(-.5, .5) * shake; } cam.lookAt(now.t);
  }

  /* ---------- 글자 (3D 위에 겹치는 2D 캔버스) ---------- */
  const font = (n, f) => c.font = `${n}px ${f},"Malgun Gothic","Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif`;
  function text(t, x, y, n, fill = '#fff', stroke, align = 'center', f = 'Title') { font(n, f); c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (stroke) { c.strokeStyle = stroke; c.lineWidth = n * .24; c.strokeText(t, x, y); } c.fillStyle = fill; c.fillText(t, x, y); }
  const wide = (t, n, f = 'Txt') => { font(n, f); return c.measureText(t).width; };
  function slant(x, y, w, h, f, k = 14) { c.fillStyle = f; c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + w + k, y); c.lineTo(x + w - k, y + h); c.lineTo(x - k, y + h); c.fill(); }
  const v3 = new V.Vector3(), proj = (x, y, z, k = cam) => { v3.set(x, y, z).project(k); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
  function star(x, y, r, f, rot = 0) { c.fillStyle = f; c.strokeStyle = NAVY; c.lineWidth = r * .3; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill(); }
  // 3D 위치에서 튀어나오는 글자
  const pops = []; const pop = (t, x, y, z, o = {}) => { if (pops.length > 26) pops.shift(); pops.push({ t, x, y, z, a: 0, n: 44, f: '#fff', s: NAVY, d: 1, ...o }); };
  function drawPops(dt) { for (let i = pops.length; i--;) { const p = pops[i]; p.a += dt / p.d; if (p.a >= 1) { pops.splice(i, 1); continue; } const [x, y] = proj(p.x, p.y + p.a * 1.1, p.z), k = p.a < .14 ? .4 + p.a / .14 * .85 : 1.25 - Math.min(.25, (p.a - .14) * 2); c.globalAlpha = Math.min(1, (1 - p.a) * 3); text(p.t, x, y, p.n * k, p.f, p.s); c.globalAlpha = 1; } }
  // 오른쪽 위 속보
  const feeds = []; const feed = (t, k = NAVY) => { feeds.unshift({ t, k, a: 0 }); feeds.length = Math.min(4, feeds.length); };
  function drawFeed(dt) { feeds.forEach((f, i) => { f.a += dt; const w = wide(f.t, 27) + 44, x = W - 34 - w + Math.max(0, .18 - f.a) * 2200, y = 100 + i * 52; c.globalAlpha = Math.max(0, Math.min(1, (4 - f.a) * 2)); slant(x, y, w, 44, f.k, 9); text(f.t, x + w / 2, y + 23, 27, '#fff', null, 'center', 'Txt'); c.globalAlpha = 1; }); while (feeds.length && feeds[feeds.length - 1].a > 4) feeds.pop(); }
  // 화면 가장자리 속도선과 색
  const mood = { tint: null, a: 0, lines: 0 };
  function drawMood() {
    if (mood.a > .01) { const g = c.createRadialGradient(W / 2, H / 2, H * .42, W / 2, H / 2, W * .62); g.addColorStop(0, mood.tint + '00'); g.addColorStop(1, mood.tint + Math.round(mood.a * 255).toString(16).padStart(2, '0')); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (mood.lines > .01) { c.fillStyle = `rgba(255,255,255,${mood.lines * .75})`; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + R(-.05, .05), r = R(560, 720), b = R(.004, .014); c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * .66); c.lineTo(W / 2 + Math.cos(a - b) * 1100, H / 2 + Math.sin(a - b) * 800); c.lineTo(W / 2 + Math.cos(a + b) * 1100, H / 2 + Math.sin(a + b) * 800); c.fill(); } }
    mood.a *= .9; mood.lines *= .88;
  }

  /* ---------- 매 프레임 ---------- */
  function ambient(dt, party) {
    if (field.visible) {
      for (let i = 0; i < CN; i++) { const r = i % 3, j = i / 3 | 0, h = Math.max(0, Math.sin(clock * (party ? 7 : 3.4) + i * 1.7)) * (party ? .4 : .2); M.makeRotationY(Math.sin(i * 9) * .25).setPosition(-13 + j * 1.44 + (r === 1 ? .7 : 0), [.9, 1.9, 3.3][r] + h, [-10.6, -12, -13.6][r]); crowd[i % 6].setMatrixAt(i / 6 | 0, M); } crowd.forEach(m => m.instanceMatrix.needsUpdate = true);
      flagAt.forEach(([x, y, z], i) => { M.makeRotationX(Math.sin(clock * 3 + i) * .4).setPosition(x, y, z); flags.setMatrixAt(i, M); }); flags.instanceMatrix.needsUpdate = true;
      floats.forEach((f, i) => { f.position.y = f.y0 + Math.sin(clock * .5 + i * 2) * .6; f.rotation.y = clock * .12 + i; });
    } else {
      waves.forEach(w => { const t = (clock * .35 + w.o) % 1; w.scale.setScalar(w.s * (.5 + t)); w.material.opacity = .55 * Math.sin(t * Math.PI); });
      fanAt.forEach(([x, z], i) => { M.makeRotationY(-x * .05).setPosition(x, -.95 + Math.max(0, Math.sin(clock * (party ? 8 : 4) + i * 1.9)) * .4, z); fans.setMatrixAt(i, M); }); fans.instanceMatrix.needsUpdate = true;
    }
    clouds.position.x = (clock * .3) % 14; paper.step(dt); puff.step(dt);
    for (const f of flash) { f.t += dt * 2.6; f.visible = f.t < 1; if (f.visible) { f.scale.setScalar(.5 + f.t * 3.6); f.material.opacity = 1 - f.t; } }
    for (const r of rings) { r.t += dt * 2.2; r.visible = r.t < 1; if (r.visible) { r.scale.setScalar(.3 + r.s * (1 - (1 - r.t) ** 2)); r.material.opacity = .85 * (1 - r.t); } }
  }
  let slow = 0, frames = 0, q = 3, w0 = 0, p0 = 0;
  const reset = () => { w0 = 0; };
  function size(dt) {
    // 느린 컴퓨터면 해상도, 외곽선, 그림자 순서로 낮춤
    frames++; if (dt > .034) slow++; if (frames === 90) { if (slow > 45 && q > 0) { q--; if (q === 1) { cam.layers.disable(1); cam2.layers.disable(1); } if (q === 0) { gl.shadowMap.enabled = false; scene.traverse(o => o.material && (o.material.needsUpdate = true)); } } frames = slow = 0; }
    const w = cv.clientWidth, h = w * 9 / 16, pr = Math.min(1.5, devicePixelRatio || 1, 1920 / Math.max(1, w)) * [.6, .75, .8, 1][q]; if (w0 !== w || p0 !== pr) { w0 = w; p0 = pr; gl.setPixelRatio(pr); gl.setSize(w, h, false); }
    const cw = Math.round(w * Math.min(2, devicePixelRatio || 1)); if (cv.width !== cw) { cv.width = cw; cv.height = Math.round(cw * 9 / 16); }
    c.setTransform(cw / W, 0, 0, cw / W, 0, 0); c.clearRect(0, 0, W, H); return [w, h];
  }
  return { V, gl, scene, cam, cam2, sun, theme, field, sea, track, berg, add, lined, box, cyl, flat, disc, land, basic, toon: T, R, paper, puff, ring, blast, confetti, shot, moveCam, cut: () => cutNow = true, font, text, wide, slant, proj, star, pop, drawPops, feed, drawFeed, mood, drawMood, ambient, size, reset, clear: () => { pops.length = feeds.length = 0; } };
})();
