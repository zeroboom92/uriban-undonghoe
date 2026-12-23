// 전자칠판과 학생 화면이 함께 쓰는 값과 3D 동물 선수
const COLORS = ['#f4533c', '#ffb300', '#2fae57', '#1f9be0', '#6a5be8', '#ef5da0', '#ff7f1f', '#12a99a', '#b8325a', '#8cc21f'];
const ZONES = [
  { name: '빨강', bg: '#ef4a3a', dark: '#b92c1f' },
  { name: '파랑', bg: '#2b82e6', dark: '#175aab' },
  { name: '노랑', bg: '#ffc21f', dark: '#c98c00' },
  { name: '초록', bg: '#2fae57', dark: '#1c7d3a' },
];
const TN = ['홍팀', '청팀'], TC = ['#f2453d', '#2b7fe8'], TD = ['#a92a1d', '#1a4f9e'];
const KINDS = ['곰', '토끼', '고양이', '개구리', '병아리', '돼지', '강아지', '판다', '펭귄', '공룡', '여우', '호랑이'];
const HATS = ['없음', '왕관', '고깔', '야구모자', '리본', '선글라스', '헤드폰', '새싹', '마법사', '요리사'];
const EMOTES = ['나 여기!', '화이팅!', '우와!', '하하하', '덤벼!', '고마워!'];

