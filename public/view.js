// 게임별 장면과 화면 글자. 바탕(카메라, 하늘, 효과)은 stage.js에 있고, 여기서는 그리기만 합니다.
const View = (() => {
  const { V, gl, scene, cam, cam2, add, lined, box, cyl, flat, disc, land, basic, R, paper, puff, ring, blast, confetti, shot, text, wide, slant, proj, star, pop, mood } = Stage;
  const { merge, ball, cone, pill, spin, toon } = Chars, sin = Math.sin, abs = Math.abs;

  /* ---------- 소품 ---------- */
  const G = {}; for (const k of ['light', 'tug', 'bomb', 'paint', 'ice', 'gourd', 'result']) scene.add(G[k] = new V.Group());
  // 1 무궁화 술래
  function hibiscus() {
    const f = new V.Group(), h = new V.Group(), a = [], b = [];
    for (let i = 0; i < 5; i++) { const r = i * Math.PI * .4; a.push([ball(0, 1.5, 0, 1.02, 1.28, .24, 0, 24).rotateZ(r), i % 2 ? '#ff7db5' : '#ff97c6', 1], [ball(0, 1.05, .16, .34, .85, .12).rotateZ(r), '#e0327f']); }
    a.push([ball(0, 0, .22, 1.02, 1.02, .46, 0, 30), '#ffe27a', 1], [ball(0, 0, -.32, .85, .85, .35), '#58b548', 1]); for (let i = 0; i < 5; i++) a.push([cone(0, .95, -.34, .34, 1.1).rotateZ(i * Math.PI * .4 + .6), '#4aa53d', 1]);
    for (const s of [-1, 1]) a.push([ball(s * .37, .1, .62, .21, .26, .07), '#fff', 1], [ball(s * .34, .06, .69, .11, .15, .04), '#2a1d18'], [ball(s * .37, .12, .725, .04, .05, .02), '#fff'], [pill(0, 0, 0, .055, .36, Math.PI / 2 + s * .42).translate(s * .37, .45, .62), '#2a1d18'], [ball(s * .68, -.2, .52, .16, .1, .05), '#ff9566']);
    a.push([ball(0, -.42, .62, .24, .13, .06), '#8e2434', 1], [box(0, -.36, .67, .3, .07, .03), '#fff']);
    add(a, h); h.position.y = 4.2; f.add(h);
    b.push([cyl(0, 1.7, 0, .22, 3.4), '#4aa53d', 1]); for (const s of [-1, 1]) b.push([ball(s * .95, 1.5, 0, .95, .17, .42, s * .5), '#58b548', 1]); b.push([cyl(0, .4, 0, .95, .8, 1.25), '#e0683f', 1], [cyl(0, .82, 0, 1.36, .2), '#ff8a5f', 1]); add(b, f); f.head = h; return f;
  }
  const tag = hibiscus(); tag.position.set(12.6, 0, 0); G.light.add(tag);
  const beam = new V.Mesh(new V.ConeGeometry(7.4, 25, 40, 1, true).translate(0, -12.5, 0).rotateZ(-Math.PI / 2 + .17), basic({ color: '#ff3b2f', transparent: true, opacity: .2, side: V.DoubleSide, depthWrite: false })); beam.position.set(12.2, 4.4, 0); beam.scale.z = 1; G.light.add(beam);
  { const g = []; for (let i = 0; i < 24; i++) for (let j = 0; j < 2; j++) g.push([flat(9.4 + j * .6, -6.9 + i * .6, .6, .6, .035), (i + j) % 2 ? '#fff' : '#1b1b22']); g.push([flat(-9.8, 0, .22, 14.4, .035), '#fff']); add(g, G.light, { mat: land, cast: false }); const a = []; for (const [z, n] of [[-7.7, 7], [7.7, 2]]) for (let i = 0; i < n; i++) for (const d of [-.42, .42]) a.push([ball(9.7 + d, .5 + i * .8, z + d * .5, .5, .5, .5, 0, 14), COLORS[(i * 2 + (d > 0 ? 1 : 0)) % 10], 1]); add(a, G.light); }
  // 2 줄다리기
  const rope = new V.Group(); G.tug.add(rope); { const g = [[new V.CylinderGeometry(.13, .13, 44, 10).rotateZ(Math.PI / 2).translate(0, .82, 0), '#e0b06f', 1]]; for (let i = -54; i < 54; i++) g.push([new V.TorusGeometry(.13, .035, 5, 10).rotateY(Math.PI / 2 - .5).translate(i * .4, .82, 0), '#b27d40']); g.push([box(0, .82, 0, .22, .4, .4), '#fff', 1], [box(0, 1.75, 0, .07, 1.6, .07), '#fff', 1], [new V.ConeGeometry(.45, 1.15, 3).rotateZ(-Math.PI / 2).scale(1, 1, .2).translate(.55, 2.2, 0), SUN, 1]); add(g, rope); }
  add([[new V.CylinderGeometry(1.75, 1.75, .06, 36).scale(1, 1, 1.9).translate(0, .03, 0), '#7a4a2a']], G.tug, { cast: false }); add([[new V.TorusGeometry(1.8, .2, 8, 40).rotateX(Math.PI / 2).scale(1, 1, 1.9), '#a86a3d', 1], ...[[-.6, -1], [.5, .6], [-.3, 1.6], [.7, -1.9]].map(([x, z]) => [ball(x, .06, z, .3, .05, .22), '#96603a'])], G.tug);
  // 3 폭탄
  add([[box(0, -.55, 0, 20.4, 1.6, 13.9), '#4b2f86', 1], [box(0, .28, 0, 19.7, .1, 13.1), '#ff9d3a']], G.bomb); for (const [x, z, s] of [[-17, -9, 1.5], [17, -10, 1.8], [-19, 5, 1.2], [19, 4, 1.3], [0, -17, 2.2]]) add([[new V.ConeGeometry(2.6 * s, 4.4 * s, 9).rotateX(Math.PI).translate(x, -2.4 * s - .8, z), '#5b3a94', 1], [cyl(x, -.5 * s, z, 2.6 * s, .6 * s), '#7ad267', 1]], G.bomb);
  const slabs = ZONES.map((z, i) => { const g = new V.Group(), m = add([[box(0, 0, 0, 7.95, .8, 5.15), '#fff', 1], [box(0, .41, 0, 7.3, .04, 4.5), '#ececec'], [new V.TorusGeometry(1.25, .1, 6, 34).rotateX(Math.PI / 2).scale(1, .3, 1).translate(0, .43, 0), '#fff']], g, { mat: toon({ color: z.bg }) }); g.m = m; g.position.set(i % 2 ? 4.13 : -4.13, .6, i > 1 ? 2.72 : -2.72); G.bomb.add(g); const s = new V.Mesh(new V.CircleGeometry(1, 34).rotateX(-Math.PI / 2), basic({ color: '#1a0f1f', transparent: true, opacity: .5, depthWrite: false })); s.position.set(g.position.x, 1.06, g.position.z); G.bomb.add(s); g.sh = s; return g; });
  const bombParts = [[ball(0, 0, 0, 1, 1, 1, 0, 28), '#2c2f3e', 1], [cyl(0, 1, 0, .32, .32), '#565b70', 1], ...[-1, 1].flatMap(s => [[ball(s * .34, .2, .88, .2, .27, .1), '#fff'], [ball(s * .3, .15, .965, .09, .13, .04), '#111'], [pill(0, 0, 0, .05, .3, Math.PI / 2 + s * .5).translate(s * .36, .56, .86), '#ff5a3c']]), [ball(0, -.35, .9, .3, .14, .08), '#ff5a3c'], [box(0, -.3, .97, .34, .07, .04), '#fff'], [new V.TorusGeometry(.38, .07, 6, 12, 1.8).translate(.38, 1.1, 0), '#d8a565']];
  const bombs = [0, 1, 2, 3].map(() => { const b = add(bombParts.map(p => [p[0].clone(), p[1], p[2]]), G.bomb), s = new V.Mesh(new V.IcosahedronGeometry(.28), basic({ color: SUN })); s.position.set(.02, 1.5, 0); b.add(s); b.sp = s; b.visible = false; return b; });
  // 4 땅따먹기
  const pk = document.createElement('canvas'); pk.width = 960; pk.height = 540; const px = pk.getContext('2d'), ptex = new V.CanvasTexture(pk); ptex.colorSpace = V.SRGBColorSpace; ptex.anisotropy = 4; let pdirty = 0;
  { const f = new V.Mesh(flat(0, 0, PX * 2, PZ * 2, .32), toon({ map: ptex, vertexColors: false }, 0)); f.receiveShadow = true; G.paint.add(f); const g = [[box(0, .1, 0, PX * 2 + 1.2, .4, PZ * 2 + 1.2), '#fff', 1]]; for (let i = -9; i < 9; i++) for (const s of [-1, 1]) g.push([box((i + .5) * 1.13, .42, s * (PZ + .32), 1.09, .6, .5), i < 0 ? (i & 1 ? TC[0] : '#ff8f7e') : (i & 1 ? TC[1] : '#86b8ff'), 1]); for (const s of [-1, 1]) for (let i = -5; i < 5; i++) g.push([box(s * (PX + .32), .42, (i + .5) * 1.13, .5, .6, 1.09), s < 0 ? (i & 1 ? TC[0] : '#ff8f7e') : (i & 1 ? TC[1] : '#86b8ff'), 1]); add(g, G.paint); }
  const canvas = () => { px.fillStyle = '#fbf7ee'; px.fillRect(0, 0, 960, 540); px.fillStyle = '#efe8d8'; for (let i = 0; i < 16; i++) for (let j = i & 1; j < 9; j += 2) px.fillRect(i * 60, j * 60, 60, 60); pdirty = 1; };
  const LT = ['#ff7565', '#5c9ff5'];
  function dab(x, z, r, t) { const a = (x + PX) / PX * 480, b = (z + PZ) / PZ * 270, q = r * 50; px.fillStyle = TC[t]; px.beginPath(); px.arc(a, b, q, 0, 7); px.fill(); for (let i = 0; i < 2; i++) { const g = R(0, 6.28), d = q * R(.85, 1.2); px.beginPath(); px.arc(a + Math.cos(g) * d, b + sin(g) * d, q * R(.12, .3), 0, 7); px.fill(); } if (Math.random() < .35) { px.fillStyle = LT[t]; px.beginPath(); px.arc(a + R(-.4, .4) * q, b + R(-.4, .4) * q, q * R(.1, .22), 0, 7); px.fill(); } pdirty = 1; }
  function splat(p) { const c2 = [TC[p.team], LT[p.team], '#fff'], a = (p.x3 + PX) / PX * 480, b = (p.z3 + PZ) / PZ * 270; px.fillStyle = TC[p.team]; for (let i = 0; i < 16; i++) { const g = i * .39 + R(-.1, .1), d = R(125, 172); px.beginPath(); px.arc(a + Math.cos(g) * d, b + sin(g) * d, R(7, 18), 0, 7); px.fill(); } puff.spray(p.x3, .8, p.z3, 40, c2, 7, { s: 1.7, life: .7, floor: .35 }); ring(p.x3, .5, p.z3, TC[p.team], 4); pop('펑!', p.x3, 2, p.z3, { n: 84, f: '#fff', s: TC[p.team] }); }
  const itemMesh = {
    big: [[new V.CylinderGeometry(.3, .3, 1, 16).rotateZ(Math.PI / 2).translate(0, .9, 0), '#fff', 1], [cyl(.0, .35, 0, .07, .8), '#8a5636', 1], [cyl(0, .02, 0, .12, .45), SUN, 1]],
    bomb: [[ball(0, .55, 0, .5, .5, .5, 0, 20), '#8d4be0', 1], [cyl(0, 1.08, 0, .17, .2), '#fff', 1], [ball(-.16, .7, .42, .1, .13, .05), '#fff'], [ball(.18, .5, .44, .15, .1, .05), '#c79bff']],
    fast: [[new V.ExtrudeGeometry(new V.Shape([[.1, 1.2], [-.42, .5], [-.05, .5], [-.2, -.1], [.42, .72], [.05, .72], [.32, 1.2]].map(a => new V.Vector2(...a))), { depth: .2, bevelEnabled: false }).translate(0, 0, -.1), SUN, 1]],
  };
  const pool = Array.from({ length: 5 }, () => { const g = new V.Group(); g.k = {}; for (const k in itemMesh) { g.k[k] = add(itemMesh[k].map(p => [p[0].clone(), p[1], p[2]]), g); } const h = new V.Mesh(new V.RingGeometry(.62, .82, 30).rotateX(-Math.PI / 2), basic({ color: '#fff', transparent: true, opacity: .9 })); g.add(h); h.position.y = .02; g.visible = false; G.paint.add(g); return g; });
  // 5 얼음판
  const floe = new V.Group(); G.ice.add(floe); { const g = [[cyl(0, -.55, 0, 1.03, 1.1, 1, 60), '#8fdcf5', 1], [cyl(0, 0, 0, 1, .02, 1, 60), '#eafcff'], [new V.RingGeometry(.93, 1, 60).rotateX(-Math.PI / 2).translate(0, .016, 0), '#fff']]; for (const r of [.3, .55]) g.push([new V.RingGeometry(r, r + .012, 60).rotateX(-Math.PI / 2).translate(0, .017, 0), '#bfeefb']); for (let i = 0; i < 14; i++) { const a = R(0, 6.28), r = R(.1, .8); g.push([new V.PlaneGeometry(R(.08, .22), .008).rotateX(-Math.PI / 2).rotateY(R(0, 3)).translate(Math.cos(a) * r, .018, sin(a) * r), '#c8f1fc']); } add(g, floe); }
  // 6 박
  const ribbon = (t) => { const k = document.createElement('canvas'); k.width = 200; k.height = 640; const x = k.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 200, 640); x.fillStyle = TC[t]; x.fillRect(0, 0, 200, 26); x.fillRect(0, 614, 200, 26); const w = () => { x.fillStyle = TC[t]; x.font = '118px Title,"Malgun Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; [...TN[t] + '만세'].forEach((s, i) => x.fillText(s, 100, 100 + i * 146)); tx.needsUpdate = true; }; const tx = new V.CanvasTexture(k); tx.colorSpace = V.SRGBColorSpace; document.fonts.load('118px Title', '홍청팀만세').then(w).catch(w); const m = new V.Mesh(new V.PlaneGeometry(1.5, 4.8).translate(0, -2.4, 0), basic({ map: tx, side: V.DoubleSide })); return m; };
  const gourds = [0, 1].map(t => {
    const g = new V.Group(), x = t ? 6 : -6; g.position.set(x, 0, -1.4); G.gourd.add(g); add([[cyl(-3.5, 4.6, 0, .16, 9.2), '#fff', 1], [cyl(3.5, 4.6, 0, .16, 9.2), '#fff', 1], [new V.CylinderGeometry(.13, .13, 7.4, 12).rotateZ(Math.PI / 2).translate(0, 9, 0), TC[t], 1], [ball(-3.5, 9.3, 0, .3, .3, .3), SUN, 1], [ball(3.5, 9.3, 0, .3, .3, .3), SUN, 1]], g);
    const sw = new V.Group(); sw.position.y = 9; g.add(sw); add([[cyl(0, -.75, 0, .05, 1.5), '#5a3a2a']], sw); const hs = [-1, 1].map(s => { const h = new V.Group(); h.position.y = -1.35; const a = [[new V.SphereGeometry(1.75, 26, 20, s < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI).scale(1, .95, 1).translate(0, -1.62, 0), TC[t], 1], [new V.SphereGeometry(1.68, 22, 16, s < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI).scale(1, .95, 1).translate(0, -1.62, 0), '#fff']]; for (const [y, z, r] of [[-.75, .9, .3], [-1.9, 1.1, .36], [-2.6, .5, .26], [-1.3, .35, .24]]) { const q = Math.sqrt(Math.max(0, 1 - ((y + 1.62) / 1.66) ** 2 - (z / 1.75) ** 2)) * 1.75; a.push([ball(s * q, y, z, r * .55, r, r), LT[t]]); } const m = add(a, h, { mat: toon({ side: V.DoubleSide }) }); sw.add(h); h.s = s; return h; });
    const fc = add([...[-1, 1].flatMap(s => [[ball(s * .5, -2.6, 1.62, .17, .23, .08), '#2a1d18'], [ball(s * .46, -2.52, 1.7, .06, .07, .03), '#fff'], [ball(s * .92, -2.95, 1.36, .2, .12, .08), '#ffb0a6']]), [ball(0, -3.02, 1.66, .2, .13, .06), '#8e2434']], sw, {});
    const cr = [0, 1, 2].map(i => { const pts = [[[-.2, -1.5], [.15, -2], [-.1, -2.3], [.2, -2.7]], [[.7, -1.9], [.45, -2.3], [.85, -2.6], [.6, -3.2]], [[-.9, -1.8], [-.6, -2.3], [-1, -2.7], [-.55, -3.4]]][i], a = []; for (let k = 0; k < 3; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], z = (x, y) => Math.sqrt(Math.max(.1, 3.1 - x * x - (y + 2.97) ** 2)) + .03, l = Math.hypot(x1 - x0, y1 - y0); a.push([new V.BoxGeometry(.09, l + .05, .05).rotateZ(-Math.atan2(x1 - x0, y1 - y0)).translate((x0 + x1) / 2, (y0 + y1) / 2, z((x0 + x1) / 2, (y0 + y1) / 2)), '#2a1d18']); } const m = add(a, sw, { cast: false }); m.visible = false; return m; });
    const rb = ribbon(t); rb.position.set(0, -1.6, .1); rb.visible = false; sw.add(rb); return { g, sw, hs, fc, cr, rb, x, hit: 0, open: 0 };
  });
  const BN = 170, bags = new V.InstancedMesh(ball(0, 0, 0, .24, .2, .24, 0, 10), toon({ vertexColors: false }), BN), fly = Array.from({ length: BN }, () => ({ a: 9 })); bags.frustumCulled = false; bags.castShadow = true; let bi = 0; { const k = new V.Color(); for (let i = 0; i < BN; i++) bags.setColorAt(i, k.set('#fff')); } G.gourd.add(bags);
  const kc = new V.Color(), M = new V.Matrix4();
  function toss(p, ok, aim) { const g = gourds[p.team], sw = Gourd.sway(p.team); bags.setColorAt(bi, kc.set(COLORS[p.color % 10])); bags.instanceColor.needsUpdate = true; fly[bi] = { a: 0, ok, t: p.team, x0: p.x3 + .3, z0: p.z3, x1: g.x + (ok ? sw * 2.3 + R(-1, 1) : aim * 2.6 + (aim > sw ? 1.6 : -1.6)), y1: ok ? 5.7 + R(-1, 1) : 7.5, z1: -1.4 + (ok ? 1.5 : 0), v: R(1.5, 1.9) }; bi = (bi + 1) % BN; }
  function burst(w) { const g = gourds[w]; blast(g.x, 5.8, -.6); paper.spray(g.x, 5.6, -.6, 190, COLORS, 9, { s: 1.2, life: 2.6, g: 4 }); puff.spray(g.x, 5.6, -.6, 60, COLORS, 7, { s: 2, life: 1.4, g: 9 }); setTimeout(confetti, 700); }
  // 시상대
  { const g = []; for (const [x, h, k] of [[0, 2.3, '#ffc21f'], [-2.9, 1.5, '#cfd9e2'], [2.9, 1, '#e2955a']]) g.push([box(x, h / 2, 0, 2.8, h, 2.4), k, 1], [box(x, h, 0, 2.95, .16, 2.55), '#fff', 1]); g.push([cyl(0, .06, .3, 7.4, .12), TC[0]], [cyl(0, .1, .3, 6.9, .12), '#fff']); add(g, G.result); }
  const spots = [[0, 2.3], [-2.9, 1.5], [2.9, 1]].map(([x, h]) => { const m = new V.Mesh(new V.ConeGeometry(1.7, 11, 28, 1, true).translate(0, h + 5.4, 0), basic({ color: '#fff6c9', transparent: true, opacity: .22, side: V.DoubleSide, depthWrite: false })); m.position.x = x; m.visible = false; G.result.add(m); return m; });

  /* ---------- 선수 ---------- */
  const objs = new Map(); let DT = .016;
  function obj(p) { let o = objs.get(p.id); if (!o) { o = Chars.make(p.kind, p.color, p.hat, TC[p.team]); o.p = p; scene.add(o.g); objs.set(p.id, o); } return o; }
  function put(p, x, y, z, ry, o = {}) { const k = obj(p); k.seen = true; k.dress(p.kind, p.color, p.hat || 0, TC[p.team]); k.g.position.set(x, y, z); k.g.rotation.set(o.tx || 0, ry, o.tz || 0); k.g.scale.setScalar(o.s || 1); k.pose(o, DT); k.lab = o.nolabel ? null : p.name; k.off = !p.on; k.stars = o.stars; k.ghost = o.ghost; k.g.visible = !(o.ghost && sin(clock * 28) > .35); }
  // 조이스틱 게임 공통: 뛰면 걷고, 뛰어오르면 만세
  const live = (p, y, o = {}) => put(p, p.x3, y + (p.hop || 0), p.z3, p.dir, { walk: p.run ? p.ph : 0, arms: p.hop > .3 ? 2 : 0, sq: p.hop > .1 ? .12 : 0, mood: p.hop > .3 ? 'happy' : undefined, s: 1, ...o });
  let pip = null; const zoom = (p, label, t = 2.4) => { pip = { p, label, t }; };
  const gp = p => objs.get(p.id)?.g.position || { x: 0, y: 0, z: 0 };

  function labels() {
    const used = [], l = [...objs.values()].filter(o => o.seen && o.lab).map(o => ({ o, d: o.g.position.distanceTo(cam.position) })).sort((a, b) => a.d - b.d);
    for (const { o, d } of l) {
      const g = o.g.position, p = o.p; let [x, y] = proj(g.x, g.y + o.tall * o.g.scale.x + .12, g.z); const n = Math.max(17, Math.min(34, 440 / d)), w = wide(o.lab, n) + n * .7, h = n * 1.25;
      if (o.stars) for (let i = 0; i < 3; i++) { const a = clock * 6 + i * 2.1; star(x + Math.cos(a) * n * 1.5, y + n * .4 + sin(a) * n * .4, n * .36, SUN, a); }
      for (let k = 0; k < 4 && used.some(u => abs(u[0] - x) < (u[2] + w) / 2 - 4 && abs(u[1] - y) < h - 4); k++) y -= h * .8; used.push([x, y, w]);
      const me = p.id === 'me'; c.globalAlpha = o.off ? .45 : 1; c.fillStyle = me || p.lead ? SUN : TD[p.team] + 'e6'; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fill(); text(o.lab, x, y + n * .04, n, me || p.lead ? NAVY : '#fff', null, 'center', 'Txt'); if (p.lead) star(x - w / 2 - n * .3, y, n * .62, SUN); c.globalAlpha = 1;
      if (p.emo) {
        const e = p.emo;
        if (e.i === 0) { const b = abs(sin(clock * 9)) * 22; c.fillStyle = SUN; c.strokeStyle = NAVY; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y - 26 - b); c.lineTo(x - 34, y - 72 - b); c.lineTo(x - 14, y - 72 - b); c.lineTo(x - 14, y - 118 - b); c.lineTo(x + 14, y - 118 - b); c.lineTo(x + 14, y - 72 - b); c.lineTo(x + 34, y - 72 - b); c.closePath(); c.stroke(); c.fill(); }
        else { const s = 30 * Math.min(1, (2.6 - e.t) * 7 + .3), bw = wide(EMOTES[e.i], s) + s * 1.1, by = y - h / 2 - s * 1.25; c.fillStyle = '#fff'; c.strokeStyle = NAVY; c.lineWidth = 5; c.beginPath(); c.roundRect(x - bw / 2, by - s * .85, bw, s * 1.6, s * .7); c.stroke(); c.fill(); c.beginPath(); c.moveTo(x - 9, by + s * .7); c.lineTo(x + 9, by + s * .7); c.lineTo(x, by + s * 1.1); c.fill(); text(EMOTES[e.i], x, by, s, NAVY, null, 'center', 'Txt'); }
      }
    }
  }

  /* ---------- 화면 위 점수판 ---------- */
  function hud(name, right, hot) { const w = wide(name, 32) + 56; slant(38, 24, w, 58, NAVY); text(name, 38 + w / 2, 54, 32, '#fff', null, 'center', 'Txt'); slant(38 + w + 6, 24, 120, 58, hot ? '#ef4a3a' : SUN); text(right, 38 + w + 66, 55, 42, hot ? '#fff' : NAVY); return 38 + w + 150; }
  // 방송 중계식 두 팀 점수판
  function versus(a, b, mid, hot, sub) {
    slant(452, 22, 268, 84, TC[0], 16); slant(880, 22, 268, 84, TC[1], 16); text(TN[0], 478, 66, 40, '#fff', null, 'left'); text(TN[1], 1122, 66, 40, '#fff', null, 'right'); text(a, 684, 67, 58, '#fff', TD[0], 'right'); text(b, 916, 67, 58, '#fff', TD[1], 'left');
    const s = hot ? 1 + abs(sin(clock * 6)) * .08 : 1; c.save(); c.translate(800, 66); c.scale(s, s); slant(-72, -52, 144, 104, hot ? '#ef4a3a' : NAVY, 12); text(mid, 0, 3, 60, hot ? '#fff' : SUN); c.restore(); if (sub) { slant(38, 24, wide(sub, 30) + 50, 54, NAVY); text(sub, 63, 52, 30, '#fff', null, 'left', 'Txt'); }
  }
  const left = m => Math.max(0, Math.ceil(m.limit - m.t));

  /* ---------- 장면별 배치 ---------- */
  const LZ = (p, n) => ((p.lane * 7 % n) / n - .5) * 12.4, LX = p => -13.4 + p.lane % 3 * 1.15 * (1 - p.pr) + p.pr * 24;
  const SET = { lobby: 'day', light: 'day', tug: 'gold', bomb: 'storm', paint: 'day', ice: 'ice', gourd: 'fest', result: 'fest' };
  const Scene = {
    lobby(l) { for (const p of l) live(p, 0); shot(0, 5.9, 0, 0, .22, 1, 25.5); },
    light(l, m) {
      const n = Math.max(12, m.i), hot = m.st === 'watch'; let a = 99;
      for (const p of l) { const done = p.rank, st = p.stun > 0; if (!done) a = Math.min(a, LX(p)); if (p.mv && Math.random() < .05) puff.spray(LX(p), .1, LZ(p, n), 1, ['#f0b48f'], 1.4, { g: 2, life: .35, s: 1.3 });
        const freeze = hot && m.w > .5 && !st && !p.mv; put(p, done ? 11.2 + (p.rank - 1) % 4 * 1.25 : LX(p), done ? abs(sin(clock * 6 + p.lane)) * .5 : 0, done ? (p.rank % 2 ? 1 : -1) * (2.8 + (p.rank - 1 >> 2) * 1) : LZ(p, n), done ? -.5 : st ? .3 : .95, { walk: p.mv ? p.ph : 0, mood: st ? 'dizzy' : done ? 'happy' : freeze ? (p.lane % 3 ? 'wow' : 'grit') : undefined, arms: done ? 2 : st ? 5 : freeze ? (p.lane % 2 ? 1 : 2) : 0, stars: st, tz: st ? sin(clock * 25) * .13 : 0, s: 1.05 }); }
      tag.head.rotation.y = 2.55 - m.face * 3.35 + (m.face ? sin(clock * 2.2) * .22 : sin(clock * 3) * .1); tag.head.rotation.z = hot ? 0 : sin(clock * 5) * .06; tag.scale.setScalar(1.12 + (hot && m.w < .4 ? sin(m.w / .4 * Math.PI) * .25 : 0));
      beam.visible = hot && m.w > .2; beam.rotation.y = sin(clock * 2.2) * .22; beam.material.opacity = .13 + sin(clock * 14) * .03; if (hot) { mood.tint = '#e0201a'; mood.a = .5; }
      if (a > 20) a = 0; const wd = 15.5 - a; shot((a + 14.5) / 2, 2.2, .4, -.16, .58, 1, Math.max(17, wd / 2 / .5 + 2.5) - (hot ? 1.4 : 0));
    },
    tug(l, m) {
      const over = m.rest > 0, sl = over ? Math.min(1, (4.4 - m.rest) * 1.8) : 0, sx = m.pos * 2 + (over ? (m.last ? 1 : -1) * sl * 2.4 : 0); rope.position.set(sx, over ? -sl * .75 : 0, 0); const heave = Math.max(0, sin(clock * 7.4));
      for (const p of l) { const s = p.team ? 1 : -1, cols = Math.ceil(m.size[p.team] / 2), gap = Math.min(1.35, 11.5 / Math.max(1, cols)), col = p.slot >> 1, z = (p.slot % 2 ? 1 : -1) * .66, x = sx + s * (2.6 + col * gap + (p.slot % 2) * .35), win = over && p.team === m.last, lose = over && !win, wet = lose && abs(x) < 2, e = Math.min(1, p.r * .3);
        put(p, x + (over ? 0 : s * heave * .16 * e), wet ? -.45 : win ? abs(sin(clock * 7 + p.ph)) * .6 : 0, z, over ? (win ? 0 : -s * 1.2) : -s * 1.25, { arms: win ? 2 : lose ? 5 : 1, mood: win ? 'happy' : lose ? 'dizzy' : e > .35 ? 'grit' : undefined, stars: wet, tx: over ? (lose ? .5 * sl : 0) : 0, lean: over ? 0 : -.2 - e * (.22 + heave * .16), walk: over ? 0 : clock * (4 + e * 8) + p.ph }); if (e > .6 && Math.random() < .02) puff.spray(x, .1, z, 1, ['#e0b48a'], 1.6, { g: 2, life: .4 }); }
      const tight = Math.min(16, 3.5 + Math.max(...m.size) / 2 * 1.35), d = Math.max(15, tight / .5); shot(sx * .5, 2, 0, sin(clock * .25) * .12, .34, 1, over ? d * .8 : m.fever ? d * .86 : d); if (m.fever && !over) mood.lines = .35;
    },
    bomb(l, m) {
      const up = m.st === 'boom' ? 2.7 - m.t : 0, warn = m.st === 'warn';
      for (const p of l) { if (p.dead) { const k = Math.min(1, up / 1.4), v = p.ph % 1; put(p, p.x3 + (v - .5) * 2.4 * k, 1.03 + 4 * (3.8 + v * 2) * k * (1 - k), p.z3, p.dir, { mood: 'dizzy', arms: 5, stars: k >= 1, tx: k < 1 ? -k * 12.56 : -1.35, nolabel: k < 1, s: 1 }); if (k >= 1) objs.get(p.id).g.position.y += .35; } else { const jo = m.st === 'boom'; live(p, 1.03 + (jo ? abs(sin(clock * 7 + p.ph)) * .7 : 0), jo ? { mood: 'happy', arms: 2, walk: 0 } : warn && m.hit.includes(m.zone(p)) ? { mood: 'wow', arms: 5 } : {}); } }
      slabs.forEach((s, i) => { const h = m.hit.includes(i) && m.st !== 'run', b = h && warn && sin(clock * (m.t < 1.2 ? 34 : 17)) > 0, bm = h && m.st === 'boom'; s.m.material.color.set(bm ? '#5b5560' : b ? '#ffffff' : ZONES[i].bg); if (b) s.m.material.color.set('#ff2a1c'); s.rotation.z = bm ? sin(up * 22) * .05 * Math.max(0, 1 - up) : h && warn ? sin(clock * 40) * .006 : 0; s.position.y = .6 - (bm ? .24 * Math.max(0, 1 - up * .5) : 0); s.sh.visible = h && warn; s.sh.scale.set(.6 + (1 - m.t / (m.T || 3)) * 2.4, 1, .5 + (1 - m.t / (m.T || 3)) * 1.7); });
      bombs.forEach((b, j) => { const on = warn && j < m.hit.length; b.visible = on; if (on) { const s = slabs[m.hit[j]].position, k = Math.max(0, 1 - m.t / .8), y = m.t > .8 ? 7 + sin(clock * 5 + j) * .4 : 7 - k * k * 4.9; b.position.set(s.x, y, s.z); b.rotation.set(-.15, 0, sin(clock * 14) * .16); b.scale.setScalar(1.25); b.sp.scale.setScalar(1 + sin(clock * 60) * .4); } });
      if (warn && m.t < 1.3) { mood.tint = '#e0201a'; mood.a = .4; } shot(0, 1.3, .3, sin(clock * .3) * .07, warn ? .9 : 1.05, 1, warn ? 21 : 21.5);
    },
    paint(l, m) {
      if (pdirty) { ptex.needsUpdate = true; pdirty = 0; } const cnt = m.st === 'count', w = m.cnt[0] > m.cnt[1] ? 0 : 1;
      for (const p of l) { if (p.run && Math.random() < .1) puff.spray(p.x3, .45, p.z3, 1, [TC[p.team]], 2, { life: .4, floor: .34 }); live(p, .32, cnt ? { arms: m.t > 4.2 ? 2 : 0, mood: m.t > 4.2 ? (p.team === w ? 'happy' : 'sad') : 'wow', walk: 0 } : { s: p.big ? 1.28 : .95, mood: p.fast ? 'grit' : p.run ? 'happy' : undefined }); if (p.fast && Math.random() < .3) paper.spray(p.x3, .6, p.z3, 1, [SUN], 1, { life: .3 }); }
      pool.forEach((g, i) => { const it = m.items[i]; g.visible = !!it; if (it) { for (const k in g.k) g.k[k].visible = k === it.k; g.position.set(it.x3, .36, it.z3); g.scale.setScalar(Math.min(1, it.a * 3) * 1.15); g.k[it.k].position.y = .25 + sin(clock * 4 + i) * .15; g.k[it.k].rotation.y = clock * 2.4; } });
      if (cnt) shot(0, 0, .2, 0, 2.6, 1, 21); else shot(0, .6, .5, sin(clock * .22) * .05, 1.12, 1, 21); if (m.fever && !cnt) mood.lines = .25;
    },
    ice(l, m) {
      const k = m.k, wob = sin(clock * 1.3) * .012; floe.scale.set(IX * k, 1, IZ * k); floe.rotation.set(wob, 0, sin(clock * 1.7) * .008); floe.position.y = sin(clock * 1.5) * .06;
      for (const p of l) { if (p.out) { const t = p.out; if (t > 1.3) continue; put(p, p.x3 + p.vx0 * .1 * Math.min(1, t * 2), .3 - t * t * 9, p.z3 + p.vz0 * .1 * Math.min(1, t * 2), p.dir, { mood: 'wow', arms: 5, tz: t * 2, nolabel: 1 }); continue; } const edge = m.off(p.x3, p.z3, .86); live(p, floe.position.y, p.dash && p.ux ** 2 + p.uz ** 2 > 20 ? { arms: 4, lean: .55, mood: 'grit', walk: clock * 30, ghost: p.inv > 0 } : { ghost: p.inv > 0, mood: edge ? 'wow' : undefined, arms: edge ? 5 : p.hop > .3 ? 2 : 0, lean: edge ? sin(clock * 18) * .2 : undefined, stars: clock - p.hitT < .5 }); if (p.dash && Math.random() < .4) puff.spray(p.x3, .1, p.z3, 1, ['#fff'], 2, { life: .35 }); }
      if (m.melt && Math.random() < .25) { const a = R(0, 6.28); puff.spray(Math.cos(a) * IX * k, -.3, sin(a) * IZ * k, 2, ['#fff', '#bdeeff'], 2.5, { floor: -1.3, life: .5 }); } shot(0, .4, .2, sin(clock * .25) * .09, .92, 1, m.melt ? 19 : 21); if (m.melt) mood.lines = .2;
    },
    gourd(l, m) {
      gourds.forEach((g, t) => { const op = m.st === 'open' && m.won === t; g.open += ((op ? 1 : 0) - g.open) * Math.min(1, DT * 6); g.hit = Math.max(0, g.hit - DT * 5); g.sw.rotation.z = m.sway(t) * .42 + sin(clock * 40) * .03 * g.hit; g.hs.forEach(h => { h.rotation.z = h.s * g.open * 1.25; }); g.fc.visible = g.open < .1; g.cr.forEach((k, i) => k.visible = m.crack[t] > i && g.open < .1); g.rb.visible = g.open > .15; g.rb.scale.y = Math.max(.01, g.open); g.rb.rotation.y = sin(clock * 2) * .15; const gl = m.gold > 0 && m.st === 'go'; if (gl && Math.random() < .3) paper.spray(g.x + m.sway(t) * 2.4, 6, 0, 1, [SUN], 3, { w: 1.5, h: 1, life: .5, g: 3 }); g.sw.scale.setScalar(1 + g.hit * .05 + (gl ? .08 + sin(clock * 10) * .03 : 0)); });
      fly.forEach((b, i) => { if (b.a < 1.7) { b.a += DT * b.v; const k = b.a, q = Math.min(1, k); let x = b.x0 + (b.x1 - b.x0) * k, z = b.z0 + (b.z1 - b.z0) * k, y = 1.9 + (b.y1 - 1.9) * q + sin(q * Math.PI) * 1.4; if (k > 1) { const e = k - 1; if (b.ok && !b.d) { b.d = 1; gourds[b.t].hit = 1; if (Math.random() < .5) { Sfx.hit(); puff.spray(b.x1, b.y1, b.z1, 3, ['#fff', LT[b.t]], 2, { life: .3 }); } if (Math.random() < .28 || m.gold > 0 && Math.random() < .3) pop(m.gold > 0 ? '+3' : '명중!', b.x1, b.y1 + .3, b.z1, { n: m.gold > 0 ? 54 : 34, f: SUN, d: .6 }); } if (b.ok) { x = b.x1 + (b.x1 - b.x0) * e * -.25; z = b.z1 + e * 2.6; } y = Math.max(.15, b.y1 + e * (b.ok ? 1.5 : -1) - e * e * 14); } const r = clock * 8 + i; M.makeRotationZ(r).setPosition(x, y, z); } else M.makeScale(0, 0, 0); bags.setMatrixAt(i, M); }); bags.instanceMatrix.needsUpdate = true;
      for (const p of l) { const g = gourds[p.team], op = m.st === 'open', win = op && m.won === p.team, to = p.x3 < g.x ? .75 : -.75; put(p, p.x3, win ? abs(sin(clock * 7 + p.ph)) * .7 : 0, p.z3, op ? 0 : to, { arms: win ? 2 : op ? 0 : p.thr > 0 ? 3 : 0, k: 1 - p.thr, mood: win ? 'happy' : op ? 'sad' : p.thr > .5 ? 'grit' : undefined, sq: p.thr > .7 ? .14 : 0, look: 0, s: 1 }); }
      const op = m.st === 'open'; if (op) shot(gourds[m.won].x * .55, 4, 0, sin(clock * .3) * .1, .1, 1, 18.5); else shot(0, 4.3, 0, sin(clock * .2) * .07, .2, 1, 21.5); if (m.gold > 0 && !op) { mood.tint = '#ffcf2e'; mood.a = .5; }
    },
    result(l, r) {
      const pos = [[0, 2.38], [-2.9, 1.58], [2.9, 1.08]], done = new Set(); r.rank.slice(0, 3).forEach((p, i) => { done.add(p.id); const on = r.step > 2 - i; spots[i].visible = on; if (on) put(p, pos[i][0], pos[i][1] + abs(sin(clock * 5 + i)) * .45, 0, sin(clock * 2 + i) * .25, { mood: 'happy', arms: 2, s: i ? 1.25 : 1.5 }); });
      l.filter(p => !done.has(p.id)).forEach((p, i) => { const s = i % 2 ? 1 : -1, k = i >> 1; put(p, s * (5.4 + k % 6 * 1.4), abs(sin(clock * 5 + p.ph)) * .25, -1.2 - Math.floor(k / 6) * 1.6, -s * .4, { mood: r.step < 3 ? 'wow' : 'happy', arms: r.step > 2 && i % 3 ? 2 : 0, nolabel: !p.emo }); });
      const z = r.step < 3 ? 13.5 : 20; shot(r.step === 1 ? 1.6 : r.step === 2 ? -1.6 : 0, r.step < 3 ? 3.3 : 3.7, 0, sin(clock * .35) * .22, .13, 1, z); if (r.step < 3) { mood.tint = '#0d1530'; mood.a = .85; }
    },
  };

  /* ---------- 장면별 글자 ---------- */
  const Over = {
    light(l, m) { hud(m.name, left(m), m.limit - m.t < 10); if (m.st === 'chant') { slant(330, 104, 940, 118, '#fff', 22); text(CH.join(''), 378, 166, 80, '#f3dbe6', null, 'left'); text(CH.slice(0, m.n).join(''), 378, 166, 80, '#d92b74', null, 'left'); } else { const k = 1 + Math.max(0, .25 - m.w) * 2.4; c.save(); c.translate(800 + (m.w < .3 ? R(-8, 8) : 0), 163); c.scale(k, k); slant(-300, -66, 600, 132, '#ef4a3a', 24); text('멈춰!', 0, 4, 104); c.restore(); } },
    tug(l, m) {
      versus(m.win[0], m.win[1], left(m), m.fever && !m.rest, m.name); const q = 800 + Math.max(-1, Math.min(1, m.pos)) * 520; c.fillStyle = '#14233fdd'; c.beginPath(); c.roundRect(268, 126, 1064, 30, 15); c.fill(); c.fillStyle = TC[q < 800 ? 0 : 1]; c.fillRect(Math.min(800, q), 131, Math.abs(q - 800), 20); c.fillStyle = '#fff'; c.fillRect(797, 122, 6, 38); star(q, 141, 26, SUN, clock * 2);
      for (const i of [0, 1]) text('1인당 ' + m.rate[i].toFixed(1) + '번', i ? 1326 : 274, 184, 30, '#fff', NAVY, i ? 'right' : 'left', 'Txt'); if (!m.rest && sin(clock * 7.4) > .55) text('영차!', 800, 250, 84, '#fff', NAVY); if (m.fever && !m.rest) text('힘 두 배!', 800, 330, 54 + sin(clock * 10) * 5, SUN, NAVY); if (m.rest) text(`${TN[m.last]} 승리!`, 800, 270, 118, '#fff', TC[m.last]);
    },
    bomb(l, m) {
      hud(`폭탄 피하기 ${m.r}/${m.rounds}`, m.st === 'warn' ? Math.max(0, Math.ceil(m.t)) : m.st === 'run' ? '준비' : '펑!', m.st !== 'run'); if (m.st === 'warn') { const s = 1 + abs(sin(clock * 9)) * .07; text('도망쳐!', 800, 150, 104 * s, '#fff', '#ef2a1c'); text(Math.max(0, m.t).toFixed(1), 800, 238, 56, SUN, NAVY); } if (m.st === 'run') text(`폭탄 ${m.n}개가 옵니다`, 800, 150, 60, '#fff', NAVY); if (m.st === 'boom') { const n = l.filter(p => !p.dead).length; text(n ? `${n}명 생존!` : '전원 폭발!', 800, 150, 92, SUN, NAVY); }
      const top = [...l].sort((a, b) => b.pts - a.pts).slice(0, 3); if (top[0]?.pts) top.forEach((p, i) => { slant(44, 100 + i * 50, 250, 42, i ? NAVY + 'd9' : SUN, 8); text(`${i + 1}. ${p.name}`, 62, 122 + i * 50, 26, i ? '#fff' : NAVY, null, 'left', 'Txt'); text(p.pts, 280, 122 + i * 50, 28, i ? SUN : NAVY, null, 'right'); });
    },
    paint(l, m) {
      const [a, b] = m.pct();
      if (m.st === 'go') { const h = m.fever || m.t < 3; versus(h ? '?' : a + '%', h ? '?' : b + '%', left(m), m.fever, m.name); return; }
      const k = Math.min(1, m.t / 4), e = k < .85 ? k * .55 / .85 : .55 + (k - .85) / .15 * .45, wa = 1200 * a / 100 * e, wb = 1200 * b / 100 * e; c.fillStyle = NAVY; c.beginPath(); c.roundRect(188, 92, 1224, 124, 30); c.fill(); c.fillStyle = TC[0]; c.fillRect(200, 104, wa, 100); c.fillStyle = TC[1]; c.fillRect(1400 - wb, 104, wb, 100); text(Math.round(a * e) + '%', 232, 158, 74, '#fff', TD[0], 'left'); text(Math.round(b * e) + '%', 1368, 158, 74, '#fff', TD[1], 'right'); if (m.t > 4.1) text(a === b ? '무승부!' : `${TN[a > b ? 0 : 1]} 승리!`, 800, 320, 130, '#fff', a === b ? NAVY : TC[a > b ? 0 : 1]);
    },
    ice(l, m) { versus(m.sc[0], m.sc[1], left(m), m.melt, m.name); },
    gourd(l, m) {
      versus(Math.max(0, Math.ceil(m.hp[0] * 100)), Math.max(0, Math.ceil(m.hp[1] * 100)), left(m), m.gold > 0, m.name); if (m.st === 'go') { text('박의 남은 힘', 800, 146, 30, '#fff', NAVY, 'center', 'Txt'); gourds.forEach((g, t) => { const x = t ? 1080 : 520, y = 146; c.fillStyle = NAVY; c.beginPath(); c.roundRect(x - 150, y - 16, 300, 32, 16); c.fill(); c.fillStyle = m.gold > 0 ? SUN : TC[t]; c.beginPath(); c.roundRect(x - 144, y - 10, Math.max(20, 288 * m.hp[t]), 20, 10); c.fill(); }); if (m.gold > 0) text('황금 박! 세 배!', 800, 210, 76 + sin(clock * 10) * 5, SUN, NAVY); } else text(`${TN[m.won]} 승리!`, 800, 200, 120, '#fff', TC[m.won]);
    },
    result(l, r) {
      if (r.step < 3) { text('시상식', 800, 110, 84, SUN, NAVY); if (r.step) text(['', '3등', '2등'][r.step], 800, 210, 70, '#fff', NAVY); return; }
      const w = wide(r.title, 92, 'Title') + 90; slant(800 - w / 2, 40, w, 118, NAVY, 24); text(r.title, 800, 104, 92, SUN); versusSmall(); r.rank.slice(3, 11).forEach((p, i) => { const x = i % 2 ? 1262 : 44, y = 236 + (i >> 1) * 80; slant(x + 8, y, 290, 70, '#fffffff2', 10); text(i + 4, x + 40, y + 37, 36, TC[p.team]); text(p.name, x + 76, y + 25, 29, NAVY, null, 'left', 'Txt'); text(p.aw, x + 76, y + 52, 21, '#5b6880', null, 'left', 'Txt'); });
      [0, -2.9, 2.9].forEach((x, i) => { const p = r.rank[i]; if (!p) return; const h = [2.3, 1.5, 1][i], [a, b] = proj(x, h * .64, 1.22), [, b2] = proj(x, h * .22, 1.22); text(i + 1, a, b - (i > 1 ? 6 : 0), i > 1 ? 40 : 58, NAVY); text(r.label(p), a, b2 + (i > 1 ? 3 : 0), i > 1 ? 22 : 25, NAVY, null, 'center', 'Txt'); });
    },
  };
  function versusSmall() { slant(612, 172, 180, 56, TC[0], 10); slant(808, 172, 180, 56, TC[1], 10); text(`${TN[0]} ${wins[0]}승`, 702, 201, 32, '#fff', null, 'center', 'Txt'); text(`${TN[1]} ${wins[1]}승`, 898, 201, 32, '#fff', null, 'center', 'Txt'); }
  const PAD = { light: '꾹 누르기', tug: '연타하기', bomb: '조이스틱', paint: '조이스틱', ice: '조이스틱과 돌진', gourd: '밀어 던지기' };
  function countdown() {
    if (phaseT > 3) { const k = Math.min(1, (7 - phaseT) * 5); c.save(); c.translate((1 - k) * -1700, 0); slant(-60, 262, 1720, 300, NAVY + 'f0', 30); slant(-60, 250, 1720, 16, TC[0], 2); slant(-60, 558, 1720, 16, TC[1], 2); text(mode.name, 800, 358, 118, SUN, NAVY); const n = Math.min(46, 46 * 1340 / wide(mode.how, 46)); text(mode.how, 800, 458, n, '#fff', null, 'center', 'Txt'); text('학생 기기: ' + PAD[mode.id], 800, 520, 32, '#bcd3f5', null, 'center', 'Txt'); c.restore(); }
    else { const f = phaseT % 1, n = Math.max(1, Math.ceil(phaseT)); c.globalAlpha = Math.min(1, f * 3); text(n, 800, 430, 260 + f * 170, [SUN, '#ff7a4d', SUN, '#fff'][n], NAVY); c.globalAlpha = 1; }
  }

  let last = '';
  function draw(dt, real) {
    DT = dt; const l = list(), id = phase === 'lobby' || phase === 'result' ? phase : mode.id;
    if (last !== id) { last = id; Stage.cut(); pip = null; for (const k in G) G[k].visible = k === id; const sea = id === 'bomb' || id === 'ice'; Stage.field.visible = !sea; Stage.sea.visible = sea; Stage.berg.visible = id === 'ice'; Stage.track.visible = id !== 'paint'; Stage.theme(SET[id]); fly.forEach(b => b.a = 9); gourds.forEach(g => g.open = 0); spots.forEach(s => s.visible = false); }
    for (const o of objs.values()) o.seen = false; Scene[id](l, id === 'result' ? result : mode);
    for (const [k, o] of objs) if (!o.seen) { if (!P.has(k)) { scene.remove(o.g); objs.delete(k); } else { o.g.visible = false; o.lab = null; } } else if (!o.ghost) o.g.visible = true;
    Stage.ambient(dt, phase !== 'lobby' && phase !== 'count'); Stage.moveCam(real, shake * 2, phase === 'count' ? Math.max(0, (phaseT - 2.6) / 4.4) : 0);
    const [w, h] = Stage.size(real); gl.setScissorTest(false); gl.setViewport(0, 0, w, h); gl.clear(); gl.render(scene, cam); Stage.drawMood(); if (phase !== 'count' || phaseT < 3.4) labels();
    // 확대 화면
    if (pip && (pip.t -= real) > 0 && objs.has(pip.p.id) && phase === 'play') { const g = objs.get(pip.p.id).g.position, s = w / W, X = 44, Y = 250, PW = 360, PH = 240; cam2.position.set(g.x + 1.1, g.y + 2, g.z + 5.4); cam2.lookAt(g.x, g.y + 1.3, g.z); c.fillStyle = '#fff'; c.fillRect(X - 7, Y - 7, PW + 14, PH + 14); c.clearRect(X, Y, PW, PH); gl.setScissorTest(true); gl.setViewport(X * s, h - (Y + PH) * s, PW * s, PH * s); gl.setScissor(X * s, h - (Y + PH) * s, PW * s, PH * s); gl.clear(); gl.shadowMap.autoUpdate = false; const vis = [...objs].map(([k, o]) => [o, o.g.visible]); for (const [k, o] of objs) o.g.visible = k === pip.p.id; beam.visible = false; gl.render(scene, cam2); vis.forEach(([o, v]) => o.g.visible = v); gl.shadowMap.autoUpdate = true; gl.setScissorTest(false); slant(X + 6, Y + PH - 24, 330, 54, pip.label[0] === '적' ? '#ef4a3a' : SUN, 12); text(`${pip.label} ${pip.p.name}`, X + 171, Y + PH + 4, 34, pip.label[0] === '적' ? '#fff' : NAVY, null, 'center', 'Txt'); }
    Stage.drawPops(real); if (phase !== 'count' && Over[id]) Over[id](l, id === 'result' ? result : mode); if (phase === 'play' && mode.st !== 'count' && mode.st !== 'open') Stage.drawFeed(real); if (phase === 'count') countdown();
  }

  /* ---------- 게임 고르기 그림 ---------- */
  function posters() {
    const s2 = new V.Scene(), k2 = new V.PerspectiveCamera(30, 1.9, .1, 60), li = Chars.lights(s2); k2.layers.enable(1); li.position.set(-4, 8, 7); gl.setPixelRatio(1); gl.setSize(640, 336, false); gl.setViewport(0, 0, 640, 336);
    const ch = (g, k, hat, t, x, y, z, ry, o) => { const a = Chars.make(k, k + hat, hat, TC[t]); a.pose(o, 9); a.g.position.set(x, y, z); a.g.rotation.set(o.tx || 0, ry, o.tz || 0); a.g.scale.setScalar(o.s || 1.1); g.add(a.g); };
    const all = {
      light: ['#ffb3d2', '#ff9cc4', g => { const f = hibiscus(); f.head.rotation.y = -.35; f.position.set(3.1, -1.6, -1.2); f.scale.setScalar(1.05); g.add(f); ch(g, 1, 0, 1, -.9, 0, 1, .5, { mood: 'wow', arms: 5, s: 1.25 }); ch(g, 0, 3, 0, -3.4, 0, .2, .7, { walk: 1, s: 1.25 }); ch(g, 10, 0, 1, -5.6, 0, -1, .8, { walk: 2.4, s: 1.2 }); }],
      tug: ['#ffd08a', '#e8a35c', g => { add([[new V.CylinderGeometry(.13, .13, 22, 10).rotateZ(Math.PI / 2).translate(0, .95, 0), '#c98f4c', 1]], g); [[-1.7, 11], [-3.6, 2], [-5.4, 5]].forEach(([x, k], i) => ch(g, k, i ? 0 : 3, 0, x, 0, i % 2 ? -.5 : .55, 1, { arms: 1, lean: -.4, mood: 'grit', walk: i + 1, s: 1.25 })); [[1.7, 7], [3.6, 3], [5.4, 0]].forEach(([x, k], i) => ch(g, k, i ? 0 : 6, 1, x, 0, i % 2 ? -.5 : .55, -1, { arms: 1, lean: -.4, mood: 'grit', walk: i + 2, s: 1.25 })); }],
      bomb: ['#8a5bc9', '#ff8f5c', g => { const b = add(bombParts.map(p => [p[0].clone(), p[1], p[2]]), g); b.position.set(1.2, 2.3, -1); b.scale.setScalar(1.75); b.rotation.set(0, -.25, -.15); const s = new V.Mesh(new V.IcosahedronGeometry(.45, 1), basic({ color: '#ffd23c' })); s.position.set(1.65, 4.9, -1); g.add(s); ch(g, 4, 0, 0, -2, 0, .8, -.8, { mood: 'wow', arms: 5, walk: 1, s: 1.3 }); ch(g, 6, 8, 1, 4.6, 0, .3, 1, { mood: 'wow', arms: 5, walk: 2.6, s: 1.25 }); ch(g, 8, 0, 0, -4.7, 0, -.4, -1, { walk: 1.2, mood: 'grit', s: 1.2 }); }],
      paint: ['#fff3cf', '#fbf7ee', g => { for (const [x, z, r, t] of [[-3.2, .5, 2.6, 0], [-5.4, -1, 2, 0], [-1.6, 1.6, 1.2, 0], [3.4, .4, 2.7, 1], [5.6, -1, 2, 1], [1.4, 1.8, 1.1, 1], [.2, -1.6, 1.2, 1]]) add([[disc(x, z, r, .02 + r * .004), TC[t]]], g, { mat: land, cast: false }); ch(g, 9, 0, 0, -2.6, 0, .6, .9, { walk: 1, mood: 'happy', s: 1.35 }); ch(g, 2, 1, 1, 2.6, 0, .6, -.9, { walk: 2.4, mood: 'grit', s: 1.35 }); ch(g, 5, 4, 0, -5.2, 0, -.8, .7, { walk: 2, s: 1.15 }); ch(g, 7, 0, 1, 5.2, 0, -.8, -.7, { walk: 3.6, s: 1.15 }); }],
      ice: ['#6cc4ef', '#e6faff', g => { ch(g, 8, 6, 1, -.9, 0, .8, 1.3, { arms: 4, lean: .5, mood: 'grit', walk: 1.1, s: 1.4 }); ch(g, 11, 0, 0, 2, .7, .4, -.3, { arms: 5, mood: 'wow', tz: -.5, s: 1.35 }); ch(g, 1, 0, 1, -4.4, 0, -.6, .6, { mood: 'happy', arms: 2, s: 1.15 }); ch(g, 0, 2, 0, 5, 0, -.8, -.5, { mood: 'wow', s: 1.15 }); add([[ball(.7, 1.6, 1.3, .32, .32, .1), '#fff'], ...[0, 1, 2, 3, 4, 5].map(i => [pill(0, .62, 0, .07, .34).rotateZ(i * 1.047).translate(.7, 1.6, 1.3), SUN, 1])], g); }],
      gourd: ['#d8608a', '#ffb46b', g => { for (const [x, t] of [[-3.6, 0], [3.6, 1]]) add([[ball(x, 3.9, -1.5, 1.6, 1.5, 1.6, 0, 26), TC[t], 1], [cyl(x, 5.6, -1.5, .06, 1.2), '#5a3a2a', 1], ...[-1, 1].map(s => [ball(x + s * .45, 4, -.02, .15, .21, .08), '#2a1d18']), [ball(x, 3.55, .04, .2, .13, .06), '#8e2434'], ...[[-.8, 2.9], [.9, 3.2]].map(([a, y]) => [ball(x + a, y, -.4, .3, .3, .15), LT[t]])], g); ch(g, 6, 5, 0, -1.5, 0, 1, -.5, { arms: 3, k: .2, mood: 'grit', s: 1.25 }); ch(g, 3, 0, 1, 1.3, 0, 1, .5, { arms: 3, k: .2, mood: 'happy', s: 1.25 }); for (const [x, y, k] of [[-.6, 3.6, 0], [.5, 4.4, 1], [.1, 2.9, 3], [-1.2, 4.9, 5]]) add([[ball(x, y, 0, .28, .22, .28), COLORS[k], 1]], g); }],
    };
    for (const id in all) { const g = new V.Group(); all[id][2](g); s2.add(g); s2.background = new V.Color(all[id][0]); add([[new V.CircleGeometry(40, 30).rotateX(-Math.PI / 2), all[id][1]]], g, { mat: land, cast: false }); k2.position.set(0, 3, 14.5); k2.lookAt(0, 2, 0); gl.clear(); gl.render(s2, k2); $('p-' + id).getContext('2d').drawImage($('g'), 0, 0, 640, 336); s2.remove(g); } Stage.reset();
  }
  posters();
  return {
    draw, zoom, confetti, pop, canvas, dab, splat, toss, burst, boom: i => blast(slabs[i].position.x, 1.5, slabs[i].position.z),
    puff: (x, y, z, n, k) => puff.spray(x, y, z, n, k, 3, { g: 4, life: .4 }), caught: p => { const g = gp(p); pop('!', g.x, 2.9, g.z, { n: 90, f: '#ff3b2f', s: '#fff', d: .9 }); puff.spray(g.x, .3, g.z, 6, ['#fff', '#f0b48f'], 3, { g: 3, life: .5 }); },
    goal: p => { paper.spray(10.5, 1, LZ(p, Math.max(12, Light.i)), 26, COLORS, 6); ring(10.5, .1, LZ(p, Math.max(12, Light.i)), SUN, 3); }, dunk: w => { puff.spray(0, .2, 0, 60, ['#8a5a36', '#a8733f', '#c99a63'], 7, { w: 1.2, d: 1.6, s: 1.8, life: .9 }); paper.spray(w ? 8 : -8, 1, 0, 90, [TC[w], '#fff', SUN], 8, { w: 4 }); ring(0, .2, 0, '#fff', 5); },
    plunge: p => { puff.spray(p.x3, -.4, p.z3, 26, ['#fff', '#aee9ff', '#59c6ee'], 6, { s: 1.6, life: .7, floor: -1.3 }); ring(p.x3, -1.1, p.z3, '#fff', 3); }, crown: i => { const x = [0, -2.9, 2.9][i], y = [2.4, 1.6, 1.1][i]; ring(x, y, 0, SUN, 4); paper.spray(x, y + 1, 0, i ? 40 : 110, COLORS, i ? 6 : 9, { life: 1.4 }); },
    pick: (x, y) => [...objs.values()].filter(o => { const g = o.g.position, [a, b] = proj(g.x, g.y + 1.2, g.z); return Math.hypot(a - x, b - y) < 60; }).map(o => o.p),
  };
})();