const Chars = (() => {
  const V = THREE, cache = {}, INK = '#2a1d18', PI = Math.PI;

  /* ---------- 도형 ---------- */
  let fine = 1;                                     // 관중처럼 멀리 있는 것은 낮춰서 만듦
  const seg = n => Math.max(6, Math.round(n * fine));
  // [도형, 색, 외곽선 여부]를 하나로 합침 (그리는 횟수를 줄여 오래된 컴퓨터에서도 가볍게)
  function merge(parts) {
    const gs = parts.map(p => p[0].index ? p[0].toNonIndexed() : p[0]), n = gs.reduce((s, g) => s + g.attributes.position.count, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), k = new V.Color(); let o = 0;
    gs.forEach((g, i) => {
      const c = g.attributes.position.count; k.set(parts[i][1]);
      pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
      for (let j = o; j < o + c; j++) { col[j * 3] = k.r; col[j * 3 + 1] = k.g; col[j * 3 + 2] = k.b; }
      o += c;
    });
    const r = new V.BufferGeometry();
    r.setAttribute('position', new V.BufferAttribute(pos, 3)); r.setAttribute('normal', new V.BufferAttribute(nor, 3)); r.setAttribute('color', new V.BufferAttribute(col, 3));
    return r;
  }
  const ball = (x, y, z, a, b, c, rz = 0, n = 14) => new V.SphereGeometry(1, seg(n), seg(n * .7)).scale(a, b, c).rotateZ(rz).translate(x, y, z);
  const cone = (x, y, z, r, h, rz = 0) => new V.ConeGeometry(r, h, seg(16)).rotateZ(rz).translate(x, y, z);
  const pill = (x, y, z, r, h, rz = 0, rx = 0) => new V.CapsuleGeometry(r, h, 3, seg(9)).rotateX(rx).rotateZ(rz).translate(x, y, z);
  const arc = (r, a0, len, t = .024) => new V.TorusGeometry(r, t, 5, 9, len).rotateZ(a0);
  const spin = (pts, n = 18) => new V.LatheGeometry(pts.map(p => new V.Vector2(p[0], p[1])), seg(n));

  /* ---------- 재질: 만화풍 음영, 가장자리 빛, 외곽선 ---------- */
  const ramp = new V.DataTexture(new Uint8Array([120, 120, 120, 135, 215, 255, 255, 255]), 8, 1, V.RedFormat); ramp.minFilter = ramp.magFilter = V.LinearFilter; ramp.needsUpdate = true;
  function toon(o = {}, rim = .28) {
    const m = new V.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, ...o });
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.) * ${rim.toFixed(2)} * vec3(1., .96, .86);\n#include <opaque_fragment>`); };
    return m;
  }
  const skin = toon();
  const ink = new V.MeshBasicMaterial({ color: INK, side: V.BackSide });
  ink.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * clamp(length((modelViewMatrix * vec4(position, 1.)).xyz) * .0019, .012, .06);'); };
  // 외곽선이 붙은 메시. 외곽선은 세 번째 값이 있는 부품에만 두른다
  function build(parts) { const solid = parts.filter(p => p[2]); return { g: merge(parts), o: solid.length ? merge(solid) : null }; }
  function mesh(b, mat = skin, shadow = true) {
    const m = new V.Mesh(b.g, mat); m.castShadow = shadow; m.receiveShadow = false;
    if (b.o) { m.line = new V.Mesh(b.o, ink); m.line.layers.set(1); m.add(m.line); }
    return m;
  }
  const swap = (m, b) => { if (m.geometry !== b.g) { m.geometry = b.g; if (m.line && b.o) m.line.geometry = b.o; } };

  /* ---------- 동물 ---------- */
  // 0곰 1토끼 2고양이 3개구리 4병아리 5돼지 6강아지 7판다 8펭귄 9공룡 10여우 11호랑이
  const FUR = ['#b57544', '#fff6f0', '#ffb055', '#7fd14f', '#ffdc3f', '#ffb3c6', '#f8e3bb', '#ffffff', '#41619c', '#38c2a4', '#ff8a3c', '#ffa62e'];
  const LIMB = ['#95592f', '#ffe1d8', '#f2963a', '#62b534', '#ff9a22', '#f891a9', '#d39a5c', '#34303c', '#ffa726', '#239a82', '#5a3527', '#f28c18'];
  const A = .74, B = .61, C = .63;                  // 머리 반지름
  const face = (x, y) => { const a = A * (1 + .1 * Math.max(0, -y / B)), z = C * Math.sqrt(Math.max(.02, 1 - (x / a) ** 2 - (y / B) ** 2)); return [new V.Vector3(x, y, z), new V.Vector3(x / a / a, y / B / B, z / C / C).normalize()]; };
  const Q = new V.Quaternion(), Z = new V.Vector3(0, 0, 1);
  // 도형을 얼굴 표면에 붙임
  const stick = (g, x, y, up = 0) => { const [p, n] = face(x, y); return g.applyQuaternion(Q.setFromUnitVectors(Z, n)).translate(p.x + n.x * up, p.y + n.y * up, p.z + n.z * up); };
  function skull() {
    const g = new V.SphereGeometry(1, seg(26), seg(18)), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + .1 * Math.max(0, -p.getY(i))));
    return g.scale(A, B, C);
  }
  function headParts(kind, mood) {
    const f = FUR[kind], l = LIMB[kind], a = [], add = (g, c, line) => a.push([g, c, line]);
    add(skull(), f, 1);
    const frog = kind === 3, ex = frog ? .33 : kind === 9 ? .32 : .275, ey = frog ? .52 : .06;
    const onEye = (g, s, dx = 0, dy = 0, up = 0) => frog ? g.translate(s * ex + dx, ey + dy, .38 + up) : stick(g, s * ex + dx, ey + dy, up + (kind === 8 ? .055 : 0));
    // 무늬
    if (frog) for (const s of [-1, 1]) add(ball(s * ex, ey, .14, .25, .25, .24), f, 1);
    if (kind === 7) for (const s of [-1, 1]) add(stick(ball(0, 0, 0, .17, .21, .05, s * .45), s * .285, .03, -.005), l);
    if (kind === 8) for (const s of [-1, 1]) add(ball(s * .22, -.05, .16, .36, .42, .475), '#fff');
    if (kind === 10) for (const s of [-1, 1]) add(ball(s * .3, -.27, .18, .35, .25, .4), '#fff');
    if (kind === 0 || kind === 6) add(ball(0, -.17, .5, .27, .2, .17), kind ? '#fffaf0' : '#efcfa8');
    if (kind === 2 || kind === 1 || kind === 7 || kind === 11) for (const s of [-1, 1]) add(ball(s * .095, -.18, .55, .135, .11, .1), '#fff');
    if (kind === 11 || kind === 2) { const k = kind === 2 ? '#d9771c' : '#4a2c1a'; for (const x of [-.14, 0, .14]) add(stick(pill(0, 0, 0, .026, .13 - Math.abs(x) * .4), x, .42, 0), k); if (kind === 11) for (const s of [-1, 1]) for (const y of [-.02, -.16]) add(stick(pill(0, 0, 0, .026, .13, PI / 2 + s * .2), s * .6, y, 0), k); }
    if (kind === 6) add(stick(ball(0, 0, 0, .19, .22, .035, -.2), .28, .08, -.008), '#d39a5c');
    if (kind === 9) { add(ball(0, -.2, .46, .37, .24, .3), f, 1); for (const s of [-1, 1]) add(ball(s * .11, -.07, .73, .03, .035, .02), '#1c7a66'); for (const x of [-.18, .18]) add(cone(x, -.37, .7, .035, .08, PI), '#fff'); }
    // 볼
    if (kind !== 9) for (const s of [-1, 1]) add(stick(ball(0, 0, 0, .105, .068, .02), s * (frog ? .48 : .47), -.15, .004), kind === 4 ? '#ff9f5c' : kind === 0 || kind === 11 || kind === 10 ? '#ff8d6b' : '#ff93a6');
    // 코와 부리
    if (kind === 4 || kind === 8) { const open = mood === 'happy' || mood === 'wow' || mood === 'grit'; add(ball(0, -.1, .64, .17, .07, .17), '#ff9d1e', 1); add(ball(0, open ? -.23 : -.16, .61, .13, .055, .13), '#e87f10'); if (open) add(ball(0, -.17, .6, .115, .05, .1), '#a8323c'); }
    else if (kind === 5) { add(ball(0, -.12, .59, .21, .15, .1), '#ff8fab', 1); for (const s of [-1, 1]) add(ball(s * .075, -.12, .685, .03, .055, .015), '#b8476a'); }
    else if (kind === 0 || kind === 6) add(ball(0, -.08, .665, .085, .058, .045), INK);
    else if (kind === 10) add(ball(0, -.1, .66, .075, .055, .05), INK);
    else if (!frog && kind !== 9) add(ball(0, -.11, .645, .058, .042, .03), kind === 7 ? INK : '#ff7f9c');
    // 눈
    for (const s of [-1, 1]) {
      if (mood === 'ok' || mood === 'sad') {
        add(onEye(ball(0, 0, 0, .108, .145, .035), s), INK);
        add(onEye(ball(0, 0, 0, .04, .05, .012), s, .03, .05, .034), '#fff'); add(onEye(ball(0, 0, 0, .02, .024, .01), s, -.035, -.055, .034), '#fff');
      } else if (mood === 'wow') { add(onEye(ball(0, 0, 0, .145, .17, .03), s), '#fff', 1); add(onEye(ball(0, 0, 0, .06, .07, .02), s, 0, 0, .026), INK); }
      else if (mood === 'blink') add(onEye(arc(.09, PI, PI), s, 0, .03, .02), INK);
      else if (mood === 'happy') add(onEye(arc(.1, 0, PI, .03), s, 0, -.04, .02), INK);
      else if (mood === 'grit') for (const k of [-1, 1]) add(onEye(pill(0, k * .045, 0, .024, .13, PI / 2 + s * k * .5), s, 0, 0, .02), INK);
      else if (mood === 'dizzy') for (const k of [-1, 1]) add(onEye(pill(0, 0, 0, .026, .19, k * PI / 4), s, 0, 0, .02), INK);
      if (mood === 'sad') { add(onEye(pill(0, 0, 0, .025, .13, PI / 2 + s * .45), s, 0, .22, .02), INK); add(onEye(ball(0, 0, 0, .05, .075, .03), s, s * .1, -.17, .02), '#7fd4ff'); }
      if (mood === 'grit') add(onEye(pill(0, 0, 0, .028, .14, PI / 2 - s * .4), s, 0, .2, .02), INK);
    }
    // 입
    if (kind !== 4 && kind !== 8) {
      const my = frog ? -.12 : kind === 5 ? -.33 : kind === 9 ? -.3 : -.25, mz = frog ? .62 : kind === 5 ? .56 : kind === 9 ? .72 : kind === 10 ? .6 : .62, w = frog ? 1.7 : kind === 9 ? 1.4 : 1;
      if (mood === 'happy' || mood === 'wow') { add(ball(0, my - .02, mz - .04, (mood === 'wow' ? .075 : .13) * w, mood === 'wow' ? .1 : .095, .06), '#8e2434'); add(ball(0, my - .065, mz - .012, .075 * w, .045, .04), '#ff7d8d'); }
      else if (mood === 'grit') { add(ball(0, my, mz - .03, .125 * w, .06, .05), INK); add(ball(0, my, mz - .015, .108 * w, .043, .045), '#fff'); }
      else if (mood === 'sad' || mood === 'dizzy') add(arc(.075 * w, 0, PI).translate(0, my - .07, mz), INK);
      else if (frog || kind === 9 || kind === 5) add(arc(.085 * w, PI * 1.1, PI * .8).translate(0, my + .05, mz), INK);
      else for (const s of [-1, 1]) add(arc(.05, PI, PI, .02).translate(s * .05, my + .035, mz + .02), INK);
    }
    return a;
  }
  const head = (kind, mood) => cache['h' + kind + mood] ||= build(headParts(kind, mood));
  function earParts(kind) {
    const f = FUR[kind], l = LIMB[kind], a = [], add = (g, c, line) => a.push([g, c, line]);
    for (const s of [-1, 1]) {
      if (kind === 0 || kind === 7 || kind === 11) { add(ball(s * .5, .47, 0, .21, .21, .13), kind === 7 ? l : f, 1); add(ball(s * .5, .47, .08, .125, .125, .08), kind === 7 ? '#57505f' : kind === 0 ? '#efbd90' : '#fff'); }
      if (kind === 1) { add(pill(s * .25, .86, -.03, .135, .55, -s * .13).scale(1, 1, .8), f, 1); add(pill(s * .25, .86, .06, .07, .44, -s * .13), '#ff9db4'); }
      if (kind === 2 || kind === 10) { const h = kind === 10 ? .58 : .46; add(cone(s * .43, .55, 0, .23, h, -s * .3), f, 1); add(cone(s * .425, .53, .1, .13, h * .66, -s * .3), kind === 10 ? '#4a2c20' : '#ffd0c0'); }
      if (kind === 5) add(cone(s * .44, .5, .1, .19, .36, -s * .75), l, 1);
      if (kind === 6) add(ball(s * .7, .08, 0, .15, .4, .22, s * .22), '#d39a5c', 1);
    }
    if (kind === 4) for (const x of [-.11, 0, .11]) add(pill(x, .66, 0, .05, x ? .1 : .2, -x * 5), '#ffb01f', 1);
    if (kind === 8) for (const x of [-.06, .06]) add(pill(x, .64, 0, .04, .12, -x * 7), FUR[8], 1);
    if (kind === 9) for (const [y, z, r] of [[.66, .12, .13], [.62, -.2, .16], [.38, -.5, .16]]) add(cone(0, 0, 0, r, r * 2.2).rotateX(-Math.max(0, -z) * 1.7).translate(0, y, z), '#ffcf45', 1);
    return a;
  }
  const ears = kind => cache['e' + kind] ||= build(earParts(kind));
  function torsoParts(kind, shirt) {
    const a = [], add = (g, c, line) => a.push([g, c, line]), f = FUR[kind], l = LIMB[kind];
    add(spin([[.001, .24], [.22, .25], [.38, .34], [.43, .5]]).scale(1, 1, .9), '#fff', 1);
    add(spin([[.43, .5], [.44, .6], [.4, .78], [.31, .95], [.2, 1.04], [.001, 1.06]]).scale(1, 1, .9), shirt, 1);
    add(new V.TorusGeometry(.435, .03, 6, seg(26)).rotateX(PI / 2).scale(1, 1, .9).translate(0, .52, 0), shirt);
    add(new V.TorusGeometry(.405, .035, 6, seg(26)).rotateX(PI / 2).scale(1, 1, .9).translate(0, .77, 0), '#fff');
    if (kind === 1 || kind === 7 || kind === 0) add(ball(0, .46, -.42, .14, .14, .14), kind === 7 ? l : f, 1);
    if (kind === 2 || kind === 11 || kind === 6) add(pill(.06, .66, -.52, .07, .4, -.35, -.5), kind === 6 ? '#d39a5c' : f, 1);
    if (kind === 10) { add(ball(.12, .66, -.6, .2, .36, .22, -.5), f, 1); add(ball(.26, .92, -.62, .12, .17, .13, -.5), '#fff'); }
    if (kind === 9) add(cone(0, 0, 0, .24, .8).rotateX(-1.9).translate(0, .42, -.62), f, 1);
    if (kind === 5) add(arc(.09, 0, 5, .03).translate(0, .52, -.46), l);
    return a;
  }
  const torso = (kind, shirt) => cache['t' + kind + shirt] ||= build(torsoParts(kind, shirt));
  const legParts = (kind, x = 0, y = 0) => [[pill(x, y - .1, 0, .13, .14), LIMB[kind], 1], [ball(x, y - .27, .08, .175, .115, .255), kind === 4 || kind === 8 ? '#ff9d1e' : '#fff', 1], [ball(x, y - .33, .08, .18, .05, .26), kind === 4 || kind === 8 ? '#e07f0c' : '#ff6b57']];
  const leg = kind => cache['l' + kind] ||= build(legParts(kind));
  const armParts = (kind, shirt, x = 0, y = 0) => [[ball(x, y - .05, 0, .15, .16, .15), shirt, 1], [pill(x, y - .2, 0, .1, .16), kind === 7 ? LIMB[7] : FUR[kind], 1], [ball(x, y - .37, .01, .125, .12, .125), kind === 7 ? LIMB[7] : FUR[kind], 1]];
  const arm = (kind, shirt) => cache['a' + kind + shirt] ||= build(armParts(kind, shirt));

  /* ---------- 모자 ---------- */
  function hatParts(h, c) {
    const a = [], add = (g, k, line) => a.push([g, k, line]);
    if (h === 1) { add(new V.CylinderGeometry(.33, .3, .16, seg(20)).translate(0, .62, 0), '#ffc91f', 1); for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * PI; add(cone(Math.sin(t) * .28, .78, Math.cos(t) * .28, .09, .22), '#ffc91f', 1); add(ball(Math.sin(t) * .28, .91, Math.cos(t) * .28, .05, .05, .05), COLORS[i * 3 % 10]); } }
    if (h === 2) { add(cone(0, .95, 0, .33, .85), c, 1); for (const y of [.72, .92, 1.1]) add(new V.TorusGeometry((1.375 - y) * .39, .035, 6, seg(18)).rotateX(PI / 2).translate(0, y, 0), '#fff'); add(ball(0, 1.4, 0, .11, .11, .11), '#fff', 1); }
    if (h === 3) { add(new V.SphereGeometry(.58, seg(22), seg(10), 0, 2 * PI, 0, PI / 2).scale(1.08, .72, 1).translate(0, .28, 0), c, 1); add(ball(0, .31, .62, .42, .045, .36), c, 1); add(ball(0, .71, 0, .06, .05, .06), '#fff'); }
    if (h === 4) { for (const s of [-1, 1]) add(ball(s * .24, .68, .1, .24, .17, .11, s * .35), c, 1); add(ball(0, .66, .14, .1, .1, .1), '#fff', 1); }
    if (h === 5) { for (const s of [-1, 1]) add(stick(ball(0, 0, 0, .23, .17, .05), s * .26, .07, .05), '#1c1e2b', 1); add(ball(0, .1, .69, .1, .03, .03), '#1c1e2b'); for (const s of [-1, 1]) add(stick(pill(0, 0, 0, .02, .1, -.7), s * .26 - .06, .11, .1), '#fff'); }
    if (h === 6) { add(new V.TorusGeometry(.72, .055, 8, seg(24), PI).translate(0, .06, 0), '#2b2f45', 1); for (const s of [-1, 1]) { add(ball(s * .77, .02, 0, .13, .25, .22), c, 1); add(ball(s * .85, .02, 0, .07, .15, .13), '#fff'); } }
    if (h === 7) { add(pill(0, .72, 0, .035, .22), '#4aa53d', 1); for (const s of [-1, 1]) add(ball(s * .17, .92, 0, .2, .07, .12, s * .5), '#6ed04f', 1); }
    if (h === 8) { add(new V.CylinderGeometry(.68, .7, .06, seg(26)).translate(0, .46, 0), '#5140b8', 1); add(cone(0, .95, 0, .42, .95), '#5140b8', 1); add(new V.TorusGeometry(.4, .05, 6, seg(22)).rotateX(PI / 2).translate(0, .52, 0), '#ffcf2e'); for (const [x, y] of [[.1, .78], [-.08, 1], [.02, 1.2]]) add(ball(x, y, .45 - (y - .48) * .44, .05, .05, .03), '#ffcf2e'); }
    if (h === 9) { add(new V.CylinderGeometry(.37, .35, .3, seg(22)).translate(0, .66, 0), '#fff', 1); for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * PI; add(ball(Math.sin(t) * .24, .9, Math.cos(t) * .24, .21, .19, .21), '#fff', 1); } add(ball(0, 1, 0, .25, .2, .25), '#fff', 1); }
    return a;
  }
  const hat = (h, c) => cache['x' + h + c] ||= build(hatParts(h, c));
  const tall = (kind, h) => (kind === 1 ? 2.85 : kind === 9 ? 2.4 : 2.25) + (h === 2 || h === 8 ? (kind === 1 ? .1 : .65) : h === 9 || h === 7 || h === 1 ? (kind === 1 ? 0 : .35) : 0);

  /* ---------- 선수 한 명 ---------- */
  function make(kind, color, hatId = 0, shirt = COLORS[color % 10]) {
    const g = new V.Group(), body = new V.Group(), top = new V.Group();
    let h, er, to, fl, fr, al, ar, ht, now = {}, mood = 'ok', seed = Math.random() * 9;
    const s = { lx: 0, lz: -.35, rx: 0, rz: .35, lean: 0, sq: 0, tilt: 0 };
    function dress(k, c, hh, sh) {
      if (now.k === k && now.c === c && now.h === hh && now.s === sh) return;
      now = { k, c, h: hh, s: sh }; body.clear(); top.clear(); g.clear();
      h = mesh(head(k, mood)); to = mesh(torso(k, sh)); fl = mesh(leg(k)); fr = mesh(leg(k)); al = mesh(arm(k, sh)); ar = mesh(arm(k, sh));
      top.add(h); if (k !== 3) top.add(er = mesh(ears(k))); else er = null;
      if (hh) top.add(ht = mesh(hat(hh, COLORS[c % 10])));
      top.position.y = 1.5; fl.position.set(-.19, .38, 0); fr.position.set(.19, .38, 0); al.position.set(-.37, .93, 0); ar.position.set(.37, .93, 0);
      body.add(top, to, al, ar); g.add(body, fl, fr);
    }
    dress(kind, color, hatId, shirt);
    return {
      g, body, top, dress, get tall() { return tall(now.k, now.h); },
      // walk: 걷는 위상(0이면 서 있음), mood: 표정, arms: 0 내림 1 당기기 2 만세 3 던지기 4 밀기 5 허우적, k: 동작 진행(0~1), sq: 눌림
      pose(o, dt = 1) {
        const t = performance.now() / 1000 + seed, e = 1 - Math.exp(-dt * 16), w = o.walk ? Math.sin(o.walk) : 0, cw = o.walk ? Math.cos(o.walk) : 0;
        let md = o.mood || (o.sad ? 'sad' : o.happy ? 'happy' : 'ok'); if (md === 'ok' && t % 3.7 < .13) md = 'blink';
        if (md !== mood) { mood = md; swap(h, head(now.k, md)); }
        fl.rotation.x = -w * .95; fr.rotation.x = w * .95; fl.position.y = .38 + Math.max(0, -cw) * (o.walk ? .1 : 0); fr.position.y = .38 + Math.max(0, cw) * (o.walk ? .1 : 0);
        if (o.arms === 5) { fl.rotation.x = Math.sin(t * 22) * .8; fr.rotation.x = -fl.rotation.x; }
        const a = o.arms || 0, wave = Math.sin(t * 11) * .28;
        const [lx, lz, rx, rz] = a === 1 ? [-1.45 + w * .12, .3, -1.45 - w * .12, -.3] : a === 2 ? [0, -2.55 + wave, 0, 2.55 - wave] : a === 3 ? [-.4, -.5, o.k < .35 ? 2.6 : -3 + o.k * 2.4, .15] : a === 4 ? [-1.5, .12, -1.5, -.12] : a === 5 ? [Math.sin(t * 19) * 1.2, -1.8, Math.cos(t * 17) * 1.2, 1.8] : [w * .95, o.walk ? -.3 : -.35 - Math.sin(t * 2.4) * .04, -w * .95, o.walk ? .3 : .35 + Math.sin(t * 2.4) * .04];
        const q = a === 0 && o.walk || a === 5 ? 1 : e;
        s.lx += (lx - s.lx) * q; s.lz += (lz - s.lz) * e; s.rx += (rx - s.rx) * q; s.rz += (rz - s.rz) * e;
        al.rotation.set(s.lx, 0, s.lz); ar.rotation.set(s.rx, 0, s.rz);
        s.lean += ((o.lean ?? (o.walk ? .16 : 0)) - s.lean) * e; s.sq += ((o.sq || 0) - s.sq) * Math.min(1, e * 1.6);
        const br = Math.sin(t * 2.6) * .012;
        body.position.y = o.walk ? Math.abs(cw) * .1 : 0; body.rotation.set(s.lean, 0, w * .06);
        body.scale.set(1 - s.sq * .5 - br * .5, 1 + s.sq + br, 1 - s.sq * .5 - br * .5);
        top.rotation.set(-s.lean * .6 + Math.sin(t * 1.3) * .03, o.look || 0, -w * .07 + Math.sin(t * .9) * .03 + (o.tilt || 0));
        if (er) er.rotation.x = (o.walk ? -.12 + cw * cw * .22 : Math.sin(t * 2.6) * .02) + s.lean * -.5;
      },
    };
  }
  // 움직이지 않는 한 덩어리 (관중, 포스터 배경)
  function statue(kind, shirt, mood = 'happy', q = .42) {
    const old = fine; fine = q;
    const mv = (ps, y) => ps.map(([g, c]) => [g.translate(0, y, 0), c]);
    const out = merge([...mv(headParts(kind, mood), 1.5), ...mv(earParts(kind), 1.5), ...torsoParts(kind, shirt), ...[-1, 1].flatMap(s => legParts(kind, s * .19, .38)), ...[-1, 1].flatMap(s => armParts(kind, shirt).map(([g, c]) => [g.rotateZ(s * 2.5).translate(s * .37, .93, 0), c]))]);
    fine = old; return out;
  }
  function lights(scene) {
    const sky = new V.HemisphereLight('#eaf6ff', '#d9a877', 1.9), sun = new V.DirectionalLight('#fff0d2', 2.3);
    sun.position.set(-9, 18, 13); scene.add(sky, sun, sun.target); sun.sky = sky; return sun;
  }
  return { make, statue, merge, build, mesh, ball, cone, pill, arc, spin, toon, skin, ink, lights, tall };
})();

/* 손가락으로 미는 조이스틱. cb(x, y)는 -100~100 */
function Stick(el, cb) {
  const knob = el.querySelector('i'); let id = null;
  const set = (x, y) => { knob.style.transform = `translate(${x * .32}%, ${y * .32}%)`; el.classList.toggle('on', id !== null); cb(Math.round(x), Math.round(y)); };
  const move = e => {
    if (e.pointerId !== id) return; const r = el.getBoundingClientRect(), R = r.width * .36; let x = (e.clientX - r.left - r.width / 2) / R, y = (e.clientY - r.top - r.height / 2) / R; const d = Math.hypot(x, y);
    if (d < .22) return set(0, 0);
    const a = Math.round(Math.atan2(y, x) / (Math.PI / 12)) * (Math.PI / 12), m = d > .62 ? 100 : 55;   // 24방향, 두 단계로만 보내 통신량을 줄임
    set(Math.cos(a) * m, Math.sin(a) * m);
  };
  const end = e => { if (e && e.pointerId !== id) return; id = null; set(0, 0); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { el.setPointerCapture(id); } catch {} move(e); });
  el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  return { reset: () => { id = null; set(0, 0); } };
}
